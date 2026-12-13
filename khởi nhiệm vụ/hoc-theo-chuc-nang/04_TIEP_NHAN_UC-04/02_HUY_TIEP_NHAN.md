# UC-04 (2/2): Hủy tiếp nhận, SM-01 **T03** (`WAITING → CANCELLED`, EX-03 khách bỏ về khi đang chờ)

> Mục tiêu: khách bỏ về lúc **đang chờ khám** (chưa vào phòng Bác sĩ). Lễ tân hủy ca, kèm lý do bắt buộc.
> Hệ thống hủy dịch vụ khám, xử lý hóa đơn phí khám (chưa thu thì hủy; đã thu thì **giữ PAID, không hoàn**), hủy phiếu xếp hàng, và báo reporting.

## 1. Lời gọi từ FE

```http
POST /api/v1/clinical/pet-visits/{id}/cancel        Authorization: Bearer <JWT lễ tân>
{ "reason": "Khách có việc gấp, xin về" }
```

FE: `visitsApi.cancel` ([endpoints.js:116](../../../fe/src/api/endpoints.js#L116)).

## 2. Đi qua những file nào

| # | File | Method |
|---|---|---|
| 1 | [VisitController.java:211](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/VisitController.java#L211) | `cancel` (`hasRole('RECEPTIONIST')`) |
| 2 | [ReasonRequest.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/dto/request/ReasonRequest.java) | `@NotBlank`, ≤ 500 ký tự |
| 3 | [VisitServiceImpl.java:730-753](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L730) | `cancel`, `publishVisitCancelled` |
| 4 | [VisitServiceImpl.java:663](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L663) | `cancelOpenDetails` |
| 5 | [VisitSupport.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L64) | `lock` L64, `assertStatus` L69, `transition` L82, `settleInvoiceOfCancelled` L137 |
| 6 | [VisitStatus.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/constant/VisitStatus.java#L20) | bảng chuyển trạng thái `TRANSITIONS` |
| 7 | [QueueCoordinator.java:177](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/queue/QueueCoordinator.java#L177) | `cancelActiveTickets` **[Hiển]** |
| 8 | reporting `ReportingListeners.onVisitCancelled` | tăng `cancelled_visits` **[Hiển]** |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant VC as VisitController
    participant VS as VisitServiceImpl.cancel (@Transactional)
    participant SP as VisitSupport
    participant DB as clinical_db
    participant QC as QueueCoordinator [Hiển]
    participant RD as Redis

    GW->>VC: POST /clinical/pet-visits/{id}/cancel {reason}
    VC->>VS: cancel(id, req)
    VS->>VS: vai trò chính ≠ RECEPTIONIST → SYS_1003
    VS->>SP: lock(id) → SELECT ... FOR UPDATE (không thấy: CLIN_1301)
    VS->>SP: assertStatus(WAITING) → CLIN_1305
    loop mỗi dịch vụ còn mở (PENDING / IN_PROGRESS)
        VS->>DB: visit_service_details.status = CANCELLED
        VS->>DB: INSERT detail_histories (CANCELLED, lý do)
        VS->>SP: settleInvoiceOfCancelled(detail, refund=false)
        SP->>DB: hóa đơn PENDING → CANCELLED · PAID → giữ nguyên
    end
    VS->>QC: cancelActiveTickets(visitId, reason)
    QC->>DB: INSERT queue_ticket_histories (CANCELLED)
    VS->>SP: transition(visit, CANCELLED, actor, reason)
    SP->>SP: WAITING.canTransitionTo(CANCELLED)?
    SP->>DB: UPDATE pet_visits + INSERT status_histories(notes = lý do)
    VS->>DB: INSERT outbox_events (VisitCancelledEvent)
    VS-->>VC: COMMIT
    QC-->>RD: sau commit: finish_ticket.lua (xóa phiếu khỏi hàng đợi)
    VC-->>GW: 200
```

## 4. Giải thích code

### 4.1. `cancel` ([VisitServiceImpl.java:730](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L730))

```java
@Transactional
public VisitResponse cancel(UUID id, ReasonRequest request) {
    Actor actor = getCurrentActor();
    if (actor.role() != RoleCode.RECEPTIONIST) throw new AppException(ErrorCode.ACCESS_DENIED);
    PetVisit visit = support.lock(id);                                     // (1) khóa dòng
    support.assertStatus(visit, VisitStatus.WAITING, "Chỉ hủy tiếp nhận được ca đang chờ khám (WAITING)");   // (2)
    String reason = request.reason().trim();
    cancelOpenDetails(visit.getId(), actor.id(), "Hủy tiếp nhận: " + reason, true);   // (3)
    queue.cancelActiveTickets(visit.getId(), reason);                     // (4)
    support.transition(visit, VisitStatus.CANCELLED, actor.id(), reason); // (5)
    publishVisitCancelled(visit, actor.id(), reason);                     // (6)
    return assembler.toDetail(visit);
}
```

**(1) Khóa dòng `findByIdForUpdate`.** Đúng lúc Lễ tân bấm hủy, Bác sĩ có thể bấm "Bắt đầu khám" (`WAITING → IN_PROGRESS`). Hai giao dịch xếp hàng trên cùng dòng `pet_visits`: ai vào sau sẽ đọc trạng thái **mới nhất**. Nếu Bác sĩ thắng, Lễ tân nhận `CLIN_1305` "Chỉ hủy được ca đang chờ"; nếu Lễ tân thắng, Bác sĩ nhận lỗi tương ứng. Không có trường hợp ca vừa bị hủy vừa đang khám.

**(2) Chỉ `WAITING`.** Ca đã vào khám thì đi đường khác: Bác sĩ hủy GĐ1 (T11 `cancel-exam`) hoặc khách bỏ về (T08 / T12 `abandon`, chuyển sang `COMPLETED` + công nợ).

**(3) `cancelOpenDetails(..., includeExam = true)`:**

```java
for (VisitServiceDetail detail : detailRepository.findByVisitIdOrderByIdAsc(visitId)) {
    if (!ServiceDetailStatus.OPEN.contains(detail.getStatus())) continue;     // đã xong / đã hủy: bỏ qua
    detail.setStatus(ServiceDetailStatus.CANCELLED);
    support.recordDetailHistory(detail.getId(), from, CANCELLED, ServiceDetailAction.CANCELLED, actorId, reason);
    support.settleInvoiceOfCancelled(detail, false);    // refund = false
}
```

[`settleInvoiceOfCancelled`](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L137): hóa đơn `PENDING` → `CANCELLED`; `PAID` và `refund = false` → **giữ PAID**. Khách đã nộp phí khám rồi tự bỏ về thì không hoàn: phí khám không bao giờ hoàn (`CLIN_1310`).

**(4) Phiếu xếp hàng [Hiển].** Ghi `queue_ticket_histories` trong giao dịch; lệnh Lua xóa phiếu khỏi Redis chạy **sau commit** (`runAfterCommit`). Nếu giao dịch rollback, phiếu vẫn còn trong hàng đợi, khớp với MySQL.

**(5) `transition` và State Machine** ([VisitSupport.java:82](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L82)):

```java
public void transition(PetVisit visit, VisitStatus to, UUID actorId, String note) {
    VisitStatus from = visit.getStatus();
    if (!from.canTransitionTo(to)) throw new AppException(INVALID_STATUS_TRANSITION, "Không thể chuyển ... từ " + from + " sang " + to);
    visit.setStatus(to);
    visitRepository.save(visit);
    recordVisitHistory(visit.getId(), from, to, actorId, note);   // lý do hủy ghi vào notes
}
```

Bảng cạnh hợp lệ nằm **một chỗ** trong [VisitStatus.TRANSITIONS](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/constant/VisitStatus.java#L20), khớp SM-01:

```
WAITING          → IN_PROGRESS, CANCELLED
IN_PROGRESS      → WAITING_RESULTS, WAITING_PAYMENT, CANCELLED
WAITING_RESULTS  → RESULTS_READY, COMPLETED
RESULTS_READY    → IN_PROGRESS, COMPLETED
WAITING_PAYMENT  → COMPLETED, IN_PROGRESS
COMPLETED, CANCELLED → (kết thúc)
```

**(6) `VisitCancelledEvent`** qua outbox: reporting tăng số ca hủy trong ngày. Lịch hẹn (nếu có) **giữ `CHECKED_IN`**: khách đã tới, nên không tính là NO_SHOW.

### 4.2. Vì sao mọi thứ nằm trong **một** `@Transactional`

Hủy dịch vụ, đổi hóa đơn, ghi lịch sử phiếu, đổi trạng thái ca, ghi outbox: lỗi ở bất kỳ bước nào thì **rollback hết**. Không thể xảy ra "ca đã hủy mà hóa đơn vẫn chờ thu" hay "hủy rồi mà reporting không biết".

## 5. Dữ liệu thay đổi

`pet_visits.status = CANCELLED`, `pet_visit_status_histories` (+1, notes = lý do), `visit_service_details` (EXAM → `CANCELLED`) + `visit_service_detail_histories`, `service_invoices` (`PENDING → CANCELLED` hoặc giữ `PAID`), `queue_ticket_histories` (nếu đã có phiếu), `outbox_events` (`visit.cancelled`); Redis: xóa phiếu.

## 6. Mã lỗi

`SYS_1001` (thiếu lý do) · `SYS_1003` (không phải Lễ tân) · `CLIN_1301` (không có ca) · `CLIN_1305` (không ở `WAITING`) · `SYS_1005` (409, xung đột cập nhật: khóa dòng / deadlock / `@Version`).

## 7. Thử tận tay

1. Tiếp nhận một ca (chưa thu phí), rồi hủy:
```bash
curl -s -X POST http://localhost:8080/api/v1/clinical/pet-visits/<visitId>/cancel \
  -H "Authorization: Bearer $LETAN" -H "Content-Type: application/json" -d '{"reason":"Khách về"}'
```
2. Gọi lại lần nữa → `CLIN_1305`, vì ca đã `CANCELLED`.
```sql
SELECT from_status, to_status, notes FROM pet_clinic_clinical_db.pet_visit_status_histories
 WHERE visit_id = UUID_TO_BIN('<visitId>') ORDER BY id;
SELECT d.status, i.payment_status FROM pet_clinic_clinical_db.visit_service_details d
 JOIN pet_clinic_clinical_db.service_invoices i ON i.visit_service_detail_id = d.id
 WHERE d.visit_id = UUID_TO_BIN('<visitId>');
```
3. Lặp lại nhưng **thu phí khám trước khi hủy**: hóa đơn vẫn `PAID`.

## 8. Tự kiểm tra

1. Lễ tân hủy và Bác sĩ bắt đầu khám cùng lúc: dòng code nào ngăn ca rơi vào trạng thái vô lý?
2. Đã thu phí khám rồi hủy thì hóa đơn ra sao? Vì sao?
3. Vì sao lệnh xóa phiếu trên Redis chạy sau commit?
4. Ca đang `IN_PROGRESS` thì có hủy bằng API này được không? Phải dùng gì?
5. Lịch hẹn của ca bị hủy có chuyển sang `NO_SHOW` không?
