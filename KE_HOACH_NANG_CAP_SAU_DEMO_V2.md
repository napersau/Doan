# Kế hoạch nâng cấp sau buổi demo (bản 2, đã đối chiếu mã nguồn)

> Ngày lập: 13/12/2026. Bản này sửa lại `KE_HOACH_NANG_CAP_SAU_DEMO.md` sau khi đối chiếu từng mục với mã nguồn thật (BE `vetclinic-backend/`, FE `fe/src`).
> Làm trên nhánh `develop`, mỗi hạng mục một commit. Không sửa `docs/` cho tới khi nhóm duyệt mục 7.

## 0. Góp ý của GVHD và cách đáp ứng

| # | Góp ý | Hạng mục |
|---|---|---|
| 1 | Kiểm tra mọi form nhập liệu đã có validation chưa | Mục 2 |
| 2 | In đơn thuốc đặt ở phần Bác sĩ; hóa đơn thuốc format xấu, cần mẫu chuẩn | Mục 3 |
| 3 | Mục cho Lễ tân, Bác sĩ biết đã xử lý bao nhiêu ca, có lọc, danh sách | Mục 4 |
| 4 | Xuất số liệu cho Lễ tân, Bác sĩ | Mục 4 (CSV) |
| 5 | Trang Admin còn thiếu gì so với hệ thống thực tế | Mục 5 |
| 6 | Thay đổi nhưng báo cáo sửa ít nhất, nhất là sơ đồ tuần tự | Mục 7 |

**Kết luận ngắn cho câu hỏi 6:** làm được. Mọi hạng mục dưới đây chỉ ĐỌC qua các API đã có (hoặc thêm tham số lọc tùy chọn vào một API đã có). Không có lời gọi ghi mới, không có sự kiện mới, không đổi bảng, nên **15 sơ đồ tuần tự, ERD, class diagram, state machine giữ nguyên**. Phần báo cáo phải bổ sung là vài dòng FR, vài use case phụ trợ (nhóm phụ trợ không có sơ đồ tuần tự) và ảnh chụp màn hình (chi tiết ở mục 7).

---

## 1. Những điểm bản kế hoạch cũ cần sửa

Bản cũ có vài chỗ lệch với backend; làm theo nguyên văn sẽ tạo lỗi hoặc FE/BE nói hai kiểu khác nhau.

| Bản cũ ghi | Thực tế trong mã | Sửa thành |
|---|---|---|
| Mật khẩu `≥ 6` ký tự | Backend: `^(?=.*[A-Za-z])(?=.*\d).{8,72}$` (`ValidationPatterns.PASSWORD`) | Giữ quy tắc 8–72, có chữ và số. Hạ xuống 6 là làm yếu bảo mật và FE sẽ cho qua mật khẩu mà BE từ chối |
| SĐT `/^0[35789]\d{8}$/` | Backend: `^0\d{9}$` | Giữ `^0\d{9}$` (hoặc siết cả hai phía, xem câu hỏi Q2 ở cuối) |
| Cân nặng 0.1–200 kg, nhịp tim 20–300, nhịp thở 5–150 | `VitalSignsRequest`: cân nặng 0.1–150, thân nhiệt 30–45, nhịp tim 10–400, nhịp thở 5–200, BCS 1–9, CRT 0–10 | FE dùng đúng các ngưỡng của BE |
| Tổng ảnh CĐHA ≤ 60 MB | BE đã có `max-request-size: 60MB`, `max-file-size: 20MB` | Đúng, chỉ thêm kiểm tra ở FE cho khớp |
| "Ca đã xử lý" tìm theo mã ca, thú cưng, chủ nuôi, SĐT | `GET /clinical/pet-visits` chỉ có `status` (1 giá trị), `date` (1 ngày), `doctorId`, `petId`, `keyword` (**chỉ khớp mã ca**), `size ≤ 100`; kết quả **không có** tên / SĐT chủ nuôi | Chọn phương án A hoặc B ở mục 4 |
| Công nợ "dùng API báo cáo hiện có" | reporting-service không có API công nợ. Công nợ nằm ở `GET /clinical/pet-visits/with-debt` (RECEPTIONIST, ADMIN) | Dùng `with-debt` + `GET /pet-visits/{id}/service-invoices` để lấy số tiền |
| Hóa đơn thuốc in "nhân viên thu ngân" | `MedicineInvoiceResponse` chỉ có `cashierId` (UUID) | In họ tên người đang đăng nhập khi in tại quầy; in lại sau thì để dòng ký tên trống |
| Viết test bằng "Node.js" | FE đã có Jest qua CRA (36 test) | Viết test `*.test.js` chạy bằng `CI=true npm test` |

