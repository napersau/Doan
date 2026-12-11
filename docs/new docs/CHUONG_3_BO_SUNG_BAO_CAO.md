# NỘI DUNG SỬA ĐỔI VÀ BỔ SUNG – CHƯƠNG 3: CÀI ĐẶT VÀ TRIỂN KHAI HỆ THỐNG

> **Ngữ cảnh:** Phần **Thiết kế kiến trúc tổng thể, Phân rã dịch vụ và Giao tiếp giữa các dịch vụ** (3.1.1 & 3.1.2 cũ) đã được chuyển lên **Chương 2 (Mục 2.4.1)** tại [CHUONG_2_THIET_KE_KIEN_TRUC.md](CHUONG_2_THIET_KE_KIEN_TRUC.md).  
> Do đó, **Mục 3.1** của Chương 3 được tái cấu trúc gọn gàng, đi thẳng vào **cài đặt các cơ chế kỹ thuật cốt lõi và triển khai thực tế bằng Docker Compose** (không lặp lại Sơ đồ kiến trúc logic của Chương 2).

---

## Cấu trúc đề xuất mới cho Mục 3.1 (Cài đặt và triển khai)

- `3.1.1.` Nhất quán dữ liệu với Transactional Outbox và giao dịch cục bộ *(giữ nội dung 3.1.3 cũ + Bảng giao dịch cục bộ)*
- `3.1.2.` Cài đặt hàng đợi trên Redis *(cập nhật đủ **6 Lua script** bên dưới)*
- `3.1.3.` Cài đặt xác thực và phân quyền *(giữ nội dung 3.1.5 cũ)*
- `3.1.4.` Cấu trúc mã nguồn *(giữ nội dung 3.1.6 cũ + Bảng cấu trúc module và package)*
- `3.1.5.` Kiến trúc triển khai và đóng gói bằng Docker Compose *(thay thế hoàn toàn 3.1.7 cũ bằng nội dung chi tiết bên dưới)*

---

## 1. Cập nhật Mục 3.1.2 – Cài đặt hàng đợi trên Redis (đủ 6 Lua scripts)

*(Thay đoạn liệt kê "4 Lua script" cũ bằng đủ **6 Lua script** khớp chính xác với mã nguồn `clinical-service/src/main/resources/queue/lua/`.)*

Phiếu xếp hàng là dữ liệu vận hành thay đổi liên tục trong ngày. Nếu lưu ở MySQL với khóa lạc quan, hai lễ tân phát phiếu cùng lúc hoặc bác sĩ bấm gọi đúng lúc phiếu đang được cập nhật sẽ gặp lỗi xung đột phiên bản; nếu dùng khóa bi quan thì các thao tác phải xếp hàng chờ khóa. Nhóm đặt hàng đợi trên Redis với **6 Lua script** thực thi nguyên tử trên máy chủ Redis:

- **`issue_ticket.lua`:** kiểm tra khóa chống trùng theo mã sự kiện (`queue:dedupe:{eventId}`), tăng bộ đếm số phiếu theo ngày, ghi thông tin phiếu dạng Hash và chèn vào Sorted Set của hàng đợi theo điểm ưu tiên.
- **`call_ticket.lua`:** kiểm tra phiếu còn ở trạng thái `WAITING`, tăng nguyên tử số lần gọi (`calledCount`) và ghi mốc thời gian gọi gần nhất (`lastCalledAt`) mà không đổi vị trí trong hàng đợi.
- **`start_ticket.lua`:** kiểm tra phiếu còn `WAITING` và bác sĩ chưa có phiếu đang phục vụ, chuyển phiếu sang `IN_SERVICE`, đặt khóa bận của bác sĩ (`queue:busy:{doctorId}`) và rút phiếu khỏi danh sách chờ.
- **`finish_ticket.lua`:** kết thúc hoặc hủy phiếu, xóa khỏi Redis và mở khóa trạng thái bận của bác sĩ.
- **`move_ticket.lua`:** chuyển phiếu sang hàng đợi của bác sĩ khác (hoặc về danh sách chờ phân công), giữ nguyên số phiếu và điểm ưu tiên ban đầu.
- **`ensure_seq.lua`:** đồng bộ lại bộ đếm số thứ tự phiếu trong ngày từ lịch sử MySQL khi `QueueRebuildJob` dựng lại hàng đợi, đảm bảo không trùng với các phiếu đã kết thúc.

