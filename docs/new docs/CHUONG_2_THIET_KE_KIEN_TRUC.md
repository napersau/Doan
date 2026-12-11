### 2.4.1. Thiết kế kiến trúc tổng thể hệ thống

#### a. Kiến trúc phân tầng và sơ đồ kiến trúc tổng thể

Hệ thống Quản lý Phòng khám Thú y được thiết kế theo kiến trúc **Microservices** kết hợp **Hướng sự kiện (Event-Driven Architecture)** và **CQRS** (cho phân hệ báo cáo), tổ chức thành **5 tầng logic**:

> **[CHÈN SƠ ĐỒ TẠI ĐÂY – Hình: Sơ đồ kiến trúc tổng thể và giao tiếp giữa các Microservices (UML Component Diagram)]**

1. **Tầng Client (Giao diện web):** Ứng dụng đơn trang (SPA) xây dựng bằng React 19, phục vụ đồng thời Cổng thông tin khách hàng (Chủ thú cưng) và Không gian nghiệp vụ theo vai trò (Quản trị viên, Lễ tân, Bác sĩ thú y, KTV Xét nghiệm, KTV Chẩn đoán hình ảnh). Client chỉ giao tiếp với hệ thống qua điểm vào duy nhất là `api-gateway` bằng giao thức **HTTP/REST** và **WebSocket/STOMP**.
2. **Tầng Cổng vào và Khám phá dịch vụ:**
   - **`api-gateway`:** Cổng vào công khai duy nhất của backend; chịu trách nhiệm xác thực JWT tập trung, xóa các header `X-User-*` giả mạo từ client, gắn lại `X-User-Id` và `X-User-Roles` hợp lệ, xử lý CORS và chặn hoàn toàn mọi truy cập từ bên ngoài vào các đường dẫn nội bộ `/internal/**`.
   - **`service-registry` (Eureka Server):** Quản lý đăng ký (`Register`), giám sát trạng thái (`Heartbeat`) của 6 dịch vụ nghiệp vụ và cung cấp danh sách địa chỉ dịch vụ (`Discovery`) cho `api-gateway` cùng các lời gọi nội bộ theo tên dịch vụ (`lb://...`, `lb:ws://...`).
3. **Tầng Dịch vụ Microservices (6 dịch vụ độc lập):** Gồm 4 dịch vụ lõi sở hữu dữ liệu giao dịch (`auth-service`, `appointment-service`, `clinical-service`, `billing-pharmacy-service`) và 2 dịch vụ hỗ trợ (`notification-service`, `reporting-service`). Mỗi dịch vụ đóng gói một miền nghiệp vụ (Bounded Context) riêng biệt.
4. **Tầng Thông điệp và Hệ thống ngoài:**
   - **Message Broker (RabbitMQ):** Điều phối giao tiếp bất đồng bộ qua Topic Exchange `clinic.events` và Dead Letter Exchange `clinic.events.dlx` (17 loại sự kiện, 28 hàng đợi tiêu thụ độc lập kèm Dead Letter Queue).
   - **Máy chủ Email (SMTP):** Hệ thống bên ngoài tiếp nhận yêu cầu gửi email tự động từ duy nhất `notification-service` tại các mốc nghiệp vụ quan trọng (đặt lịch, duyệt/hủy lịch, ghi nhận vắng mặt, hoàn tất ca khám và thanh toán hóa đơn thuốc).
5. **Tầng Lưu trữ (Database-per-Service):**
   - **5 cơ sở dữ liệu logic tách biệt (MySQL 8.0):** `pet_clinic_auth_db`, `pet_clinic_appointment_db`, `pet_clinic_clinical_db`, `pet_clinic_billing_pharmacy_db` và `pet_clinic_reporting_db`. Mỗi dịch vụ chỉ truy cập cơ sở dữ liệu của riêng mình, tuyệt đối không truy vấn chéo cơ sở dữ liệu của dịch vụ khác.
   - **Bộ nhớ hàng đợi (Redis 7):** Phục vụ riêng `clinical-service` để vận hành hàng đợi phiếu xếp hàng nguyên tử bằng Lua script.
   - **Kho tệp ảnh (Storage Volume `/app/uploads`):** Lưu trữ tệp ảnh chẩn đoán hình ảnh (JPEG, PNG, DICOM) của `clinical-service`, bảo vệ truy cập bằng đường dẫn ký tạm HMAC có thời hạn 1 giờ.

