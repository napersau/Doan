# BẢNG ĐẦY ĐỦ CÁC YÊU CẦU CHỨC NĂNG HỆ THỐNG
## HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y (VETERINARY CLINIC MANAGEMENT SYSTEM)

> **Tiêu chuẩn áp dụng:** Xây dựng theo chuẩn **ISO/IEC/IEEE 29148** và **Karl Wiegers (*Software Requirements*)**: nguyên tử, đơn nghĩa (*"Hệ thống phải..."*), thuần phân tích yêu cầu (WHAT, không lộ kỹ thuật/UI, loại bỏ thao tác thủ công ngoài phần mềm và các mục thuần phi chức năng), có độ ưu tiên MoSCoW (*Must / Should / Could*) và truy vết 2 chiều tới **15 Use Case cốt lõi (`UC-01` – `UC-15`)**, **13 Use Case phụ trợ (`UC-P01` – `UC-P13`)** và **29 Quy tắc nghiệp vụ (`BR-01` – `BR-29`)**.  
> **Quy mô bản đầy đủ:** **70 yêu cầu chức năng (`FR-01` – `FR-70`)** thuộc 10 phân hệ. Bản chọn lọc 50 FR đưa vào báo cáo đồ án nằm tại [BANG_YEU_CAU_CHUC_NANG.md](BANG_YEU_CAU_CHUC_NANG.md).

---

### Phân hệ 1: Xác thực, Tài khoản & Quản trị Danh mục (`FR-01` – `FR-11`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-01** | Đăng ký tài khoản Chủ thú cưng | Khách chưa đăng nhập | Must | Hệ thống phải cho phép Khách chưa đăng nhập đăng ký tài khoản Chủ thú cưng với họ tên, số điện thoại duy nhất và mật khẩu hợp lệ. | `UC-P01` |
| **FR-02** | Đăng nhập, duy trì phiên & đăng xuất | Tất cả người dùng | Must | Hệ thống phải cho phép người dùng đăng nhập bằng tên đăng nhập và mật khẩu, làm mới phiên làm việc còn hạn và đăng xuất thu hồi phiên; đồng thời tự động tạm chặn đăng nhập 15 phút nếu nhập sai mật khẩu quá 5 lần liên tiếp và từ chối tài khoản bị khóa hoặc ngừng sử dụng. | `UC-P01` |
| **FR-03** | Cập nhật hồ sơ & đổi mật khẩu cá nhân | Tất cả người dùng | Should | Hệ thống phải cho phép người dùng đã đăng nhập xem, cập nhật thông tin liên hệ cá nhân và đổi mật khẩu sau khi xác thực đúng mật khẩu hiện tại. | `UC-P02` |
| **FR-04** | Quản lý tài khoản nhân sự & phân quyền nội bộ | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên tạo, cập nhật, khóa, mở khóa hoặc ngừng sử dụng tài khoản nhân viên (không xóa vĩnh viễn), gán một hoặc nhiều vai trò và bắt buộc khai báo số chứng chỉ hành nghề duy nhất đối với vai trò Bác sĩ thú y. | `UC-P07` |
| **FR-05** | Gán số phòng làm việc cố định cho Bác sĩ & Kỹ thuật viên | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên gán và cập nhật số phòng làm việc cố định trong hồ sơ nhân sự của từng Bác sĩ thú y và Kỹ thuật viên để hiển thị khi gọi lượt khám. | `UC-P07` |
| **FR-06** | Quản lý danh mục loài thú cưng | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên thêm mới, cập nhật và ngừng sử dụng danh mục các loài thú cưng được tiếp nhận khám và điều trị tại phòng khám. | `UC-P08` |
| **FR-07** | Quản lý nhóm dịch vụ & danh mục dịch vụ khám | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên thêm mới, cập nhật và ngừng sử dụng nhóm dịch vụ (kèm cấu hình *Thu tiền trước* và loại hàng đợi tương ứng) cùng từng dịch vụ khám, cận lâm sàng hoặc dịch vụ tại phòng. | `UC-P08`, `BR-16` |
| **FR-08** | Quản lý bảng giá dịch vụ có lịch sử hiệu lực | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên xem lịch sử giá và thiết lập đơn giá, thuế suất VAT mới cho từng dịch vụ theo mốc hiệu lực mà không sửa hay xóa các kỳ giá cũ. | `UC-14`, `BR-27`, `BR-28` |
| **FR-09** | Quản lý danh mục chỉ số xét nghiệm & gói chỉ số | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên thêm mới, cập nhật danh mục chỉ số xét nghiệm (mã, tên, đơn vị đo) và gán danh sách chỉ số thuộc từng dịch vụ xét nghiệm. | `UC-P09` |
| **FR-10** | Quản lý khoảng tham chiếu sinh lý theo loài | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên thiết lập và cập nhật ngưỡng tham chiếu sinh lý tối thiểu và tối đa cho từng cặp *(Chỉ số xét nghiệm, Loài thú cưng)* theo tài liệu chuẩn thú y và thông số hiệu chuẩn máy xét nghiệm. | `UC-P09`, `BR-12` |
| **FR-11** | Quản lý danh mục thuốc, thành phần hoạt chất & bảng giá thuốc | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên quản lý danh mục thuốc theo nhóm (kèm ngưỡng cảnh báo tồn kho thấp và danh sách thành phần hoạt chất tối đa 20 hoạt chất) và thiết lập bảng giá thuốc có lịch sử hiệu lực; không cho sửa trực tiếp tồn kho tại danh mục. | `UC-P10`, `BR-22`, `BR-27`, `BR-28` |

