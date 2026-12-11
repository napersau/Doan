# TÀI LIỆU USE CASE NGHIỆP VỤ PHỤ TRỢ
## HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y (VETERINARY CLINIC MANAGEMENT SYSTEM)

> **Mục đích tài liệu:** Tách riêng các Use Case phụ trợ (xác thực, hồ sơ cá nhân, đổi/hủy lịch hẹn, quản lý khách hàng/thú cưng, quản trị danh mục/nhân sự/kho thuốc và tác vụ vận hành tự động) khỏi báo cáo chính theo góp ý của Giảng viên hướng dẫn. Báo cáo chính tập trung vào **15 Use Case cốt lõi** tại [DAC_TA_USE_CASE_COT_LOI.md](DAC_TA_USE_CASE_COT_LOI.md); tài liệu này dùng để tham chiếu, đối chiếu đầy đủ phạm vi hệ thống khi bảo vệ đồ án.  
> **Quy ước mã hóa:** Sử dụng tiền tố **`UC-P`** (`UC-P01` – `UC-P13`) để tách biệt hoàn toàn với bộ mã `UC-01` – `UC-15` của phần cốt lõi.

---

## 1. Danh mục các Use Case phụ trợ

| Mã UC | Tên Use Case | Tác nhân chính | Độ ưu tiên | Nhóm phụ trợ | Ánh xạ FR (Báo cáo) | Ánh xạ UC cũ |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- |
| **UC-P01** | Đăng ký tài khoản và đăng nhập hệ thống | Khách chưa đăng nhập, Người dùng | Must | Xác thực & Cá nhân | NFR-01 | — |
| **UC-P02** | Cập nhật hồ sơ và đổi mật khẩu cá nhân | Người dùng | Must | Xác thực & Cá nhân | NFR-01 | UC-11 (một phần) |
| **UC-P03** | Đổi hoặc hủy lịch hẹn cá nhân | Chủ thú cưng, Lễ tân | Must | Xác thực & Cá nhân | FR-14 | UC-15 |
| **UC-P04** | Xem và đánh dấu thông báo | Người dùng | Should | Xác thực & Cá nhân | — | — |
| **UC-P05** | Quản lý hồ sơ khách hàng tại quầy | Lễ tân | Must | Khách hàng & Thú cưng | FR-08, FR-09 | UC-09, UC-10, UC-11, UC-18 |
| **UC-P06** | Quản lý hồ sơ thú cưng | Chủ thú cưng, Lễ tân | Must | Khách hàng & Thú cưng | FR-10, FR-11 | UC-12, UC-13, UC-18 |
| **UC-P07** | Quản lý nhân sự, phòng làm việc và phân quyền | Quản trị viên | Must | Quản trị & Kho | FR-01, FR-02 | UC-01, UC-02 |
| **UC-P08** | Quản lý danh mục loài và dịch vụ khám | Quản trị viên | Must | Quản trị & Kho | FR-03, FR-07 | UC-03, UC-07 |
| **UC-P09** | Quản lý chỉ số xét nghiệm và khoảng tham chiếu | Quản trị viên | Must | Quản trị & Kho | FR-05, FR-06 | UC-05, UC-06 |
| **UC-P10** | Quản lý danh mục thuốc và bảng giá thuốc | Quản trị viên | Must | Quản trị & Kho | FR-04 | UC-04 |
| **UC-P11** | Nhập kho và cân chỉnh tồn kho thuốc | Quản trị viên | Must | Quản trị & Kho | FR-66 | UC-37 |
| **UC-P12** | Tự động quét vắng mặt và hủy lịch quá hạn | Thời gian (Sự kiện thời gian) | Should | Vận hành & Tự động | FR-17 | — |
| **UC-P13** | Dựng lại hàng đợi xếp hàng | Quản trị viên | Should | Vận hành & Tự động | NFR-05 | — |

---

