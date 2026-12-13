# UC-P01 (2/3): Làm mới phiên (Refresh Token Rotation) và Đăng xuất **[Khởi]**

> Mục tiêu: Access Token hết hạn sau 30 phút; FE dùng Refresh Token đổi lấy cặp token **mới** mà người dùng không phải đăng nhập lại. Mỗi Refresh Token **chỉ dùng được một lần**. Nếu một token đã dùng bị đem ra dùng lại, hệ thống coi là bị đánh cắp và **đăng xuất mọi thiết bị**.

## 1. Lời gọi từ FE

```http
POST /api/v1/auth/refresh        { "refreshToken": "8b0c...-uuid" }
POST /api/v1/auth/logout         { "refreshToken": "8b0c...-uuid" }
```

- FE tự gọi `/refresh` khi một API bất kỳ trả 401 ([client.js:46](../../../fe/src/api/client.js#L46)), rồi gọi lại API cũ đúng một lần.
- Biến `refreshing` đảm bảo **chỉ một lời gọi refresh** chạy tại một thời điểm. Nếu 3 API cùng nhận 401, cả 3 đợi chung một Promise. Gửi 3 refresh song song với cùng token thì backend sẽ coi 2 cái sau là dùng lại token và đăng xuất người dùng.
- Cả hai API đều **công khai**: lúc refresh thì Access Token đã hết hạn nên không gửi được.

## 2. Đi qua những file nào

| # | File | Method |
|---|---|---|
| 1 | [JwtAuthenticationFilter.java](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L61) | path công khai, cho qua |
| 2 | [AuthController.java:49](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L49) | `refresh`, `logout` (L56) |
| 3 | [AuthServiceImpl.java:94](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L94) | `refresh`, `logout` (L133), `handleTokenReuse` (L139), `issueRefreshToken` (L146) |
| 4 | [TokenHasher.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/TokenHasher.java) | `hashSha256` |
| 5 | [RefreshTokenRepository.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/RefreshTokenRepository.java) | `findByTokenHashWithUser` L18, `revokeIfActive` L26, `revokeByTokenHash` L30, `revokeAllUserTokens` L35 |
| 6 | [RefreshToken.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/RefreshToken.java) | entity bảng `refresh_tokens` |
| 7 | [JwtTokenProvider.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/JwtTokenProvider.java#L33) | `generateAccessToken` |

## 3. Sơ đồ tuần tự: refresh

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant AC as AuthController
    participant AS as AuthServiceImpl<br/>@Transactional(noRollbackFor = AppException)
    participant RT as RefreshTokenRepository
    participant JW as JwtTokenProvider

    GW->>AC: POST /auth/refresh {refreshToken}
    AC->>AS: refresh(token)
    AS->>RT: findByTokenHashWithUser(SHA-256(token))
    RT-->>AS: không thấy → AUTH_1104
    alt token.revoked = true (đã dùng / đã logout)
        AS->>RT: revokeAllUserTokens(userId)
        AS-->>AC: AUTH_1105 (đăng xuất mọi thiết bị)
    else hết hạn
        AS->>RT: revokeIfActive(id)
        AS-->>AC: AUTH_1106
    end
    AS->>RT: revokeIfActive(id)  // UPDATE ... WHERE revoked = false
    alt trả về 0 dòng (request khác vừa thắng)
        AS->>RT: revokeAllUserTokens(userId)
        AS-->>AC: AUTH_1105
    end
    AS->>AS: user bị khóa? → revokeAll + AUTH_1107
    AS->>RT: save(RefreshToken mới)
    AS->>JW: generateAccessToken(user)
    AS-->>AC: TokenRefreshResponse{accessToken, refreshToken mới}
    AC-->>GW: 200
```

## 4. Giải thích code

### 4.1. `refresh` ([AuthServiceImpl.java:94-131](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L94))

```java
@Transactional(noRollbackFor = AppException.class)
public TokenRefreshResponse refresh(String tokenStr) {
    RefreshToken token = refreshTokenRepository.findByTokenHashWithUser(TokenHasher.hashSha256(tokenStr))
            .orElseThrow(() -> new AppException(ErrorCode.REFRESH_TOKEN_NOT_FOUND));     // AUTH_1104
    User user = token.getUser();

    if (token.isRevoked()) {                         // 1. token cũ bị dùng lại -> nghi đánh cắp
        throw handleTokenReuse(user);
    }
    if (token.getExpiryDate().isBefore(Instant.now())) {   // 2. hết hạn 7 ngày
        refreshTokenRepository.revokeIfActive(token.getId());
        throw new AppException(ErrorCode.REFRESH_TOKEN_EXPIRED);                          // AUTH_1106
    }
    if (refreshTokenRepository.revokeIfActive(token.getId()) == 0) {   // 3. thu hồi NGUYÊN TỬ
        throw handleTokenReuse(user);
    }
    if (!isUsable(user)) {                           // 4. bị khóa sau khi cấp token
        refreshTokenRepository.revokeAllUserTokens(user.getId());
        AccountRules.assertUsable(user);             // ném AUTH_1107
    }
    String newToken = issueRefreshToken(user);       // 5. XOAY VÒNG: token mới
    return new TokenRefreshResponse(jwtTokenProvider.generateAccessToken(user), newToken, ...);
}
```

**Điểm 1: `noRollbackFor = AppException.class`, chỗ hay bị hỏi.**
- Mặc định `@Transactional` **rollback khi gặp RuntimeException**, và `AppException` là RuntimeException.
- Ở nhánh nghi đánh cắp, code gọi `revokeAllUserTokens` (ghi CSDL) **rồi** mới ném `AUTH_1105`. Nếu để mặc định, giao dịch sẽ rollback luôn việc thu hồi: kẻ gian vẫn giữ được phiên.
- `noRollbackFor` yêu cầu: gặp `AppException` thì vẫn **commit** các lệnh đã ghi, sau đó mới trả lỗi.

**Điểm 2: thu hồi nguyên tử chống đua tranh.**

```java
@Query("update RefreshToken rt set rt.revoked = true where rt.id = :id and rt.revoked = false")
int revokeIfActive(@Param("id") Long id);
```

Hai request đồng thời cùng một token đều đọc được `revoked = false` ở bước 1. Nếu chỉ kiểm tra rồi đặt cờ trong Java, cả hai cùng đi tiếp và sinh **hai** token hợp lệ. Câu `UPDATE ... WHERE revoked = false` do MySQL khóa dòng nên **chỉ một câu đổi được 1 dòng**. Câu kia nhận `0` và bị coi là dùng lại token.

**Điểm 3: vì sao dùng lại token lại đăng xuất mọi thiết bị.** Token chỉ dùng một lần, nên nếu token cũ xuất hiện lại thì hoặc kẻ gian đã dùng trước (người thật đang dùng token cũ), hoặc người thật dùng trước (kẻ gian đang dùng token cũ). Server không biết ai là ai, nên thu hồi toàn bộ phiên của tài khoản và bắt cả hai đăng nhập lại. Người thật biết mật khẩu nên đăng nhập lại được; kẻ gian thì không.

**Điểm 4:** `revokeAllUserTokens` có `@Modifying(clearAutomatically = true, flushAutomatically = true)`:
- `flush` trước để các thay đổi đang chờ trong bộ nhớ Hibernate được ghi xuống DB trước câu UPDATE hàng loạt;
- `clear` sau để Hibernate không giữ bản `RefreshToken` cũ (`revoked = false`) trong bộ nhớ.

### 4.2. `logout` ([dòng 133](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L133))

```java
@Transactional
public void logout(String refreshToken) {
    refreshTokenRepository.revokeByTokenHash(TokenHasher.hashSha256(refreshToken));
}
```

- **Idempotent:** gửi token không tồn tại / đã thu hồi vẫn trả 200 ("Đăng xuất thành công"), không lộ token nào hợp lệ.
- Đăng xuất **chỉ thu hồi Refresh Token**. Access Token (JWT) không lưu ở server nên vẫn dùng được tới khi hết hạn (≤ 30 phút). Đây là đánh đổi của JWT không trạng thái; FE xóa token khỏi bộ nhớ trình duyệt ngay.

### 4.3. Những nơi khác thu hồi mọi phiên

`revokeAllUserTokens` còn được gọi khi:
- đổi mật khẩu ([02_HO_SO_DOI_MAT_KHAU_UC-P02](../02_HO_SO_DOI_MAT_KHAU_UC-P02/README.md));
- Admin khóa / ngừng tài khoản, đổi vai trò, reset mật khẩu ([03_QUAN_LY_NHAN_SU_UC-P07](../03_QUAN_LY_NHAN_SU_UC-P07/02_KHOA_MO_KHOA_TAI_KHOAN_EX17.md)).

Sau đó, lần refresh tiếp theo của người đó nhận `AUTH_1105`, và FE đưa họ về trang đăng nhập.

## 5. Dữ liệu thay đổi

| Tình huống | `refresh_tokens` |
|---|---|
| Refresh thành công | dòng cũ `revoked = 1`; thêm dòng mới |
| Dùng lại token | mọi dòng của user `revoked = 1` |
| Logout | dòng đó `revoked = 1` |

## 6. Mã lỗi

| Mã | HTTP | Khi nào |
|---|---|---|
| `AUTH_1104` | 401 | token không có trong CSDL |
| `AUTH_1105` | 401 | token đã thu hồi bị dùng lại, hoặc thua cuộc đua refresh đồng thời |
| `AUTH_1106` | 401 | quá 7 ngày |
| `AUTH_1107` | 401 | tài khoản bị khóa sau khi cấp token |

## 7. Thử tận tay

```bash
LOGIN=$(curl -s -X POST http://localhost:8080/api/v1/auth/login -H "Content-Type: application/json" -d '{"username":"admin","password":"Admin@123"}')
RT=$(echo "$LOGIN" | sed -E 's/.*"refreshToken":"([^"]+)".*/\1/')
# Lần 1: thành công, nhận token mới
curl -s -X POST http://localhost:8080/api/v1/auth/refresh -H "Content-Type: application/json" -d "{\"refreshToken\":\"$RT\"}"
# Lần 2 cùng token cũ: AUTH_1105, đồng thời mọi phiên của admin bị thu hồi
curl -s -X POST http://localhost:8080/api/v1/auth/refresh -H "Content-Type: application/json" -d "{\"refreshToken\":\"$RT\"}"
```

```sql
SELECT id, revoked, expiry_date FROM pet_clinic_auth_db.refresh_tokens
WHERE user_id = (SELECT id FROM pet_clinic_auth_db.users WHERE username='admin') ORDER BY id DESC LIMIT 5;
```

Kiểm thử tự động: `e2e/backend_v4` có ca "refresh token dùng lại".

## 8. Tự kiểm tra

1. Bỏ `noRollbackFor` thì nhánh dùng lại token sai ở đâu?
2. Vì sao không viết `if (!token.isRevoked()) { token.setRevoked(true); save(token); }`?
3. Đăng xuất xong, Access Token cũ còn gọi API được không? Bao lâu?
4. Vì sao FE phải xếp hàng các lời gọi refresh?
5. Admin khóa tài khoản đang đăng nhập thì người đó bị đá ra lúc nào?