Thao tác Redis không bao giờ chạy bên trong giao dịch MySQL: thay đổi phiếu chỉ được thực hiện sau khi giao dịch commit (`afterCommit`) hoặc trong bộ lắng nghe sự kiện. Nếu thao tác Redis lỗi sau commit, tác vụ đối soát (`QueueReconcileJob`) chạy mỗi phút đưa phiếu về đúng trạng thái theo đợt khám. Nếu Redis mất toàn bộ dữ liệu, `QueueRebuildJob` dựng lại hàng đợi từ trạng thái nghiệp vụ trong MySQL.

*(Giữ nguyên hình minh họa luồng phát phiếu và gọi số trên Redis ngay bên dưới.)*

---

## 2. Thay thế Mục 3.1.5 – Kiến trúc triển khai và đóng gói bằng Docker Compose

### 3.1.5. Kiến trúc triển khai và đóng gói bằng Docker Compose

Toàn bộ hệ thống được đóng gói thành **13 container độc lập** (4 container hạ tầng dữ liệu/thông điệp, 2 container Spring Cloud, 6 microservice nghiệp vụ/hỗ trợ và 1 container giao diện Nginx), điều phối tập trung qua tệp `docker-compose.yml` và khởi chạy trọn gói chỉ bằng một lệnh `docker compose up -d --build`.

#### a. Chiến lược đóng gói Image (Multi-stage Build và tối ưu tài nguyên)
- **Backend (`vetclinic-backend/Dockerfile`):** Sử dụng duy nhất **một Multi-stage Dockerfile dùng chung** cho cả 8 ứng dụng Spring Boot thông qua tham số `--build-arg MODULE=<tên-module>`:
  - *Giai đoạn biên dịch (`maven:3.9-eclipse-temurin-21`):* Sử dụng BuildKit cache mount (`--mount=type=cache,target=/root/.m2,sharing=locked`) để các container chia sẻ kho thư viện Maven khi build song song mà không ghi đè lẫn nhau; chỉ đóng gói đúng module mục tiêu cùng `common-library` (`mvn -pl ${MODULE} -am package`).
  - *Giai đoạn chạy (`eclipse-temurin:21-jre`):* Chỉ sao chép tệp `.jar` thành phẩm để giảm kích thước image; chạy tiến trình dưới tài khoản hệ thống **không có quyền quản trị (non-root user `vetclinic`)**; cấu hình JVM cố định `-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError -Duser.timezone=UTC` để tự động thích ứng giới hạn RAM của container và bảo đảm mọi dịch vụ thống nhất múi giờ lưu trữ UTC.
- **Frontend (`fe/Dockerfile`):** Multi-stage build gồm giai đoạn biên dịch tĩnh bằng `node:22-alpine` (nhúng biến `REACT_APP_API_URL` trỏ về địa chỉ Gateway mà trình duyệt truy cập) và giai đoạn phục vụ bằng `nginx:1.27-alpine` kèm cấu hình điều hướng SPA (`nginx.conf`) và bộ header bảo mật (`security-headers.conf`).

#### b. Cô lập mạng, bảo mật cổng và lưu trữ bền vững
- **Mạng nội bộ (`vetclinic-net`):** Toàn bộ 13 container giao tiếp với nhau trong cùng một mạng bridge nội bộ `vetclinic-net` bằng tên dịch vụ (Docker DNS).
- **Nguyên tắc chỉ mở 2 cổng ra ngoài máy host:** Trong cấu hình triển khai chuẩn (`docker-compose.yml`), hệ thống **chỉ publish duy nhất 2 cổng**: `3000:80` (`frontend`) và `8080:8080` (`api-gateway`). Toàn bộ 6 microservice phía sau, `service-registry`, MySQL, Redis, RabbitMQ và Mailpit đều chỉ giao tiếp nội bộ, không mở cổng ra máy host. Thiết kế này bảo đảm:
  1. Mọi yêu cầu từ bên ngoài bắt buộc đi qua lớp kiểm tra JWT và xóa header giả mạo của `api-gateway`, ngăn chặn truy cập trực tiếp vào `/internal/**` hoặc giả mạo header `X-User-Roles`.
  2. Cách ly hoàn toàn tầng lưu trữ và message broker khỏi truy cập trái phép từ mạng ngoài.
