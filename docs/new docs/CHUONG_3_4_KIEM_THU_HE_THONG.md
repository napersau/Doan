# 3.4. KIỂM THỬ HỆ THỐNG

Trong quá trình hoàn thiện hệ thống Quản lý Phòng khám Thú y, nhóm triển khai kiểm thử tự động ở cả 3 mức với tổng cộng **1.096 test case**, trải từ từng lớp xử lý riêng lẻ đến luồng chạy thực tế trên trình duyệt:

- **Kiểm thử đơn vị (Unit Testing):** Gồm **63 class test với 642 test case** viết bằng JUnit 5 và Mockito trên cả 8 module backend, tách rời khỏi CSDL để kiểm tra nhanh các hàm nghiệp vụ, phân quyền, tính giá và tổng hợp dữ liệu.
- **Kiểm thử tích hợp (Integration Testing):** Gồm **337 test case**, chia làm hai nhóm. Nhóm thứ nhất (**68 test case**) chạy trực tiếp với MySQL 8, Redis 7 (Lua script), RabbitMQ và thử dừng/khởi động lại một số thành phần (`rabbitmq`, `redis`, `auth-service`, `appointment-service`, `clinical-service`) để kiểm tra khả năng phục hồi. Nhóm thứ hai (**269 test case**) chạy các luồng gọi API xuyên dịch vụ qua API Gateway, OpenFeign, Transactional Outbox và WebSocket/STOMP trên bộ Docker Compose hoàn chỉnh.
- **Kiểm thử hệ thống đầu-cuối (System / End-to-End Testing):** Gồm **117 test case hộp đen** chạy trên giao diện Web React qua trình duyệt Chrome (Chrome DevTools Protocol), đi qua toàn bộ màn hình của 6 vai trò và các kịch bản khám chữa bệnh chính.

Vì số lượng test trong mã nguồn khá nhiều, phần dưới đây tóm tắt thống kê chung và chọn ra **34 test case tiêu biểu** (đánh mã theo chuẩn **IEEE 829 / ISTQB**: `UT-01` – `UT-10`, `IT-01` – `IT-14`, `ST-01` – `ST-10`) để trình bày chi tiết.

---

## 3.4.1. Kiểm thử đơn vị (Unit Testing)

Ở tầng này, mã nguồn backend có **63 class test với 642 test case**, rải đều trên 8 module. Toàn bộ Unit Test chạy độc lập trong bộ nhớ và **không kết nối CSDL thật** — các Repository, Redis và lời gọi liên dịch vụ đều được mock bằng Mockito nên chạy nhanh và không tác động tới dữ liệu. Bảng đầu thống kê số lượng từng module, còn bảng sau lọc ra **10 test case tiêu biểu (`UT-01` – `UT-10`)** gắn với những quy tắc dễ phát sinh sai sót nhất.

### a. Thống kê độ phủ kiểm thử đơn vị theo từng module backend

| STT | Module backend | Công cụ / Framework | Số class test | Số test case | Trọng tâm kiểm chứng |
| :---: | :--- | :--- | :---: | :---: | :--- |
| 1 | `api-gateway` | JUnit 5, Mockito | 1 | 5 | Xác thực JWT HS256, xóa header `X-User-*` giả mạo |
| 2 | `auth-service` | JUnit 5, Mockito | 6 | 68 | Đăng nhập, khóa dò mật khẩu, Refresh Token Rotation, quản lý nhân sự |
| 3 | `appointment-service` | JUnit 5, Mockito | 6 | 71 | 14 khung giờ 30 phút, sức chứa khung giờ, đặt/đổi/hủy lịch, quét vắng mặt |
| 4 | `clinical-service` | JUnit 5, Mockito | 27 | 317 | Tiếp nhận, hàng đợi, khám 2 giai đoạn, XN/CĐHA, hóa đơn dịch vụ, bảng giá |
| 5 | `billing-pharmacy-service` | JUnit 5, Mockito | 5 | 48 | Hóa đơn thuốc nháp, chốt giá thuốc, trừ tồn kho, cảnh báo dưới ngưỡng |
| 6 | `notification-service` | JUnit 5, Mockito | 3 | 55 | Định tuyến 10 loại sự kiện, bảo mật STOMP, lịch sử thông báo |
| 7 | `reporting-service` | JUnit 5, Mockito | 3 | 33 | Chiếu dữ liệu CQRS, chống trùng sự kiện, truy vấn và dựng lại báo cáo |
| 8 | `common-library` | JUnit 5, Mockito | 12 | 45 | UUIDv7, `OutboxWriter`/`OutboxRelay`, `IdempotentConsumer`, mã lỗi, Feign |
| | **Tổng cộng** | | **63** | **642** | **Phủ toàn bộ 8/8 module backend** |

