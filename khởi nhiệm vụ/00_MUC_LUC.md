# Nhiệm vụ của Nguyễn Đức Khởi trong đồ án VetClinic

Bộ tài liệu này gom toàn bộ phần việc Khởi đảm nhận trong suốt đồ án (Tuần 1 → Tuần 13 và đợt nâng mã nguồn v4.0), giải thích kiến thức đã dùng và đi theo từng luồng code: file nào gọi file nào, hàm nào gọi hàm nào, entity nào được dùng, mỗi thao tác ghi gì xuống CSDL / RabbitMQ / Redis.

Mọi liên kết đến code đều bấm được trong VS Code (đường dẫn tương đối tính từ thư mục `khởi nhiệm vụ/`, có số dòng `#Lxx`).

**Nguồn dùng để xác định phần việc:** [KE_HOACH_VA_LICH_TRINH_DO_AN_TOT_NGHIEP.md](../docs/KE_HOACH_VA_LICH_TRINH_DO_AN_TOT_NGHIEP.md), [BANG_TONG_HOP_LICH_TRINH_TOAN_KHOA.md](../docs/BANG_TONG_HOP_LICH_TRINH_TOAN_KHOA.md), [LICH_TRINH_XAY_DUNG_MA_NGUON_VA_HUONG_DAN_TEST.md](../docs/LICH_TRINH_XAY_DUNG_MA_NGUON_VA_HUONG_DAN_TEST.md) (bản chia lại ngày 30/11/2026) và mã nguồn `vetclinic-backend/`.

> Lưu ý: lịch sử git ghi toàn bộ commit dưới tài khoản của Khởi, nên phần việc ở đây xác định theo **vùng đã thống nhất trong nhóm**, không theo tác giả commit. Hiển phụ trách Outbox / consumer idempotent, hàng đợi Redis, tranh chấp đồng thời, Circuit Breaker, EX-17 → EX-20 phía clinical, `reporting-service`; khi luồng của Khởi đi qua các phần đó, tài liệu chỉ nhắc ngắn và đánh dấu **(phần của Hiển)**.

---

## 1. Danh sách file

| # | File | Nội dung | Ưu tiên ôn |
|---|---|---|---|
| 0 | [00_MUC_LUC.md](00_MUC_LUC.md) | Mục lục, bảng nhiệm vụ theo tuần | – |
| 1 | [01_KIEN_THUC_MICROSERVICE_DA_AP_DUNG.md](01_KIEN_THUC_MICROSERVICE_DA_AP_DUNG.md) | **Bản đồ kiến thức**: từng khái niệm microservice Khởi áp dụng, nằm ở đâu trong code, vì sao chọn | ★★★★★ |
| 2 | [02_HA_TANG_DOCKER_EUREKA.md](02_HA_TANG_DOCKER_EUREKA.md) | Docker Compose, Dockerfile dùng chung, Eureka, thứ tự khởi động, healthcheck | ★★★★ |
| 3 | [03_API_GATEWAY_VA_JWT.md](03_API_GATEWAY_VA_JWT.md) | Định tuyến, `JwtAuthenticationFilter`, chống giả mạo header, CORS, chặn `/internal/**` | ★★★★★ |
| 4 | [04_COMMON_LIBRARY_PHAN_KHOI.md](04_COMMON_LIBRARY_PHAN_KHOI.md) | `ApiResponse`, `ErrorCode`, bộ bắt lỗi, `HeaderAuthenticationFilter`, `SecurityUtils`, bẫy auto-configuration | ★★★★ |
| 5 | [05_AUTH_SERVICE.md](05_AUTH_SERVICE.md) | Đăng nhập, Refresh Token xoay vòng, đăng xuất, đăng ký, nhân sự, khóa tài khoản → sự kiện, API nội bộ | ★★★★★ |
| 6 | [06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md](06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md) | Topic exchange, queue + DLQ, retry, 17 sự kiện; Feign client, interceptor, error decoder, timeout | ★★★★★ |
| 7 | [07_TIEP_DON_CHECK_IN.md](07_TIEP_DON_CHECK_IN.md) | Check-in có hẹn / vãng lai / cấp cứu, phân công Bác sĩ, hủy tiếp nhận | ★★★★ |
| 8 | [08_XET_NGHIEM_VA_CDHA.md](08_XET_NGHIEM_VA_CDHA.md) | Hàng đợi Lab / CĐHA, lấy mẫu, nhập chỉ số + snapshot tham chiếu, tải ảnh + magic byte, URL ký tạm | ★★★★ |
| 9 | [09_NOTIFICATION_WEBSOCKET_EMAIL.md](09_NOTIFICATION_WEBSOCKET_EMAIL.md) | STOMP, xác thực trong frame CONNECT, 11 listener, email, chống trùng trong bộ nhớ | ★★★★ |
| 10 | [10_LUONG_DAU_CUOI_QUA_PHAN_CUA_KHOI.md](10_LUONG_DAU_CUOI_QUA_PHAN_CUA_KHOI.md) | Một ca khám từ đăng nhập đến thông báo, đánh dấu chỗ nào là code của Khởi | ★★★★ |
| 11 | [11_CAU_HOI_BAO_VE.md](11_CAU_HOI_BAO_VE.md) | Câu hỏi hội đồng hay hỏi về phần của Khởi + gợi ý trả lời | ★★★★★ |
| 12 | [12_LO_TRINH_HOC_BAO_VE.md](12_LO_TRINH_HOC_BAO_VE.md) | **Lộ trình học chi tiết cho kỳ bảo vệ** (14 ngày + bản rút gọn 5 ngày) | ★★★★★ |