---

### Phân hệ 2: Quản lý Hồ sơ Khách hàng & Thú cưng (`FR-12` – `FR-15`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-12** | Tìm kiếm thông tin khách hàng đa tiêu chí | Lễ tân, Quản trị viên | Must | Hệ thống phải cho phép Lễ tân và Quản trị viên tìm kiếm hồ sơ khách hàng theo số điện thoại, họ tên hoặc tên đăng nhập. | `UC-02`, `UC-P05` |
| **FR-13** | Đăng ký, cập nhật hồ sơ & cấp lại mật khẩu khách hàng | Lễ tân, Quản trị viên | Must | Hệ thống phải cho phép Lễ tân và Quản trị viên tạo mới tài khoản Chủ thú cưng tại quầy (kiểm tra số điện thoại duy nhất), cập nhật thông tin liên hệ và cấp lại mật khẩu cho khách hàng. | `UC-P05` |
| **FR-14** | Đăng ký, cập nhật & ngừng sử dụng hồ sơ thú cưng | Chủ thú cưng, Lễ tân | Must | Hệ thống phải cho phép Chủ thú cưng và Lễ tân tạo mới, xem, cập nhật và ngừng sử dụng hồ sơ thú cưng (tên, loài, giống, giới tính, ngày sinh, màu lông, triệt sản, mã vi mạch, đặc điểm nhận dạng, tiền sử dị ứng). | `UC-P06` |
| **FR-15** | Tra cứu danh sách thú cưng theo chủ sở hữu | Chủ thú cưng, Lễ tân | Must | Hệ thống phải hiển thị đầy đủ danh sách thú cưng gắn với từng chủ sở hữu chính và chỉ cho phép Chủ thú cưng thao tác trên các thú cưng thuộc quyền sở hữu của mình. | `UC-01`, `UC-02`, `UC-P06` |

---