#### b. Phân rã dịch vụ theo miền nghiệp vụ

Nguyên tắc phân rã của hệ thống là đặt các dữ liệu cần thay đổi nguyên tử cùng nhau vào chung một dịch vụ (hóa đơn dịch vụ nằm cùng đợt khám trong `clinical-service`; hóa đơn thuốc nằm cùng tồn kho thuốc trong `billing-pharmacy-service`) để mọi nghiệp vụ tiền và kho đều xử lý gọn trong giao dịch cục bộ ACID, không cần triển khai Saga phức tạp.

| Dịch vụ | Dữ liệu sở hữu | Trách nhiệm nghiệp vụ chính |
| :--- | :--- | :--- |
| `service-registry` | Không có CSDL | Máy chủ khám phá dịch vụ (Eureka Server); không phụ thuộc `common-library`. |
| `api-gateway` | Không có CSDL | Điểm vào duy nhất (WebFlux); xác thực JWT, chống giả mạo header `X-User-*`, chặn `/internal/**`, xử lý CORS và định tuyến `lb://` / `lb:ws://`. |
| `auth-service` | `pet_clinic_auth_db` (9 bảng) | Đăng nhập, JWT (30 phút) + Refresh Token xoay vòng (7 ngày); quản lý tài khoản, vai trò (nhiều vai trò/tài khoản), hồ sơ cá nhân, hồ sơ nhân sự, hồ sơ chuyên môn Bác sĩ và hồ sơ khách hàng; không xóa cứng tài khoản. |
| `appointment-service` | `pet_clinic_appointment_db` (4 bảng) | Đặt lịch hẹn theo 14 khung giờ/ngày, tính sức chứa động theo số Bác sĩ hoạt động (`N × 2`), khóa chống đặt trùng, quét tự động vắng mặt (`NO_SHOW`) và quá hạn chờ duyệt; giữ snapshot tên thú cưng/chủ nuôi. |
| `clinical-service` | `pet_clinic_clinical_db` (24 bảng) + Redis + Kho ảnh | Quản lý danh mục & bảng giá dịch vụ có lịch sử, hồ sơ thú cưng, tiếp đón, khám lâm sàng 2 pha, sinh hiệu, hồ sơ khám, cận lâm sàng (XN, CĐHA & ảnh), hóa đơn dịch vụ, đơn thuốc điện tử và vận hành hàng đợi phiếu xếp hàng trên Redis. |
| `billing-pharmacy-service` | `pet_clinic_billing_pharmacy_db` (10 bảng) | Quản lý danh mục thuốc (thành phần, quy cách), bảng giá thuốc có lịch sử, tồn kho và nhật ký kho; tự tạo hóa đơn thuốc nháp từ đơn thuốc đã chốt; thu tiền thuốc và trừ kho nguyên tử trong một giao dịch; nhập kho và cân chỉnh tồn kho. |
| `notification-service` | Không có CSDL | Lắng nghe sự kiện nghiệp vụ để đẩy thông báo thời gian thực qua WebSocket/STOMP (gọi số, làm mới hàng đợi, cảnh báo tồn kho thấp, khóa tài khoản bác sĩ) và gửi email tự động qua SMTP. |
| `reporting-service` | `pet_clinic_reporting_db` (5 bảng) | Mô hình đọc CQRS độc lập: lắng nghe sự kiện để dựng bảng phẳng và bảng tổng hợp; cung cấp báo cáo doanh thu, lượt khám, hiệu suất Bác sĩ cho Quản trị viên mà không gây tải lên các dịch vụ giao dịch. |

#### c. Thiết kế cơ chế giao tiếp giữa các dịch vụ

Hệ thống tách bạch rõ **hai cơ chế giao tiếp** giữa các microservice:

1. **Giao tiếp đồng bộ qua OpenFeign (`GET /internal/**`):** Chỉ sử dụng để **đọc** dữ liệu cần ngay tại thời điểm xử lý nghiệp vụ; không dịch vụ nào ghi dữ liệu sang dịch vụ khác qua Feign. Mọi lời gọi đều nằm ngoài phạm vi giao dịch CSDL, có thời gian chờ 2 giây (15 giây cho thao tác dựng lại báo cáo) và được bọc Circuit Breaker (Resilience4j) để chống lỗi dây chuyền.