## 2. Biểu đồ Use Case phụ trợ (PlantUML)

### 2.1. Nhóm phụ trợ Xác thực, Khách hàng & Lịch hẹn

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false

actor "Khách chưa đăng nhập" as Guest
actor "Người dùng" as User
actor "Chủ thú cưng" as Owner
actor "Lễ tân" as Receptionist

Owner --|> User
Receptionist --|> User

rectangle "Hệ thống Quản lý Phòng khám Thú y (Phụ trợ - Khách hàng & Cá nhân)" {
  usecase "UC-P01: Đăng ký tài khoản và đăng nhập hệ thống" as UCP01
  usecase "UC-P02: Cập nhật hồ sơ và đổi mật khẩu cá nhân" as UCP02
  usecase "UC-P03: Đổi hoặc hủy lịch hẹn cá nhân" as UCP03
  usecase "UC-P04: Xem và đánh dấu thông báo" as UCP04
  usecase "UC-P05: Quản lý hồ sơ khách hàng tại quầy" as UCP05
  usecase "UC-P06: Quản lý hồ sơ thú cưng" as UCP06
}

Guest -- UCP01
User -- UCP01
User -- UCP02
User -- UCP04
Owner -- UCP03
Owner -- UCP06
Receptionist -- UCP03
Receptionist -- UCP05
Receptionist -- UCP06
@enduml
```

### 2.2. Nhóm phụ trợ Quản trị, Kho thuốc & Vận hành tự động

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false

actor "Quản trị viên" as Admin
rectangle "<<actor>>\nĐồng hồ hệ thống (Temporal)" as Clock
rectangle "<<actor>>\nEmail Service" as MailServer

rectangle "Hệ thống Quản lý Phòng khám Thú y (Phụ trợ - Quản trị & Vận hành)" {
  usecase "UC-P07: Quản lý nhân sự, phòng làm việc và phân quyền" as UCP07
  usecase "UC-P08: Quản lý danh mục loài và dịch vụ khám" as UCP08
  usecase "UC-P09: Quản lý chỉ số xét nghiệm và khoảng tham chiếu" as UCP09
  usecase "UC-P10: Quản lý danh mục thuốc và bảng giá thuốc" as UCP10
  usecase "UC-P11: Nhập kho và cân chỉnh tồn kho thuốc" as UCP11
  usecase "UC-P12: Tự động quét vắng mặt và hủy lịch quá hạn" as UCP12
  usecase "UC-P13: Dựng lại hàng đợi xếp hàng" as UCP13
}

Admin -- UCP07
Admin -- UCP08
Admin -- UCP09
Admin -- UCP10
Admin -- UCP11
Admin -- UCP13

Clock -- UCP12
UCP12 -- MailServer
@enduml
```

---

## 3. Mô tả ngắn gọn các Use Case phụ trợ (Brief / Casual Specification)

- **UC-P01 – Đăng ký tài khoản và đăng nhập hệ thống:**
  - *Tác nhân:* Khách chưa đăng nhập, Người dùng.
  - *Mô tả:* Khách chưa đăng nhập tự đăng ký tài khoản Chủ thú cưng mới (họ tên, số điện thoại duy nhất, mật khẩu). Người dùng đăng nhập bằng tên đăng nhập và mật khẩu để nhận phiên làm việc có thời hạn (hỗ trợ làm mới phiên và đăng xuất thu hồi phiên). Nhập sai mật khẩu quá 5 lần liên tiếp bị tạm chặn đăng nhập 15 phút; tài khoản bị khóa hoặc ngừng sử dụng không được phép đăng nhập.
  - *Quy tắc:* `NFR-01`, `NFR-02`.

