# ĐẶC TẢ USE CASE NGHIỆP VỤ CỐT LÕI
## HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y (VETERINARY CLINIC MANAGEMENT SYSTEM)

> **Cơ sở xây dựng:** Chuẩn hóa phần Use Case (Chương 2, mục 2.2) theo góp ý của Giảng viên hướng dẫn và chuẩn lý thuyết phân tích hướng đối tượng (Cockburn, Larman, Fowler), đối chiếu trực tiếp với nghiệp vụ thực tế và bộ quy tắc nghiệp vụ (`BR-01` – `BR-29`) của hệ thống `vet-clinic`.  
> **Phạm vi tài liệu:** Tập trung vào **15 Use Case nghiệp vụ cốt lõi (`UC-01` – `UC-15`)** bao phủ trọn vẹn chu trình đặt lịch, tiếp đón, khám chữa bệnh, thu tiền dịch vụ, bán thuốc theo đơn, tra cứu bệnh án và 2 nghiệp vụ quản trị trọng tâm (bảng giá có lịch sử, báo cáo doanh thu). Các Use Case phụ trợ được tách sang tài liệu riêng [DAC_TA_USE_CASE_PHU_TRO.md](DAC_TA_USE_CASE_PHU_TRO.md).

---

## 1. Nguyên tắc chuẩn hóa Use Case áp dụng

1. **Đúng mức biển (Sea Level) theo 4 phép thử (EBP, Size, Boss, Coffee Break):** Mỗi Use Case đại diện cho một mục tiêu nghiệp vụ hoàn chỉnh do tác nhân chính thực hiện trong một phiên làm việc; không tách nhỏ các thao tác đơn lẻ 1 bước (như tra cứu khung giờ trống) thành Use Case riêng.
2. **Tách bạch tác nhân có quy trình khác nhau:** Các nghiệp vụ tuy cùng tên nhưng khác tác nhân và quy trình thao tác (như *Đặt lịch hẹn khám trực tuyến* của Chủ thú cưng và *Đặt lịch hẹn khám hộ khách hàng* của Lễ tân; *Xem lịch sử bệnh án của bản thân* và *Tra cứu hồ sơ bệnh án tại phòng khám*) được tách thành các Use Case độc lập.
3. **Mỗi bước chỉ thực hiện một việc, diễn đạt tường minh và có điểm kết thúc rõ ràng:** Các bước luân phiên Tác nhân – Hệ thống ngắn gọn (`Chủ ngữ + Động từ + Tân ngữ`), tác nhân khởi phát bằng hành động cụ thể (*chọn chức năng*, *chọn*, *nhập*, *xác nhận*), mọi luồng rẽ nhánh và ngoại lệ đều chốt rõ điểm quay lại/đi tiếp hoặc *"Use Case kết thúc."*
4. **Thuần Phân tích yêu cầu (WHAT) và tham chiếu Bảng Quy tắc Nghiệp vụ (`BR-xx`):** Chỉ mô tả hệ thống *cần làm gì* (hộp đen), không lộ chi tiết thiết kế kỹ thuật (CSDL, giao dịch, khóa đồng thời, sự kiện nội bộ) và không lặp lại các quy tắc nghiệp vụ trong từng bước mà tham chiếu trực tiếp theo mã `(BR-xx)` tại Mục 4.

---

## 2. Xác định các tác nhân (Actors)

> Theo quy ước ranh giới hệ thống (Larman): chỉ con người và hệ thống **bên ngoài ranh giới** mới là Actor. Cơ sở dữ liệu, bộ nhớ đệm và hạ tầng truyền tin bên trong hộp đen hệ thống **không phải là Actor**.

| Tác nhân | Loại | Vai trò và mục tiêu chính với hệ thống |
| :--- | :--- | :--- |
| **Chủ thú cưng** | Con người (Chính / Phụ) | Đặt lịch hẹn khám trực tuyến, xem lịch sử bệnh án điện tử, đơn thuốc của thú cưng thuộc sở hữu và nhận thông báo tiến độ khám. |
| **Lễ tân** | Con người (Chính) | Đặt lịch hộ khách tại quầy/qua điện thoại, duyệt lịch hẹn trực tuyến, tiếp nhận thú cưng, phân công bác sĩ phụ trách, thu tiền hóa đơn dịch vụ, bán thuốc theo đơn và tra cứu hồ sơ bệnh án tại phòng khám. |
| **Bác sĩ thú y** | Con người (Chính) | Gọi bệnh nhân theo hàng đợi riêng, khám lâm sàng, chỉ định dịch vụ, hội chẩn kết quả cận lâm sàng, chẩn đoán xác định, kê đơn thuốc, chốt đợt khám và tra cứu hồ sơ bệnh án tại phòng khám. |
| **KTV Xét nghiệm** | Con người (Chính) | Gọi phiếu hàng đợi phòng Xét nghiệm, xác nhận lấy mẫu, nhập kết quả các chỉ số xét nghiệm và hoàn tất dịch vụ xét nghiệm. |
| **KTV Chẩn đoán hình ảnh** | Con người (Chính) | Gọi phiếu hàng đợi phòng Chẩn đoán hình ảnh, tải lên tệp ảnh y khoa, nhập mô tả và kết luận chẩn đoán hình ảnh. |
| **Quản trị viên** | Con người (Chính) | Cập nhật bảng giá dịch vụ theo lịch sử hiệu lực và xem báo cáo doanh thu, hiệu suất vận hành phòng khám. |
| **Email Service** | Hệ thống ngoài (Phụ) | Tiếp nhận yêu cầu gửi thư điện tử từ hệ thống để gửi email thông báo tự động tới Chủ thú cưng tại các mốc nghiệp vụ quan trọng. |

---

## 3. Danh mục 15 Use Case nghiệp vụ cốt lõi

| Mã UC | Tên Use Case (Động từ + Danh từ) | Tác nhân chính | Độ ưu tiên | Nhóm nghiệp vụ | Ánh xạ FR (Báo cáo) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **UC-01** | Đặt lịch hẹn khám trực tuyến | Chủ thú cưng | Must | Đặt lịch & Tiếp đón | FR-03, FR-04, FR-37 |
| **UC-02** | Đặt lịch hẹn khám hộ khách hàng | Lễ tân | Must | Đặt lịch & Tiếp đón | FR-02, FR-03, FR-05, FR-37 |
| **UC-03** | Duyệt lịch hẹn trực tuyến | Lễ tân | Must | Đặt lịch & Tiếp đón | FR-06, FR-37 |
| **UC-04** | Tiếp nhận thú cưng tại quầy | Lễ tân | Must | Đặt lịch & Tiếp đón | FR-07, FR-08, FR-11 |
| **UC-05** | Phân công bác sĩ phụ trách ca khám | Lễ tân | Must | Đặt lịch & Tiếp đón | FR-09, FR-10 |
| **UC-06** | Khám lâm sàng sơ bộ và chỉ định dịch vụ | Bác sĩ thú y | Must | Khám & Cận lâm sàng | FR-12, FR-13, FR-14, FR-15, FR-16 |
| **UC-07** | Thực hiện xét nghiệm và trả kết quả | KTV Xét nghiệm | Must | Khám & Cận lâm sàng | FR-17, FR-18, FR-19, FR-21, FR-22 |
| **UC-08** | Thực hiện chẩn đoán hình ảnh và trả kết quả | KTV Chẩn đoán hình ảnh | Must | Khám & Cận lâm sàng | FR-17, FR-18, FR-20, FR-21, FR-22 |
| **UC-09** | Hội chẩn kết quả, kê đơn và chốt đợt khám | Bác sĩ thú y | Must | Khám & Cận lâm sàng | FR-23, FR-24, FR-25, FR-26, FR-27 |
| **UC-10** | Thu tiền hóa đơn dịch vụ | Lễ tân | Must | Thanh toán & Bán thuốc | FR-28, FR-29, FR-32, FR-37 |
| **UC-11** | Bán thuốc theo đơn và trừ tồn kho | Lễ tân | Must | Thanh toán & Bán thuốc | FR-30, FR-31, FR-32, FR-37 |
| **UC-12** | Xem lịch sử bệnh án thú cưng của bản thân | Chủ thú cưng | Must | Tra cứu & Quản trị cốt lõi | FR-33 |
| **UC-13** | Tra cứu hồ sơ bệnh án thú cưng tại phòng khám | Bác sĩ thú y, Lễ tân | Must | Tra cứu & Quản trị cốt lõi | FR-34 |
| **UC-14** | Cập nhật bảng giá dịch vụ | Quản trị viên | Must | Tra cứu & Quản trị cốt lõi | FR-01 |
| **UC-15** | Xem báo cáo doanh thu và hiệu suất | Quản trị viên | Must | Tra cứu & Quản trị cốt lõi | FR-35, FR-36, FR-38 |

---

## 4. Bảng Quy tắc Nghiệp vụ (Business Rules)

> Các đặc tả Use Case ở Mục 6 tham chiếu trực tiếp tới mã quy tắc (`BR-01` – `BR-29`) trong bảng dưới đây thay vì viết lặp lại nội dung quy tắc trong từng bước (đồng bộ 100% với [BANG_QUY_TAC_NGHIEP_VU.md](BANG_QUY_TAC_NGHIEP_VU.md)).

### 4.1. Nhóm 1: Đặt lịch hẹn (`BR-01` – `BR-05`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-01** | Khung giờ khám trong ngày | Một ngày làm việc phải gồm đúng 14 khung giờ khám dài 30 phút (buổi sáng từ 08:00 đến 11:30 và buổi chiều từ 13:30 đến 17:00). | `UC-01`, `UC-02` |
| **BR-02** | Thời hạn đặt lịch trước | Ngày hẹn khám phải lớn hơn hoặc bằng ngày hiện tại và nhỏ hơn hoặc bằng ngày hiện tại cộng 60 ngày (không cho phép đặt ngày trong quá khứ). | `UC-01`, `UC-02` |
| **BR-03** | Sức chứa khung giờ đặt lịch | Sức chứa tối đa của mỗi khung giờ đặt lịch hẹn phải bằng số lượng Bác sĩ thú y đang hoạt động nhân 2 (khi số lịch hiệu lực bằng sức chứa thì không cho đặt thêm; quy tắc này chỉ áp dụng cho đặt lịch hẹn, không giới hạn việc tiếp nhận khách vãng lai trực tiếp tại quầy). | `UC-01`, `UC-02`, `UC-03` |
| **BR-04** | Giới hạn lịch hẹn theo ngày | Mỗi thú cưng chỉ được phép có tối đa 1 lịch hẹn còn hiệu lực trong cùng một ngày. | `UC-01`, `UC-02` |
| **BR-05** | Tự động đánh dấu vắng mặt | Nếu thời điểm hiện tại vượt quá giờ bắt đầu khung hẹn dự kiến hơn 30 phút mà khách chưa đến tiếp nhận thì lịch hẹn *Đã xác nhận* phải tự động chuyển sang trạng thái *Vắng mặt*. | `UC-04`, `UC-P12` |


### 4.2. Nhóm 2: Tiếp nhận & Hàng đợi (`BR-06` – `BR-10`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-06** | Giới hạn đợt khám đồng thời | Tại một thời điểm, mỗi thú cưng chỉ được phép có tối đa 1 đợt khám chưa kết thúc. | `UC-04` |
| **BR-07** | Thứ tự ưu tiên hàng đợi | Mọi hàng đợi phải sắp xếp theo 3 bậc ưu tiên giảm dần: bậc 1 là ca *Cấp cứu*, bậc 2 là ca *Đã có kết quả cận lâm sàng*, bậc 3 là các ca thường; trong cùng một bậc ưu tiên, phiếu xếp theo thời điểm phát phiếu tăng dần. | `UC-04`, `UC-05`, `UC-P13` |
| **BR-08** | Phân công Bác sĩ đang hoạt động | Chỉ Lễ tân được phép phân công hoặc chuyển ca cho tài khoản thỏa đồng thời 3 điều kiện: có vai trò Bác sĩ thú y, đang ở trạng thái hoạt động tại thời điểm phân công và đợt khám đang ở trạng thái *Chờ khám*. | `UC-04`, `UC-05` |
| **BR-09** | Một bác sĩ khám một ca | Mỗi Bác sĩ thú y chỉ được phép khám tối đa 1 ca tại một thời điểm và chỉ được gọi ca mới khi không có ca nào đang khám. | `UC-06`, `UC-09` |
| **BR-10** | Gộp phiếu cận lâm sàng cùng phòng | Tại phòng Xét nghiệm và phòng Chẩn đoán hình ảnh, mọi dịch vụ cùng phòng thuộc cùng một đợt khám phải được gộp chung vào duy nhất 1 phiếu xếp hàng. | `UC-07`, `UC-08`, `UC-10` |


