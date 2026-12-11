# BẢNG TỔNG HỢP YÊU CẦU CHỨC NĂNG HỆ THỐNG (BẢN BÁO CÁO)
## HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y (VETERINARY CLINIC MANAGEMENT SYSTEM)

> **Tiêu chuẩn áp dụng:** Xây dựng theo chuẩn **ISO/IEC/IEEE 29148** và **Karl Wiegers (*Software Requirements*)**: nguyên tử (1 mã FR = 1 năng lực độc lập), đơn nghĩa (*"Hệ thống phải..."*), thuần mức phân tích yêu cầu (WHAT, tách biệt giải pháp kỹ thuật/UI), có độ ưu tiên MoSCoW (*Must / Should / Could*) và truy vết 2 chiều tới **15 Use Case cốt lõi (`UC-01` – `UC-15`)**, **13 Use Case phụ trợ (`UC-P01` – `UC-P13`)** và **29 Quy tắc nghiệp vụ (`BR-01` – `BR-29`)**.  
> **Quy mô bản báo cáo:** **50 yêu cầu chức năng (`FR-01` – `FR-50`)** thuộc 10 phân hệ. Toàn bộ danh mục mở rộng (70 FR) được lưu tại [BANG_YEU_CAU_CHUC_NANG_DAY_DU.md](BANG_YEU_CAU_CHUC_NANG_DAY_DU.md).

---

### Phân hệ 1: Xác thực, Tài khoản & Quản trị Danh mục (`FR-01` – `FR-08`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-01** | Đăng ký tài khoản Chủ thú cưng | Khách chưa đăng nhập | Must | Hệ thống phải cho phép Khách chưa đăng nhập đăng ký tài khoản Chủ thú cưng với họ tên, số điện thoại duy nhất và mật khẩu hợp lệ. | `UC-P01` |
| **FR-02** | Đăng nhập, đăng xuất & bảo vệ đăng nhập | Tất cả người dùng | Must | Hệ thống phải cho phép người dùng đăng nhập, duy trì phiên hợp lệ và đăng xuất; đồng thời tự động tạm chặn đăng nhập 15 phút nếu nhập sai mật khẩu quá 5 lần liên tiếp và từ chối tài khoản bị khóa hoặc ngừng sử dụng. | `UC-P01` |
| **FR-03** | Cập nhật hồ sơ & đổi mật khẩu cá nhân | Tất cả người dùng | Should | Hệ thống phải cho phép người dùng đã đăng nhập xem, cập nhật thông tin liên hệ cá nhân và đổi mật khẩu sau khi xác thực đúng mật khẩu hiện tại. | `UC-P02` |
| **FR-04** | Quản lý nhân sự, hồ sơ bác sĩ, phòng làm việc & phân quyền | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên tạo, cập nhật, khóa, mở khóa hoặc ngừng sử dụng tài khoản nhân viên (không xóa vĩnh viễn), gán một hoặc nhiều vai trò, gán số phòng làm việc cố định cho Bác sĩ thú y và Kỹ thuật viên, và bắt buộc khai báo số chứng chỉ hành nghề duy nhất đối với Bác sĩ thú y. | `UC-P07` |
| **FR-05** | Quản lý danh mục loài thú cưng & dịch vụ khám | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên thêm mới, cập nhật và ngừng sử dụng danh mục loài thú cưng, nhóm dịch vụ (kèm cấu hình yêu cầu *Thu tiền trước* và loại hàng đợi tương ứng) và từng dịch vụ khám, cận lâm sàng hoặc thủ thuật tại phòng. | `UC-P08`, `BR-16` |
| **FR-06** | Quản lý bảng giá dịch vụ có lịch sử hiệu lực | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên xem lịch sử giá và thiết lập đơn giá, thuế suất VAT mới cho từng dịch vụ theo mốc hiệu lực mà không sửa hay xóa các kỳ giá cũ. | `UC-14`, `BR-27`, `BR-28` |
| **FR-07** | Quản lý chỉ số xét nghiệm & khoảng tham chiếu theo loài | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên quản lý danh mục chỉ số xét nghiệm (mã, tên, đơn vị đo), gán chỉ số vào từng gói xét nghiệm và thiết lập ngưỡng tham chiếu sinh lý tối thiểu, tối đa cho từng cặp *(Chỉ số xét nghiệm, Loài thú cưng)*. | `UC-P09`, `BR-12` |
| **FR-08** | Quản lý danh mục thuốc, thành phần hoạt chất & bảng giá thuốc | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên quản lý danh mục thuốc theo nhóm (kèm ngưỡng cảnh báo tồn kho thấp và danh sách thành phần hoạt chất tối đa 20 hoạt chất) và thiết lập bảng giá thuốc có lịch sử hiệu lực; không cho sửa trực tiếp số lượng tồn kho tại danh mục. | `UC-P10`, `BR-22`, `BR-27`, `BR-28` |