- **UC-P02 – Cập nhật hồ sơ và đổi mật khẩu cá nhân:**
  - *Tác nhân:* Người dùng đã đăng nhập.
  - *Mô tả:* Người dùng xem và cập nhật thông tin liên hệ cá nhân hoặc thay đổi mật khẩu (yêu cầu xác thực mật khẩu cũ). Khi họ tên hoặc số điện thoại thay đổi, hệ thống tự động đồng bộ bản chụp thông tin sang các lịch hẹn, hồ sơ thú cưng và báo cáo liên quan.
  - *Quy tắc:* `NFR-01`.

- **UC-P03 – Đổi hoặc hủy lịch hẹn cá nhân:**
  - *Tác nhân:* Chủ thú cưng, Lễ tân.
  - *Mô tả:* Chủ thú cưng xem danh sách lịch hẹn của mình và yêu cầu đổi sang ngày/khung giờ còn chỗ khác hoặc hủy lịch hẹn (kèm lý do) đối với các lịch ở trạng thái *Chờ xác nhận* hoặc *Đã xác nhận* trước giờ hẹn tối thiểu 2 giờ; Lễ tân có thể hỗ trợ đổi hoặc hủy lịch cho khách. Hệ thống tự động hoàn trả suất sức chứa của khung giờ cũ và ghi lịch sử trạng thái.
  - *Quy tắc:* `NFR-02`.

- **UC-P04 – Xem và đánh dấu thông báo:**
  - *Tác nhân:* Người dùng đã đăng nhập.
  - *Mô tả:* Người dùng nhận thông báo thời gian thực theo đúng cá nhân hoặc vai trò (gọi số khám, duyệt lịch, có kết quả cận lâm sàng, tồn kho thấp, khóa tài khoản bác sĩ), xem lịch sử thông báo và đánh dấu đã đọc.
  - *Quy tắc:* `NFR-02`, `NFR-05`.

- **UC-P05 – Quản lý hồ sơ khách hàng tại quầy:**
  - *Tác nhân:* Lễ tân (và Quản trị viên khi cấp lại mật khẩu).
  - *Mô tả:* Lễ tân tìm kiếm khách hàng theo họ tên hoặc số điện thoại, tạo mới tài khoản và hồ sơ Chủ thú cưng cho khách đến lần đầu, cập nhật thông tin liên hệ hoặc cấp lại mật khẩu khi khách quên. Hệ thống kiểm tra số điện thoại duy nhất và đồng bộ thay đổi sang các phân hệ liên quan.
  - *Quy tắc:* `NFR-02`.

- **UC-P06 – Quản lý hồ sơ thú cưng:**
  - *Tác nhân:* Chủ thú cưng, Lễ tân.
  - *Mô tả:* Tạo mới, xem, cập nhật và xóa mềm hồ sơ thú cưng (tên, loài, giống, giới tính, ngày sinh, màu lông, tình trạng triệt sản, số vi mạch, đặc điểm nhận dạng, tiền sử dị ứng). Một Chủ thú cưng có thể quản lý nhiều thú cưng; khi đổi tên thú cưng, hệ thống đồng bộ bản chụp sang lịch hẹn và báo cáo.
  - *Quy tắc:* `NFR-02`.

- **UC-P07 – Quản lý nhân sự, phòng làm việc và phân quyền:**
  - *Tác nhân:* Quản trị viên.
  - *Mô tả:* Tạo và cập nhật tài khoản nhân viên gồm hồ sơ cá nhân, hồ sơ nhân sự, số phòng làm việc cố định (cho Bác sĩ và KTV) và gán một hoặc nhiều vai trò; riêng vai trò Bác sĩ thú y bắt buộc có hồ sơ chuyên môn (số chứng chỉ hành nghề duy nhất, ngày cấp, nơi cấp, học vị). Hỗ trợ khóa, mở khóa hoặc ngừng sử dụng tài khoản (xóa mềm); khi khóa/ngừng tài khoản Bác sĩ, các phiếu đang chờ của Bác sĩ đó tự động chuyển về danh sách chờ phân công và thông báo cho Lễ tân.
  - *Quy tắc:* `NFR-02`.

