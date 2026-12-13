# UC-P01 (3/3): Chủ nuôi tự đăng ký tài khoản **[Khởi]**

> Mục tiêu: khách tự tạo tài khoản `PET_OWNER` trên Portal; **tên đăng nhập = số điện thoại**. Lễ tân tạo tài khoản khách tại quầy cũng dùng chung method lõi `persistNewOwner` (khác kênh: `AT_CLINIC`).

## 1. Lời gọi từ FE

```http
POST /api/v1/auth/register            (công khai)
{ "password": "Matkhau123", "fullName": "Trần Văn A", "phoneNumber": "0912345678",
  "email": "a@example.com", "address": "Cầu Giấy, Hà Nội" }
```

FE: `auth.register` ([endpoints.js:13](../../../fe/src/api/endpoints.js#L13)). Lễ tân tạo khách: `POST /api/v1/auth/users` (vai trò `RECEPTIONIST` / `ADMIN`, [UserController.java:56](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/UserController.java#L56)).

## 2. Đi qua những file nào

| # | File | Method |
|---|---|---|
| 1 | [JwtAuthenticationFilter.java](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L61) | `/auth/register` công khai |
| 2 | [AuthController.java:42](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L42) | `register` → **201** |
| 3 | [RegisterRequest.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/dto/request/RegisterRequest.java) + [ValidationPatterns.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/constant/ValidationPatterns.java) | regex mật khẩu, SĐT |
| 4 | [UserServiceImpl.java:132](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L132) | `register` → `persistNewOwner` (L142) → `saveAndFlush` (L447) |
| 5 | `UserProfileRepository`, `UserRepository`, `RoleRepository`, [PetOwnerProfileRepository.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/PetOwnerProfileRepository.java) | kiểm tra trùng, `fetchNextCustomerNumber` |
| 6 | [User.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/User.java) | `addRole`, `setProfile`, `setPetOwnerProfile` (cascade) |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant AC as AuthController
    participant US as UserServiceImpl (TX)
    participant DB as pet_clinic_auth_db

    GW->>AC: POST /auth/register (công khai)
    AC->>AC: @Valid RegisterRequest (regex SĐT, mật khẩu)
    AC->>US: register(request)
    US->>US: persistNewOwner(..., ONLINE)
    US->>DB: existsByPhoneNumber → AUTH_1102
    US->>DB: existsByUsername (= SĐT) → AUTH_1109
    US->>DB: existsByEmailIgnoreCase → SYS_1001
    US->>DB: roles WHERE code = PET_OWNER
    US->>DB: SELECT MAX(customer_code)+1 → "KH0007"
    US->>DB: saveAndFlush(User) → INSERT users, user_roles, user_profiles, pet_owner_profiles
    DB-->>US: trùng UNIQUE (đua tranh) → AUTH_1109
    US-->>AC: UserResponse
    AC-->>GW: 201 ApiResponse.created
```

## 4. Giải thích code

### 4.1. Validate đầu vào

```java
@Pattern(regexp = ValidationPatterns.PASSWORD, ...)   // ^(?=.*[A-Za-z])(?=.*\d).{8,72}$  : 8-72 ký tự, có chữ và số
@Pattern(regexp = ValidationPatterns.PHONE, ...)      // ^0\d{9}$                          : 10 số, bắt đầu bằng 0
```

DTO **không có** trường `username` hay `roleCode`. Người ngoài không thể tự gửi `"roleCode": "ADMIN"` để cấp quyền cho mình, vì `register` luôn gán `PET_OWNER`.

### 4.2. `persistNewOwner` ([UserServiceImpl.java:142-182](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L142))

```java
requireEncodablePassword(request.password());                // ≤ 72 byte (ký tự có dấu chiếm 2-3 byte)
String phone = request.phoneNumber().trim();
String username = hasText(request.username()) ? request.username().trim() : phone;   // mặc định = SĐT

if (userProfileRepository.existsByPhoneNumber(phone))  throw AUTH_1102;   // kiểm tra SĐT trước: thông báo đúng ý người dùng
if (userRepository.existsByUsername(username))          throw AUTH_1109;
if (email != null && ...existsByEmailIgnoreCase(email)) throw SYS_1001 "Email đã được sử dụng...";

Role role = roleRepository.findByCode(RoleCode.PET_OWNER)...;
User user = User.builder().username(username)
        .passwordHash(passwordEncoder.encode(request.password()))   // BCrypt strength 12
        .status(UserStatus.ACTIVE).build();
user.addRole(role);                                               // user_roles
user.setProfile(UserProfile.builder()...fullName/phone/email/address...build());       // user_profiles
user.setPetOwnerProfile(PetOwnerProfile.builder()
        .customerCode(String.format("KH%04d", petOwnerProfileRepository.fetchNextCustomerNumber()))
        .registeredChannel(channel)                               // ONLINE (tự đăng ký) / AT_CLINIC (Lễ tân)
        .build());
return saveAndFlush(user);
```

- **Một tài khoản = 4 bảng:** `users` (đăng nhập), `user_roles`, `user_profiles` (thông tin cá nhân), `pet_owner_profiles` (mã KH, kênh đăng ký). Entity `User` khai báo quan hệ có `cascade`, nên `saveAndFlush(user)` INSERT cả 4 bảng **trong một giao dịch**.
- **Khóa chính UUIDv7** (`BINARY(16)`) do Hibernate sinh ở ứng dụng (`@UuidGenerator(style = VERSION_7)` trên `User.id`): UUID có phần đầu là thời gian, nên các bản ghi mới chèn vào cuối chỉ mục, không làm phân mảnh B-Tree như UUIDv4.
- **Mã khách hàng `KH0007`:**
  - lấy bằng `SELECT COALESCE(MAX(CAST(SUBSTRING(customer_code,3) AS UNSIGNED)),0) + 1`;
  - hai quầy tạo cùng lúc có thể ra cùng số, nhưng cột `customer_code` có **UNIQUE**, nên người chậm hơn nhận lỗi và bấm lại.

### 4.3. `saveAndFlush`: chốt chặn cuối là UNIQUE của CSDL ([dòng 447](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L447))

```java
try {
    return userRepository.saveAndFlush(user);
} catch (DataIntegrityViolationException e) {
    throw new AppException(ErrorCode.USERNAME_ALREADY_EXISTS, "Tên đăng nhập, số điện thoại hoặc email đã tồn tại");
}
```

Hai người đăng ký cùng một SĐT **cùng lúc** đều qua được `existsByPhoneNumber` (lúc đó chưa ai lưu). Bước kiểm tra bằng Java chỉ để báo lỗi đẹp; ràng buộc `UNIQUE` trong `schema_init.sql` mới là thứ chặn chắc chắn. `saveAndFlush` (chứ không `save`) để lỗi xảy ra **ngay tại đây** và đổi được thành `AppException`, thay vì nổ lúc commit thành lỗi 500.

### 4.4. Không phát sự kiện

Tạo khách mới không cần báo service khác: appointment / clinical chỉ cần biết khách khi khách đặt lịch hoặc được tiếp nhận, và lúc đó họ gọi Feign `/internal/users/{id}` hoặc nhận tên qua request. Khi khách **sửa** hồ sơ thì có sự kiện, xem [UC-P02](../02_HO_SO_DOI_MAT_KHAU_UC-P02/README.md).

## 5. Dữ liệu thay đổi

`users` (status `ACTIVE`), `user_roles` (PET_OWNER), `user_profiles`, `pet_owner_profiles` (`customer_code`, `registered_channel = ONLINE`).

## 6. Mã lỗi

| Mã | HTTP | Khi nào |
|---|---|---|
| `SYS_1001` | 400 | sai định dạng SĐT / mật khẩu, email trùng |
| `AUTH_1102` | 409 | SĐT đã đăng ký |
| `AUTH_1109` | 409 | tên đăng nhập trùng / trùng UNIQUE khi đua tranh |

## 7. Thử tận tay

```bash
curl -s -X POST http://localhost:8080/api/v1/auth/register -H "Content-Type: application/json" \
  -d '{"password":"Matkhau123","fullName":"Khách Thử","phoneNumber":"0900000123"}'
# Đăng nhập bằng SĐT
curl -s -X POST http://localhost:8080/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"username":"0900000123","password":"Matkhau123"}'
```

```sql
SELECT u.username, p.full_name, o.customer_code, o.registered_channel
FROM pet_clinic_auth_db.users u
JOIN pet_clinic_auth_db.user_profiles p ON p.user_id = u.id
JOIN pet_clinic_auth_db.pet_owner_profiles o ON o.user_id = u.id
ORDER BY o.customer_code DESC LIMIT 3;
```

## 8. Tự kiểm tra

1. Vì sao `RegisterRequest` không có trường vai trò?
2. Đã có `existsByPhoneNumber` rồi, vì sao vẫn phải bắt `DataIntegrityViolationException`?
3. Vì sao dùng `saveAndFlush` mà không `save`?
4. Mã `KH%04d` lấy bằng `MAX + 1` có an toàn khi tạo đồng thời không? Cái gì cứu?
5. Một tài khoản khách ghi vào mấy bảng? Vì sao tách ra?