- **Lưu trữ bền vững (4 Named Volumes):** Khai báo 4 volume riêng gồm `mysql-data` (lưu 5 cơ sở dữ liệu MySQL), `redis-data` (lưu nhật ký AOF `appendfsync everysec` của hàng đợi), `rabbitmq-data` (lưu hàng đợi bền vững và DLQ) và `imaging-data` (mount vào `/app/uploads` của `clinical-service` để lưu ảnh chẩn đoán hình ảnh).
- **Quản lý biến môi trường và chế độ phát triển:** Các thông tin nhạy cảm (`MYSQL_ROOT_PASSWORD`, `RABBITMQ_USERNAME`, `RABBITMQ_PASSWORD`, `JWT_SECRET`, `STORAGE_SECRET`) được nạp từ tệp `.env` với cơ chế kiểm tra bắt buộc (`${VAR:?...}`). Đối với dịch vụ email, `notification-service` mặc định gửi qua `mailpit:1025` để phục vụ kiểm thử; khi cần gửi email thật (như Gmail/STARTTLS cổng `587`), quản trị viên chỉ cần khai báo nhóm biến `MAIL_*` (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`, `MAIL_SMTP_AUTH`, `MAIL_STARTTLS`) trong `.env` mà không cần sửa mã nguồn. Bên cạnh tệp chính, dự án tách sẵn các tệp ghi đè `docker-compose.dev.yml` (mở cổng hạ tầng ra `localhost` để chạy gỡ lỗi trên IDE) và `docker-compose.nomount.yml` (nhúng sẵn script SQL vào image MySQL khi môi trường Docker Windows không hỗ trợ bind-mount).

#### c. Thứ tự khởi động 3 tầng và cơ chế kiểm tra sức khỏe (Healthcheck)
Để tránh lỗi kết nối khi khởi chạy đồng thời, `docker-compose.yml` điều phối thứ tự khởi động theo **3 tầng** bằng `depends_on` kết hợp `condition: service_healthy`:
1. **Tầng 1 – Hạ tầng lõi:** `mysql-server`, `redis`, `rabbitmq-broker`, `mailpit` và `service-registry` khởi động trước. Khi volume `mysql-data` còn trống, `mysql-server` tự động nạp `01-schema_init.sql` (5 CSDL, 52 bảng) và `02-seed_demo_data.sql`. Healthcheck của MySQL kiểm tra trực tiếp dữ liệu sau seed (`SELECT COUNT(*) FROM pet_clinic_clinical_db.pets >= 2`) để tránh báo sẵn sàng quá sớm trong lúc đang khởi tạo bảng.
2. **Tầng 2 – 6 Microservices nghiệp vụ và hỗ trợ:** Khởi động song song ngay sau khi các hạ tầng phụ thuộc đạt `healthy` (`clinical-service` chờ thêm `redis`, `notification-service` chờ `mailpit` và không phụ thuộc MySQL). Mỗi container được cấp giới hạn bộ nhớ `512 MB` và kiểm tra sức khỏe định kỳ qua `/actuator/health`. Riêng `clinical-service` tắt health indicator của Redis và `notification-service` tắt health indicator của Mail để khi Redis hoặc SMTP tạm gián đoạn, container vẫn giữ trạng thái `healthy` và tiếp tục phục vụ các nghiệp vụ không phụ thuộc (chịu lỗi từng phần).
3. **Tầng 3 – Lớp biên (`api-gateway` → `frontend`):** **`api-gateway` khởi động sau cùng trong nhóm backend**, chỉ chạy khi cả `service-registry` và toàn bộ **6 microservice đều đã đạt `healthy`**. Nhờ đó, thời điểm `api-gateway` báo `healthy` bảo đảm toàn bộ 6 dịch vụ đã đăng ký đủ lên Eureka và hệ thống sẵn sàng nhận yêu cầu. Cuối cùng `frontend` (`128 MB`) khởi động sau khi `api-gateway` sẵn sàng.

#### Bảng: Cấu hình triển khai 13 Container trong Docker Compose

| Tầng | Container | Image / Build | Cổng nội bộ | Cổng Public | Giới hạn RAM | Phụ thuộc (`depends_on`) | Lưu trữ / Ghi chú |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| 1 | `mysql-server` | `mysql:8.0` | `3306` | *(Nội bộ)* | — | — | Volume `mysql-data`; init `01-schema_init.sql`, `02-seed_demo_data.sql`; UTC |
| 1 | `redis` | `redis:7-alpine` | `6379` | *(Nội bộ)* | — | — | Volume `redis-data`; bật AOF `everysec` |
| 1 | `rabbitmq-broker` | `rabbitmq:3.12-management` | `5672`, `15672` | *(Nội bộ)* | — | — | Volume `rabbitmq-data`; healthcheck `rabbitmq-diagnostics ping` |
| 1 | `mailpit` | `axllent/mailpit:v1.21` | `1025`, `8025` | *(Nội bộ)* | — | — | Máy chủ SMTP giả lập và giao diện xem email thử nghiệm |
| 1 | `service-registry` | `vetclinic/service-registry` | `8761` | *(Nội bộ)* | `512 MB` | — | Eureka Server; `/actuator/health` |
| 2 | `auth-service` | `vetclinic/auth-service` | `8081` | *(Nội bộ)* | `512 MB` | Eureka, MySQL, RabbitMQ | Kết nối `pet_clinic_auth_db` |
| 2 | `appointment-service` | `vetclinic/appointment-service` | `8082` | *(Nội bộ)* | `512 MB` | Eureka, MySQL, RabbitMQ | Kết nối `pet_clinic_appointment_db` |
| 2 | `clinical-service` | `vetclinic/clinical-service` | `8083` | *(Nội bộ)* | `512 MB` | Eureka, MySQL, RabbitMQ, Redis | Kết nối `pet_clinic_clinical_db`, Redis, Volume `imaging-data` |
| 2 | `billing-pharmacy-service` | `vetclinic/billing-pharmacy-service` | `8084` | *(Nội bộ)* | `512 MB` | Eureka, MySQL, RabbitMQ | Kết nối `pet_clinic_billing_pharmacy_db` |
| 2 | `notification-service` | `vetclinic/notification-service` | `8085` | *(Nội bộ)* | `512 MB` | Eureka, RabbitMQ, Mailpit | Không dùng MySQL; WebSocket `/ws` và gửi email SMTP (mặc định Mailpit, hỗ trợ SMTP thật qua `.env`) |
| 2 | `reporting-service` | `vetclinic/reporting-service` | `8086` | *(Nội bộ)* | `512 MB` | Eureka, MySQL, RabbitMQ | Kết nối `pet_clinic_reporting_db` (CQRS Read Model) |
| 3 | `api-gateway` | `vetclinic/api-gateway` | `8080` | **`8080:8080`** | `512 MB` | Eureka + cả 6 Microservices | Cổng API/WS công khai duy nhất; chặn `/internal/**` |
| 3 | `frontend` | `vetclinic/frontend` (Nginx) | `80` | **`3000:80`** | `128 MB` | `api-gateway` | Nginx 1.27 phục vụ React SPA tĩnh + security headers |

> **[CHÈN SƠ ĐỒ TẠI ĐÂY – Hình: Sơ đồ triển khai 13 Container bằng Docker Compose (UML Deployment Diagram)]**

---

## 3. Chỉnh sửa nhỏ ở Mục 1.2.1 và Mục 3.2.2 (Bảng Công cụ & Thư viện)

- Cập nhật phiên bản Spring Cloud từ `Spring Cloud 2025.1.2` thành **`Spring Cloud 2025.1.3`** để khớp chính xác với tệp cấu hình Maven (`vetclinic-backend/pom.xml`).
