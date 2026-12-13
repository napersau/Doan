# UC-P04 (3/3): Xem lịch sử thông báo và đánh dấu đã đọc **[Khởi]**

> Mục tiêu: khi vừa đăng nhập hoặc vừa nối lại WebSocket, FE lấy các thông báo **đã lỡ** (người dùng đang offline lúc server đẩy). Bấm vào một thông báo thì đánh dấu đã đọc.
> Hai điểm cần nắm: lịch sử nằm **trong bộ nhớ** (không có CSDL), và trạng thái "đã đọc" **riêng từng người** kể cả với thông báo chung của vai trò.

## 1. Lời gọi từ FE

```http
GET  /api/v1/notifications?limit=30          Authorization: Bearer <JWT>
POST /api/v1/notifications/{id}/read         Authorization: Bearer <JWT>
```

FE: `notifications.list` / `notifications.markRead` ([endpoints.js](../../../fe/src/api/endpoints.js#L197)); dùng trong `NotificationContext`.

## 2. Đi qua những file nào

| # | File | Method |
|---|---|---|
| 1 | [api-gateway application.yml](../../../vetclinic-backend/api-gateway/src/main/resources/application.yml) | `/api/v1/notifications/**` → `lb://notification-service` |
| 2 | [JwtAuthenticationFilter.java](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L53) | kiểm tra JWT, gắn `X-User-Id`, `X-User-Roles` |
| 3 | [HeaderAuthenticationFilter.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L28) | notification cũng dùng `CommonSecurityConfig` như service khác |
| 4 | [NotificationController.java](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/controller/NotificationController.java#L30) | `getRecent` L30, `markRead` L42 (`isAuthenticated()`) |
| 5 | [SecurityUtils.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/SecurityUtils.java#L21) | `getCurrentUserId`, `getCurrentRoles` |
| 6 | [NotificationHistory.java](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationHistory.java#L45) | `findRecent` L45, `markRead` L58, `streamVisibleTo` L75, `add` L81 |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant NC as NotificationController
    participant NH as NotificationHistory (bộ nhớ)

    GW->>NC: GET /notifications?limit=30 (X-User-Id, X-User-Roles)
    NC->>NC: userId, roles từ SecurityUtils; limit kẹp 1..100
    NC->>NH: findRecent(userId, roles, limit)
    NH->>NH: gộp "user:<id>" + "role:<từng vai trò>", bỏ trùng
    NH->>NH: sắp createdAt giảm dần, cắt limit
    NH->>NH: gắn read = readByUser[userId] chứa id?
    NH-->>NC: List<NotificationMessage>
    NC-->>GW: 200
    GW->>NC: POST /notifications/{id}/read
    NC->>NH: markRead(userId, roles, id)
    NH->>NH: id có trong tập người này NHÌN THẤY được?
    alt không thấy
        NC-->>GW: 404 SYS_1006 "Không tìm thấy thông báo"
    else thấy
        NH->>NH: readByUser[userId].add(id)
        NC-->>GW: 200 "Đã đánh dấu đã đọc"
    end
```

## 4. Giải thích code

### 4.1. Cấu trúc lưu ([NotificationHistory](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/NotificationHistory.java))

```java
private final Map<String, Deque<NotificationMessage>> buckets = new ConcurrentHashMap<>();   // "user:<id>" / "role:<ROLE>"
private final Map<UUID, Set<UUID>> readByUser = new ConcurrentHashMap<>();                   // userId → id đã đọc
```

- **Mỗi "thùng" (bucket)** là một hàng đợi hai đầu, giữ tối đa `historySize` thông báo mới nhất: `addFirst` để thêm, `removeLast` khi quá số lượng.
- Thông báo **chung của vai trò** chỉ lưu **một bản** (`role:RECEPTIONIST`), dù có 5 Lễ tân. Trạng thái đọc lưu **riêng** theo người (`readByUser`), nên Lễ tân A đọc rồi thì Lễ tân B vẫn thấy là chưa đọc.
- **Đồng thời:**
  - `ConcurrentHashMap` + `computeIfAbsent` để tạo thùng an toàn khi nhiều listener RabbitMQ cùng ghi;
  - `synchronized (bucket)` khi thêm hoặc sao chép;
  - `List.copyOf` để trả bản chụp, nên người đọc không bị lỗi `ConcurrentModificationException` khi listener đang thêm.
- `readByUser` cũng giới hạn `4 × capacity` id cho mỗi người (`removeEldestEntry`), không phình mãi.

### 4.2. `findRecent` (L45)

```java
Set<UUID> read = readByUser.getOrDefault(userId, Set.of());
return streamVisibleTo(userId, roles)                         // riêng + chung của TỪNG vai trò (người kiêm nhiều vai trò)
        .sorted(Comparator.comparing(NotificationMessage::createdAt).reversed())
        .limit(Math.max(limit, 0))
        .map(m -> m.withRead(read.contains(m.id())))         // record bất biến: tạo bản sao có cờ read
        .toList();
```

- Controller kẹp `limit` trong khoảng 1..100 (`MAX_LIMIT`), để không trả về danh sách quá dài.
- `streamVisibleTo` dùng `distinct()`: người kiêm ADMIN + VETERINARIAN nhận một thông báo gửi cho cả hai vai trò thì chỉ thấy một lần.
- Vai trò lấy từ **header do Gateway gắn** (`SecurityUtils.getCurrentRoles()`), không phải từ tham số client gửi. Người dùng không thể xem thông báo của vai trò mình không có.

### 4.3. `markRead` (L58): chỉ đánh dấu cái mình **thấy được**

```java
boolean visible = streamVisibleTo(userId, roles).anyMatch(m -> m.id().equals(id));
if (!visible) return false;            // id lạ / của người khác / đã trôi khỏi lịch sử → controller trả 404
readByUser.computeIfAbsent(userId, k -> ...).add(id);
return true;
```

- **Idempotent:** đánh dấu lại lần nữa vẫn 200 (`Set.add` không thêm trùng).
- **Chống dò:** đoán id thông báo của người khác thì nhận 404, giống như id không tồn tại.

### 4.4. Hạn chế (nói rõ khi bảo vệ)

| Hạn chế | Lý do chấp nhận | Hướng nâng cấp |
|---|---|---|
| restart notification-service thì **mất lịch sử** và trạng thái đọc | thông báo là tín hiệu tức thời; dữ liệu gốc (lịch hẹn, ca khám) vẫn ở service khác | thêm bảng `notifications` (MySQL) hoặc Redis |
| chỉ đúng khi **1 instance** | lịch sử và SimpleBroker nằm trong bộ nhớ của từng instance | lưu ngoài + RabbitMQ STOMP relay |
| chỉ giữ `historySize` gần nhất | đủ cho mục đích "lấy cái đã lỡ" | phân trang trên CSDL |

## 5. Dữ liệu thay đổi

Chỉ bộ nhớ: `readByUser[userId]` thêm id. Không CSDL, không sự kiện.

## 6. Mã lỗi

`SYS_1002` (401, thiếu / sai JWT, chặn tại Gateway) · `SYS_1006` (404, thông báo không thấy được) · `SYS_1001` (id không phải UUID).

## 7. Thử tận tay

```bash
LETAN=$(curl -s -X POST http://localhost:8080/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"username":"letan_hoa","password":"Admin@123"}' | sed -E 's/.*"accessToken":"([^"]+)".*/\1/')
curl -s "http://localhost:8080/api/v1/notifications?limit=5" -H "Authorization: Bearer $LETAN"
curl -s -X POST "http://localhost:8080/api/v1/notifications/<id>/read" -H "Authorization: Bearer $LETAN"
# Chủ nuôi đánh dấu id thông báo của Lễ tân -> 404
```

Thử mất lịch sử: `docker restart <notification-service>` rồi gọi lại `GET`, danh sách rỗng.

## 8. Tự kiểm tra

1. Thông báo gửi cho vai trò RECEPTIONIST được lưu mấy bản? Trạng thái đọc lưu ở đâu?
2. Vai trò dùng để lọc lấy từ đâu? Client có giả được không?
3. Đánh dấu đã đọc một id không thuộc mình thì nhận gì? Vì sao không phải 403?
4. Vì sao `copyMessages` trả `List.copyOf` mà không trả thẳng `Deque`?
5. Muốn lịch sử không mất khi restart thì sửa thế nào?