---

## 2. Nhiệm vụ của Khởi theo từng giai đoạn

### 2.1. Giai đoạn tài liệu (Tuần 1 → Tuần 7)

| Tuần | Việc của Khởi | Sản phẩm |
|---|---|---|
| 1 | Khảo sát phần mềm quản lý phòng khám trên thị trường; đề xuất phạm vi: khám ngoại trú 2 giai đoạn, không làm nội trú | Báo cáo khảo sát và đề xuất phạm vi |
| 2 | Mô tả quy trình cận lâm sàng song song (hàng đợi Lab, hàng đợi CĐHA); quy trình tài chính và kho (hóa đơn riêng từng dịch vụ, bán thuốc theo đơn, trừ kho an toàn) | Phần mô tả nghiệp vụ CLS, thanh toán, dược |
| 3 | Yêu cầu chức năng FR-35 → FR-45 (CLS), FR-55 → FR-66 (thanh toán, bán thuốc), FR-67 → FR-70 (bệnh án, báo cáo); 8 yêu cầu phi chức năng NFR-01 → NFR-08 | Danh mục FR phân hệ 6, 8, 9 và NFR |
| 4 | Đặc tả UC-25, UC-26 (Lab, CĐHA), UC-30, 31, 33 (GĐ 2, kê đơn, chốt ca), UC-34, 35, 36 (thu tiền, công nợ, bán thuốc); ma trận CRUD; quy tắc nghiệp vụ BR-01 → BR-34 | Bảng đặc tả UC-25 → UC-36, CRUD, BR |
| 5 | Sơ đồ trạng thái dịch vụ kỹ thuật (`VISIT_SERVICE_DETAIL`), hóa đơn dịch vụ, hóa đơn thuốc | State machine SM liên quan |
| 6 | Sơ đồ hoạt động AD-04 (CLS song song, fork/join), AD-05 (GĐ 2), AD-06 (thu tiền, bán thuốc); tài liệu 16 ngoại lệ EX-01 → EX-16 | AD-04..06, `TONG_HOP_NGOAI_LE_VA_XU_LY_HE_THONG.md` |
| 7 | **Thiết kế kiến trúc microservices**: phân rã 5 service nghiệp vụ + 2 service hạ tầng; chọn giao tiếp đồng bộ (OpenFeign) và bất đồng bộ (RabbitMQ) | `THIET_KE_KIEN_TRUC_MICROSERVICES.md` |

### 2.2. Giai đoạn code (Tuần 8 → Tuần 13)