### Phân hệ 3: Đặt lịch hẹn & Quản lý Lịch hẹn (`FR-16` – `FR-23`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-16** | Tra cứu khung giờ khám trống & sức chứa theo ngày | Khách chưa đăng nhập, Chủ thú cưng, Lễ tân | Must | Hệ thống phải cho phép tra cứu tình trạng còn chỗ hoặc đã kín của đúng 14 khung giờ khám 30 phút (sáng 08:00–11:30, chiều 13:30–17:00) trong phạm vi từ ngày hiện tại đến tối đa 60 ngày tới với sức chứa mỗi khung bằng số Bác sĩ thú y đang hoạt động nhân 2. | `UC-01`, `UC-02`, `BR-01`, `BR-02`, `BR-03` |
| **FR-17** | Đặt lịch hẹn khám trực tuyến | Chủ thú cưng | Must | Hệ thống phải cho phép Chủ thú cưng chọn thú cưng thuộc sở hữu, chọn ngày và khung giờ còn sức chứa, nhập lý do khám và tạo lịch hẹn trực tuyến ở trạng thái *Chờ xác nhận* (không cho chọn bác sĩ). | `UC-01`, `BR-01`, `BR-02`, `BR-03`, `BR-04` |
| **FR-18** | Đặt lịch hẹn khám hộ khách hàng tại quầy / qua điện thoại | Lễ tân | Must | Hệ thống phải cho phép Lễ tân chọn khách hàng, thú cưng, kênh đặt (*Qua điện thoại* hoặc *Tại quầy*), ngày và khung giờ còn sức chứa để tạo lịch hẹn trực tiếp ở trạng thái *Đã xác nhận*. | `UC-02`, `BR-01`, `BR-02`, `BR-03`, `BR-04` |
| **FR-19** | Xem danh sách, đổi lịch & hủy lịch hẹn cá nhân | Chủ thú cưng, Lễ tân | Should | Hệ thống phải cho phép Chủ thú cưng theo dõi lịch hẹn của mình, đổi khung giờ hoặc hủy lịch hẹn (kèm lý do) trước giờ hẹn tối thiểu 2 giờ, và cho phép Lễ tân hỗ trợ đổi hoặc hủy lịch cho khách kèm giải phóng suất khung giờ cũ. | `UC-P03`, `BR-03` |
| **FR-20** | Duyệt xác nhận & từ chối lịch hẹn trực tuyến | Lễ tân | Must | Hệ thống phải cho phép Lễ tân xem danh sách lịch hẹn *Chờ xác nhận*, duyệt chuyển sang *Đã xác nhận* hoặc từ chối chuyển sang *Đã hủy* kèm lý do bắt buộc và giải phóng suất sức chứa. | `UC-03`, `BR-03` |
| **FR-21** | Tra cứu lịch sử thay đổi trạng thái lịch hẹn | Lễ tân, Quản trị viên | Should | Hệ thống phải ghi nhận và cho phép Lễ tân, Quản trị viên tra cứu lịch sử thay đổi trạng thái của từng lịch hẹn gồm trạng thái trước, trạng thái sau, người thực hiện, thời điểm và lý do. | `UC-03`, `UC-P03` |
| **FR-22** | Tự động đánh dấu vắng mặt lịch hẹn quá hạn | Hệ thống tự động, Lễ tân | Should | Hệ thống phải tự động chuyển lịch *Đã xác nhận* quá giờ bắt đầu hơn 30 phút chưa tiếp nhận sang *Vắng mặt* (đồng thời cho phép Lễ tân đánh dấu vắng mặt thủ công) và giải phóng suất phục vụ. | `UC-P12`, `BR-05` |
| **FR-23** | Tự động hủy lịch chờ duyệt quá hạn | Hệ thống tự động | Should | Hệ thống phải tự động chuyển các lịch hẹn đang *Chờ xác nhận* đã quá giờ kết thúc khung hẹn sang trạng thái *Đã hủy* để giải phóng sức chứa. | `UC-P12` |

---