---

## 2. Validation cho toàn bộ form (góp ý 1)

### 2.1. Hiện trạng (đã rà khi đọc mã)

Nhiều form ĐÃ có kiểm tra phía FE, nên việc cần làm là **rà theo bảng, lấp chỗ trống và thống nhất cách hiện lỗi**, không viết lại.

| Form | Đã có | Còn thiếu |
|---|---|---|
| `Auth/RegisterPage` | mật khẩu, xác nhận mật khẩu | lỗi theo từng trường (đang gom về 1 dòng); SĐT dùng `pattern="0[0-9 ]{9,12}"` lỏng hơn BE |
| `Auth/LoginPage` | bắt buộc nhập | bỏ `minLength="6"` (đăng nhập không cần áp quy tắc mật khẩu) |
| `Customer/ProfilePage`, `Admin/UsersPage` | họ tên, SĐT, mật khẩu, số phòng, hồ sơ CCHN | định dạng email |
| `shared/PetFormDialog` | (rà lại) | **ô "Cân nặng" gửi `weight` nhưng `CreatePetRequest`/`UpdatePetRequest` không có trường này nên giá trị bị bỏ qua**: đổi thành ô chỉ đọc "cân nặng lần đo gần nhất" hoặc bỏ ô; ngày sinh không ở tương lai (BE đã có `@PastOrPresent`) |
| `shared/CustomerFormDialog`, `shared/AppointmentDialogs` | (rà lại) | thống nhất theo `validation.js` |
| `Veterinarian/VisitPage`: StartExam | cân nặng > 0 | ngưỡng thân nhiệt 30–45, cân nặng ≤ 150 |
| `Veterinarian/VisitPage`: VitalsTab | chỉ kiểm tra "nhập ít nhất một chỉ số" | toàn bộ ngưỡng sinh hiệu như bảng mục 1 |
| `Veterinarian/VisitPage`: đơn thuốc | thuốc trùng, liều, tần suất | số lượng nguyên 1–10.000, số ngày 1–365, tối đa 20 dòng (khớp `PrescriptionItemRequest`) |
| `Veterinarian/VisitPage`: kết luận | chẩn đoán xác định bắt buộc | ngày tái khám không ở quá khứ |
| `Paraclinic/EntryPage`: XN | giá trị ≥ 0 | BE bắt **nhập đủ mọi chỉ số của gói**, FE đang chỉ đòi "ít nhất một": đánh dấu ô bắt buộc và kiểm tra đủ trước khi gửi |
| `Paraclinic/EntryPage`: CĐHA | ≤ 10 tệp, ≤ 20 MB/tệp, đuôi tệp | tổng ≤ 60 MB |
| `shared/MedicineSale` | số lượng nguyên ≥ 0, không vượt tồn | giảm giá ≥ 0 và ≤ tổng tiền thuốc |
| `Admin/MedicinesPage` | phần lớn trường | ngưỡng cảnh báo tồn ≥ 0, tồn ban đầu nguyên ≥ 0, hàm lượng hoạt chất ≥ 0 |
| `Admin/ServicesPage` | phần lớn trường | thời gian dự kiến 1–600 phút |
| `Reception/InvoiceDetailPage`, `Admin/LabConfigPage`, `Admin/ReportsPage`, `Admin/SpeciesPage`, các dialog lý do | đủ | không |

### 2.2. Việc làm

