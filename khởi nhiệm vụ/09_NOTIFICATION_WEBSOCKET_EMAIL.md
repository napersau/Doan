# 09. `notification-service` (cổng 8085): WebSocket STOMP và Email

Phụ trách: Khởi toàn bộ (Tuần 11 dựng, 16–17/11 thêm thông báo gọi số theo phiếu, v4.0 thêm `UserStatusChangedEvent` báo Lễ tân, roles danh sách).
Đặc điểm: **không có CSDL** (D10). Chỉ nghe RabbitMQ, đẩy WebSocket, gửi email, giữ lịch sử ngắn trong bộ nhớ.

---

## 1. Các file

| File | Vai trò |
|---|---|
| [NotificationServiceApplication](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/NotificationServiceApplication.java) | `@EnableFeignClients` |
| [application.yml](../vetclinic-backend/notification-service/src/main/resources/application.yml) | RabbitMQ retry (L15-L22), Feign 2 s (L23-L29), SMTP (L30-L40), JWT secret (L49), Circuit Breaker (L54-L64), tắt health mail (L83-L86) |
| [WebSocketConfig](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/WebSocketConfig.java#L21-L61) | Endpoint `/ws`, simple broker `/topic`, `/queue`, heartbeat 10 s, gắn interceptor |
| [JwtTokenVerifier](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/JwtTokenVerifier.java#L26-L62) | Kiểm tra JWT HS256 cho kết nối STOMP |
| [StompAuthChannelInterceptor](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java#L26-L99) | Cổng bảo mật kênh STOMP |
| [NotificationRabbitConfig](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/NotificationRabbitConfig.java#L19-L62) | 11 queue + 11 DLQ + binding |
| [NotificationEventListener](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java) | 11 `@RabbitListener` |
| [NotificationDispatcher](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationDispatcher.java#L20-L39) | Đẩy tới người dùng / vai trò + ghi lịch sử |
| [ProcessedEvents](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/ProcessedEvents.java#L16-L35) | Chống xử lý trùng trong bộ nhớ |
| [PeopleLookup](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/PeopleLookup.java#L25-L56) | Gọi Feign tra người / đợt khám |
| [EmailService](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/EmailService.java#L19-L42) | Gửi thư UTF-8 qua SMTP |
| [NotificationHistory](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationHistory.java#L24-L100) | 50 thông báo gần nhất mỗi người / vai trò, trạng thái đã đọc |
| [NotificationController](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/controller/NotificationController.java#L17-L52) | `GET /api/v1/notifications`, `POST /{id}/read` |
| [AuthClient](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/client/AuthClient.java), [ClinicalClient](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/client/ClinicalClient.java) | Feign `/internal/**` |

---

## 2. Kết nối WebSocket và bảo mật

### 2.1. Đường đi

```
Trình duyệt ──ws://localhost:8080/ws──► Gateway (route notification-websocket, lb:ws://, /ws/** công khai)
            ──► notification-service /ws  (WebSocketConfig.registerStompEndpoints L35-L37, kiểm origin)
Frame STOMP:
  CONNECT  Authorization: Bearer <accessToken>     ← JWT nằm TRONG frame, không trên URL
  SUBSCRIBE /user/queue/notifications              ← kênh riêng
  SUBSCRIBE /topic/role/RECEPTIONIST               ← kênh vai trò của mình
```

Vì sao không đặt JWT ở `?token=...`: URL bị ghi vào log truy cập, lịch sử trình duyệt, header Referer → lộ token. API WebSocket của trình duyệt không cho gắn header HTTP tùy ý khi bắt tay, nên token đi trong frame `CONNECT` (D7).

### 2.2. `StompAuthChannelInterceptor.preSend` [L36-L49](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java#L36-L49)

| Lệnh STOMP | Xử lý | Dòng |
|---|---|---|
| `CONNECT` / `STOMP` | Lấy token từ header `Authorization: Bearer` hoặc `token` ([extractToken#L91-L98](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java#L91-L98)); `JwtTokenVerifier.verify` ([L39-L61](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/JwtTokenVerifier.java#L39-L61)) kiểm chữ ký, đọc `userId`, `roles`; gắn `Principal` = userId, quyền `ROLE_*` vào phiên | [authenticate#L51-L59](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java#L51-L59) |
| `SUBSCRIBE` | Chỉ cho `/user/queue/notifications` hoặc `/topic/role/<X>` mà người dùng **có vai trò X** | [authorizeSubscription#L61-L73](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java#L61-L73) |
| `SEND` | **Cấm hoàn toàn**: client chỉ nhận, không được tự phát thông báo cho người khác | L45 |
| Khác (UNSUBSCRIBE, DISCONNECT...) | Phải là phiên đã xác thực | L46 |

Ném `MessagingException` → Spring gửi frame `ERROR` và đóng kết nối.

Ví dụ bị chặn: chủ nuôi (vai trò `PET_OWNER`) thử `SUBSCRIBE /topic/role/ADMIN` để nghe cảnh báo kho → từ chối.

### 2.3. Broker

[WebSocketConfig.configureMessageBroker#L40-L47](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/WebSocketConfig.java#L40-L47): simple broker trong bộ nhớ cho `/topic` (chung) và `/queue` (riêng); heartbeat 10 s hai chiều để proxy không cắt kết nối nhàn rỗi và phát hiện phiên chết; tiền tố đích người dùng `/user`.

`convertAndSendToUser(userId, "/queue/notifications", msg)` ([NotificationDispatcher#L28-L32](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationDispatcher.java#L28-L32)): Spring dịch thành đích riêng của **mọi phiên** có `Principal.getName() == userId` (đăng nhập hai tab thì cả hai nhận).

---

## 3. Từ sự kiện RabbitMQ đến thông báo

### 3.1. Khuôn chung của một listener

```java
@RabbitListener(queues = NotificationRabbitConfig.XXX_QUEUE)       // mỗi sự kiện một queue riêng + DLQ
public void onXxx(XxxEvent event) {
    processed.runOnce("push:" + event.eventId(), () -> {             // đẩy WebSocket đúng 1 lần
        Optional<VisitSummary> visit = people.findVisit(...);         // làm giàu: lỗi thì Optional.empty(), vẫn gửi bản rút gọn
        dispatcher.toRole(RoleCode.RECEPTIONIST, message(...));
        dispatcher.toUser(ownerId, message(...));
    });
    processed.runOnce("mail:" + event.eventId(), () -> {             // email đúng 1 lần, TÁCH khỏi push
        UserSummary owner = people.requireUser(ownerId);              // bắt buộc: lỗi thì ném → RabbitMQ thử lại → DLQ
        emailService.send(owner.email(), subject, body);              // lỗi SMTP thì ném → thử lại
    });
}
```

- [ProcessedEvents.runOnce#L28-L34](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/ProcessedEvents.java#L28-L34): chưa có khóa thì chạy, **chạy xong mới đánh dấu** → lỗi giữa chừng thì lần thử lại chạy lại. Giữ 5000 khóa gần nhất (`LinkedHashMap.removeEldestEntry`).
- Tách khóa `push:` và `mail:`: đẩy WebSocket xong mà gửi mail lỗi thì RabbitMQ giao lại; lần sau bỏ qua phần push đã xong, chỉ gửi lại mail → người dùng không nhận thông báo trùng.
- [PeopleLookup](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/PeopleLookup.java#L25-L56): `require*` (bắt buộc, dùng cho email: thiếu là mất thư) và `find*` (làm giàu nội dung: auth / clinical sập vẫn gửi thông báo rút gọn). Đây là **suy giảm có kiểm soát (graceful degradation)**.
- Hạn chế đã biết: bộ nhớ chống trùng mất khi service khởi động lại; trong cửa sổ đó có thể gửi trùng một thông báo. Chấp nhận vì notification không sửa dữ liệu nghiệp vụ (D10).

### 3.2. Bảng 11 listener

| Sự kiện (queue `notification-service.<key>`) | Hàm | Đẩy tới | Email |
|---|---|---|---|
| `appointment.booked` | [onAppointmentBooked#L62](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L62-L95) | Lễ tân (nếu `PENDING` chờ duyệt), chủ nuôi | Xác nhận mã lịch, giờ hẹn |
| `appointment.status_changed` | [onAppointmentStatusChanged#L104](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L104) | Chủ nuôi | Có |
| `appointment.no_show` | [onAppointmentNoShow#L154](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L154) | Chủ nuôi | Có |
| `visit.checked_in` | [onVisitCheckedIn#L180](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L180) | Lễ tân (mục chờ thu phí), Bác sĩ được chọn hoặc vai trò Bác sĩ, chủ nuôi | – |
| `visit.patient_called` | [onPatientCalled#L215](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L215) | Chủ nuôi ("mời vào phòng P…"), KTV Lab / CĐHA hoặc Bác sĩ | – |
| `queue.ticket_issued` | [onTicketIssued#L255](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L255) | Chủ nuôi (số phiếu), phòng tương ứng (`LABORATORY` / `IMAGING` / Bác sĩ / Lễ tân) | – |
| `visit.results_ready` | [onResultsReady#L294-L317](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L294-L317) | Bác sĩ khám chính (huy hiệu "Có kết quả"), chủ nuôi ("quay lại phòng P101") | – |
| `visit.completed` | [onVisitCompleted#L320](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L320) | Lễ tân (cảnh báo nếu có công nợ), chủ nuôi | Phiếu thu điện tử |
| `pharmacy.medicine_invoice_paid` | [onMedicineInvoicePaid#L368](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L368) | Chủ nuôi | Phiếu thu thuốc |
| `pharmacy.low_stock` | [onLowStock#L404](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L404) | Admin | – |
| `user.status_changed` | [onUserStatusChanged#L421-L437](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L421-L437) | Lễ tân (chỉ khi người bị khóa là Bác sĩ) | – |

### 3.3. Ví dụ đi trọn: kết quả CLS sẵn sàng

```
clinical: KTV nhập chỉ số cuối → evaluateParaclinicalCompletion → INSERT outbox_events (ParaclinicalResultsReadyEvent) → COMMIT
OutboxRelay → exchange clinic.events, key visit.results_ready
   → queue notification-service.visit.results_ready
NotificationEventListener.onResultsReady (L294)
   runOnce("push:<eventId>"):
     people.findVisit(visitId)   Feign GET clinical /internal/pet-visits/{id}/summary   (lỗi → bỏ qua)
     people.findUser(doctorId)   Feign GET auth /internal/users/{id}                     (lỗi → "phòng của bác sĩ")
     dispatcher.toUser(doctorId, "Ca VIS-2026-… (Lu) đã có kết quả và đang ở đầu hàng đợi của bạn")
         → NotificationHistory.addForUser + SimpMessagingTemplate.convertAndSendToUser(...)
     dispatcher.toUser(ownerId, "Kết quả của Lu đã sẵn sàng. Vui lòng quay lại phòng khám P101...")
FE Bác sĩ (đang SUBSCRIBE /user/queue/notifications) → hiện chuông + làm mới hàng đợi
```

### 3.4. Email

[EmailService.send#L25-L41](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/EmailService.java#L25-L41): `JavaMailSender` + `MimeMessageHelper` UTF-8, văn bản thuần. Địa chỉ sai → `SYS_1001`; SMTP lỗi → `SYS_1004` **ném lên** để consumer thử lại rồi vào DLQ (không nuốt mất thư). Docker dùng Mailpit (`MAIL_HOST: mailpit`, xem thư ở `:8025` khi chạy file dev). Chủ nuôi chưa có email thì bỏ qua thư, vẫn đẩy WebSocket. Không có SMS (ngoài phạm vi).

### 3.5. Lịch sử thông báo

[NotificationHistory](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationHistory.java#L24-L100): mỗi "giỏ" (`user:<id>`, `role:<VAI_TRÒ>`) giữ 50 tin mới nhất; trạng thái đã đọc riêng từng người (tin chung của vai trò, mỗi người đọc riêng). FE vừa đăng nhập / kết nối lại gọi `GET /api/v1/notifications` để lấy tin đã lỡ ([NotificationController#L30-L36](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/controller/NotificationController.java#L30-L36)). Mất khi khởi động lại; chỉ đúng với một instance.

---

## 4. Vì sao tách thông báo thành service riêng

- **Cô lập lỗi:** SMTP chậm / chết không làm chậm thao tác thu tiền hay check-in; sự kiện nằm trong queue chờ.
- **Một nơi duy nhất quyết định "ai được báo gì"**: service nghiệp vụ chỉ phát sự kiện mô tả việc đã xảy ra, không biết có WebSocket hay email.
- **Mở rộng kênh**: thêm SMS / Zalo chỉ sửa notification-service.
- **Giữ kết nối WebSocket dài** tách khỏi service nghiệp vụ (tài nguyên khác nhau).

Hạn chế khi scale nhiều instance: simple broker và lịch sử nằm trong bộ nhớ từng instance. Hướng mở rộng: STOMP broker relay qua RabbitMQ, lưu lịch sử vào Redis / CSDL.

## 5. Thử tận tay

- Bộ e2e [notification_v4.mjs](../e2e/notification_v4.mjs) (31 kiểm tra đạt ngày 22/11/2026): chạy luồng nghiệp vụ qua Gateway, kiểm lịch sử thông báo của từng người qua `GET /api/v1/notifications`, kiểm email trên Mailpit nếu truy cập được.
- Unit test: [StompSecurityTest](../vetclinic-backend/notification-service/src/test/java/com/vetclinic/notification/security/StompSecurityTest.java) (CONNECT thiếu / sai token, SUBSCRIBE sai vai trò, SEND bị chặn), [NotificationEventListenerTest](../vetclinic-backend/notification-service/src/test/java/com/vetclinic/notification/event/NotificationEventListenerTest.java), [NotificationHistoryTest](../vetclinic-backend/notification-service/src/test/java/com/vetclinic/notification/service/NotificationHistoryTest.java).
- Thủ công: mở FE hai trình duyệt (Lễ tân, Bác sĩ), check-in một ca, xem chuông bên Lễ tân; mở Mailpit `:8025` (file dev) xem thư xác nhận đặt lịch.

## 6. Tự kiểm tra

1. Vì sao `SEND` bị cấm? Nếu cho phép thì kẻ xấu làm được gì?
2. Một thông báo được đẩy hai lần trong trường hợp nào? Vì sao chấp nhận?
3. auth-service sập: thông báo "đã có kết quả" còn đến Bác sĩ không? Email xác nhận lịch còn gửi không?
4. Vì sao khóa chống trùng tách `push:` và `mail:`?
5. Scale notification lên 2 instance thì vấn đề gì phát sinh, sửa thế nào?
