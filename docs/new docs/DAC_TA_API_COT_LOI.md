# ĐẶC TẢ GIAO DIỆN LẬP TRÌNH ỨNG DỤNG (REST API) CỐT LÕI
## HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y (VETERINARY CLINIC MANAGEMENT SYSTEM)

Toàn bộ hệ thống backend hiện triển khai tổng cộng **139 API** trên 6 dịch vụ nghiệp vụ, trong đó có **127 API công khai** phục vụ giao diện người dùng và **12 API nội bộ** dùng để trao đổi dữ liệu giữa các dịch vụ. Do nhiều endpoint mang tính phụ trợ hoặc truy vấn danh mục nhỏ lẻ, phần dưới đây chỉ trình bày quy ước thiết kế chung và chọn lọc **51 API công khai cốt lõi** cùng **9 API nội bộ chính** gắn trực tiếp với các luồng nghiệp vụ trọng tâm của phòng khám.

---

## 1. Quy ước thiết kế API chung

- **Cổng truy cập & định dạng:** Mọi yêu cầu từ client đi qua `api-gateway` với tiền tố `/api/v1/...`, định dạng `application/json` (riêng tải tệp ảnh chẩn đoán hình ảnh dùng `multipart/form-data`), mốc thời gian chuẩn **ISO-8601 UTC**.
- **Xác thực & phân quyền (RBAC):** Các endpoint yêu cầu đăng nhập truyền header `Authorization: Bearer <AccessToken>` (JWT HS256, hiệu lực 30 phút). `api-gateway` xác thực chữ ký JWT, xóa header `X-User-*` từ client và gắn lại danh tính/vai trò hợp lệ trước khi chuyển tiếp; 6 vai trò gồm: Chủ thú cưng (`PET_OWNER`), Lễ tân (`RECEPTIONIST`), Bác sĩ thú y (`VETERINARIAN`), KTV Xét nghiệm (`LAB_TECHNICIAN`), KTV Chẩn đoán hình ảnh (`IMAGING_TECHNICIAN`) và Quản trị viên (`ADMIN`).
- **Phân trang:** Các API tìm kiếm/danh sách dùng tham số chuẩn `?page=0&size=20` và trả về `PageResponse<T>` (`items`, `page`, `size`, `totalElements`, `totalPages`).
- **Cấu trúc phản hồi thống nhất (`ApiResponse<T>`):**

```json
// Phản hồi thành công (HTTP 200 / 201)
{
  "status": 200,
  "message": "Thao tác thành công",
  "data": { "...": "..." },
  "timestamp": "2026-10-30T02:15:00Z"
}

// Phản hồi lỗi nghiệp vụ hoặc hệ thống (HTTP 4xx / 5xx)
{
  "status": 409,
  "errorCode": "APPT_1207",
  "message": "Thú cưng này đã có lịch hẹn khác trong ngày",
  "timestamp": "2026-10-30T02:15:00Z"
}
```

- **Quy ước mã trạng thái HTTP (RFC 9110):** `200 OK` (truy vấn/cập nhật/chuyển trạng thái thành công), `201 Created` (tạo tài nguyên mới), `400 Bad Request` (sai dữ liệu đầu vào hoặc vi phạm quy tắc kiểm tra), `401 Unauthorized` (thiếu/hết hạn JWT), `403 Forbidden` (sai vai trò hoặc không đúng chủ sở hữu), `404 Not Found` (không tìm thấy tài nguyên), `409 Conflict` (trùng dữ liệu, hết sức chứa, hết tồn kho hoặc xung đột trạng thái), `429 Too Many Requests` (tạm chặn đăng nhập sai quá 5 lần), `503 Service Unavailable` (dịch vụ liên kết tạm gián đoạn).

---

## 2. Bảng tổng hợp 51 API công khai tiêu biểu

