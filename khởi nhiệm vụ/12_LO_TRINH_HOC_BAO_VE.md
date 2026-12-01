# 12. Lộ trình học cho kỳ bảo vệ (phần của Khởi)

Mục tiêu khi bước vào phòng bảo vệ:
1. Nói trôi chảy **5 phút** phần Kiến trúc microservices, Gateway + JWT, RabbitMQ, CSDL, Docker.
2. Trả lời được mọi câu ★ và ★★ ở [11_CAU_HOI_BAO_VE.md](11_CAU_HOI_BAO_VE.md), mỗi câu kèm một ví dụ trong dự án.
3. Khi hội đồng chỉ vào một chức năng bất kỳ của mình, **mở đúng file code trong 10 giây** và giải thích luồng.
4. Tự chạy được demo và xử lý được sự cố thường gặp (container không healthy, quên `down -v`).

Ngày bảo vệ chưa ghi trong tài liệu, nên có hai bản: **14 ngày** (đủ) và **5 ngày** (gấp). Mỗi ngày khoảng 3–4 giờ.
Tài liệu nền lý thuyết đã có sẵn trong repo: thư mục [hoc-microservice/](../hoc-microservice/00_LO_TRINH_HOC.md) (mỗi chủ đề có phần "Thử tận tay"). Bộ "khởi nhiệm vụ" này là phần **đi sâu vào code của Khởi**.

---

## 0. Chuẩn bị (làm trước ngày 1, khoảng 1 giờ)

- [ ] `docker compose down -v && docker compose up -d --build`, chờ `docker compose ps` đủ 13 container `healthy`.
- [ ] Đăng nhập được giao diện `http://localhost:3000` bằng `admin / Admin@123`, `letan_hoa`, `bs_tien`, `ktv_lab_minh`, `ktv_cdha_dung`, `khach_lan`.
- [ ] Mở thêm file dev để xem RabbitMQ UI (`:15672`), Eureka (`:8761`), Mailpit (`:8025`):
      `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d`
- [ ] Mở VS Code ở thư mục gốc, ghim sẵn các tab: `JwtAuthenticationFilter`, `AuthServiceImpl`, `RabbitCommonConfig`, `CustomFeignErrorDecoder`, `VisitServiceImpl`, `ParaclinicServiceImpl`, `StompAuthChannelInterceptor`, `docker-compose.yml`.
- [ ] In (hoặc mở trên điện thoại) [10_LUONG_DAU_CUOI_QUA_PHAN_CUA_KHOI.md](10_LUONG_DAU_CUOI_QUA_PHAN_CUA_KHOI.md) để luyện chỉ vị trí code.

---

## 1. Lộ trình 14 ngày

### Tuần 1 – Hiểu sâu (mỗi ngày: đọc → mở code → chạy thử → tự trả lời)