### 4.3. Nhóm 3: Khám lâm sàng & Cận lâm sàng (`BR-11` – `BR-15`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-11** | Phân quyền ghi dữ liệu chuyên môn | Chỉ Bác sĩ thú y được phép ghi hồ sơ khám, chỉ định dịch vụ, chẩn đoán và kê đơn; chỉ KTV Xét nghiệm được nhập kết quả xét nghiệm; chỉ KTV Chẩn đoán hình ảnh được tải ảnh và nhập kết luận chẩn đoán hình ảnh. | `UC-06`, `UC-07`, `UC-08`, `UC-09` |
| **BR-12** | Nguồn & cấu hình khoảng tham chiếu theo loài | Khoảng tham chiếu sinh lý cho từng cặp *(Chỉ số xét nghiệm, Loài thú cưng)* phải lấy theo tài liệu chuẩn chuyên môn thú y và thông số hiệu chuẩn máy xét nghiệm tại phòng khám (được bộ phận chuyên môn phê duyệt), do Quản trị viên nhập cấu hình với ngưỡng dưới `≥ 0` và ngưỡng trên `≥ ngưỡng dưới`; nếu chưa có cấu hình cho loài của thú cưng thì hệ thống phải từ chối hoàn tất kết quả xét nghiệm. | `UC-07`, `UC-P09` |
| **BR-13** | Lưu cố định & đánh giá kết quả xét nghiệm | Khi trả kết quả xét nghiệm, hệ thống phải lưu cố định cặp ngưỡng `(min, max)` của loài tại thời điểm thực hiện và gán nhãn định lượng: giá trị đo `< min` là *Thấp*, `min ≤ giá trị đo ≤ max` là *Bình thường*, và giá trị đo `> max` là *Cao*. | `UC-07`, `UC-12`, `UC-13` |
| **BR-14** | Giới hạn tệp ảnh chẩn đoán hình ảnh | Mỗi kết quả chẩn đoán hình ảnh phải đính kèm từ 1 đến 10 tệp ảnh thuộc định dạng JPEG, PNG hoặc DICOM với dung lượng mỗi tệp nhỏ hơn hoặc bằng 20MB và tổng dung lượng nhỏ hơn hoặc bằng 60MB. | `UC-08` |
| **BR-15** | Điều kiện chốt ca & khóa hồ sơ | Bác sĩ phụ trách chỉ được chốt đợt khám khi thỏa đồng thời 3 điều kiện: đã có chẩn đoán xác định không rỗng, đã ghi ít nhất 1 lần đo sinh hiệu có cân nặng `> 0` và thân nhiệt `> 0`, và số dịch vụ tại phòng chưa xử lý `= 0`; sau khi chốt, mọi thao tác chỉnh sửa trực tiếp hồ sơ khám và đơn thuốc phải bị từ chối. | `UC-09` |


### 4.4. Nhóm 4: Tài chính, Thanh toán & Hoàn tiền (`BR-16` – `BR-21`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-16** | Thu tiền trước – xếp hàng sau | Dịch vụ thuộc nhóm được Quản trị viên cấu hình *Thu tiền trước* (Khám lâm sàng, Xét nghiệm, Chẩn đoán hình ảnh) chỉ được phát phiếu vào hàng đợi khi hóa đơn tương ứng đạt trạng thái *Đã thanh toán*, ngoại trừ ca *Cấp cứu* được phát phiếu ngay và ca *Đã có kết quả* được phát phiếu ưu tiên không thu thêm phí. | `UC-04`, `UC-06`, `UC-07`, `UC-08`, `UC-10`, `UC-P08` |
| **BR-17** | Chốt đơn giá dịch vụ lúc chỉ định | Hóa đơn dịch vụ phải chốt đơn giá và thuế suất từ đúng 1 kỳ giá hiệu lực do Quản trị viên thiết lập (`thời điểm bắt đầu ≤ thời điểm chỉ định < thời điểm kết thúc`; riêng phí khám lấy tại thời điểm tiếp nhận) và tính thành tiền `= đơn giá × số lượng × (1 + thuế suất VAT) − giảm giá`. | `UC-04`, `UC-06`, `UC-10`, `UC-14` |
| **BR-18** | Hủy dịch vụ kéo theo hủy hóa đơn | Nếu hủy một dịch vụ chỉ định chưa thu tiền thì hóa đơn dịch vụ tương ứng phải tự động chuyển sang *Đã hủy* đồng thời (không cho phép hủy riêng lẻ hóa đơn dịch vụ). | `UC-04`, `UC-06`, `UC-07`, `UC-08`, `UC-09` |
| **BR-19** | Chính sách hoàn tiền dịch vụ | Hóa đơn dịch vụ chỉ được phép chuyển sang *Đã hoàn tiền* khi thỏa đồng thời 3 điều kiện: thuộc nhóm Xét nghiệm hoặc Chẩn đoán hình ảnh, đang ở trạng thái *Đã thanh toán*, và lý do hủy là *Phòng khám không thực hiện được*; mọi trường hợp khác (phí khám đã nộp, khách tự hủy hoặc tự bỏ về) phải từ chối hoàn tiền. | `UC-04`, `UC-06`, `UC-07`, `UC-08`, `UC-09` |
| **BR-20** | Điều kiện hoàn thành đợt khám | Đợt khám phải chuyển sang *Đã hoàn thành* khi mọi hóa đơn dịch vụ đều ở trạng thái *Đã thanh toán*, *Đã hủy* hoặc *Đã hoàn tiền*, độc lập với việc khách có mua thuốc hay không. | `UC-09`, `UC-10`, `UC-11` |
| **BR-21** | Ghi nhận công nợ khi khách bỏ về | Nếu khách tự bỏ về giữa chừng và đợt khám được đóng lại thì mọi hóa đơn của dịch vụ đã thực hiện nhưng chưa thu tiền phải được giữ lại ở trạng thái *Chờ thanh toán* làm công nợ. | `UC-09`, `UC-10` |


### 4.5. Nhóm 5: Kho dược & Bán thuốc theo đơn (`BR-22` – `BR-26`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-22** | Chốt đơn giá thuốc lúc thanh toán | Hóa đơn thuốc nháp chỉ hiển thị giá tạm tính và phải chốt đơn giá, thuế suất lần cuối theo kỳ giá hiệu lực do Quản trị viên thiết lập tại đúng thời điểm xác nhận thanh toán, với thành tiền `= đơn giá × số lượng bán × (1 + thuế suất VAT) − giảm giá`. | `UC-11`, `UC-P10` |
| **BR-23** | Trừ tồn kho đồng thời lúc thanh toán thuốc | Tồn kho thuốc chỉ được phép bị trừ đồng thời tại thời điểm hóa đơn thuốc được xác nhận chuyển sang *Đã thanh toán*. | `UC-11`, `UC-P11` |
| **BR-24** | Không bán vượt quá tồn kho hiện tại | Tại thời điểm xác nhận thanh toán hóa đơn thuốc, số lượng bán của từng loại thuốc phải lớn hơn 0 và nhỏ hơn hoặc bằng số lượng tồn kho hiện tại. | `UC-11`, `UC-P11` |
| **BR-25** | Cảnh báo vượt tồn kho khi kê đơn | Khi Bác sĩ thú y kê đơn thuốc có số lượng lớn hơn tồn kho hiện tại, hệ thống phải hiển thị cảnh báo nhưng không được chặn thao tác lưu đơn thuốc. | `UC-09` |
| **BR-26** | Giới hạn giảm giá hóa đơn | Số tiền giảm giá áp dụng trên mỗi hóa đơn dịch vụ hoặc hóa đơn thuốc phải lớn hơn hoặc bằng 0 và nhỏ hơn hoặc bằng tổng giá trị trước giảm của chính hóa đơn đó. | `UC-10`, `UC-11` |


### 4.6. Nhóm 6: Bảng giá lịch sử & Báo cáo (`BR-27` – `BR-29`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-27** | Quyền & điều kiện thiết lập bảng giá | Bảng giá dịch vụ và thuốc được ban hành theo quyết định giá nội bộ của phòng khám và quy định thuế GTGT (VAT) hiện hành, chỉ Quản trị viên được phép thiết lập trên hệ thống với điều kiện bắt buộc: đơn giá `≥ 0`, thuế suất VAT từ `0%` đến `100%` (tối đa 2 chữ số thập phân) và thời điểm bắt đầu hiệu lực mới phải lớn hơn (`>`) thời điểm bắt đầu kỳ giá đang mở (bỏ trống thì áp dụng ngay). | `UC-14`, `UC-P10` |
| **BR-28** | Cơ chế lịch sử bảng giá hiệu lực | Tại mỗi thời điểm, mỗi dịch vụ hoặc thuốc chỉ được phép có đúng 1 kỳ giá hiệu lực; khi cập nhật giá mới, hệ thống phải đóng kỳ giá đang mở bằng cách gán thời điểm kết thúc bằng thời điểm bắt đầu kỳ giá mới và không được phép sửa số tiền hay xóa các kỳ giá cũ. | `UC-14`, `UC-P10` |
| **BR-29** | Phạm vi thời gian tra cứu báo cáo | Khoảng thời gian tra cứu báo cáo phải thỏa mãn ngày bắt đầu nhỏ hơn hoặc bằng ngày kết thúc và tổng số ngày nhỏ hơn hoặc bằng 366 ngày (nếu không nhập thì mặc định 30 ngày gần nhất). | `UC-15` |
---

## 5. Biểu đồ Use Case Tổng quan & Phân rã (PlantUML)

> **Hướng dẫn vẽ lại trong Visual Paradigm (theo chuẩn Larman, Cockburn & Fowler):**
> - **Tác nhân chính & tác nhân phụ:** Tác nhân chính (con người) vẽ bằng **hình người que** đặt bên **trái** hộp ranh giới hệ thống; tác nhân phụ đặt bên **phải** (con người như *Chủ thú cưng* trong `UC-10`/`UC-11` vẫn vẽ **hình người que**, hệ thống ngoài *Email Service* vẽ **hình hộp chữ nhật có stereotype `<<actor>>`**).
> - **Quan hệ Actor – Use Case (Association):** dùng **đoạn thẳng nét liền không mũi tên**, tuyệt đối không vẽ mũi tên luồng dữ liệu hay thứ tự bước (Flowchart).
> - **Quan hệ bao gồm (`<<include>>`):** mũi tên nét đứt trỏ từ Use Case gốc sang Use Case con dùng chung bắt buộc (*Gọi bệnh nhân từ hàng đợi* — không vẽ `<<include>>` tới Đăng nhập vì Đăng nhập là Precondition).
> - **Quan hệ mở rộng (`<<extend>>`):** mũi tên nét đứt trỏ từ Use Case mở rộng tùy chọn về Use Case gốc. Các Use Case con/mở rộng trên sơ đồ phân rã không gắn mã `UC-xx` để phân biệt rõ với **15 Use Case cốt lõi (`UC-01` – `UC-15`)** có đặc tả chi tiết ở Mục 6.

### 5.1. Biểu đồ Use Case tổng quan (15 UC cốt lõi)

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false

actor "Chủ thú cưng" as Owner
actor "Lễ tân" as Receptionist
actor "Bác sĩ thú y" as Vet
actor "KTV Xét nghiệm" as LabTech
actor "KTV Chẩn đoán hình ảnh" as ImgTech
actor "Quản trị viên" as Admin

