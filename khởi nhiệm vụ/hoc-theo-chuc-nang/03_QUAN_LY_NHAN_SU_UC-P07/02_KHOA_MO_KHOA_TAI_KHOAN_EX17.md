# UC-P07 (2/2): Khóa / mở khóa / ngừng tài khoản và **EX-17** (Bác sĩ bị khóa khi còn ca chờ)

> Mục tiêu:
> - Admin khóa (`LOCKED`), mở lại (`ACTIVE`) hoặc ngừng hẳn (`INACTIVE`) một tài khoản.
> - Khi người bị khóa là **Bác sĩ đang có ca chờ**, hệ thống tự gỡ phân công các ca `WAITING`, đưa phiếu về hàng "chưa phân công" (**giữ nguyên số và thứ tự**), và báo Lễ tân phân công lại.
>
> Phân công: auth + sự kiện + notification **[Khởi]**; phần hàng đợi Redis (`QueueCoordinator`, `move_ticket.lua`) và EX-17 tổng thể **[Hiển]**. Khởi cần nắm luồng đi qua những đâu.

## 1. Lời gọi từ FE

```http
POST /api/v1/users/{id}/lock          (ADMIN)
POST /api/v1/users/{id}/unlock        (ADMIN)
POST /api/v1/users/{id}/deactivate    (ADMIN)
```