| Dịch vụ gọi | Dịch vụ được gọi | Đường dẫn nội bộ | Mục đích |
| :--- | :--- | :--- | :--- |
| `appointment-service` | `auth-service` | `GET /internal/users/active-doctors/count` | Đếm số Bác sĩ đang hoạt động để tính sức chứa khung giờ (`N_active × 2`). |
| `appointment-service` | `clinical-service` | `GET /internal/pets/{id}` | Kiểm tra thú cưng tồn tại, thuộc đúng chủ nuôi và lấy tên để chụp snapshot. |
| `clinical-service` | `auth-service` | `GET /internal/users/{id}`, `GET /internal/users/doctors?status=ACTIVE` | Khi phân công/chuyển Bác sĩ: kiểm tra vai trò `VETERINARIAN` đang `ACTIVE`, lấy họ tên và số phòng cố định. |
| `clinical-service` | `appointment-service` | `GET /internal/appointments/{id}` | Khi tiếp nhận (check-in): kiểm tra lịch hẹn đang `CONFIRMED`, đúng ngày hẹn và đúng thú cưng. |
| `clinical-service` | `billing-pharmacy-service` | `GET /internal/medicines?keyword=&active=true`, `GET /internal/medicines/{id}` | Khi kê đơn: tra cứu thuốc đang kinh doanh, lấy tên, đơn vị và tồn kho tham khảo để chụp snapshot. |
| `clinical-service` | `billing-pharmacy-service` | `GET /internal/medicine-invoices/status?prescriptionId=` | Khi mở lại hồ sơ: kiểm tra hóa đơn thuốc đã `PAID` chưa (đã `PAID` thì chặn sửa đơn thuốc). |
| `notification-service` | `auth-service` | `GET /internal/users/{id}` | Lấy họ tên và email chủ nuôi khi gửi thông báo/email tự động. |
| `notification-service` | `clinical-service` | `GET /internal/pet-visits/{id}`, `GET /internal/pet-visits/{id}/summary` | Lấy thông tin đợt khám và chủ nuôi khi đẩy thông báo gọi số, hoàn tất ca khám và phiếu thu thuốc. |
| `reporting-service` | `auth-service`, `clinical-service`, `billing-pharmacy-service` | `GET /internal/outbox/events` | Chỉ dùng khi Quản trị viên chủ động chạy chức năng **Dựng lại báo cáo**; khi xem báo cáo thông thường không gọi sang dịch vụ nào. |

2. **Giao tiếp bất đồng bộ qua RabbitMQ (Topic Exchange `clinic.events`):** Dùng cho toàn bộ 17 loại sự kiện lan tỏa trạng thái giữa các dịch vụ, kết hợp mẫu Transactional Outbox và bên nhận Idempotent nhằm bảo đảm không mất và không xử lý trùng sự kiện.