| Ngày | Chủ đề | Đọc | Thực hành | Đầu ra cuối ngày |
|---|---|---|---|---|
| **1** | Bức tranh tổng thể: microservice là gì, 8 service, vì sao chia vậy, database per service | [01 Phần A](01_KIEN_THUC_MICROSERVICE_DA_AP_DUNG.md), [hoc-microservice/01](../hoc-microservice/01_MICROSERVICE_LA_GI.md), [05](../hoc-microservice/05_DATABASE_PER_SERVICE.md), [docs/THIET_KE_KIEN_TRUC_MICROSERVICES.md](../docs/THIET_KE_KIEN_TRUC_MICROSERVICES.md) mục danh mục service | Vào MySQL: `SHOW DATABASES;` đếm bảng mỗi CSDL; tìm một khóa ngoại logic (`pet_visits.doctor_id`) và một cột snapshot | **Tự vẽ tay** sơ đồ 13 container + mũi tên Feign / RabbitMQ không nhìn tài liệu. Trả lời A1–A5 |
| **2** | Docker Compose, Dockerfile, Eureka | [02](02_HA_TANG_DOCKER_EUREKA.md), [hoc-microservice/02](../hoc-microservice/02_SERVICE_DISCOVERY_EUREKA.md), [16](../hoc-microservice/16_DOCKER_COMPOSE_TRIEN_KHAI.md) | Đọc [docker-compose.yml](../docker-compose.yml) từ trên xuống, giải thích từng khối thành tiếng. `docker compose stop auth-service` → xem Eureka gỡ instance sau bao lâu → `start` lại. Gọi `/eureka/apps` | Trả lời G1–G4, B1–B3. Giải thích được vì sao Gateway lên sau cùng và healthcheck MySQL đếm `pets` |
| **3** | API Gateway + JWT | [03](03_API_GATEWAY_VA_JWT.md), [hoc-microservice/03](../hoc-microservice/03_API_GATEWAY.md), [04](../hoc-microservice/04_XAC_THUC_JWT_XUYEN_SERVICE.md) | Chạy 5 lệnh `curl` ở [03 §5](03_API_GATEWAY_VA_JWT.md): không token → 401, header giả → 401, `/internal` → 404, sai vai trò → 403. Dán token vào jwt.io đọc payload | Vẽ lại sơ đồ 6 bước của `filter()`; trả lời B4–B9 |
| **4** | auth-service (1): mô hình dữ liệu, đăng nhập, bảo mật mật khẩu | [05 §1–3](05_AUTH_SERVICE.md) | Đặt breakpoint (hoặc đọc log) ở `AuthServiceImpl.login`; đăng nhập sai 5 lần → thấy `AUTH_1112`; xem bảng `refresh_tokens` sau đăng nhập (chỉ có băm) | Kể lại 10 bước đăng nhập kèm câu SQL; trả lời C1, C2, C8, C9, C11 |
| **5** | auth-service (2): Refresh Token xoay vòng, khóa tài khoản, sự kiện | [05 §4–10](05_AUTH_SERVICE.md) | Gọi `/auth/refresh` hai lần với cùng token → lần 2 nhận `AUTH_1105`, xem mọi token của user `revoked = 1`. Admin khóa `bs_mai` → xem dòng `outbox_events` → xem thông báo ở màn hình Lễ tân → mở khóa lại | Vẽ sơ đồ nhánh của `refresh()`; trả lời C3–C7, C10, C12 (đây là phần dễ ăn điểm nhất) |
| **6** | `common-library`: `ApiResponse`, `ErrorCode`, bảo mật header, bẫy auto-config | [04](04_COMMON_LIBRARY_PHAN_KHOI.md), [hoc-microservice/15](../hoc-microservice/15_COMMON_LIBRARY.md) | Thử gửi JSON sai cú pháp → `SYS_1001`; tìm 3 chỗ `@ConditionalOn...` trong thư viện và nói vì sao cần | Thuộc bảng 14 mã lỗi ở [04 §3](04_COMMON_LIBRARY_PHAN_KHOI.md) |
| **7** | **Ôn tuần 1** + nghỉ | Đọc lại các câu ★ ở [11](11_CAU_HOI_BAO_VE.md) mục A, B, C, G | Nhờ Hiển hoặc Linh hỏi ngẫu nhiên 15 câu | Đánh dấu câu còn ấp úng để ôn lại ngày 13 |

### Tuần 2 – Giao tiếp, nghiệp vụ, luyện nói