### b. Danh sách 10 test case đơn vị tiêu biểu (`UT-01` – `UT-10`)

| Mã TC | Tên kịch bản kiểm thử | Tiền điều kiện | Dữ liệu đầu vào & Bước thực hiện | Kết quả mong đợi | Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **UT-01** | Xóa header `X-User-*` giả mạo tại API Gateway | Client tự chèn header `X-User-Id`, `X-User-Roles: ADMIN` vào yêu cầu có JWT hợp lệ của vai trò Chủ thú cưng (`PET_OWNER`). | Gọi bộ lọc `JwtAuthenticationFilter` với JWT hợp lệ kèm header `X-User-*` giả mạo. | Bộ lọc xóa toàn bộ header `X-User-*` do client gửi và ghi đè bằng đúng UUID và vai trò `PET_OWNER` giải mã từ JWT. | Đạt |
| **UT-02** | Chặn đăng nhập sau nhiều lần nhập sai mật khẩu | Tài khoản đang hoạt động đã đăng nhập sai mật khẩu vượt ngưỡng 5 lần liên tiếp trong cửa sổ khóa. | Gọi phương thức đăng nhập với đúng tên đăng nhập và mật khẩu trong thời gian bị tạm chặn. | Hệ thống từ chối đăng nhập, ném ngoại lệ tạm khóa (HTTP `429`), không cấp Access Token hoặc Refresh Token mới. | Đạt |
| **UT-03** | Tính 14 khung giờ trong ngày và sức chứa theo số Bác sĩ hoạt động | Dịch vụ xác thực trả về `3` Bác sĩ thú y đang hoạt động; khung giờ `09:00` đã có `6` lịch hẹn hiệu lực. | Gọi hàm tra cứu khung giờ cho một ngày hợp lệ trong phạm vi 60 ngày tới. | Trả về đủ `14` khung giờ (sáng 08:00–11:30, chiều 13:30–17:00), sức chứa mỗi khung bằng `6`; khung `09:00` báo hết chỗ (`available = false`). | Đạt |
| **UT-04** | Từ chối đặt lịch khi khung giờ đã kín sức chứa | Khung giờ đặt lịch đã có số lịch hẹn hiệu lực bằng đúng sức chứa tối đa. | Gọi hàm tạo lịch hẹn trực tuyến mới vào khung giờ đã kín. | Ném ngoại lệ vượt sức chứa (`409 Conflict`), không lưu bản ghi lịch hẹn và không ghi sự kiện vào `outbox_events`. | Đạt |
| **UT-05** | Kiểm soát gọi phiếu hàng đợi và quy tắc 1 bác sĩ – 1 ca | Bác sĩ đang khám dở một ca hoặc hàng đợi phòng khám đang rỗng. | Gọi hàm `callNext()` trong hai tình huống: (1) Bác sĩ đang khám ca khác; (2) hàng đợi phòng rỗng. | Tình huống (1) trả mã lỗi `CLIN_1302`; tình huống (2) trả mã lỗi `CLIN_1303`; không làm thay đổi trạng thái hay thứ tự hàng đợi. | Đạt |
| **UT-06** | Dịch vụ cận lâm sàng chưa thu tiền không xuất hiện trong hàng đợi | Bác sĩ đã chỉ định Xét nghiệm/CĐHA nhưng hóa đơn dịch vụ vẫn đang ở trạng thái *Chờ thanh toán*. | Gọi hàm truy vấn danh sách hàng đợi phòng Xét nghiệm. | Danh sách hàng đợi trả về rỗng; dịch vụ chưa thu tiền không được phát phiếu và không hiển thị cho kỹ thuật viên. | Đạt |
| **UT-07** | Tổng tiền công nợ hóa đơn dịch vụ loại trừ hóa đơn đã hủy | Đợt khám có 1 hóa đơn dịch vụ *Chờ thanh toán* (kèm VAT) và 1 hóa đơn dịch vụ *Đã hủy*. | Gọi hàm lập bảng kê công nợ dịch vụ của đợt khám. | Bảng kê vẫn liệt kê đầy đủ lịch sử hóa đơn nhưng tổng tiền cần thu chỉ cộng hóa đơn *Chờ thanh toán* (đã tính VAT), bỏ qua hóa đơn *Đã hủy*. | Đạt |
| **UT-08** | Đóng kỳ giá cũ khi thiết lập kỳ giá dịch vụ mới | Dịch vụ đang có 1 kỳ giá mở (`effective_to = NULL`, đơn giá `150.000`). | Gọi hàm cập nhật giá với đơn giá mới `200.000` và mốc hiệu lực lớn hơn thời điểm bắt đầu kỳ đang mở. | Kỳ giá cũ được gán thời điểm kết thúc bằng mốc bắt đầu kỳ mới mà không sửa đơn giá cũ; tạo thêm 1 kỳ giá mới đang mở. | Đạt |
| **UT-09** | Từ chối tạo trùng hóa đơn thuốc khi sự kiện giao lại | Đơn thuốc đã có hóa đơn thuốc ở trạng thái *Đã thanh toán* hoặc *Đã hủy*. | Gọi hàm tạo hóa đơn thuốc nháp lặp lại với cùng mã đơn thuốc. | Ném mã lỗi `PHARM_1407` và không tạo thêm hóa đơn thuốc nháp thứ hai. | Đạt |
| **UT-10** | Chiếu dữ liệu báo cáo CQRS chống cộng trùng sự kiện | Sự kiện hoàn thành đợt khám (`VisitCompleted`) đã được xử lý 1 lần trong bảng tổng hợp. | Gọi hàm chiếu sự kiện hoàn thành đợt khám lần thứ hai với cùng thông tin đợt khám. | Số lượng ca hoàn thành và số ca cấp cứu của Bác sĩ chỉ được cộng đúng 1 lần, không bị nhân đôi số liệu. | Đạt |

