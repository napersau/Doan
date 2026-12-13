# 00. Đường đi chung của mọi request

Mọi chức năng ở các thư mục sau đều đi qua đoạn đường này. Học kỹ một lần, các file sau chỉ nhắc lại một dòng.

## 1. Bản đồ

```mermaid
sequenceDiagram
    autonumber
    participant FE as Trình duyệt (FE :3000)
    participant GW as api-gateway :8080<br/>JwtAuthenticationFilter
    participant EU as Eureka :8761
    participant F as Service đích<br/>HeaderAuthenticationFilter
    participant C as Controller<br/>@PreAuthorize
    participant S as Service (TX)
    participant DB as MySQL (CSDL riêng)
    participant OB as outbox_events
    participant MQ as RabbitMQ clinic.events

    FE->>GW: HTTP + Authorization: Bearer <JWT>
    GW->>GW: xóa X-User-Id / X-User-Roles client gửi
    alt path công khai
        GW->>GW: cho qua, không gắn header
    else path cần đăng nhập
        GW->>GW: kiểm tra chữ ký + hạn JWT (JwtValidator)
        GW-->>FE: 401 SYS_1002 (nếu sai / thiếu / hết hạn)
        GW->>GW: gắn X-User-Id = userId, X-User-Roles = "ADMIN,VETERINARIAN"
    end
    GW->>EU: tra địa chỉ "lb://<service>"
    GW->>F: chuyển tiếp request
    F->>F: header → SecurityContext (ROLE_xxx)
    F->>C: gọi method của Controller
    C->>C: @PreAuthorize("hasRole(...)") → 403 SYS_1003 nếu sai vai trò
    C->>S: @Valid DTO → gọi service
    S->>DB: đọc / ghi
    S->>OB: (nếu có) ghi sự kiện cùng TX
    S-->>C: kết quả hoặc ném AppException
    C-->>GW: ApiResponse<T> (JSON)
    GW-->>FE: trả nguyên văn
    Note over OB,MQ: Sau commit: OutboxRelay (500 ms/lần) gửi sự kiện lên RabbitMQ [Hiển]
```

## 2. Bước 1: FE gửi request