- **[NEW] `fe/src/lib/validation.js`:** gom các quy tắc đang chép lặp ở 4+ file (`PASSWORD_RULE`, regex SĐT) và thêm: email, khoảng số, số nguyên dương, ngày không ở tương lai / quá khứ, tệp (số tệp, từng tệp, tổng). **Mọi ngưỡng lấy theo DTO backend** (ghi tên DTO trong chú thích để sau này đổi một chỗ).
- **[MODIFY]** các form trong bảng: lỗi hiện ngay dưới trường qua `Field error={errors.x}` (component đã có sẵn), không gom thành một thông báo chung.
- **[BE, tùy chọn, nhỏ]:**
  - thêm message tiếng Việt cho `PrescriptionItemRequest` (đang dùng `@Min(1)`, `@NotBlank` không có message, người dùng sẽ thấy câu mặc định tiếng Anh);
  - thêm `@FutureOrPresent` cho `CloseVisitRequest.followUpDate`.
  
  Chỉ là annotation trên DTO, không đổi API hay sơ đồ.
- **[TEST]** `fe/src/lib/validation.test.js`.

---

## 3. In đơn thuốc ở phần Bác sĩ + mẫu in chuẩn (góp ý 2)

### 3.1. Căn cứ "chuẩn"

- **Đơn thuốc thú y:** mẫu đơn quy định tại Thông tư 12/2020/TT-BNNPTNT (Phụ lục VII, Mẫu 1: kê đơn điều trị và điều trị dự phòng cho động vật), một số phụ lục đã được Thông tư 13/2022/TT-BNNPTNT thay thế. Thông tư 12/2020 cũng quy định đơn lập 3 bản: cơ sở khám chữa bệnh, chủ nuôi, nơi bán thuốc.
  - **Việc cần làm trước khi code:** tải phụ lục chính thức (vbpl.vn / Công báo) để khớp từng ô; mình chưa xem được nội dung chi tiết của mẫu.
- **Hóa đơn thuốc:** hóa đơn GTGT / hóa đơn điện tử hợp lệ cần mã số thuế, ký hiệu mẫu, đăng ký với cơ quan thuế. Quy định này cũng vừa thay đổi trong năm 2026. Hệ thống đồ án **không** phát hành hóa đơn thuế, nên mẫu in đặt tên **"HÓA ĐƠN BÁN LẺ / PHIẾU THANH TOÁN TIỀN THUỐC"** và ghi chú "Chứng từ nội bộ, không thay thế hóa đơn GTGT". Tích hợp hóa đơn điện tử đưa vào "Hướng phát triển" của báo cáo.

### 3.2. Dữ liệu có sẵn (không cần API mới)

| Mẫu in | Nguồn dữ liệu |
|---|---|
| Đơn thuốc | `GET /pet-visits/{id}/prescription/print` (đã cho VETERINARIAN): mã ca, tên thú cưng, chủ nuôi, bác sĩ, ngày kê, dòng thuốc (tên, đơn vị, SL, liều, tần suất, số ngày, hướng dẫn), lời dặn. Bổ sung từ `GET /pet-visits/{id}` (loài, cân nặng lần đo gần nhất, chẩn đoán xác định, ngày tái khám) và `GET /pets/{id}` (SĐT chủ nuôi) |
| Hóa đơn thuốc | `MedicineInvoiceResponse`: mã HĐ, khách, SĐT, thú cưng, bác sĩ, trạng thái, giờ thu, dòng thuốc (`prescribedQuantity`, `quantity`, đơn giá, VAT, thành tiền), trước VAT, VAT, giảm giá, phải trả |
| Đầu trang (tên, địa chỉ, hotline phòng khám) | Thêm hằng `CLINIC_INFO` trong `fe/src/config.js` |

### 3.3. Việc làm

- **[NEW] `fe/src/components/shared/PrintDocuments.js`:**
  - `PrescriptionPrintView` (A5 dọc):
    - đầu trang phòng khám, tiêu đề **ĐƠN THUỐC THÚ Y**;
    - khối chủ nuôi / thú cưng / chẩn đoán;
    - bảng `STT | Tên thuốc | ĐVT | Số lượng | Liều dùng | Tần suất | Số ngày | Hướng dẫn`;
    - lời dặn, ngày tái khám;
    - chữ ký "Bác sĩ khám bệnh" kèm họ tên (số CCHN nếu `/auth/me` trả về, không thì để trống ký tay).
  - `MedicineInvoicePrintView` (A5, hoặc A4 khi nhiều dòng):
    - bảng `STT | Tên thuốc | ĐVT | SL kê | SL mua | Đơn giá | VAT | Thành tiền`;
    - khối tổng căn phải: trước VAT, VAT, giảm giá, **Tổng thanh toán**, *Bằng chữ*;
    - chữ ký Khách hàng / Thu ngân;
    - ghi chú chứng từ nội bộ.