| Ngày | Chủ đề | Đọc | Thực hành | Đầu ra cuối ngày |
|---|---|---|---|---|
| **8** | RabbitMQ: topology, DLQ, retry, 17 sự kiện, outbox (mức hiểu) | [06 §2](06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md), [hoc-microservice/08](../hoc-microservice/08_RABBITMQ_SU_KIEN_BAT_DONG_BO.md), đọc lướt [09](../hoc-microservice/09_TRANSACTIONAL_OUTBOX.md), [10](../hoc-microservice/10_IDEMPOTENT_CONSUMER.md) | RabbitMQ UI: xem exchange `clinic.events`, các binding của `visit.checked_in`, các queue `.dlq`. Check-in một ca rồi xem số tin đi qua từng queue. **Thí nghiệm:** `docker compose stop rabbitmq-broker` → check-in vẫn thành công → xem `outbox_events` còn `PENDING` → `start` lại → xem chuyển `PUBLISHED` và lịch hẹn thành `CHECKED_IN` | Vẽ sơ đồ topology; trả lời D1–D8 |
| **9** | OpenFeign: interceptor, error decoder, timeout, Circuit Breaker (mức hiểu) | [06 §3](06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md), [hoc-microservice/06](../hoc-microservice/06_GOI_DONG_BO_OPENFEIGN.md), [07](../hoc-microservice/07_CIRCUIT_BREAKER.md) | Gọi trực tiếp `/internal/users/active-doctors/count` từ trong container Gateway. **Thí nghiệm:** `docker compose stop auth-service` → thử đặt lịch (503 `SYS_1004`), thử xem danh sách ca khám (vẫn chạy nhờ snapshot) → `start` lại | Lập bảng "auth sập thì chức năng nào chết / sống" (câu E5); trả lời E1–E5 |
| **10** | Tiếp đón Check-in | [07](07_TIEP_DON_CHECK_IN.md) | Check-in vãng lai trên giao diện; check-in lần hai → `CLIN_1306`; xem 6 dòng INSERT trong các bảng (`pet_visits`, lịch sử, `visit_service_details`, lịch sử chỉ định, `service_invoices`, `outbox_events`) | Kể lại luồng check-in từ nút bấm tới `CHECKED_IN` bên appointment, nêu đúng file + dòng |
| **11** | Xét nghiệm, CĐHA, URL ký tạm | [08](08_XET_NGHIEM_VA_CDHA.md) | Chạy trọn: chỉ định XN + X-quang → thu tiền → KTV Lab bắt đầu, lấy mẫu (xem huy hiệu bên CĐHA), nhập chỉ số (RBC thấp → LOW) → KTV CĐHA tải ảnh trong `docs/demo-images/` → ca thành `RESULTS_READY`. Thử tải một tệp `.txt` đổi đuôi `.png` → `CLIN_1324`. Copy URL ảnh, sửa một ký tự của `sig` → 403 | Trả lời H1–H6; giải thích được thứ tự "kiểm tra tệp → ghi đĩa → giao dịch → xóa tệp nếu lỗi" |
| **12** | notification-service, WebSocket | [09](09_NOTIFICATION_WEBSOCKET_EMAIL.md), [hoc-microservice/13](../hoc-microservice/13_WEBSOCKET_THONG_BAO.md) | Mở 2 trình duyệt (Lễ tân + Bác sĩ), làm luồng ngày 11, quan sát chuông; F12 → tab Network → WS xem frame `CONNECT`, `SUBSCRIBE`, `MESSAGE`. Mở Mailpit xem email đặt lịch | Trả lời F1–F4; giải thích tách khóa `push:` / `mail:` |
| **13** | **Luyện trình bày 5 phút** + ôn câu còn yếu | [10](10_LUONG_DAU_CUOI_QUA_PHAN_CUA_KHOI.md) (đoạn "câu chốt"), sổ đánh dấu ngày 7 | Bấm giờ nói 5 phút theo dàn ý ở mục 3 bên dưới, ghi âm, nghe lại, cắt chỗ dài. Luyện **mở code theo yêu cầu**: người khác đọc tên chức năng ("khóa tài khoản", "kiểm magic byte", "DLQ") → mở đúng file + dòng trong 10 giây | Bản nói ≤ 5 phút; mở code đúng ≥ 9/10 lần |
| **14** | **Tổng duyệt** cùng nhóm | Toàn bộ [11](11_CAU_HOI_BAO_VE.md) | Diễn tập cả nhóm (Hiển 7 phút, Khởi 5 phút, Linh 3 phút + demo); hội đồng giả hỏi chéo. Chạy lại `down -v && up -d --build` trên máy demo; mở sẵn video demo dự phòng | Danh sách sự cố có thể gặp + cách xử lý (mục 4) |

---

## 2. Lộ trình gấp 5 ngày

| Ngày | Nội dung bắt buộc |
|---|---|
| 1 | [01](01_KIEN_THUC_MICROSERVICE_DA_AP_DUNG.md) toàn bộ + [02](02_HA_TANG_DOCKER_EUREKA.md) mục 1, 2, 4. Tự vẽ sơ đồ hệ thống |
| 2 | [03](03_API_GATEWAY_VA_JWT.md) + [05](05_AUTH_SERVICE.md) mục 3, 4, 8 (đăng nhập, refresh, khóa tài khoản). Chạy các lệnh curl |
| 3 | [06](06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md) + thí nghiệm dừng RabbitMQ / dừng auth-service |
| 4 | [07](07_TIEP_DON_CHECK_IN.md) mục 2, [08](08_XET_NGHIEM_VA_CDHA.md) mục 2.6, 3, 4, [09](09_NOTIFICATION_WEBSOCKET_EMAIL.md) mục 2, 3.1 |
| 5 | Luyện bài nói 5 phút + mọi câu ★ ở [11](11_CAU_HOI_BAO_VE.md) + tổng duyệt demo |

---

## 3. Dàn ý bài nói 5 phút (gợi ý chia thời gian)