FE không gọi thẳng service. Mọi lời gọi đi tới `http://localhost:8080` (Gateway), khai báo trong [fe/src/api/endpoints.js](../../../fe/src/api/endpoints.js) và gửi bằng `request()` trong [fe/src/api/client.js](../../../fe/src/api/client.js#L81):
- gắn `Authorization: Bearer <accessToken>` (trừ các API công khai `auth: false`);
- nhận 401 thì gọi `/auth/refresh` **một lần** rồi gọi lại. Mọi lời gọi refresh được **xếp hàng** (biến `refreshing`, [client.js:43-63](../../../fe/src/api/client.js#L43)), vì hai refresh đồng thời cùng một token bị backend coi là đánh cắp.

## 3. Bước 2: API Gateway **[Khởi]**

### 3.1. Định tuyến: [api-gateway/application.yml](../../../vetclinic-backend/api-gateway/src/main/resources/application.yml#L12)

| Tiền tố đường dẫn | Chuyển tới |
|---|---|
| `/api/v1/auth/**`, `/users/**`, `/staff/**`, `/roles/**` | `lb://auth-service` |
| `/api/v1/appointments/**` | `lb://appointment-service` |
| `/api/v1/clinical/**`, `/pets/**`, `/species/**`, `/catalog/**`, `/files/**` | `lb://clinical-service` |
| `/api/v1/billing/**`, `/pharmacy/**` | `lb://billing-pharmacy-service` |
| `/api/v1/reports/**` | `lb://reporting-service` |
| `/api/v1/notifications/**` | `lb://notification-service` |
| `/ws/**` | `lb:ws://notification-service` (WebSocket) |

- `lb://auth-service`: `lb` = load balancer. Gateway hỏi **Eureka** danh sách instance của `auth-service` rồi chọn một. Nhờ vậy không cần ghi cứng IP.
- **`/internal/**` không có trong bảng**, nên từ ngoài gọi vào sẽ nhận 404. Đây là cách chặn endpoint nội bộ mà chỉ các service dùng với nhau (Feign).
- **CORS chỉ cấu hình ở Gateway** (`globalcors`, cho phép `http://localhost:3000`). Service con không cấu hình CORS, tránh header bị trùng.

### 3.2. Bộ lọc JWT: [JwtAuthenticationFilter.java](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L53)

```java
public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
    ServerHttpRequest.Builder requestBuilder = exchange.getRequest().mutate()
            .headers(headers -> {
                headers.remove(SecurityConstants.HEADER_USER_ID);      // (1) xóa header giả mạo
                headers.remove(SecurityConstants.HEADER_USER_ROLES);
            });
    ServerHttpRequest request = requestBuilder.build();

    if (HttpMethod.OPTIONS.equals(request.getMethod()) || isPublic(request)) {   // (2) preflight CORS / path công khai
        return chain.filter(exchange.mutate().request(request).build());
    }

    Optional<Claims> claims = extractToken(request).flatMap(jwtValidator::parse); // (3) đọc "Bearer ..." và kiểm tra
    if (claims.isEmpty()) {
        return rejectUnauthorized(exchange.getResponse());                        // (4) 401 SYS_1002 ngay tại Gateway
    }

    Object userId = claims.get().get(SecurityConstants.CLAIM_USER_ID);
    String roles = extractRoles(claims.get().get(SecurityConstants.CLAIM_ROLES)); // ["ADMIN","VETERINARIAN"] -> "ADMIN,VETERINARIAN"
    if (userId == null || roles.isEmpty()) {
        return rejectUnauthorized(exchange.getResponse());
    }

    ServerHttpRequest authenticated = request.mutate()                            // (5) gắn header nội bộ từ JWT
            .header(SecurityConstants.HEADER_USER_ID, String.valueOf(userId))
            .header(SecurityConstants.HEADER_USER_ROLES, roles)
            .build();
    return chain.filter(exchange.mutate().request(authenticated).build());        // (6) đi tiếp tới service
}
```

Giải thích:
- **(1) Chống giả mạo:** nếu không xóa, kẻ xấu tự gửi `X-User-Roles: ADMIN` là thành Admin, vì service con tin header này. Gateway luôn xóa trước, sau đó chỉ gắn lại từ JWT đã kiểm tra.
- **(2)** Danh sách công khai ở `vetclinic.gateway.public-paths` trong yml: `login`, `refresh`, `logout`, `register`, `/appointments/slots`, `/files/**` (URL ký tạm có chữ ký riêng), `/ws/**` (JWT kiểm tra trong frame STOMP), `/actuator/health/**`.
- **(3)** [JwtValidator.parse](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtValidator.java#L28) dùng jjwt: `Jwts.parser().verifyWith(signingKey).build().parseSignedClaims(token)`. Hàm này kiểm tra **chữ ký HS256** (bằng `JWT_SECRET` dùng chung với auth-service) và **hạn `exp`**. Sai thì ném `JwtException`, hàm trả `Optional.empty()`.
- **(4) Vì sao 401 chứ không 403:** 401 nghĩa là "chưa xác thực được bạn là ai" (token thiếu, sai, hết hạn). 403 nghĩa là "biết bạn là ai nhưng bạn không có quyền", và quyền do service con quyết định.
- `getOrder() = -100`: filter chạy trước mọi filter định tuyến.
- Gateway là **WebFlux** (phi chặn, `Mono`), khác các service con là **Servlet** (Spring MVC).

## 4. Bước 3: Service đích nhận request **[Khởi]**

### 4.1. [HeaderAuthenticationFilter.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L28)

```java
String userId = request.getHeader(SecurityConstants.HEADER_USER_ID);       // "0199..." (UUID)
String userRoles = request.getHeader(SecurityConstants.HEADER_USER_ROLES); // "ADMIN,VETERINARIAN"
if (userId != null && ... && isUuid(userId.trim())) {
    List<GrantedAuthority> authorities = Arrays.stream(userRoles.split(","))
            .map(String::trim).filter(role -> !role.isEmpty())
            .<GrantedAuthority>map(role -> new SimpleGrantedAuthority("ROLE_" + role))   // thêm ROLE_ đúng 1 lần
            .toList();
    SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken(userId.trim(), null, authorities));
}
filterChain.doFilter(request, response);
```

- Service con **không giải mã lại JWT**: nó tin header do Gateway gắn. Điều này an toàn vì service con **không mở cổng ra ngoài** (Docker chỉ publish 8080 và 3000).
- Class này **không có `@Component`**. Nếu có, Spring Boot tự đăng ký nó thêm một lần vào chuỗi filter servlet, và filter sẽ chạy 2 lần.

### 4.2. [CommonSecurityConfig.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/CommonSecurityConfig.java#L50)

- Tắt CSRF, form login, session (`STATELESS`).
- `permitAll` cho `/actuator/health/**`, `/internal/**` và `public-paths` riêng của từng service; còn lại `authenticated()`.
- Thêm `HeaderAuthenticationFilter` trước `UsernamePasswordAuthenticationFilter`.
- Chưa đăng nhập → 401 `SYS_1002`; sai vai trò → 403 `SYS_1003`, trả dạng `ApiResponse`.
- `@EnableMethodSecurity` bật `@PreAuthorize` trên Controller.

### 4.3. Controller + `@PreAuthorize`

Ví dụ `@PreAuthorize("hasRole('RECEPTIONIST')")`. `hasRole('X')` so với quyền `ROLE_X` mà bước 4.1 đã nạp. Trong service, lấy người đang đăng nhập bằng [SecurityUtils](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/SecurityUtils.java#L21):
- `getCurrentUserId()`: UUID người dùng (không có thì `SYS_1002`);
- `getCurrentRoles()`: tập vai trò;
- `getCurrentRole()`: vai trò "chính", tức vai trò đứng đầu theo thứ tự khai báo trong `RoleCode`.

## 5. Bước 4: Phản hồi và bắt lỗi **[Khởi]**

- Thành công: [ApiResponse](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/dto/ApiResponse.java) `{status, message, data, timestamp}`; tạo mới trả **201** (`ApiResponse.created`).
- Lỗi nghiệp vụ: service `throw new AppException(ErrorCode.X, "thông điệp")`. [GlobalExceptionHandler](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java#L37) đổi thành `{status, errorCode: "CLIN_1306", message}` với mã HTTP lấy từ `ErrorCode`.
- `@Valid` sai → 400 `SYS_1001` kèm `data = {tên trường: lỗi}`; JSON hỏng → 400; lỗi không lường trước → 500 (chỉ log stacktrace ở server, không trả ra client).

## 6. Gọi service khác (Feign): chỉ ĐỌC **[Khởi]**, Circuit Breaker **[Hiển]**

```mermaid
sequenceDiagram
    participant A as Service A (ngoài TX)
    participant CB as Circuit Breaker [Hiển]
    participant B as Service B /internal/**
    A->>CB: authClient.getUser(id)
    CB->>B: GET /internal/users/{id} (timeout 2 s)
    B-->>A: ApiResponse<UserSummary>
    Note over A,B: B trả lỗi → CustomFeignErrorDecoder đọc errorCode → ném lại đúng AppException
```

- Interface Feign khai báo ở `client/` của service gọi, ví dụ [clinical AuthClient](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AuthClient.java): `@FeignClient(name = "auth-service", path = "/internal/users")`. Tên `auth-service` được tra qua Eureka.
- Endpoint đích nằm ở `/internal/**`: Gateway không định tuyến, và service cho qua không cần header (`CommonSecurityConfig`).
- [FeignClientInterceptor](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/FeignClientInterceptor.java): chép `X-User-Id` / `X-User-Roles` của request đang xử lý sang lời gọi Feign. Khi đang ở trong listener RabbitMQ (không có request) thì không chép gì.
- [CustomFeignErrorDecoder](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/CustomFeignErrorDecoder.java#L25): service B trả `{"errorCode":"AUTH_1101"}`, thì A ném lại `AppException(USER_NOT_FOUND)`. Nhờ vậy FE nhận đúng mã lỗi gốc chứ không phải 500 chung chung. Không đọc được body thì đổi theo mã HTTP (404 → `SYS_1006`, 5xx → `SYS_1004`).
- **Quy tắc:**
  - Feign **chỉ đọc**, không ghi sang service khác.
  - Gọi **ngoài `@Transactional`**, để không giữ kết nối CSDL trong lúc chờ mạng tới 2 giây.
  - Timeout 2 s; mạch Circuit Breaker mở thì trả 503 `SYS_1004`.

## 7. Phát và nhận sự kiện (RabbitMQ)

### 7.1. Phát: Transactional Outbox (relay của **[Hiển]**, topology của **[Khởi]**)

1. Trong method `@Transactional`, service gọi `outboxWriter.write("VISIT", visitId, new VisitCheckedInEvent(...))` ([OutboxWriter.java:46](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/outbox/OutboxWriter.java#L46)). Method này có `Propagation.MANDATORY`, nghĩa là bắt buộc phải gọi bên trong một giao dịch đang chạy.
2. Dòng `outbox_events` (`PENDING`) được commit **cùng lúc** với dữ liệu nghiệp vụ: hoặc cả hai được lưu, hoặc không cái nào.
3. [OutboxRelay.publishPending](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/outbox/OutboxRelay.java#L53) chạy mỗi 500 ms:
   - lấy lô `PENDING` bằng `FOR UPDATE SKIP LOCKED`;
   - gửi lên exchange `clinic.events` với routing key của sự kiện;
   - chờ RabbitMQ xác nhận (publisher confirm) rồi đánh dấu `PUBLISHED`.

**Vì sao không gọi `rabbitTemplate` trực tiếp:** nếu gửi ngay trong method, có hai trường hợp hỏng:
- RabbitMQ sập: thao tác nghiệp vụ lỗi theo, dù CSDL vẫn chạy tốt.
- Gửi xong mà giao dịch rollback: sự kiện "ma" đã đi, dữ liệu thì không có.

Outbox tránh được cả hai.

### 7.2. Topology **[Khởi]**: [EventRouting.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/EventRouting.java), [RabbitCommonConfig.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java)

- Exchange `clinic.events` kiểu **topic**. Mỗi service nhận có **queue riêng** tên `<service>.<routing-key>`, ví dụ `notification-service.visit.checked_in`. Một sự kiện nhờ vậy tới được nhiều service, mỗi service xử lý độc lập.
- Queue khai báo bằng `buildDurableQueue(name)`:
  - `durable`: không mất khi RabbitMQ khởi động lại;
  - `x-dead-letter-exchange = clinic.events.dlx`: hết lượt thử lại thì tin nhắn chuyển sang `<queue>.dlq` để người xem xét.
- Retry: `spring.rabbitmq.listener.simple.retry` với `max-retries: 3`, `initial-interval: 1000ms`, `multiplier: 2`. Nghĩa là xử lý lần đầu rồi thử lại sau 1 s, 2 s, 4 s; `default-requeue-rejected: false` để không quay vòng vô hạn.
- Payload là record Java trong `common-library/event`, gửi dạng JSON qua `JacksonJsonMessageConverter`. Converter chỉ tin package `com.vetclinic.common.event`.

### 7.3. Nhận: consumer idempotent

RabbitMQ giao **ít nhất một lần** (at-least-once): một tin nhắn có thể tới hai lần. Vì vậy phía nhận phải chống làm trùng.

- Service có CSDL bọc xử lý trong [IdempotentConsumer.run](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/processed/IdempotentConsumer.java#L35) **[Hiển]**: `processed_events(event_id, consumer)` và thay đổi nghiệp vụ nằm trong cùng giao dịch, nên gặp lại sự kiện thì bỏ qua.
- notification-service không có CSDL nên dùng [ProcessedEvents.runOnce](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/service/ProcessedEvents.java#L28) trong bộ nhớ **[Khởi]**.

## 8. Tự kiểm tra

1. Client tự gửi header `X-User-Roles: ADMIN` thì chuyện gì xảy ra? Dòng code nào chặn?
2. Vì sao service con không cần kiểm tra lại chữ ký JWT?
3. Gọi `http://localhost:8080/internal/users/...` từ trình duyệt nhận gì? Vì sao?
4. `lb://clinical-service` được phân giải thành địa chỉ thật ở đâu?
5. Vì sao Feign phải gọi ngoài `@Transactional`?
6. Vì sao phát sự kiện qua bảng outbox chứ không gửi RabbitMQ ngay trong method?
7. Sự kiện bị giao hai lần thì consumer làm gì?

## 9. Thử tận tay

```bash
# 1. Không token -> 401 tại Gateway
curl -i http://localhost:8080/api/v1/auth/me
# 2. Giả header -> vẫn 401 (Gateway xóa header)
curl -i -H "X-User-Id: 00000000-0000-0000-0000-000000000001" -H "X-User-Roles: ADMIN" http://localhost:8080/api/v1/staff
# 3. Endpoint nội bộ không ra ngoài được -> 404
curl -i http://localhost:8080/internal/users/doctors
# 4. Đăng nhập rồi dán accessToken vào https://jwt.io để xem claim userId, roles, exp
curl -s -X POST http://localhost:8080/api/v1/auth/login -H "Content-Type: application/json" -d '{"username":"letan_hoa","password":"Admin@123"}'
# 5. Sai vai trò -> 403 (Lễ tân gọi API của Admin)
curl -i -H "Authorization: Bearer <token lễ tân>" http://localhost:8080/api/v1/staff
```
