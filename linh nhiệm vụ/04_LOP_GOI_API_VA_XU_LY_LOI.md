# 04. Lớp gọi API và xử lý lỗi

Các file: [client.js](../fe/src/api/client.js), [endpoints.js](../fe/src/api/endpoints.js), [normalize.js](../fe/src/api/normalize.js), [labels.js](../fe/src/lib/labels.js), [format.js](../fe/src/lib/format.js), [ids.js](../fe/src/lib/ids.js).

Nguyên tắc: **trang không bao giờ gọi `fetch` trực tiếp**. Trang → hàm trong `endpoints.js` → `api.get/post/...` → `request()` trong `client.js` → `fetch` tới Gateway.

---

## 1. `client.js` từng phần

| Phần | Dòng | Làm gì |
|---|---|---|
| `ApiError` | [L10-L18](../fe/src/api/client.js#L10-L18) | Lỗi có `status` (HTTP), `code` (mã nghiệp vụ, ví dụ `CLIN_1306`), `fieldErrors` (lỗi theo trường) |
| `buildUrl` | [L20-L28](../fe/src/api/client.js#L20-L28) | Ghép `API_URL + path`, thêm query; **bỏ tham số rỗng** (ô lọc chưa chọn), mảng thành nhiều tham số cùng tên |
| `parse` | [L30-L34](../fe/src/api/client.js#L30-L34) | Đọc body; không phải JSON thì giữ làm `message` |
| `toError` | [L36-L41](../fe/src/api/client.js#L36-L41) | `SYS_1001` (dữ liệu sai) thì lấy `data` làm lỗi từng trường và dùng câu của trường đầu tiên làm thông báo |
| `refreshAccessToken` | [L43-L64](../fe/src/api/client.js#L43-L64) | Làm mới token, **một lời gọi dùng chung** (xem [03 §4](03_DANG_NHAP_PHIEN_PHAN_QUYEN.md)) |
| `send` | [L66-L75](../fe/src/api/client.js#L66-L75) | Gắn `Authorization`, `Content-Type: application/json` (trừ multipart: để trình duyệt tự đặt `boundary`); mất mạng → `ApiError` mã `NETWORK` |
| `request` | [L81-L91](../fe/src/api/client.js#L81-L91) | Gọi; 401 → refresh một lần rồi gọi lại; trả `payload.data`; tải tệp thì trả `Blob` |
| `api` | [L93-L100](../fe/src/api/client.js#L93-L100) | `get`, `post`, `put`, `delete`, `upload` (FormData), `blob` |
| `mapFieldErrors` | [L103-L107](../fe/src/api/client.js#L103-L107) | Đổi tên trường backend sang tên ô trên form (`appointmentDate` → `date`) để hiện lỗi đúng ô |

So với Axios: `fetch` có sẵn trong trình duyệt, không thêm thư viện; phần "interceptor" của Axios (gắn token, refresh khi 401) được viết trong `request()`.

## 2. `endpoints.js`: bản đồ API theo service

[endpoints.js](../fe/src/api/endpoints.js) — một hàm cho mỗi endpoint, không chứa logic nghiệp vụ, tên trường giữ nguyên theo backend:

| Nhóm | Tiền tố (Gateway định tuyến tới) | Dòng |
|---|---|---|
| `authApi`, `usersApi`, `staffApi`, `rolesApi` | `/api/v1/auth`, `/users`, `/staff`, `/roles` → **auth-service** | [L11-L48](../fe/src/api/endpoints.js#L11-L48) |
| `catalogApi`, `petsApi` | `/api/v1/catalog`, `/species`, `/pets`, `/clinical/lab-test-items` → **clinical-service** | [L50-L79](../fe/src/api/endpoints.js#L50-L79) |
| `appointmentsApi` | `/api/v1/appointments` → **appointment-service** (`slots` gọi **không token**: trang chủ xem được khung giờ trống) | [L81-L93](../fe/src/api/endpoints.js#L81-L93) |
| `visitsApi`, `queueTicketsApi`, `paraclinicApi` | `/api/v1/clinical/...` → **clinical-service** | [L95-L159](../fe/src/api/endpoints.js#L95-L159) |
| `pharmacyApi`, `billingApi` | `/api/v1/pharmacy`, `/billing` → **billing-pharmacy-service** | [L161-L182](../fe/src/api/endpoints.js#L161-L182) |
| `reportsApi` | `/api/v1/reports` → **reporting-service** | [L186-L194](../fe/src/api/endpoints.js#L186-L194) |
| `notificationsApi` | `/api/v1/notifications` → **notification-service** | [L196-L199](../fe/src/api/endpoints.js#L196-L199) |

Chuyển trạng thái luôn là `POST /{id}/<hành động>` (`confirm`, `cancel`, `assign-doctor`, `start-exam`, `close-visit`...), đúng quy chuẩn backend.

Tải ảnh CĐHA dùng `FormData` (multipart) ở [L150-L156](../fe/src/api/endpoints.js#L150-L156): `description`, `conclusion` và nhiều phần `files`.

## 3. Xử lý lỗi: từ mã backend tới câu người dùng hiểu

```
backend: 409 { "errorCode": "CLIN_1306", "message": "Thú cưng đang có đợt khám chưa kết thúc" }
client.js toError → ApiError { status: 409, code: 'CLIN_1306', message }
useAction / FormDialog → errorText(problem)                              labels.js L98
   ERROR_HINTS['CLIN_1306'] có? → dùng câu hướng dẫn thao tác; không có → dùng message của backend
→ <Notice> hộp đỏ role="alert"
```

[ERROR_HINTS#L69-L97](../fe/src/lib/labels.js#L69-L97) chỉ viết cho mã cần **chỉ dẫn cách làm tiếp**, ví dụ:
- `CLIN_1314`: "Ca chưa có phiếu xếp hàng: khách cần nộp phí khám tại quầy thu ngân trước."
- `PHARM_1406`: "Kho không đủ thuốc để bán. Hãy sửa số lượng trong hóa đơn hoặc báo kho nhập thêm."
- `SYS_1005`: "Dữ liệu vừa được người khác thay đổi. Hãy tải lại rồi thao tác lại." (hai người sửa cùng lúc)

Lỗi từng trường (`SYS_1001`): `fieldErrors` được hiện ngay dưới ô nhập, ví dụ đặt lịch ([BookingPage#L40](../fe/src/pages/Customer/BookingPage.js#L40)).

## 4. Múi giờ (dễ sai, hay bị hỏi)

Backend lưu thời điểm (`Instant`) theo **UTC**; ngày nghiệp vụ (`LocalDate`, `LocalTime`) theo giờ phòng khám. [format.js](../fe/src/lib/format.js):
- `formatDateTime` ([L10-L17](../fe/src/lib/format.js#L10-L17)) luôn hiển thị theo `Asia/Ho_Chi_Minh`, dù máy người dùng đặt múi giờ khác.
- `formatDate` ([L25-L29](../fe/src/lib/format.js#L25-L29)) tách chuỗi `"2026-11-22"` → `22/11/2026`, **không** đi qua `new Date()` (nếu đi qua sẽ bị đổi múi giờ và có thể lùi một ngày).
- `todayIso()` ([L33-L35](../fe/src/lib/format.js#L33-L35)) "hôm nay" theo giờ phòng khám, dùng cho ô chọn ngày và lọc lịch hẹn hôm nay.
- Tiền: `Intl.NumberFormat('vi-VN', { currency: 'VND' })` ([L4-L5](../fe/src/lib/format.js#L4-L5)); số tiền tính ở backend (`BigDecimal`), FE chỉ hiển thị.

## 5. Id là UUID dạng chuỗi

Backend v4.0 dùng UUIDv7. [ids.js](../fe/src/lib/ids.js): không `Number(id)`, không `parseInt`; so sánh bằng `sameId(a, b)` ([L6](../fe/src/lib/ids.js#L6)) vì id lấy từ URL (`useParams`) hay `<select>` luôn là chuỗi. `idOrNull` đổi ô chọn trống thành `null` khi gửi (ví dụ "chưa chọn Bác sĩ").

## 6. Tự kiểm tra

1. Thêm một API mới của backend thì sửa những file nào?
2. Vì sao gửi `FormData` thì không tự đặt `Content-Type`?
3. Backend trả lỗi `SYS_1001` kèm `{ phoneNumber: "Số điện thoại không hợp lệ" }` thì giao diện hiện thế nào?
4. Vì sao `formatDate` không dùng `new Date(value)`?
5. Ô lọc trạng thái để trống thì URL gửi đi có `status=` không?