rectangle "Hệ thống Quản lý Phòng khám Thú y" {
  package "Đặt lịch & Tiếp đón" {
    usecase "UC-01: Đặt lịch hẹn khám trực tuyến" as UC01
    usecase "UC-02: Đặt lịch hẹn khám hộ khách hàng" as UC02
    usecase "UC-03: Duyệt lịch hẹn trực tuyến" as UC03
    usecase "UC-04: Tiếp nhận thú cưng tại quầy" as UC04
    usecase "UC-05: Phân công bác sĩ phụ trách ca khám" as UC05
  }

  package "Khám lâm sàng & Cận lâm sàng" {
    usecase "UC-06: Khám lâm sàng sơ bộ và chỉ định dịch vụ" as UC06
    usecase "UC-07: Thực hiện xét nghiệm và trả kết quả" as UC07
    usecase "UC-08: Thực hiện chẩn đoán hình ảnh và trả kết quả" as UC08
    usecase "UC-09: Hội chẩn kết quả, kê đơn và chốt đợt khám" as UC09
  }

  package "Thanh toán & Bán thuốc" {
    usecase "UC-10: Thu tiền hóa đơn dịch vụ" as UC10
    usecase "UC-11: Bán thuốc theo đơn và trừ tồn kho" as UC11
  }

  package "Tra cứu & Quản trị cốt lõi" {
    usecase "UC-12: Xem lịch sử bệnh án thú cưng của bản thân" as UC12
    usecase "UC-13: Tra cứu hồ sơ bệnh án thú cưng tại phòng khám" as UC13
    usecase "UC-14: Cập nhật bảng giá dịch vụ" as UC14
    usecase "UC-15: Xem báo cáo doanh thu và hiệu suất" as UC15
  }
}

rectangle "<<actor>>\nEmail Service" as MailServer

Owner -- UC01
Owner -- UC02
Owner -- UC10
Owner -- UC11
Owner -- UC12

Receptionist -- UC02
Receptionist -- UC03
Receptionist -- UC04
Receptionist -- UC05
Receptionist -- UC10
Receptionist -- UC11
Receptionist -- UC13

Vet -- UC06
Vet -- UC09
Vet -- UC13

LabTech -- UC07
ImgTech -- UC08

Admin -- UC14
Admin -- UC15

UC01 -- MailServer
UC02 -- MailServer
UC03 -- MailServer
UC10 -- MailServer
UC11 -- MailServer
@enduml
```

### 5.2. Biểu đồ Use Case phân rã 1: Đặt lịch & Tiếp đón

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false

actor "Chủ thú cưng" as Owner
actor "Lễ tân" as Receptionist

rectangle "Hệ thống Quản lý Phòng khám Thú y" {
  usecase "UC-01: Đặt lịch hẹn khám trực tuyến" as UC01
  usecase "UC-02: Đặt lịch hẹn khám hộ khách hàng" as UC02
  usecase "UC-03: Duyệt lịch hẹn trực tuyến" as UC03
  usecase "UC-04: Tiếp nhận thú cưng tại quầy" as UC04
  usecase "UC-05: Phân công bác sĩ phụ trách ca khám" as UC05
  usecase "Hủy tiếp nhận đợt khám" as CancelVisit
}

rectangle "<<actor>>\nEmail Service" as MailServer

Owner -- UC01
Owner -- UC02
Receptionist -- UC02
Receptionist -- UC03
Receptionist -- UC04
Receptionist -- UC05

UC05 ..> UC04 : <<extend>>
CancelVisit ..> UC04 : <<extend>>

UC01 -- MailServer
UC02 -- MailServer
UC03 -- MailServer
@enduml
```

### 5.3. Biểu đồ Use Case phân rã 2: Khám lâm sàng & Cận lâm sàng

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false

actor "Bác sĩ thú y" as Vet
actor "KTV Xét nghiệm" as LabTech
actor "KTV Chẩn đoán hình ảnh" as ImgTech
actor "Quản trị viên" as Admin

rectangle "Hệ thống Quản lý Phòng khám Thú y" {
  usecase "UC-06: Khám lâm sàng sơ bộ và chỉ định dịch vụ" as UC06
  usecase "UC-07: Thực hiện xét nghiệm và trả kết quả" as UC07
  usecase "UC-08: Thực hiện chẩn đoán hình ảnh và trả kết quả" as UC08
  usecase "UC-09: Hội chẩn kết quả, kê đơn và chốt đợt khám" as UC09
  usecase "Gọi bệnh nhân từ hàng đợi" as CallNext
  usecase "Hủy dịch vụ cận lâm sàng và hoàn tiền" as CancelSvc
  usecase "Mở lại hồ sơ đợt khám" as ReopenVisit
}

Vet -- UC06
Vet -- UC09
Vet -- CancelSvc

LabTech -- UC07
ImgTech -- UC08

Admin -- ReopenVisit

UC06 ..> CallNext : <<include>>
UC07 ..> CallNext : <<include>>
UC08 ..> CallNext : <<include>>
UC09 ..> CallNext : <<include>>

CancelSvc ..> UC07 : <<extend>>
CancelSvc ..> UC08 : <<extend>>
ReopenVisit ..> UC09 : <<extend>>
@enduml
```

### 5.4. Biểu đồ Use Case phân rã 3: Thanh toán & Bán thuốc

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false

actor "Lễ tân" as Receptionist

rectangle "Hệ thống Quản lý Phòng khám Thú y" {
  usecase "UC-10: Thu tiền hóa đơn dịch vụ" as UC10
  usecase "UC-11: Bán thuốc theo đơn và trừ tồn kho" as UC11
  usecase "Áp dụng giảm giá hóa đơn" as Discount
  usecase "Hủy hóa đơn thuốc nháp" as CancelMedInv
}

rectangle "<<actor>>\nEmail Service" as MailServer
actor "Chủ thú cưng" as Owner

Receptionist -- UC10
Receptionist -- UC11

Discount ..> UC10 : <<extend>>
Discount ..> UC11 : <<extend>>
CancelMedInv ..> UC11 : <<extend>>

UC10 -- Owner
UC11 -- Owner
UC10 -- MailServer
UC11 -- MailServer
@enduml
```

### 5.5. Biểu đồ Use Case phân rã 4: Tra cứu & Quản trị cốt lõi

```plantuml
@startuml
left to right direction
skinparam packageStyle rectangle
skinparam shadowing false

actor "Chủ thú cưng" as Owner
actor "Bác sĩ thú y" as Vet
actor "Lễ tân" as Receptionist
actor "Quản trị viên" as Admin

rectangle "Hệ thống Quản lý Phòng khám Thú y" {
  usecase "UC-12: Xem lịch sử bệnh án thú cưng của bản thân" as UC12
  usecase "UC-13: Tra cứu hồ sơ bệnh án thú cưng tại phòng khám" as UC13
  usecase "UC-14: Cập nhật bảng giá dịch vụ" as UC14
  usecase "UC-15: Xem báo cáo doanh thu và hiệu suất" as UC15
  usecase "Xem ảnh chẩn đoán hình ảnh" as ViewImg
}

Owner -- UC12
Vet -- UC13
Receptionist -- UC13
Admin -- UC14
Admin -- UC15

ViewImg ..> UC12 : <<extend>>
ViewImg ..> UC13 : <<extend>>
@enduml
```

---

## 6. Đặc tả chi tiết 15 Use Case nghiệp vụ cốt lõi

---

### UC-01: Đặt lịch hẹn khám trực tuyến

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-01: Đặt lịch hẹn khám trực tuyến** |
| **Tác nhân chính** | Chủ thú cưng |
| **Tác nhân phụ** | Email Service |
| **Mô tả tóm tắt** | Cho phép Chủ thú cưng tự đặt lịch hẹn khám trực tuyến cho thú cưng của mình vào một khung giờ còn sức chứa; lịch hẹn được tạo ở trạng thái *Chờ xác nhận*. |
| **Sự kiện kích hoạt (Trigger)** | Chủ thú cưng chọn chức năng *Đặt lịch hẹn khám* trên cổng khách hàng. |
| **Điều kiện tiên quyết** | 1. Chủ thú cưng đã đăng nhập với vai trò Chủ thú cưng.<br>2. Chủ thú cưng có ít nhất một thú cưng đang hoạt động.<br>3. Phòng khám có ít nhất một Bác sĩ thú y đang hoạt động. |
| **Hậu điều kiện (Success Guarantee)** | 1. Một lịch hẹn mới kèm mã lịch hẹn được tạo ở trạng thái *Chờ xác nhận* (kênh *Trực tuyến*) và khung giờ đã chọn giảm 1 suất trống.<br>2. Lịch sử trạng thái khởi tạo được ghi nhận.<br>3. Chủ thú cưng nhận được mã lịch hẹn và email xác nhận tiếp nhận (nếu có email). |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu đặt lịch thất bại hoặc bị hủy, không có lịch hẹn mới nào được tạo và sức chứa khung giờ không thay đổi. |
| **Chuỗi sự kiện chính** | 1. Chủ thú cưng chọn chức năng *Đặt lịch hẹn khám*.<br>2. Hệ thống hiển thị danh sách thú cưng thuộc sở hữu của Chủ thú cưng.<br>3. Chủ thú cưng chọn thú cưng và ngày dự kiến khám.<br>4. Hệ thống hiển thị danh sách các khung giờ khám còn trống trong ngày đã chọn (`BR-01`, `BR-02`, `BR-03`).<br>5. Chủ thú cưng chọn một khung giờ, nhập lý do khám và xác nhận đặt lịch.<br>6. Hệ thống kiểm tra quyền sở hữu thú cưng, điều kiện đặt lịch trong ngày và sức chứa còn lại của khung giờ (`BR-03`, `BR-04`).<br>7. Hệ thống ghi nhận lịch hẹn mới kèm mã lịch hẹn ở trạng thái *Chờ xác nhận* và lưu lịch sử trạng thái.<br>8. Hệ thống hiển thị mã lịch hẹn cho Chủ thú cưng và gửi email xác nhận thông qua Email Service. Use Case kết thúc. |
| **Luồng rẽ nhánh** | Không có. |
| **Ngoại lệ** | **4.1 – Ngày hẹn ngoài phạm vi cho phép (`BR-02`):** Hệ thống từ chối tra cứu và thông báo khoảng ngày đặt lịch hợp lệ. Quay lại bước 3 của luồng chính.<br>**6.1 – Thú cưng đã có lịch hẹn hiệu lực trong ngày (`BR-04`):** Hệ thống từ chối tạo lịch và thông báo giới hạn đặt lịch trong ngày. Quay lại bước 3 của luồng chính (hoặc Use Case kết thúc nếu Chủ thú cưng hủy thao tác).<br>**6.2 – Khung giờ đã hết sức chứa (`BR-03`):** Hệ thống từ chối tạo lịch và thông báo khung giờ đã kín. Quay lại bước 4 của luồng chính để chọn khung giờ khác.<br>**6.3 – Hệ thống tạm thời không xác minh được hồ sơ thú cưng hoặc danh sách Bác sĩ:** Hệ thống thông báo gián đoạn và không lưu lịch hẹn. Use Case kết thúc. |
| **Quy tắc nghiệp vụ liên quan** | `BR-01`, `BR-02`, `BR-03`, `BR-04` |

---

