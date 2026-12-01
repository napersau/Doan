# 01. Bản đồ kiến thức microservice Khởi đã áp dụng

Mỗi mục theo khuôn: **Khái niệm** (nói ngắn để trả lời hội đồng) → **Áp dụng ở đâu** (link code) → **Vì sao chọn / đánh đổi** → **Câu hỏi dễ gặp**.
Mục có dấu ★ là trọng tâm phần trình bày 5 phút của Khởi.

---

## Phần A. Kiến trúc tổng thể

### A1. Phân rã hệ thống theo nghiệp vụ (Decomposition by Business Capability) ★

**Khái niệm.** Microservice là cách chia một ứng dụng lớn thành nhiều service nhỏ, mỗi service lo trọn một năng lực nghiệp vụ, chạy thành tiến trình riêng, triển khai riêng, có CSDL riêng, giao tiếp qua mạng (HTTP, message broker).

**Áp dụng.** Khởi thiết kế ở Tuần 7 (tài liệu [THIET_KE_KIEN_TRUC_MICROSERVICES.md](../docs/THIET_KE_KIEN_TRUC_MICROSERVICES.md)), v4.0 có:

| Loại | Service | Năng lực nghiệp vụ |
|---|---|---|
| Hạ tầng | `service-registry` (8761) | Danh bạ địa chỉ service |
| Hạ tầng | `api-gateway` (8080) | Cổng vào duy nhất, xác thực |
| Nghiệp vụ | `auth-service` (8081) | Tài khoản, vai trò, hồ sơ, token |
| Nghiệp vụ | `appointment-service` (8082) | Đặt lịch, sức chứa khung giờ |
| Nghiệp vụ | `clinical-service` (8083) | Thú cưng, tiếp đón, khám, CLS, hóa đơn dịch vụ, đơn thuốc, hàng đợi |
| Nghiệp vụ | `billing-pharmacy-service` (8084) | Thuốc, tồn kho, hóa đơn thuốc |
| Nghiệp vụ | `notification-service` (8085) | WebSocket, email |
| Nghiệp vụ | `reporting-service` (8086) | Mô hình đọc báo cáo (CQRS) |

**Vì sao chia như vậy.** Ranh giới đặt ở chỗ dữ liệu cần nhất quán mạnh: tiền + trạng thái ca khám nằm chung `clinical-service` (thu tiền xong ca chuyển `COMPLETED` trong **một giao dịch cục bộ**, không cần giao dịch phân tán); thu tiền thuốc + trừ kho nằm chung `billing-pharmacy-service`. Thứ gì chỉ cần "biết sau vài trăm mili giây" (lịch hẹn chuyển `CHECKED_IN`, thông báo, báo cáo) thì đi qua sự kiện.

**Đánh đổi.** Vận hành phức tạp hơn monolith (13 container, mạng, dữ liệu phân tán). Với quy mô một phòng khám, monolith cũng chạy được; nhóm chọn microservice để học và minh họa các kỹ thuật phân tán, và đã khoanh nhất quán mạnh vào trong từng service để không phải dùng Saga.

**Câu hỏi dễ gặp.** "Vì sao `clinical-service` to vậy, sao không tách hóa đơn dịch vụ ra billing?" → Vì thu phí khám là điều kiện phát phiếu xếp hàng và thu hết hóa đơn là điều kiện ca `COMPLETED`; tách ra thì một thao tác thu tiền phải ghi hai CSDL, cần Saga / bù trừ. Giữ chung để có ACID.

---

### A2. Database per Service ★

**Khái niệm.** Mỗi service sở hữu CSDL của mình; service khác **không** đọc / ghi thẳng bảng của nó, chỉ hỏi qua API hoặc nghe sự kiện.

