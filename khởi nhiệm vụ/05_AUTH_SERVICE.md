# 05. `auth-service` (cổng 8081)

Phụ trách: Khởi toàn bộ (Tuần 8 khung, Tuần 9 hoàn chỉnh, v4.0 Phase 2 "auth v4").
CSDL: `pet_clinic_auth_db`, 9 bảng.

---

## 1. Mô hình dữ liệu và entity

```
roles (SMALLINT id, code)                         refresh_tokens (BIGINT id, user_id FK, token_hash CHAR(64) UNIQUE,
   ▲                                                              expiry_date, revoked, created_at)
   │ N                                                  ▲ N
user_roles (user_id, role_id, assigned_at)  PK ghép     │
   │ N                                                  │ 1
   ▼ 1                                                  │
users (UUIDv7 BINARY(16) id, username UNIQUE, password_hash, status, last_login_at, version, created_at, updated_at)
   │ 1–1                 │ 1–1                        │ 1–1
   ▼                     ▼                            ▼
user_profiles        staff_profiles (room_number UNIQUE)   pet_owner_profiles (customer_code UNIQUE)
(full_name,              │ 1–1
 phone UNIQUE,           ▼
 email UNIQUE)       veterinarian_profiles (license_number UNIQUE)

outbox_events (sự kiện chờ gửi RabbitMQ – hạ tầng của Hiển, auth ghi vào)
```