### UC-02: Đặt lịch hẹn khám hộ khách hàng

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-02: Đặt lịch hẹn khám hộ khách hàng** |
| **Tác nhân chính** | Lễ tân |
| **Tác nhân phụ** | Chủ thú cưng (Người đặt lịch), Email Service |
| **Mô tả tóm tắt** | Cho phép Lễ tân tra cứu khách hàng và đặt lịch hẹn khám hộ khách tại quầy hoặc qua điện thoại; lịch hẹn được ghi nhận trực tiếp ở trạng thái *Đã xác nhận*. |
| **Sự kiện kích hoạt (Trigger)** | Lễ tân chọn chức năng *Đặt lịch hộ khách hàng*. |
| **Điều kiện tiên quyết** | 1. Lễ tân đã đăng nhập với vai trò Lễ tân.<br>2. Khách hàng và thú cưng đã có hồ sơ đang hoạt động.<br>3. Phòng khám có ít nhất một Bác sĩ thú y đang hoạt động. |
| **Hậu điều kiện (Success Guarantee)** | 1. Một lịch hẹn mới kèm mã lịch hẹn được tạo trực tiếp ở trạng thái *Đã xác nhận* (kênh *Qua điện thoại* hoặc *Tại quầy*) và khung giờ đã chọn giảm 1 suất trống.<br>2. Lịch sử trạng thái khởi tạo được ghi nhận kèm nhân viên thực hiện.<br>3. Chủ thú cưng nhận được thông báo và email xác nhận lịch hẹn (nếu có email). |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu đặt lịch thất bại hoặc bị hủy, không có lịch hẹn mới nào được tạo và sức chứa khung giờ không thay đổi. |
| **Chuỗi sự kiện chính** | 1. Lễ tân chọn chức năng *Đặt lịch hộ khách hàng*.<br>2. Lễ tân tìm kiếm và chọn Chủ thú cưng theo họ tên hoặc số điện thoại.<br>3. Hệ thống xác minh tài khoản khách hàng đang hoạt động và hiển thị danh sách thú cưng của khách hàng.<br>4. Lễ tân chọn thú cưng, chọn kênh đặt lịch (*Qua điện thoại* hoặc *Tại quầy*) và chọn ngày dự kiến khám.<br>5. Hệ thống hiển thị danh sách các khung giờ khám còn trống trong ngày đã chọn (`BR-01`, `BR-02`, `BR-03`).<br>6. Lễ tân chọn một khung giờ, nhập lý do khám và xác nhận đặt lịch.<br>7. Hệ thống kiểm tra tính hợp lệ của thú cưng, điều kiện đặt lịch trong ngày và sức chứa còn lại của khung giờ (`BR-03`, `BR-04`).<br>8. Hệ thống ghi nhận lịch hẹn mới kèm mã lịch hẹn ở trạng thái *Đã xác nhận* và lưu lịch sử trạng thái.<br>9. Hệ thống hiển thị mã lịch hẹn cho Lễ tân và gửi email xác nhận cho Chủ thú cưng thông qua Email Service. Use Case kết thúc. |
| **Luồng rẽ nhánh** | Không có. |
| **Ngoại lệ** | **3.1 – Tài khoản khách hàng không tồn tại hoặc đã bị khóa:** Hệ thống từ chối tiếp tục và thông báo trạng thái tài khoản. Use Case kết thúc.<br>**5.1 – Ngày hẹn ngoài phạm vi cho phép (`BR-02`):** Hệ thống từ chối tra cứu và thông báo khoảng ngày hợp lệ. Quay lại bước 4 của luồng chính.<br>**7.1 – Thú cưng đã có lịch hẹn hiệu lực trong ngày (`BR-04`):** Hệ thống từ chối tạo lịch và thông báo giới hạn đặt lịch trong ngày. Quay lại bước 4 của luồng chính (hoặc Use Case kết thúc nếu Lễ tân hủy thao tác).<br>**7.2 – Khung giờ đã hết sức chứa (`BR-03`):** Hệ thống từ chối tạo lịch và thông báo khung giờ đã kín. Quay lại bước 5 của luồng chính để chọn khung giờ khác. |
| **Quy tắc nghiệp vụ liên quan** | `BR-01`, `BR-02`, `BR-03`, `BR-04` |

---

### UC-03: Duyệt lịch hẹn trực tuyến

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-03: Duyệt lịch hẹn trực tuyến** |
| **Tác nhân chính** | Lễ tân |
| **Tác nhân phụ** | Email Service |
| **Mô tả tóm tắt** | Cho phép Lễ tân xem xét các lịch hẹn đặt trực tuyến đang ở trạng thái *Chờ xác nhận* để xác nhận hoặc từ chối kèm lý do. |
| **Sự kiện kích hoạt (Trigger)** | Lễ tân chọn chức năng *Duyệt lịch hẹn trực tuyến*. |
| **Điều kiện tiên quyết** | 1. Lễ tân đã đăng nhập với vai trò Lễ tân.<br>2. Tồn tại ít nhất một lịch hẹn đang ở trạng thái *Chờ xác nhận*. |
| **Hậu điều kiện (Success Guarantee)** | 1. Lịch hẹn chuyển sang trạng thái *Đã xác nhận* (nếu duyệt) hoặc *Đã hủy* (nếu từ chối, kèm giải phóng 1 suất sức chứa khung giờ).<br>2. Lịch sử thay đổi trạng thái được ghi nhận.<br>3. Chủ thú cưng nhận được thông báo và email kết quả duyệt. |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu thao tác thất bại hoặc bị từ chối, trạng thái lịch hẹn giữ nguyên *Chờ xác nhận* và sức chứa khung giờ không đổi. |
| **Chuỗi sự kiện chính** | 1. Lễ tân chọn chức năng *Duyệt lịch hẹn trực tuyến*.<br>2. Hệ thống hiển thị danh sách lịch hẹn đang *Chờ xác nhận* theo thứ tự thời gian tạo tăng dần.<br>3. Lễ tân chọn một lịch hẹn và chọn chức năng *Xác nhận lịch hẹn*.<br>4. Hệ thống kiểm tra lịch hẹn vẫn đang ở trạng thái *Chờ xác nhận*.<br>5. Hệ thống cập nhật trạng thái lịch hẹn sang *Đã xác nhận* và ghi lịch sử trạng thái.<br>6. Hệ thống thông báo kết quả cho Lễ tân và gửi email xác nhận cho Chủ thú cưng thông qua Email Service. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **3.a – Từ chối lịch hẹn:**<br>1. Tại bước 3, Lễ tân chọn chức năng *Từ chối lịch hẹn* và nhập lý do từ chối bắt buộc.<br>2. Hệ thống kiểm tra lịch hẹn vẫn đang *Chờ xác nhận*, chuyển trạng thái sang *Đã hủy*, ghi lý do vào lịch sử và giải phóng 1 suất sức chứa (`BR-03`).<br>3. Hệ thống gửi thông báo và email kèm lý do từ chối cho Chủ thú cưng. Use Case kết thúc. |
| **Ngoại lệ** | **4.1 – Lịch hẹn không còn ở trạng thái Chờ xác nhận:** Hệ thống từ chối cập nhật và hiển thị trạng thái mới nhất của lịch hẹn. Quay lại bước 2 của luồng chính (hoặc Use Case kết thúc). |
| **Quy tắc nghiệp vụ liên quan** | `BR-03` |

---

### UC-04: Tiếp nhận thú cưng tại quầy

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-04: Tiếp nhận thú cưng tại quầy** |
| **Tác nhân chính** | Lễ tân |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép Lễ tân khởi tạo một đợt khám mới cho thú cưng từ lịch hẹn đã xác nhận hoặc khách vãng lai, đánh dấu cấp cứu (nếu có) và lập tự động hóa đơn phí khám ban đầu. |
| **Sự kiện kích hoạt (Trigger)** | Lễ tân chọn chức năng *Tiếp nhận thú cưng tại quầy*. |
| **Điều kiện tiên quyết** | 1. Lễ tân đã đăng nhập với vai trò Lễ tân.<br>2. Thú cưng đã có hồ sơ trên hệ thống và không có đợt khám nào chưa kết thúc (`BR-06`).<br>3. Dịch vụ khám tổng quát đã có kỳ giá đang hiệu lực. |
| **Hậu điều kiện (Success Guarantee)** | 1. Một đợt khám mới được tạo ở trạng thái *Chờ khám* kèm chỉ định và hóa đơn phí khám *Chờ thanh toán* (`BR-17`).<br>2. Nếu tiếp nhận từ lịch hẹn, lịch hẹn tương ứng chuyển sang *Đã đến khám*.<br>3. Nếu là ca cấp cứu, phiếu xếp hàng ưu tiên cao nhất được phát ngay; nếu là ca thường, đợt khám chờ thu phí khám tại `UC-10` trước khi phát phiếu (`BR-07`, `BR-16`). |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu tiếp nhận thất bại, không có đợt khám hay hóa đơn phí khám nào được tạo và trạng thái lịch hẹn (nếu có) không thay đổi. |
| **Chuỗi sự kiện chính** | 1. Lễ tân chọn chức năng *Tiếp nhận thú cưng tại quầy* và tìm kiếm lịch hẹn đã xác nhận trong ngày.<br>2. Hệ thống hiển thị thông tin lịch hẹn, chủ nuôi và thú cưng tương ứng.<br>3. Lễ tân chọn lịch hẹn, nhập lý do khám, đánh dấu cấp cứu (tùy chọn), chọn Bác sĩ phụ trách (tùy chọn) và xác nhận tiếp nhận.<br>4. Hệ thống kiểm tra tính hợp lệ của lịch hẹn, điều kiện chưa có đợt khám đang mở và trạng thái hoạt động của Bác sĩ được chọn (`BR-05`, `BR-06`, `BR-08`).<br>5. Hệ thống tạo đợt khám mới ở trạng thái *Chờ khám* kèm mã đợt khám và cập nhật lịch hẹn sang *Đã đến khám*.<br>6. Hệ thống tự động lập chỉ định dịch vụ khám và hóa đơn phí khám *Chờ thanh toán* theo bảng giá hiệu lực (`BR-17`).<br>7. Hệ thống hiển thị thông tin đợt khám vừa tạo cho Lễ tân. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **1.a – Tiếp nhận khách vãng lai:**<br>1. Tại bước 1, Lễ tân chọn chế độ *Tiếp nhận khách vãng lai*, tra cứu chủ nuôi và chọn thú cưng.<br>2. Hệ thống bỏ qua bước kiểm tra lịch hẹn. Đi tiếp đến bước 3 của luồng chính.<br>**3.a – Tiếp nhận ca cấp cứu (`BR-07`, `BR-16`):**<br>1. Tại bước 3, Lễ tân đánh dấu đợt khám là *Cấp cứu*.<br>2. Ngay sau bước 7, hệ thống tự động phát phiếu xếp hàng mức ưu tiên cao nhất mà không chờ nộp phí khám trước. Use Case kết thúc.<br>**7.a – Hủy tiếp nhận đợt khám khi đang chờ khám (`BR-18`, `BR-19`):**<br>1. Lễ tân chọn chức năng *Hủy tiếp nhận* cho đợt khám đang *Chờ khám* và nhập lý do bắt buộc.<br>2. Hệ thống chuyển đợt khám sang *Đã hủy*, hủy phiếu xếp hàng (nếu có), hủy dịch vụ khám và xử lý hóa đơn phí khám theo quy tắc hoàn tiền (`BR-18`, `BR-19`). Use Case kết thúc. |
| **Ngoại lệ** | **4.1 – Thú cưng đang có đợt khám chưa kết thúc (`BR-06`):** Hệ thống từ chối tiếp nhận và thông báo thú cưng đang có đợt khám chưa hoàn tất. Use Case kết thúc.<br>**4.2 – Lịch hẹn không hợp lệ để tiếp nhận (`BR-05`):** Hệ thống từ chối và thông báo lý do (nếu lịch đã chuyển *Vắng mặt* có thể tiếp nhận theo luồng `1.a`). Quay lại bước 1 của luồng chính (hoặc Use Case kết thúc).<br>**4.3 – Bác sĩ được chọn không còn hoạt động (`BR-08`):** Hệ thống từ chối tiếp nhận và thông báo tài khoản Bác sĩ không khả dụng. Quay lại bước 3 của luồng chính để chọn Bác sĩ khác hoặc để trống. |
| **Quy tắc nghiệp vụ liên quan** | `BR-05`, `BR-06`, `BR-07`, `BR-08`, `BR-16`, `BR-17`, `BR-18`, `BR-19` |

---