**Áp dụng.** Một container MySQL 8 nhưng 5 CSDL logic (`pet_clinic_auth_db`, `_appointment_db`, `_clinical_db`, `_billing_pharmacy_db`, `_reporting_db`), mỗi service một chuỗi kết nối riêng, ví dụ [auth-service application.yml#L12](../vetclinic-backend/auth-service/src/main/resources/application.yml#L12). Lược đồ: [docs/schema_init.sql](../docs/schema_init.sql) (52 bảng, 40 khóa ngoại **chỉ trong nội bộ từng CSDL**).

- Tham chiếu chéo service là **khóa ngoại logic**: `pet_visits.doctor_id` lưu UUID của `users.id` bên auth nhưng không có FK thật.
- **Cột snapshot**: `pet_visits.doctor_name_snapshot`, `pets.owner_name_snapshot`... chụp tên lúc ghi để danh sách không phải gọi auth-service (NFR-10). Khi tên đổi, auth phát `UserProfileUpdatedEvent` (code của Khởi: [UserEventPublisher.profileUpdated](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/UserEventPublisher.java#L40-L45)) để các service khác cập nhật snapshot.

**Đánh đổi.** Không JOIN được giữa các service, dữ liệu snapshot nhất quán sau (eventual consistency). Một container MySQL là điểm lỗi chung, chấp nhận vì môi trường demo; tách container chỉ là đổi `DB_HOST`.

**Câu hỏi.** "Một MySQL thì có còn là database per service?" → Có, ranh giới là **quyền sở hữu lược đồ**, không phải số máy chủ. Không service nào dùng chuỗi kết nối tới CSDL của service khác.

---

### A3. Service Discovery với Eureka ★

**Khái niệm.** Service không ghi cứng IP của nhau. Khi khởi động, mỗi service **đăng ký** tên + địa chỉ với registry; bên gọi **hỏi registry** theo tên rồi tự chọn một instance (client-side load balancing).

**Áp dụng.**
- Server: [ServiceRegistryApplication.java#L7](../vetclinic-backend/service-registry/src/main/java/com/vetclinic/registry/ServiceRegistryApplication.java#L7) (`@EnableEurekaServer`), cấu hình [service-registry application.yml](../vetclinic-backend/service-registry/src/main/resources/application.yml) tắt `register-with-eureka` / `fetch-registry` (registry không tự đăng ký chính nó), tắt self-preservation và `use-read-only-response-cache: false`.
- Client: mọi service có `eureka.client.service-url.defaultZone` và `registry-fetch-interval-seconds: 5`.
- Bên gọi dùng tên: Gateway `uri: lb://auth-service` ([api-gateway application.yml#L14](../vetclinic-backend/api-gateway/src/main/resources/application.yml#L14)); Feign `@FeignClient(name = "auth-service")` ([clinical AuthClient#L14](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AuthClient.java#L14)).

**Vì sao tắt cache chỉ đọc.** Mặc định Eureka trả danh sách từ cache làm mới 30 giây: service vừa lên phải chờ tới 30 giây mới được Gateway thấy, request đầu báo "No servers available". Chi tiết ở [02](02_HA_TANG_DOCKER_EUREKA.md).

**Câu hỏi.** "Docker đã có DNS theo tên container, cần Eureka làm gì?" → DNS Docker chỉ trả một địa chỉ, không biết instance nào còn sống, không cân bằng tải khi scale nhiều bản. Eureka có heartbeat, gỡ instance chết, Spring Cloud LoadBalancer chọn instance theo round-robin.

---

### A4. API Gateway pattern ★

**Khái niệm.** Một cổng vào duy nhất cho client. Gateway định tuyến request tới đúng service và xử lý các mối quan tâm cắt ngang (cross-cutting concerns): xác thực, CORS, chặn đường dẫn nội bộ.

**Áp dụng.** Spring Cloud Gateway (WebFlux, non-blocking): 7 route theo tiền tố URI ([application.yml#L12-L40](../vetclinic-backend/api-gateway/src/main/resources/application.yml#L12-L40)), `GlobalFilter` xác thực [JwtAuthenticationFilter](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java), CORS tập trung [application.yml#L44-L51](../vetclinic-backend/api-gateway/src/main/resources/application.yml#L44-L51). Chỉ Gateway (8080) và giao diện (3000) mở cổng ra máy host ([docker-compose.yml#L129-L130](../docker-compose.yml#L129-L130)).

**Vì sao.** Client chỉ biết một địa chỉ; service con đổi số lượng / vị trí không ảnh hưởng client; bảo mật làm một chỗ. Chi tiết ở [03](03_API_GATEWAY_VA_JWT.md).

---

## Phần B. Bảo mật phân tán

### B1. Xác thực tập trung, phân quyền phân tán (stateless JWT + header nội bộ) ★

**Khái niệm.** Token tự chứa thông tin (JWT) được ký bằng khóa bí mật; ai có khóa thì kiểm tra được chữ ký mà **không cần hỏi CSDL hay auth-service** (stateless). Gateway kiểm tra một lần, rồi chuyển danh tính xuống service con bằng header nội bộ.

**Áp dụng (chuỗi 4 bước).**
1. auth-service ký Access Token HS256, claim `userId` (chuỗi UUID), `roles` (danh sách): [JwtTokenProvider.generateAccessToken#L33-L53](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/JwtTokenProvider.java#L33-L53).
2. Gateway **xóa** `X-User-Id` / `X-User-Roles` client gửi, kiểm tra chữ ký + hạn, gắn lại header từ claim: [JwtAuthenticationFilter.filter#L52-L81](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L52-L81).
3. Service con đọc header, nạp `SecurityContext` với quyền `ROLE_<mã>`: [HeaderAuthenticationFilter#L28-L48](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L28-L48).
4. `@PreAuthorize("hasRole('ADMIN')")` trên từng endpoint, ví dụ [StaffController#L41](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/StaffController.java#L41).

**Ranh giới tin cậy (trust boundary).** Service con tin header vì chỉ Gateway nói chuyện được với nó (cổng không publish). Nếu mở cổng 8081 ra ngoài, ai cũng gửi được `X-User-Roles: ADMIN`. Ghi chú này nằm ngay đầu [docker-compose.yml#L9-L10](../docker-compose.yml#L9-L10).

**Phòng thủ nhiều lớp (defense in depth).** Gateway chặn token sai (401), service con chặn sai vai trò (403), service còn kiểm tra quyền theo dữ liệu (Lễ tân chỉ sửa được khách hàng: [UserServiceImpl.updateProfile#L212](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L212); chủ nuôi chỉ xem ảnh thú cưng của mình: [ParaclinicServiceImpl#L504](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L504)).

### B2. Refresh Token xoay vòng và phát hiện dùng lại (Token Rotation + Reuse Detection) ★

**Khái niệm.** Access Token sống ngắn (30 phút) để nếu lộ thì thiệt hại ít; Refresh Token sống dài (7 ngày), **lưu ở server** nên thu hồi được. Mỗi lần dùng Refresh Token thì cấp token mới, token cũ vô hiệu. Nếu token đã vô hiệu bị đem dùng lại → có người đang giữ bản sao → thu hồi mọi phiên.

**Áp dụng.** [AuthServiceImpl.refresh#L94-L131](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L94-L131): chỉ lưu SHA-256 của token ([TokenHasher](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/TokenHasher.java)), thu hồi nguyên tử bằng `UPDATE ... WHERE revoked = false` ([RefreshTokenRepository#L26-L28](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/RefreshTokenRepository.java#L26-L28)), `@Transactional(noRollbackFor = AppException.class)` để việc thu hồi không bị rollback khi ném lỗi. Chi tiết ở [05](05_AUTH_SERVICE.md).

### B3. Các kỹ thuật bảo mật khác Khởi dùng

| Kỹ thuật | Chỗ trong code | Chống cái gì |
|---|---|---|
| BCrypt strength 12 | [PasswordConfig#L12-L17](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/config/PasswordConfig.java#L12-L17) | Lộ CSDL không đọc được mật khẩu |
| Kiểm tra độ dài theo **byte** (≤ 72) | [AccountRules.exceedsBcryptLimit#L31-L33](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/AccountRules.java#L31-L33) | BCrypt bỏ qua phần sau byte 72; Spring Security 7 ném lỗi |
| Hash giả cho username không tồn tại | [AuthServiceImpl#L42, L58, L68](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L68) | Dò tài khoản qua thời gian phản hồi (timing attack) |
| Cùng một lỗi `AUTH_1103` cho sai tên / sai mật khẩu | [AuthServiceImpl#L69-L73](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L69-L73) | Dò tên đăng nhập |
| Khóa tạm 15 phút sau 5 lần sai (Caffeine) | [LoginAttemptService](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/LoginAttemptService.java) | Dò mật khẩu (brute force) |
| URL ký tạm HMAC cho ảnh | [FileUrlSigner](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/FileUrlSigner.java) | Thẻ `<img>` không gắn được JWT; chặn tải ảnh của người khác |
| Kiểm tra magic byte + tên tệp do server sinh | [ImagingStorage](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java) | Tải tệp độc đổi đuôi, path traversal |
| JWT trong frame STOMP `CONNECT`, cấm `SEND` | [StompAuthChannelInterceptor](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java) | Nghe lén kênh vai trò khác, giả lập thông báo |
| Container chạy user thường | [Dockerfile#L21-L25](../vetclinic-backend/Dockerfile#L21-L25) | Thoát container với quyền root |

---

## Phần C. Giao tiếp giữa các service

### C1. Giao tiếp đồng bộ: OpenFeign ★

**Khái niệm.** Service A gọi HTTP tới service B và **chờ** kết quả. OpenFeign cho phép khai báo client bằng interface Java, Spring sinh phần gọi HTTP.

**Quy tắc nhóm đặt ra (Khởi thiết kế):**
1. **Chỉ đọc**: không service nào ghi sang service khác qua Feign (ghi thì đi bằng sự kiện).
2. Gọi `/internal/**`: Gateway không định tuyến các đường dẫn này nên ngoài Internet không gọi được ([CommonSecurityConfig#L46](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/CommonSecurityConfig.java#L46) cho phép không cần header).
3. **Ngoài `@Transactional`**: không giữ kết nối CSDL trong lúc chờ mạng ([VisitServiceImpl.checkIn#L144-L148](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L144-L148)).
4. Timeout 2 giây (connect + read): [clinical application.yml#L55-L60](../vetclinic-backend/clinical-service/src/main/resources/application.yml#L55-L60).
5. Lỗi nghiệp vụ đi xuyên qua lời gọi: [CustomFeignErrorDecoder#L25-L38](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/CustomFeignErrorDecoder.java#L25-L38) đọc lại `errorCode` trong body và ném đúng `AppException`.
6. Chuyển tiếp danh tính: [FeignClientInterceptor#L19-L27](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/FeignClientInterceptor.java#L19-L27).

Circuit Breaker bọc lời gọi Feign là **phần của Hiển** ([ResilientFeignConfig](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/ResilientFeignConfig.java)); Khởi cần biết nó tồn tại và mạch mở thì trả 503 `SYS_1004`.

### C2. Giao tiếp bất đồng bộ hướng sự kiện (Event-Driven, Publish/Subscribe) ★

**Khái niệm.** Service phát một sự kiện "việc X đã xảy ra" lên message broker rồi đi tiếp, không chờ ai. Service nào quan tâm thì đăng ký nhận. Người phát không biết có bao nhiêu người nhận → giảm phụ thuộc (loose coupling).

**Áp dụng (topology do Khởi dựng):**
- Một **topic exchange** `clinic.events` + một **dead letter exchange** `clinic.events.dlx`: [RabbitCommonConfig#L23-L31](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L23-L31).
- Routing key theo mẫu `<miền>.<việc>`: [EventRouting#L17-L36](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/EventRouting.java#L17-L36).
- **Mỗi consumer một queue riêng** tên `<service>.<routing-key>`, bền vững, kèm DLQ: [RabbitCommonConfig.durableQueueWithDlq#L46-L51](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L46-L51); ví dụ notification khai 11 queue: [NotificationRabbitConfig#L36-L61](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/NotificationRabbitConfig.java#L36-L61).
- Retry 3 lần rồi vào DLQ: [notification application.yml#L15-L22](../vetclinic-backend/notification-service/src/main/resources/application.yml#L15-L22).
- Hợp đồng sự kiện là `record` Java trong `common-library`, JSON qua `JacksonJsonMessageConverter` với `trustedPackages` ([RabbitCommonConfig#L33-L40](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L33-L40)).
- **Tương thích ngược khi đổi sự kiện**: thêm trường thì giữ constructor cũ, trường mới cho phép `null` ([VisitCheckedInEvent#L30-L34](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/VisitCheckedInEvent.java#L30-L34)), vì tin nhắn dạng cũ có thể còn nằm trong queue.

Chi tiết ở [06](06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md).

### C3. Nhất quán sau (Eventual Consistency) và điều phối kiểu choreography

**Khái niệm.** Khi một nghiệp vụ chạm nhiều service, không có giao dịch ACID chung. Mỗi service commit phần của mình, phát sự kiện, service khác cập nhật sau (thường dưới 1 giây). Không có "nhạc trưởng" trung tâm (orchestrator) mà mỗi service tự phản ứng với sự kiện (choreography).

**Áp dụng của Khởi:** Check-in tạo `pet_visits` trong CSDL clinical rồi phát `VisitCheckedInEvent` qua outbox; appointment-service nhận sự kiện mới chuyển lịch hẹn `CONFIRMED → CHECKED_IN` ([07](07_TIEP_DON_CHECK_IN.md)). Khóa Bác sĩ ở auth → `UserStatusChangedEvent` → clinical chuyển phiếu về danh sách chờ (Hiển), notification báo Lễ tân (Khởi).

**Vì sao không Saga.** Saga cần cho chuỗi nghiệp vụ có bước bù trừ (hoàn tác). Nhóm thiết kế để mọi thao tác tiền / kho nằm trọn một service nên phần còn lại chỉ là "báo tin", không có gì phải hoàn tác.

### C4. Đảm bảo gửi sự kiện: Transactional Outbox (phần của Hiển, Khởi dùng)

auth-service của Khởi ghi sự kiện bằng `outboxWriter.write(...)` **trong cùng giao dịch** đổi trạng thái tài khoản ([UserEventPublisher#L33-L45](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/UserEventPublisher.java#L33-L45)); `OutboxWriter` có `Propagation.MANDATORY` ([OutboxWriter#L40-L62](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/outbox/OutboxWriter.java#L40-L62)) nên gọi ngoài giao dịch là lỗi. Cần nói được: *dòng `outbox_events` và thay đổi nghiệp vụ cùng commit hoặc cùng rollback; `OutboxRelay` đọc dòng `PENDING` mỗi 500 ms và gửi RabbitMQ* → không bao giờ "đã lưu mà mất sự kiện" hoặc "đã gửi sự kiện mà rollback".

Ngoại lệ D9: `QueueTicketIssuedEvent`, `PatientCalledEvent` gửi thẳng sau commit bằng [DomainEventRabbitPublisher](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/DomainEventRabbitPublisher.java#L30-L34) (`@TransactionalEventListener(AFTER_COMMIT)`), vì chỉ là thông báo, mất cũng không sai dữ liệu.

### C5. Consumer idempotent (at-least-once delivery)

**Khái niệm.** RabbitMQ đảm bảo giao **ít nhất một lần**: mạng chập chờn, consumer chết trước khi ACK → tin nhắn giao lại. Consumer phải chịu được việc nhận trùng.

**Hai cách trong dự án:**
- Service có CSDL (Hiển): bảng `processed_events` + `IdempotentConsumer` trong cùng giao dịch (xem [VisitCheckedInListener](../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/event/VisitCheckedInListener.java#L28-L38)).
- notification-service (Khởi, không có CSDL — D10): [ProcessedEvents.runOnce#L28-L34](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/ProcessedEvents.java#L28-L34) giữ 5000 khóa gần nhất trong bộ nhớ, khóa theo **(sự kiện, kênh)**: `push:<eventId>` và `mail:<eventId>` tách riêng, nên đẩy WebSocket xong mà gửi mail lỗi thì lần thử lại chỉ gửi mail, không đẩy trùng.

---

## Phần D. Thông báo thời gian thực

### D1. WebSocket + STOMP, đích riêng người dùng và đích theo vai trò

**Khái niệm.** HTTP là hỏi – đáp; muốn server **chủ động đẩy** thì cần kết nối giữ mở (WebSocket). STOMP là giao thức nhắn tin chạy trên WebSocket với khái niệm `SUBSCRIBE` / đích (destination).

**Áp dụng.** Broker trong bộ nhớ, heartbeat 10 giây ([WebSocketConfig#L40-L47](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/WebSocketConfig.java#L40-L47)); hai loại đích: `/user/queue/notifications` (riêng một người) và `/topic/role/<VAI_TRÒ>` (chung một vai trò) ([NotificationDispatcher#L28-L38](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationDispatcher.java#L28-L38)). Gateway chuyển `/ws/**` bằng `lb:ws://notification-service` ([application.yml#L37-L40](../vetclinic-backend/api-gateway/src/main/resources/application.yml#L37-L40)).

**Đánh đổi.** Simple broker nằm trong bộ nhớ một instance: scale notification lên 2 bản thì người dùng nối bản A không nhận tin bản B phát. Hướng mở rộng: dùng RabbitMQ STOMP plugin làm broker relay.

---

## Phần E. Hạ tầng và vận hành

### E1. Container hóa và điều phối bằng Docker Compose ★

**Khái niệm.** Mỗi service đóng thành image chứa sẵn JRE + jar; Compose mô tả cả hệ thống (13 container, mạng, volume, biến môi trường, thứ tự khởi động) trong một file, chạy bằng một lệnh.

**Áp dụng:** [docker-compose.yml](../docker-compose.yml), [Dockerfile](../vetclinic-backend/Dockerfile) (multi-stage, một file cho mọi module qua `--build-arg MODULE`). Các kỹ thuật: healthcheck + `depends_on: condition: service_healthy`, Gateway lên sau cùng, YAML anchor (`x-spring-env`) để không lặp cấu hình, `mem_limit`, mạng riêng `vetclinic-net`, volume cho MySQL / RabbitMQ / Redis / ảnh. Chi tiết ở [02](02_HA_TANG_DOCKER_EUREKA.md).

### E2. Cấu hình ngoài mã nguồn (Externalized Configuration) và bí mật

Mọi địa chỉ, mật khẩu đọc từ biến môi trường có giá trị mặc định cho dev (`${DB_HOST:localhost}`); bí mật bắt buộc bằng cú pháp `${JWT_SECRET:?Thiếu ...}` ([docker-compose.yml#L128](../docker-compose.yml#L128)) để Compose từ chối chạy nếu thiếu; `.env` không commit. Khóa JWT dùng chung cho auth, gateway, notification, kiểm tra ≥ 32 byte lúc khởi động ([GatewayAuthProperties#L15-L20](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/config/GatewayAuthProperties.java#L15-L20)).

### E3. Health check và khả năng quan sát

`/actuator/health` ở mọi service, dùng làm healthcheck Docker; notification tắt health mail ([application.yml#L83-L86](../vetclinic-backend/notification-service/src/main/resources/application.yml#L83-L86)) để thiếu SMTP không làm service bị coi là chết.

### E4. Thư viện dùng chung và bẫy auto-configuration

`common-library` được mọi service quét (`scanBasePackages = "com.vetclinic"`), kể cả Gateway (WebFlux) và Eureka. Bean servlet phải có `@ConditionalOnWebApplication(type = SERVLET)`, bean Feign / RabbitMQ có `@ConditionalOnClass`, nếu không Gateway sẽ sập lúc khởi động vì thiếu servlet API. Chi tiết ở [04](04_COMMON_LIBRARY_PHAN_KHOI.md).

### E5. Thời gian: JVM chạy UTC, giờ phòng khám tường minh

JVM và phiên JDBC đều UTC ([Dockerfile#L26](../vetclinic-backend/Dockerfile#L26), [auth application.yml#L12](../vetclinic-backend/auth-service/src/main/resources/application.yml#L12)); giờ Việt Nam chỉ dùng qua bean `Clock` và `@Scheduled(zone = "Asia/Ho_Chi_Minh")` ([RefreshTokenCleanupScheduler#L23](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/scheduler/RefreshTokenCleanupScheduler.java#L23)). Lý do: nhiều container, nhiều JVM; nếu mỗi nơi theo múi giờ máy thì `Instant` ghi xuống MySQL lệch 7 giờ.

---

## Phần F. Những gì KHÔNG làm và lý do (hội đồng hay hỏi)

| Kỹ thuật | Không làm vì | Nói thế nào |
|---|---|---|
| Saga / 2PC | Thao tác tiền, kho đã nằm trọn một service | "Thiết kế ranh giới để tránh giao dịch phân tán" |
| Spring Cloud Config Server | Biến môi trường + `.env` đủ cho 1 môi trường | Hướng phát triển |
| Rate Limiting ở Gateway | Đã bỏ khỏi tài liệu (22/11/2026), **không có trong code** | Không nhận là đã làm; chỉ có khóa đăng nhập sai 5 lần |
| Kubernetes / service mesh | Quá lớn cho đồ án; Compose đủ minh họa | Hướng phát triển |
| SMS, quên mật khẩu tự phục vụ | Ngoài phạm vi | Admin / Lễ tân đặt lại mật khẩu |
| Tracing phân tán (Zipkin) | Chưa làm | Hướng phát triển: Micrometer Tracing |
