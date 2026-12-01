# 05. Thông báo thời gian thực: STOMP client tự viết

Các file: [stomp.js](../fe/src/api/stomp.js), [NotificationContext.js](../fe/src/contexts/NotificationContext.js), [NotificationBell.js](../fe/src/components/layout/NotificationBell.js), [NotificationsPage.js](../fe/src/pages/Customer/NotificationsPage.js), test [stomp.test.js](../fe/src/api/stomp.test.js).

---

## 1. Toàn cảnh đường đi của một thông báo

```
KTV nhập kết quả xét nghiệm cuối cùng
 → clinical-service: ca chuyển RESULTS_READY, ghi sự kiện (outbox) → RabbitMQ "visit.results_ready"
 → notification-service nhận sự kiện → đẩy STOMP tới /user/queue/notifications của Bác sĩ phụ trách
 → Gateway /ws/** (WebSocket) → trình duyệt của Bác sĩ
 → stomp.js nhận frame MESSAGE → onMessage(JSON)
 → NotificationContext.push(..., live = true)
      ├─ thêm vào danh sách → chuông hiện số chưa đọc
      ├─ setToast → khung nổi góc màn hình "Có ca đã đủ kết quả…", nút "Mở hàng đợi của tôi"
      └─ gọi các "người nghe" → TodayPage (useNotificationEvents RESULTS_READY) tự tải lại hàng đợi
```

## 2. STOMP tự viết — [stomp.js](../fe/src/api/stomp.js)

STOMP là giao thức dạng văn bản: mỗi **frame** = tên lệnh + các dòng `header:giá trị` + dòng trống + thân + ký tự `NULL` (`\u0000`).

```
CONNECT                              SUBSCRIBE                                 MESSAGE (server gửi)
accept-version:1.2                   id:sub-user                               destination:/user/queue/notifications
heart-beat:0,0                       destination:/user/queue/notifications     content-type:application/json
Authorization:Bearer eyJhbGci...
                                                                               {"type":"RESULTS_READY","title":"…",…}
^@                                   ^@                                        ^@
```