### UC-05: Phân công bác sĩ phụ trách ca khám

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-05: Phân công bác sĩ phụ trách ca khám** |
| **Tác nhân chính** | Lễ tân |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép Lễ tân theo dõi danh sách ca chờ phân công và hàng đợi từng Bác sĩ để gán, chuyển đổi hoặc gỡ phân công Bác sĩ phụ trách cho các đợt khám đang chờ khám. |
| **Sự kiện kích hoạt (Trigger)** | Lễ tân chọn chức năng *Điều phối hàng đợi và phân công bác sĩ*. |
| **Điều kiện tiên quyết** | 1. Lễ tân đã đăng nhập với vai trò Lễ tân.<br>2. Có ít nhất một đợt khám ở trạng thái *Chờ khám* và một Bác sĩ thú y đang hoạt động. |
| **Hậu điều kiện (Success Guarantee)** | 1. Đợt khám được gán, chuyển sang hoặc gỡ khỏi Bác sĩ phụ trách.<br>2. Phiếu xếp hàng (nếu đã phát) được chuyển sang hàng đợi của Bác sĩ được chọn hoặc về danh sách chờ phân công với nguyên số phiếu và thứ tự ưu tiên (`BR-07`). |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu phân công thất bại, thông tin Bác sĩ phụ trách và vị trí phiếu xếp hàng giữ nguyên như trước. |
| **Chuỗi sự kiện chính** | 1. Lễ tân chọn chức năng *Điều phối hàng đợi và phân công bác sĩ*.<br>2. Hệ thống hiển thị danh sách ca chờ phân công, danh sách chờ thu phí khám và hàng đợi từng Bác sĩ đang hoạt động kèm số phòng và gợi ý Bác sĩ ít người chờ nhất (`BR-07`).<br>3. Lễ tân chọn một đợt khám *Chờ khám*, chọn Bác sĩ phụ trách và xác nhận phân công.<br>4. Hệ thống kiểm tra đợt khám vẫn đang *Chờ khám* và tài khoản Bác sĩ đang hoạt động (`BR-08`).<br>5. Hệ thống cập nhật Bác sĩ phụ trách cho đợt khám và di chuyển phiếu xếp hàng (nếu có) sang hàng đợi của Bác sĩ đó, giữ nguyên số phiếu và thứ tự ưu tiên (`BR-07`).<br>6. Hệ thống thông báo thành công và cập nhật lại bảng điều phối. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **3.a – Chuyển ca sang Bác sĩ khác:** Tại bước 3, Lễ tân chọn đợt khám *Chờ khám* đã có Bác sĩ (không áp dụng cho ca đã có kết quả cận lâm sàng) và chọn Bác sĩ mới. Đi tiếp đến bước 4 của luồng chính.<br>**3.b – Gỡ phân công Bác sĩ:**<br>1. Tại bước 3, Lễ tân chọn chức năng *Gỡ phân công* cho một đợt khám *Chờ khám* (không áp dụng cho ca đã có kết quả cận lâm sàng).<br>2. Hệ thống xóa Bác sĩ phụ trách, đưa phiếu xếp hàng (nếu có) về danh sách chờ phân công với nguyên thứ tự và cập nhật bảng điều phối. Use Case kết thúc. |
| **Ngoại lệ** | **4.1 – Đợt khám đã được Bác sĩ bắt đầu khám:** Hệ thống từ chối thay đổi phân công và thông báo ca khám đã bắt đầu. Quay lại bước 2 của luồng chính (hoặc Use Case kết thúc).<br>**4.2 – Bác sĩ được chọn không còn hoạt động (`BR-08`):** Hệ thống từ chối phân công và thông báo trạng thái tài khoản Bác sĩ. Quay lại bước 3 của luồng chính để chọn Bác sĩ khác. |
| **Quy tắc nghiệp vụ liên quan** | `BR-07`, `BR-08` |

---

### UC-06: Khám lâm sàng sơ bộ và chỉ định dịch vụ

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-06: Khám lâm sàng sơ bộ và chỉ định dịch vụ** |
| **Tác nhân chính** | Bác sĩ thú y |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép Bác sĩ thú y gọi bệnh nhân từ hàng đợi riêng, bắt đầu khám lâm sàng giai đoạn 1, ghi nhận sinh hiệu, hồ sơ khám sơ bộ và chỉ định dịch vụ cận lâm sàng hoặc dịch vụ tại phòng. |
| **Sự kiện kích hoạt (Trigger)** | Bác sĩ thú y chọn chức năng *Hàng đợi khám bệnh* để gọi phiếu và bắt đầu khám. |
| **Điều kiện tiên quyết** | 1. Bác sĩ thú y đã đăng nhập và hiện không có đợt khám nào đang khám (`BR-09`).<br>2. Có ít nhất một phiếu *Chờ khám* trong hàng đợi riêng của Bác sĩ. |
| **Hậu điều kiện (Success Guarantee)** | 1. Đợt khám đã ghi nhận ít nhất một lần đo sinh hiệu (gồm cân nặng, thân nhiệt) và hồ sơ khám sơ bộ.<br>2. Mỗi dịch vụ được chỉ định đều có hóa đơn dịch vụ *Chờ thanh toán* tương ứng (`BR-17`).<br>3. Nếu có chỉ định cận lâm sàng: đợt khám chuyển sang *Chờ kết quả*, Bác sĩ trở về *Sẵn sàng* (ca cấp cứu phát phiếu phòng ngay, ca thường chờ thu tiền tại `UC-10` theo `BR-16`).<br>4. Nếu không cần cận lâm sàng: đợt khám giữ trạng thái *Đang khám* để chuyển tiếp sang `UC-09`. |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu lưu chỉ định hoặc chuyển trạng thái thất bại, trạng thái đợt khám và danh sách hóa đơn dịch vụ không bị sai lệch. |
| **Chuỗi sự kiện chính** | 1. Bác sĩ thú y chọn chức năng *Hàng đợi khám bệnh* và chọn chức năng *Gọi lượt* cho một phiếu.<br>2. Hệ thống kiểm tra Bác sĩ không bận ca khác (`BR-09`), ghi nhận lượt gọi và gửi thông báo gọi số kèm số phòng tới Chủ thú cưng.<br>3. Bác sĩ chọn chức năng *Bắt đầu khám* cho phiếu đã gọi.<br>4. Hệ thống chuyển đợt khám sang *Đang khám*, khởi tạo hồ sơ khám và chuyển trạng thái Bác sĩ sang *Bận* (`BR-09`, `BR-11`).<br>5. Bác sĩ nhập dấu hiệu sinh tồn, bệnh sử, kết quả khám lâm sàng và chẩn đoán sơ bộ.<br>6. Hệ thống lưu bản ghi sinh hiệu độc lập và cập nhật hồ sơ khám.<br>7. Bác sĩ chọn chức năng *Chỉ định cận lâm sàng*, chọn các dịch vụ cần thiết từ danh mục và xác nhận chỉ định (`BR-11`).<br>8. Hệ thống kiểm tra điều kiện đủ cân nặng, thân nhiệt và không còn dịch vụ tại phòng đang mở.<br>9. Hệ thống tạo các chỉ định dịch vụ cùng hóa đơn dịch vụ *Chờ thanh toán* tương ứng (`BR-17`), chuyển đợt khám sang *Chờ kết quả* và giải phóng Bác sĩ về *Sẵn sàng*. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **1.a – Khách vắng mặt khi gọi số:** Tại bước 2, Bác sĩ chọn gọi phiếu khác trong hàng đợi; phiếu vắng giữ nguyên trạng thái và vị trí ưu tiên. Quay lại bước 1 của luồng chính.<br>**5.a – Hủy đợt khám tại giai đoạn 1 (`BR-18`, `BR-19`):**<br>1. Khi chưa có dịch vụ tại phòng nào hoàn tất, Bác sĩ chọn chức năng *Hủy đợt khám* và nhập lý do bắt buộc.<br>2. Hệ thống hủy các dịch vụ chưa hoàn tất và hóa đơn chưa thu (phí khám đã nộp không hoàn), chuyển đợt khám sang *Đã hủy* và giải phóng Bác sĩ về *Sẵn sàng*. Use Case kết thúc.<br>**7.a – Ca không cần cận lâm sàng / thực hiện dịch vụ tại phòng (`BR-16`, `BR-18`):**<br>1. Tại bước 7, Bác sĩ không chỉ định cận lâm sàng; nếu có chỉ định dịch vụ tại phòng thì hệ thống lập chỉ định và hóa đơn *Chờ thanh toán* (nếu hủy dịch vụ chưa làm thì hóa đơn hủy theo).<br>2. Bác sĩ xác nhận hoàn thành dịch vụ tại phòng; đợt khám giữ trạng thái *Đang khám* để tiếp tục kết luận và chốt ca tại `UC-09`. Use Case kết thúc. |
| **Ngoại lệ** | **2.1 – Bác sĩ đang khám một ca khác (`BR-09`):** Hệ thống từ chối gọi phiếu hoặc bắt đầu khám và thông báo Bác sĩ đang bận. Use Case kết thúc.<br>**8.1 – Thiếu sinh hiệu tối thiểu (cân nặng, thân nhiệt):** Hệ thống từ chối chỉ định cận lâm sàng và thông báo cần bổ sung sinh hiệu. Quay lại bước 5 của luồng chính.<br>**8.2 – Còn dịch vụ tại phòng chưa xử lý:** Hệ thống từ chối chuyển sang *Chờ kết quả* và thông báo cần hoàn tất hoặc hủy dịch vụ tại phòng. Quay lại bước 7 của luồng chính.<br>**8.3 – Dịch vụ đã ngừng cung cấp hoặc chưa có giá hiệu lực:** Hệ thống từ chối lưu và thông báo dịch vụ không khả dụng. Quay lại bước 7 của luồng chính để chọn lại. |
| **Quy tắc nghiệp vụ liên quan** | `BR-09`, `BR-11`, `BR-16`, `BR-17`, `BR-18`, `BR-19` |

---

