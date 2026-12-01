# 08. Cận lâm sàng: Phòng Xét nghiệm (Lab) và Chẩn đoán hình ảnh (CĐHA)

Phụ trách: Khởi (Tuần 10, Task 3.5 – 3.6: FR-35 → FR-42, UC-25, UC-26, BR-23, BR-24, BR-34, EX-06, EX-07, EX-09; v4.0 Phase 4.3: ảnh lưu `file_key` + URL ký tạm HMAC).
Module: `clinical-service`. Phiếu xếp hàng Redis (gọi / bắt đầu phiếu) và bước khóa `RESULTS_READY` là **phần của Hiển**, Khởi gọi vào.

Điều kiện đầu vào: Bác sĩ đã chỉ định XN / CĐHA (ca `WAITING_RESULTS`), khách đã nộp tiền → hệ thống đã phát **phiếu phòng** (`LABORATORY` / `IMAGING`), các dịch vụ cùng phòng gộp thành một phiếu.

---

## 1. Các file

| Lớp | File |
|---|---|
| Controller | [ParaclinicController](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/ParaclinicController.java#L27-L115), [QueueTicketController.call / start](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/QueueTicketController.java#L32-L61), [FileController](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/FileController.java#L27-L57) |
| Service | [ParaclinicServiceImpl](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java), [ImagingStorage](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java), [FileUrlSigner](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/FileUrlSigner.java), [VisitSupport.evaluateParaclinicalCompletion](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L230-L248) |
| Enum | [LabEvaluation](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/constant/LabEvaluation.java#L10-L25) (`LOW`/`NORMAL`/`HIGH`, không lưu CSDL), `ServiceDetailAction` (`ORDERED, START_PROCESSING, SAMPLE_COLLECTED, COMPLETED, CANCELLED`) |
| Entity → bảng | `VisitServiceDetail` → `visit_service_details`; `VisitServiceDetailHistory` → `visit_service_detail_histories`; `LabTestItem` → `lab_test_items`; `ServiceLabTestItem` → `service_lab_test_items` (gói XN gồm chỉ số nào); `LabTestReferenceRange` → `lab_test_reference_ranges` (khoảng theo loài); `LabTestResult` → `lab_test_results`; `ImagingResult` → `imaging_results`; `ImagingAttachment` → `imaging_attachments` |
| Cấu hình | [clinical application.yml#L19-L20](../vetclinic-backend/clinical-service/src/main/resources/application.yml#L19-L20) (multipart 20 MB), [#L103-L107](../vetclinic-backend/clinical-service/src/main/resources/application.yml#L103-L107) (`app.storage.root`, `secret`, `url-ttl: 1h`, `allowed-content-types`) |

### Trạng thái dịch vụ và "trạng thái con"

`visit_service_details.status` chỉ có `PENDING → IN_PROGRESS → COMPLETED | CANCELLED`. Các bước nhỏ hơn của Lab (đang lấy mẫu, đang phân tích) **không thêm cột** mà **suy ra từ `action` mới nhất** trong `visit_service_detail_histories`:

| Status | Action mới nhất | Hiển thị (Lab) | Hàm |
|---|---|---|---|
| `PENDING` | `ORDERED` | `QUEUED` | [labStage#L220-L228](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L220-L228) |
| `IN_PROGRESS` | `START_PROCESSING` | `SAMPLING` | |
| `IN_PROGRESS` | `SAMPLE_COLLECTED` | `ANALYZING` | |
| `COMPLETED` | `COMPLETED` | – | |

Lợi ích: nhật ký đầy đủ ai làm gì lúc nào (audit trail), không thêm trạng thái vào máy trạng thái chính.

---

## 2. Luồng Xét nghiệm

```
KTV Lab: xem hàng đợi → Gọi phiếu → Bắt đầu (lấy mẫu) → Đã lấy mẫu → Nhập chỉ số → (dịch vụ CLS cuối cùng?) → RESULTS_READY
```

### 2.1. Xem hàng đợi phòng — `GET /api/v1/clinical/lab-queue`

[ParaclinicController#L34-L38](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/ParaclinicController.java#L34-L38) → [ParaclinicServiceImpl.queue#L139-L168](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L139-L168) (`readOnly`):
1. Phiếu đang chờ: đọc Sorted Set Redis `queue:{ngày}:LABORATORY:ALL` (`redis.waitingViews`).
2. Phiếu đang phục vụ (đã rời Sorted Set): tìm qua các dịch vụ `IN_PROGRESS` của phòng (`SELECT visit_service_details ... IN_PROGRESS`).
3. Sắp xếp: priority giảm dần (cấp cứu 2 > ưu tiên 1 > thường 0) → giờ phát phiếu → số phiếu.
4. Bung mỗi phiếu thành các dòng dịch vụ còn mở, gắn `labStage` / `labBadge` ([toItems#L180-L208](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L180-L208)).

Không ghi gì. Redis lỗi → `CLIN_1318` (503).

### 2.2. Gọi phiếu — `POST /api/v1/clinical/queue-tickets/{id}/call` (EX-06, EX-07)

[QueueTicketController#L39-L43](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/QueueTicketController.java#L39-L43) → [QueueTicketServiceImpl.call#L98](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/QueueTicketServiceImpl.java#L98): Lua `call_ticket` **chỉ tăng `calledCount`, ghi `lastCalledAt`**, không đổi trạng thái / thứ tự; phát `PatientCalledEvent` (gửi thẳng sau commit) → notification đẩy "Mời ... vào phòng P201" cho chủ nuôi và màn hình KTV.
Khách vắng → KTV gọi phiếu khác, phiếu vắng giữ nguyên chỗ; khách quay lại → gọi lại. Không cần API "bỏ qua".

### 2.3. Bắt đầu phiếu (lấy mẫu) — `POST /api/v1/clinical/queue-tickets/{id}/start`

[QueueTicketController#L57-L61](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/QueueTicketController.java#L57-L61) → [QueueTicketServiceImpl.start#L139](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/QueueTicketServiceImpl.java#L139):

| Việc | CSDL / Redis |
|---|---|
| Khóa từng dòng chỉ định của phiếu (thứ tự id) rồi khóa đợt khám | `SELECT ... FOR UPDATE` × n + 1 |
| Ca phải `WAITING_RESULTS` | – |
| Mỗi dịch vụ `PENDING` → `IN_PROGRESS` | `UPDATE visit_service_details`; `INSERT visit_service_detail_histories (action = START_PROCESSING)` |
| Sau commit: Lua `start_ticket` → phiếu `IN_SERVICE`, rời hàng chờ | Redis |

Hai KTV cùng bấm "Bắt đầu" một phiếu: người đến sau chờ khóa, rồi thấy không còn dịch vụ `PENDING` → `CLIN_1313`.

### 2.4. Đã lấy mẫu — `POST /api/v1/clinical/service-details/{id}/sample-collected`

[ParaclinicController#L47-L51](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/ParaclinicController.java#L47-L51) → [sampleCollected#L249-L267](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L249-L267) (`READ_COMMITTED`):

| Dòng | Việc | CSDL |
|---|---|---|
| L253 | `lockForAction` ([L513-L518](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L513-L518)): khóa chỉ định **rồi** đợt khám (luôn cùng thứ tự để tránh deadlock) | `SELECT visit_service_details ... FOR UPDATE`; `SELECT pet_visits ... FOR UPDATE` |
| L254 | `assertOperator`: KTV Lab chỉ thao tác dịch vụ thuộc nhóm `LABORATORY` ([L521-L530](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L521-L530)) | – |
| L255-L262 | Phải là xét nghiệm, đang `IN_PROGRESS`, ca `WAITING_RESULTS`, chưa ghi lấy mẫu | `SELECT` lịch sử |
| L264-L265 | Status vẫn `IN_PROGRESS`, chỉ thêm nhật ký | **`INSERT visit_service_detail_histories (IN_PROGRESS → IN_PROGRESS, action = SAMPLE_COLLECTED)`** |

Tác dụng liên phòng (EX-09): hàng đợi CĐHA hiện huy hiệu `labStatus` của cùng ca ([labBadge#L234-L245](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L234-L245)): `SAMPLING` = thú cưng đang ở phòng Lab, chưa gọi sang chụp được; `SAMPLE_COLLECTED` = đã lấy mẫu xong, gọi chụp được.

### 2.5. Form nhập — `GET /service-details/{id}/lab-form`

[labForm#L329-L352](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L329-L352): chỉ các chỉ số thuộc gói của dịch vụ (`service_lab_test_items`), kèm khoảng tham chiếu **của đúng loài thú cưng** (BR-23).

### 2.6. Nhập kết quả — `POST /api/v1/clinical/lab-results/{detailId}`

Body: `{"results":[{"labTestItemId":2,"resultValue":4.20}, ...]}`.
[ParaclinicController#L90-L95](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/ParaclinicController.java#L90-L95) → [submitLabResults#L365-L428](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L365-L428) (`@Transactional(isolation = READ_COMMITTED)`):

| Bước | Dòng | Việc | CSDL |
|---|---|---|---|
| 1 | L369-L376 | Khóa chỉ định → đợt khám; đúng KTV Lab; dịch vụ là XN, `IN_PROGRESS`; ca `WAITING_RESULTS` | 2 × `FOR UPDATE` |
| 2 | L378-L381 | Không nhập trùng một chỉ số | – |
| 3 | L382-L385 | Nạp các chỉ số; tập chỉ số cho phép của gói | `SELECT lab_test_items`, `SELECT service_lab_test_items` |
| 4 | L387 | Loài của thú cưng (BR-23) | (đã nạp cùng đợt khám) |
| 5 | L390-L412 | Mỗi chỉ số: phải thuộc gói (`CLIN_1319`); tìm khoảng tham chiếu theo (chỉ số, loài) (`CLIN_1323` nếu chưa cấu hình); dựng `LabTestResult` với **`min_value_snapshot`, `max_value_snapshot`** (BR-24), `performed_by` | `SELECT lab_test_reference_ranges WHERE lab_test_item_id = ? AND species_id = ?` |
| 6 | L414-L421 | Thiếu chỉ số nào của gói → `SYS_1001` kèm danh sách mã còn thiếu | – |
| 7 | L422 | Lưu kết quả | **`INSERT lab_test_results`** × n |
| 8 | L424 | Dịch vụ → `COMPLETED` ([setStatus#L532-L537](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L532-L537)) | `UPDATE visit_service_details`; `INSERT visit_service_detail_histories (COMPLETED)` |
| 9 | L425 | `queue.refreshRoomTicketOf` (Hiển): mọi dịch vụ của phiếu xong → phiếu `DONE` | `INSERT queue_ticket_histories` (+ `_items`); Redis sau commit |
| 10 | L426 | `support.evaluateParaclinicalCompletion` (mục 4) | có thể `UPDATE pet_visits`, `INSERT` lịch sử, `INSERT outbox_events` |

**Vì sao snapshot khoảng tham chiếu:** Admin chỉnh khoảng chuẩn RBC của mèo năm sau thì kết quả xét nghiệm năm nay vẫn phải đọc như lúc trả cho khách. Bệnh án là tài liệu y khoa, không được "tự đổi".

**Vì sao không lưu nhãn LOW / NORMAL / HIGH:** đó là thuộc tính dẫn xuất (tính được từ `result_value` và hai snapshot), lưu thì có nguy cơ lệch. Nhãn tính khi trả về: [VisitAssembler.toLab#L125-L127](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitAssembler.java#L125-L127) gọi [LabEvaluation.of#L16-L24](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/constant/LabEvaluation.java#L16-L24) (nhỏ hơn min → LOW, lớn hơn max → HIGH, còn lại NORMAL, gồm cả hai đầu).

Ví dụ mèo Lu: RBC = 4.20, khoảng mèo 5.00 – 10.00 → `LOW`.

---

## 3. Luồng Chẩn đoán hình ảnh

### 3.1. Hoàn tất CĐHA — `POST /api/v1/clinical/imaging-results/{detailId}` (multipart)

Phần: `description`, `conclusion`, `files[]` (1 – 10 tệp).
[ParaclinicController#L98-L107](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/ParaclinicController.java#L98-L107) → [submitImagingResult#L434-L465](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L434-L465):

Method **không** `@Transactional` (chú thích [L430-L433](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L430-L433)), vì phải phối hợp **đĩa** (không có giao dịch) với **CSDL** (có giao dịch):

```
[1] kiểm tra vai trò, mô tả, kết luận, số tệp                   (L438-L449)
[2] storage.validate() cho TẤT CẢ tệp trước khi ghi tệp nào      (L450)
[3] ghi từng tệp ra đĩa → danh sách StoredFile                    (L455-L458)
[4] readCommittedTemplate.execute(saveImaging)                     (L459-L460)
        lỗi bất kỳ ở [3] hoặc [4] ──► xóa mọi tệp đã ghi (deleteQuietly) rồi ném lại lỗi   (L461-L464)
```

**Bước [2] – kiểm tra tệp** ([ImagingStorage.validate#L48-L64](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L48-L64)):
- Không rỗng, ≤ 20 MB.
- `Content-Type` khai báo thuộc `image/jpeg`, `image/png`, `application/dicom`.
- **Magic bytes** ([detectByMagicBytes#L113-L131](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L113-L131)): JPEG bắt đầu `FF D8 FF`; PNG `89 50 4E 47 0D 0A 1A 0A`; DICOM có 128 byte mở đầu rồi chữ `DICM`. Nội dung phải khớp loại khai báo → đổi đuôi `.exe` thành `.jpg` không lọt.

**Bước [3] – lưu tệp** ([store#L66-L86](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L66-L86)):
- Tên trên đĩa **do server sinh**: `imaging/yyyy/MM/<uuidv7>.jpg|png|dcm` (`file_key` tương đối). Tên gốc của người dùng chỉ lưu CSDL để hiển thị (đã làm sạch: [sanitizeName#L133-L141](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L133-L141)).
- `resolve()` ([L105-L111](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L105-L111)) chuẩn hóa đường dẫn và bắt buộc nằm dưới thư mục gốc → chặn path traversal (`../../etc/passwd`).
- Thư mục gốc `/app/uploads` là Docker volume `imaging-data` ([docker-compose.yml#L197-L198](../docker-compose.yml#L197-L198)) nên container tạo lại không mất ảnh.

**Bước [4] – ghi CSDL** ([saveImaging#L467-L488](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L467-L488), `READ_COMMITTED`):

| Dòng | Việc | CSDL |
|---|---|---|
| L469-L476 | Khóa chỉ định → đợt khám; đúng KTV CĐHA; dịch vụ là CĐHA, `IN_PROGRESS`; ca `WAITING_RESULTS` | 2 × `FOR UPDATE` |
| L478-L479 | Tạo kết quả **trước** (khóa ngoại) | **`INSERT imaging_results`** (`visit_service_detail_id`, `description`, `conclusion`, `performed_by`) |
| L480-L482 | Mỗi tệp một dòng đính kèm trỏ tới kết quả vừa tạo | **`INSERT imaging_attachments`** (`imaging_result_id`, `file_key`, `original_file_name`, `file_size`, `content_type`, `uploaded_by`) |
| L484 | Dịch vụ → `COMPLETED` | `UPDATE visit_service_details`; `INSERT visit_service_detail_histories` |
| L485 | Phiếu phòng → `DONE` nếu hết dịch vụ (Hiển) | `INSERT queue_ticket_histories` |
| L486 | `evaluateParaclinicalCompletion` | (mục 4) |

CSDL **không lưu đường dẫn tuyệt đối hay URL**, chỉ `file_key`: đổi máy chủ lưu trữ / thư mục gốc không phải sửa dữ liệu.

### 3.2. Xem ảnh bằng URL ký tạm (Phase 4.3)

Vấn đề: thẻ `<img src="...">` của trình duyệt **không gắn được header `Authorization`**, nên không thể bảo vệ ảnh bằng JWT thông thường.

Giải pháp hai bước:

```
(1) FE: GET /api/v1/clinical/imaging-attachments/{id}/url   (có JWT, kiểm tra quyền)
        → ParaclinicServiceImpl.attachmentUrl  L490-L508
             chủ nuôi chỉ lấy được ảnh thú cưng của mình (L504-L506), người khác → 404
        → FileUrlSigner.sign(fileKey)  L48-L52
        ← { "url": "/files/imaging/2026/11/<uuid>.jpg?exp=1764560000&sig=<HMAC>", "expiresAt": "..." }

(2) <img src="http://localhost:8080/files/imaging/...?exp=..&sig=..">   (KHÔNG có JWT)
        Gateway: /files/** là đường dẫn công khai, route sang clinical-service
        → FileController.file  L36-L56
             khớp khuôn file_key bằng regex (L31, L42-L44)
             signer.verify(fileKey, exp, sig)  L55-L63: hết hạn hoặc chữ ký sai → 403
             storage.load(fileKey) → trả tệp, header nosniff, Content-Disposition, cache private 5 phút
```

- Chữ ký = `Base64Url(HMAC-SHA256(secret, file_key + exp))` ([signature#L65-L73](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/FileUrlSigner.java#L65-L73)); khóa `STORAGE_SECRET` (mặc định = `JWT_SECRET`), thiếu hoặc < 16 byte thì service không khởi động ([L37-L46](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/FileUrlSigner.java#L37-L46)).
- Đổi một ký tự của đường dẫn hoặc `exp` → chữ ký không khớp. So sánh bằng `MessageDigest.isEqual` (thời gian hằng số, chống đoán chữ ký theo thời gian phản hồi).
- Hạn 1 giờ (`url-ttl: 1h`): lộ URL thì chỉ dùng được trong thời gian ngắn.
- Đây là cùng ý tưởng với *presigned URL* của Amazon S3 / MinIO, làm thủ công vì dự án lưu ảnh trên Docker volume.

---

## 4. Hoàn tất cận lâm sàng → `RESULTS_READY` (điểm nối với Hiển)

[VisitSupport.evaluateParaclinicalCompletion#L230-L249](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L230-L248), được gọi ở cuối nhập kết quả XN, hoàn tất CĐHA và hủy một dịch vụ CLS:

1. Ca không còn `WAITING_RESULTS` → bỏ qua.
2. Đếm dịch vụ CLS còn mở (`PENDING` / `IN_PROGRESS`) của ca. Còn > 0 → bỏ qua.
3. Hết → `transition(→ RESULTS_READY, actor = null)` (hệ thống tự chuyển): `UPDATE pet_visits`, `INSERT pet_visit_status_histories (changed_by_user_id = NULL)`.
4. `INSERT outbox_events` với `ParaclinicalResultsReadyEvent` → sau commit: clinical phát phiếu `DOCTOR` priority 1 cho Bác sĩ khám chính, notification đẩy huy hiệu "Có kết quả" cho Bác sĩ và báo chủ nuôi quay lại phòng.

**Đua hai KTV cùng hoàn tất hai dịch vụ cuối của một ca** (đã có test): mọi thao tác ghi CLS chạy `READ_COMMITTED` và **khóa dòng đợt khám trước khi đếm** (giải thích ở đầu [ParaclinicServiceImpl#L65-L70](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L65-L70)). Ở `REPEATABLE READ` mặc định của MySQL, người đến sau chờ khóa xong vẫn đếm theo ảnh chụp cũ, không thấy dịch vụ kia đã xong → ca kẹt mãi ở `WAITING_RESULTS`. Phần khóa này Hiển phụ trách, nhưng Khởi phải hiểu vì code của Khởi gọi vào.

## 5. Hủy một dịch vụ CLS (EX-08, liên quan)

[cancel#L286-L314](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L286-L314): dịch vụ → `CANCELLED`; hóa đơn: chưa thu → `CANCELLED`, đã thu + lỗi phòng khám (`reasonType = CLINIC`) → `REFUNDED`, đã thu + khách tự hủy → giữ `PAID`; nếu đây là dịch vụ cuối còn dở thì ca vẫn sang `RESULTS_READY` với kết quả đã có.

## 6. Thử tận tay (theo Task 3.5, 3.6)

```bash
curl -X POST $G/api/v1/clinical/queue-tickets/$TICKET_3/start -H "Authorization: Bearer $TOKEN_LAB"
curl -X POST $G/api/v1/clinical/service-details/$DETAIL_3/sample-collected -H "Authorization: Bearer $TOKEN_LAB"
curl -X POST $G/api/v1/clinical/lab-results/$DETAIL_3 -H "Authorization: Bearer $TOKEN_LAB" -H 'Content-Type: application/json' \
  -d '{"results":[{"labTestItemId":1,"resultValue":12.30},{"labTestItemId":2,"resultValue":4.20},{"labTestItemId":3,"resultValue":9.10},{"labTestItemId":4,"resultValue":410.00}]}'
curl -s $G/api/v1/clinical/lab-results/$DETAIL_3 -H "Authorization: Bearer $TOKEN_LAB"      # RBC "evaluation":"LOW"
curl -X POST $G/api/v1/clinical/imaging-results/$DETAIL_4 -H "Authorization: Bearer $TOKEN_IMG" \
  -F "description=Dạ dày giãn nhẹ" -F "conclusion=Nghi dị vật" -F "files=@docs/demo-images/usg-miu.png;type=image/png"
```
Có sẵn script kiểm tra: [scripts/imaging_check.py](../scripts/imaging_check.py).

## 7. Tự kiểm tra

1. Vì sao `submitImagingResult` không có `@Transactional` ở mức method? Lỗi ghi CSDL thì tệp trên đĩa xử lý ra sao?
2. Kẻ xấu tải tệp `virus.exe` đổi tên `xray.jpg` với `Content-Type: image/jpeg` thì bị chặn ở dòng nào?
3. Vì sao không lưu cột `evaluation`? Vì sao phải lưu `min/max_value_snapshot`?
4. URL ký tạm chống được những gì, không chống được gì?
5. "Đã lấy mẫu" thay đổi những bảng nào? Vì sao không thêm trạng thái `SAMPLE_COLLECTED` vào `visit_service_details.status`?