FE: `users.lock` / `users.unlock` ([endpoints.js:30-31](../../../fe/src/api/endpoints.js#L30)). Đây là chuyển trạng thái nên dùng **`POST /{id}/<hành động>`**, không `PUT` (quy chuẩn đồ án).

## 2. Đi qua những file nào

| # | Service | File | Method |
|---|---|---|---|
| 1 | gateway | [application.yml](../../../vetclinic-backend/api-gateway/src/main/resources/application.yml) | `/api/v1/users/**` → auth |
| 2 | auth | [AccountController.java:48-64](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/AccountController.java#L48) | `lock` / `unlock` / `deactivate` (`hasRole('ADMIN')`) |
| 3 | auth | [UserServiceImpl.java:289-329](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L289) | `lock` / `unlock` / `deactivate` → `transition` |
| 4 | auth | [RefreshTokenRepository.java:35](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/RefreshTokenRepository.java#L35) | `revokeAllUserTokens` |
| 5 | auth | [UserEventPublisher.java:33](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/UserEventPublisher.java#L33) | `publishStatusChanged` → outbox |
| 6 | common | [OutboxRelay.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/outbox/OutboxRelay.java#L53) | gửi `user.status_changed` **[Hiển]** |
| 7 | clinical | [ClinicalRabbitConfig.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/event/ClinicalRabbitConfig.java) | queue `clinical-service.user.status_changed` + DLQ |
| 8 | clinical | [UserStatusChangedListener.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/event/UserStatusChangedListener.java) | `onUserStatusChanged` |
| 9 | clinical | [DoctorAvailabilityService.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/DoctorAvailabilityService.java) | `releaseWaitingVisitsOf` |
| 10 | clinical | [QueueCoordinator.java:170](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/queue/QueueCoordinator.java#L170) | `reassignDoctorTicket(visitId, null)` → Lua `move_ticket` sau commit **[Hiển]** |
| 11 | notification | [NotificationEventListener.java:422](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L422) | `onUserStatusChanged` → đẩy WebSocket tới `/topic/role/RECEPTIONIST` |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant AC as AccountController
    participant US as UserServiceImpl (TX)
    participant DB as auth_db
    participant MQ as RabbitMQ
    participant CL as clinical UserStatusChangedListener
    participant DA as DoctorAvailabilityService (TX)
    participant RD as Redis [Hiển]
    participant NO as notification

    GW->>AC: POST /users/{id}/lock (ADMIN)
    AC->>US: lock(id) → transition(id, LOCKED)
    US->>US: id == người đang đăng nhập? → AUTH_1114
    US->>DB: findDetailedById → AUTH_1101
    US->>US: from == to? / LOCKED chỉ từ ACTIVE → SYS_1001
    US->>DB: UPDATE users SET status = LOCKED
    US->>DB: revokeAllUserTokens(id)
    US->>DB: INSERT outbox_events (UserStatusChangedEvent{from, to, roles})
    US-->>GW: 200 UserResponse
    Note over MQ: OutboxRelay gửi routing key user.status_changed
    MQ->>CL: clinical-service.user.status_changed
    CL->>CL: roles có VETERINARIAN và to ≠ ACTIVE? không thì bỏ qua
    CL->>DA: idempotentConsumer.run → releaseWaitingVisitsOf(doctorId)
    DA->>DA: SELECT pet_visits WHERE doctor_id=? AND status='WAITING' FOR UPDATE
    DA->>DA: doctor_id = NULL, doctor_name_snapshot = NULL
    DA-->>RD: sau commit: move_ticket → queue:...:DOCTOR:UNASSIGNED (giữ số, giữ score)
    MQ->>NO: notification-service.user.status_changed
    NO->>NO: processed.runOnce("push:"+eventId)
    NO-->>NO: sendToRole(RECEPTIONIST, "Bác sĩ không còn nhận ca...")
```

## 4. Giải thích code

### 4.1. `transition` ([UserServiceImpl.java:308](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L308))

```java
private UserResponse transition(UUID id, UserStatus to) {
    if (id.equals(SecurityUtils.getCurrentUserId()))
        throw new AppException(ErrorCode.CANNOT_MODIFY_OWN_ACCOUNT);     // AUTH_1114: Admin không tự khóa mình
    User user = findById(id);
    UserStatus from = user.getStatus();
    if (from == to) throw ... "Tài khoản đã ở trạng thái này";
    if (to == UserStatus.LOCKED && from != UserStatus.ACTIVE) throw ... "Chỉ khóa được tài khoản đang hoạt động";
    user.setStatus(to);
    saveAndFlush(user);
    if (to != UserStatus.ACTIVE) {
        refreshTokenRepository.revokeAllUserTokens(user.getId());       // đá khỏi mọi thiết bị
    }
    events.publishStatusChanged(user, from, to);                        // outbox, CÙNG giao dịch
    return userMapper.toResponse(user);
}
```

- **Không tự khóa mình**: tránh trường hợp Admin duy nhất tự khóa và không ai mở lại được.
- **Người bị khóa bị đá ra lúc nào:**
  - Refresh Token bị thu hồi ngay, nên lần refresh tới nhận `AUTH_1105`;
  - Access Token còn hạn tối đa 30 phút; trong thời gian đó, các API gọi `assertUsable` (như `/auth/me`) đã trả `AUTH_1107`.
- **Không xóa tài khoản** (chỉ `INACTIVE`), vì tài khoản đã gắn với lịch sử ca khám, hóa đơn, kết quả xét nghiệm.

### 4.2. Sự kiện `UserStatusChangedEvent`

```java
new UserStatusChangedEvent(eventId, occurredAt, actorUserId,
        user.getId(), fullName, from.name(), to.name(),
        roles /* ["VETERINARIAN"] */)
```

Sự kiện **mang theo danh sách vai trò**, nên consumer tự lọc "có phải Bác sĩ không" mà **không phải gọi ngược auth** qua Feign.

### 4.3. clinical nhận sự kiện ([UserStatusChangedListener](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/event/UserStatusChangedListener.java))

```java
@RabbitListener(queues = ClinicalRabbitConfig.USER_STATUS_CHANGED_QUEUE)
public void onUserStatusChanged(UserStatusChangedEvent event) {
    boolean doctor = event.roles() != null && event.roles().contains(RoleCode.VETERINARIAN.name());
    if (!doctor || "ACTIVE".equals(event.toStatus())) return;           // chỉ BS bị khóa / ngừng mới ảnh hưởng
    idempotentConsumer.run(event.eventId(), "clinical.user-status-changed",
            () -> availability.releaseWaitingVisitsOf(event.userId()));
}
```

### 4.4. Gỡ phân công ([DoctorAvailabilityService](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/DoctorAvailabilityService.java))

```java
@Transactional
public int releaseWaitingVisitsOf(UUID doctorId) {
    List<PetVisit> waiting = visitRepository.findByDoctorIdAndStatusForUpdate(doctorId, VisitStatus.WAITING);  // FOR UPDATE
    for (PetVisit visit : waiting) {
        visit.setDoctorId(null);
        visit.setDoctorNameSnapshot(null);
        visitRepository.save(visit);
        queue.reassignDoctorTicket(visit.getId(), null);   // chạy SAU COMMIT: move_ticket.lua
    }
    return waiting.size();
}
```

- **`FOR UPDATE`**: cùng lúc đó Lễ tân có thể đang phân công lại ca này. Khóa dòng để hai thao tác chạy lần lượt, không ghi đè nhau nửa chừng.
- **Chỉ ca `WAITING`**:
  - ca `IN_PROGRESS` (Bác sĩ đang khám dở) **không bị ngắt**;
  - ca `RESULTS_READY` luôn thuộc Bác sĩ khám chính, Admin xử lý tay (quy định trong docs).
- **Redis chạy sau commit** (`runAfterCommit`): nếu giao dịch MySQL rollback thì Redis không bị đổi. Phiếu chuyển sang khóa `queue:{ngày}:DOCTOR:UNASSIGNED` nhưng **giữ score** (score tính theo giờ nộp tiền), nên khách không bị tụt hạng.

### 4.5. Báo Lễ tân ([NotificationEventListener.java:422](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L422))

```java
processed.runOnce("push:" + event.eventId(), () -> dispatcher.sendToRole(RoleCode.RECEPTIONIST, createMessage(
        NotificationType.USER_STATUS_CHANGED, reactivated ? Severity.INFO : Severity.WARNING,
        "Bác sĩ không còn nhận ca", "Bác sĩ X đã bị khóa. Hãy phân công lại các ca đang chờ của bác sĩ này.", ...)));
```

Gửi tới kênh `/topic/role/RECEPTIONIST`: mọi Lễ tân đang mở giao diện nhận thông báo cùng lúc. Chi tiết WebSocket: [08_THONG_BAO_UC-P04](../08_THONG_BAO_UC-P04/02_TU_SU_KIEN_DEN_THONG_BAO.md).

### 4.6. Vì sao dùng sự kiện, không gọi Feign từ auth sang clinical

- **Quy tắc đồ án:** Feign chỉ để đọc; không service nào ghi sang service khác qua Feign.
- clinical đang sập thì Admin vẫn khóa được tài khoản. Sự kiện nằm chờ trong outbox / queue, clinical bật lại sẽ xử lý bù.
- Nếu clinical xử lý lỗi 3 lần, sự kiện vào `clinical-service.user.status_changed.dlq` để người xem xét.

## 5. Dữ liệu thay đổi

| Service | Bảng / khóa |
|---|---|
| auth | `users.status`, `refresh_tokens.revoked`, `outbox_events` |
| clinical | `pet_visits.doctor_id = NULL`, `doctor_name_snapshot = NULL`, `processed_events`; Redis: phiếu chuyển sang `...:DOCTOR:UNASSIGNED` |
| notification | lịch sử thông báo trong bộ nhớ |

## 6. Mã lỗi

`SYS_1003` (không phải ADMIN) · `AUTH_1114` (tự khóa mình) · `AUTH_1101` (không tìm thấy) · `SYS_1001` (đã ở trạng thái đó / khóa tài khoản không ACTIVE).

## 7. Thử tận tay

1. Lễ tân tiếp nhận một ca và phân công `bs_an` (xem [05_PHAN_CONG_BAC_SI_UC-05](../05_PHAN_CONG_BAC_SI_UC-05/README.md)). Ca phải nộp phí khám để có phiếu.
2. Admin khóa `bs_an`:
```bash
BS_AN=$(docker exec -i <mysql-container> mysql -uroot -p<pass> -N -e \
  "SELECT BIN_TO_UUID(id) FROM pet_clinic_auth_db.users WHERE username='bs_an'")
curl -s -X POST http://localhost:8080/api/v1/users/$BS_AN/lock -H "Authorization: Bearer $ADMIN"
```
3. Kiểm tra:
```sql
SELECT visit_code, status, HEX(doctor_id), doctor_name_snapshot FROM pet_clinic_clinical_db.pet_visits WHERE status='WAITING';
SELECT consumer, processed_at FROM pet_clinic_clinical_db.processed_events ORDER BY processed_at DESC LIMIT 3;
```
   Màn hình Lễ tân hiện cảnh báo vàng "Bác sĩ không còn nhận ca"; bảng điều phối hiện ca ở cột "Chưa phân công", số phiếu giữ nguyên.
4. Đăng nhập `bs_an` → `AUTH_1107`. Mở lại: `POST /users/$BS_AN/unlock`.

Script tự động: `python scripts/ex17_check.py`. Cần chạy trước `bash scripts/service_check.sh clinical-service --reset` và có jar auth / clinical trong `target/`. Xem thêm e2e `v4_resilience` / `backend_v4`.

## 8. Tự kiểm tra

1. Vì sao `UserStatusChangedEvent` mang theo `roles`?
2. Bác sĩ đang khám dở (`IN_PROGRESS`) bị khóa thì ca đó ra sao?
3. Vì sao lệnh Redis chạy **sau commit** chứ không chạy ngay trong vòng `for`?
4. clinical đang tắt khi Admin khóa Bác sĩ: chuyện gì xảy ra, và khi clinical bật lại thì sao?
5. Vì sao `findByDoctorIdAndStatusForUpdate` phải khóa dòng?
6. Vì sao Admin không được tự khóa mình?