### Phân hệ 4: Tiếp đón, Điều phối & Hàng đợi Khám (`FR-24` – `FR-30`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-24** | Tiếp nhận thú cưng có lịch hẹn & lập hóa đơn phí khám | Lễ tân | Must | Hệ thống phải cho phép Lễ tân tiếp nhận thú cưng từ lịch hẹn *Đã xác nhận* trong ngày, chuyển lịch hẹn sang *Đã đến khám*, tạo đợt khám *Chờ khám* (đảm bảo thú cưng chưa có đợt khám đang mở) và tự động lập hóa đơn phí khám ban đầu. | `UC-04`, `BR-05`, `BR-06`, `BR-17` |
| **FR-25** | Tiếp nhận khách vãng lai & khách đến muộn sau vắng mặt | Lễ tân | Must | Hệ thống phải cho phép Lễ tân tạo đợt khám *Chờ khám* trực tiếp cho khách vãng lai hoặc khách đến sau khi lịch hẹn đã chuyển *Vắng mặt* (giữ nguyên trạng thái *Vắng mặt* của lịch hẹn cũ) mà không bị giới hạn bởi sức chứa đặt lịch hẹn. | `UC-04`, `BR-03`, `BR-05`, `BR-06`, `BR-17` |
| **FR-26** | Phân loại cấp cứu ưu tiên khám trước – thu sau | Lễ tân | Must | Hệ thống phải cho phép Lễ tân đánh dấu đợt khám là *Cấp cứu* khi tiếp nhận để tự động phát ngay phiếu xếp hàng ưu tiên bậc 1 mà không cần chờ thanh toán phí khám trước. | `UC-04`, `BR-07`, `BR-16` |
| **FR-27** | Hiển thị bảng điều phối & hàng đợi riêng từng Bác sĩ | Lễ tân, Bác sĩ thú y, Quản trị viên | Must | Hệ thống phải hiển thị danh sách ca chờ thu phí khám, danh sách chờ phân công và hàng đợi riêng của từng Bác sĩ thú y (kèm số phòng cố định và gợi ý Bác sĩ ít người chờ nhất) sắp theo đúng 3 bậc ưu tiên. | `UC-05`, `BR-07` |
| **FR-28** | Suy diễn trạng thái phục vụ tức thời của Bác sĩ | Hệ thống tự động | Must | Hệ thống phải tự động xác định trạng thái tức thời của mỗi Bác sĩ thú y là *Bận* khi đang có ca *Đang khám* và *Sẵn sàng* khi không có ca đang khám để phục vụ điều phối và kiểm soát gọi lượt. | `UC-05`, `UC-06`, `BR-09` |
| **FR-29** | Phân công, chuyển đổi & gỡ phân công Bác sĩ phụ trách | Lễ tân | Must | Hệ thống phải cho phép Lễ tân gán, chuyển đổi hoặc gỡ phân công Bác sĩ thú y đang hoạt động cho các đợt khám đang *Chờ khám* (không áp dụng cho ca đã có kết quả cận lâm sàng), đồng thời tự động chuyển phiếu về danh sách chờ phân công nếu Bác sĩ bị khóa hoặc ngừng hoạt động. | `UC-05`, `BR-07`, `BR-08` |
| **FR-30** | Hủy tiếp nhận đợt khám tại sảnh | Lễ tân | Should | Hệ thống phải cho phép Lễ tân hủy đợt khám đang ở trạng thái *Chờ khám* kèm lý do bắt buộc, hủy phiếu xếp hàng, hủy chỉ định khám và xử lý hóa đơn phí khám theo chính sách hoàn tiền. | `UC-04`, `BR-18`, `BR-19` |

---

### Phân hệ 5: Khám Lâm sàng Sơ bộ & Chỉ định Dịch vụ – GĐ 1 (`FR-31` – `FR-37`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-31** | Gọi lượt & bắt đầu khám lâm sàng giai đoạn 1 | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y (khi không đang khám ca khác) gọi phiếu đứng đầu hoặc phiếu chỉ định trong hàng đợi riêng và xác nhận bắt đầu khám để chuyển đợt khám sang *Đang khám*. | `UC-06`, `BR-09` |
| **FR-32** | Xử lý khách vắng mặt & gọi lại tại phòng Bác sĩ | Bác sĩ thú y | Should | Hệ thống phải cho phép Bác sĩ thú y gọi phiếu khác khi khách chưa vào phòng mà vẫn giữ nguyên trạng thái và vị trí ưu tiên của phiếu vắng để gọi lại sau. | `UC-06`, `UC-09` |
| **FR-33** | Ghi nhận dấu hiệu sinh tồn nhiều lần độc lập | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y ghi nhận nhiều lần đo dấu hiệu sinh tồn (cân nặng, thân nhiệt, nhịp tim, nhịp thở, điểm thể trạng, màu niêm mạc...) dưới dạng các bản ghi độc lập không ghi đè lần đo cũ. | `UC-06`, `BR-11` |
| **FR-34** | Ghi nhận bệnh sử, khám lâm sàng & chẩn đoán sơ bộ | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y nhập và cập nhật bệnh sử, kết quả khám lâm sàng và chẩn đoán sơ bộ vào hồ sơ khám chuyên môn của đợt khám. | `UC-06`, `BR-11` |
| **FR-35** | Chỉ định & thực hiện dịch vụ tại phòng | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y chỉ định dịch vụ thực hiện ngay tại phòng (tiêm phòng, tẩy giun, thủ thuật), tự động lập hóa đơn dịch vụ tương ứng và xác nhận hoàn thành dịch vụ (hoặc hủy dịch vụ chưa thực hiện kèm hủy hóa đơn). | `UC-06`, `BR-11`, `BR-16`, `BR-17`, `BR-18` |
| **FR-36** | Chỉ định dịch vụ cận lâm sàng & chuyển chờ kết quả | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y chỉ định một hoặc nhiều dịch vụ Xét nghiệm và Chẩn đoán hình ảnh (khi đã có cân nặng, thân nhiệt và không còn dịch vụ tại phòng mở), tự động lập hóa đơn cố định đơn giá và thuế suất, chuyển đợt khám sang *Chờ kết quả* và giải phóng Bác sĩ về *Sẵn sàng*. | `UC-06`, `BR-11`, `BR-16`, `BR-17` |
| **FR-37** | Hủy đợt khám tại giai đoạn 1 | Bác sĩ thú y | Should | Hệ thống phải cho phép Bác sĩ thú y hủy đợt khám đang khám ở giai đoạn 1 (khi chưa có dịch vụ tại phòng nào hoàn tất) kèm lý do bắt buộc, hủy các hóa đơn chưa thu và giải phóng Bác sĩ về *Sẵn sàng*. | `UC-06`, `BR-18`, `BR-19` |