- **[NEW] `fe/src/lib/numberToWords.js`** (số tiền bằng chữ tiếng Việt) + test: 0, 1.005, 10.000, 1.000.000, 1.250.500 đồng.
- **[NEW] `fe/src/styles/print.css`:** `@media print` chỉ hiện `.print-doc`, `@page { size: A5; margin: 10mm }`, viền bảng rõ, chữ đen trên nền trắng. Đặt ở tệp riêng, không sửa các `@media print` đang có ở `ui.css` / `billing.css` để tránh vỡ trang khác.
- **[MODIFY] `Veterinarian/VisitPage.js`:** nút **In đơn thuốc** ở tab Đơn thuốc (hiện khi đơn đã lưu) và ở phần xem hồ sơ khi ca đã chốt (`WAITING_PAYMENT`, `COMPLETED`).
- **[MODIFY] `shared/MedicineSale.js`:**
  - `PrintDialog` dùng `PrescriptionPrintView`;
  - thêm nút **In hóa đơn thuốc** (hiện khi `PAID`) dùng `MedicineInvoicePrintView`;
  - bỏ dòng "Thu ngân: #<uuid>" đang hiện UUID thô.

---

## 4. Mục "Ca đã xử lý" + xuất CSV cho Lễ tân và Bác sĩ (góp ý 3, 4)

### 4.1. Chọn phương án lọc

| | Phương án A: chỉ FE | Phương án B (đề xuất): thêm tham số tùy chọn vào `GET /clinical/pet-visits` |
|---|---|---|
| Lọc ngày | 1 ngày | khoảng `fromDate`–`toDate` (xem theo tuần / tháng) |
| Ô tìm kiếm | chỉ mã ca | mã ca, tên thú cưng, SĐT chủ nuôi (cột snapshot trên `pets`, không gọi auth: giữ NFR-10) |
| Lọc "ca tôi tiếp nhận" (Lễ tân) | không | `receptionistId` (cột đã có) |
| Ảnh hưởng báo cáo | 0 | thêm 4 tham số vào dòng API `GET /pet-visits` trong bảng API; **không đổi sơ đồ** (không ai gọi API này trong 15 sequence cốt lõi theo cách khác đi); ghi vào `DANH_SACH_SUA_TAI_LIEU_V4.md` |
| Công BE | 0 | khoảng nửa ngày: thêm predicate vào `VisitServiceImpl.search`, test, `service_check.sh clinical` |

Đề xuất **B**: một hệ thống thực tế không thể chỉ tìm theo mã ca hay xem 1 ngày, và thầy đã nói "theo đúng chuẩn dự án thực tế". Danh sách vẫn chỉ đọc nên an toàn.

### 4.2. Việc làm (chung cho A và B)

- **[NEW] `fe/src/components/shared/ProcessedVisitsView.js`:**
  - **KPI:** Tổng ca, Hoàn tất, Đang xử lý, Đã hủy, Cấp cứu. Mỗi số lấy `totalElements` của một lời gọi `size=1` theo trạng thái, nên không cần API thống kê mới.
  - **Bộ lọc:** ngày (mặc định hôm nay), trạng thái, bác sĩ (Lễ tân chọn được; Bác sĩ cố định `doctorId = mình`), ô tìm kiếm.
  - **Bảng phân trang:** mã ca, giờ tiếp nhận, thú cưng / loài, bác sĩ (tên snapshot), trạng thái, cấp cứu, liên kết xem chi tiết.
  - **Nút Xuất Excel (CSV):** tải lần lượt từng trang `size=100` theo bộ lọc hiện tại (giới hạn 5.000 dòng, có thông báo đang tải).