### UC-07: Thực hiện xét nghiệm và trả kết quả

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-07: Thực hiện xét nghiệm và trả kết quả** |
| **Tác nhân chính** | Kỹ thuật viên Xét nghiệm |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép KTV Xét nghiệm gọi phiếu trong hàng đợi phòng Xét nghiệm, xác nhận lấy mẫu, nhập kết quả các chỉ số xét nghiệm và hoàn tất dịch vụ. |
| **Sự kiện kích hoạt (Trigger)** | KTV Xét nghiệm chọn chức năng *Hàng đợi phòng Xét nghiệm* để gọi phiếu và xử lý xét nghiệm. |
| **Điều kiện tiên quyết** | 1. KTV Xét nghiệm đã đăng nhập với vai trò KTV Xét nghiệm (`BR-11`).<br>2. Đợt khám đang ở trạng thái *Chờ kết quả* và đã có phiếu xếp hàng phòng Xét nghiệm (`BR-16`). |
| **Hậu điều kiện (Success Guarantee)** | 1. Kết quả đo đầy đủ các chỉ số xét nghiệm được lưu cố định kèm khoảng tham chiếu theo loài thú cưng (`BR-13`).<br>2. Dịch vụ xét nghiệm chuyển sang *Đã hoàn thành* (phiếu kết thúc khi mọi dịch vụ trong phiếu đã xong hoặc hủy).<br>3. Nếu toàn bộ dịch vụ cận lâm sàng của đợt khám đã xong hoặc hủy, đợt khám chuyển sang *Đã có kết quả* và hệ thống phát phiếu ưu tiên vào hàng đợi của Bác sĩ phụ trách (`BR-16`). |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu lưu kết quả thất bại, trạng thái dịch vụ, phiếu xếp hàng và đợt khám giữ nguyên. |
| **Chuỗi sự kiện chính** | 1. KTV Xét nghiệm chọn chức năng *Hàng đợi phòng Xét nghiệm* và chọn chức năng *Gọi lượt* cho một phiếu.<br>2. Hệ thống ghi nhận lượt gọi và gửi thông báo gọi số kèm số phòng tới Chủ thú cưng.<br>3. KTV Xét nghiệm chọn chức năng *Bắt đầu thực hiện* cho phiếu đã gọi.<br>4. Hệ thống chuyển phiếu sang *Đang phục vụ* và chuyển các chỉ định xét nghiệm trong phiếu sang *Đang thực hiện* (`BR-10`).<br>5. KTV Xét nghiệm chọn chức năng *Xác nhận đã lấy mẫu*.<br>6. Hệ thống ghi nhận mốc *Đã lấy mẫu* và cập nhật trạng thái sẵn sàng liên phòng cho phòng CĐHA (nếu có chỉ định song song).<br>7. KTV Xét nghiệm chọn chức năng *Nhập kết quả xét nghiệm*.<br>8. Hệ thống hiển thị danh sách các chỉ số thuộc gói xét nghiệm kèm đơn vị đo và khoảng tham chiếu theo loài (`BR-12`).<br>9. KTV Xét nghiệm nhập giá trị đo cho đầy đủ các chỉ số, ghi chú (tùy chọn) và xác nhận hoàn tất.<br>10. Hệ thống lưu kết quả kèm khoảng tham chiếu cố định (`BR-13`), chuyển dịch vụ sang *Đã hoàn thành*, đóng phiếu (nếu xong hết) và tự động chuyển đợt khám sang *Đã có kết quả* kèm phát phiếu ưu tiên cho Bác sĩ nếu mọi dịch vụ cận lâm sàng đã hoàn tất (`BR-16`). Use Case kết thúc. |
| **Luồng rẽ nhánh** | **1.a – Khách vắng mặt khi gọi số:** Tại bước 2, KTV Xét nghiệm chọn gọi phiếu khác; phiếu vắng giữ nguyên vị trí ưu tiên. Quay lại bước 1 của luồng chính.<br>**3.a – Hủy dịch vụ xét nghiệm chưa hoàn tất (`BR-18`, `BR-19`):**<br>1. KTV Xét nghiệm chọn chức năng *Hủy dịch vụ* và nhập lý do (*Phòng khám không thực hiện được* hoặc *Khách tự hủy*).<br>2. Hệ thống chuyển dịch vụ sang *Đã hủy*, cập nhật hóa đơn theo quy tắc hủy và hoàn tiền (`BR-18`, `BR-19`), đồng thời kiểm tra điều kiện chuyển đợt khám sang *Đã có kết quả* như bước 10. Use Case kết thúc. |
| **Ngoại lệ** | **4.1 – Phiếu đã được KTV khác bắt đầu:** Hệ thống từ chối bắt đầu trùng và tải lại danh sách hàng đợi. Quay lại bước 1 của luồng chính.<br>**9.1 – Thiếu chỉ số bắt buộc hoặc giá trị không hợp lệ:** Hệ thống từ chối lưu và thông báo các chỉ số cần bổ sung. Quay lại bước 9 của luồng chính.<br>**10.1 – Chưa cấu hình khoảng tham chiếu cho loài thú cưng (`BR-12`):** Hệ thống từ chối hoàn tất và thông báo thiếu cấu hình tham chiếu. Use Case kết thúc. |
| **Quy tắc nghiệp vụ liên quan** | `BR-10`, `BR-11`, `BR-12`, `BR-13`, `BR-16`, `BR-18`, `BR-19` |

---

### UC-08: Thực hiện chẩn đoán hình ảnh và trả kết quả

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-08: Thực hiện chẩn đoán hình ảnh và trả kết quả** |
| **Tác nhân chính** | Kỹ thuật viên Chẩn đoán hình ảnh |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép KTV Chẩn đoán hình ảnh gọi phiếu trong hàng đợi phòng CĐHA, theo dõi trạng thái liên phòng, tải lên tệp ảnh y khoa cùng mô tả, kết luận và hoàn tất dịch vụ. |
| **Sự kiện kích hoạt (Trigger)** | KTV Chẩn đoán hình ảnh chọn chức năng *Hàng đợi phòng CĐHA* để gọi phiếu và xử lý dịch vụ CĐHA. |
| **Điều kiện tiên quyết** | 1. KTV Chẩn đoán hình ảnh đã đăng nhập với vai trò KTV CĐHA (`BR-11`).<br>2. Đợt khám đang ở trạng thái *Chờ kết quả* và đã có phiếu xếp hàng phòng CĐHA (`BR-16`). |
| **Hậu điều kiện (Success Guarantee)** | 1. Kết quả CĐHA (mô tả, kết luận) và danh sách tệp ảnh đính kèm hợp lệ được lưu trữ an toàn (`BR-14`).<br>2. Dịch vụ CĐHA chuyển sang *Đã hoàn thành* (phiếu kết thúc khi mọi dịch vụ trong phiếu đã xong hoặc hủy).<br>3. Nếu toàn bộ dịch vụ cận lâm sàng của đợt khám đã xong hoặc hủy, đợt khám chuyển sang *Đã có kết quả* và hệ thống phát phiếu ưu tiên vào hàng đợi của Bác sĩ phụ trách (`BR-16`). |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu tải tệp hoặc lưu kết quả thất bại, không có bản ghi kết quả dở dang nào được lưu và trạng thái dịch vụ giữ nguyên. |
| **Chuỗi sự kiện chính** | 1. KTV CĐHA chọn chức năng *Hàng đợi phòng CĐHA*.<br>2. Hệ thống hiển thị danh sách phiếu chờ theo thứ tự ưu tiên kèm trạng thái liên phòng (nếu thú cưng làm song song Xét nghiệm).<br>3. KTV CĐHA chọn chức năng *Gọi lượt* cho một phiếu.<br>4. Hệ thống ghi nhận lượt gọi và gửi thông báo gọi số kèm số phòng tới Chủ thú cưng.<br>5. KTV CĐHA chọn chức năng *Bắt đầu thực hiện* cho phiếu đã gọi.<br>6. Hệ thống chuyển phiếu sang *Đang phục vụ* và chuyển các chỉ định CĐHA trong phiếu sang *Đang thực hiện* (`BR-10`).<br>7. KTV CĐHA nhập mô tả hình thái, kết luận chẩn đoán, đính kèm tệp ảnh y khoa và xác nhận hoàn tất (`BR-14`).<br>8. Hệ thống kiểm tra tính hợp lệ của tệp ảnh (`BR-14`), lưu tệp ảnh và kết quả CĐHA, chuyển dịch vụ sang *Đã hoàn thành* và tự động chuyển đợt khám sang *Đã có kết quả* kèm phát phiếu ưu tiên cho Bác sĩ nếu mọi dịch vụ cận lâm sàng đã hoàn tất (`BR-16`). Use Case kết thúc. |
| **Luồng rẽ nhánh** | **2.a – Khách vắng mặt hoặc thú cưng đang lấy mẫu bên phòng Xét nghiệm:** Tại bước 2, KTV CĐHA chọn gọi phiếu khác; phiếu chưa sẵn sàng giữ nguyên vị trí ưu tiên. Đi tiếp đến bước 3 của luồng chính.<br>**5.a – Hủy dịch vụ CĐHA chưa hoàn tất (`BR-18`, `BR-19`):**<br>1. KTV CĐHA chọn chức năng *Hủy dịch vụ* kèm lý do (*Phòng khám không thực hiện được* hoặc *Khách tự hủy*).<br>2. Hệ thống chuyển dịch vụ sang *Đã hủy*, xử lý hóa đơn theo quy tắc hủy và hoàn tiền (`BR-18`, `BR-19`), đồng thời kiểm tra điều kiện chuyển đợt khám sang *Đã có kết quả* như bước 8. Use Case kết thúc. |
| **Ngoại lệ** | **6.1 – Phiếu đã được KTV khác bắt đầu:** Hệ thống từ chối bắt đầu trùng và tải lại danh sách hàng đợi. Quay lại bước 2 của luồng chính.<br>**8.1 – Tệp ảnh vi phạm quy định số lượng, định dạng hoặc dung lượng (`BR-14`):** Hệ thống từ chối lưu và thông báo lý do lỗi tệp. Quay lại bước 7 của luồng chính để chọn lại tệp hợp lệ. |
| **Quy tắc nghiệp vụ liên quan** | `BR-10`, `BR-11`, `BR-14`, `BR-16`, `BR-18`, `BR-19` |

---

### UC-09: Hội chẩn kết quả, kê đơn và chốt đợt khám

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-09: Hội chẩn kết quả, kê đơn và chốt đợt khám** |
| **Tác nhân chính** | Bác sĩ thú y |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép Bác sĩ thú y gọi ca đã có kết quả cận lâm sàng vào khám giai đoạn 2 (hoặc tiếp tục ca không cần cận lâm sàng), ghi chẩn đoán xác định, kê đơn thuốc và chốt đợt khám chuyển sang chờ thanh toán. |
| **Sự kiện kích hoạt (Trigger)** | Bác sĩ thú y chọn chức năng *Khám giai đoạn 2* cho ca đã có kết quả (hoặc chọn chức năng *Kết luận và chốt ca* đối với ca đang khám). |
| **Điều kiện tiên quyết** | 1. Bác sĩ thú y đã đăng nhập và là Bác sĩ phụ trách của đợt khám (`BR-11`, `BR-15`).<br>2. Đợt khám đang ở trạng thái *Đã có kết quả* (và Bác sĩ không bận ca khác theo `BR-09`) hoặc đang *Đang khám* (nối tiếp từ `UC-06`). |
| **Hậu điều kiện (Success Guarantee)** | 1. Hồ sơ khám được cập nhật chẩn đoán xác định, phác đồ điều trị, lời dặn và ngày tái khám (nếu có).<br>2. Đơn thuốc điện tử (nếu có) được lưu tách biệt và hệ thống tự động tạo hóa đơn thuốc nháp *Chờ thanh toán* để xử lý tại `UC-11`.<br>3. Đợt khám chuyển sang *Chờ thanh toán*, hồ sơ khám và đơn thuốc bị khóa chỉnh sửa (`BR-15`), Bác sĩ trở về *Sẵn sàng*. |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu chốt đợt khám thất bại, đợt khám giữ nguyên trạng thái *Đang khám* và chưa phát sinh hóa đơn thuốc nháp. |
| **Chuỗi sự kiện chính** | 1. Bác sĩ thú y chọn phiếu ưu tiên của đợt khám *Đã có kết quả* và chọn chức năng *Bắt đầu khám giai đoạn 2*.<br>2. Hệ thống chuyển đợt khám về *Đang khám*, chuyển Bác sĩ sang *Bận* và hiển thị bệnh án tổng hợp (sinh hiệu, kết quả xét nghiệm, kết quả và ảnh CĐHA).<br>3. Bác sĩ nhập chẩn đoán xác định, phác đồ điều trị, lời dặn và ngày hẹn tái khám (tùy chọn), sau đó xác nhận lưu.<br>4. Hệ thống lưu cập nhật hồ sơ khám.<br>5. Bác sĩ chọn chức năng *Kê đơn thuốc*, chọn thuốc đang kinh doanh, nhập số lượng, liều dùng và hướng dẫn, sau đó xác nhận lưu đơn.<br>6. Hệ thống đối chiếu tồn kho và tiền sử dị ứng (cảnh báo nếu vượt tồn kho hoặc trùng dị ứng theo `BR-25`, không chặn lưu) và lưu đơn thuốc.<br>7. Bác sĩ chọn chức năng *Chốt đợt khám*.<br>8. Hệ thống kiểm tra đã có chẩn đoán, đủ sinh hiệu cơ bản và không còn dịch vụ tại phòng đang mở.<br>9. Hệ thống chuyển đợt khám sang *Chờ thanh toán*, khóa hồ sơ và đơn thuốc (`BR-15`), giải phóng Bác sĩ về *Sẵn sàng* và tự động tạo hóa đơn thuốc nháp nếu có đơn thuốc. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **1.a – Ca không qua cận lâm sàng:** Nối tiếp từ `UC-06` khi đợt khám đang *Đang khám*, Bác sĩ bỏ qua bước 1 và bước 2. Đi tiếp đến bước 3 của luồng chính.<br>**1.b – Đóng ca khi khách bỏ về (`BR-18`, `BR-19`, `BR-20`, `BR-21`):**<br>1. Khi đợt khám đang *Chờ kết quả* hoặc *Đã có kết quả* và không có dịch vụ cận lâm sàng đang làm dở, Bác sĩ chọn chức năng *Đóng ca diện khách bỏ về*.<br>2. Hệ thống hủy phiếu chờ và dịch vụ chưa làm, giữ hóa đơn dịch vụ đã làm nhưng chưa thu làm công nợ và chuyển đợt khám sang *Đã hoàn thành* (`BR-20`, `BR-21`). Use Case kết thúc.<br>**3.a – Chỉ định thêm dịch vụ tại phòng ở giai đoạn 2:** Tại bước 3, Bác sĩ chỉ định và xác nhận hoàn thành dịch vụ tại phòng. Đi tiếp đến bước 5 của luồng chính.<br>**5.a – Ca không cần kê đơn thuốc:** Tại bước 5, Bác sĩ bỏ qua chức năng *Kê đơn thuốc*. Đi tiếp đến bước 7 của luồng chính.<br>**9.a – Mở lại hồ sơ khi đợt khám đang Chờ thanh toán:**<br>1. Bác sĩ phụ trách chọn chức năng *Mở lại hồ sơ* và nhập lý do bắt buộc.<br>2. Hệ thống kiểm tra điều kiện mở lại, chuyển đợt khám về *Đang khám* và ghi lịch sử. Đi tiếp đến bước 3 của luồng chính. |
| **Ngoại lệ** | **6.1 – Thuốc kê đã ngừng kinh doanh:** Hệ thống từ chối lưu dòng thuốc và thông báo thuốc không khả dụng. Quay lại bước 5 của luồng chính.<br>**8.1 – Thiếu chẩn đoán, sinh hiệu cơ bản hoặc còn dịch vụ tại phòng chưa xong:** Hệ thống từ chối chốt ca và liệt kê điều kiện còn thiếu. Quay lại bước 3 của luồng chính để bổ sung. |
| **Quy tắc nghiệp vụ liên quan** | `BR-09`, `BR-11`, `BR-15`, `BR-18`, `BR-19`, `BR-20`, `BR-21`, `BR-25` |

