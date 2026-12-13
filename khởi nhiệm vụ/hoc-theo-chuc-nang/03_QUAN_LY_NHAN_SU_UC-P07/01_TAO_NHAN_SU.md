# UC-P07 (1/2): Admin tạo tài khoản nhân sự **[Khởi]**

> Mục tiêu: Admin tạo tài khoản cho Bác sĩ / Lễ tân / KTV xét nghiệm / KTV CĐHA / Admin, kèm hồ sơ nhân sự (mã NV, phòng làm việc) và, với Bác sĩ, **bắt buộc** hồ sơ chuyên môn (chứng chỉ hành nghề).
> Vì sao quan trọng: số Bác sĩ `ACTIVE` quyết định **sức chứa mỗi khung giờ đặt lịch** (= số BS × 2), và chỉ Bác sĩ `ACTIVE` mới được phân công ca khám.

## 1. Lời gọi từ FE

```http
POST /api/v1/staff                 Authorization: Bearer <JWT admin>
{
  "password": "Matkhau123", "fullName": "BS. Trần Văn B", "phoneNumber": "0912000111",
  "roleCodes": ["VETERINARIAN"], "roomNumber": "P104",
  "vetProfile": { "licenseNumber": "CCHN-HN-0099", "licenseIssuedDate": "2020-05-01",
                  "licenseIssuedBy": "Chi cục Chăn nuôi, Thủy sản và Thú y Hà Nội", "academicDegree": "Bác sĩ thú y" }
}
```