- **UC-P08 – Quản lý danh mục loài và dịch vụ khám:**
  - *Tác nhân:* Quản trị viên.
  - *Mô tả:* Thêm mới, cập nhật và ngừng sử dụng (xóa mềm) danh mục loài thú cưng, nhóm dịch vụ (cấu hình chính sách thu tiền trước và loại hàng đợi) và từng dịch vụ khám/cận lâm sàng/tại phòng, bao gồm gán danh sách chỉ số thuộc gói xét nghiệm.
  - *Quy tắc:* `BR-16`.

- **UC-P09 – Quản lý chỉ số xét nghiệm và khoảng tham chiếu:**
  - *Tác nhân:* Quản trị viên.
  - *Mô tả:* Quản lý danh mục chỉ số xét nghiệm (mã, tên, đơn vị đo) và thiết lập khoảng tham chiếu sinh lý tối thiểu/tối đa cho từng chỉ số theo từng loài thú cưng làm căn cứ tự động đánh giá kết quả tại `UC-06`.
  - *Quy tắc:* `BR-12`.

- **UC-P10 – Quản lý danh mục thuốc và bảng giá thuốc:**
  - *Tác nhân:* Quản trị viên.
  - *Mô tả:* Thêm mới, cập nhật và ngừng kinh doanh (xóa mềm) thông tin thuốc theo nhóm thuốc (dạng bào chế, hàm lượng, đơn vị bán, quy cách đóng gói, ngưỡng cảnh báo tồn kho), danh sách thành phần hoạt chất và thiết lập bảng giá bán thuốc có lịch sử hiệu lực tương tự `UC-12`. Không cho chỉnh sửa trực tiếp tồn kho tại màn hình danh mục.
  - *Quy tắc:* `BR-22`, `BR-27`, `BR-28`.

- **UC-P11 – Nhập kho và cân chỉnh tồn kho thuốc:**
  - *Tác nhân:* Quản trị viên.
  - *Mô tả:* Ghi nhận giao dịch nhập kho (số lượng dương, giá nhập tùy chọn) hoặc cân chỉnh tồn kho sau kiểm kê (tăng hoặc giảm kèm lý do bắt buộc, không để tồn kho âm), đồng thời ghi nhật ký biến động kho để đảm bảo tồn kho hiện tại luôn khớp tổng lịch sử nhập – xuất – điều chỉnh.
  - *Quy tắc:* `BR-23`, `BR-24`, `NFR-03`.

- **UC-P12 – Tự động quét vắng mặt và hủy lịch quá hạn:**
  - *Tác nhân:* Đồng hồ hệ thống (Temporal Event); Tác nhân phụ: Email Service.
  - *Mô tả:* Định kỳ theo lịch, hệ thống tự động chuyển các lịch hẹn *Đã xác nhận* quá giờ bắt đầu 30 phút chưa tiếp nhận sang trạng thái *Vắng mặt* (và tự động hủy các lịch *Chờ xác nhận* quá giờ kết thúc khung), ghi lịch sử thay đổi trạng thái (tác nhân hệ thống), giải phóng suất sức chứa và thông báo cho Chủ thú cưng.
  - *Quy tắc:* `BR-05`, `NFR-05`.

- **UC-P13 – Dựng lại hàng đợi xếp hàng:**
  - *Tác nhân:* Quản trị viên.
  - *Mô tả:* Khi bộ nhớ hàng đợi gặp sự cố hoặc cần đồng bộ lại, Quản trị viên kích hoạt dựng lại toàn bộ trạng thái các hàng đợi đang chờ từ dữ liệu đợt khám, hóa đơn đã thanh toán và lịch sử phiếu gốc, đảm bảo đúng thứ tự ưu tiên và không trùng số phiếu trong ngày.
  - *Quy tắc:* `BR-07`, `NFR-05`.
