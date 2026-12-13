# UC-08 (1/2): Chẩn đoán hình ảnh: KTV CĐHA tải ảnh + nhập mô tả, kết luận **[Khởi]**

> Bối cảnh: giống [UC-07](../06_XET_NGHIEM_UC-07/README.md). Ca `WAITING_RESULTS`, khách đã nộp tiền chụp X-quang / siêu âm, có **phiếu phòng IMAGING**. KTV `ktv_cdha_dung` (P202) **Gọi** rồi **Bắt đầu** phiếu bằng đúng hai API `queue-tickets/{id}/call` và `/start` (đọc mục 4.2–4.3 của UC-07).
> File này tập trung vào bước khác biệt: **một request multipart** gồm mô tả + kết luận + 1..10 tệp ảnh (JPEG / PNG / DICOM, ≤ 20 MB / tệp).

## 1. Lời gọi từ FE

```http
POST /api/v1/clinical/imaging-results/{detailId}
Content-Type: multipart/form-data; boundary=...
Authorization: Bearer <JWT ktv_cdha_dung>

description = "Hình ảnh phổi hai bên mờ nhẹ vùng đáy..."
conclusion  = "Theo dõi viêm phổi"
files       = (binary) xquang1.jpg
files       = (binary) xquang2.png
```

FE: `paraclinicApi.saveImagingResult` dựng `FormData` và gọi `api.upload` ([endpoints.js](../../../fe/src/api/endpoints.js#L150)). Không tự đặt `Content-Type`, để trình duyệt tự sinh `boundary`.

## 2. Đi qua những file nào

| # | File | Method / dòng |
|---|---|---|
| 1 | [api-gateway application.yml](../../../vetclinic-backend/api-gateway/src/main/resources/application.yml) | `/api/v1/clinical/**` → clinical (Gateway chuyển tiếp nguyên body multipart) |
| 2 | [clinical application.yml](../../../vetclinic-backend/clinical-service/src/main/resources/application.yml#L19) | `spring.servlet.multipart.max-file-size: 20MB`, `max-request-size: 60MB`; `app.storage.*` (L102) |
| 3 | [ParaclinicController.java:98](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/ParaclinicController.java#L98) | `submitImagingResult` (`consumes = MULTIPART_FORM_DATA`, `hasRole('IMAGING_TECHNICIAN')`) |
| 4 | [ParaclinicServiceImpl.java:434-488](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L434) | `submitImagingResult` (**không** TX) → `saveImaging` (TX READ_COMMITTED) |
| 5 | [ImagingStorage.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L48) | `validate` L48, `store` L66, `deleteQuietly` L89, `resolve` L105, `detectByMagicBytes` L113, `sanitizeName` L133 |
| 6 | [VisitSupport.java:230](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L230) | `evaluateParaclinicalCompletion` (T06) |
| 7 | [GlobalExceptionHandler.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java#L88) | `MaxUploadSizeExceededException` → `CLIN_1324` |
| 8 | [docker-compose.yml](../../../docker-compose.yml) | `STORAGE_ROOT=/app/uploads`, volume `imaging-data:/app/uploads` |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant PC as ParaclinicController
    participant PS as ParaclinicServiceImpl.submitImagingResult<br/>(KHÔNG TX)
    participant ST as ImagingStorage
    participant FS as Ổ đĩa /app/uploads (Docker volume)
    participant TX as saveImaging (READ_COMMITTED)
    participant DB as clinical_db

    GW->>PC: POST /clinical/imaging-results/{d} (multipart)
    Note over PC: Spring tách multipart; tệp > 20 MB / request > 60 MB → CLIN_1324
    PC->>PS: submitImagingResult(d, description, conclusion, files)
    PS->>PS: vai trò IMAGING_TECHNICIAN? mô tả + kết luận? 1..10 tệp?
    loop MỌI tệp (chưa ghi gì)
        PS->>ST: validate(file): rỗng? > 20 MB? content-type cho phép? magic bytes khớp?
    end
    loop từng tệp
        PS->>ST: store(file)
        ST->>FS: imaging/2026/12/<uuidv7>.jpg
    end
    PS->>TX: readCommittedTemplate.execute
    TX->>DB: FOR UPDATE chỉ định → FOR UPDATE pet_visits
    TX->>TX: đúng phòng? là CĐHA? IN_PROGRESS? ca WAITING_RESULTS?
    TX->>DB: INSERT imaging_results (UNIQUE theo chỉ định)
    TX->>DB: INSERT imaging_attachments × N (file_key, tên gốc, size, type)
    TX->>DB: chỉ định → COMPLETED + history
    TX->>TX: refreshRoomTicketOf [Hiển] + evaluateParaclinicalCompletion (T06)
    alt lỗi bất kỳ (RuntimeException)
        PS->>ST: deleteQuietly(mọi tệp vừa ghi)
        PS-->>PC: ném lại lỗi
    end
    PS-->>PC: ServiceDetailResponse
    PC-->>GW: 200
```

## 4. Giải thích code

### 4.1. Controller nhận multipart ([ParaclinicController.java:98](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/ParaclinicController.java#L98))

```java
@PostMapping(path = {"/imaging-results/{id}", "/service-details/{id}/imaging-result"}, consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
@PreAuthorize("hasRole('IMAGING_TECHNICIAN')")
public ResponseEntity<ApiResponse<ServiceDetailResponse>> submitImagingResult(@PathVariable UUID id,
        @RequestParam(required = false) String description,
        @RequestParam(required = false) String conclusion,
        @RequestParam(value = "files", required = false) List<MultipartFile> files) { ... }
```

- `@RequestParam` (không phải `@RequestBody`) vì dữ liệu nằm trong các **phần** của multipart.
- `required = false` để **service** tự kiểm tra và trả thông báo tiếng Việt rõ ràng, thay vì lỗi 400 chung chung của Spring.

### 4.2. Kiểm tra hết **trước** khi ghi tệp nào ([submitImagingResult](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L434))

```java
if (SecurityUtils.getCurrentRole().orElse(null) != RoleCode.IMAGING_TECHNICIAN) throw ACCESS_DENIED;
if (blank(description) || blank(conclusion)) throw SYS_1001 "Phải nhập mô tả hình ảnh và kết luận";
if (files == null || files.isEmpty()) throw CLIN_1324 "Phải đính kèm ít nhất một ảnh";
if (files.size() > MAX_FILES /* 10 */) throw CLIN_1324;
files.forEach(storage::validate);       // kiểm tra TẤT CẢ trước khi ghi bất kỳ tệp nào
```

Nếu kiểm tra từng tệp rồi ghi ngay, tệp thứ 3 lỗi thì tệp 1, 2 đã nằm trên đĩa và thành rác.

### 4.3. `validate`: chống giả định dạng ([ImagingStorage.java:48](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L48))

```java
if (file.getSize() > MAX_FILE_BYTES) throw CLIN_1324;                          // 20 MB
String declared = file.getContentType().toLowerCase();                         // trình duyệt khai báo
if (!properties.allowedContentTypes().contains(declared)) throw CLIN_1324;     // image/jpeg, image/png, application/dicom
String detected = detectByMagicBytes(file);                                    // đọc 132 byte đầu
if (detected == null || !detected.equals(declared)) throw CLIN_1324 "Nội dung tệp không khớp định dạng khai báo";
```

**Magic bytes** ([dòng 113](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L113)) là chữ ký ở đầu mỗi loại tệp:

| Định dạng | Byte đầu |
|---|---|
| JPEG | `FF D8 FF` |
| PNG | `89 50 4E 47 0D 0A 1A 0A` (`.PNG....`) |
| DICOM | 128 byte bất kỳ, rồi `44 49 43 4D` (`DICM`) ở vị trí 128–131 |

Đổi tên `virus.exe` thành `anh.jpg`: trình duyệt khai `image/jpeg`, nhưng byte đầu là `4D 5A` (`MZ`), nên bị từ chối. **Không tin tên tệp và cũng không tin Content-Type** từ client.

### 4.4. `store`: tên tệp do server sinh ([dòng 66](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L66))

```java
String relative = String.format("imaging/%d/%02d/%s%s", today.getYear(), today.getMonthValue(), UuidV7.generate(clock), extension);
Path target = resolve(relative);                 // root.resolve(key).normalize() + kiểm tra startsWith(root)
Files.createDirectories(target.getParent());
Files.copy(in, target);
return new StoredFile(relative, sanitizeName(file.getOriginalFilename()), file.getSize(), contentType);
```

- **`file_key` tương đối**, ví dụ `imaging/2026/12/0199a1b2-....jpg`, lưu trong CSDL. Thư mục gốc lấy từ cấu hình (`STORAGE_ROOT`), nên chuyển sang ổ khác / S3 sau này không phải sửa CSDL.
- **Tên tệp là UUIDv7** do server sinh: không trùng, không đoán được. Tên gốc (`xquang1.jpg`) chỉ lưu vào `original_file_name` để hiển thị, sau khi `sanitizeName` bỏ đường dẫn và ký tự điều khiển.
- **Chống path traversal:** `resolve` chuẩn hóa đường dẫn và bắt buộc phải nằm **trong** thư mục gốc. Một key như `../../etc/passwd` bị chặn.
- Chia thư mục theo năm / tháng để một thư mục không chứa hàng trăm nghìn tệp.
- Trong Docker: `/app/uploads` là **named volume `imaging-data`**, nên xóa / dựng lại container không mất ảnh (chỉ mất khi `docker compose down -v`).

### 4.5. Ghi đĩa trước, ghi CSDL sau, lỗi thì dọn tệp

```java
List<ImagingStorage.StoredFile> stored = new ArrayList<>();
try {
    for (MultipartFile file : files) stored.add(storage.store(file));
    return readCommittedTemplate.execute(tx -> saveImaging(actor, detailId, description.trim(), conclusion.trim(), stored));
} catch (RuntimeException e) {
    stored.forEach(f -> storage.deleteQuietly(f.fileKey()));   // không để lại tệp mồ côi
    throw e;
}
```

**Vì sao method không có `@Transactional`?**
- Ghi 10 tệp × 20 MB có thể mất vài giây. Nếu ghi tệp **bên trong** giao dịch thì đang giữ khóa dòng `pet_visits` suốt thời gian đó, chặn Bác sĩ / KTV Lab đang thao tác trên cùng ca.
- Ổ đĩa **không tham gia giao dịch** CSDL. Rollback không xóa được tệp, nên phải tự dọn bằng `catch`.

**Thứ tự an toàn:** ghi tệp → mở TX → ghi CSDL → commit.
- CSDL lỗi thì xóa tệp.
- Nếu làm ngược lại (CSDL trước, tệp sau) mà ghi tệp lỗi, CSDL đã có dòng `imaging_attachments` trỏ tới tệp không tồn tại, và người xem nhận lỗi 404.

### 4.6. `saveImaging` ([dòng 467](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L467))

```java
Ctx c = lockForAction(detailId);                       // chỉ định → đợt khám (cùng thứ tự với UC-07)
assertOperator(c.detail(), false);                     // phải là phòng CĐHA
requireDetailStatus(c.detail(), IN_PROGRESS, ...);    // phải "Bắt đầu" trước
requireVisitWaitingResults(c.visit());
ImagingResult result = imagingResultRepository.saveAndFlush(ImagingResult.builder()
        .visitServiceDetailId(detailId).description(description).conclusion(conclusion).performedBy(actor).build());
attachmentRepository.saveAll(stored.stream().map(f -> ImagingAttachment.builder()
        .imagingResultId(result.getId()).fileKey(f.fileKey()).originalFileName(f.originalName())
        .fileSize(f.size()).contentType(f.contentType()).uploadedBy(actor).build()).toList());
setStatus(c.detail(), COMPLETED, ServiceDetailAction.COMPLETED, actor, null);
queue.refreshRoomTicketOf(c.visit().getId(), detailId);
support.evaluateParaclinicalCompletion(c.visit(), actor);   // có thể chuyển RESULTS_READY (xem UC-07 §4.7)
```

- `imaging_results.visit_service_detail_id` là **UNIQUE**: một chỉ định có đúng một kết quả. Gửi lại lần hai thì chỉ định đã `COMPLETED`, nên nhận `CLIN_1322`, và các tệp vừa ghi của lần hai bị `catch` xóa.
- `READ_COMMITTED`: cùng lý do với XN, để đếm đúng khi Lab và CĐHA hoàn tất đồng thời.

## 5. Dữ liệu thay đổi

| Nơi | Thay đổi |
|---|---|
| Ổ đĩa (volume `imaging-data`) | N tệp `imaging/yyyy/MM/<uuidv7>.<đuôi>` |
| `imaging_results` | 1 dòng (mô tả, kết luận, người thực hiện) |
| `imaging_attachments` | N dòng (`file_key` UNIQUE, `original_file_name`, `content_type`, `file_size`) |
| `visit_service_details` / `_histories` | `COMPLETED` |
| (có thể) `pet_visits` | `RESULTS_READY` + history + outbox `visit.results_ready` |

## 6. Mã lỗi

| Mã | HTTP | Khi nào |
|---|---|---|
| `SYS_1003` | 403 | không phải KTV CĐHA / chỉ định không thuộc phòng CĐHA |
| `SYS_1001` | 400 | thiếu mô tả / kết luận |
| `CLIN_1324` | 400 | không có tệp, > 10 tệp, > 20 MB, sai loại, magic bytes không khớp, request > 60 MB |
| `CLIN_1321` | 404 | không thấy chỉ định |
| `CLIN_1322` | 400 | chưa "Bắt đầu" / đã có kết quả / không phải CĐHA |
| `CLIN_1305` | 400 | ca không còn `WAITING_RESULTS` |
| `SYS_1004` | 503 | ghi đĩa lỗi (đầy đĩa, quyền) |

## 7. Thử tận tay

```bash
# Gửi tệp giả: đổi đuôi một file text thành .jpg -> CLIN_1324 "Nội dung tệp không khớp định dạng khai báo"
echo "hello" > fake.jpg
curl -s -X POST http://localhost:8080/api/v1/clinical/imaging-results/<detailId> \
  -H "Authorization: Bearer $KTV_CDHA" \
  -F "description=Mô tả" -F "conclusion=Kết luận" -F "files=@fake.jpg;type=image/jpeg"
# Ảnh thật
curl -s -X POST http://localhost:8080/api/v1/clinical/imaging-results/<detailId> \
  -H "Authorization: Bearer $KTV_CDHA" \
  -F "description=Mô tả" -F "conclusion=Kết luận" -F "files=@xquang.jpg;type=image/jpeg"
```

```bash
# Xem tệp trên đĩa trong container
docker exec -it <container clinical-service> ls -R /app/uploads/imaging
```

```sql
SELECT a.file_key, a.original_file_name, a.content_type, a.file_size
FROM pet_clinic_clinical_db.imaging_attachments a ORDER BY a.uploaded_at DESC LIMIT 5;
```

Script: `python scripts/imaging_check.py`.

## 8. Tự kiểm tra

1. Vì sao không tin `Content-Type` client gửi lên? Magic bytes của PNG là gì?
2. Vì sao `submitImagingResult` không có `@Transactional`?
3. Ghi tệp xong mà INSERT CSDL lỗi thì tệp đi đâu?
4. Vì sao tên tệp trên đĩa không dùng tên gốc của người dùng?
5. `docker compose down` rồi `up` thì ảnh còn không? `down -v` thì sao?
6. Vì sao CSDL lưu `file_key` tương đối mà không lưu URL đầy đủ?