---

### UC-10: Thu tiền hóa đơn dịch vụ

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-10: Thu tiền hóa đơn dịch vụ** |
| **Tác nhân chính** | Lễ tân |
| **Tác nhân phụ** | Chủ thú cưng (Người thanh toán), Email Service |
| **Mô tả tóm tắt** | Cho phép Lễ tân xem danh sách hóa đơn dịch vụ đang chờ thu của đợt khám, áp dụng giảm giá (nếu có) và xác nhận thanh toán để phát phiếu xếp hàng hoặc hoàn tất đợt khám. |
| **Sự kiện kích hoạt (Trigger)** | Lễ tân chọn chức năng *Thu tiền hóa đơn dịch vụ*. |
| **Điều kiện tiên quyết** | 1. Lễ tân đã đăng nhập với vai trò Lễ tân.<br>2. Đợt khám có ít nhất một hóa đơn dịch vụ *Chờ thanh toán* (hoặc đang *Chờ thanh toán* và mọi hóa đơn đã thu trước cần xác nhận hoàn tất ca). |
| **Hậu điều kiện (Success Guarantee)** | 1. Các hóa đơn dịch vụ được chọn chuyển sang *Đã thanh toán*, ghi nhận nhân viên thu và thời điểm thanh toán.<br>2. Hóa đơn thuộc nhóm thu trước được tự động phát phiếu vào hàng đợi phòng tương ứng (`BR-10`, `BR-16`).<br>3. Nếu đợt khám đang *Chờ thanh toán* và không còn hóa đơn dịch vụ nào chờ thu, đợt khám chuyển sang *Đã hoàn thành* (`BR-20`), cập nhật báo cáo và gửi thông báo/email cho Chủ thú cưng. |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu xác nhận thanh toán thất bại, trạng thái hóa đơn, đợt khám và hàng đợi không thay đổi. |
| **Chuỗi sự kiện chính** | 1. Lễ tân chọn chức năng *Thu tiền hóa đơn dịch vụ* và chọn đợt khám cần thu tiền.<br>2. Hệ thống hiển thị bảng kê các hóa đơn dịch vụ của đợt khám kèm đơn giá, thuế suất đã chốt, giảm giá và số tiền phải trả (`BR-17`).<br>3. Lễ tân nhập số tiền giảm giá cho từng hóa đơn được ưu đãi (tùy chọn).<br>4. Hệ thống kiểm tra tính hợp lệ của mức giảm giá (`BR-26`) và cập nhật lại số tiền cần thu.<br>5. Lễ tân chọn các hóa đơn cần thu và chọn chức năng *Xác nhận thanh toán*.<br>6. Hệ thống kiểm tra các hóa đơn vẫn đang *Chờ thanh toán* và chuyển trạng thái sang *Đã thanh toán*.<br>7. Hệ thống tự động phát phiếu xếp hàng (nếu thu dịch vụ nhóm thu trước theo `BR-16`) hoặc chuyển đợt khám sang *Đã hoàn thành* nếu đã đủ điều kiện (`BR-20`).<br>8. Hệ thống cung cấp bản in phiếu thu, cập nhật số liệu báo cáo và gửi email thông báo hoàn tất cho Chủ thú cưng thông qua Email Service (nếu đợt khám đã hoàn thành). Use Case kết thúc. |
| **Luồng rẽ nhánh** | **1.a – Thu công nợ của đợt khám đã đóng (`BR-21`):** Lễ tân chọn đợt khám đã *Đã hoàn thành* còn hóa đơn *Chờ thanh toán*; sau khi thu, trạng thái đợt khám giữ nguyên *Đã hoàn thành*. Đi tiếp đến bước 2 của luồng chính.<br>**5.a – Xác nhận hoàn tất ca không phát sinh thu thêm (`BR-20`):** Khi đợt khám đang *Chờ thanh toán* nhưng mọi hóa đơn đã thanh toán từ trước, Lễ tân chọn chức năng *Xác nhận hoàn tất ca*. Đi tiếp đến bước 7 của luồng chính. |
| **Ngoại lệ** | **4.1 – Số tiền giảm giá không hợp lệ (`BR-26`):** Hệ thống từ chối áp dụng và thông báo mức giảm vượt giới hạn. Quay lại bước 3 của luồng chính.<br>**6.1 – Hóa đơn đã được thanh toán bởi thao tác khác:** Hệ thống từ chối thu trùng và tải lại bảng kê mới nhất. Quay lại bước 2 của luồng chính (hoặc Use Case kết thúc). |
| **Quy tắc nghiệp vụ liên quan** | `BR-10`, `BR-16`, `BR-17`, `BR-20`, `BR-21`, `BR-26` |

---

### UC-11: Bán thuốc theo đơn và trừ tồn kho

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-11: Bán thuốc theo đơn và trừ tồn kho** |
| **Tác nhân chính** | Lễ tân |
| **Tác nhân phụ** | Chủ thú cưng (Người mua thuốc), Email Service |
| **Mô tả tóm tắt** | Cho phép Lễ tân điều chỉnh hóa đơn thuốc nháp theo nhu cầu thực mua của khách hàng, xác nhận thanh toán kèm trừ tồn kho hoặc hủy hóa đơn nháp nếu khách mua thuốc bên ngoài. |
| **Sự kiện kích hoạt (Trigger)** | Lễ tân chọn chức năng *Bán thuốc theo đơn* trên một đợt khám có hóa đơn thuốc nháp. |
| **Điều kiện tiên quyết** | 1. Lễ tân đã đăng nhập với vai trò Lễ tân.<br>2. Đợt khám có đơn thuốc đã chốt và hóa đơn thuốc nháp đang ở trạng thái *Chờ thanh toán*. |
| **Hậu điều kiện (Success Guarantee)** | 1. Hóa đơn thuốc chuyển sang *Đã thanh toán* với đơn giá và thuế suất chốt tại thời điểm thanh toán (`BR-22`).<br>2. Tồn kho từng loại thuốc đã bán được trừ tương ứng và ghi nhận xuất bán đồng thời (`BR-23`).<br>3. Số liệu doanh thu được cập nhật; Chủ thú cưng nhận thông báo/email phiếu thu; Quản trị viên nhận cảnh báo nếu thuốc chạm ngưỡng tồn kho thấp. Trạng thái đợt khám không đổi (`BR-20`). |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu thanh toán thất bại (kể cả thiếu tồn kho), tồn kho giữ nguyên và hóa đơn thuốc giữ nguyên trạng thái *Chờ thanh toán*. |
| **Chuỗi sự kiện chính** | 1. Lễ tân chọn chức năng *Bán thuốc theo đơn* của đợt khám.<br>2. Hệ thống hiển thị chi tiết hóa đơn thuốc nháp gồm số lượng kê tham khảo, số lượng mua mặc định, đơn giá tạm tính và tồn kho hiện tại (`BR-22`).<br>3. Lễ tân điều chỉnh số lượng mua, bỏ dòng thuốc khách không mua (giữ lại ít nhất một dòng), nhập giảm giá (tùy chọn) và chọn lưu nháp.<br>4. Hệ thống kiểm tra số lượng không vượt tồn kho (`BR-24`), mức giảm giá hợp lệ (`BR-26`), lưu hóa đơn nháp và tính lại tổng tiền.<br>5. Lễ tân chọn chức năng *Xác nhận thanh toán và xuất thuốc*.<br>6. Hệ thống kiểm tra hóa đơn còn *Chờ thanh toán*, chốt đơn giá/thuế suất hiệu lực (`BR-22`) và kiểm tra tồn kho đủ tại thời điểm bán (`BR-24`).<br>7. Hệ thống chuyển hóa đơn sang *Đã thanh toán*, trừ tồn kho thuốc và ghi nhận xuất bán đồng thời (`BR-23`).<br>8. Hệ thống cập nhật báo cáo doanh thu, cảnh báo tồn kho thấp (nếu có), cung cấp bản in hóa đơn thuốc và gửi email phiếu thu cho Chủ thú cưng thông qua Email Service. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **3.a – Khách chọn mua thuốc ngoài phòng khám:**<br>1. Tại bước 3, Lễ tân chọn chức năng *Hủy hóa đơn thuốc nháp*.<br>2. Hệ thống chuyển hóa đơn sang *Đã hủy* (không trừ tồn kho, không lập lại hóa đơn) và cung cấp bản in đơn thuốc cho khách. Use Case kết thúc. |
| **Ngoại lệ** | **4.1 – Số lượng mua vượt tồn kho (`BR-24`):** Hệ thống từ chối lưu và thông báo tồn kho còn lại. Quay lại bước 3 của luồng chính.<br>**4.2 – Giảm giá vượt giới hạn (`BR-26`):** Hệ thống từ chối lưu và thông báo lỗi giảm giá. Quay lại bước 3 của luồng chính.<br>**4.3 – Xóa hết các dòng thuốc trên hóa đơn nháp:** Hệ thống từ chối lưu và thông báo cần giữ ít nhất một dòng (hoặc hủy hóa đơn theo luồng `3.a`). Quay lại bước 3 của luồng chính.<br>**6.1 – Tồn kho không đủ tại thời điểm xác nhận bán (`BR-24`):** Hệ thống từ chối thanh toán, không trừ kho và thông báo thuốc thiếu. Quay lại bước 3 của luồng chính để điều chỉnh (hoặc chuyển luồng `3.a`).<br>**6.2 – Hóa đơn thuốc đã được xác nhận hoặc hủy trước đó:** Hệ thống từ chối xử lý và hiển thị trạng thái mới nhất của hóa đơn. Use Case kết thúc. |
| **Quy tắc nghiệp vụ liên quan** | `BR-20`, `BR-22`, `BR-23`, `BR-24`, `BR-26` |

---

