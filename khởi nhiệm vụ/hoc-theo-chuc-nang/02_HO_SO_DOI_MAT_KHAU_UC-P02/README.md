# UC-P02: Xem / sửa hồ sơ cá nhân và Đổi mật khẩu **[Khởi]**

> Mục tiêu: người đang đăng nhập xem và sửa hồ sơ của **chính mình**, hoặc đổi mật khẩu.
> Điểm học chính: sửa họ tên / SĐT / email thì phát **`UserProfileUpdatedEvent`** qua Outbox, để appointment / clinical / reporting cập nhật **cột snapshot** của họ. Đây là ví dụ đầy đủ nhất về "một thay đổi lan sang nhiều service".

## 1. Lời gọi từ FE

```http
GET  /api/v1/auth/me                                    Authorization: Bearer <JWT>
PUT  /api/v1/auth/me               { "fullName": "...", "phoneNumber": "...", "email": "...", "address": "..." }
POST /api/v1/auth/change-password  { "currentPassword": "Admin@123", "newPassword": "Moi12345" }
```

FE: `auth.me` / `auth.updateMe` / `auth.changePassword` ([endpoints.js:15-17](../../../fe/src/api/endpoints.js#L15)).

## 2. Đi qua những file nào

| # | Tầng | File | Method |
|---|---|---|---|
| 1 | Gateway | [JwtAuthenticationFilter.java](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L53) | **cần JWT**, gắn `X-User-Id` |
| 2 | auth | [HeaderAuthenticationFilter.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L28) | header → SecurityContext |
| 3 | auth | [AuthController.java:62-79](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AuthController.java#L62) | `getCurrentUser`, `updateMyProfile`, `changePassword` (`@PreAuthorize("isAuthenticated()")`) |
| 4 | auth | [UserServiceImpl.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L76) | `getMe` L77, `updateMyProfile` L86 → `applyProfile` L401, `changePassword` L96 |
| 5 | auth | [UserEventPublisher.java:40](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/UserEventPublisher.java#L40) | `publishProfileUpdated` |
| 6 | common | [OutboxWriter.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/outbox/OutboxWriter.java#L46) / [OutboxRelay.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/outbox/OutboxRelay.java#L53) | ghi `outbox_events`, relay gửi RabbitMQ **[Hiển]** |
| 7 | appointment | [SnapshotListeners.java:33](../../../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/event/SnapshotListeners.java#L33) | `onUserProfileUpdated` → `AppointmentRepository.updateOwnerSnapshot` |
| 8 | clinical | [UserProfileUpdatedListener.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/event/UserProfileUpdatedListener.java) | `PetRepository.updateOwnerSnapshot` + `PetVisitRepository.updateDoctorNameSnapshot` |
| 9 | reporting | `ReportingListeners` / `ReportingProjectionService` | cập nhật tên trên bảng fact **[Hiển]** |

## 3. Sơ đồ tuần tự: sửa hồ sơ

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant AC as AuthController
    participant US as UserServiceImpl (TX)
    participant DB as auth_db
    participant OR as OutboxRelay [Hiển]
    participant MQ as RabbitMQ clinic.events
    participant AP as appointment SnapshotListeners
    participant CL as clinical UserProfileUpdatedListener

    GW->>AC: PUT /auth/me (X-User-Id từ JWT)
    AC->>US: updateMyProfile(req)
    US->>DB: findDetailedById(SecurityUtils.getCurrentUserId())
    US->>US: assertUsable (khóa rồi thì AUTH_1107)
    US->>US: applyProfile: chữ ký trước "tên|sđt|email"
    US->>DB: trùng SĐT người khác? → AUTH_1102 / trùng email → SYS_1001
    US->>DB: saveAndFlush(user) → UPDATE user_profiles
    alt chữ ký sau ≠ trước
        US->>DB: INSERT outbox_events (UserProfileUpdatedEvent) cùng TX
    end
    US-->>AC: UserResponse
    AC-->>GW: 200
    Note over OR: ≤ 500 ms sau commit
    OR->>DB: SELECT ... PENDING FOR UPDATE SKIP LOCKED
    OR->>MQ: publish routing key user.profile_updated
    MQ->>AP: queue appointment-service.user.profile_updated
    AP->>AP: idempotentConsumer.run → UPDATE appointments SET owner_name_snapshot, owner_phone_snapshot
    MQ->>CL: queue clinical-service.user.profile_updated
    CL->>CL: idempotentConsumer.run → UPDATE pets (owner snapshot) + pet_visits.doctor_name_snapshot
```

## 4. Giải thích code

### 4.1. Lấy "người hiện tại" không qua tham số

```java
private User findCurrentUser() {
    return findById(SecurityUtils.getCurrentUserId());   // lấy từ X-User-Id do Gateway gắn
}
```

API `/me` **không nhận id** trên URL. Nếu có `PUT /users/{id}` cho người thường, họ có thể đổi id để sửa hồ sơ người khác (lỗi IDOR). Id luôn lấy từ token, nên người dùng không thể giả.

`getMe()` vẫn gọi `assertUsable`: Access Token còn hạn 30 phút nhưng tài khoản đã bị Admin khóa thì không cho dùng tiếp (`AUTH_1107`).

### 4.2. `applyProfile` ([UserServiceImpl.java:401-440](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L401))

```java
String before = buildProfileSignature(profile);                 // "Nguyễn Thị Lan|0901000001|lan@..."
if (request.fullName() != null) { ... profile.setFullName(...); }       // null = giữ nguyên (PATCH-like)
if (request.phoneNumber() != null) {
    if (!phone.equals(profile.getPhoneNumber())
        && userProfileRepository.existsByPhoneNumberAndUserIdNot(phone, user.getId()))
        throw new AppException(ErrorCode.PHONE_NUMBER_ALREADY_EXISTS);   // trùng với NGƯỜI KHÁC
    profile.setPhoneNumber(phone);
}
... email, address ...
saveAndFlush(user);
if (!Objects.equals(before, buildProfileSignature(profile))) {
    events.publishProfileUpdated(user);                          // chỉ phát khi tên/SĐT/email THẬT SỰ đổi
}
```

- Trường `null` nghĩa là giữ nguyên, nên FE chỉ cần gửi trường đã sửa.
- **"Chữ ký"** gồm `fullName|phone|email`, đúng những trường mà service khác chụp lại (snapshot). Đổi địa chỉ thì không phát sự kiện, vì không ai chụp địa chỉ.

### 4.3. Vì sao cần snapshot và sự kiện

- Mỗi service có **CSDL riêng**; appointment không JOIN được bảng `user_profiles` của auth.
- Danh sách lịch hẹn cần hiện tên + SĐT chủ nuôi. Nếu mỗi dòng gọi Feign sang auth, thì auth chậm hoặc sập kéo theo appointment chậm hoặc sập (NFR-10).
- Giải pháp: appointment lưu **bản sao** (`owner_name_snapshot`, `owner_phone_snapshot`) và cập nhật **bất đồng bộ** khi nhận sự kiện. Đây là **nhất quán sau cùng** (eventual consistency): có vài trăm mili-giây dữ liệu cũ, đổi lại các service độc lập với nhau.

### 4.4. `publishProfileUpdated` ([UserEventPublisher.java:40](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/UserEventPublisher.java#L40))

```java
outboxWriter.write("USER", user.getId(), new UserProfileUpdatedEvent(
        UuidV7.generate(clock),          // eventId: khóa chống trùng ở phía nhận
        clock.instant(),                 // occurredAt
        resolveActorId(),                // ai sửa (null = hệ thống)
        user.getId(), fullName, phoneNumber, email, roomNumber));   // gửi giá trị MỚI
```

`OutboxWriter.write` có `Propagation.MANDATORY`: phải đang ở trong `@Transactional` của `updateMyProfile`. Dòng `outbox_events` và `UPDATE user_profiles` cùng commit hoặc cùng rollback. Phần relay xem [00 §7](../00_DUONG_DI_CHUNG/README.md#7-phát-và-nhận-sự-kiện-rabbitmq).

### 4.5. Phía nhận

```java
@RabbitListener(queues = AppointmentRabbitConfig.USER_PROFILE_UPDATED_QUEUE)   // "appointment-service.user.profile_updated"
public void onUserProfileUpdated(UserProfileUpdatedEvent event) {
    idempotentConsumer.run(event.eventId(), "appointment.user-profile-updated", () ->
        appointmentService.refreshOwnerSnapshot(event.userId(), event.fullName(), event.phoneNumber()));
}
```

- `updateOwnerSnapshot` là **một câu UPDATE hàng loạt** (`where a.ownerId = :ownerId`), không tải từng dòng lên.
- `idempotentConsumer.run` ghi `processed_events(event_id, consumer)` cùng giao dịch, nên tin nhắn tới hai lần chỉ chạy một lần (EX-19).
- Ở clinical, cùng một sự kiện cập nhật **hai thứ**:
  - snapshot chủ nuôi trên `pets`;
  - nếu người sửa là Bác sĩ, `doctor_name_snapshot` trên `pet_visits`. Với tài khoản khác, câu UPDATE này không trúng dòng nào.

### 4.6. `changePassword` ([dòng 96-115](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L96))

```java
if (AccountRules.exceedsBcryptLimit(request.currentPassword())
        || !passwordEncoder.matches(request.currentPassword(), user.getPasswordHash()))
    throw new AppException(ErrorCode.INVALID_CURRENT_PASSWORD);          // AUTH_1111 (400, không phải 401)
requireEncodablePassword(request.newPassword());                         // ≤ 72 byte
if (request.currentPassword().equals(request.newPassword())) throw SYS_1001 "Mật khẩu mới phải khác...";
user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
userRepository.save(user);
refreshTokenRepository.revokeAllUserTokens(user.getId());                // đăng xuất MỌI thiết bị
```

- `AUTH_1111` là **400** chứ không phải 401. Nếu trả 401, FE sẽ hiểu là token hết hạn và tự refresh / đá người dùng ra.
- Thu hồi mọi Refresh Token: nếu mật khẩu cũ bị lộ, kẻ gian đang đăng nhập ở máy khác sẽ mất phiên khi Access Token của họ hết hạn (≤ 30 phút). FE thông báo "vui lòng đăng nhập lại".
- `revokeAllUserTokens` có `flushAutomatically`: ghi mật khẩu mới xuống DB **trước** câu UPDATE hàng loạt.

## 5. Dữ liệu thay đổi / sự kiện

| Thao tác | Bảng | Sự kiện |
|---|---|---|
| Sửa hồ sơ | `user_profiles`, `outbox_events` | `user.profile_updated` → appointment, clinical, reporting |
| Đổi mật khẩu | `users.password_hash`, `refresh_tokens.revoked` | không |

## 6. Mã lỗi

`SYS_1002` (401, thiếu token, tại Gateway) · `AUTH_1107` (bị khóa) · `AUTH_1102` (SĐT trùng người khác) · `SYS_1001` (email trùng, mật khẩu mới giống cũ, sai định dạng) · `AUTH_1111` (sai mật khẩu hiện tại).

## 7. Thử tận tay

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"username":"khach_lan","password":"Admin@123"}' | sed -E 's/.*"accessToken":"([^"]+)".*/\1/')
curl -s -X PUT http://localhost:8080/api/v1/auth/me -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"fullName":"Nguyễn Thị Lan (sửa)"}'
```

```sql
-- 1) Dòng outbox vừa ghi, sau < 1 s chuyển PUBLISHED
SELECT id, aggregate_type, event_type, status FROM pet_clinic_auth_db.outbox_events ORDER BY id DESC LIMIT 3;
-- 2) Snapshot đã đổi ở service khác
SELECT pet_name_snapshot, owner_name_snapshot FROM pet_clinic_appointment_db.appointments
 WHERE owner_name_snapshot LIKE '%(sửa)%';
SELECT name, owner_name_snapshot FROM pet_clinic_clinical_db.pets WHERE owner_name_snapshot LIKE '%(sửa)%';
-- 3) Dấu chống trùng
SELECT * FROM pet_clinic_appointment_db.processed_events ORDER BY processed_at DESC LIMIT 3;
```

Thử nhất quán sau cùng: `docker stop` RabbitMQ, sửa hồ sơ (API vẫn 200, outbox giữ `PENDING`), rồi `docker start` RabbitMQ: vài giây sau snapshot tự cập nhật. Muốn xem queue thì mở RabbitMQ UI `:15672` (file compose dev).

## 8. Tự kiểm tra

1. Vì sao API `/me` không nhận `userId` trên URL?
2. Đổi địa chỉ có phát sự kiện không? Vì sao?
3. RabbitMQ đang sập khi khách sửa tên: API trả gì? Tên ở lịch hẹn cập nhật lúc nào?
4. Sự kiện tới appointment 2 lần thì sao?
5. Vì sao `AUTH_1111` là 400 mà không phải 401?
6. Sau khi đổi mật khẩu, một máy khác đang đăng nhập bị đá ra lúc nào?