---

### Phân hệ 2: Quản lý Hồ sơ Khách hàng & Thú cưng (`FR-09` – `FR-11`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-09** | Tìm kiếm thông tin khách hàng đa tiêu chí | Lễ tân, Quản trị viên | Must | Hệ thống phải cho phép Lễ tân và Quản trị viên tìm kiếm hồ sơ khách hàng theo họ tên, số điện thoại hoặc tên đăng nhập để phục vụ đặt lịch, tiếp đón và tra cứu. | `UC-02`, `UC-P05` |
| **FR-10** | Đăng ký & cập nhật hồ sơ khách hàng tại quầy | Lễ tân, Quản trị viên | Must | Hệ thống phải cho phép Lễ tân và Quản trị viên tạo mới tài khoản Chủ thú cưng tại quầy (kiểm tra số điện thoại duy nhất), cập nhật thông tin liên hệ và cấp lại mật khẩu khi khách quên. | `UC-P05` |
| **FR-11** | Quản lý hồ sơ thú cưng theo chủ sở hữu | Chủ thú cưng, Lễ tân | Must | Hệ thống phải cho phép Chủ thú cưng và Lễ tân đăng ký, xem, cập nhật và ngừng sử dụng hồ sơ thú cưng (loài, giống, giới tính, ngày sinh, đặc điểm nhận dạng, tiền sử dị ứng) gắn với chủ sở hữu chính. | `UC-P06` |

---

