# UC-P04 (1/3): Kết nối WebSocket / STOMP qua Gateway **[Khởi]**

> Mục tiêu: mỗi người dùng đang mở giao diện có **một kết nối WebSocket** tới notification-service (đi qua Gateway), để server **đẩy** thông báo xuống ngay ("Ca cấp cứu vừa tiếp nhận", "Mời Lu vào phòng P201"...) thay vì FE phải hỏi liên tục (polling).
> Ba câu hỏi bảo mật cần trả lời được: **ai được kết nối** (JWT trong frame CONNECT), **được nghe kênh nào** (chỉ kênh riêng + kênh vai trò của mình), **được gửi gì** (không gì cả: cấm `SEND`).

## 1. Lời gọi từ FE (chỉ để biết dữ liệu đi vào backend thế nào)

```
1. Mở WebSocket:  ws://localhost:8080/ws                     (không có token trên URL)
2. Gửi frame:     CONNECT
                  accept-version:1.2
                  Authorization:Bearer eyJhbGciOiJIUzI1NiJ9...
3. Nhận:          CONNECTED
4. Gửi:           SUBSCRIBE  id:sub-user  destination:/user/queue/notifications
                  SUBSCRIBE  id:sub-role-RECEPTIONIST  destination:/topic/role/RECEPTIONIST
5. Nhận dần:      MESSAGE  destination:/topic/role/RECEPTIONIST  {"id":..., "type":"VISIT_CHECKED_IN", "title":..., ...}
```

FE tự viết client STOMP nhỏ: [fe/src/api/stomp.js](../../../fe/src/api/stomp.js) (`connectNotifications`). Mất kết nối thì nối lại với độ trễ tăng dần (1, 2, 4... tối đa 30 s); nhận `ERROR` trước khi `CONNECTED` (thường do token hết hạn) thì refresh token rồi nối lại.

## 2. Đi qua những file nào