| Phút | Nội dung | Slide / màn hình nên có |
|---|---|---|
| 0:00 – 1:00 | **Kiến trúc**: 2 service hạ tầng + 6 service nghiệp vụ, căn cứ chia theo nghiệp vụ và ranh giới nhất quán dữ liệu; mỗi service một CSDL (5 CSDL, 52 bảng) | Sơ đồ kiến trúc tổng thể |
| 1:00 – 2:00 | **Gateway + Eureka + JWT**: cổng duy nhất 8080, định tuyến `lb://`, xóa header giả mạo, kiểm JWT tại Gateway, service con phân quyền bằng `@PreAuthorize`; Refresh Token xoay vòng, phát hiện đánh cắp | Sơ đồ 6 bước của filter; sơ đồ refresh |
| 2:00 – 3:30 | **Giao tiếp**: đọc đồng bộ qua Feign (chỉ đọc, `/internal`, timeout 2 s, giải mã lỗi, Circuit Breaker); báo tin bất đồng bộ qua RabbitMQ (topic exchange, queue riêng + DLQ, retry, at-least-once → consumer idempotent); ví dụ check-in → lịch hẹn `CHECKED_IN` | Sơ đồ topology `visit.checked_in` tới 4 consumer |
| 3:30 – 4:15 | **Thông báo realtime**: WebSocket STOMP, JWT trong frame CONNECT, kênh riêng + kênh vai trò; ví dụ kết quả xét nghiệm về → Bác sĩ có huy hiệu | Ảnh màn hình chuông thông báo |
| 4:15 – 5:00 | **Hạ tầng Docker**: 13 container một lệnh, healthcheck, Gateway lên sau cùng, chỉ mở 8080 / 3000, JVM UTC; kiểm thử dừng / bật RabbitMQ, Redis, auth vẫn hồi phục | Ảnh `docker compose ps` toàn `healthy` |

Câu mở và câu kết: dùng đoạn "câu chốt" ở cuối [10](10_LUONG_DAU_CUOI_QUA_PHAN_CUA_KHOI.md).

---

## 4. Sự cố khi demo và cách xử lý nhanh

| Hiện tượng | Nguyên nhân thường gặp | Xử lý |
|---|---|---|
| Service `unhealthy`, log `SchemaManagementException` | Volume MySQL cũ, lược đồ chưa nạp lại | `docker compose down -v && docker compose up -d --build` |
| Request đầu tiên trả 503 "No servers available" | Gateway chưa thấy service trong Eureka | Chờ 5–10 giây (đã giảm bằng `registry-fetch-interval-seconds: 5`); kiểm `docker compose ps` |
| Đăng nhập báo `AUTH_1112` | Gõ sai 5 lần | Chờ 15 phút hoặc `docker compose restart auth-service` (bộ đếm trong bộ nhớ) |
| Compose báo "Thiếu JWT_SECRET trong .env" | Máy demo chưa có `.env` | `cp .env.example .env`, điền giá trị |
| Không thấy thông báo realtime | WebSocket mất kết nối / token hết hạn | Tải lại trang (FE kết nối lại và gọi `GET /notifications`) |
| Ảnh CĐHA không hiện sau 1 giờ | URL ký tạm hết hạn | Mở lại chi tiết ca để xin URL mới |
| Mạng / máy hỏng hẳn | – | Chiếu video demo dự phòng (Khởi đã quay) |

---

## 5. Bảng tự đánh giá (đánh dấu khi đạt)

**Nói được không cần tài liệu:**
- [ ] Vì sao microservice, chia service theo tiêu chí gì, database per service
- [ ] Vai trò Eureka; vì sao tắt cache chỉ đọc và self-preservation
- [ ] 6 bước của `JwtAuthenticationFilter`; vì sao 401 chứ không 403
- [ ] Access vs Refresh Token; xoay vòng; `noRollbackFor`; `UPDATE ... WHERE revoked = false`
- [ ] Khóa Bác sĩ → những gì xảy ra ở auth, clinical, notification, appointment
- [ ] Topic exchange, queue riêng, DLQ, retry 3 lần, at-least-once, idempotent
- [ ] Vì sao Feign chỉ đọc, ngoài giao dịch, timeout 2 s; error decoder giải quyết gì
- [ ] Check-in tạo những dòng nào; vì sao không ghi sang appointment trực tiếp
- [ ] Snapshot khoảng tham chiếu; không lưu nhãn LOW / HIGH
- [ ] Magic byte; URL ký tạm HMAC
- [ ] STOMP CONNECT / SUBSCRIBE / SEND được xử lý thế nào
- [ ] 13 container, healthcheck, thứ tự khởi động, chỉ mở 8080 / 3000

**Làm được trên máy:**
- [ ] Dựng lại hệ thống từ đầu, xử lý được lỗi volume cũ
- [ ] Demo trọn luồng check-in → xét nghiệm → CĐHA → kết quả về có thông báo
- [ ] Mở RabbitMQ UI chỉ ra exchange, binding, DLQ
- [ ] Dừng RabbitMQ / auth-service và giải thích hành vi hệ thống

**Thành thật về giới hạn (không nhận làm những gì chưa làm):**
- [ ] Không có Rate Limiting, SMS, Config Server, Kubernetes, tracing phân tán
- [ ] Access Token không thu hồi được trước hạn 30 phút
- [ ] Notification chống trùng và lịch sử trong bộ nhớ, một instance