---

## 3.4.2. Kiểm thử tích hợp (Integration Testing)

Với kiến trúc tách nhiều dịch vụ, lỗi thường không nằm trong từng hàm riêng lẻ mà xuất hiện ở chỗ các dịch vụ gọi nhau hoặc ghi/đọc trên hạ tầng dùng chung. Hệ thống có **337 test case tích hợp**, gồm **68 test case hạ tầng và chịu lỗi** (MySQL 8, Redis 7 Lua, RabbitMQ) cùng **269 test case liên dịch vụ** qua API Gateway, OpenFeign, Outbox và STOMP. Khác với Unit Test, tầng này **có dùng CSDL MySQL 8, Redis 7 và RabbitMQ thật** nhưng chạy trên môi trường container Docker kiểm thử riêng biệt (dựng schema sạch theo Flyway), không dùng chung với CSDL vận hành chính. Hai bảng sau liệt kê **14 test case tiêu biểu (`IT-01` – `IT-14`)** cho hai nhóm này.

### a. Mức 1 – Các test case tích hợp hạ tầng và chịu lỗi tiêu biểu (`IT-01` – `IT-06`)

| Mã TC | Tên kịch bản kiểm thử | Tiền điều kiện | Dữ liệu đầu vào & Bước thực hiện | Kết quả mong đợi | Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **IT-01** | Ghi và đẩy Transactional Outbox bằng `SKIP LOCKED` trên MySQL 8 | Container MySQL 8 kiểm thử đã khởi tạo bảng `outbox_events` và `processed_events`. | Ghi bản ghi outbox trong giao dịch cục bộ, chạy đồng thời nhiều luồng `OutboxRelay` quét và đẩy sự kiện. | Mỗi bản ghi chỉ được chọn và đẩy đúng 1 lần nhờ `FOR UPDATE SKIP LOCKED`, trạng thái chuyển `PUBLISHED`; khi broker lỗi sẽ tăng `retry_count` và giữ lại để thử lại. | Đạt |
| **IT-02** | Chống xử lý trùng sự kiện (`Idempotent Consumer`) trên MySQL 8 | Hệ thống Docker Compose đang chạy; 5 sự kiện nghiệp vụ đã từng được tiêu thụ thành công. | Phát lại cùng `eventId` của 5 sự kiện (thanh toán, kê đơn, hoàn thành ca) vào các consumer tương ứng. | Khóa chính `processed_events(event_id, consumer_name)` chặn xử lý lặp; không tạo thêm hóa đơn nháp, không cộng trùng doanh thu hay số lượng ca báo cáo. | Đạt |
| **IT-03** | Xếp hàng ưu tiên 3 bậc và độ trễ 6 Lua script trên Redis 7 | Redis 7 đang hoạt động; 10 yêu cầu thao tác hàng đợi đồng thời gồm ca *Cấp cứu*, *Đã có kết quả CLS* và *Thường*. | Gửi đồng thời các lệnh phát phiếu, gọi số (`call-next`), gọi lại; đối chiếu `SLOWLOG` và `commandstats` trên Redis. | Phiếu xếp đúng thứ tự *Cấp cứu > Đã có kết quả > Thường*, không phát sinh lỗi `SYS_1005`, không trùng số phiếu và thời gian thực thi Lua `≤ 50 ms`. | Đạt |
| **IT-04** | Chịu lỗi khi RabbitMQ tạm ngừng hoạt động và tự phục hồi | Hệ thống đang hoạt động bình thường trên Docker Compose. | Dừng container `rabbitmq`; thực hiện tiếp đón, thu tiền và chốt ca có đơn thuốc; sau đó khởi động lại `rabbitmq`. | Các giao dịch chính vẫn thành công nhờ ghi `outbox_events` cục bộ; khi RabbitMQ hoạt động lại, toàn bộ outbox chuyển `PUBLISHED`, hóa đơn thuốc nháp và báo cáo được đồng bộ đầy đủ. | Đạt |
| **IT-05** | Chịu lỗi khi Redis tạm ngừng và phục hồi hàng đợi từ MySQL | Hệ thống có các phiếu đang chờ khám lưu đồng thời trong MySQL và Redis. | Dừng container `redis`; gọi thử API gọi số và thu tiền; sau đó khởi động lại Redis và chạy cơ chế phục hồi hàng đợi. | API gọi số báo mã lỗi `CLIN_1318`, luồng thu tiền vẫn lưu giao dịch MySQL thành công; khi Redis khởi động lại, toàn bộ phiếu chờ được dựng lại đúng thứ tự, không trùng số phiếu. | Đạt |
| **IT-06** | Khóa tài khoản Bác sĩ còn ca chờ và chịu lỗi khi dịch vụ hồ sơ gián đoạn | Bác sĩ đang có phiếu chờ khám; hệ thống có sẵn lịch hẹn và đợt khám lưu cột bản chụp (snapshot). | (1) Khóa tài khoản Bác sĩ đang có ca chờ; (2) Dừng lần lượt `auth-service`, `appointment-service` và gọi danh sách đợt khám, lịch hẹn. | (1) Phiếu chờ chuyển về danh sách chờ phân công giữ nguyên số thứ tự; (2) Các màn hình danh sách vẫn trả `200 OK` nhờ dữ liệu snapshot, không phát sinh lời gọi mạng chéo. | Đạt |

