# UC-05: Phân công / chuyển / gỡ Bác sĩ cho ca đang chờ (Q2, EX-17)

> Mục tiêu: Lễ tân xếp ca `WAITING` vào hàng đợi của **bất kỳ Bác sĩ `ACTIVE` nào** (không cần BS đang rảnh), chuyển sang BS khác, hoặc gỡ về "chưa phân công". Phiếu xếp hàng (nếu đã nộp phí khám) **đi theo ca, giữ số và thứ tự**.
> Phân công: kiểm tra BS qua Feign, khóa dòng, giao dịch **[Khởi]**; di chuyển phiếu Redis (`move_ticket.lua`) **[Hiển]**.

## 1. Lời gọi từ FE

```http
POST /api/v1/clinical/pet-visits/{id}/assign-doctor     { "doctorId": "0199..." }     (RECEPTIONIST)
POST /api/v1/clinical/pet-visits/{id}/unassign-doctor                                  (RECEPTIONIST)
GET  /api/v1/clinical/pet-visits/queue                  (bảng điều phối: chờ phân công + hàng đợi từng BS)
```

FE: `visitsApi.assignDoctor` / `unassignDoctor` ([endpoints.js:104-105](../../../fe/src/api/endpoints.js#L104)).

## 2. Đi qua những file nào

| # | Service | File | Method |
|---|---|---|---|
| 1 | clinical | [VisitController.java:108-120](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/VisitController.java#L108) | `assignDoctor`, `unassignDoctor` (`hasRole('RECEPTIONIST')`) |
| 2 | clinical | [VisitServiceImpl.java:311-346](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L311) | `assignDoctor` (không TX) → `applyAssignment` (TX); `unassignDoctor` (TX) |
| 3 | clinical | [VisitServiceImpl.java:788](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L788) | `fetchActiveDoctor` |
| 4 | clinical → auth | [AuthClient.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AuthClient.java) → [InternalUserController.java:45](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/InternalUserController.java#L45) | `GET /internal/users/{id}` |
| 5 | common | [ResilientFeignConfig / FeignFailurePredicate](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/) | Circuit Breaker quanh Feign **[Hiển]** |
| 6 | clinical | [VisitSupport.java:64-73](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L64) | `lock`, `assertStatus` |
| 7 | clinical | [QueueCoordinator.java:170](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/queue/QueueCoordinator.java#L170) | `reassignDoctorTicket` → `redis.move` sau commit **[Hiển]** |
| 8 | clinical | [VisitEnricher.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitEnricher.java) | gắn số phòng (đã có sẵn từ `doctor`) |

## 3. Sơ đồ tuần tự: phân công

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant VC as VisitController
    participant VS as VisitServiceImpl.assignDoctor (KHÔNG TX)
    participant CB as Circuit Breaker [Hiển]
    participant AU as auth /internal/users/{id}
    participant TX as applyAssignment (transactionTemplate)
    participant DB as clinical_db
    participant RD as Redis [Hiển]

    GW->>VC: POST /pet-visits/{id}/assign-doctor {doctorId}
    VC->>VS: assignDoctor(id, req)
    VS->>CB: authClient.getUser(doctorId)
    CB->>AU: GET (timeout 2 s)
    AU-->>VS: UserSummary{roles, status, fullName, roomNumber}
    VS->>VS: không phải VETERINARIAN / không ACTIVE → CLIN_1316
    Note over VS,AU: auth sập / mạch mở → SYS_1004 (KHÔNG fallback)
    VS->>TX: transactionTemplate.execute
    TX->>DB: SELECT pet_visits ... FOR UPDATE
    TX->>TX: status ≠ WAITING → CLIN_1305; trùng BS cũ → SYS_1001
    TX->>DB: UPDATE doctor_id, doctor_name_snapshot
    TX->>TX: queue.reassignDoctorTicket(visitId, doctorId) (đăng ký chạy sau commit)
    TX-->>VS: COMMIT
    VS-->>RD: move_ticket.lua: queue:{ngày}:DOCTOR:UNASSIGNED → ...:DOCTOR:{doctorId} (giữ số, score)
    VS-->>VC: VisitResponse (kèm roomNumber, doctorActive = true)
    VC-->>GW: 200
```

## 4. Giải thích code

### 4.1. Kiểm tra Bác sĩ **tại thời điểm ghi**, không fallback ([VisitServiceImpl.java:311](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L311))

```java
/** KHÔNG @Transactional: kiểm tra Bác sĩ qua Feign NGOÀI transaction; việc ghi chạy trong transactionTemplate. */
public VisitResponse assignDoctor(UUID id, AssignDoctorRequest request) {
    Actor actor = getCurrentActor();
    UserSummaryResponse doctor = fetchActiveDoctor(request.doctorId());
    return transactionTemplate.execute(tx -> applyAssignment(id, doctor));
}

private UserSummaryResponse fetchActiveDoctor(UUID doctorId) {
    UserSummaryResponse doctor = authClient.getUser(doctorId).getData();      // 404 từ auth -> AUTH_1101 (qua ErrorDecoder)
    if (!doctor.roles().contains(RoleCode.VETERINARIAN) || !"ACTIVE".equals(doctor.status()))
        throw new AppException(ErrorCode.DOCTOR_INACTIVE);                    // CLIN_1316 (409)
    return doctor;
}
```

- **Vì sao không dùng danh sách BS trên màn hình?** Màn hình có thể đã cũ vài phút; trong lúc đó Admin có thể vừa khóa BS. Vì vậy phải hỏi auth **ngay lúc ghi**.
- **Vì sao không có fallback** (ví dụ "auth lỗi thì cứ cho phân công")? Đây là **kiểm tra điều kiện ghi**. Cho qua khi không kiểm tra được có thể gán ca cho BS đã nghỉ, và khách chờ mãi. Quy tắc đồ án: chỗ chỉ để **hiển thị** thì có fallback (snapshot), chỗ **kiểm tra ghi** thì không. auth lỗi trả `SYS_1004` (503) và Lễ tân thử lại sau.
- `CustomFeignErrorDecoder`: auth trả 404 `AUTH_1101` thì clinical ném lại đúng `AUTH_1101`, không biến thành 500.
- Circuit Breaker **[Hiển]**: nếu ≥ 50% trong 20 lời gọi gần nhất bị timeout / 5xx, mạch **mở** 10 s. Trong lúc đó lời gọi trả `SYS_1004` ngay, không chờ 2 s mỗi lần, để tránh dồn luồng chờ khi auth đang sập. Lỗi 4xx nghiệp vụ (như 404) **không** tính là thất bại (`FeignFailurePredicate`).

### 4.2. Ghi trong giao dịch, khóa dòng ([dòng 318-331](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L318))

```java
private VisitResponse applyAssignment(UUID visitId, UserSummaryResponse doctor) {
    PetVisit visit = support.lock(visitId);                            // SELECT ... FOR UPDATE
    support.assertStatus(visit, VisitStatus.WAITING, "Chỉ xếp / chuyển được ca đang chờ khám (WAITING)");
    if (doctor.id().equals(visit.getDoctorId()))
        throw new AppException(ErrorCode.INVALID_INPUT_DATA, "Ca này đã được xếp vào hàng đợi của bác sĩ này");
    visit.setDoctorId(doctor.id());
    visit.setDoctorNameSnapshot(doctor.fullName());                    // chụp tên: danh sách không phải gọi auth (NFR-10)
    visitRepository.save(visit);
    queue.reassignDoctorTicket(visit.getId(), doctor.id());            // [Hiển] chạy sau commit
    return assembler.toSummary(visit).withDoctorInfo(doctor.roomNumber(), true);
}
```

- **Khóa dòng** chặn đua tranh với:
  - Bác sĩ cũ bấm "Bắt đầu khám" đúng lúc Lễ tân chuyển ca;
  - EX-17 (`DoctorAvailabilityService` gỡ phân công khi BS bị khóa);
  - hai Lễ tân cùng phân công một ca.
- **Không đổi trạng thái** (vẫn `WAITING`), nên **không** ghi `pet_visit_status_histories`.
- **`doctor_name_snapshot`**: bảng điều phối / danh sách đợt khám đọc cột này, không gọi auth. Khi BS đổi tên, `UserProfileUpdatedEvent` cập nhật lại (xem [UC-P02](../02_HO_SO_DOI_MAT_KHAU_UC-P02/README.md)).
- **Còn khả năng sót:** BS bị khóa **sau** khi Feign trả `ACTIVE` nhưng **trước** commit (vài ms). Trường hợp này được EX-17 dọn: sự kiện `user.status_changed` tới sau sẽ gỡ phân công.

### 4.3. Phiếu đi theo ca, giữ số **[Hiển]** ([QueueCoordinator.java:170](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/queue/QueueCoordinator.java#L170))

```java
public void reassignDoctorTicket(UUID visitId, UUID doctorId) {
    runAfterCommit(() -> findOpenTickets(visitId).stream()
            .filter(t -> t.queueType() == QueueType.DOCTOR && t.status() == TicketStatus.WAITING)
            .forEach(t -> redis.move(t.id(), doctorId)));     // doctorId null = về UNASSIGNED
}
```

- Ca **chưa nộp phí** thì chưa có phiếu: chỉ đổi `doctor_id`. Khi thu tiền, `QueueIssuerListener` phát phiếu thẳng vào hàng đợi của BS đã chọn.
- Score giữ nguyên `(2 − priority) × 10^13 + epochMillis(paidAt)`, nên chuyển sang BS khác **không làm khách tụt xuống cuối hàng**.

### 4.4. Gỡ phân công ([dòng 333](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L333))

`@Transactional` trực tiếp (không gọi Feign): `lock` → phải `WAITING` → phải đang có BS → `doctor_id = NULL`, `doctor_name_snapshot = NULL` → phiếu về `...:DOCTOR:UNASSIGNED`.

### 4.5. Bảng điều phối `GET /pet-visits/queue`

- Liệt kê BS `ACTIVE` (Feign `GET /internal/users/doctors`) + phiếu Redis từng hàng + mục "chưa phân công" + gợi ý BS ít phiếu chờ nhất.
- Đây là chỗ **cần auth** (hạn chế đã biết của đồ án): auth sập thì bảng điều phối lỗi. Các danh sách đợt khám thường thì vẫn chạy nhờ snapshot.

## 5. Dữ liệu thay đổi

`pet_visits.doctor_id`, `doctor_name_snapshot`, `version`; Redis: phiếu `DOCTOR` chuyển khóa hàng đợi. **Không** phát sự kiện outbox (thay đổi chỉ trong nội bộ clinical).

## 6. Mã lỗi

| Mã | HTTP | Khi nào |
|---|---|---|
| `AUTH_1101` | 404 | `doctorId` không tồn tại (lỗi từ auth, qua ErrorDecoder) |
| `CLIN_1316` | 409 | không phải Bác sĩ / không `ACTIVE` |
| `CLIN_1305` | 400 | ca không còn `WAITING` |
| `SYS_1001` | 400 | gán lại đúng BS cũ / gỡ khi chưa có BS |
| `SYS_1004` | 503 | auth không phản hồi / mạch Circuit Breaker mở |

## 7. Thử tận tay

```bash
# Gán ca cho bs_tien
curl -s -X POST http://localhost:8080/api/v1/clinical/pet-visits/<visitId>/assign-doctor \
  -H "Authorization: Bearer $LETAN" -H "Content-Type: application/json" -d '{"doctorId":"<id bs_tien>"}'
# Gán cho tài khoản không phải BS (ví dụ id của letan_hoa) -> CLIN_1316
# Dừng auth rồi gán -> SYS_1004 (không fallback); bật lại -> chạy bình thường
docker stop <container auth-service>
```

Xem Redis (RedisInsight hoặc `docker exec -it <redis> redis-cli`): `KEYS queue:*`, rồi `ZRANGE queue:<yyyyMMdd>:DOCTOR:<doctorId> 0 -1 WITHSCORES`. Phiếu chuyển khóa nhưng score không đổi.

Script tự động: `python scripts/feign_resilience_check.py` (Circuit Breaker), `python scripts/queue_check.py`. Đọc docstring đầu file để biết điều kiện chạy.

## 8. Tự kiểm tra

1. Vì sao gọi Feign **trước** khi mở giao dịch?
2. Vì sao phân công không có fallback khi auth sập, trong khi `VisitEnricher` thì có?
3. Ca đã có phiếu số 5 ở hàng BS Tiến, chuyển sang BS An: số phiếu và vị trí thay đổi thế nào?
4. Phân công có ghi `pet_visit_status_histories` không? Vì sao?
5. Còn khe hở nào giữa lúc Feign trả `ACTIVE` và lúc commit? Ai dọn?
