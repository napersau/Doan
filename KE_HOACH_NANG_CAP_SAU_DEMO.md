# Kế hoạch Nâng cấp Hệ thống Sau Buổi Demo (Không ảnh hưởng Sơ đồ Báo cáo)

## Mục tiêu & Cam kết Báo cáo
Triển khai trọn vẹn các góp ý sau buổi demo của Giảng viên hướng dẫn , đồng thời đảm bảo **tác động lên báo cáo gần như bằng 0**:
- **0 thay đổi Backend / CSDL / API mới** (tận dụng 100% các endpoint đã có sẵn như `GET /api/v1/clinical/pet-visits`, `GET /api/v1/appointments`, `GET /api/v1/reports/*`, `GET /api/v1/pharmacy/medicines`).
- **0 sơ đồ phải vẽ lại** (không thay đổi bất kỳ Sequence Diagram, Class Diagram, ERD hay Use Case Diagram nào).

---

## Các hạng mục triển khai

### 1. Chuẩn hóa Validation cho toàn bộ Form nhập liệu (`fe/`)

- **[NEW] `fe/src/lib/validation.js`:** Xây dựng bộ hàm kiểm tra dữ liệu đầu vào dùng chung:
  - Số điện thoại Việt Nam (`/^0[35789]\d{8}$/`), email chuẩn, mật khẩu (`≥ 6` ký tự, không chỉ chứa khoảng trắng), họ tên không rỗng.
  - Sinh hiệu thú y: cân nặng (`0.1 – 200 kg`), thân nhiệt (`30 – 45°C`), nhịp tim (`20 – 300`), nhịp thở (`5 – 150`).
  - Tài chính & kho: đơn giá `≥ 0`, VAT `0 – 100%`, giảm giá `0 ≤ discount ≤ tổng hóa đơn`, số lượng thuốc nguyên dương `> 0`, ngưỡng xét nghiệm `0 ≤ min ≤ max`.
  - Tệp ảnh CĐHA: `1 – 10` tệp, mỗi tệp `≤ 20 MB`, **tổng dung lượng `≤ 60 MB`**, định dạng `.jpg/.jpeg/.png/.dcm`.
  - Ngày tháng: ngày sinh thú cưng không lớn hơn hôm nay; ngày tái khám không ở quá khứ; khoảng lọc báo cáo `from ≤ to` và `≤ 366` ngày.
- **[MODIFY] Toàn bộ form nhập liệu trên `fe/src/pages/` và `fe/src/components/shared/`:** Bổ sung hiển thị lỗi inline ngay dưới từng trường (`errors.<field>`) cho:
  - `Auth/LoginPage.js`, `Auth/RegisterPage.js`, `Customer/ProfilePage.js`
  - `shared/CustomerFormDialog.js`, `shared/PetFormDialog.js`, `shared/AppointmentDialogs.js`
  - `Customer/BookingPage.js`, `Reception/IntakePage.js`
  - `Veterinarian/VisitPage.js` (sinh hiệu, hồ sơ khám, kê đơn thuốc)
  - `Paraclinic/EntryPage.js` (xét nghiệm, chẩn đoán hình ảnh — bổ sung kiểm tra tổng `≤ 60 MB`)
  - `Reception/InvoiceDetailPage.js`, `shared/MedicineSale.js` (giảm giá, số lượng thực mua)
  - `Admin/UsersPage.js`, `Admin/ServicesPage.js`, `Admin/LabConfigPage.js`, `Admin/MedicinesPage.js`

---

### 2. In Đơn thuốc tại màn hình Bác sĩ & Mẫu in chuẩn Đơn thuốc thú y + Hóa đơn thuốc

- **[NEW] `fe/src/styles/print.css` & `fe/src/components/shared/PrintDocuments.js`:** Xây dựng **2 mẫu in chuẩn chuyên nghiệp** (khổ A4/A5, ẩn sidebar/nút bấm khi `@media print`, hỗ trợ đọc số tiền bằng chữ tiếng Việt):
  1. **Mẫu Đơn thuốc thú y (`PrescriptionPrintView`):**
     - Tiêu đề phòng khám (PawCare Veterinary Clinic, địa chỉ, hotline), tiêu đề **ĐƠN THUỐC THÚ Y**, mã đợt khám, ngày kê.
     - Khối thông tin Chủ thú cưng & Thú cưng (họ tên, SĐT, tên thú cưng, loài/giống, cân nặng gần nhất, chẩn đoán xác định).
     - Bảng chi tiết thuốc kê chuẩn y khoa: `STT | Tên thuốc | Liều dùng | Tần suất | Thời gian (ngày) | Số lượng | Hướng dẫn sử dụng`.
     - Lời dặn Bác sĩ, ngày hẹn tái khám, khu vực ký tên **Bác sĩ khám bệnh** (in sẵn họ tên).
  2. **Mẫu Hóa đơn bán thuốc (`MedicineInvoicePrintView`):**
     - Header phòng khám, tiêu đề **HÓA ĐƠN BÁN THUỐC**, mã hóa đơn, ngày giờ lập, nhân viên thu ngân, trạng thái thanh toán.
     - Khối thông tin khách hàng, thú cưng và Bác sĩ kê đơn.
     - Bảng chi tiết rõ viền: `STT | Tên thuốc | ĐVT | SL kê | SL mua | Đơn giá | VAT (%) | Thành tiền`.
     - Khối tổng kết căn phải: Tạm tính, Giảm giá, **Tổng thanh toán** + dòng *Bằng chữ: ... đồng*.
     - Khu vực chữ ký **Khách hàng** và **Thu ngân**, ghi chú kiểm tra thuốc trước khi rời quầy.