### Phân hệ 3: Đặt lịch hẹn & Quản lý Lịch hẹn (`FR-12` – `FR-17`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-12** | Tra cứu khung giờ khám trống & sức chứa theo ngày | Khách chưa đăng nhập, Chủ thú cưng, Lễ tân | Must | Hệ thống phải cho phép tra cứu tình trạng còn chỗ hoặc đã kín của đúng 14 khung giờ khám 30 phút (sáng 08:00–11:30, chiều 13:30–17:00) trong phạm vi từ ngày hiện tại đến tối đa 60 ngày tới với sức chứa mỗi khung tính theo số Bác sĩ thú y đang hoạt động nhân 2. | `UC-01`, `UC-02`, `BR-01`, `BR-02`, `BR-03` |
| **FR-13** | Đặt lịch hẹn khám trực tuyến | Chủ thú cưng | Must | Hệ thống phải cho phép Chủ thú cưng chọn thú cưng thuộc quyền sở hữu, chọn ngày và khung giờ còn sức chứa, nhập lý do khám và tạo lịch hẹn trực tuyến ở trạng thái *Chờ xác nhận* (không cho chọn bác sĩ). | `UC-01`, `BR-01`, `BR-02`, `BR-03`, `BR-04` |
| **FR-14** | Đặt lịch hẹn khám hộ khách hàng tại quầy / qua điện thoại | Lễ tân | Must | Hệ thống phải cho phép Lễ tân tra cứu khách hàng, chọn thú cưng, kênh đặt (*Qua điện thoại* hoặc *Tại quầy*), ngày và khung giờ còn sức chứa để tạo lịch hẹn trực tiếp ở trạng thái *Đã xác nhận*. | `UC-02`, `BR-01`, `BR-02`, `BR-03`, `BR-04` |
| **FR-15** | Đổi lịch & hủy lịch hẹn khám cá nhân | Chủ thú cưng, Lễ tân | Should | Hệ thống phải cho phép Chủ thú cưng đổi sang khung giờ còn chỗ khác hoặc hủy lịch hẹn (kèm lý do) trước giờ hẹn tối thiểu 2 giờ, và cho phép Lễ tân hỗ trợ đổi hoặc hủy lịch cho khách kèm giải phóng suất khung giờ cũ. | `UC-P03`, `BR-03` |
| **FR-16** | Duyệt xác nhận & từ chối lịch hẹn trực tuyến | Lễ tân | Must | Hệ thống phải cho phép Lễ tân xem danh sách lịch hẹn đang *Chờ xác nhận* để duyệt chuyển sang *Đã xác nhận* hoặc từ chối chuyển sang *Đã hủy* kèm lý do bắt buộc và giải phóng suất khung giờ. | `UC-03`, `BR-03` |
| **FR-17** | Tự động đánh dấu vắng mặt & hủy lịch chờ duyệt quá hạn | Hệ thống tự động | Should | Hệ thống phải tự động chuyển lịch *Đã xác nhận* quá giờ bắt đầu hơn 30 phút chưa tiếp nhận sang trạng thái *Vắng mặt* và tự động hủy lịch *Chờ xác nhận* quá giờ kết thúc khung để giải phóng sức chứa. | `UC-P12`, `BR-05` |

---