- **[NEW] `fe/src/lib/exportCsv.js`:**
  - UTF-8 có BOM (`﻿`) để Excel đọc đúng tiếng Việt;
  - escape `,` `"` xuống dòng;
  - **chặn CSV injection**: ô bắt đầu bằng `= + - @` thêm `'`;
  - SĐT xuất dạng văn bản để Excel không mất số 0 đầu;
  - tên tệp `ca-da-xu-ly-yyyy-MM-dd.csv`.
  - Kèm test.
- **[NEW] `pages/Reception/VisitsPage.js` (`/reception/visits`) và `pages/Veterinarian/VisitsPage.js` (`/vet/visits`)**, thêm vào `navigation.js` và `App.js` với nhãn "Ca đã xử lý".
- **Lưu ý bảo mật:** API danh sách hiện cho mọi Bác sĩ xem mọi ca (đúng thiết kế tra cứu bệnh án). Việc cố định `doctorId` ở trang Bác sĩ là để hiển thị, không phải phân quyền; không mở rộng quyền so với hiện tại.

---

## 5. Trang Admin (góp ý 5)

So với các phần mềm quản lý phòng khám thú y thực tế, Admin hiện có: người dùng, dịch vụ / bảng giá, thuốc / kho, xét nghiệm, loài, đợt khám, báo cáo (doanh thu, vận hành, lịch hẹn, dựng lại báo cáo). Thiếu rõ nhất là **xu hướng trên dashboard, giám sát trực tiếp, lịch hẹn, công nợ và xuất dữ liệu**.

| Bổ sung | API có sẵn | Ưu tiên |
|---|---|---|
| Dashboard: biểu đồ doanh thu 7 ngày (dịch vụ / thuốc) | `GET /reports/revenue/daily` (đã có `serviceNet`, `medicineNet` theo ngày) | Cao |
| Dashboard: bảng bác sĩ trực tiếp (phòng, Rảnh / Đang khám, số phiếu chờ) | `GET /clinical/doctors/status` (ADMIN được gọi) | Cao |
| Dashboard: lịch hẹn hôm nay, ca chờ thu tiền | `GET /appointments?fromDate=toDate=hôm nay` (`totalElements`), `GET /clinical/cashier/pending` (ADMIN được gọi) | Trung bình |
| Trang **Lịch hẹn** (chỉ xem + lọc + CSV) | `GET /appointments` cho ADMIN, đã có lọc ngày / trạng thái / mã. Các thao tác xác nhận / hủy giữ ở Lễ tân (BE chỉ cho RECEPTIONIST) | Cao |
| Tab **Công nợ** (ca khách bỏ về còn nợ, tổng nợ) | `GET /pet-visits/with-debt` + `GET /pet-visits/{id}/service-invoices` | Trung bình |
| Nút **CSV** ở: doanh thu theo kỳ, hiệu suất bác sĩ, danh mục thuốc / tồn kho, danh sách đợt khám | dữ liệu các trang đang tải | Cao |

**Không làm, ghi vào "Hướng phát triển" của báo cáo** (cần bảng / API mới, sẽ đụng ERD và sơ đồ):
- nhật ký thao tác (audit log);
- thông tin phòng khám chỉnh trên giao diện;
- lô / hạn dùng thuốc, nhà cung cấp;
- ca trực / nghỉ phép bác sĩ;
- phân quyền chi tiết;
- hóa đơn điện tử;
- sao lưu dữ liệu.

---

## 6. Sửa kèm (lỗi đã thấy khi đọc lại mã, cùng khu vực đang sửa)

1. `PetFormDialog`: ô cân nặng bị bỏ qua (đã đưa vào mục 2).
2. `Admin/VisitsPage`: dialog "Mở lại" còn câu chữ v3 ("hóa đơn chờ thanh toán sẽ bị hủy…"). Backend `reopen` chỉ đưa ca về `IN_PROGRESS`, không đụng hóa đơn: sửa câu chữ.
3. `lib/labels.js` `ERROR_HINTS` che mất thông báo chi tiết của server (ví dụ `PHARM_1406` mất tên thuốc và số tồn): ưu tiên thông báo server, gợi ý chỉ là dòng phụ.
4. **(BE, cần nhóm BE quyết)** tài khoản nhiều vai trò (Bác sĩ kiêm Admin) bị từ chối khi khám, vì `getCurrentRole()` chỉ lấy vai trò đầu. Nên làm trước buổi bảo vệ nếu demo dùng tài khoản kiêm nhiệm; không ảnh hưởng sơ đồ.

