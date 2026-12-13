# UC-P04 (2/3): Từ sự kiện RabbitMQ đến thông báo WebSocket + email **[Khởi]**

> Mục tiêu: hiểu đường đi **một sự kiện nghiệp vụ** (ví dụ chủ nuôi đặt lịch) trở thành:
> - **thông báo đẩy** tới đúng người / đúng vai trò (WebSocket);
> - **email** cho chủ nuôi;
> - không gửi trùng khi RabbitMQ giao lại; lỗi SMTP thì thử lại rồi vào DLQ.
>
> notification-service **không có CSDL** và **không có API ghi**. Nó chỉ *nghe* 11 loại sự kiện rồi phát thông báo.

## 1. Ví dụ xuyên suốt: chủ nuôi đặt lịch online

Không có lời gọi FE nào tới notification. Chuỗi bắt đầu từ `POST /api/v1/appointments` (appointment-service) → ghi `outbox_events` (`appointment.booked`) → `OutboxRelay` gửi lên `clinic.events` → notification nhận.

## 2. Đi qua những file nào

| # | File | Vai trò |
|---|---|---|
| 1 | [EventRouting.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/EventRouting.java) | hằng số exchange `clinic.events`, routing key (`appointment.booked`...) |
| 2 | [RabbitCommonConfig.java:46](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L46) | `buildDurableQueue` (gắn DLX), `buildDeadLetterQueue`, JSON converter |
| 3 | [NotificationRabbitConfig.java](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/NotificationRabbitConfig.java) | 11 queue `notification-service.<routing-key>` + 11 DLQ + binding |
| 4 | [notification application.yml](../../../vetclinic-backend/notification-service/src/main/resources/application.yml#L10) | retry `max-retries: 3`, 1 s → 2 s → 4 s, `default-requeue-rejected: false`; SMTP (`spring.mail.*`) |
| 5 | [NotificationEventListener.java](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L63) | 11 `@RabbitListener`; ví dụ `onAppointmentBooked` L63 |
| 6 | [ProcessedEvents.java:28](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/ProcessedEvents.java#L28) | `runOnce(key, action)`: chống trùng trong bộ nhớ |
| 7 | [PeopleLookup.java](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/PeopleLookup.java#L30) | `requireUser` (bắt buộc, lỗi thì ném) / `findUser`, `findVisit` (làm giàu, lỗi thì rỗng) |
| 8 | [AuthClient](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/client/AuthClient.java), [ClinicalClient](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/client/ClinicalClient.java) | Feign `/internal/users/{id}`, `/internal/pet-visits/{id}/summary` |
| 9 | [NotificationDispatcher.java](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationDispatcher.java#L28) | `sendToUser` L28, `sendToRole` L34 (lưu lịch sử + đẩy STOMP) |
| 10 | [EmailService.java:25](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/EmailService.java#L25) | `send` (lỗi SMTP → ném `SYS_1004`) |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant AP as appointment-service
    participant OR as OutboxRelay [Hiển]
    participant EX as exchange clinic.events (topic)
    participant Q as queue notification-service.appointment.booked
    participant NL as NotificationEventListener
    participant PE as ProcessedEvents
    participant ND as NotificationDispatcher
    participant BK as SimpleBroker → WebSocket
    participant PL as PeopleLookup → auth (Feign)
    participant EM as EmailService → SMTP
    participant DLQ as ...appointment.booked.dlq

    AP->>OR: (cùng TX đặt lịch) INSERT outbox_events
    OR->>EX: publish routing key "appointment.booked" + chờ confirm
    EX->>Q: binding khớp routing key
    Q->>NL: onAppointmentBooked(AppointmentBookedEvent) (JSON → record)
    NL->>PE: runOnce("push:"+eventId)
    PE->>ND: sendToRole(RECEPTIONIST, "Lịch hẹn mới chờ duyệt")
    ND->>BK: /topic/role/RECEPTIONIST
    PE->>ND: sendToUser(ownerId, "Đã ghi nhận lịch hẹn")
    ND->>BK: /user/{ownerId}/queue/notifications
    NL->>PE: runOnce("mail:"+eventId)
    PE->>PL: requireUser(ownerId) → email, họ tên
    PE->>EM: send(email, "[VetClinic] Xác nhận đặt lịch khám APT-...")
    alt SMTP lỗi / auth sập
        EM-->>NL: ném AppException
        NL-->>Q: listener lỗi → thử lại sau 1 s, 2 s, 4 s
        Note over PE: "push:" đã đánh dấu xong → lần thử lại KHÔNG đẩy trùng
        Q-->>DLQ: vẫn lỗi sau 3 lần thử lại → dead-letter
    end
```

## 4. Giải thích code

### 4.1. Topology RabbitMQ **[Khởi]**

```java
// NotificationRabbitConfig
public static final String APPOINTMENT_BOOKED_QUEUE = "notification-service" + "." + EventRouting.APPOINTMENT_BOOKED;
@Bean Queue appointmentBookedQueue() { return RabbitCommonConfig.buildDurableQueue(APPOINTMENT_BOOKED_QUEUE); }
@Bean Queue appointmentBookedDlq()   { return RabbitCommonConfig.buildDeadLetterQueue(APPOINTMENT_BOOKED_QUEUE); }
@Bean Binding ...bind(queue).to(clinicEventsExchange).with(EventRouting.APPOINTMENT_BOOKED);
```

- **Topic exchange `clinic.events`**: producer chỉ biết routing key, **không biết ai nghe**. Thêm consumer mới chỉ cần khai queue + binding, không phải sửa producer.
- **Mỗi service một queue riêng** cho cùng sự kiện. Ví dụ `visit.checked_in` có 4 queue: appointment, notification, reporting, clinical. Mỗi bên nhận một bản và xử lý độc lập; một bên sập không ảnh hưởng bên khác.
- `buildDurableQueue` ([RabbitCommonConfig.java:46](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L46)):
  - `durable`: không mất khi RabbitMQ khởi động lại;
  - `x-dead-letter-exchange = clinic.events.dlx`, `x-dead-letter-routing-key = <queue>`: tin nhắn bị từ chối thì đi sang `<queue>.dlq`.
- **Retry** (yml):
  - `max-retries: 3`, `initial-interval: 1000ms`, `multiplier: 2`: chạy lần đầu, rồi thử lại sau 1 s, 2 s, 4 s.
  - Vẫn lỗi thì tin nhắn bị **reject** không requeue (`default-requeue-rejected: false`) và vào DLQ.
  - Spring Boot 4 đã bỏ `max-attempts`, nên đồ án đổi sang `max-retries`.
- **JSON converter** (`JacksonJsonMessageConverter`, Jackson 3): payload là record Java trong `common-library/event`. Converter **chỉ tin package `com.vetclinic.common.event`**, để không deserialize kiểu lạ (chống tấn công gadget).

### 4.2. `onAppointmentBooked` ([NotificationEventListener.java:63](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L63))

```java
@RabbitListener(queues = NotificationRabbitConfig.APPOINTMENT_BOOKED_QUEUE)
public void onAppointmentBooked(AppointmentBookedEvent event) {
    boolean pending = "PENDING".equals(event.status());          // đặt online → chờ duyệt; Lễ tân đặt → CONFIRMED
    processed.runOnce("push:" + event.eventId(), () -> {          // (1) kênh đẩy
        if (pending) dispatcher.sendToRole(RoleCode.RECEPTIONIST, createMessage(..., "Lịch hẹn mới chờ duyệt", ...));
        dispatcher.sendToUser(event.ownerId(), createMessage(..., pending ? "Đã ghi nhận lịch hẹn" : "Lịch hẹn đã được xác nhận", ...));
    });
    processed.runOnce("mail:" + event.eventId(), () -> {          // (2) kênh email, độc lập với (1)
        UserSummary owner = people.requireUser(event.ownerId());  // Feign auth: BẮT BUỘC (lỗi thì ném → retry)
        if (isBlank(owner.email())) return;                       // không có email: bỏ qua, không phải lỗi
        emailService.send(owner.email(), "[VetClinic] Xác nhận đặt lịch khám " + event.appointmentCode(), "...");
    });
}
```

**Vì sao tách khóa `push:` và `mail:`?** Giả sử đẩy WebSocket xong mà gửi email lỗi:
- listener ném lỗi, RabbitMQ giao lại sự kiện;
- `push:<eventId>` **đã đánh dấu** nên không đẩy lại (người dùng không thấy thông báo trùng);
- `mail:<eventId>` **chưa đánh dấu** nên email được thử lại.

### 4.3. Chống trùng trong bộ nhớ ([ProcessedEvents.runOnce](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/ProcessedEvents.java#L28))

```java
public void runOnce(String key, Runnable action) {
    if (done.contains(key)) return;
    action.run();        // lỗi thì ném ra, KHÔNG đánh dấu → lần thử lại chạy lại
    done.add(key);       // chỉ đánh dấu SAU khi thành công
}
```

- `LinkedHashMap` với `removeEldestEntry`: giữ **5000 khóa** gần nhất (LRU theo thứ tự chèn), không phình bộ nhớ.
- Khác các service có CSDL (dùng bảng `processed_events` + `IdempotentConsumer`): notification không có CSDL (quyết định D10). Đánh đổi: restart service thì mất bộ nhớ chống trùng, và sự kiện giao lại **ngay sau** restart có thể gửi trùng. Chấp nhận được với thông báo.

### 4.4. Làm giàu nội dung: bắt buộc hay tùy chọn ([PeopleLookup](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/PeopleLookup.java))

| Method | Dùng khi | auth / clinical sập thì |
|---|---|---|
| `requireUser` | cần **email** để gửi thư | ném lỗi → retry → DLQ (không được mất thư) |
| `findUser`, `findVisit` | chỉ để hiển thị đẹp (tên thú cưng, số phòng) | trả `Optional.empty()`, thông báo vẫn đi với nội dung rút gọn |

Đúng nguyên tắc chung của đồ án: Feign phục vụ **hiển thị** thì có fallback; Feign phục vụ việc **bắt buộc** thì không.

### 4.5. Đẩy xuống WebSocket ([NotificationDispatcher](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationDispatcher.java#L28))

```java
public void sendToUser(UUID userId, NotificationMessage message) {
    history.addForUser(userId, message);                                       // lưu lịch sử (bộ nhớ)
    messagingTemplate.convertAndSendToUser(String.valueOf(userId), "/queue/notifications", message);
}
public void sendToRole(RoleCode role, NotificationMessage message) {
    history.addForRole(role, message);
    messagingTemplate.convertAndSend("/topic/role/" + role.name(), message);
}
```

- `convertAndSendToUser("0199...", "/queue/notifications", msg)`: Spring tìm **mọi phiên** có principal = `"0199..."` (đã gắn lúc CONNECT, xem [01_KET_NOI_WEBSOCKET](01_KET_NOI_WEBSOCKET.md)), rồi gửi. Người mở 2 tab thì nhận ở cả 2.
- Người **không online** thì không nhận realtime, nhưng thông báo vẫn nằm trong `NotificationHistory`. Lần đăng nhập sau, FE gọi `GET /api/v1/notifications` để lấy lại (xem [03](03_XEM_VA_DANH_DAU_DA_DOC.md)).
- `NotificationMessage` gồm `id`, `type`, `severity` (INFO / WARNING / CRITICAL), `title`, `body`, `data` (visitId, petName...), `createdAt`.

### 4.6. Email ([EmailService.send](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/EmailService.java#L25))

- `JavaMailSender` + `MimeMessageHelper` (UTF-8, văn bản thuần). Docker dev dùng **Mailpit** (giả lập SMTP, xem thư ở `:8025`); `.env` của nhóm có thể trỏ SMTP thật.
- `MailException` → ném `SYS_1004` để **retry rồi DLQ**, không nuốt lỗi. Nếu nuốt, thư mất mà không ai biết.
- `connectiontimeout: 5000` (yml): SMTP treo cũng không giữ luồng listener quá lâu.

### 4.7. Bảng 11 sự kiện → ai nhận

| Routing key | Listener | Người nhận (WebSocket) | Email |
|---|---|---|---|
| `appointment.booked` | `onAppointmentBooked` L63 | Lễ tân (nếu PENDING), chủ nuôi | có |
| `appointment.status_changed` | `onAppointmentStatusChanged` L105 | chủ nuôi | có |
| `appointment.no_show` | `onAppointmentNoShow` L155 | chủ nuôi | có |
| `visit.checked_in` | `onVisitCheckedIn` L181 | Lễ tân, BS được chọn, mọi BS (nếu cấp cứu), chủ nuôi | không |
| `visit.patient_called` | `onPatientCalled` L216 | chủ nuôi; KTV Lab / KTV CĐHA (theo phòng) hoặc BS gọi | không |
| `queue.ticket_issued` | `onTicketIssued` L256 | chủ nuôi (số thứ tự); KTV phòng tương ứng; BS được phân công, hoặc Lễ tân nếu chưa phân công | không |
| `visit.results_ready` | `onResultsReady` L295 | BS khám chính, chủ nuôi | không |
| `visit.completed` | `onVisitCompleted` L321 | Lễ tân (WARNING nếu bỏ về / còn nợ), chủ nuôi | có (phiếu thu điện tử) |
| `pharmacy.medicine_invoice_paid` | `onMedicineInvoicePaid` L369 | chủ nuôi | có |
| `pharmacy.low_stock` | `onLowStock` L405 | Admin | không |
| `user.status_changed` | `onUserStatusChanged` L422 | Lễ tân (chỉ khi là BS) | không |

(Đối chiếu với `NotificationEventListener.java` ngày 13/12/2026.)

## 5. Dữ liệu thay đổi

Không có CSDL. Bộ nhớ: `NotificationHistory` (thông báo), `ProcessedEvents` (khóa chống trùng). Bên ngoài: thư SMTP; RabbitMQ: tin nhắn được ack, hoặc vào DLQ.

## 6. Lỗi

Không trả lỗi cho người dùng (không có HTTP). Lỗi chỉ dẫn tới **retry → DLQ**:
- `SYS_1004` (SMTP / Feign `requireUser` lỗi);
- `AUTH_1101` (người dùng không còn);
- `SYS_1001` (địa chỉ email sai định dạng).

## 7. Thử tận tay

1. Chạy kèm Mailpit (file compose dev; xem memory của nhóm: chạy e2e dùng project riêng + Mailpit, vì `.env` có SMTP thật).
2. Đăng nhập `letan_hoa` ở một tab; `khach_lan` ở tab khác (cửa sổ ẩn danh). Khách đặt lịch → tab Lễ tân hiện "Lịch hẹn mới chờ duyệt"; Mailpit `:8025` có thư "[VetClinic] Xác nhận đặt lịch khám APT-...".
3. Thử DLQ: dừng Mailpit / SMTP → đặt lịch → xem RabbitMQ UI `:15672` → Queues: `notification-service.appointment.booked.dlq` có 1 tin sau khoảng 7 s (1 + 2 + 4). Thông báo WebSocket **vẫn** tới, vì khóa `push:` đã xong.
4. Xem log: `docker logs <notification> | grep "Nhận AppointmentBookedEvent"`.

## 8. Tự kiểm tra

1. Producer `appointment.booked` có biết notification-service tồn tại không? Thêm service thứ 5 muốn nghe thì sửa ở đâu?
2. Vì sao tách `push:` và `mail:` thành hai khóa?
3. `ProcessedEvents` đánh dấu trước hay sau khi chạy `action`? Đổi thứ tự thì hỏng gì?
4. auth sập: thông báo "Ca mới vào hàng đợi" (dùng `findVisit`) và email xác nhận lịch (dùng `requireUser`) bị ảnh hưởng khác nhau thế nào?
5. Tin nhắn vào DLQ sau bao lâu và sau mấy lần chạy?
6. Vì sao notification không dùng bảng `processed_events` như các service khác?