---

### Phân hệ 6: Thực hiện Cận lâm sàng – Xét nghiệm & CĐHA (`FR-38` – `FR-45`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-38** | Quản lý hàng đợi riêng phòng Xét nghiệm & phòng CĐHA | KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Must | Hệ thống phải duy trì hai hàng đợi độc lập cho phòng Xét nghiệm và phòng Chẩn đoán hình ảnh, gộp các dịch vụ cùng phòng của một đợt khám vào một phiếu xếp hàng và chỉ phát phiếu khi đã thanh toán hoặc là ca cấp cứu. | `UC-07`, `UC-08`, `BR-10`, `BR-16` |
| **FR-39** | Gọi phiếu, xử lý khách vắng mặt & bắt đầu dịch vụ CLS | KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Must | Hệ thống phải cho phép Kỹ thuật viên gọi phiếu, chuyển gọi phiếu khác khi khách vắng (giữ nguyên vị trí ưu tiên để gọi lại) và xác nhận bắt đầu thực hiện dịch vụ cận lâm sàng. | `UC-07`, `UC-08`, `BR-10` |
| **FR-40** | Xác nhận lấy mẫu xét nghiệm & điều phối liên phòng | KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Should | Hệ thống phải cho phép KTV Xét nghiệm xác nhận mốc *Đã lấy mẫu* và tự động hiển thị trạng thái sẵn sàng liên phòng trên hàng đợi phòng Chẩn đoán hình ảnh đối với các ca làm song song cả hai phòng. | `UC-07`, `UC-08` |
| **FR-41** | Nhập kết quả xét nghiệm theo danh mục chỉ số của gói | KTV Xét nghiệm | Must | Hệ thống phải hiển thị đúng danh sách chỉ số thuộc gói xét nghiệm đã chỉ định và cho phép KTV Xét nghiệm nhập đầy đủ giá trị đo cùng ghi chú chuyên môn. | `UC-07`, `BR-11`, `BR-12` |
| **FR-42** | Lưu cố định ngưỡng tham chiếu & đánh giá kết quả theo loài | Hệ thống tự động | Must | Hệ thống phải lưu cố định cặp ngưỡng tham chiếu *(min, max)* theo loài thú cưng tại thời điểm trả kết quả xét nghiệm (từ chối nếu thiếu cấu hình loài) và tự động đánh giá kết quả theo 3 mức *Thấp*, *Bình thường*, *Cao*. | `UC-07`, `BR-12`, `BR-13` |
| **FR-43** | Tải tệp ảnh y khoa & nhập kết luận chẩn đoán hình ảnh | KTV Chẩn đoán hình ảnh | Must | Hệ thống phải cho phép KTV Chẩn đoán hình ảnh tải lên từ 1 đến 10 tệp ảnh định dạng JPEG, PNG hoặc DICOM (tối đa 20MB/tệp, tổng tối đa 60MB), nhập mô tả hình thái, kết luận và hoàn tất dịch vụ. | `UC-08`, `BR-11`, `BR-14` |
| **FR-44** | Hủy chỉ định cận lâm sàng & xử lý hoàn tiền | Bác sĩ thú y, KTV Xét nghiệm, KTV Chẩn đoán hình ảnh | Must | Hệ thống phải cho phép hủy dịch vụ cận lâm sàng chưa hoàn tất kèm lý do và tự động cập nhật hóa đơn sang *Đã hủy*, *Đã hoàn tiền* hoặc giữ *Đã thanh toán* theo đúng chính sách hoàn tiền. | `UC-07`, `UC-08`, `BR-18`, `BR-19` |
| **FR-45** | Tự động hoàn tất cận lâm sàng & phát phiếu ưu tiên cho Bác sĩ | Hệ thống tự động | Must | Hệ thống phải tự động chuyển đợt khám sang *Đã có kết quả* và phát phiếu ưu tiên bậc 2 vào hàng đợi Bác sĩ phụ trách (không thu thêm phí) ngay khi toàn bộ dịch vụ cận lâm sàng của đợt khám đã hoàn thành hoặc bị hủy. | `UC-07`, `UC-08`, `BR-07`, `BR-16` |