### b. Mức 2 – Các test case tích hợp liên dịch vụ tiêu biểu (`IT-07` – `IT-14`)

| Mã TC | Tên kịch bản kiểm thử | Tiền điều kiện | Dữ liệu đầu vào & Bước thực hiện | Kết quả mong đợi | Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **IT-07** | Xác thực JWT, xoay vòng Refresh Token và chặn `/internal/**` qua Gateway | Toàn bộ dịch vụ đăng ký qua `api-gateway` (`http://localhost:8080`). | Đăng nhập → gọi `POST /api/v1/auth/refresh` lấy token mới → cố tình dùng lại Refresh Token cũ; gọi `GET /internal/users/doctors` qua Gateway. | Dùng lại Refresh Token cũ bị từ chối và thu hồi chuỗi phiên; mọi yêu cầu gọi `/internal/**` từ bên ngoài Gateway đều bị chặn; truy cập sai vai trò trả `403`. | Đạt |
| **IT-08** | Đặt lịch hẹn đồng thời kiểm chứng sức chứa liên dịch vụ qua OpenFeign | Khung giờ mục tiêu còn đúng 1 suất cuối (tính theo số Bác sĩ hoạt động lấy từ `auth-service`). | Gửi song song nhiều yêu cầu đặt lịch vào cùng khung giờ và thử đặt 2 lịch trong cùng ngày cho cùng thú cưng. | Chỉ đúng 1 yêu cầu hợp lệ tạo lịch thành công, các yêu cầu vượt sức chứa trả `409`; đặt lịch thứ 2 trong ngày cho cùng thú cưng trả `409 APPT_1207`. | Đạt |
| **IT-09** | Tiếp nhận từ lịch hẹn đồng bộ sự kiện sang `appointment-service` | Lịch hẹn đang ở trạng thái *Đã xác nhận* (`CONFIRMED`) trong `appointment-service`. | Lễ tân gọi API tiếp nhận kèm `appointmentId`; thử bắt đầu khám (`start-exam`) trước khi thu phí khám. | Đợt khám và hóa đơn phí khám được tạo; thao tác bắt đầu khám trước khi đóng phí bị chặn (`CLIN_1314`); sự kiện `VisitCheckedIn` cập nhật lịch hẹn sang `CHECKED_IN`. | Đạt |
| **IT-10** | Thu tiền dịch vụ đồng thời ở 6 quầy không trùng số phiếu và gộp phiếu CLS | 6 đợt khám đang chờ thu phí khám; 1 đợt khám có 2 chỉ định cùng phòng CĐHA. | Gửi song song 6 yêu cầu xác nhận thu tiền phí khám và thu tiền 2 dịch vụ CĐHA cùng đợt khám. | 6 phiếu xếp hàng được cấp số thứ tự tăng dần duy nhất không trùng lặp; 2 dịch vụ CĐHA cùng đợt khám được gộp vào duy nhất 1 phiếu phòng CĐHA. | Đạt |
| **IT-11** | Đánh giá chỉ số xét nghiệm theo ngưỡng loài và chính sách hoàn tiền khi hủy CLS | Phòng khám có cấu hình khoảng tham chiếu theo loài; 2 dịch vụ CLS đã ở trạng thái `PAID`. | (1) Nhập kết quả chỉ số dưới ngưỡng dưới, trong khoảng và trên ngưỡng trên; (2) Hủy 1 dịch vụ do lỗi phòng khám và 1 dịch vụ do khách tự hủy. | (1) Hệ thống lưu cố định `(min, max)` và gán đúng nhãn `LOW`/`NORMAL`/`HIGH`; (2) Hủy do phòng khám không thực hiện được chuyển hóa đơn sang `REFUNDED`, khách tự hủy giữ nguyên `PAID`. | Đạt |
| **IT-12** | Chốt ca, tạo hóa đơn thuốc nháp, trừ tồn kho ACID và chặn bán vượt tồn | Thuốc `Clavamox` có tồn kho `200`; Bác sĩ kê đơn `10` viên và chốt đợt khám (`close-visit`). | Chờ sự kiện `PrescriptionCreated` tạo hóa đơn thuốc nháp → xác nhận thanh toán `10` viên → gửi 5 yêu cầu thanh toán đồng thời vượt tồn kho. | Tồn kho giảm chính xác `200 → 190`, tổng tiền hóa đơn thuốc khớp `157.500`; các yêu cầu vượt tồn kho trả `409 Conflict` và rollback nguyên vẹn, tồn kho không bị âm. | Đạt |
| **IT-13** | Đối chiếu số liệu doanh thu CQRS (`reporting-service`) với giao dịch gốc | Đã hoàn tất chuỗi thanh toán dịch vụ (`530.000`), thanh toán thuốc (`157.500`) và hoàn tiền dịch vụ trong ngày. | Gọi API báo cáo doanh thu ngày và hiệu suất Bác sĩ sau khi sự kiện RabbitMQ được xử lý. | Tổng doanh thu dịch vụ, doanh thu thuốc, khoản hoàn tiền và số ca của Bác sĩ khớp chính xác với VIEW đối chiếu; thời gian phản hồi báo cáo tháng `≤ 2 giây`. | Đạt |
| **IT-14** | Đồng bộ thông báo 10 sự kiện RabbitMQ, WebSocket/STOMP và gửi Email | `notification-service` kết nối RabbitMQ và máy chủ SMTP cục bộ (Mailpit). | Kích hoạt 10 mốc sự kiện nghiệp vụ; mở kết nối WebSocket/STOMP bằng JWT của từng vai trò và gọi API đánh dấu đã đọc. | Thông báo gửi đúng đối tượng nhận qua cả CSDL lẫn STOMP thời gian thực; chặn đăng ký kênh vai trò khác; đánh dấu đã đọc có tính idempotent; Mailpit nhận đúng email xác nhận. | Đạt |

