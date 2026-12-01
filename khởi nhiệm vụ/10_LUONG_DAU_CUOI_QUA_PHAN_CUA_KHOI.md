# 10. Một ca khám đi qua những đoạn code nào của Khởi

Mục đích: khi hội đồng hỏi "em làm phần nào trong luồng này", chỉ được ngay. Ký hiệu: **[K]** code của Khởi, **[H]** của Hiển, **[L]** giao diện của Linh.

Kịch bản: chủ nuôi Lan đặt lịch cho mèo Lu → Lễ tân check-in → thu phí khám → Bác sĩ Tiến khám, chỉ định xét nghiệm máu + X-quang → thu tiền CLS → KTV làm → kết quả về → Bác sĩ chốt → thu tiền.

---

| # | Bước nghiệp vụ | Đi qua | Ai | Dữ liệu ghi |
|---|---|---|---|---|
| 0 | Hệ thống khởi động | `docker compose up` → MySQL nạp `schema_init.sql` + seed → Eureka → 6 service đăng ký → Gateway lên sau cùng | **[K]** | 52 bảng, dữ liệu demo |
| 1 | Lan đăng nhập | FE → Gateway (public path) → [AuthServiceImpl.login](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L61-L88) | **[K]** | `UPDATE users.last_login_at`, `INSERT refresh_tokens` |
| 2 | FE mở WebSocket | `ws://…/ws` → Gateway → [StompAuthChannelInterceptor](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java#L36-L49) | **[K]** | – |
| 3 | Lan đặt lịch | Gateway [JwtAuthenticationFilter](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L52-L81) **[K]** → appointment-service **[H]**: Feign đếm Bác sĩ ACTIVE qua [InternalUserController](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/InternalUserController.java#L33-L36) **[K]** + [CustomFeignErrorDecoder](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/CustomFeignErrorDecoder.java#L25-L38) **[K]**; `NamedLockService` **[H]** | K + H | `INSERT appointments` (`PENDING`), lịch sử, outbox `appointment.booked` |
| 4 | Lan nhận thông báo + email | `appointment.booked` → [onAppointmentBooked](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L62-L95) → WebSocket + Mailpit | **[K]** | bộ nhớ |
| 5 | Lễ tân duyệt lịch | appointment-service | **[H]** | `CONFIRMED` |
| 6 | Lễ tân check-in | [VisitServiceImpl.checkIn](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L149-L234): Feign kiểm lịch hẹn → khóa theo thú cưng → giao dịch tạo ca | **[K]** (khóa tên **[H]**) | `pet_visits` `WAITING`, lịch sử, dịch vụ khám, hóa đơn phí khám `PENDING`, outbox `visit.checked_in` |
| 7 | Lịch hẹn → `CHECKED_IN` | Relay **[H]** → topology [RabbitCommonConfig](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java) **[K]** → [VisitCheckedInListener](../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/event/VisitCheckedInListener.java#L28-L38) **[H]** | K + H | `appointments.status`, `processed_events` |
| 8 | Lễ tân thấy ca ở mục "chờ thu phí" | [onVisitCheckedIn](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L180) | **[K]** | – |
| 9 | Thu phí khám → phát phiếu Bác sĩ | `confirm-payment` → `ServiceInvoicePaidEvent` → `QueueIssuerListener` + Lua | **[H]** | `service_invoices` `PAID`, Redis phiếu |
| 10 | Lan nhận số phiếu | `queue.ticket_issued` → [onTicketIssued](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L255) | **[K]** | – |
| 11 | Lễ tân phân công Bác sĩ Tiến | [assignDoctor](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L296-L317): Feign kiểm Bác sĩ ACTIVE lúc ghi | **[K]** (chuyển phiếu Redis **[H]**) | `pet_visits.doctor_id`, snapshot tên |
| 12 | Bác sĩ gọi số, khám GĐ 1, chỉ định XN + X-quang | `call`, `start-exam`, `orderParaclinical` | **[H]** | sinh hiệu, chỉ định, 2 hóa đơn CLS, ca `WAITING_RESULTS` |
| 13 | Thu tiền CLS → phiếu phòng Lab, CĐHA | | **[H]** | Redis 2 phiếu phòng |
| 14 | KTV Lab gọi, bắt đầu, lấy mẫu | `call`, `start`, [sampleCollected](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L249-L267) | `start` **[H]**, lấy mẫu **[K]** | lịch sử `START_PROCESSING`, `SAMPLE_COLLECTED` |
| 15 | KTV CĐHA thấy huy hiệu "đang lấy mẫu" | [labBadge](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L234-L245) (EX-09) | **[K]** | – |
| 16 | KTV Lab nhập chỉ số | [submitLabResults](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L365-L428) | **[K]** | `lab_test_results` + snapshot, dịch vụ `COMPLETED` |
| 17 | KTV CĐHA tải ảnh | [submitImagingResult](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L434-L488) + [ImagingStorage](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L48-L86) | **[K]** | tệp trên volume, `imaging_results`, `imaging_attachments` |
| 18 | Dịch vụ CLS cuối xong → `RESULTS_READY` | [evaluateParaclinicalCompletion](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L230-L248) (khóa trước khi đếm) | K gọi, H khóa | `pet_visits` `RESULTS_READY`, outbox `visit.results_ready` |
| 19 | Bác sĩ nhận huy hiệu "Có kết quả", Lan được mời quay lại | [onResultsReady](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L294-L317) | **[K]** | – |
| 20 | Bác sĩ xem ảnh X-quang | [attachmentUrl](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L490-L508) → [FileUrlSigner](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/FileUrlSigner.java#L48-L63) → [FileController](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/FileController.java#L36-L56) | **[K]** | – |
| 21 | GĐ 2, chẩn đoán, kê đơn, chốt ca; billing tạo hóa đơn thuốc nháp | | **[H]** | |
| 22 | Thu tiền cuối → `COMPLETED` → phiếu thu email | `visit.completed` → [onVisitCompleted](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L320) | thu tiền **[H]**, email **[K]** | |
| 23 | Admin khóa Bác sĩ Mai (EX-17) | [UserServiceImpl.transition](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L308-L329) → outbox `user.status_changed` → clinical gỡ phân công **[H]**, [onUserStatusChanged](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L421-L437) báo Lễ tân **[K]** | K + H | `users.status`, `refresh_tokens.revoked`, outbox |

Mọi request ở các bước trên đều đi qua **Gateway [K]** và **`HeaderAuthenticationFilter` [K]** trước khi tới controller; mọi lỗi nghiệp vụ trả về qua **`GlobalExceptionHandler` + `ApiResponse` [K]**.

---

## Câu chốt khi trình bày (tập nói thành lời)

> "Em phụ trách phần **hạ tầng và giao tiếp** của hệ thống. Mọi request đi vào qua API Gateway em viết: Gateway xóa header danh tính giả mạo, kiểm tra JWT do auth-service ký rồi gắn danh tính thật xuống các service con, và tìm địa chỉ service qua Eureka. Giữa các service, em dựng hai kênh: đọc dữ liệu đồng bộ qua OpenFeign có timeout 2 giây và giải mã lỗi nghiệp vụ, còn báo tin bất đồng bộ qua RabbitMQ với một topic exchange, mỗi consumer một queue bền vững có DLQ và thử lại. Về nghiệp vụ em làm auth-service với Refresh Token xoay vòng phát hiện đánh cắp, phần tiếp đón check-in, hai phòng xét nghiệm và chẩn đoán hình ảnh, và notification-service đẩy thông báo realtime qua WebSocket STOMP. Toàn bộ 13 container chạy bằng một lệnh Docker Compose, chỉ mở cổng Gateway ra ngoài."