| Entity | Bảng | Điểm cần nói |
|---|---|---|
| [User](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/User.java#L39-L143) | `users` | Chỉ thông tin đăng nhập. Id UUIDv7 ([L48-L50](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/User.java#L48-L50)) sắp được theo thời gian; `@Version` ([L75-L77](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/User.java#L75-L77)) chống ghi đè đồng thời; tập vai trò không có setter, đổi bằng `replaceRoles` kiểu so sánh ([L126-L133](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/User.java#L126-L133)) |
| [UserRole](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/UserRole.java#L31-L76) | `user_roles` | Entity riêng thay `@ManyToMany` vì có cột `assigned_at`; khóa ghép `@EmbeddedId` + `@MapsId` |
| [Role](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/Role.java#L23-L54) | `roles` | Bảng danh mục (v4.0 thay ENUM MySQL): thêm vai trò chỉ cần `INSERT` |
| [UserProfile](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/UserProfile.java#L26-L69) | `user_profiles` | Họ tên, SĐT, email; `@MapsId` dùng chung khóa chính với `users` |
| [StaffProfile](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/StaffProfile.java#L25-L85) | `staff_profiles` | Mã NV, chức danh, **phòng làm việc** ([L59-L60](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/StaffProfile.java#L59-L60)) |
| [VeterinarianProfile](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/VeterinarianProfile.java#L24-L73) | `veterinarian_profiles` | Chứng chỉ hành nghề, bắt buộc với vai trò `VETERINARIAN` |
| [PetOwnerProfile](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/PetOwnerProfile.java#L26-L64) | `pet_owner_profiles` | Mã khách `KHxxxx`, kênh đăng ký `ONLINE` / `AT_CLINIC` |
| [RefreshToken](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/RefreshToken.java#L21-L54) | `refresh_tokens` | Chỉ lưu **băm SHA-256** ([L42-L43](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/entity/RefreshToken.java#L42-L43)) |

Vì sao v4.0 tách `users` thành 5 bảng (góp ý GVHD): một bảng `users` to chứa cả số chứng chỉ, mã khách hàng, phòng... thì đa số cột `NULL` với đa số người dùng và trộn "đăng nhập" với "hồ sơ". Tách theo loại người dùng giúp ràng buộc rõ (`license_number NOT NULL UNIQUE` chỉ ở bảng Bác sĩ).

Repository chính: [UserRepository](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/UserRepository.java) (luôn `@EntityGraph` nạp kèm vai trò + hồ sơ vì `open-in-view: false`), [RefreshTokenRepository](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/RefreshTokenRepository.java).

---

## 2. Danh sách API

| Method + đường dẫn | Quyền | Controller → Service |
|---|---|---|
| `POST /api/v1/auth/login` | công khai | [AuthController.login#L36-L39](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L36-L39) → `AuthServiceImpl.login` |
| `POST /api/v1/auth/refresh` | công khai | [L49-L53](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L49-L53) → `AuthServiceImpl.refresh` |
| `POST /api/v1/auth/logout` | công khai | [L56-L60](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L56-L60) → `AuthServiceImpl.logout` |
| `POST /api/v1/auth/register` | công khai | [L42-L46](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L42-L46) → `UserServiceImpl.register` |
| `GET/PUT /api/v1/auth/me`, `POST /auth/change-password` | đã đăng nhập | [L62-L79](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L62-L79) |
| `GET/POST /api/v1/auth/users`, `POST /{id}/reset-password` | ADMIN, RECEPTIONIST | [UserController](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/UserController.java#L30-L71) |
| `POST/GET /api/v1/staff`, `PUT /{id}`, `PUT /{id}/vet-profile` | ADMIN | [StaffController](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/StaffController.java#L32-L84) |
| `GET /api/v1/staff/doctors` | ADMIN, RECEPTIONIST | [L59-L63](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/StaffController.java#L59-L63) |
| `PUT /api/v1/users/{id}/profile`, `/roles`; `POST /{id}/lock|unlock|deactivate` | ADMIN (profile: + RECEPTIONIST) | [AccountController](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AccountController.java#L25-L65) |
| `GET /api/v1/roles` | ADMIN | [RoleController](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/RoleController.java) |
| `GET /internal/users/active-doctors/count`, `/doctors`, `/{id}`, `?ids=` | nội bộ (Feign) | [InternalUserController](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/InternalUserController.java#L25-L55) |

---

## 3. Luồng 1: Đăng nhập

```
FE ──POST /api/v1/auth/login {username, password}──► Gateway (public, không kiểm JWT, xóa X-User-*)
   ──► AuthController.login (@Valid LoginRequest)
   ──► AuthServiceImpl.login  [@Transactional]
```

[AuthServiceImpl.login#L61-L88](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L61-L88):

| Bước | Dòng | Việc | Tác động CSDL |
|---|---|---|---|
| 1 | L65 | `loginAttemptService.assertNotBlocked(username)`: đã sai ≥ 5 lần trong 15 phút → `AUTH_1112` (429) | Không (bộ nhớ Caffeine: [LoginAttemptService#L32-L37](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/LoginAttemptService.java#L32-L37)) |
| 2 | L67 | `userRepository.findByUsername` nạp kèm `userRoles.role`, `profile`, `staffProfile` | `SELECT` `users` JOIN `user_roles`, `roles`, `user_profiles`, `staff_profiles` |
| 3 | L68 | So mật khẩu bằng BCrypt; username không tồn tại thì so với **hash giả** (L42, L58) để thời gian phản hồi như nhau; mật khẩu > 72 byte thì coi là sai ([L157-L162](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L157-L162)) | Không |
| 4 | L69-L73 | Sai → `recordFailure` + `AUTH_1103` (một thông báo cho cả sai tên và sai mật khẩu) | Không |
| 5 | L76 | `AccountRules.assertUsable`: `LOCKED` / `INACTIVE` → `AUTH_1107`. Kiểm tra **sau** mật khẩu để người lạ không dò được trạng thái tài khoản | Không |
| 6 | L77 | Xóa bộ đếm sai | Không |
| 7 | L79 | `touchLastLogin` | `UPDATE users SET last_login_at = ? WHERE id = ?` (không tăng `version`) |
| 8 | L80 | `issueRefreshToken` ([L146-L155](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L146-L155)): sinh UUID v4 ngẫu nhiên, băm SHA-256 | `INSERT refresh_tokens (user_id, token_hash, expiry_date = now + 7 ngày, revoked = 0)` |
| 9 | L83 | `jwtTokenProvider.generateAccessToken` ([L33-L53](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/JwtTokenProvider.java#L33-L53)) ký HS256, TTL 30 phút | Không |
| 10 | L82-L87 | Trả `AuthResponse {accessToken, refreshToken (bản gốc, chỉ gửi một lần), tokenType, expiresIn, user}` | Commit |

**Chi tiết đã sửa lỗi thật (bước 7):** `touchLastLogin` là câu `UPDATE` chạy **đầu** giao dịch ([UserRepository#L53-L61](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/UserRepository.java#L53-L61)). Nếu để Hibernate tự ghi `last_login_at` lúc commit thì thứ tự thành: `INSERT refresh_tokens` (khóa chia sẻ dòng `users` qua khóa ngoại) rồi `UPDATE users` (cần khóa độc quyền). Hai lần đăng nhập đồng thời của cùng tài khoản khóa chéo nhau → **deadlock** → 409. Đổi thứ tự thì các giao dịch xếp hàng tuần tự trên dòng `users`.

---

## 4. Luồng 2: Làm mới phiên (Refresh Token Rotation)

[AuthServiceImpl.refresh#L94-L131](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L94-L131) với `@Transactional(noRollbackFor = AppException.class)`.

```
           tìm theo SHA-256(token)  ──không thấy──► AUTH_1104
                     │
             revoked = 1 ? ──có──► reuseDetected(): thu hồi MỌI token của user ──► AUTH_1105  (giữ lại việc thu hồi!)
                     │ không
             hết hạn ? ──có──► revokeIfActive(id) ──► AUTH_1106
                     │ không
   UPDATE ... SET revoked=1 WHERE id=? AND revoked=0  trả 0 dòng? ──có──► reuseDetected() ──► AUTH_1105
                     │ 1 dòng
         tài khoản còn ACTIVE ? ──không──► thu hồi hết ──► AUTH_1107
                     │ có
   INSERT token mới + ký Access Token mới ──► trả cặp mới
```

| Dòng | Việc | SQL |
|---|---|---|
| L97 | `findByTokenHashWithUser(sha256(token))` ([repo L18-L20](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/RefreshTokenRepository.java#L18-L20)) | `SELECT rt JOIN users, user_roles, roles, profiles WHERE token_hash = ?` |
| L102-L104 | Token đã thu hồi mà vẫn dùng = nghi bị đánh cắp | `UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ? AND revoked = 0` ([L35-L37](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/RefreshTokenRepository.java#L35-L37)) |
| L107-L110 | Hết hạn | `UPDATE ... WHERE id = ? AND revoked = 0` |
| L114-L116 | **Thu hồi nguyên tử** ([L26-L28](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/RefreshTokenRepository.java#L26-L28)) | `UPDATE refresh_tokens SET revoked = 1 WHERE id = ? AND revoked = 0` |
| L119-L122 | Tài khoản bị khóa sau khi cấp token thì không gia hạn | thu hồi hết |
| L125 | Cấp token mới | `INSERT refresh_tokens` |

Ba ý phải nói được khi bảo vệ:
1. **Vì sao chỉ lưu băm:** lộ bảng `refresh_tokens` cũng không đem token đi dùng được (giống mật khẩu). Dùng SHA-256 chứ không BCrypt vì token là chuỗi ngẫu nhiên 122 bit, không cần làm chậm, và cần tra cứu theo giá trị băm (BCrypt có muối ngẫu nhiên nên không tra được).
2. **Vì sao `UPDATE ... WHERE revoked = false` chứ không đọc rồi ghi:** hai request đồng thời cùng token đều đọc thấy `revoked = 0`; nếu ghi theo entity thì cả hai cùng cấp token mới. Với `UPDATE` có điều kiện, MySQL khóa dòng, chỉ một request nhận "1 dòng", request kia nhận "0 dòng" và bị coi là dùng lại.
3. **Vì sao `noRollbackFor = AppException.class`:** mặc định Spring rollback khi có `RuntimeException`. Nhánh phát hiện đánh cắp vừa ghi "thu hồi toàn bộ" vừa ném `AUTH_1105`; không có `noRollbackFor` thì việc thu hồi bị hoàn tác, kẻ trộm vẫn dùng được token. (CLAUDE.md §6.3, §6.7.)

Hệ quả cho FE: hai tab cùng gọi `/refresh` bằng một token sẽ bị coi là đánh cắp → **FE phải xếp hàng các lời gọi refresh** (Linh đã làm).

## 5. Luồng 3: Đăng xuất

[AuthServiceImpl.logout#L133-L137](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L133-L137): `UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ? AND revoked = 0`. Luôn trả thành công kể cả token lạ (idempotent, không lộ token có tồn tại hay không). Access Token đang cầm vẫn sống tới hết 30 phút (bản chất stateless).

---

## 6. Luồng 4: Chủ nuôi tự đăng ký / Lễ tân tạo khách

- Tự đăng ký: [AuthController.register](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L42-L46) → [UserServiceImpl.register#L132-L139](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L132-L139) (kênh `ONLINE`).
- Lễ tân tạo tại quầy: [UserController.create](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/UserController.java#L56-L61) → [UserServiceImpl.create#L119-L130](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L119-L130) (chỉ cho `PET_OWNER`, kênh `AT_CLINIC`).
- Cả hai vào [persistNewOwner#L142-L182](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L142-L182):

| Bước | Việc | CSDL |
|---|---|---|
| 1 | Mật khẩu ≤ 72 byte | – |
| 2 | Username mặc định = SĐT; kiểm tra trùng SĐT (`AUTH_1102`), username (`AUTH_1109`), email | 3 câu `SELECT EXISTS` |
| 3 | Lấy vai trò `PET_OWNER` | `SELECT roles WHERE code = 'PET_OWNER'` |
| 4 | Dựng `User` + `addRole` + `UserProfile` + `PetOwnerProfile` (mã `KH%04d` từ [nextCustomerNumber](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/PetOwnerProfileRepository.java#L14-L15)) | `SELECT MAX(...)+1` |
| 5 | `saveAndFlush` (cascade) | `INSERT users`, `INSERT user_roles`, `INSERT user_profiles`, `INSERT pet_owner_profiles` trong **một giao dịch** |
| 6 | Trùng do hai request song song lọt qua bước 2 → `DataIntegrityViolationException` → `AUTH_1109` ([L447-L454](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L447-L454)) | Rollback |

Ý cần nói: kiểm tra trùng bằng `SELECT` chỉ để báo lỗi đẹp; **ràng buộc UNIQUE của CSDL mới là chốt chặn thật** khi đồng thời.

## 7. Luồng 5: Admin tạo nhân sự

[StaffController.create](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/StaffController.java#L40-L45) (`hasRole('ADMIN')`) → [StaffServiceImpl.create#L70-L151](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/StaffServiceImpl.java#L70-L151) `@Transactional`:

| Dòng | Việc | CSDL |
|---|---|---|
| L76-L78 | Không cho tạo `PET_OWNER` ở đây | – |
| L80-L82 | Có `VETERINARIAN` mà thiếu `vetProfile` → `AUTH_1108` (kiểm tra **trước** mọi thao tác ghi) | – |
| L88-L103 | Trùng SĐT / username / email / CCCD / **số phòng** (`AUTH_1113`); số phòng viết hoa, chỉ Bác sĩ / KTV có phòng ([AccountRules.normalizeRoom#L53-L61](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/AccountRules.java#L53-L61)) | `SELECT EXISTS` |
| L108-L113 | Nạp các `Role`, chọn vai trò chính (thứ tự enum) để điền chức danh / bộ phận mặc định | `SELECT roles` |
| L115-L146 | Dựng `User` + vai trò + `UserProfile` + `StaffProfile` (mã `NV%04d`) + `VeterinarianProfile` | – |
| L147 | `saveAndFlush` | `INSERT users`, `user_roles` (n dòng), `user_profiles`, `staff_profiles`, `veterinarian_profiles` |
| L148 | `events.profileUpdated(saved)` | `INSERT outbox_events` (`UserProfileUpdatedEvent`, `PENDING`) **cùng giao dịch** |

Sau commit: `OutboxRelay` (Hiển) gửi `user.profile_updated` → appointment / clinical / reporting cập nhật snapshot tên, phòng.

## 8. Luồng 6: Khóa / mở khóa / ngừng tài khoản (khởi đầu EX-17)

[AccountController.lock](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AccountController.java#L48-L52) → [UserServiceImpl.lock#L289-L293](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L289-L293) → [transition#L308-L329](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L308-L329):

| Dòng | Việc | CSDL |
|---|---|---|
| L309-L311 | Không tự khóa chính mình (`AUTH_1114`) | – |
| L312-L319 | Nạp user, kiểm tra chuyển hợp lệ (chỉ khóa tài khoản `ACTIVE`) | `SELECT` |
| L320-L321 | Đổi `status` | `UPDATE users SET status = 'LOCKED', version = version + 1 WHERE id = ? AND version = ?` |
| L322-L325 | Rời `ACTIVE` → thu hồi mọi Refresh Token | `UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?` |
| L326 | `events.statusChanged(user, from, to)` ([UserEventPublisher#L33-L37](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/UserEventPublisher.java#L33-L37)) | `INSERT outbox_events` (`UserStatusChangedEvent`: userId, fullName, from, to, **roles**) |

Sau commit, sự kiện `user.status_changed` tới:
- **clinical-service** (Hiển, `UserStatusChangedListener`): gỡ `doctor_id` các ca `WAITING`, chuyển phiếu sang `UNASSIGNED`, giữ số.
- **notification-service** (Khởi): [onUserStatusChanged](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L421-L437) chỉ xử lý khi `roles` có `VETERINARIAN`, đẩy cảnh báo tới `/topic/role/RECEPTIONIST`: "Bác sĩ X đã bị khóa. Hãy phân công lại...".
- `count` Bác sĩ `ACTIVE` giảm ngay → sức chứa khung giờ đặt lịch giảm (appointment gọi Feign mỗi lần tính).

Vì sao sự kiện mang theo `roles` và `fullName`: consumer không phải gọi ngược auth-service để biết người bị khóa có phải Bác sĩ không (tránh phụ thuộc đồng bộ, auth sập vẫn xử lý được).

## 9. Các luồng còn lại

| Luồng | Code | CSDL / sự kiện |
|---|---|---|
| Sửa hồ sơ (Admin / Lễ tân / chính chủ) | [UserServiceImpl.applyProfile#L401-L440](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L401-L440) | `UPDATE user_profiles`; **chỉ khi họ tên / SĐT / email thật sự đổi** (so `signature` [L443-L445](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L443-L445)) mới ghi outbox `UserProfileUpdatedEvent` |
| Đổi vai trò | [setRoles#L219-L268](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L219-L268) | `DELETE`/`INSERT user_roles` theo kiểu so sánh (chỉ vai trò bị bỏ / mới); bỏ hết vai trò có phòng thì `room_number = NULL` + sự kiện; luôn thu hồi Refresh Token (Access Token cũ còn vai trò cũ tối đa 30 phút) |
| Sửa hồ sơ nhân sự (đổi phòng) | [StaffServiceImpl.update#L169-L224](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/StaffServiceImpl.java#L169-L224) | `UPDATE staff_profiles`; đổi phòng thì sự kiện (L220-L222) |
| Hồ sơ chuyên môn | [upsertVetProfile#L226-L248](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/StaffServiceImpl.java#L226-L248) | `INSERT`/`UPDATE veterinarian_profiles` |
| Đổi mật khẩu | [changePassword#L95-L115](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L95-L115) | `UPDATE users.password_hash`, thu hồi mọi Refresh Token |
| Đặt lại mật khẩu (Admin; Lễ tân chỉ cho chủ nuôi) | [resetPassword#L270-L287](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L270-L287) | như trên |
| Dọn token hết hạn | [RefreshTokenCleanupScheduler#L23-L28](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/scheduler/RefreshTokenCleanupScheduler.java#L23-L28), 03:00 giờ VN | `DELETE FROM refresh_tokens WHERE expiry_date < now - 1 ngày` |

## 10. API nội bộ cho Feign

[InternalUserController](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/InternalUserController.java#L25-L55), không `@PreAuthorize` (đã mở `/internal/**` ở [CommonSecurityConfig#L46](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/CommonSecurityConfig.java#L46)), Gateway không định tuyến:

| Endpoint | Người gọi | Truy vấn |
|---|---|---|
| `GET /internal/users/active-doctors/count` | appointment (sức chứa = số Bác sĩ ACTIVE × 2) | [countByRoleAndStatus](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/UserRepository.java#L43-L44): `SELECT COUNT(u) ... WHERE r.code = 'VETERINARIAN' AND u.status = 'ACTIVE'` |
| `GET /internal/users/doctors?status=ACTIVE` | clinical (bảng điều phối) | [findByRoleAndStatus](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/UserRepository.java#L39-L41) |
| `GET /internal/users/{id}` | clinical (kiểm tra Bác sĩ còn ACTIVE lúc phân công), notification (lấy email) | `findDetailedById` |
| `GET /internal/users?ids=a,b,c` | clinical (tên Bác sĩ trong bệnh án) | `findDetailedByIdIn`, tối đa 200 id ([L358-L368](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L358-L368)) — tránh N+1 lời gọi mạng |

## 11. Cấu hình

[auth application.yml](../vetclinic-backend/auth-service/src/main/resources/application.yml): `ddl-auto: validate` (lược đồ chỉ đổi qua `docs/schema_init.sql`), `open-in-view: false`, JDBC ép phiên UTC (L12), `publisher-confirm-type: correlated` cho relay outbox (L36), `access-token-ttl: 30m`, `refresh-token-ttl: 7d` (L63-L66), `max-login-attempts: 5`, `login-lock-duration: 15m` (L67-L69). `@EnableOutbox` + `@EnableScheduling` ở [AuthServiceApplication#L13-L22](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/AuthServiceApplication.java#L13-L22).

## 12. Kiểm thử đã có

- Unit test auth: 66 test xanh (CLAUDE.md, 22/11/2026).
- [scripts/auth_staff_check.py](../scripts/auth_staff_check.py), [scripts/user_event_check.py](../scripts/user_event_check.py): chạy jar thật với MySQL / RabbitMQ.
- `e2e/backend_v4.mjs` phần đăng nhập, refresh dùng lại token, khóa Bác sĩ.

## 13. Tự kiểm tra

1. Hai tab cùng gửi một Refresh Token cùng lúc: diễn biến từng câu SQL thế nào, tab nào thắng, tab kia nhận mã gì?
2. Khóa Bác sĩ đang có Access Token còn 20 phút: trong 20 phút đó Bác sĩ làm được gì, không làm được gì?
3. Vì sao kiểm tra trạng thái tài khoản **sau** khi kiểm tra mật khẩu?
4. Vì sao `UserStatusChangedEvent` ghi qua outbox chứ không gọi `rabbitTemplate.convertAndSend` ngay sau `save`?
5. Deadlock khi đăng nhập đồng thời xảy ra như thế nào và đã sửa ra sao?
