# Học theo từng chức năng (phần backend của Khởi)

Bộ này đi theo **đường đi thật của một request**: FE gọi API nào → API Gateway xử lý gì, chuyển sang service nào → Controller nào → method service nào → repository / bảng nào → phát sự kiện gì → service nào nhận và làm gì tiếp. Bước của FE chỉ ghi **lời gọi HTTP** (không đi vào React).

Số dòng code lấy theo mã nguồn ngày 13/12/2026. Bấm link trong VS Code để mở đúng file (có `#Lxx`). Sơ đồ tuần tự viết bằng Mermaid: xem bằng Markdown Preview (cài extension "Markdown Preview Mermaid Support") hoặc trên GitHub.

## Cách học một chức năng

1. Đọc **"Đi qua những file nào"** để có bản đồ.
2. Nhìn **sơ đồ tuần tự**, tự kể lại bằng lời.
3. Đọc **từng bước**: mở file code bên cạnh, đọc đoạn code trích và phần giải thích.
4. Làm **"Thử tận tay"** trên hệ thống Docker đang chạy.
5. Tự trả lời **"Tự kiểm tra"** mà không nhìn tài liệu.

Học [00_DUONG_DI_CHUNG](00_DUONG_DI_CHUNG/README.md) **trước tiên**: mọi chức năng đều đi qua đoạn đường chung này (Gateway, bộ lọc header, `@PreAuthorize`, `ApiResponse`, bắt lỗi, Feign, Outbox, RabbitMQ). Các file sau chỉ nhắc lại ngắn.

## Danh sách chức năng

| # | Thư mục | Use case (số mới) | Service chính | Mức ưu tiên |
|---|---|---|---|---|
| 0 | [00_DUONG_DI_CHUNG](00_DUONG_DI_CHUNG/README.md) | (dùng chung) | api-gateway, common-library | ★★★★★ |
| 1 | [01_DANG_NHAP_DANG_KY_UC-P01](01_DANG_NHAP_DANG_KY_UC-P01/) | UC-P01 | auth-service | ★★★★★ |
| | → [01_DANG_NHAP.md](01_DANG_NHAP_DANG_KY_UC-P01/01_DANG_NHAP.md) | Đăng nhập | | |
| | → [02_LAM_MOI_PHIEN_VA_DANG_XUAT.md](01_DANG_NHAP_DANG_KY_UC-P01/02_LAM_MOI_PHIEN_VA_DANG_XUAT.md) | Refresh Token xoay vòng, đăng xuất | | |
| | → [03_DANG_KY.md](01_DANG_NHAP_DANG_KY_UC-P01/03_DANG_KY.md) | Chủ nuôi tự đăng ký | | |
| 2 | [02_HO_SO_DOI_MAT_KHAU_UC-P02](02_HO_SO_DOI_MAT_KHAU_UC-P02/README.md) | UC-P02 | auth-service | ★★★ |
| 3 | [03_QUAN_LY_NHAN_SU_UC-P07](03_QUAN_LY_NHAN_SU_UC-P07/) | UC-P07 | auth → clinical, notification | ★★★★★ |
| | → [01_TAO_NHAN_SU.md](03_QUAN_LY_NHAN_SU_UC-P07/01_TAO_NHAN_SU.md) | Admin tạo nhân sự | | |
| | → [02_KHOA_MO_KHOA_TAI_KHOAN_EX17.md](03_QUAN_LY_NHAN_SU_UC-P07/02_KHOA_MO_KHOA_TAI_KHOAN_EX17.md) | Khóa / mở khóa (EX-17) | | |
| 4 | [04_TIEP_NHAN_UC-04](04_TIEP_NHAN_UC-04/) | UC-04 | clinical → appointment, notification | ★★★★★ |
| | → [01_CHECK_IN.md](04_TIEP_NHAN_UC-04/01_CHECK_IN.md) | Tiếp nhận có hẹn / vãng lai / cấp cứu | | |
| | → [02_HUY_TIEP_NHAN.md](04_TIEP_NHAN_UC-04/02_HUY_TIEP_NHAN.md) | Hủy tiếp nhận (T03) | | |
| 5 | [05_PHAN_CONG_BAC_SI_UC-05](05_PHAN_CONG_BAC_SI_UC-05/README.md) | UC-05 | clinical → auth (Feign) | ★★★★ |
| 6 | [06_XET_NGHIEM_UC-07](06_XET_NGHIEM_UC-07/README.md) | UC-07 | clinical | ★★★★★ |
| 7 | [07_CHAN_DOAN_HINH_ANH_UC-08](07_CHAN_DOAN_HINH_ANH_UC-08/) | UC-08 | clinical | ★★★★★ |
| | → [01_TAI_ANH_VA_TRA_KET_QUA.md](07_CHAN_DOAN_HINH_ANH_UC-08/01_TAI_ANH_VA_TRA_KET_QUA.md) | Tải ảnh + kết luận | | |
| | → [02_XEM_ANH_URL_KY_TAM.md](07_CHAN_DOAN_HINH_ANH_UC-08/02_XEM_ANH_URL_KY_TAM.md) | Xem ảnh bằng URL ký tạm | | |
| 8 | [08_THONG_BAO_UC-P04](08_THONG_BAO_UC-P04/) | UC-P04 | notification-service | ★★★★ |
| | → [01_KET_NOI_WEBSOCKET.md](08_THONG_BAO_UC-P04/01_KET_NOI_WEBSOCKET.md) | Kết nối STOMP, xác thực, đăng ký kênh | | |
| | → [02_TU_SU_KIEN_DEN_THONG_BAO.md](08_THONG_BAO_UC-P04/02_TU_SU_KIEN_DEN_THONG_BAO.md) | Sự kiện RabbitMQ → thông báo + email | | |
| | → [03_XEM_VA_DANH_DAU_DA_DOC.md](08_THONG_BAO_UC-P04/03_XEM_VA_DANH_DAU_DA_DOC.md) | Xem lịch sử, đánh dấu đã đọc | | |

## Đối chiếu số use case cũ ↔ mới

Bộ tài liệu cũ trong thư mục cha (`05_AUTH_SERVICE.md`, `07_TIEP_DON_CHECK_IN.md`, `08_XET_NGHIEM_VA_CDHA.md`…) dùng số cũ. Khi trả lời hội đồng dùng **số mới**.

| Số mới | Số cũ | Tên |
|---|---|---|
| UC-04 | UC-18, UC-19, UC-20 | Tiếp nhận thú cưng tại quầy |
| UC-05 | UC-21 | Phân công Bác sĩ phụ trách |
| UC-07 | UC-25 | Xét nghiệm và trả kết quả |
| UC-08 | UC-26 | Chẩn đoán hình ảnh và trả kết quả |
| UC-P01, UC-P02, UC-P04, UC-P07 | (không có / UC-01, UC-02, UC-11) | Đăng nhập – đăng ký, hồ sơ, thông báo, nhân sự |

## Ký hiệu dùng trong các file

| Ký hiệu | Nghĩa |
|---|---|
| **[Khởi]** | Code do Khởi phụ trách, phải giải thích được từng dòng |
| **[Hiển]** | Code của Hiển mà luồng đi qua (hàng đợi Redis, Outbox relay, khóa…): chỉ cần nói được "nó làm gì" |
| `GW` | api-gateway |
| `TX` | một giao dịch CSDL (`@Transactional` hoặc `TransactionTemplate`) |
| `→ outbox` | ghi một dòng `outbox_events` trong cùng TX; `OutboxRelay` gửi RabbitMQ sau khi commit |