---

## 3.4.3. Kiểm thử hệ thống đầu-cuối (System / End-to-End Testing)

Phần kiểm thử giao diện chạy trực tiếp trên Chrome headless với tổng cộng **117 test case** (**69 test case** đi theo luồng khám chữa bệnh từ đầu đến cuối và **48 test case** quét toàn bộ màn hình của 6 vai trò). Kịch bản **chạy trên cụm Docker Compose đầy đủ gồm 5 CSDL MySQL 8, Redis 7 và RabbitMQ thật** với tập **seed data** khởi tạo sạch riêng cho phiên kiểm thử. Trong suốt quá trình chạy, kịch bản tự động theo dõi log trình duyệt và phản hồi mạng để chắc chắn không xuất hiện lỗi JavaScript hay mã lỗi HTTP (`4xx`, `5xx`). Bảng bên dưới tổng hợp **10 test case đầu-cuối tiêu biểu (`ST-01` – `ST-10`)**.

| Mã TC | Tên kịch bản kiểm thử | Tiền điều kiện | Các bước thao tác trên giao diện | Kết quả mong đợi | Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **ST-01** | Khách đăng ký, đăng nhập và đặt lịch hẹn khám trực tuyến | Trình duyệt mở cổng khách hàng; ngày dự kiến còn khung giờ trống. | Xem khung giờ công khai → đăng nhập Chủ thú cưng → chọn thú cưng, ngày, khung giờ, lý do khám → xác nhận đặt lịch. | Hiển thị mã lịch hẹn ở trạng thái *Chờ xác nhận*; danh sách lịch hẹn của khách cập nhật ngay, không phát sinh lỗi trình duyệt hay mã lỗi HTTP. | Đạt |
| **ST-02** | Lễ tân đặt lịch hộ, duyệt lịch trực tuyến và khách đổi/hủy lịch | Có 1 lịch hẹn trực tuyến *Chờ xác nhận*; Lễ tân đã đăng nhập. | Lễ tân duyệt lịch hẹn sang *Đã xác nhận*; tạo mới khách hàng tại quầy (hiển thị mật khẩu tạm 1 lần) và đặt lịch hộ; khách đăng nhập đổi/hủy lịch trước 2 giờ. | Trạng thái lịch hẹn cập nhật đúng theo từng thao tác; tài khoản khách mới đăng nhập thành công bằng mật khẩu tạm; lịch hủy hoàn trả suất trống. | Đạt |
| **ST-03** | Tiếp nhận thú cưng, phân công Bác sĩ và thu phí khám phát phiếu | Thú cưng đã có lịch hẹn hôm nay; phòng khám có Bác sĩ đang hoạt động. | Lễ tân tiếp nhận thú cưng kèm chọn Bác sĩ phụ trách → mở bảng kê công nợ → xác nhận thu tiền phí khám. | Đợt khám chuyển *Chờ khám*; hệ thống tự động phát phiếu vào hàng đợi Bác sĩ ngay sau khi thu phí; màn hình điều phối cập nhật số thứ tự. | Đạt |
| **ST-04** | Luồng cấp cứu ưu tiên vượt lên đầu hàng đợi không chờ thu phí trước | Hàng đợi Bác sĩ đang có sẵn các ca thường chờ khám. | Lễ tân tiếp nhận thú cưng vãng lai và đánh dấu cờ *Cấp cứu*, phân công Bác sĩ. | Phiếu cấp cứu được phát ngay lập tức mà chưa cần thu phí khám, hiển thị đứng đầu danh sách chờ của Bác sĩ trên các ca thường. | Đạt |
| **ST-05** | Khám giai đoạn 1, chỉ định Xét nghiệm & CĐHA và thu phí cận lâm sàng | Bác sĩ đã đăng nhập và có bệnh nhân ở đầu hàng đợi. | Bác sĩ gọi số → bắt đầu khám → nhập sinh hiệu, bệnh sử, chẩn đoán sơ bộ → chỉ định Xét nghiệm và CĐHA → Lễ tân thu tiền hóa đơn CLS. | Đợt khám chuyển *Chờ kết quả cận lâm sàng*; chỉ sau khi Lễ tân thu tiền, phiếu mới xuất hiện ở hàng đợi phòng Xét nghiệm và phòng CĐHA. | Đạt |
| **ST-06** | KTV Xét nghiệm & KTV CĐHA thực hiện dịch vụ và trả kết quả có ảnh | Đã có phiếu chờ tại phòng Xét nghiệm và phòng CĐHA. | KTV Xét nghiệm gọi số, xác nhận lấy mẫu, nhập các chỉ số và hoàn tất; KTV CĐHA gọi số, tải tệp ảnh hợp lệ (JPEG/PNG), nhập kết luận và hoàn tất. | Hệ thống tự đánh giá nhãn Thấp/Bình thường/Cao theo loài; ảnh CĐHA hiển thị xem trước được; đợt khám tự động phát phiếu ưu tiên quay lại hàng đợi Bác sĩ. | Đạt |
| **ST-07** | Khám giai đoạn 2, kê đơn có cảnh báo tồn kho và chốt đợt khám | Đợt khám đã hoàn tất đủ kết quả cận lâm sàng. | Bác sĩ gọi phiếu ưu tiên → xem kết quả XN & ảnh CĐHA → cập nhật chẩn đoán xác định → kê đơn thuốc (gồm 1 dòng vượt tồn kho) → chốt đợt khám. | Cảnh báo vượt tồn kho hiển thị rõ nhưng vẫn cho lưu đơn; chốt ca khóa hồ sơ không cho sửa trực tiếp và sinh hóa đơn thuốc nháp bên quầy thu ngân. | Đạt |
| **ST-08** | Thu dịch vụ tại phòng kèm giảm giá và bán thuốc theo đơn trừ tồn kho | Đợt khám đã chốt, còn 1 dịch vụ tại phòng chưa thu và 1 hóa đơn thuốc nháp. | Lễ tân áp dụng giảm giá hợp lệ và thu tiền dịch vụ tại phòng → mở hóa đơn thuốc nháp, điều chỉnh số lượng và xác nhận thanh toán thuốc. | Đợt khám chuyển *Đã hoàn thành*; hóa đơn thuốc chuyển *Đã thanh toán*, tồn kho thuốc giảm tương ứng; hủy hóa đơn thuốc nháp ở ca khác vẫn giữ đợt khám *Đã hoàn thành*. | Đạt |
| **ST-09** | Tra cứu bệnh án điện tử, xem ảnh CĐHA có chữ ký tạm và thông báo | Chủ thú cưng và Bác sĩ/Lễ tân có đợt khám đã hoàn tất kèm ảnh CĐHA. | Chủ thú cưng mở lịch sử bệnh án của thú cưng mình, mở xem ảnh CĐHA và xem hộp thông báo; Bác sĩ/Lễ tân tra cứu hồ sơ bệnh án tại phòng khám. | Hiển thị đầy đủ sinh hiệu, kết quả XN kèm khoảng tham chiếu đã khóa, ảnh CĐHA tải thành công qua đường dẫn ký tạm; Chủ thú cưng không xem được bệnh án của khách khác (`403`). | Đạt |
| **ST-10** | Quản trị viên cập nhật bảng giá dịch vụ và xem báo cáo doanh thu – hiệu suất | Quản trị viên đã đăng nhập; hệ thống đã phát sinh doanh thu dịch vụ và thuốc trong ngày. | Quản trị viên mở danh mục dịch vụ tạo kỳ giá mới → mở màn hình Báo cáo doanh thu ngày và Hiệu suất Bác sĩ lọc theo khoảng thời gian. | Kỳ giá mới có hiệu lực, lịch sử giá cũ được giữ nguyên; báo cáo hiển thị chính xác doanh thu dịch vụ, thuốc, số lượt khám và hiệu suất từng Bác sĩ; toàn bộ trang của 6 vai trò không phát sinh lỗi trình duyệt hay mã lỗi HTTP (`4xx`, `5xx`). | Đạt |