---

### Phân hệ 7: Hội chẩn Kết quả, Chẩn đoán Xác định & Kê đơn – GĐ 2 (`FR-46` – `FR-52`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-46** | Gọi ca đã có kết quả vào khám giai đoạn 2 | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y (khi không đang khám ca khác) gọi phiếu ưu tiên của ca *Đã có kết quả* và bắt đầu khám giai đoạn 2. | `UC-09`, `BR-09` |
| **FR-47** | Hiển thị bệnh án tổng hợp đa chiều của đợt khám | Bác sĩ thú y | Must | Hệ thống phải tổng hợp và hiển thị đầy đủ trên cùng một góc nhìn toàn bộ sinh hiệu, bệnh sử, kết quả xét nghiệm kèm đánh giá bất thường, ảnh và kết luận chẩn đoán hình ảnh của đợt khám. | `UC-09`, `BR-13` |
| **FR-48** | Ghi nhận chẩn đoán xác định, phác đồ điều trị & hẹn tái khám | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y cập nhật chẩn đoán xác định, phác đồ điều trị, lời dặn chăm sóc và ngày hẹn tái khám (tùy chọn) vào hồ sơ khám. | `UC-09`, `BR-11` |
| **FR-49** | Kê đơn thuốc điện tử độc lập với giá bán | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ thú y tạo và cập nhật tối đa một đơn thuốc điện tử cho mỗi đợt khám (chọn thuốc đang kinh doanh, nhập số lượng, liều dùng, tần suất, số ngày, hướng dẫn) mà không gắn giá bán hay trạng thái cấp phát. | `UC-09`, `BR-11` |
| **FR-50** | Cảnh báo dị ứng & vượt tồn kho khi kê đơn thuốc | Hệ thống tự động | Must | Hệ thống phải tự động cảnh báo cho Bác sĩ thú y khi thuốc kê trùng với tiền sử dị ứng của thú cưng hoặc số lượng kê lớn hơn tồn kho hiện tại mà không chặn thao tác lưu đơn thuốc. | `UC-09`, `BR-25` |
| **FR-51** | Chốt đợt khám, khóa hồ sơ & mở lại hồ sơ khám | Bác sĩ thú y | Must | Hệ thống phải cho phép Bác sĩ phụ trách chốt đợt khám sang *Chờ thanh toán* khi đủ điều kiện, tự động khóa chỉnh sửa hồ sơ khám và đơn thuốc, và chỉ cho phép mở lại hồ sơ (kèm lý do) khi đợt khám đang *Chờ thanh toán* và Bác sĩ không bận ca khác (không cho sửa đơn thuốc nếu hóa đơn thuốc đã thanh toán). | `UC-09`, `BR-15` |
| **FR-52** | Đóng đợt khám khi khách bỏ về & ghi nhận công nợ | Bác sĩ thú y, Lễ tân | Should | Hệ thống phải cho phép đóng đợt khám sang *Đã hoàn thành* khi khách bỏ về giữa chừng (không có dịch vụ cận lâm sàng đang làm dở), hủy phiếu chờ và dịch vụ chưa làm, đồng thời giữ các hóa đơn dịch vụ đã thực hiện nhưng chưa thu làm công nợ. | `UC-09`, `BR-18`, `BR-19`, `BR-20`, `BR-21` |

---

