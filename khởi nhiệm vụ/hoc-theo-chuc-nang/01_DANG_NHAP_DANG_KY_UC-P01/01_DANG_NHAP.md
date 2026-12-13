# UC-P01 (1/3): Đăng nhập **[Khởi]**

> Mục tiêu: nhập tên đăng nhập + mật khẩu, nhận về **Access Token** (JWT 30 phút) và **Refresh Token** (7 ngày).
> Trước khi đọc: [00_DUONG_DI_CHUNG](../00_DUONG_DI_CHUNG/README.md).

## 1. Lời gọi từ FE

```http
POST http://localhost:8080/api/v1/auth/login
Content-Type: application/json

{ "username": "letan_hoa", "password": "Admin@123" }
```

Khai báo FE: `auth.login` ([endpoints.js:12](../../../fe/src/api/endpoints.js#L12)). Đây là API công khai nên không gửi `Authorization`.

## 2. Đi qua những file nào

| # | Tầng | File | Method / dòng |
|---|---|---|---|
| 1 | Gateway | [application.yml](../../../vetclinic-backend/api-gateway/src/main/resources/application.yml) | route `auth-service` (`/api/v1/auth/**`) |
| 2 | Gateway | [JwtAuthenticationFilter.java](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L61) | `filter`: path công khai, cho qua không cần JWT |
| 3 | auth | [CommonSecurityConfig.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/CommonSecurityConfig.java) | `permitAll` vì nằm trong `vetclinic.security.public-paths` |
| 4 | auth | [AuthController.java:36](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L36) | `login(@Valid LoginRequest)` |
| 5 | auth | [LoginRequest.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/dto/request/LoginRequest.java) | `@NotBlank`, `@Size` |
| 6 | auth | [AuthServiceImpl.java:61](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L61) | `login` |
| 7 | auth | [LoginAttemptService.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/LoginAttemptService.java) | `assertNotBlocked`, `recordFailure`, `resetFailedAttempts` |
| 8 | auth | [UserRepository.java:28](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/UserRepository.java#L28) | `findByUsername`, `updateLastLoginTime` |
| 9 | auth | [AccountRules.java:44](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/AccountRules.java#L44) | `assertUsable`, `exceedsBcryptLimit` |
| 10 | auth | [TokenHasher.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/TokenHasher.java) | `hashSha256` |
| 11 | auth | [JwtTokenProvider.java:33](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/JwtTokenProvider.java#L33) | `generateAccessToken` |
| 12 | DB | `pet_clinic_auth_db` | `users`, `user_roles`, `user_profiles`, `staff_profiles`, `refresh_tokens` |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant AC as AuthController
    participant AS as AuthServiceImpl
    participant LA as LoginAttemptService (Caffeine)
    participant UR as UserRepository
    participant PE as PasswordEncoder (BCrypt 12)
    participant RT as RefreshTokenRepository
    participant JW as JwtTokenProvider

    GW->>AC: POST /api/v1/auth/login (path công khai, không kiểm tra JWT)
    AC->>AC: @Valid LoginRequest → lỗi thì 400 SYS_1001
    AC->>AS: login(request)
    AS->>LA: assertNotBlocked(username)
    LA-->>AS: ≥ 5 lần sai → AUTH_1112 (429)
    AS->>UR: findByUsername(username)
    AS->>PE: matches(password, hash hoặc dummyHash)
    alt không có user hoặc sai mật khẩu
        AS->>LA: recordFailure(username)
        AS-->>AC: AppException AUTH_1103 (401)
    end
    AS->>AS: AccountRules.assertUsable(user) → LOCKED/INACTIVE: AUTH_1107
    AS->>LA: resetFailedAttempts(username)
    AS->>UR: updateLastLoginTime(id, now)
    AS->>RT: save(RefreshToken{tokenHash = SHA-256(uuid), expiry = now + 7d})
    AS->>JW: generateAccessToken(user)
    JW-->>AS: JWT HS256 (userId, roles, username, fullName, roomNumber, exp = 30')
    AS-->>AC: AuthResponse
    AC-->>GW: 200 ApiResponse{accessToken, refreshToken, tokenType, expiresIn, user}
```

## 4. Giải thích code từng bước

### Bước 1–3: Gateway và Security cho qua

`/api/v1/auth/login` nằm trong danh sách công khai của **cả Gateway** (`vetclinic.gateway.public-paths`) **lẫn auth-service** (`vetclinic.security.public-paths` trong [auth application.yml](../../../vetclinic-backend/auth-service/src/main/resources/application.yml#L56)). Phải khai báo ở cả hai nơi: Gateway cho qua nhưng nếu service không `permitAll` thì vẫn trả 401.

### Bước 4: Controller

```java
@PostMapping("/login")
public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
    return ResponseEntity.ok(ApiResponse.success("Đăng nhập thành công", authService.login(request)));
}
```

- `@RequestBody`: Jackson 3 đọc JSON thành record `LoginRequest`.
- `@Valid` kiểm tra `@NotBlank`, `@Size(max = 128)`. Sai thì `GlobalExceptionHandler` trả 400 `SYS_1001` kèm `data = {"password": "Mật khẩu không được để trống"}`.
- Controller **mỏng**: không có logic nghiệp vụ, chỉ gọi service và gói `ApiResponse`.

### Bước 5–9: `AuthServiceImpl.login` ([dòng 61–88](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L61))

```java
@Transactional
public AuthResponse login(LoginRequest request) {
    String username = request.username().trim();
    loginAttemptService.assertNotBlocked(username);                       // (a)

    User user = userRepository.findByUsername(username).orElse(null);
    boolean passwordMatches = matches(request.password(),
            user == null ? dummyHash : user.getPasswordHash());            // (b)
    if (user == null || !passwordMatches) {
        loginAttemptService.recordFailure(username);
        throw new AppException(ErrorCode.INVALID_CREDENTIALS);            // (c)
    }

    AccountRules.assertUsable(user);                                      // (d)
    loginAttemptService.resetFailedAttempts(username);

    userRepository.updateLastLoginTime(user.getId(), Instant.now());      // (e)
    String refreshToken = issueRefreshToken(user);                        // (f)
    return new AuthResponse(jwtTokenProvider.generateAccessToken(user),   // (g)
            refreshToken, TOKEN_TYPE, jwtTokenProvider.getAccessTokenTtlSeconds(), userMapper.toResponse(user));
}
```

**(a) Chống dò mật khẩu (brute force).** [LoginAttemptService](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/LoginAttemptService.java) dùng cache **Caffeine** trong bộ nhớ:
- khóa là `username` viết thường; giá trị là số lần sai;
- `expireAfterWrite(15 phút)`: 15 phút sau lần sai cuối thì tự xóa;
- đạt `max-login-attempts: 5` thì `AUTH_1112` (HTTP 429 Too Many Requests);
- `maximumSize(10_000)`: kẻ tấn công thử username ngẫu nhiên cũng không làm phình bộ nhớ;
- không ghi trạng thái khóa vào DB, để người lạ không thể khóa vĩnh viễn tài khoản admin.

Bộ đếm nằm ngoài CSDL nên **không bị rollback** khi `throw AppException` ở (c).

**(b) Hash giả `dummyHash`.** Nếu username không tồn tại mà trả lỗi ngay, request đó nhanh hơn hẳn (không tốn ~200 ms chạy BCrypt). Kẻ tấn công đo thời gian là biết username nào có thật. Vì vậy vẫn chạy `matches` với một hash giả tạo sẵn ở constructor. Hàm `matches` còn trả `false` ngay nếu mật khẩu dài hơn **72 byte** (`exceedsBcryptLimit`), vì Spring Security 7 ném exception với chuỗi dài hơn giới hạn của BCrypt.

**(c) Một thông báo chung `AUTH_1103`** cho cả "sai username" lẫn "sai mật khẩu", để không lộ tài khoản nào tồn tại.

**(d) Kiểm tra trạng thái SAU khi đúng mật khẩu.** `assertUsable`: `LOCKED` / `INACTIVE` → `AUTH_1107`. Làm sau để người không biết mật khẩu không dò được tài khoản nào đang bị khóa.

**(e) `updateLastLoginTime`** là câu `UPDATE` trực tiếp (`@Modifying`). Đặt ở đầu giao dịch để tránh deadlock khi một người đăng nhập đồng thời nhiều nơi.

**(f) `issueRefreshToken`** ([dòng 146](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L146)):

```java
String raw = UUID.randomUUID().toString();                 // token gốc: chuỗi ngẫu nhiên, KHÔNG phải JWT
refreshTokenRepository.save(RefreshToken.builder()
        .user(user)
        .tokenHash(TokenHasher.hashSha256(raw))            // CSDL chỉ giữ bản băm
        .expiryDate(Instant.now().plus(jwtProperties.refreshTokenTtl()))   // 7 ngày
        .revoked(false).build());
return raw;                                                // trả token gốc cho client đúng 1 lần
```

Chỉ lưu SHA-256: lộ bảng `refresh_tokens` cũng không dùng được token, giống nguyên tắc lưu mật khẩu. Dùng SHA-256 chứ không BCrypt vì token đã ngẫu nhiên 122 bit, không cần làm chậm, và phải **tra cứu theo hash** (BCrypt có salt ngẫu nhiên nên không tra được).

**(g) `JwtTokenProvider.generateAccessToken`** ([dòng 33](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/JwtTokenProvider.java#L33)):

```java
Jwts.builder()
    .id(UUID.randomUUID().toString())                              // jti
    .subject(String.valueOf(user.getId()))
    .claim("userId", String.valueOf(user.getId()))                 // CHUỖI: jjwt-gson đọc số thành 5.0
    .claim("roles", ["RECEPTIONIST", ...])                         // DANH SÁCH, không tiền tố ROLE_
    .claim("username", ...).claim("fullName", ...).claim("roomNumber", ...)
    .issuedAt(now).expiration(now + 30 phút)
    .signWith(signingKey, Jwts.SIG.HS256)                          // chỉ định HS256: khóa 64 byte sẽ tự chọn HS512
    .compact();
```

- Ký bằng `JWT_SECRET` (biến môi trường, ≥ 32 byte). Gateway và notification-service dùng **cùng khóa** để kiểm tra chữ ký.
- `fullName`, `roomNumber` giúp FE hiện tên và phòng mà không phải gọi thêm API.

### Bước kết thúc: giao dịch

`@Transactional` bao `UPDATE last_login_time` + `INSERT refresh_tokens`, nên hai lệnh cùng commit. Nếu (c) hoặc (d) ném `AppException`, giao dịch rollback; khi đó chưa có lệnh ghi nào nên không mất gì.

## 5. Dữ liệu thay đổi

| Bảng | Thay đổi |
|---|---|
| `users` | `last_login_time = now` |
| `refresh_tokens` | thêm 1 dòng (`token_hash`, `expiry_date`, `revoked = 0`, `user_id`) |
| Bộ nhớ (Caffeine) | tăng hoặc xóa bộ đếm sai |

Không phát sự kiện RabbitMQ.

## 6. Mã lỗi

| Mã | HTTP | Khi nào |
|---|---|---|
| `SYS_1001` | 400 | thiếu username / password |
| `AUTH_1103` | 401 | sai username hoặc mật khẩu |
| `AUTH_1107` | 401 | tài khoản `LOCKED` / `INACTIVE` |
| `AUTH_1112` | 429 | sai 5 lần liên tiếp, chờ 15 phút |

## 7. Thử tận tay

```bash
curl -s -X POST http://localhost:8080/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"username":"letan_hoa","password":"Admin@123"}'
# Sai 6 lần liên tiếp -> lần thứ 6 nhận AUTH_1112
for i in 1 2 3 4 5 6; do curl -s -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" -d '{"username":"letan_hoa","password":"sai"}'; echo; done
```

```sql
-- Xem token vừa cấp (chỉ thấy hash)
SELECT id, HEX(user_id), token_hash, expiry_date, revoked FROM pet_clinic_auth_db.refresh_tokens ORDER BY id DESC LIMIT 3;
```

Dán `accessToken` vào https://jwt.io để xem claim. Phần chữ ký sẽ báo "invalid" vì trang không biết `JWT_SECRET`, đó là bình thường.

## 8. Tự kiểm tra

1. Vì sao có `dummyHash`? Bỏ đi thì kẻ tấn công biết được gì?
2. Vì sao `AUTH_1107` (bị khóa) chỉ báo sau khi đúng mật khẩu?
3. Vì sao Refresh Token lưu SHA-256 mà không lưu BCrypt?
4. Bộ đếm sai mật khẩu có bị mất khi restart auth-service không? Có chấp nhận được không?
5. Vì sao `userId` trong JWT là chuỗi?
6. Access Token bị lộ thì kẻ gian dùng được bao lâu? Đăng xuất có thu hồi được Access Token không?
