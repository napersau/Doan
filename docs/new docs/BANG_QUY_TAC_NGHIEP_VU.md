# BẢNG QUY TẮC NGHIỆP VỤ (BUSINESS RULES)
## HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y (VETERINARY CLINIC MANAGEMENT SYSTEM)

> **Phạm vi tài liệu:** Tổng hợp **29 quy tắc nghiệp vụ cốt lõi, 100% nguyên tử (`BR-01` – `BR-29`)** phân theo **6 nhóm nghiệp vụ**, nêu rõ chủ thể có quyền, nguồn dữ liệu chuẩn, ngưỡng định lượng và tiêu chí kiểm chứng Đúng/Sai, truy vết 2 chiều với **15 Use Case cốt lõi (`UC-01` – `UC-15`)** trong [DAC_TA_USE_CASE_COT_LOI.md](DAC_TA_USE_CASE_COT_LOI.md) cùng các Use Case phụ trợ trong [DAC_TA_USE_CASE_PHU_TRO.md](DAC_TA_USE_CASE_PHU_TRO.md).

---

### Nhóm 1: Đặt lịch hẹn (`BR-01` – `BR-05`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-01** | Khung giờ khám trong ngày | Một ngày làm việc phải gồm đúng 14 khung giờ khám dài 30 phút (buổi sáng từ 08:00 đến 11:30 và buổi chiều từ 13:30 đến 17:00). | `UC-01`, `UC-02` |
| **BR-02** | Thời hạn đặt lịch trước | Ngày hẹn khám phải lớn hơn hoặc bằng ngày hiện tại và nhỏ hơn hoặc bằng ngày hiện tại cộng 60 ngày (không cho phép đặt ngày trong quá khứ). | `UC-01`, `UC-02` |
| **BR-03** | Sức chứa khung giờ đặt lịch | Sức chứa tối đa của mỗi khung giờ đặt lịch hẹn phải bằng số lượng Bác sĩ thú y đang hoạt động nhân 2 (khi số lịch hiệu lực bằng sức chứa thì không cho đặt thêm; quy tắc này chỉ áp dụng cho đặt lịch hẹn, không giới hạn việc tiếp nhận khách vãng lai trực tiếp tại quầy). | `UC-01`, `UC-02`, `UC-03` |
| **BR-04** | Giới hạn lịch hẹn theo ngày | Mỗi thú cưng chỉ được phép có tối đa 1 lịch hẹn còn hiệu lực trong cùng một ngày. | `UC-01`, `UC-02` |
| **BR-05** | Tự động đánh dấu vắng mặt | Nếu thời điểm hiện tại vượt quá giờ bắt đầu khung hẹn dự kiến hơn 30 phút mà khách chưa đến tiếp nhận thì lịch hẹn *Đã xác nhận* phải tự động chuyển sang trạng thái *Vắng mặt*. | `UC-04`, `UC-P12` |

---

### Nhóm 2: Tiếp nhận & Hàng đợi (`BR-06` – `BR-10`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-06** | Giới hạn đợt khám đồng thời | Tại một thời điểm, mỗi thú cưng chỉ được phép có tối đa 1 đợt khám chưa kết thúc. | `UC-04` |
| **BR-07** | Thứ tự ưu tiên hàng đợi | Mọi hàng đợi phải sắp xếp theo 3 bậc ưu tiên giảm dần: bậc 1 là ca *Cấp cứu*, bậc 2 là ca *Đã có kết quả cận lâm sàng*, bậc 3 là các ca thường; trong cùng một bậc ưu tiên, phiếu xếp theo thời điểm phát phiếu tăng dần. | `UC-04`, `UC-05`, `UC-P13` |
| **BR-08** | Phân công Bác sĩ đang hoạt động | Chỉ Lễ tân được phép phân công hoặc chuyển ca cho tài khoản thỏa đồng thời 3 điều kiện: có vai trò Bác sĩ thú y, đang ở trạng thái hoạt động tại thời điểm phân công và đợt khám đang ở trạng thái *Chờ khám*. | `UC-04`, `UC-05` |
| **BR-09** | Một bác sĩ khám một ca | Mỗi Bác sĩ thú y chỉ được phép khám tối đa 1 ca tại một thời điểm và chỉ được gọi ca mới khi không có ca nào đang khám. | `UC-06`, `UC-09` |
| **BR-10** | Gộp phiếu cận lâm sàng cùng phòng | Tại phòng Xét nghiệm và phòng Chẩn đoán hình ảnh, mọi dịch vụ cùng phòng thuộc cùng một đợt khám phải được gộp chung vào duy nhất 1 phiếu xếp hàng. | `UC-07`, `UC-08`, `UC-10` |

---

