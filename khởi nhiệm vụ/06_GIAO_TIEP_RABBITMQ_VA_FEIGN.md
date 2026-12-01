# 06. Giao tiếp giữa các service: RabbitMQ và OpenFeign

Phụ trách: Khởi dựng **hạ tầng dùng chung** (Tuần 9, Task 1.3): topology RabbitMQ (`EventRouting`, `RabbitCommonConfig`, DLQ, retry, JSON converter), các record sự kiện, Feign interceptor + error decoder, các Feign client `/internal/**` và cấu hình timeout 2 giây (v4.0 Phase 8.1).
Không phải của Khởi nhưng nằm cạnh: Transactional Outbox, consumer idempotent `processed_events`, Circuit Breaker (Hiển).

---

## 1. Khi nào đồng bộ, khi nào bất đồng bộ

| Câu hỏi | Đồng bộ (Feign) | Bất đồng bộ (RabbitMQ) |
|---|---|---|
| Bên gọi có **cần câu trả lời ngay** để quyết định không? | Có: "Bác sĩ này còn ACTIVE không?", "lịch hẹn có CONFIRMED không?" | Không: "đã check-in rồi, ai cần thì cập nhật" |
| Bên kia sập thì sao? | Bên gọi cũng lỗi (503) → phải có timeout, Circuit Breaker | Tin nhắn nằm chờ trong queue, bên kia lên lại thì xử lý tiếp |
| Hướng phụ thuộc | A biết B | A không biết ai nghe |
| Dùng để ghi dữ liệu sang service khác? | **Không bao giờ** (quy tắc nhóm) | Có (consumer tự ghi CSDL của mình) |

Quy tắc chốt: **đọc qua Feign, ghi qua sự kiện.**

---

## 2. RabbitMQ

### 2.1. Khái niệm cần nói được

- **Producer** gửi tin vào **exchange** kèm **routing key**; exchange chuyển tin tới các **queue** đã **binding** khớp; **consumer** đọc từ queue.
- **Topic exchange**: binding theo mẫu (`visit.*`, `#`); dự án binding đúng tên key nên hoạt động như "một key – nhiều queue" (fan-out có chọn lọc).
- **Durable queue** + tin nhắn persistent: RabbitMQ khởi động lại không mất.
- **ACK**: consumer xử lý xong mới xác nhận; chết giữa chừng → tin giao lại (at-least-once).
- **Dead Letter Queue (DLQ)**: tin xử lý lỗi quá số lần thử thì chuyển sang queue riêng để người xem xét, không chặn các tin sau, không lặp vô hạn.

### 2.2. Topology trong dự án

```
                                         binding "visit.checked_in"
 clinical ──publish──► [ clinic.events ] ─┬──────────────────────► appointment-service.visit.checked_in ──► VisitCheckedInListener
  (outbox)             topic exchange     ├──────────────────────► notification-service.visit.checked_in ─► onVisitCheckedIn
                                          ├──────────────────────► reporting-service.visit.checked_in
                                          └──────────────────────► clinical-service.visit.checked_in (phát phiếu cấp cứu)

 consumer lỗi 3 lần ──reject──► [ clinic.events.dlx ] (direct) ──key = tên queue──► <tên queue>.dlq
```