### Phân hệ 4: Tiếp đón, Điều phối & Hàng đợi Khám (`FR-18` – `FR-22`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-18** | Tiếp nhận thú cưng tại quầy & lập hóa đơn phí khám | Lễ tân | Must | Hệ thống phải cho phép Lễ tân tạo đợt khám mới ở trạng thái *Chờ khám* từ lịch hẹn *Đã xác nhận* (chuyển lịch hẹn sang *Đã đến khám*) hoặc từ khách vãng lai (kể cả khách đến muộn sau *Vắng mặt*), đồng thời tự động lập chỉ định và hóa đơn phí khám ban đầu. | `UC-04`, `BR-05`, `BR-06`, `BR-17` |
| **FR-19** | Phân loại cấp cứu ưu tiên khám trước – thu sau | Lễ tân | Must | Hệ thống phải cho phép Lễ tân đánh dấu đợt khám thuộc diện *Cấp cứu* khi tiếp nhận để tự động phát ngay phiếu xếp hàng ưu tiên bậc 1 mà không cần chờ thanh toán phí khám trước. | `UC-04`, `BR-07`, `BR-16` |
| **FR-20** | Theo dõi bảng điều phối & hàng đợi riêng từng Bác sĩ | Lễ tân, Bác sĩ thú y | Must | Hệ thống phải hiển thị danh sách ca chờ thu phí khám, danh sách chờ phân công và hàng đợi riêng của từng Bác sĩ thú y (kèm số phòng cố định, trạng thái *Sẵn sàng*/*Bận* và gợi ý Bác sĩ ít người chờ nhất) sắp theo đúng 3 bậc ưu tiên. | `UC-05`, `BR-07` |
| **FR-21** | Phân công, chuyển đổi & gỡ phân công Bác sĩ phụ trách | Lễ tân | Must | Hệ thống phải cho phép Lễ tân gán, chuyển đổi hoặc gỡ phân công Bác sĩ thú y đang hoạt động cho các đợt khám đang *Chờ khám* và tự động di chuyển phiếu xếp hàng tương ứng mà giữ nguyên số phiếu và thứ tự ưu tiên. | `UC-05`, `BR-07`, `BR-08` |
| **FR-22** | Hủy tiếp nhận đợt khám khi đang chờ khám | Lễ tân | Should | Hệ thống phải cho phép Lễ tân hủy đợt khám đang ở trạng thái *Chờ khám* kèm lý do bắt buộc, đồng thời hủy phiếu xếp hàng, hủy chỉ định khám và xử lý hóa đơn phí khám theo chính sách hoàn tiền. | `UC-04`, `BR-18`, `BR-19` |

---

### Phân hệ 5: Khám Lâm sàng Sơ bộ & Chỉ định Dịch vụ – GĐ 1 (`FR-23` – `FR-27`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-23** | Gọi lượt từ hàng đợi & bắt đầu khám lâm sàng | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y (khi không đang khám ca khác) gọi phiếu bất kỳ hoặc phiếu đứng đầu trong hàng đợi riêng và xác nhận bắt đầu khám để chuyển đợt khám sang *Đang khám*. | `UC-06`, `BR-09` |
| **FR-24** | Ghi nhận dấu hiệu sinh tồn & hồ sơ khám lâm sàng sơ bộ | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y ghi nhận nhiều lần đo dấu hiệu sinh tồn (cân nặng, thân nhiệt, nhịp tim, nhịp thở...) độc lập không ghi đè cùng bệnh sử, kết quả khám lâm sàng và chẩn đoán sơ bộ. | `UC-06`, `BR-11` |
| **FR-25** | Chỉ định & thực hiện dịch vụ tại phòng | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y chỉ định dịch vụ thực hiện ngay tại phòng (tiêm phòng, tẩy giun, thủ thuật), tự động lập hóa đơn dịch vụ tương ứng và xác nhận hoàn thành dịch vụ. | `UC-06`, `BR-11`, `BR-16`, `BR-17` |
| **FR-26** | Chỉ định dịch vụ cận lâm sàng & lập hóa đơn cố định giá | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y chỉ định một hoặc nhiều dịch vụ Xét nghiệm và Chẩn đoán hình ảnh, tự động lập hóa đơn dịch vụ cố định đơn giá và thuế suất hiệu lực, chuyển đợt khám sang *Chờ kết quả* và giải phóng Bác sĩ về *Sẵn sàng*. | `UC-06`, `BR-11`, `BR-16`, `BR-17` |
| **FR-27** | Hủy đợt khám tại giai đoạn 1 | Bác sĩ thú y | Should | Hệ thống phải cho phép Bác sĩ thú y hủy đợt khám đang khám ở giai đoạn 1 (khi chưa có dịch vụ tại phòng nào hoàn tất) kèm lý do bắt buộc, hủy các hóa đơn chưa thu và giải phóng Bác sĩ về *Sẵn sàng*. | `UC-06`, `BR-18`, `BR-19` |

---

### Phân hệ 6: Thực hiện Cận lâm sàng – Xét nghiệm & CĐHA (`FR-28` – `FR-33`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-28** | Gọi phiếu & bắt đầu thực hiện tại phòng Xét nghiệm và CĐHA | KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Must | Hệ thống phải cho phép Kỹ thuật viên theo dõi hàng đợi riêng từng phòng (gộp các dịch vụ cùng phòng của một đợt khám vào một phiếu), gọi lượt (kể cả gọi ca khác khi khách vắng và gọi lại) và xác nhận bắt đầu thực hiện dịch vụ. | `UC-07`, `UC-08`, `BR-10`, `BR-16` |
| **FR-29** | Xác nhận lấy mẫu xét nghiệm & cập nhật trạng thái liên phòng | KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Should | Hệ thống phải cho phép KTV Xét nghiệm xác nhận mốc *Đã lấy mẫu* và tự động hiển thị trạng thái sẵn sàng liên phòng cho phòng Chẩn đoán hình ảnh đối với các ca có chỉ định đồng thời cả hai phòng. | `UC-07`, `UC-08` |
| **FR-30** | Nhập kết quả xét nghiệm & đánh giá theo khoảng tham chiếu loài | KTV Xét nghiệm | Must | Hệ thống phải cho phép KTV Xét nghiệm nhập đầy đủ giá trị đo cho các chỉ số thuộc gói xét nghiệm, lưu cố định ngưỡng tham chiếu theo loài thú cưng và tự động gán nhãn đánh giá *Thấp*, *Bình thường* hoặc *Cao*. | `UC-07`, `BR-11`, `BR-12`, `BR-13` |
| **FR-31** | Tải tệp ảnh y khoa & nhập kết luận chẩn đoán hình ảnh | KTV Chẩn đoán hình ảnh | Must | Hệ thống phải cho phép KTV Chẩn đoán hình ảnh tải lên từ 1 đến 10 tệp ảnh y khoa hợp lệ (JPEG, PNG hoặc DICOM; tối đa 20MB/tệp, tổng tối đa 60MB), nhập mô tả hình thái, kết luận và hoàn tất dịch vụ. | `UC-08`, `BR-11`, `BR-14` |
| **FR-32** | Hủy chỉ định cận lâm sàng & áp dụng chính sách hoàn tiền | Bác sĩ thú y, KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Must | Hệ thống phải cho phép hủy dịch vụ cận lâm sàng chưa hoàn tất kèm lý do và tự động cập nhật hóa đơn tương ứng sang *Đã hủy*, *Đã hoàn tiền* hoặc giữ *Đã thanh toán* theo đúng chính sách hoàn tiền. | `UC-07`, `UC-08`, `BR-18`, `BR-19` |
| **FR-33** | Tự động hoàn tất cận lâm sàng & phát phiếu ưu tiên cho Bác sĩ | Hệ thống tự động | Must | Hệ thống phải tự động chuyển đợt khám sang trạng thái *Đã có kết quả* và phát phiếu ưu tiên bậc 2 vào hàng đợi của Bác sĩ phụ trách (không thu thêm phí) ngay khi toàn bộ dịch vụ cận lâm sàng của đợt khám đã hoàn thành hoặc bị hủy. | `UC-07`, `UC-08`, `BR-07`, `BR-16` |

---

### Phân hệ 7: Hội chẩn Kết quả, Chẩn đoán Xác định & Kê đơn – GĐ 2 (`FR-34` – `FR-38`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-34** | Gọi ca đã có kết quả vào khám giai đoạn 2 & xem bệnh án tổng hợp | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y gọi phiếu ưu tiên của ca *Đã có kết quả* vào khám giai đoạn 2 và hiển thị tổng hợp toàn bộ sinh hiệu, kết quả xét nghiệm kèm đánh giá, ảnh và kết luận chẩn đoán hình ảnh của đợt khám. | `UC-09`, `BR-09`, `BR-11` |
| **FR-35** | Ghi nhận chẩn đoán xác định, phác đồ điều trị & hẹn tái khám | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y ghi nhận chẩn đoán xác định, phác đồ điều trị, lời dặn chăm sóc và ngày hẹn tái khám (nếu có) vào hồ sơ khám. | `UC-09`, `BR-11` |
| **FR-36** | Kê đơn thuốc điện tử kèm cảnh báo tồn kho & tiền sử dị ứng | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y kê tối đa một đơn thuốc điện tử (chỉ chứa thông tin chuyên môn, không gắn giá bán) từ danh mục thuốc đang kinh doanh, đồng thời tự động cảnh báo khi số lượng kê vượt tồn kho hoặc thuốc trùng tiền sử dị ứng của thú cưng mà không chặn lưu đơn. | `UC-09`, `BR-11`, `BR-25` |
| **FR-37** | Chốt đợt khám, khóa hồ sơ & mở lại hồ sơ khám | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ phụ trách chốt đợt khám sang *Chờ thanh toán* khi đủ điều kiện, tự động khóa chỉnh sửa hồ sơ khám và đơn thuốc, và chỉ cho phép mở lại hồ sơ (kèm lý do) khi đợt khám đang *Chờ thanh toán* và Bác sĩ không bận ca khác. | `UC-09`, `BR-15` |
| **FR-38** | Đóng đợt khám khi khách bỏ về & ghi nhận công nợ | Bác sĩ thú y, Lễ tân | Should | Hệ thống phải cho phép đóng đợt khám sang *Đã hoàn thành* khi khách tự bỏ về giữa chừng (không còn dịch vụ cận lâm sàng đang làm dở), hủy các dịch vụ chưa làm và giữ lại các hóa đơn của dịch vụ đã thực hiện nhưng chưa thu làm công nợ. | `UC-09`, `BR-18`, `BR-19`, `BR-20`, `BR-21` |

---

### Phân hệ 8: Thanh toán Dịch vụ, Bán thuốc & Kho thuốc (`FR-39` – `FR-44`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-39** | Xem bảng kê hóa đơn dịch vụ & áp dụng giảm giá hóa đơn | Lễ tân | Must | Hệ thống phải cho phép Lễ tân xem chi tiết từng hóa đơn dịch vụ đang chờ thu hoặc công nợ của đợt khám (đơn giá, thuế suất đã chốt, số tiền phải trả) và nhập số tiền giảm giá hợp lệ cho từng hóa đơn. | `UC-10`, `BR-17`, `BR-26` |
| **FR-40** | Xác nhận thu tiền hóa đơn dịch vụ, phát phiếu & hoàn thành đợt khám | Lễ tân | Must | Hệ thống phải cho phép Lễ tân xác nhận thanh toán toàn bộ hoặc từng phần hóa đơn dịch vụ, tự động phát phiếu xếp hàng cho dịch vụ thuộc nhóm thu trước và tự động chuyển đợt khám *Chờ thanh toán* sang *Đã hoàn thành* khi không còn hóa đơn dịch vụ nào chờ thu. | `UC-10`, `BR-10`, `BR-16`, `BR-20`, `BR-21` |
| **FR-41** | Quản lý hóa đơn thuốc nháp & tùy chọn mua thuốc tại quầy hoặc mua ngoài | Lễ tân | Must | Hệ thống phải tự động tạo duy nhất một hóa đơn thuốc nháp khi đợt khám có đơn thuốc được chốt, cho phép Lễ tân điều chỉnh số lượng mua, bỏ dòng thuốc, áp dụng giảm giá hợp lệ hoặc hủy hóa đơn nháp nếu khách chọn mua thuốc bên ngoài. | `UC-11`, `BR-22`, `BR-26` |
| **FR-42** | Xác nhận bán thuốc, chốt giá hiệu lực & trừ tồn kho đồng thời | Lễ tân | Must | Hệ thống phải cho phép Lễ tân xác nhận thanh toán hóa đơn thuốc, chốt đơn giá và thuế suất hiệu lực tại thời điểm bán, kiểm tra đủ tồn kho, trừ tồn kho đồng thời (không trừ kho lặp lại) và gửi cảnh báo khi thuốc chạm ngưỡng tồn kho thấp. | `UC-11`, `BR-20`, `BR-22`, `BR-23`, `BR-24` |
| **FR-43** | In phiếu tạm tính, phiếu thu hóa đơn & đơn thuốc | Lễ tân | Should | Hệ thống phải cho phép Lễ tân in bảng kê tạm tính dịch vụ, phiếu thu hóa đơn dịch vụ/hóa đơn thuốc đã thanh toán và đơn thuốc kèm hướng dẫn sử dụng. | `UC-10`, `UC-11` |
| **FR-44** | Nhập kho thuốc, cân chỉnh kiểm kê & tra cứu lịch sử biến động kho | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên ghi nhận giao dịch nhập kho (số lượng dương, giá nhập tùy chọn), cân chỉnh tồn kho sau kiểm kê (tăng hoặc giảm kèm lý do bắt buộc, không để tồn kho âm) và tra cứu toàn bộ lịch sử nhập, xuất bán và điều chỉnh của từng thuốc. | `UC-P11`, `BR-23`, `BR-24` |

---

### Phân hệ 9: Tra cứu Bệnh án Điện tử & Báo cáo Thống kê (`FR-45` – `FR-48`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-45** | Xem lịch sử bệnh án thú cưng của bản thân | Chủ thú cưng | Must | Hệ thống phải cho phép Chủ thú cưng xem danh sách các đợt khám *Đã hoàn thành* và chi tiết bệnh án (sinh hiệu, chẩn đoán, kết quả xét nghiệm kèm đánh giá, ảnh CĐHA, đơn thuốc và lời dặn) chỉ của những thú cưng thuộc quyền sở hữu của mình. | `UC-12`, `BR-13` |
| **FR-46** | Tra cứu hồ sơ bệnh án trọn đời của thú cưng tại phòng khám | Bác sĩ thú y, Lễ tân | Must | Hệ thống phải cho phép Bác sĩ thú y và Lễ tân tìm kiếm bất kỳ thú cưng nào để xem toàn bộ lịch sử các đợt khám trọn đời (mọi trạng thái) kèm chi tiết bệnh án và ảnh chẩn đoán hình ảnh ở chế độ chỉ đọc. | `UC-13`, `BR-13` |
| **FR-47** | Xem báo cáo doanh thu dịch vụ, thuốc & công nợ theo khoảng thời gian | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên xem báo cáo tổng hợp doanh thu theo ngày và theo nhóm dịch vụ/nhóm thuốc (tách bạch doanh thu dịch vụ, doanh thu thuốc và khoản hoàn tiền) trong khoảng thời gian hợp lệ tối đa 366 ngày, cùng danh sách các ca còn công nợ. | `UC-15`, `BR-29` |
| **FR-48** | Xem báo cáo hiệu suất Bác sĩ, lượt khám & thống kê đặt lịch | Quản trị viên | Should | Hệ thống phải cho phép Quản trị viên xem báo cáo hiệu suất của từng Bác sĩ thú y (số ca hoàn tất, số ca hủy, ca cấp cứu, doanh thu dịch vụ), tổng hợp lượt khám theo trạng thái và thống kê tình hình đặt lịch, tỷ lệ hủy và tỷ lệ vắng mặt trong khoảng thời gian hợp lệ. | `UC-15`, `BR-29` |

---

### Phân hệ 10: Thông báo & Hỗ trợ Vận hành Hệ thống (`FR-49` – `FR-50`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-49** | Gửi thông báo trong hệ thống & gửi email tự động tại các mốc nghiệp vụ | Hệ thống tự động, Tất cả người dùng | Should | Hệ thống phải tự động gửi thông báo tới đúng người dùng hoặc vai trò liên quan (cho phép xem lịch sử và đánh dấu đã đọc) tại các mốc đặt/duyệt/hủy lịch, gọi số, có kết quả cận lâm sàng, hoàn tất khám, thanh toán thuốc và cảnh báo tồn kho thấp; đồng thời gửi email tới Chủ thú cưng qua Email Service tại các mốc quan trọng. | `UC-01`, `UC-02`, `UC-03`, `UC-10`, `UC-11`, `UC-P04` |
| **FR-50** | Phục hồi hàng đợi khám & đồng bộ lại số liệu báo cáo | Quản trị viên | Could | Hệ thống phải cho phép Quản trị viên kích hoạt dựng lại trạng thái hàng đợi đang chờ từ dữ liệu đợt khám gốc và đồng bộ lại số liệu báo cáo trong khoảng 1 đến 6 ngày gần nhất khi cần đối soát hoặc phục hồi sự cố. | `UC-15`, `UC-P13` |