### Nhóm 3: Khám lâm sàng & Cận lâm sàng (`BR-11` – `BR-15`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-11** | Phân quyền ghi dữ liệu chuyên môn | Chỉ Bác sĩ thú y được phép ghi hồ sơ khám, chỉ định dịch vụ, chẩn đoán và kê đơn; chỉ KTV Xét nghiệm được nhập kết quả xét nghiệm; chỉ KTV Chẩn đoán hình ảnh được tải ảnh và nhập kết luận chẩn đoán hình ảnh. | `UC-06`, `UC-07`, `UC-08`, `UC-09` |
| **BR-12** | Nguồn & cấu hình khoảng tham chiếu theo loài | Khoảng tham chiếu sinh lý cho từng cặp *(Chỉ số xét nghiệm, Loài thú cưng)* phải lấy theo tài liệu chuẩn chuyên môn thú y và thông số hiệu chuẩn máy xét nghiệm tại phòng khám (được bộ phận chuyên môn phê duyệt), do Quản trị viên nhập cấu hình với ngưỡng dưới `≥ 0` và ngưỡng trên `≥ ngưỡng dưới`; nếu chưa có cấu hình cho loài của thú cưng thì hệ thống phải từ chối hoàn tất kết quả xét nghiệm. | `UC-07`, `UC-P09` |
| **BR-13** | Lưu cố định & đánh giá kết quả xét nghiệm | Khi trả kết quả xét nghiệm, hệ thống phải lưu cố định cặp ngưỡng `(min, max)` của loài tại thời điểm thực hiện và gán nhãn định lượng: giá trị đo `< min` là *Thấp*, `min ≤ giá trị đo ≤ max` là *Bình thường*, và giá trị đo `> max` là *Cao*. | `UC-07`, `UC-12`, `UC-13` |
| **BR-14** | Giới hạn tệp ảnh chẩn đoán hình ảnh | Mỗi kết quả chẩn đoán hình ảnh phải đính kèm từ 1 đến 10 tệp ảnh thuộc định dạng JPEG, PNG hoặc DICOM với dung lượng mỗi tệp nhỏ hơn hoặc bằng 20MB và tổng dung lượng nhỏ hơn hoặc bằng 60MB. | `UC-08` |
| **BR-15** | Điều kiện chốt ca & khóa hồ sơ | Bác sĩ phụ trách chỉ được chốt đợt khám khi thỏa đồng thời 3 điều kiện: đã có chẩn đoán xác định không rỗng, đã ghi ít nhất 1 lần đo sinh hiệu có cân nặng `> 0` và thân nhiệt `> 0`, và số dịch vụ tại phòng chưa xử lý `= 0`; sau khi chốt, mọi thao tác chỉnh sửa trực tiếp hồ sơ khám và đơn thuốc phải bị từ chối. | `UC-09` |

---

### Nhóm 4: Tài chính, Thanh toán & Hoàn tiền (`BR-16` – `BR-21`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-16** | Thu tiền trước – xếp hàng sau | Dịch vụ thuộc nhóm được Quản trị viên cấu hình *Thu tiền trước* (Khám lâm sàng, Xét nghiệm, Chẩn đoán hình ảnh) chỉ được phát phiếu vào hàng đợi khi hóa đơn tương ứng đạt trạng thái *Đã thanh toán*, ngoại trừ ca *Cấp cứu* được phát phiếu ngay và ca *Đã có kết quả* được phát phiếu ưu tiên không thu thêm phí. | `UC-04`, `UC-06`, `UC-07`, `UC-08`, `UC-10`, `UC-P08` |
| **BR-17** | Chốt đơn giá dịch vụ lúc chỉ định | Hóa đơn dịch vụ phải chốt đơn giá và thuế suất từ đúng 1 kỳ giá hiệu lực do Quản trị viên thiết lập (`thời điểm bắt đầu ≤ thời điểm chỉ định < thời điểm kết thúc`; riêng phí khám lấy tại thời điểm tiếp nhận) và tính thành tiền `= đơn giá × số lượng × (1 + thuế suất VAT) − giảm giá`. | `UC-04`, `UC-06`, `UC-10`, `UC-14` |
| **BR-18** | Hủy dịch vụ kéo theo hủy hóa đơn | Nếu hủy một dịch vụ chỉ định chưa thu tiền thì hóa đơn dịch vụ tương ứng phải tự động chuyển sang *Đã hủy* đồng thời (không cho phép hủy riêng lẻ hóa đơn dịch vụ). | `UC-04`, `UC-06`, `UC-07`, `UC-08`, `UC-09` |
| **BR-19** | Chính sách hoàn tiền dịch vụ | Hóa đơn dịch vụ chỉ được phép chuyển sang *Đã hoàn tiền* khi thỏa đồng thời 3 điều kiện: thuộc nhóm Xét nghiệm hoặc Chẩn đoán hình ảnh, đang ở trạng thái *Đã thanh toán*, và lý do hủy là *Phòng khám không thực hiện được*; mọi trường hợp khác (phí khám đã nộp, khách tự hủy hoặc tự bỏ về) phải từ chối hoàn tiền. | `UC-04`, `UC-06`, `UC-07`, `UC-08`, `UC-09` |
| **BR-20** | Điều kiện hoàn thành đợt khám | Đợt khám phải chuyển sang *Đã hoàn thành* khi mọi hóa đơn dịch vụ đều ở trạng thái *Đã thanh toán*, *Đã hủy* hoặc *Đã hoàn tiền*, độc lập với việc khách có mua thuốc hay không. | `UC-09`, `UC-10`, `UC-11` |
| **BR-21** | Ghi nhận công nợ khi khách bỏ về | Nếu khách tự bỏ về giữa chừng và đợt khám được đóng lại thì mọi hóa đơn của dịch vụ đã thực hiện nhưng chưa thu tiền phải được giữ lại ở trạng thái *Chờ thanh toán* làm công nợ. | `UC-09`, `UC-10` |