| Thành phần | Code |
|---|---|
| Tên exchange, DLX, hậu tố `.dlq` | [EventRouting#L12-L14](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/EventRouting.java#L12-L14) |
| 17 routing key | [EventRouting#L17-L36](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/EventRouting.java#L17-L36) |
| Quy ước tên queue `<service>.<routing-key>` | [EventRouting.queueName#L38-L40](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/EventRouting.java#L38-L40) |
| Khai báo `TopicExchange` bền vững | [RabbitCommonConfig#L23-L26](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L23-L26) |
| Khai báo `DirectExchange` DLX | [RabbitCommonConfig#L28-L31](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L28-L31) |
| Queue bền vững kèm `x-dead-letter-exchange`, `x-dead-letter-routing-key` | [durableQueueWithDlq#L46-L51](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L46-L51) |
| Queue DLQ | [deadLetterQueue#L53-L55](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L53-L55) |
| Bộ chuyển JSON (Jackson 3), chỉ tin package `com.vetclinic.common.event` | [jsonMessageConverter#L33-L40](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L33-L40) |
| Ví dụ một service khai báo queue của mình | [NotificationRabbitConfig#L36-L61](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/NotificationRabbitConfig.java#L36-L61) |

**Vì sao mỗi consumer một queue riêng** (không dùng chung một queue `visit.checked_in`): hai service cùng đọc một queue thì RabbitMQ chia tin cho **một trong hai** (competing consumers), không phải cả hai. Queue riêng = mỗi service nhận bản sao của mình, lỗi ở service này không ảnh hưởng service kia, xem được tồn đọng theo từng service trên giao diện quản trị.

**Vì sao `trustedPackages`**: converter đọc header `__TypeId__` để biết lớp Java cần dựng. Không giới hạn thì kẻ gửi tin giả có thể bắt dựng lớp tùy ý (lỗ hổng deserialization).

### 2.3. Retry và DLQ

[clinical application.yml#L46-L53](../vetclinic-backend/clinical-service/src/main/resources/application.yml#L46-L53), [notification application.yml#L15-L22](../vetclinic-backend/notification-service/src/main/resources/application.yml#L15-L22):
```yaml
listener.simple:
  default-requeue-rejected: false   # hết lượt thử thì reject KHÔNG requeue → RabbitMQ chuyển sang DLX
  retry: { enabled: true, max-attempts: 3, initial-interval: 1000ms, multiplier: 2 }
```
Spring Retry chạy **trong consumer** (không trả tin về broker giữa các lần thử). `max-attempts: 3` tính cả lần đầu: lần 1 → chờ 1 giây → lần 2 → chờ 2 giây → lần 3 → vẫn lỗi thì reject → DLQ. (Tài liệu ghi "1 s, 2 s, 4 s"; với cấu hình này thực tế là 3 lần chạy, 2 khoảng chờ 1 s và 2 s. Nói đúng như code nếu bị hỏi.)

Ai xử lý DLQ: với hàng đợi khám có `QueueReconcileJob` (Hiển) quét mỗi 60 giây để bù phiếu từ MySQL; còn lại người vận hành xem trên RabbitMQ UI `:15672`.

### 2.4. Hợp đồng sự kiện

- Interface [BaseEvent](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/BaseEvent.java) (`eventId`, `occurredAt`) và [DomainEvent#L11-L20](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/DomainEvent.java#L11-L20) (thêm `actorUserId`, `routingKey()`).
- Mỗi sự kiện là một `record` bất biến, tự biết routing key của mình, ví dụ [VisitCheckedInEvent#L13-L40](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/VisitCheckedInEvent.java#L13-L40), [UserStatusChangedEvent#L12-L27](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/UserStatusChangedEvent.java#L12-L27).
- `eventId` là UUIDv7 sinh lúc tạo sự kiện: consumer dùng để chống xử lý trùng.
- `actorUserId = null` nghĩa là hệ thống tự làm (scheduler), consumer ghi `changed_by_user_id = NULL`.
- **Tiến hóa hợp đồng**: thêm trường vào sự kiện đang chạy thì giữ constructor cũ và cho trường mới `null` ([VisitCheckedInEvent#L30-L34](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/VisitCheckedInEvent.java#L30-L34)) vì có thể còn tin nhắn dạng cũ trong queue, và các service không triển khai lại cùng lúc.

### 2.5. Bảng 17 sự kiện

| Routing key | Producer → Consumer | Code Khởi liên quan |
|---|---|---|
| `appointment.booked` / `.status_changed` / `.no_show` | appointment → notification | listener + email |
| `visit.checked_in` | clinical → appointment, notification, reporting, clinical | **phát ở check-in** + listener |
| `invoice.service_paid` | clinical → clinical (phát phiếu), reporting, notification | – |
| `invoice.service_refunded`, `visit.cancelled` | clinical → reporting, notification | `visit.cancelled` phát ở hủy tiếp nhận |
| `visit.results_ready` | clinical → clinical (phiếu ưu tiên), notification | **phát khi CLS xong** + listener |
| `visit.completed` | clinical → reporting, notification | listener + email phiếu thu |
| `prescription.created` | clinical → billing | – |
| `pharmacy.medicine_invoice_paid` | billing → reporting, notification | listener + email |
| `pharmacy.low_stock` | billing → notification | listener cảnh báo Admin |
| `user.profile_updated`, `user.status_changed` | **auth** → appointment, clinical, reporting, notification | **phát ở auth** + listener |
| `pet.updated` | clinical → appointment, reporting | – |
| `queue.ticket_issued`, `visit.patient_called` | clinical → notification (gửi thẳng, không outbox, D9) | listener gọi số |

### 2.6. Hai cách phát sự kiện

1. **Qua outbox (mặc định, phần của Hiển):** trong `@Transactional`, gọi `outboxWriter.write(aggregate, id, event)` ([OutboxWriter#L40-L62](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/outbox/OutboxWriter.java#L40-L62)) → `INSERT outbox_events (event_id, aggregate_type, aggregate_id, event_type, routing_key, payload JSON, status = PENDING, attempt_count = 0, next_attempt_at)`; `OutboxRelay` mỗi 500 ms lấy lô `PENDING` (`FOR UPDATE SKIP LOCKED`), gửi, chờ publisher confirm, đánh dấu `PUBLISHED`.
2. **Gửi thẳng sau commit (D9):** [DomainEventRabbitPublisher#L30-L34](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/DomainEventRabbitPublisher.java#L30-L34) với `@TransactionalEventListener(phase = AFTER_COMMIT)`; chỉ cho `QueueTicketIssuedEvent`, `PatientCalledEvent`.

Vì sao không `rabbitTemplate.convertAndSend` trong service nghiệp vụ: gửi **trước** commit mà giao dịch rollback → service khác nhận sự kiện về việc không xảy ra; gửi **sau** commit mà RabbitMQ đang sập → mất sự kiện. Outbox giải quyết cả hai.

---

## 3. OpenFeign

### 3.1. Khai báo client

Client là interface; Spring sinh bản cài đặt gọi HTTP. Tên trong `@FeignClient(name = ...)` là tên đăng ký Eureka.

| Client | Gọi tới | Dùng để |
|---|---|---|
| [appointment AuthClient](../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/client/AuthClient.java#L15-L28) | `auth-service /internal/users` | Đếm Bác sĩ ACTIVE (sức chứa khung giờ, không fallback) |
| [clinical AuthClient](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AuthClient.java#L14-L27) | `auth-service /internal/users` | Kiểm tra Bác sĩ ACTIVE lúc check-in / phân công; tên Bác sĩ; danh sách Bác sĩ |
| [clinical AppointmentClient](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AppointmentClient.java#L10-L15) | `appointment-service /internal/appointments` | Kiểm tra lịch `CONFIRMED`, đúng ngày khi check-in |
| [notification AuthClient](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/client/AuthClient.java#L11-L16) | `auth-service /internal/users` | Lấy email, tên, số phòng |
| [notification ClinicalClient](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/client/ClinicalClient.java#L11-L16) | `clinical-service /internal/pet-visits` | Tên thú cưng, chủ nuôi để làm giàu thông báo |

Bật bằng `@EnableFeignClients(basePackages = "...client")` ở class Application của từng service.

### 3.2. `FeignClientInterceptor`: chuyển tiếp danh tính

[FeignClientInterceptor#L19-L27](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/FeignClientInterceptor.java#L19-L27): nếu đang trong một request HTTP thì chép `X-User-Id`, `X-User-Roles` sang lời gọi Feign; nếu không (consumer RabbitMQ, scheduler) thì không gắn gì, nên những nơi đó phải gọi `/internal/**`. Đăng ký thành bean ở [CommonFeignConfig#L18-L21](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/CommonFeignConfig.java#L18-L21).

### 3.3. `CustomFeignErrorDecoder`: lỗi nghiệp vụ đi xuyên service

Vấn đề: auth trả `404 {"errorCode":"AUTH_1101"}`; Feign mặc định ném `FeignException.NotFound`, bên gọi chỉ biết "lỗi 404" và thường biến thành 500 / 503, người dùng nhận thông báo sai.

[CustomFeignErrorDecoder.decode#L25-L38](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/CustomFeignErrorDecoder.java#L25-L38):
1. Đọc body thành `ApiResponse`.
2. `ErrorCode.fromCode(errorCode)` tìm thấy → ném `new AppException(errorCode, message)` (cùng mã, cùng thông điệp).
3. Body không đọc được → đoán theo HTTP status ([fallbackFor#L40-L49](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/CustomFeignErrorDecoder.java#L40-L49)): 400 → `SYS_1001`, 404 → `SYS_1006`, 409 → `SYS_1005`, còn lại → `SYS_1004`.

Nhờ thư viện chung có cùng `ErrorCode` và cùng khuôn `ApiResponse` ở mọi service nên cách này mới làm được.

### 3.4. Timeout 2 giây và các quy tắc gọi

- `spring.cloud.openfeign.client.config.default.connect-timeout: 2000`, `read-timeout: 2000` ([clinical application.yml#L55-L60](../vetclinic-backend/clinical-service/src/main/resources/application.yml#L55-L60), [notification#L23-L29](../vetclinic-backend/notification-service/src/main/resources/application.yml#L23-L29)). Không có timeout thì một service treo làm luồng của bên gọi treo theo, hết thread pool, lỗi lan dây chuyền (cascading failure).
- Gọi **ngoài giao dịch**: ví dụ [VisitServiceImpl.checkIn](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L144-L189) không có `@Transactional`, gọi Feign xong mới mở giao dịch bằng `transactionTemplate`. Giữ kết nối CSDL trong lúc chờ mạng 2 giây thì pool Hikari (10 kết nối) cạn rất nhanh.
- **Chỗ chỉ làm giàu hiển thị thì bắt lỗi và dùng snapshot**: [PeopleLookup.findUser / findVisit#L38-L55](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/PeopleLookup.java#L38-L55). **Chỗ kiểm tra điều kiện ghi thì không có fallback**: [fetchActiveDoctor#L772-L782](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L772-L782) lỗi là dừng thao tác.
- Circuit Breaker (Hiển): cửa sổ 20 lời gọi, lỗi ≥ 50% thì mở mạch 10 giây, trả ngay 503 `SYS_1004` thay vì chờ timeout; chỉ timeout / mất kết nối / 5xx mới tính là lỗi ([notification application.yml#L54-L64](../vetclinic-backend/notification-service/src/main/resources/application.yml#L54-L64)).

---

## 4. Thử tận tay

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d     # mở RabbitMQ UI
# http://localhost:15672 → Exchanges: clinic.events (topic), clinic.events.dlx (direct)
#                       → Queues: notification-service.visit.checked_in, ...dlq
docker compose exec api-gateway curl -s http://auth-service:8081/internal/users/active-doctors/count   # {"data":3,...}
docker compose exec api-gateway curl -s http://auth-service:8081/internal/users/00000000-0000-7000-8000-000000000000
#   → 404 AUTH_1101: bên gọi Feign sẽ nhận đúng AppException(USER_NOT_FOUND)
```

## 5. Tự kiểm tra

1. Vì sao không cho Feign ghi sang service khác?
2. Hai service cùng `@RabbitListener` một queue thì chuyện gì xảy ra?
3. Một tin nhắn lỗi vĩnh viễn (JSON hỏng) đi đâu, sau bao lâu?
4. Thêm trường `petBreed` vào `VisitCheckedInEvent` thì phải làm gì để không vỡ tin nhắn cũ?
5. Không có `CustomFeignErrorDecoder`, check-in với lịch hẹn không tồn tại trả mã gì?