### UC-12: Xem lịch sử bệnh án thú cưng của bản thân

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-12: Xem lịch sử bệnh án thú cưng của bản thân** |
| **Tác nhân chính** | Chủ thú cưng |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép Chủ thú cưng xem lịch sử các đợt khám đã hoàn thành và chi tiết bệnh án điện tử của những thú cưng thuộc quyền sở hữu của mình. |
| **Sự kiện kích hoạt (Trigger)** | Chủ thú cưng chọn chức năng *Lịch sử bệnh án* trên cổng khách hàng. |
| **Điều kiện tiên quyết** | 1. Chủ thú cưng đã đăng nhập với vai trò Chủ thú cưng.<br>2. Chủ thú cưng có ít nhất một thú cưng thuộc quyền sở hữu. |
| **Hậu điều kiện (Success Guarantee)** | Lịch sử các đợt khám đã hoàn thành và chi tiết bệnh án được hiển thị ở chế độ chỉ đọc; dữ liệu bệnh án không thay đổi. |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu tra cứu thất bại hoặc không đúng quyền sở hữu, không có dữ liệu thú cưng của khách hàng khác được hiển thị. |
| **Chuỗi sự kiện chính** | 1. Chủ thú cưng chọn chức năng *Lịch sử bệnh án* và chọn một thú cưng của mình.<br>2. Hệ thống xác thực quyền sở hữu và hiển thị danh sách các đợt khám *Đã hoàn thành* của thú cưng theo thời gian giảm dần.<br>3. Chủ thú cưng chọn một đợt khám để xem chi tiết.<br>4. Hệ thống hiển thị chi tiết bệnh án gồm sinh hiệu, chẩn đoán, dịch vụ đã làm, kết quả xét nghiệm kèm nhãn đánh giá (`BR-13`), kết luận CĐHA, đơn thuốc và lời dặn.<br>5. Chủ thú cưng chọn chức năng *Xem ảnh chẩn đoán hình ảnh* trên một tệp đính kèm (tùy chọn).<br>6. Hệ thống kiểm tra quyền sở hữu, cấp quyền truy cập tạm thời và hiển thị tệp ảnh. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **5.a – Đợt khám không có ảnh CĐHA hoặc Chủ thú cưng không xem ảnh:** Chủ thú cưng kết thúc sau khi xem chi tiết bệnh án tại bước 4. Use Case kết thúc. |
| **Ngoại lệ** | **2.1 – Thú cưng không thuộc quyền sở hữu:** Hệ thống từ chối truy cập và thông báo không tìm thấy thú cưng phù hợp. Use Case kết thúc.<br>**6.1 – Phiên truy cập tệp ảnh đã hết hạn:** Hệ thống thông báo liên kết xem ảnh đã hết hạn. Quay lại bước 5 của luồng chính để mở lại ảnh (hoặc Use Case kết thúc). |
| **Quy tắc nghiệp vụ liên quan** | `BR-13` |

---

### UC-13: Tra cứu hồ sơ bệnh án thú cưng tại phòng khám

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-13: Tra cứu hồ sơ bệnh án thú cưng tại phòng khám** |
| **Tác nhân chính** | Bác sĩ thú y, Lễ tân |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép Bác sĩ thú y hoặc Lễ tân tìm kiếm bất kỳ thú cưng nào để xem toàn bộ lịch sử đợt khám trọn đời (mọi trạng thái) phục vụ khám chữa bệnh và hỗ trợ khách hàng. |
| **Sự kiện kích hoạt (Trigger)** | Bác sĩ thú y hoặc Lễ tân chọn chức năng *Tra cứu hồ sơ bệnh án*. |
| **Điều kiện tiên quyết** | 1. Tác nhân đã đăng nhập với vai trò Bác sĩ thú y hoặc Lễ tân.<br>2. Thú cưng cần tra cứu tồn tại trên hệ thống. |
| **Hậu điều kiện (Success Guarantee)** | Toàn bộ lịch sử đợt khám và chi tiết bệnh án của thú cưng được hiển thị ở chế độ chỉ đọc; dữ liệu bệnh án không thay đổi. |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu tra cứu thất bại, dữ liệu bệnh án trong hệ thống không bị thay đổi. |
| **Chuỗi sự kiện chính** | 1. Bác sĩ thú y hoặc Lễ tân chọn chức năng *Tra cứu hồ sơ bệnh án*, tìm kiếm theo tên, mã thú cưng hoặc số điện thoại chủ nuôi và chọn thú cưng tương ứng.<br>2. Hệ thống xác thực quyền nhân sự và hiển thị toàn bộ danh sách các đợt khám của thú cưng (mọi trạng thái) theo thời gian giảm dần kèm thông tin Bác sĩ phụ trách.<br>3. Nhân sự chọn một đợt khám để xem chi tiết.<br>4. Hệ thống hiển thị chi tiết bệnh án gồm sinh hiệu, bệnh sử, chẩn đoán, dịch vụ đã làm, kết quả xét nghiệm kèm nhãn đánh giá (`BR-13`), kết luận CĐHA, đơn thuốc và lời dặn.<br>5. Nhân sự chọn chức năng *Xem ảnh chẩn đoán hình ảnh* trên một tệp đính kèm (tùy chọn).<br>6. Hệ thống cấp quyền truy cập tạm thời và hiển thị tệp ảnh. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **5.a – Đợt khám không có ảnh CĐHA hoặc nhân sự không xem ảnh:** Nhân sự kết thúc sau khi xem chi tiết bệnh án tại bước 4. Use Case kết thúc. |
| **Ngoại lệ** | **2.1 – Không tìm thấy thú cưng phù hợp:** Hệ thống thông báo danh sách trống. Quay lại bước 1 của luồng chính để nhập từ khóa khác (hoặc Use Case kết thúc).<br>**6.1 – Phiên truy cập tệp ảnh đã hết hạn:** Hệ thống thông báo liên kết xem ảnh đã hết hạn. Quay lại bước 5 của luồng chính để mở lại ảnh (hoặc Use Case kết thúc). |
| **Quy tắc nghiệp vụ liên quan** | `BR-13` |

---

### UC-14: Cập nhật bảng giá dịch vụ

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-14: Cập nhật bảng giá dịch vụ** |
| **Tác nhân chính** | Quản trị viên |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép Quản trị viên xem lịch sử giá và thiết lập đơn giá cùng thuế suất VAT mới cho một dịch vụ theo mốc hiệu lực mà không làm thay đổi lịch sử giá cũ và hóa đơn đã lập. |
| **Sự kiện kích hoạt (Trigger)** | Quản trị viên chọn chức năng *Cập nhật bảng giá dịch vụ*. |
| **Điều kiện tiên quyết** | 1. Quản trị viên đã đăng nhập với vai trò Quản trị viên.<br>2. Dịch vụ tồn tại trong hệ thống và đã có kỳ giá đang mở. |
| **Hậu điều kiện (Success Guarantee)** | 1. Kỳ giá đang mở được đóng lại và kỳ giá mới được tạo theo đúng quy tắc bảng giá có lịch sử (`BR-28`).<br>2. Các chỉ định từ thời điểm hiệu lực trở đi áp dụng giá mới; các hóa đơn đã lập trước đó giữ nguyên giá đã chốt (`BR-17`). |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu dữ liệu không hợp lệ hoặc cập nhật thất bại, bảng giá hiện tại giữ nguyên không thay đổi. |
| **Chuỗi sự kiện chính** | 1. Quản trị viên chọn chức năng *Cập nhật bảng giá dịch vụ* và chọn một dịch vụ cần điều chỉnh.<br>2. Hệ thống hiển thị thông tin dịch vụ và toàn bộ lịch sử các kỳ giá.<br>3. Quản trị viên chọn chức năng *Thiết lập giá mới*, nhập đơn giá mới, thuế suất VAT, thời điểm hiệu lực, lý do (tùy chọn) và xác nhận lưu.<br>4. Hệ thống kiểm tra đơn giá không âm, thuế suất VAT hợp lệ (0%–100%) và mốc hiệu lực phù hợp với lịch sử giá (`BR-27`).<br>5. Hệ thống đóng kỳ giá đang mở và thêm kỳ giá mới kèm người thực hiện (`BR-28`).<br>6. Hệ thống thông báo cập nhật thành công và hiển thị lại lịch sử giá mới nhất. Use Case kết thúc. |
| **Luồng rẽ nhánh** | Không có. |
| **Ngoại lệ** | **4.1 – Thời điểm hiệu lực hoặc giá trị nhập không hợp lệ (`BR-27`):** Hệ thống từ chối lưu và thông báo lỗi tương ứng. Quay lại bước 3 của luồng chính để nhập lại.<br>**5.1 – Xung đột mốc hiệu lực do cập nhật đồng thời:** Hệ thống từ chối lưu và thông báo xung đột dữ liệu. Quay lại bước 2 của luồng chính để xem lại lịch sử giá mới nhất (hoặc Use Case kết thúc). |
| **Quy tắc nghiệp vụ liên quan** | `BR-17`, `BR-27`, `BR-28` |

---

### UC-15: Xem báo cáo doanh thu và hiệu suất

| Mục | Nội dung |
| :--- | :--- |
| **Mã & Tên Use Case** | **UC-15: Xem báo cáo doanh thu và hiệu suất** |
| **Tác nhân chính** | Quản trị viên |
| **Tác nhân phụ** | Không có |
| **Mô tả tóm tắt** | Cho phép Quản trị viên xem các báo cáo tổng hợp về doanh thu (dịch vụ, thuốc, hoàn tiền), hiệu suất làm việc của từng Bác sĩ, tổng hợp lượt khám và tình hình đặt lịch theo khoảng thời gian. |
| **Sự kiện kích hoạt (Trigger)** | Quản trị viên chọn chức năng *Báo cáo doanh thu và hiệu suất*. |
| **Điều kiện tiên quyết** | Quản trị viên đã đăng nhập với vai trò Quản trị viên. |
| **Hậu điều kiện (Success Guarantee)** | Các số liệu thống kê phù hợp với khoảng thời gian và tiêu chí chọn được hiển thị chính xác ở chế độ chỉ đọc; trường hợp đồng bộ lại thì dữ liệu báo cáo được cập nhật lại khớp với nghiệp vụ nguồn. |
| **Bảo đảm tối thiểu (Minimal Guarantee)** | Nếu tra cứu hoặc đồng bộ thất bại, dữ liệu báo cáo hiện có được giữ nguyên không bị mất. |
| **Chuỗi sự kiện chính** | 1. Quản trị viên chọn chức năng *Báo cáo doanh thu và hiệu suất*, chọn khoảng thời gian thống kê và xác nhận xem báo cáo (`BR-29`).<br>2. Hệ thống kiểm tra tính hợp lệ của khoảng thời gian (`BR-29`).<br>3. Hệ thống hiển thị báo cáo doanh thu theo ngày, tách bạch doanh thu dịch vụ và doanh thu thuốc (đã trừ giảm giá và hoàn tiền).<br>4. Quản trị viên chọn góc nhìn phân tích chi tiết (theo nhóm dịch vụ/thuốc, hiệu suất Bác sĩ, tổng hợp lượt khám hoặc thống kê đặt lịch).<br>5. Hệ thống hiển thị bảng số liệu chi tiết tương ứng với góc nhìn đã chọn. Use Case kết thúc. |
| **Luồng rẽ nhánh** | **1.a – Đồng bộ lại số liệu báo cáo:**<br>1. Tại bước 1, Quản trị viên chọn chức năng *Đồng bộ lại số liệu báo cáo* và chọn số ngày gần nhất cần cập nhật lại.<br>2. Hệ thống kiểm tra không có tiến trình đồng bộ nào đang chạy, tính toán lại số liệu báo cáo từ dữ liệu nghiệp vụ nguồn trong khoảng ngày đã chọn (giữ nguyên dữ liệu cũ hơn) và thông báo kết quả. Đi tiếp đến bước 2 của luồng chính (hoặc Use Case kết thúc). |
| **Ngoại lệ** | **2.1 – Khoảng thời gian không hợp lệ (`BR-29`):** Hệ thống từ chối tra cứu và thông báo phạm vi ngày hợp lệ. Quay lại bước 1 của luồng chính để chọn lại. |
| **Quy tắc nghiệp vụ liên quan** | `BR-29` |