---

### Nhóm 5: Kho dược & Bán thuốc theo đơn (`BR-22` – `BR-26`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-22** | Chốt đơn giá thuốc lúc thanh toán | Hóa đơn thuốc nháp chỉ hiển thị giá tạm tính và phải chốt đơn giá, thuế suất lần cuối theo kỳ giá hiệu lực do Quản trị viên thiết lập tại đúng thời điểm xác nhận thanh toán, với thành tiền `= đơn giá × số lượng bán × (1 + thuế suất VAT) − giảm giá`. | `UC-11`, `UC-P10` |
| **BR-23** | Trừ tồn kho đồng thời lúc thanh toán thuốc | Tồn kho thuốc chỉ được phép bị trừ đồng thời tại thời điểm hóa đơn thuốc được xác nhận chuyển sang *Đã thanh toán*. | `UC-11`, `UC-P11` |
| **BR-24** | Không bán vượt quá tồn kho hiện tại | Tại thời điểm xác nhận thanh toán hóa đơn thuốc, số lượng bán của từng loại thuốc phải lớn hơn 0 và nhỏ hơn hoặc bằng số lượng tồn kho hiện tại. | `UC-11`, `UC-P11` |
| **BR-25** | Cảnh báo vượt tồn kho khi kê đơn | Khi Bác sĩ thú y kê đơn thuốc có số lượng lớn hơn tồn kho hiện tại, hệ thống phải hiển thị cảnh báo nhưng không được chặn thao tác lưu đơn thuốc. | `UC-09` |
| **BR-26** | Giới hạn giảm giá hóa đơn | Số tiền giảm giá áp dụng trên mỗi hóa đơn dịch vụ hoặc hóa đơn thuốc phải lớn hơn hoặc bằng 0 và nhỏ hơn hoặc bằng tổng giá trị trước giảm của chính hóa đơn đó. | `UC-10`, `UC-11` |

---

### Nhóm 6: Bảng giá lịch sử & Báo cáo (`BR-27` – `BR-29`)

| Mã BR | Tên quy tắc | Nội dung quy tắc nghiệp vụ | UC áp dụng |
| :---: | :--- | :--- | :--- |
| **BR-27** | Quyền & điều kiện thiết lập bảng giá | Bảng giá dịch vụ và thuốc được ban hành theo quyết định giá nội bộ của phòng khám và quy định thuế GTGT (VAT) hiện hành, chỉ Quản trị viên được phép thiết lập trên hệ thống với điều kiện bắt buộc: đơn giá `≥ 0`, thuế suất VAT từ `0%` đến `100%` (tối đa 2 chữ số thập phân) và thời điểm bắt đầu hiệu lực mới phải lớn hơn (`>`) thời điểm bắt đầu kỳ giá đang mở (bỏ trống thì áp dụng ngay). | `UC-14`, `UC-P10` |
| **BR-28** | Cơ chế lịch sử bảng giá hiệu lực | Tại mỗi thời điểm, mỗi dịch vụ hoặc thuốc chỉ được phép có đúng 1 kỳ giá hiệu lực; khi cập nhật giá mới, hệ thống phải đóng kỳ giá đang mở bằng cách gán thời điểm kết thúc bằng thời điểm bắt đầu kỳ giá mới và không được phép sửa số tiền hay xóa các kỳ giá cũ. | `UC-14`, `UC-P10` |
| **BR-29** | Phạm vi thời gian tra cứu báo cáo | Khoảng thời gian tra cứu báo cáo phải thỏa mãn ngày bắt đầu nhỏ hơn hoặc bằng ngày kết thúc và tổng số ngày nhỏ hơn hoặc bằng 366 ngày (nếu không nhập thì mặc định 30 ngày gần nhất). | `UC-15` |