---

## 3.4.4. Tổng kết và đánh giá kết quả kiểm thử

| Tầng kiểm thử | Công cụ / Bộ kịch bản | Số lượng thực thi | Kết quả | Ghi chú |
| :--- | :--- | :---: | :---: | :--- |
| Kiểm thử đơn vị (Unit Test) | JUnit 5 + Mockito (8 module) | **642** | Đạt 100% | Chạy độc lập không phụ thuộc hạ tầng ngoài |
| Kiểm thử tích hợp hạ tầng | `OutboxMySqlIT` (MySQL 8) + `v4_resilience.mjs` | **68** | Đạt 100% | Kiểm chứng chịu lỗi RabbitMQ, Redis và các microservice nghiệp vụ (`auth`, `appointment`, `clinical`) |
| Kiểm thử tích hợp liên dịch vụ | `backend_v4.mjs`, `notification_v4.mjs`, `features_v4.mjs` | **269** | Đạt 100% | Kiểm chứng Gateway, Feign, Outbox, STOMP và CQRS |
| Kiểm thử hệ thống đầu-cuối (E2E UI) | `fe_smoke_v4.mjs`, `fe_pages_v4.mjs` (Chrome headless) | **117** | Đạt 100% | Phủ toàn bộ 6 vai trò, không phát sinh lỗi JavaScript hay mã lỗi HTTP (`4xx`, `5xx`) |
| **Tổng cộng** | | **1.096** | **Đạt 100%** | |

Nhìn chung, cả **1.096 test case** ở 3 tầng đều vượt qua, không ghi nhận sai lệch về công nợ, tồn kho thuốc hay thứ tự hàng đợi khi có nhiều yêu cầu đồng thời. Khi thử ngắt kết nối RabbitMQ, Redis hoặc một vài microservice nghiệp vụ rồi bật lại, các cơ chế Transactional Outbox, Idempotent Consumer, phục hồi hàng đợi từ MySQL và bảng tổng hợp CQRS vẫn đồng bộ lại đủ dữ liệu theo đúng thiết kế.