### Phân hệ 8: Thanh toán Dịch vụ, Bán thuốc & Kho thuốc (`FR-53` – `FR-61`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-53** | Xem danh sách hóa đơn dịch vụ chờ thu & công nợ | Lễ tân | Must | Hệ thống phải phân nhóm và hiển thị chi tiết từng hóa đơn dịch vụ (chờ thu phí khám, chờ thu tiền cận lâm sàng, chờ thanh toán cuối ca và công nợ) kèm đơn giá, thuế suất đã chốt, giảm giá và số tiền phải trả. | `UC-10`, `BR-17` |
| **FR-54** | Áp dụng giảm giá trên từng hóa đơn | Lễ tân | Should | Hệ thống phải cho phép Lễ tân nhập số tiền giảm giá không âm và không vượt quá tổng giá trị trước giảm cho từng hóa đơn dịch vụ hoặc hóa đơn thuốc và tự động tính lại số tiền phải thu. | `UC-10`, `UC-11`, `BR-26` |
| **FR-55** | Xác nhận thu tiền hóa đơn dịch vụ & tự động phát phiếu | Lễ tân | Must | Hệ thống phải cho phép Lễ tân xác nhận thanh toán toàn bộ hoặc một phần hóa đơn dịch vụ đang *Chờ thanh toán* và tự động phát phiếu xếp hàng tương ứng cho các dịch vụ thuộc nhóm thu trước. | `UC-10`, `BR-10`, `BR-16` |
| **FR-56** | Tự động hoàn thành đợt khám khi đủ hóa đơn dịch vụ | Hệ thống tự động, Lễ tân | Must | Hệ thống phải tự động chuyển đợt khám đang *Chờ thanh toán* sang *Đã hoàn thành* khi toàn bộ hóa đơn dịch vụ đều đã *Đã thanh toán*, *Đã hủy* hoặc *Đã hoàn tiền* (độc lập với việc mua thuốc), hoặc khi Lễ tân xác nhận hoàn tất ca không phát sinh thu thêm. | `UC-10`, `BR-20`, `BR-21` |
| **FR-57** | Tự động tạo & điều chỉnh hóa đơn thuốc nháp | Hệ thống tự động, Lễ tân | Must | Hệ thống phải tự động tạo duy nhất một hóa đơn thuốc nháp khi đơn thuốc được chốt (giữ số lượng bác sĩ kê để tham khảo) và cho phép Lễ tân điều chỉnh số lượng mua, bỏ dòng thuốc (giữ tối thiểu 1 dòng) hoặc hủy hóa đơn nháp nếu khách mua ngoài. | `UC-11`, `BR-22` |
| **FR-58** | Xác nhận bán thuốc, chốt giá hiệu lực & trừ tồn kho đồng thời | Lễ tân | Must | Hệ thống phải cho phép Lễ tân xác nhận thanh toán hóa đơn thuốc nháp, chốt đơn giá và thuế suất hiệu lực tại thời điểm bán, kiểm tra số lượng bán không vượt tồn kho hiện tại và trừ tồn kho đồng thời (từ chối nếu thiếu tồn kho hoặc hóa đơn đã xử lý). | `UC-11`, `BR-20`, `BR-22`, `BR-23`, `BR-24` |
| **FR-59** | Cảnh báo tồn kho thuốc chạm ngưỡng tối thiểu | Hệ thống tự động | Should | Hệ thống phải tự động gửi cảnh báo tồn kho thấp tới Quản trị viên ngay khi số lượng tồn kho của một loại thuốc giảm xuống nhỏ hơn hoặc bằng ngưỡng cảnh báo đã cấu hình. | `UC-11`, `UC-P04` |
| **FR-60** | In phiếu tạm tính, phiếu thu hóa đơn & đơn thuốc | Lễ tân | Should | Hệ thống phải cho phép Lễ tân in bảng kê tạm tính dịch vụ, phiếu thu hóa đơn dịch vụ/hóa đơn thuốc đã thanh toán và đơn thuốc kèm hướng dẫn sử dụng. | `UC-10`, `UC-11` |
| **FR-61** | Nhập kho thuốc, cân chỉnh kiểm kê & tra cứu lịch sử kho | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên ghi nhận phiếu nhập kho (số lượng dương, giá nhập tùy chọn), cân chỉnh tồn kho sau kiểm kê (tăng hoặc giảm kèm lý do bắt buộc, không để tồn kho âm) và tra cứu toàn bộ lịch sử biến động tồn kho của từng thuốc. | `UC-P11`, `BR-23`, `BR-24` |

---