| Sự kiện | Khóa định tuyến | Bên phát | Bên nhận và hành động |
| :--- | :--- | :--- | :--- |
| `UserProfileUpdatedEvent` | `user.profile_updated` | `auth` | `clinical`: cập nhật snapshot tên/SĐT chủ nuôi và tên Bác sĩ; `appointment`: cập nhật snapshot chủ nuôi; `reporting`: cập nhật tên trong `visit_facts`, `doctor_daily_performances`. |
| `UserStatusChangedEvent` | `user.status_changed` | `auth` | `clinical`: Bác sĩ chuyển `LOCKED`/`INACTIVE` → chuyển các phiếu `WAITING` sang danh sách chờ phân công (`UNASSIGNED`), gỡ bác sĩ khỏi đợt khám `WAITING`; `notification`: thông báo Lễ tân phân công lại. |
| `AppointmentBookedEvent` | `appointment.booked` | `appointment` | `notification`: gửi thông báo và email xác nhận mã lịch hẹn cho Chủ thú cưng. |
| `AppointmentStatusChangedEvent` | `appointment.status_changed` | `appointment` | `notification`: gửi thông báo và email khi lịch hẹn được xác nhận, đổi lịch, từ chối hoặc hủy. |
| `AppointmentNoShowEvent` | `appointment.no_show` | `appointment` | `notification`: gửi thông báo và email ghi nhận lịch hẹn vắng mặt. |
| `PetUpdatedEvent` | `pet.updated` | `clinical` | `appointment`: cập nhật snapshot tên thú cưng; `reporting`: cập nhật tên thú cưng trong `visit_facts`. |
| `VisitCheckedInEvent` | `visit.checked_in` | `clinical` | `appointment`: chuyển lịch hẹn `CONFIRMED` → `CHECKED_IN`; `clinical` (queue-issuer): nếu ca cấp cứu thì phát ngay phiếu `DOCTOR` mức ưu tiên `2`; `reporting`: tạo dòng `visit_facts`; `notification`: cập nhật mục chờ thu phí khám ở màn hình Lễ tân. |
| `ServiceInvoicePaidEvent` | `invoice.service_paid` | `clinical` | `clinical` (queue-issuer): phát phiếu xếp hàng trên Redis cho các dịch vụ thuộc nhóm có hàng đợi (khám, XN, CĐHA; gộp các dịch vụ cùng phòng trong cùng lần thu thành 1 phiếu); `reporting`: ghi `revenue_facts` (`SALE`), cộng `daily_revenue_summaries` và `doctor_daily_performances`. |
| `ServiceInvoiceRefundedEvent` | `invoice.service_refunded` | `clinical` | `reporting`: ghi dòng `REFUND` (số tiền âm). |
| `QueueTicketIssuedEvent` | `queue.ticket_issued` | `clinical` *(phát sau commit)* | `notification`: làm mới hàng đợi Bác sĩ / Xét nghiệm / CĐHA và gửi số phiếu, số phòng tới ứng dụng Chủ thú cưng. |
| `PatientCalledEvent` | `visit.patient_called` | `clinical` *(phát sau commit)* | `notification`: đẩy thông báo gọi số mời vào phòng tới Chủ thú cưng mỗi lần Bác sĩ/KTV bấm Gọi hoặc Gọi lại. |
| `ParaclinicalResultsReadyEvent` | `visit.results_ready` | `clinical` | `clinical` (queue-issuer): phát phiếu `DOCTOR` mức ưu tiên `1` vào hàng đợi Bác sĩ khám chính; `notification`: bật huy hiệu có kết quả cho Bác sĩ và báo Chủ thú cưng. |
| `PrescriptionCreatedEvent` | `prescription.created` | `clinical` | `billing-pharmacy`: tự động tạo hóa đơn thuốc nháp `PENDING` (hoặc dựng lại nháp nếu mở lại hồ sơ) kèm bản chụp thông tin khách hàng, thú cưng, Bác sĩ. |
| `VisitCompletedEvent` | `visit.completed` | `clinical` | `reporting`: cập nhật `visit_facts` (`completed_at`, Bác sĩ) và tăng `completed_visits`; `notification`: gửi thông báo và email phiếu thu điện tử (trừ trường hợp khách bỏ về). |
| `VisitCancelledEvent` | `visit.cancelled` | `clinical` | `reporting`: cập nhật trạng thái và tăng `cancelled_visits`. |
| `MedicineInvoicePaidEvent` | `pharmacy.medicine_invoice_paid` | `billing-pharmacy` | `reporting`: ghi `revenue_facts` (`MEDICINE`) và cộng doanh thu thuốc; `notification`: gửi thông báo và email phiếu thu thuốc cho Chủ thú cưng (không đổi trạng thái đợt khám). |
| `MedicineLowStockEvent` | `pharmacy.low_stock` | `billing-pharmacy` | `notification`: gửi cảnh báo tồn kho thấp tới Quản trị viên khi tồn kho nhỏ hơn hoặc bằng ngưỡng cảnh báo. |

#### d. Các quyết định thiết kế kiến trúc (Architecture Decision Records – ADR)

Bảng tổng hợp 10 quyết định thiết kế kiến trúc (`ADR-01` – `ADR-10`) được trình bày tại tài liệu riêng: [BANG_QUYET_DINH_THIET_KE_KIEN_TRUC_ADR.md](BANG_QUYET_DINH_THIET_KE_KIEN_TRUC_ADR.md).