| Mã | Method | Endpoint | Quyền / Người gọi | Chức năng |
| :---: | :---: | :--- | :--- | :--- |
| **API-01** | `POST` | `/api/v1/auth/register` | Khách chưa đăng nhập | Đăng ký tài khoản Chủ thú cưng mới với số điện thoại duy nhất. |
| **API-02** | `POST` | `/api/v1/auth/login` | Khách chưa đăng nhập | Đăng nhập hệ thống và cấp cặp Access Token / Refresh Token. |
| **API-03** | `POST` | `/api/v1/auth/refresh` | Người dùng có Refresh Token | Làm mới phiên đăng nhập và xoay vòng Refresh Token. |
| **API-04** | `POST` | `/api/v1/auth/logout` | Người dùng có Refresh Token | Đăng xuất và thu hồi Refresh Token hiện tại. |
| **API-05** | `GET`, `POST` | `/api/v1/auth/users` | Lễ tân, Quản trị viên | Tìm kiếm khách hàng đa tiêu chí và tạo mới tài khoản Chủ thú cưng tại quầy. |
| **API-06** | `GET`, `POST` | `/api/v1/staff` | Quản trị viên | Tra cứu danh sách và tạo mới tài khoản, hồ sơ nhân sự, vai trò, phòng làm việc và CCHN Bác sĩ. |
| **API-07** | `GET`, `PUT` | `/api/v1/staff/{id}` | Quản trị viên | Xem chi tiết và cập nhật hồ sơ nhân sự, vai trò, số phòng làm việc. |
| **API-08** | `GET`, `POST` | `/api/v1/pets` | Chủ thú cưng, Lễ tân *(GET thêm Bác sĩ thú y, Quản trị viên)* | Tìm kiếm danh sách và đăng ký mới hồ sơ thú cưng theo chủ sở hữu. |
| **API-09** | `GET`, `PUT`, `DELETE` | `/api/v1/pets/{id}` | Chủ thú cưng, Lễ tân *(GET thêm toàn bộ nhân sự)* | Xem chi tiết, cập nhật và ngừng sử dụng hồ sơ thú cưng. |
| **API-10** | `GET`, `POST` | `/api/v1/catalog/services` | Quản trị viên *(GET cho toàn bộ nhân sự)* | Lấy danh sách và thêm mới dịch vụ khám, cận lâm sàng hoặc thủ thuật. |
| **API-11** | `GET`, `PUT` | `/api/v1/catalog/services/{id}` | Quản trị viên *(GET cho toàn bộ nhân sự)* | Xem chi tiết, cập nhật thông tin và trạng thái sử dụng của dịch vụ. |
| **API-12** | `POST` | `/api/v1/catalog/services/{id}/prices` | Quản trị viên | Thiết lập kỳ giá dịch vụ mới theo mốc hiệu lực (đóng kỳ giá cũ, giữ lịch sử giá). |
| **API-13** | `PUT` | `/api/v1/clinical/lab-test-items/{id}/ranges/{speciesId}` | Quản trị viên | Thiết lập và cập nhật khoảng tham chiếu sinh lý `(min, max)` của chỉ số xét nghiệm theo loài. |
| **API-14** | `GET`, `POST` | `/api/v1/pharmacy/medicines` | Quản trị viên *(GET thêm Bác sĩ thú y, Lễ tân)* | Tìm kiếm danh sách và thêm mới thuốc vào danh mục kèm hoạt chất, ngưỡng tồn kho. |
| **API-15** | `GET`, `PUT` | `/api/v1/pharmacy/medicines/{id}` | Quản trị viên *(GET thêm Bác sĩ thú y, Lễ tân)* | Xem chi tiết và cập nhật thông tin, thành phần hoạt chất, ngưỡng tồn kho của thuốc. |
| **API-16** | `POST` | `/api/v1/pharmacy/medicines/{id}/prices` | Quản trị viên | Thiết lập kỳ giá thuốc mới theo mốc hiệu lực (đóng kỳ giá cũ, giữ lịch sử giá). |
| **API-17** | `POST` | `/api/v1/pharmacy/medicines/{id}/import` | Quản trị viên | Ghi nhận phiếu nhập kho thuốc (số lượng dương, giá nhập tùy chọn) và tăng tồn kho. |
| **API-18** | `GET` | `/api/v1/appointments/slots` | Công khai | Tra cứu tình trạng còn chỗ của 14 khung giờ khám 30 phút theo ngày dự kiến. |
| **API-19** | `POST` | `/api/v1/appointments` | Chủ thú cưng, Lễ tân | Tạo lịch hẹn khám mới (trực tuyến `PENDING` hoặc đặt hộ `CONFIRMED`). |
| **API-20** | `POST` | `/api/v1/appointments/{id}/confirm` | Lễ tân | Duyệt xác nhận lịch hẹn đặt trực tuyến sang trạng thái `CONFIRMED`. |
| **API-21** | `POST` | `/api/v1/appointments/{id}/reschedule` | Chủ thú cưng, Lễ tân | Đổi ngày hoặc khung giờ khám sang suất còn trống (trước giờ hẹn tối thiểu 2 giờ với khách). |
| **API-22** | `POST` | `/api/v1/appointments/{id}/cancel` | Chủ thú cưng, Lễ tân | Hủy hoặc từ chối lịch hẹn kèm lý do bắt buộc và giải phóng suất sức chứa. |
| **API-23** | `POST` | `/api/v1/clinical/pet-visits/check-in` | Lễ tân | Tiếp nhận thú cưng (từ lịch hẹn hoặc vãng lai), sàng lọc cấp cứu và lập hóa đơn phí khám. |
| **API-24** | `GET` | `/api/v1/clinical/pet-visits/queue` | Lễ tân, Quản trị viên | Xem bảng điều phối hàng đợi (chờ thu phí, chờ phân công, hàng đợi từng Bác sĩ & gợi ý). |
| **API-25** | `POST` | `/api/v1/clinical/pet-visits/{id}/assign-doctor` | Lễ tân | Phân công hoặc chuyển Bác sĩ thú y đang hoạt động cho đợt khám đang chờ. |
| **API-26** | `POST` | `/api/v1/clinical/queue-tickets/call-next` | Bác sĩ thú y, KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Gọi phiếu ưu tiên đứng đầu hàng đợi phòng Bác sĩ, Xét nghiệm hoặc CĐHA. |
| **API-27** | `POST` | `/api/v1/clinical/queue-tickets/{id}/start` | KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Bắt đầu thực hiện phiếu cận lâm sàng (chuyển phiếu và các dịch vụ trong phiếu sang đang thực hiện). |
| **API-28** | `POST` | `/api/v1/clinical/pet-visits/{id}/start-exam` | Bác sĩ thú y | Bắt đầu khám lâm sàng giai đoạn 1 và khởi tạo hồ sơ khám chuyên môn. |
| **API-29** | `POST` | `/api/v1/clinical/pet-visits/{id}/vital-signs` | Bác sĩ thú y | Ghi nhận một lần đo dấu hiệu sinh tồn mới độc lập (cân nặng, thân nhiệt, nhịp tim...). |
| **API-30** | `PUT` | `/api/v1/clinical/pet-visits/{id}/medical-record` | Bác sĩ thú y | Cập nhật bệnh sử, khám lâm sàng, chẩn đoán sơ bộ/xác định, phác đồ và ngày tái khám. |
| **API-31** | `POST` | `/api/v1/clinical/pet-visits/{id}/paraclinical-orders` | Bác sĩ thú y | Chỉ định dịch vụ Xét nghiệm/CĐHA, lập hóa đơn cố định giá và chuyển ca chờ kết quả. |
| **API-32** | `POST` | `/api/v1/clinical/service-details/{id}/sample-collected` | KTV Xét nghiệm | Xác nhận đã lấy mẫu xét nghiệm và cập nhật trạng thái sẵn sàng liên phòng cho phòng CĐHA. |
| **API-33** | `POST` | `/api/v1/clinical/service-details/{id}/lab-results` | KTV Xét nghiệm | Nhập kết quả các chỉ số xét nghiệm, lưu cố định ngưỡng loài và đánh giá Thấp/Bình thường/Cao. |
| **API-34** | `POST` | `/api/v1/clinical/service-details/{id}/imaging-result` | KTV Chẩn đoán hình ảnh | Tải tệp ảnh y khoa (1–10 tệp JPEG/PNG/DICOM) kèm mô tả và kết luận CĐHA. |
| **API-35** | `POST` | `/api/v1/clinical/service-details/{id}/cancel` | Bác sĩ thú y, KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Hủy dịch vụ chưa hoàn tất kèm lý do và tự động hủy/hoàn tiền hóa đơn theo chính sách. |
| **API-36** | `POST` | `/api/v1/clinical/pet-visits/{id}/start-phase2` | Bác sĩ thú y | Bắt đầu khám giai đoạn 2 cho ca đã có kết quả cận lâm sàng. |
| **API-37** | `PUT` | `/api/v1/clinical/pet-visits/{visitId}/prescription` | Bác sĩ thú y | Kê hoặc cập nhật đơn thuốc điện tử kèm cảnh báo tồn kho và tiền sử dị ứng. |
| **API-38** | `POST` | `/api/v1/clinical/pet-visits/{id}/close-visit` | Bác sĩ thú y | Chốt đợt khám sang chờ thanh toán, khóa hồ sơ và kích hoạt tạo hóa đơn thuốc nháp. |
| **API-39** | `POST` | `/api/v1/clinical/pet-visits/{id}/reopen` | Bác sĩ thú y, Quản trị viên | Mở lại hồ sơ đợt khám đang chờ thanh toán (kèm lý do bắt buộc) để điều chỉnh chuyên môn. |
| **API-40** | `GET` | `/api/v1/clinical/pet-visits/{id}/service-invoices` | Lễ tân, Bác sĩ thú y, Quản trị viên | Xem bảng kê chi tiết các hóa đơn dịch vụ đang chờ thu hoặc công nợ của đợt khám. |
| **API-41** | `POST` | `/api/v1/clinical/service-invoices/{id}/discount` | Lễ tân | Áp dụng số tiền giảm giá hợp lệ trên từng hóa đơn dịch vụ đang chờ thu. |
| **API-42** | `POST` | `/api/v1/clinical/pet-visits/{id}/service-invoices/confirm-payment` | Lễ tân | Xác nhận thu tiền hóa đơn dịch vụ, tự động phát phiếu xếp hàng hoặc hoàn thành đợt khám. |
| **API-43** | `PUT` | `/api/v1/billing/medicine-invoices/{id}/items` | Lễ tân, Quản trị viên | Điều chỉnh số lượng mua, bỏ dòng thuốc hoặc áp dụng giảm giá trên hóa đơn thuốc nháp. |
| **API-44** | `POST` | `/api/v1/billing/medicine-invoices/{id}/cancel` | Lễ tân, Quản trị viên | Hủy hóa đơn thuốc nháp khi khách hàng chọn mua thuốc bên ngoài theo đơn in. |
| **API-45** | `POST` | `/api/v1/billing/medicine-invoices/{id}/confirm-payment` | Lễ tân, Quản trị viên | Xác nhận thanh toán hóa đơn thuốc, chốt giá hiệu lực và trừ tồn kho đồng thời. |
| **API-46** | `GET` | `/api/v1/pets/{id}/medical-history` | Chủ thú cưng, Lễ tân, Bác sĩ thú y, Quản trị viên | Tra cứu lịch sử các đợt khám và chi tiết bệnh án điện tử của thú cưng. |
| **API-47** | `GET` | `/api/v1/clinical/imaging-attachments/{id}/url` | Chủ thú cưng, Lễ tân, Bác sĩ thú y, KTV Chẩn đoán hình ảnh, Quản trị viên | Cấp đường dẫn truy cập tệp ảnh CĐHA có chữ ký tạm hiệu lực 60 phút. |
| **API-48** | `GET` | `/api/v1/reports/revenue/daily` | Quản trị viên | Xem báo cáo tổng hợp doanh thu theo ngày (tách dịch vụ, thuốc và khoản hoàn tiền). |
| **API-49** | `GET` | `/api/v1/reports/doctors/performance` | Quản trị viên | Xem báo cáo hiệu suất làm việc của từng Bác sĩ (số ca hoàn tất, hủy, cấp cứu, doanh thu). |
| **API-50** | `GET` | `/api/v1/reports/visits/summary` | Quản trị viên | Xem báo cáo tổng hợp số lượng lượt khám theo trạng thái trong khoảng thời gian. |
| **API-51** | `GET` | `/api/v1/notifications` | Tất cả người dùng đã đăng nhập | Lấy danh sách thông báo gần nhất của người dùng hiện tại. |