### Phân hệ 9: Tra cứu Bệnh án Điện tử & Báo cáo Thống kê (`FR-62` – `FR-66`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-62** | Xem lịch sử bệnh án thú cưng của bản thân | Chủ thú cưng | Must | Hệ thống phải cho phép Chủ thú cưng xem danh sách các đợt khám *Đã hoàn thành* và chi tiết bệnh án, kết quả xét nghiệm, đơn thuốc chỉ của những thú cưng thuộc quyền sở hữu của mình ở chế độ chỉ đọc. | `UC-12`, `BR-13` |
| **FR-63** | Tra cứu hồ sơ bệnh án trọn đời của thú cưng tại phòng khám | Bác sĩ thú y, Lễ tân | Must | Hệ thống phải cho phép Bác sĩ thú y và Lễ tân tìm kiếm bất kỳ thú cưng nào để xem toàn bộ lịch sử đợt khám trọn đời (mọi trạng thái) kèm chi tiết bệnh án ở chế độ chỉ đọc. | `UC-13`, `BR-13` |
| **FR-64** | Xem tệp ảnh chẩn đoán hình ảnh có kiểm soát quyền truy cập | Chủ thú cưng, Bác sĩ thú y, Lễ tân | Must | Hệ thống phải cấp quyền xem tệp ảnh chẩn đoán hình ảnh theo đúng phạm vi quyền sở hữu hoặc vai trò của người dùng với thời hạn hiệu lực tạm thời cho mỗi phiên xem. | `UC-12`, `UC-13` |
| **FR-65** | Xem báo cáo doanh thu dịch vụ, thuốc & công nợ | Quản trị viên | Must | Hệ thống phải cho phép Quản trị viên xem báo cáo tổng hợp doanh thu theo ngày và theo nhóm dịch vụ/nhóm thuốc (tách bạch dịch vụ, thuốc và khoản hoàn tiền) trong khoảng thời gian hợp lệ tối đa 366 ngày, cùng danh sách ca còn công nợ. | `UC-15`, `BR-29` |
| **FR-66** | Xem báo cáo hiệu suất Bác sĩ, lượt khám & đặt lịch | Quản trị viên | Should | Hệ thống phải cho phép Quản trị viên xem báo cáo hiệu suất từng Bác sĩ thú y (số ca hoàn tất, số ca hủy, ca cấp cứu, doanh thu dịch vụ), tổng hợp lượt khám theo trạng thái và thống kê tình hình đặt lịch, tỷ lệ hủy và tỷ lệ vắng mặt. | `UC-15`, `BR-29` |

---

### Phân hệ 10: Thông báo & Hỗ trợ Vận hành Hệ thống (`FR-67` – `FR-70`)

| Mã FR | Tên chức năng | Tác nhân | Độ ưu tiên | Mô tả yêu cầu | Truy vết (UC / BR) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **FR-67** | Gửi thông báo trong hệ thống & đánh dấu đã đọc | Hệ thống tự động, Tất cả người dùng | Should | Hệ thống phải tự động gửi thông báo tới đúng người dùng hoặc nhóm vai trò tại các mốc nghiệp vụ quan trọng (đặt/duyệt/hủy lịch, gọi số, có kết quả cận lâm sàng, hoàn tất khám, thanh toán thuốc, tồn kho thấp, thay đổi trạng thái tài khoản) và cho phép xem lịch sử, đánh dấu đã đọc. | `UC-P04` |
| **FR-68** | Gửi email thông báo tự động cho Chủ thú cưng | Hệ thống tự động | Should | Hệ thống phải tự động gửi email tới Chủ thú cưng (nếu có địa chỉ email) thông qua Email Service khi tiếp nhận đặt lịch, xác nhận hoặc từ chối lịch hẹn, hoàn thành đợt khám và thanh toán hóa đơn thuốc. | `UC-01`, `UC-02`, `UC-03`, `UC-10`, `UC-11`, `UC-P12` |
| **FR-69** | Phục hồi trạng thái hàng đợi xếp hàng | Quản trị viên | Could | Hệ thống phải cho phép Quản trị viên kích hoạt dựng lại toàn bộ trạng thái các hàng đợi đang chờ từ dữ liệu đợt khám gốc khi cần đồng bộ lại hoặc phục hồi sự cố, đảm bảo đúng thứ tự ưu tiên và không trùng số phiếu. | `UC-P13`, `BR-07` |
| **FR-70** | Đồng bộ lại số liệu báo cáo theo khoảng ngày | Quản trị viên | Could | Hệ thống phải cho phép Quản trị viên kích hoạt đồng bộ lại số liệu báo cáo cho 1 đến 6 ngày gần nhất (không chạy song song nhiều lần) mà vẫn giữ nguyên số liệu của các ngày cũ hơn. | `UC-15` |