---

## 7. Ảnh hưởng tới báo cáo

| Phần báo cáo | Thay đổi |
|---|---|
| 15 sơ đồ tuần tự cốt lõi (`docs/SEQUENCE_DIAGRAM_USE_CASE_COT_LOI.md`) | **Không đổi.** In ấn và CSV làm ở trình duyệt từ dữ liệu đã tải; "Ca đã xử lý", công nợ, lịch hẹn Admin là màn hình đọc mới, xếp vào UC phụ trợ, không chen vào UC-09 / UC-11 / UC-15 |
| ERD, class diagram, state machine, activity, kiến trúc | Không đổi |
| Danh sách FR (`YEU_CAU_CHUC_NANG_VA_PHI_CHUC_NANG.md`) | Thêm khoảng 5 FR ở cuối nhóm: in đơn thuốc, in hóa đơn thuốc, xem / lọc ca đã xử lý, xuất CSV, theo dõi công nợ |
| UC phụ trợ (`DAC_TA_USE_CASE_PHU_TRO.md`) | Thêm 3–4 UC đặc tả ngắn + vài hình oval trong biểu đồ PlantUML 2.1 / 2.2 (nhóm này không có sơ đồ tuần tự) |
| Bảng API | Chỉ khi chọn phương án B: thêm tham số cho `GET /clinical/pet-visits` |
| Chương giao diện / kiểm thử | Thêm ảnh chụp màn hình và vài ca kiểm thử (validation, in, CSV) |

---

## 8. Thứ tự làm và kiểm thử

| Đợt | Nội dung | Phụ thuộc |
|---|---|---|
| 1 | `validation.js` + rà form (mục 2), sửa kèm mục 6.1–6.3 | không |
| 2 | Mẫu in + `numberToWords` (mục 3) | `CLINIC_INFO`; phụ lục TT 12/2020 |
| 3 | (B) tham số lọc BE → `ProcessedVisitsView` + `exportCsv` (mục 4) | quyết định A/B |
| 4 | Admin: dashboard, Lịch hẹn, công nợ, các nút CSV (mục 5) | `exportCsv` từ đợt 3 |
| 5 | Cập nhật báo cáo theo mục 7 | nhóm duyệt |

**Kiểm thử mỗi đợt:**
- `cd fe && CI=true npm test && npm run build`: build sạch, không cảnh báo lint.
- Nếu chạm BE: `mvn -o -pl clinical-service clean install` và `bash scripts/service_check.sh clinical-service`.
- Cuối cùng chạy lại toàn bộ e2e (`docker compose down -v && up -d --build`, `bash e2e/run_all.sh`).
  - Các bộ `fe_smoke_v4`, `fe_pages_v4`, `features_v4` bám theo nhãn và nút trên giao diện, nên **đổi chữ trên form có thể làm hỏng selector**: sửa test cùng commit.
  - Khi chạy e2e dùng project compose riêng + Mailpit để không gửi email thật.

**Kiểm thử tay:** SĐT 9 số, cân nặng 200 kg, thân nhiệt 50°C, 11 ảnh / tổng > 60 MB, giảm giá > tổng tiền, in đơn từ màn Bác sĩ (trước và sau chốt ca), in hóa đơn thuốc đã thu (kiểm tra số tiền bằng chữ), lọc ca đã xử lý và mở CSV bằng Excel (tiếng Việt, số 0 đầu SĐT).

---

## 9. Cần nhóm quyết trước khi làm

- **Q1.** Mục 4 chọn phương án A (chỉ FE) hay B (thêm tham số lọc ở BE, đề xuất)?
- **Q2.** SĐT giữ `^0\d{9}$` như BE hiện tại, hay siết theo đầu số di động (03/05/07/08/09) ở **cả** FE và BE?
- **Q3.** Có sửa lỗi tài khoản nhiều vai trò (mục 6.4) trong đợt này không?
- **Q4.** Thông tin phòng khám in trên chứng từ (tên, địa chỉ, hotline): dùng tên PawCare hay tên khác?