---

## 3. Bảng tổng hợp 9 API nội bộ (OpenFeign – chỉ đọc)

> **Bảo mật:** Các endpoint `/internal/**` chỉ phục vụ giao tiếp đồng bộ giữa các microservice trong mạng nội bộ và **không được khai báo route tại `api-gateway`**, ngăn truy cập trực tiếp từ bên ngoài.

| Mã | Method | Endpoint | Quyền / Người gọi | Chức năng |
| :---: | :---: | :--- | :--- | :--- |
| **INT-01** | `GET` | `/internal/users/{id}` | `appointment-service`, `clinical-service` *(Nội bộ)* | Xác minh tài khoản khách hàng hoặc Bác sĩ còn hoạt động và lấy thông tin tóm tắt. |
| **INT-02** | `GET` | `/internal/users/active-doctors/count` | `appointment-service` *(Nội bộ)* | Đếm số Bác sĩ thú y đang hoạt động để tính sức chứa khung giờ đặt lịch. |
| **INT-03** | `GET` | `/internal/users/doctors` | `clinical-service` *(Nội bộ)* | Lấy danh sách Bác sĩ thú y đang hoạt động kèm số phòng cố định cho bảng điều phối. |
| **INT-04** | `GET` | `/internal/appointments/{id}` | `clinical-service` *(Nội bộ)* | Kiểm tra trạng thái, ngày hẹn và thú cưng của lịch hẹn khi tiếp nhận tại quầy. |
| **INT-05** | `GET` | `/internal/pets/{id}` | `appointment-service` *(Nội bộ)* | Xác thực quyền sở hữu thú cưng và chụp thông tin tên thú cưng khi đặt lịch. |
| **INT-06** | `GET` | `/internal/pet-visits/{id}/summary` | `billing-pharmacy-service` *(Nội bộ)* | Lấy thông tin tóm tắt đợt khám, chủ nuôi và thú cưng cho hóa đơn thuốc. |
| **INT-07** | `GET` | `/internal/medicines/{id}` | `clinical-service` *(Nội bộ)* | Tra cứu thông tin thuốc, hoạt chất và tồn kho hiện tại để cảnh báo khi Bác sĩ kê đơn. |
| **INT-08** | `GET` | `/internal/medicine-invoices/status` | `clinical-service` *(Nội bộ)* | Kiểm tra trạng thái hóa đơn thuốc theo `prescriptionId` trước khi cho sửa đơn thuốc. |
| **INT-09** | `GET` | `/internal/outbox/events` | `reporting-service` *(Nội bộ)* | Thu thập lại các sự kiện nghiệp vụ đã phát từ dịch vụ nguồn khi dựng lại dữ liệu báo cáo. |