| # | File | Vai trò |
|---|---|---|
| 1 | [api-gateway application.yml](../../../vetclinic-backend/api-gateway/src/main/resources/application.yml) | route `websocket`: `/ws/**` → `lb:ws://notification-service`; `/ws/**` trong public-paths |
| 2 | [JwtAuthenticationFilter.java:61](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L61) | cho bắt tay HTTP → WS đi qua (không có JWT ở bước này) |
| 3 | [WebSocketConfig.java](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/WebSocketConfig.java) | endpoint `/ws`, broker `/topic` + `/queue`, prefix `/user`, heartbeat 10 s, gắn interceptor |
| 4 | [StompAuthChannelInterceptor.java](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java#L36) | `preSend`: CONNECT → `authenticate` L51; SUBSCRIBE → `authorizeSubscription` L61; SEND → cấm |
| 5 | [JwtTokenVerifier.java:39](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/JwtTokenVerifier.java#L39) | `verify`: kiểm tra chữ ký HS256 bằng `JWT_SECRET` dùng chung |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant BR as Trình duyệt
    participant GW as api-gateway (WebFlux)
    participant WS as notification /ws
    participant IC as StompAuthChannelInterceptor
    participant JV as JwtTokenVerifier
    participant BK as SimpleBroker (bộ nhớ)

    BR->>GW: GET /ws (Upgrade: websocket)
    GW->>GW: /ws/** công khai → không kiểm tra JWT
    GW->>WS: lb:ws://notification-service/ws (Eureka chọn instance)
    WS-->>BR: 101 Switching Protocols (kết nối WebSocket mở)
    BR->>WS: frame CONNECT + Authorization: Bearer <JWT>
    WS->>IC: preSend(CONNECT)
    IC->>JV: verify(token)
    alt token sai / hết hạn / không có vai trò
        IC-->>BR: frame ERROR + đóng kết nối
    else hợp lệ
        IC->>IC: accessor.setUser(principal = userId, quyền ROLE_*)
        WS-->>BR: CONNECTED
    end
    BR->>WS: SUBSCRIBE /user/queue/notifications
    WS->>IC: authorizeSubscription → luôn được
    BR->>WS: SUBSCRIBE /topic/role/RECEPTIONIST
    WS->>IC: có ROLE_RECEPTIONIST? → được / không thì ERROR
    IC->>BK: ghi nhận đăng ký
    BR->>WS: SEND ... (nếu cố gửi)
    WS->>IC: cấm → ERROR
```

## 4. Giải thích code

### 4.1. Gateway: định tuyến WebSocket

```yaml
- id: notification-websocket
  uri: lb:ws://notification-service      # "ws" thay cho "http": Gateway giữ kết nối hai chiều
  predicates:
    - Path=/ws/**
```

- Gateway WebFlux hỗ trợ **proxy WebSocket**: nhận yêu cầu nâng cấp (`Upgrade: websocket`), mở kết nối WS tới service, rồi chuyển frame hai chiều.
- `/ws/**` **công khai** ở Gateway, vì JavaScript **không gắn được header `Authorization`** khi mở `new WebSocket(url)`. Có thể đặt `?token=` trên URL nhưng đồ án **cấm** (D7): token trên URL bị ghi vào log truy cập và lịch sử trình duyệt. Vì vậy JWT được gửi **trong frame STOMP `CONNECT`**, tức là sau khi kết nối đã mở.
- Chỉ Gateway có CORS / publish cổng; notification-service còn kiểm tra `setAllowedOriginPatterns("http://localhost:3000")` để chặn trang web lạ mở WebSocket tới.

### 4.2. `WebSocketConfig` ([file](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/config/WebSocketConfig.java))

```java
registry.addEndpoint("/ws").setAllowedOriginPatterns(allowedOriginPatterns);
registry.enableSimpleBroker("/topic", "/queue").setHeartbeatValue(new long[]{10_000, 10_000});
registry.setApplicationDestinationPrefixes("/app");    // (không dùng: cấm SEND)
registry.setUserDestinationPrefix("/user");            // /user/queue/x → kênh riêng của từng phiên
registration.interceptors(new StompAuthChannelInterceptor(tokenVerifier));   // gác cổng mọi frame client gửi lên
```

- **STOMP** là giao thức nhắn tin dạng văn bản chạy trên WebSocket, có các lệnh `CONNECT`, `SUBSCRIBE`, `MESSAGE`... và có khái niệm *destination* (kênh).
- **SimpleBroker** là broker **trong bộ nhớ** của Spring:
  - `/topic/...`: phát cho **mọi** người đăng ký (kiểu broadcast);
  - `/queue/...` qua `/user/...`: Spring tự map `/user/queue/notifications` thành kênh riêng của **đúng principal** (`userId`).
- **Heartbeat 10 s**: giữ kết nối không bị proxy cắt khi im lặng lâu, và phát hiện phiên chết.
- **Hạn chế:** broker trong bộ nhớ chỉ đúng khi notification-service chạy **1 instance**. Muốn nhiều instance thì phải chuyển sang broker relay (RabbitMQ STOMP plugin). Đây là phạm vi đồ án.

### 4.3. Gác cổng ([StompAuthChannelInterceptor.preSend](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/StompAuthChannelInterceptor.java#L36))

```java
switch (command) {
    case CONNECT, STOMP -> authenticate(accessor);
    case SUBSCRIBE      -> authorizeSubscription(accessor);
    case SEND           -> throw new MessagingException("Không được gửi dữ liệu lên kênh thông báo");
    default             -> requireUser(accessor);     // UNSUBSCRIBE, DISCONNECT... chỉ cho phiên đã xác thực
}
```

Ném `MessagingException` thì Spring gửi frame `ERROR` và **đóng kết nối**.

**`authenticate`** (L51):

```java
String token = extractToken(accessor);     // header "Authorization: Bearer ..." hoặc header "token"
AuthenticatedUser user = tokenVerifier.verify(token).orElse(null);
if (user == null) throw new MessagingException("Chưa đăng nhập hoặc token đã hết hạn");
accessor.setUser(new UsernamePasswordAuthenticationToken(user.userId().toString(), null,
        user.roles().stream().map(r -> new SimpleGrantedAuthority("ROLE_" + r.name())).toList()));
```

`setUser` gắn danh tính vào **phiên WebSocket**: mọi frame sau đó của phiên này đều biết là ai. `principal.getName()` = `userId`, đây là khóa để `convertAndSendToUser(userId, ...)` tìm đúng phiên.

**`authorizeSubscription`** (L61):

```java
if ("/user/queue/notifications".equals(destination)) return;                     // kênh riêng: ai cũng được
if (destination.startsWith("/topic/role/")
    && user.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_" + extractRole(destination)))) return;
throw new MessagingException("Không có quyền đăng ký kênh này");
```

- Chủ nuôi thử `SUBSCRIBE /topic/role/ADMIN` thì bị từ chối. Nếu không có kiểm tra này, ai cũng nghe được thông báo nội bộ (tồn kho thấp, BS bị khóa...).
- `extractRole` dùng `RoleCode.valueOf(...)`: tên vai trò lạ thì trả `"?"`, không khớp quyền nào.
- Người kiêm nhiều vai trò (ADMIN + VETERINARIAN) đăng ký được cả hai kênh, vì FE gửi một `SUBSCRIBE` cho mỗi vai trò.
- Kênh riêng an toàn vì Spring **tự** map `/user/queue/...` theo principal của phiên. Client không thể "đăng ký kênh riêng của người khác".

### 4.4. Kiểm tra JWT ([JwtTokenVerifier.verify](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/JwtTokenVerifier.java#L39))

```java
Claims claims = Jwts.parser().verifyWith(signingKey).build().parseSignedClaims(token).getPayload();   // chữ ký + hạn
UUID userId = UUID.fromString(String.valueOf(claims.get("userId")));
Set<RoleCode> roles = ... claims.get("roles") là danh sách, bỏ qua mã lạ ...;
if (roles.isEmpty()) return Optional.empty();
```

Cùng logic với `JwtValidator` của Gateway. notification-service phải biết `JWT_SECRET` (một trong ba service dùng chung khóa: auth ký, gateway + notification kiểm tra).

### 4.5. Khi Access Token hết hạn giữa chừng

Kết nối đã mở **không bị cắt** khi token hết hạn: JWT chỉ được kiểm tra lúc `CONNECT`. Nếu kết nối rớt và nối lại bằng token đã hết hạn, server trả `ERROR`; FE refresh token rồi nối lại. Đây là đánh đổi chấp nhận được, vì kênh chỉ **nhận** thông báo, không thao tác dữ liệu.

## 5. Dữ liệu thay đổi

Không ghi CSDL. Trạng thái phiên và danh sách đăng ký nằm trong bộ nhớ của SimpleBroker.

## 6. Lỗi

Lỗi WebSocket không dùng `ApiResponse`. Server gửi frame `ERROR` có `message:` là thông báo tiếng Việt rồi đóng kết nối:
- "Chưa đăng nhập hoặc token đã hết hạn" (CONNECT không / sai JWT);
- "Không có quyền đăng ký kênh này";
- "Không được gửi dữ liệu lên kênh thông báo";
- "Chưa đăng nhập" (frame khác khi chưa CONNECT).

## 7. Thử tận tay

- UI: đăng nhập `letan_hoa`, mở DevTools → Network → lọc **WS** → chọn `ws` → tab **Messages**. Bạn thấy các frame `CONNECT` (có `Authorization`), `CONNECTED`, `SUBSCRIBE` và các `MESSAGE` khi có ca mới.
- Thử gửi frame bằng tay (Console của trang đang đăng nhập):
```js
const s = new WebSocket('ws://localhost:8080/ws');
s.onmessage = e => console.log(e.data);
s.onopen = () => s.send('CONNECT\naccept-version:1.2\nAuthorization:Bearer SAI\n\n\0');   // → ERROR
```
- Kiểm thử tự động: e2e `notification_v4` (31 ca: CONNECT sai token, SUBSCRIBE kênh vai trò khác, SEND bị cấm...).

## 8. Tự kiểm tra

1. Vì sao `/ws/**` công khai ở Gateway mà vẫn an toàn?
2. Vì sao không truyền token bằng `?token=` trên URL?
3. Chủ nuôi đăng ký `/topic/role/ADMIN` thì dòng code nào chặn?
4. `/user/queue/notifications` của mọi người cùng một tên, vì sao không ai nghe lén được của người khác?
5. Vì sao cấm `SEND`?
6. Chạy 2 instance notification-service thì cấu hình hiện tại có vấn đề gì?