- **[MODIFY] `fe/src/pages/Veterinarian/VisitPage.js` & `fe/src/components/shared/MedicineSale.js`:**
  - Đặt nút **`In đơn thuốc`** trực tiếp tại tab Đơn thuốc trong `Veterinarian/VisitPage.js` (Bác sĩ có thể in ngay sau khi lưu hoặc sau khi chốt ca).
  - Thay thế bố cục in cũ trong `MedicineSale.js` bằng `MedicineInvoicePrintView` (kèm tùy chọn in lại đơn thuốc khi cần).

---

### 3. Mục "Ca đã xử lý" (KPI + Bộ lọc + Danh sách) & Export CSV cho Lễ tân và Bác sĩ

- **[NEW] `fe/src/lib/exportCsv.js`:** Hàm xuất CSV chuẩn **UTF-8 BOM (`\uFEFF`)** mở trực tiếp bằng Excel không lỗi tiếng Việt, tự động escape dấu `,`, `"`, xuống dòng và đặt tên file kèm ngày (`ca-da-xu-ly-yyyy-MM-dd.csv`).
- **[NEW] `fe/src/components/shared/ProcessedVisitsView.js`:** Component dùng chung gọi trực tiếp `visitsApi.list({ status, date, doctorId, keyword, page, size })`:
  - **4 thẻ thống kê KPI:** Tổng số ca, Hoàn thành (`COMPLETED`), Đang xử lý, Cấp cứu / Đã hủy.
  - **Thanh bộ lọc thực tế:** Ô tìm kiếm (mã ca, thú cưng, chủ nuôi, SĐT), chọn ngày (mặc định hôm nay / xem tất cả ngày), lọc trạng thái, lọc Bác sĩ (hiển thị với Lễ tân; với Bác sĩ tự động khóa theo `user.id`).
  - **Bảng danh sách phân trang** hiển thị mã ca, thời gian, thú cưng, Chủ thú cưng, Bác sĩ, trạng thái, loại (Cấp cứu/Thường) + liên kết xem chi tiết.
  - **Nút `Xuất Excel (CSV)`:** Tải về toàn bộ danh sách ca khớp điều kiện lọc hiện tại.
- **[NEW] `fe/src/pages/Reception/VisitsPage.js` & `fe/src/pages/Veterinarian/VisitsPage.js`:** Tích hợp `ProcessedVisitsView` vào route & menu điều hướng của **Lễ tân** (`/reception/visits` – *"Ca đã xử lý"*) và **Bác sĩ** (`/vet/visits` – *"Ca đã xử lý"*).

---

### 4. Nâng cấp Trang Quản trị viên (`fe/src/pages/Admin/`)

- **[MODIFY] `fe/src/pages/Admin/DashboardPage.js`:**
  - Bổ sung **Biểu đồ cột doanh thu 7 ngày gần nhất** (tách doanh thu dịch vụ và thuốc, vẽ bằng SVG/CSS thuần).
  - Bổ sung bảng **Trạng thái hoạt động của Bác sĩ trực tiếp** (tên Bác sĩ, số phòng, trạng thái Sẵn sàng/Đang khám, số ca đang chờ) lấy từ `visitsApi.doctorsStatus()` / `visitsApi.queue()`.
- **[NEW] `fe/src/pages/Admin/AppointmentsPage.js`:** Thêm mục **Lịch hẹn** trong menu Admin cho phép Quản trị viên xem tổng quan, lọc theo ngày/trạng thái/từ khóa và **Export CSV** danh sách lịch hẹn toàn phòng khám.
- **[MODIFY] `fe/src/pages/Admin/ReportsPage.js`, `MedicinesPage.js`, `VisitsPage.js`:**
  - Bổ sung nút **`Xuất Excel (CSV)`** cho Báo cáo doanh thu ngày, Hiệu suất Bác sĩ, Danh mục tồn kho thuốc và Danh sách đợt khám.
  - Bổ sung khối/tab **Theo dõi công nợ chưa thu** trên `Admin/ReportsPage.js` (dùng dữ liệu công nợ từ API báo cáo hiện có).

---

## Kế hoạch kiểm thử sau khi triển khai

1. **Kiểm thử tự động:** Chạy `npm run build` tại `fe/` đảm bảo 0 lỗi biên dịch; kiểm thử đơn vị các hàm trong `validation.js` và `exportCsv.js` bằng Node.js.
2. **Kiểm thử thủ công trên giao diện:**
   - Kiểm tra hiển thị lỗi inline trên toàn bộ form chính (SĐT sai, cân nặng âm, tổng ảnh `> 60 MB`, giảm giá `> tổng tiền`).
   - Vai trò **Bác sĩ:** Mở ca có đơn thuốc → bấm **In đơn thuốc** kiểm tra Print Preview; mở **Ca đã xử lý** thử lọc và **Xuất Excel (CSV)**.
   - Vai trò **Lễ tân:** Mở hóa đơn thuốc → bấm **In hóa đơn** kiểm tra mẫu chuẩn; mở **Ca đã xử lý** thử lọc theo Bác sĩ/ngày/trạng thái và **Xuất Excel (CSV)**.
   - Vai trò **Quản trị viên:** Kiểm tra **Dashboard** mới (biểu đồ 7 ngày + trạng thái Bác sĩ), tab **Lịch hẹn**, công nợ chưa thu và các nút **Xuất Excel (CSV)**.