FE: `staff.create` ([endpoints.js:41](../../../fe/src/api/endpoints.js#L41)).

## 2. Đi qua những file nào

| # | File | Method |
|---|---|---|
| 1 | [api-gateway application.yml](../../../vetclinic-backend/api-gateway/src/main/resources/application.yml) | `/api/v1/staff/**` → `lb://auth-service` |
| 2 | [JwtAuthenticationFilter.java](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L53) | kiểm tra JWT, gắn `X-User-Roles: ADMIN` |
| 3 | [StaffController.java:40](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/StaffController.java#L40) | `create`, `@PreAuthorize("hasRole('ADMIN')")` → 201 |
| 4 | [CreateStaffRequest.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/dto/request/CreateStaffRequest.java) + [VetProfileRequest.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/dto/request/VetProfileRequest.java) | `@Valid` lồng nhau |
| 5 | [StaffServiceImpl.java:70-151](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/StaffServiceImpl.java#L70) | `create`, `validateVetProfile` (L262), `saveAndFlush` (L290) |
| 6 | [AccountRules.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/AccountRules.java) | `STAFF_ROLES`, `ROOM_ROLES`, `normalizeRoom`, `resolveDepartment` |
| 7 | [UserEventPublisher.java:40](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/UserEventPublisher.java#L40) | `publishProfileUpdated` (outbox) |
| 8 | [InternalUserController.java](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/InternalUserController.java#L33) | sau này service khác đọc: `active-doctors/count`, `/doctors`, `/{id}` |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant SC as StaffController
    participant SS as StaffServiceImpl (TX)
    participant DB as auth_db
    participant OB as outbox_events

    GW->>SC: POST /api/v1/staff (X-User-Roles: ADMIN)
    SC->>SC: @PreAuthorize hasRole('ADMIN') → 403 nếu không
    SC->>SC: @Valid CreateStaffRequest (+ @Valid vetProfile)
    SC->>SS: create(req)
    SS->>SS: roleCodes ⊆ STAFF_ROLES (không PET_OWNER)
    SS->>SS: có VETERINARIAN mà thiếu vetProfile → AUTH_1108
    SS->>DB: trùng SĐT / username / email / CCCD / phòng / số CCHN?
    SS->>DB: roles WHERE code IN (...)
    SS->>DB: MAX(employee_code)+1 → "NV0012"
    SS->>DB: saveAndFlush → INSERT users, user_roles, user_profiles, staff_profiles, veterinarian_profiles
    SS->>OB: UserProfileUpdatedEvent (tên + phòng)
    SS-->>SC: StaffResponse
    SC-->>GW: 201
```

## 4. Giải thích code ([StaffServiceImpl.create](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/StaffServiceImpl.java#L70))

### 4.1. Kiểm tra vai trò, **trước mọi lệnh ghi**

```java
Set<RoleCode> roleCodes = EnumSet.noneOf(RoleCode.class);
roleCodes.addAll(request.roleCodes());
if (!AccountRules.STAFF_ROLES.containsAll(roleCodes))           // STAFF_ROLES = mọi vai trò trừ PET_OWNER
    throw new AppException(INVALID_INPUT_DATA, "Khách hàng (PET_OWNER) không phải nhân sự...");
if (roleCodes.contains(RoleCode.VETERINARIAN) && request.vetProfile() == null)
    throw new AppException(ErrorCode.VET_PROFILE_REQUIRED);     // AUTH_1108 (BR-37)
```

- Một nhân sự có thể có **nhiều vai trò** (ví dụ ADMIN + VETERINARIAN). JWT mang **danh sách** `roles`, nên `hasRole` đúng với bất kỳ vai trò nào trong đó.
- `EnumSet` giữ thứ tự khai báo của enum `RoleCode`: `ADMIN, VETERINARIAN, RECEPTIONIST, LAB_TECHNICIAN, IMAGING_TECHNICIAN, PET_OWNER`. **Vai trò chính** = phần tử nhỏ nhất (`min(naturalOrder)`), dùng làm chức danh / bộ phận mặc định.

### 4.2. Kiểm tra trùng: số phòng

```java
String room = AccountRules.normalizeRoom(request.roomNumber(), roleCodes);   // viết hoa; chỉ BS/KTV mới có phòng
if (room != null && staffProfileRepository.existsByRoomNumber(room))
    throw new AppException(ErrorCode.ROOM_NUMBER_ALREADY_ASSIGNED);          // AUTH_1113 (409)
```

Một phòng một người (`staff_profiles.room_number UNIQUE`). Số phòng in trên phiếu xếp hàng và trong JWT (`roomNumber`), để màn hình KTV / Bác sĩ biết mình ở phòng nào.

Kiểm tra trùng khác: SĐT (`AUTH_1102`), username (`AUTH_1109`), email, CCCD, số chứng chỉ hành nghề (`validateVetProfile`, kèm "ngày hết hạn phải sau ngày cấp").

### 4.3. Dựng đối tượng: 5 bảng một giao dịch

```java
User user = User.builder().username(username).passwordHash(passwordEncoder.encode(...)).status(ACTIVE).build();
roles.forEach(user::addRole);                                                // user_roles
user.setProfile(UserProfile.builder()...build());                            // user_profiles
StaffProfile staff = StaffProfile.builder()
        .employeeCode(String.format("NV%04d", staffProfileRepository.fetchNextEmployeeNumber()))
        .positionTitle(... : primaryRole.getName())
        .department(... : AccountRules.resolveDepartment(primary))           // VETERINARIAN -> "Khám bệnh"
        .roomNumber(room)
        .hireDate(request.hireDate() != null ? ... : LocalDate.now(clock.withZone(CLINIC_ZONE)))   // ngày theo giờ VN
        .build();
user.setStaffProfile(staff);                                                 // staff_profiles
if (request.vetProfile() != null) staff.setVetProfile(toEntity(staff, request.vetProfile()));   // veterinarian_profiles
User saved = saveAndFlush(user);                                             // UNIQUE nổ → AUTH_1109
events.publishProfileUpdated(saved);
```

- `LocalDate.now(clock.withZone(CLINIC_ZONE))`: JVM chạy **UTC** (quy ước đồ án), nên ngày làm việc phải lấy tường minh theo `Asia/Ho_Chi_Minh`. Nếu không, tạo nhân sự lúc 6 giờ sáng giờ VN sẽ ghi ngày hôm trước.
- **Phát `UserProfileUpdatedEvent`** dù là tạo mới: các consumer cập nhật snapshot tên / phòng. Nhờ vậy reporting có tên Bác sĩ cho bảng hiệu suất mà không phải gọi auth.

### 4.4. Service khác "biết" Bác sĩ mới bằng cách nào

Không có sự kiện riêng "đã tạo Bác sĩ". Khi cần, service khác **đọc qua Feign** [InternalUserController](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/InternalUserController.java#L33):

| Ai gọi | Endpoint | Để làm gì |
|---|---|---|
| appointment | `GET /internal/users/active-doctors/count` | sức chứa khung giờ = số BS `ACTIVE` × 2 (Feign lỗi thì `SYS_1004`, không fallback) |
| clinical | `GET /internal/users/doctors` | bảng điều phối Lễ tân: danh sách BS `ACTIVE` |
| clinical | `GET /internal/users/{id}` | kiểm tra BS còn `ACTIVE` khi phân công (`CLIN_1316`) |
| notification | `GET /internal/users/{id}` | lấy email để gửi thư |

Các endpoint này **không có `@PreAuthorize`**. Chúng an toàn vì Gateway không định tuyến `/internal/**` ra ngoài.

## 5. Dữ liệu thay đổi / sự kiện

`users`, `user_roles`, `user_profiles`, `staff_profiles`, `veterinarian_profiles` (nếu là BS), `outbox_events` → `user.profile_updated`.

## 6. Mã lỗi

| Mã | HTTP | Khi nào |
|---|---|---|
| `SYS_1003` | 403 | người gọi không phải ADMIN |
| `SYS_1001` | 400 | thiếu trường, PET_OWNER trong roleCodes, email / CCCD / CCHN trùng, phòng cho vai trò không có phòng |
| `AUTH_1108` | 400 | Bác sĩ thiếu `vetProfile` |
| `AUTH_1102` / `AUTH_1109` | 409 | SĐT / username trùng |
| `AUTH_1113` | 409 | phòng đã có người |

## 7. Thử tận tay

```bash
ADMIN=$(curl -s -X POST http://localhost:8080/api/v1/auth/login -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}' | sed -E 's/.*"accessToken":"([^"]+)".*/\1/')
# Bác sĩ thiếu vetProfile -> AUTH_1108
curl -s -X POST http://localhost:8080/api/v1/staff -H "Authorization: Bearer $ADMIN" -H "Content-Type: application/json" \
  -d '{"password":"Matkhau123","fullName":"BS Thử","phoneNumber":"0912000111","roleCodes":["VETERINARIAN"]}'
# Trùng phòng P101 (của bs_tien) -> AUTH_1113
curl -s -X POST http://localhost:8080/api/v1/staff -H "Authorization: Bearer $ADMIN" -H "Content-Type: application/json" \
  -d '{"password":"Matkhau123","fullName":"KTV Thử","phoneNumber":"0912000112","roleCodes":["LAB_TECHNICIAN"],"roomNumber":"P101"}'
# Xem sức chứa khung giờ tăng sau khi thêm BS: tổng sức chứa = số BS ACTIVE × 2
curl -s "http://localhost:8080/api/v1/appointments/slots?date=$(date +%F)"
```

## 8. Tự kiểm tra

1. Vì sao `vetProfile` bị kiểm tra trước mọi kiểm tra trùng / lệnh ghi?
2. Một người vừa ADMIN vừa VETERINARIAN thì vai trò chính là gì? Dòng nào quyết định?
3. Thêm 1 Bác sĩ `ACTIVE` thì sức chứa mỗi khung giờ tăng bao nhiêu? appointment biết bằng cách nào?
4. `/internal/users/**` không có `@PreAuthorize`, vì sao vẫn an toàn?
5. Vì sao `hireDate` mặc định dùng `clock.withZone(CLINIC_ZONE)`?