| Hàm | Dòng | Việc |
|---|---|---|
| `frame(command, headers)` | [L19](../fe/src/api/stomp.js#L19) | Dựng chuỗi frame để gửi |
| `parseFrames(raw)` | [L9-L17](../fe/src/api/stomp.js#L9-L17) | Một tin WebSocket có thể chứa nhiều frame: tách theo `NULL`, bỏ heart-beat (dòng trống), đọc lệnh / header / thân |
| `connectNotifications({roles, onMessage, onState})` | [L26-L65](../fe/src/api/stomp.js#L26-L65) | Mở kết nối, trả hàm đóng |
| Gửi `CONNECT` kèm JWT | [L36](../fe/src/api/stomp.js#L36) | Trình duyệt **không cho gắn header HTTP** khi mở WebSocket, và đặt token trên URL (`?token=`) thì bị ghi vào log → token đi trong frame `CONNECT`, notification-service kiểm tra |
| Nhận `CONNECTED` → `SUBSCRIBE` | [L39-L42](../fe/src/api/stomp.js#L39-L42) | Đăng ký kênh riêng + **mỗi vai trò** một kênh `/topic/role/<VAI_TRÒ>` (người kiêm nhiều vai trò nhận đủ) |
| Nhận `MESSAGE` | [L43-L44](../fe/src/api/stomp.js#L43-L44) | `JSON.parse` thân → `onMessage`; thân hỏng thì bỏ qua |
| Nhận `ERROR` trước khi kết nối xong | [L45-L47](../fe/src/api/stomp.js#L45-L47) | Thường là token hết hạn → `refreshAccessToken()` (dùng chung với REST) để lần nối lại có token mới |
| Mất kết nối | [L51-L56](../fe/src/api/stomp.js#L51-L56) | Nối lại sau 2, 4, 8, 16, 32 giây, tối đa 30 giây (**exponential backoff**) — không dồn dập khi server sập |
| Đóng | [L61-L64](../fe/src/api/stomp.js#L61-L64) | Đặt cờ `closed` để không tự nối lại khi đăng xuất / rời trang |

FE **không bao giờ gửi `SEND`**: backend cấm, client chỉ nhận. Kênh vai trò khác cũng bị backend từ chối nếu cố đăng ký.

Vì sao không dùng thư viện (`@stomp/stompjs`, SockJS): chỉ cần 3 lệnh (`CONNECT`, `SUBSCRIBE`, nhận `MESSAGE`), backend dùng WebSocket thuần không SockJS; tự viết ~60 dòng, dễ kiểm thử (truyền `WebSocketImpl` giả trong test).

## 3. `NotificationContext` — quản lý danh sách thông báo

[NotificationContext.js](../fe/src/contexts/NotificationContext.js#L16-L65):

| Việc | Dòng | Chi tiết |
|---|---|---|
| Khi người dùng đổi (đăng nhập / đăng xuất) | [L38-L45](../fe/src/contexts/NotificationContext.js#L38-L45) | Xóa danh sách cũ; tải 50 thông báo gần nhất (`GET /api/v1/notifications`) để lấy cái **đã lỡ** khi chưa mở trang; mở STOMP; hàm dọn dẹp đóng kết nối |
| `rolesKey` dạng chuỗi | [L25](../fe/src/contexts/NotificationContext.js#L25) | Mảng mới mỗi lần vẽ sẽ làm effect chạy lại và mở kết nối liên tục; chuỗi `"VETERINARIAN,ADMIN"` thì ổn định |
| `push(item, live)` | [L27-L36](../fe/src/contexts/NotificationContext.js#L27-L36) | **Chống trùng theo `id`** (tin vừa nhận realtime cũng có trong danh sách tải về); sắp mới nhất trước, giữ tối đa 100; `live = true` thì bật toast và báo người nghe |
| Toast tự tắt | [L47-L51](../fe/src/contexts/NotificationContext.js#L47-L51) | 7 giây; mức `CRITICAL` 15 giây |
| Đánh dấu đã đọc | [L53-L59](../fe/src/contexts/NotificationContext.js#L53-L59) | Cập nhật ngay trên giao diện (optimistic), rồi gọi `POST /notifications/{id}/read` cho tối đa 30 tin |
| `useNotificationEvents(handler, types)` | [L72-L78](../fe/src/contexts/NotificationContext.js#L72-L78) | Trang đăng ký "khi có thông báo loại X thì làm Y" — dùng để **tự làm mới màn hình** |

## 4. Màn hình nào nghe sự kiện nào

| Trang | Loại thông báo khiến trang tự tải lại | Polling dự phòng |
|---|---|---|
| Bảng điều phối Lễ tân ([QueuePage#L75-L76](../fe/src/pages/Reception/QueuePage.js#L75-L76)) | `VISIT_CHECKED_IN`, `TICKET_ISSUED`, `PATIENT_CALLED`, `RESULTS_READY`, `VISIT_COMPLETED`, `USER_STATUS_CHANGED` | 30 s |
| Thu ngân ([InvoicesPage#L48-L49](../fe/src/pages/Reception/InvoicesPage.js#L48-L49)) | `VISIT_CHECKED_IN`, `TICKET_ISSUED`, `VISIT_COMPLETED` | 30 s |
| Hàng đợi Bác sĩ ([TodayPage#L35-L36](../fe/src/pages/Veterinarian/TodayPage.js#L35-L36)) | `TICKET_ISSUED`, `RESULTS_READY`, `PATIENT_CALLED` | 20 s |
| Hàng đợi Lab / CĐHA ([Paraclinic QueuePage#L55-L56](../fe/src/pages/Paraclinic/QueuePage.js#L55-L56)) | `PATIENT_CALLED`, `TICKET_ISSUED` | 15 s |

Thiết kế "**sự kiện để nhanh, polling để chắc**": WebSocket rớt (mạng, notification-service khởi động lại) thì màn hình vẫn đúng trong tối đa 15–30 giây.

Thông báo chỉ là **tín hiệu "có thay đổi"**: trang luôn tải lại dữ liệu thật từ API, không dựng dữ liệu từ nội dung thông báo → không bao giờ hiển thị sai nếu thông báo thiếu hoặc trùng.

## 5. Chuông thông báo — [NotificationBell.js](../fe/src/components/layout/NotificationBell.js#L18-L47)

- Số chưa đọc (> 99 hiện "99+"), chấm trạng thái kết nối xanh / xám ([L35](../fe/src/components/layout/NotificationBell.js#L35)).
- Mở chuông → đánh dấu tất cả đã đọc; bấm ra ngoài hoặc `Esc` để đóng.
- Toast `role="alert"` (trình đọc màn hình đọc to); Bác sĩ nhận `RESULTS_READY` có nút "Mở hàng đợi của tôi" ([L41-L45](../fe/src/components/layout/NotificationBell.js#L41-L45)).
- Màu theo mức: `INFO` xanh dương, `WARNING` vàng, `CRITICAL` đỏ.

## 6. Hạn chế cần nói thật

- notification-service giữ lịch sử **trong bộ nhớ**: service khởi động lại thì danh sách cũ trống.
- Đang có thông báo khi tab đóng thì chỉ thấy khi mở lại (qua `GET /notifications`), không có push của hệ điều hành.

## 7. Thử tận tay

1. Đăng nhập Bác sĩ, F12 → Network → lọc **WS** → bấm kết nối `/ws` → tab Messages: thấy `CONNECT` (có `Authorization`), `CONNECTED`, hai `SUBSCRIBE`, rồi `MESSAGE` khi có sự kiện.
2. Trình duyệt thứ hai đăng nhập Lễ tân, tiếp nhận + thu phí một ca chọn Bác sĩ đó → bên Bác sĩ hiện toast "phiếu mới" và hàng đợi tự thêm dòng.
3. `docker compose restart notification-service` → chấm chuông chuyển xám rồi tự xanh lại sau vài giây.

## 8. Tự kiểm tra

1. Vì sao JWT gửi trong frame `CONNECT` mà không đặt trên URL?
2. Vì sao vẫn cần polling khi đã có WebSocket?
3. Một thông báo vừa tải bằng API vừa đến qua WebSocket thì có hiện hai lần không?
4. Mất kết nối thì client nối lại sau bao lâu?
5. Người có hai vai trò `VETERINARIAN` và `ADMIN` đăng ký những kênh nào?