| Tuần | Việc code của Khởi | Đọc ở file |
|---|---|---|
| 8 | `docker-compose.yml` (MySQL, RabbitMQ, volume ảnh); `service-registry` (Eureka :8761); `api-gateway` (:8080); khung `auth-service` (entity `User`, `Role`) | [02](02_HA_TANG_DOCKER_EUREKA.md), [03](03_API_GATEWAY_VA_JWT.md) |
| 9 | `auth-service` hoàn chỉnh (BCrypt, JWT 30 phút, Refresh Token 7 ngày có xoay vòng và phát hiện dùng lại, nhân sự, số phòng); **RabbitMQ dùng chung** (`EventRouting`, `RabbitCommonConfig`, DLQ, retry, JSON converter); **Feign dùng chung** (`FeignClientInterceptor`, `CustomFeignErrorDecoder`, timeout); **API Check-in** (có hẹn, vãng lai), phân công Bác sĩ; Chương 2 báo cáo | [05](05_AUTH_SERVICE.md), [06](06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md), [07](07_TIEP_DON_CHECK_IN.md) |
| 10 | Phân hệ **cận lâm sàng** trong `clinical-service`: hàng đợi Lab (lấy mẫu, nhập chỉ số, đối chiếu tham chiếu theo loài, snapshot), hàng đợi CĐHA (mô tả, kết luận, tải ảnh trong một request, kiểm tra magic byte), hoàn tất CLS → phát `ParaclinicalResultsReadyEvent` | [08](08_XET_NGHIEM_VA_CDHA.md) |
| 11 | `notification-service`: WebSocket STOMP (`StompAuthChannelInterceptor`), 11 listener RabbitMQ, chống trùng `ProcessedEvents`, email Mailpit, cảnh báo hết kho; phối hợp Chương 3 | [09](09_NOTIFICATION_WEBSOCKET_EMAIL.md) |
| 12 | Gateway: `JwtAuthenticationFilter` xóa `X-User-*` từ client, 401 `SYS_1002` tại Gateway, CORS chỉ ở Gateway, không định tuyến `/internal/**`; ổn định Docker Compose (healthcheck, Gateway khởi động sau cùng, JVM UTC, `mem_limit`); seed data | [02](02_HA_TANG_DOCKER_EUREKA.md), [03](03_API_GATEWAY_VA_JWT.md) |
| 13 (16–19/11) | Thêm bảng phiếu xếp hàng vào lược đồ; `QueueTicketIssuedEvent`, `PatientCalledEvent` → thông báo gọi số; phân tích Notes của GVHD (6 rủi ro), viết lại bộ tài liệu v4.0 (52 bảng, UUIDv7, tách hồ sơ người dùng, Redis, Outbox, reporting); quay video demo | [09](09_NOTIFICATION_WEBSOCKET_EMAIL.md) |
| v4.0 (20–22/11) | Phase 0 (49 mã lỗi); Phase 2 **auth v4** (id UUID, `roles` là danh sách, hồ sơ tách bảng, quản lý nhân sự, `UserProfileUpdatedEvent` / `UserStatusChangedEvent` qua outbox, báo Lễ tân khi Bác sĩ bị khóa); Phase 4.3 ảnh CĐHA `file_key` + URL ký tạm HMAC; Phase 6 container Redis; Phase 8.1 Feign timeout 2 giây, `enum_audit.py`; Phase 8.2 Compose nạp `docs/schema_init.sql` + seed, healthcheck MySQL; Phase 8.3 kịch bản dừng / bật container cho `e2e/v4_resilience`; Phase 8.4 CLAUDE.md, tag `v4.0` | [05](05_AUTH_SERVICE.md), [08](08_XET_NGHIEM_VA_CDHA.md), [02](02_HA_TANG_DOCKER_EUREKA.md) |

Phần trình bày khi bảo vệ (theo kịch bản của nhóm): **Khởi nói khoảng 5 phút về Kiến trúc microservices, Gateway + bảo mật JWT, RabbitMQ, CSDL và hạ tầng Docker.**

---

## 3. Bản đồ module Khởi phụ trách

```
vetclinic-backend/
├── Dockerfile                         ← Khởi (dùng chung cho mọi module)
├── service-registry/                  ← Khởi (toàn bộ)
├── api-gateway/                       ← Khởi (toàn bộ)
├── common-library/
│   ├── dto/  exception/  security/    ← Khởi
│   ├── feign/CommonFeignConfig, FeignClientInterceptor, CustomFeignErrorDecoder   ← Khởi
│   ├── feign/ResilientFeignConfig, FeignFailurePredicate                          ← Hiển
│   ├── event/EventRouting, RabbitCommonConfig, các record sự kiện                 ← Khởi
│   ├── event/outbox/, event/processed/, lock/                                     ← Hiển
├── auth-service/                      ← Khởi (toàn bộ)
├── clinical-service/
│   ├── Check-in, phân công, hủy tiếp nhận (VisitServiceImpl.checkIn, assignDoctor, cancel)   ← Khởi
│   ├── ParaclinicServiceImpl, ImagingStorage, FileUrlSigner, FileController                 ← Khởi
│   ├── client/AuthClient, AppointmentClient                                                  ← Khởi
│   └── queue/ (Redis, Lua), khám 2 giai đoạn, hóa đơn, đơn thuốc                             ← Hiển
├── notification-service/              ← Khởi (toàn bộ)
docker-compose*.yml                    ← Khởi
```
