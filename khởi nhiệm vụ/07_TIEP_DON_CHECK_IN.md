# 07. Tiếp đón tại quầy: Check-in, phân công Bác sĩ, hủy tiếp nhận

Phụ trách: Khởi (Tuần 9, Task 3.2: FR-18 → FR-21, FR-26, UC-18 → UC-20, EX-02 → EX-04).
Module: `clinical-service`. Phần hàng đợi Redis, phát phiếu, khóa tên MySQL là **phần của Hiển**; ở đây chỉ nói tới mức đủ hiểu luồng.

Khóa nghiệp vụ v4.0: **Lễ tân không cân, không đo**; check-in tạo đợt khám `WAITING` + hóa đơn phí khám `PENDING`; **nộp phí xong mới có phiếu vào hàng đợi Bác sĩ** (ca cấp cứu có phiếu ngay, thu sau).

---

## 1. Các file trong luồng

| Lớp | File |
|---|---|
| Controller | [VisitController.checkIn#L46-L52](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/VisitController.java#L46-L52), [assign#L100-L104](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/VisitController.java#L100-L104), [cancel#L202-L208](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/VisitController.java#L202-L208) |
| DTO | [CheckInRequest#L14-L20](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/dto/request/CheckInRequest.java#L14-L20): `petId`, `appointmentId` (null = vãng lai), `reasonForVisit`, `isEmergency`, `doctorId` (tùy chọn) |
| Service | [VisitServiceImpl.checkIn#L149-L189](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L149-L189), [createVisit#L191-L234](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L191-L234), [createDetail#L521-L533](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L521-L533), [fetchActiveDoctor#L772-L782](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L772-L782) |
| Hỗ trợ | [VisitSupport.record#L93](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L93), [recordDetail#L104-L115](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L104-L115), [createInvoice#L120-L131](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L120-L131), [lock#L64-L67](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L64-L67), [transition#L82-L91](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L82-L91) |
| Feign | [AppointmentClient](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AppointmentClient.java#L10-L15), [AuthClient](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AuthClient.java#L14-L27) |
| Entity | `PetVisit` (`pet_visits`), `PetVisitStatusHistory` (`pet_visit_status_histories`), `VisitServiceDetail` (`visit_service_details`), `VisitServiceDetailHistory` (`visit_service_detail_histories`), `ServiceInvoice` (`service_invoices`), `Pet`, `ClinicService`, `ServicePrice`, `OutboxEvent` |
| Sự kiện | [VisitCheckedInEvent](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/VisitCheckedInEvent.java#L13-L40) |
| Consumer phía appointment | [VisitCheckedInListener#L28-L38](../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/event/VisitCheckedInListener.java#L28-L38) → [AppointmentServiceImpl.markCheckedIn#L409](../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/service/impl/AppointmentServiceImpl.java#L409) |

---

## 2. Luồng Check-in chi tiết

### 2.1. Sơ đồ tuần tự

```
Lễ tân (FE)        Gateway        clinical-service                          auth / appointment        MySQL clinical        RabbitMQ
   │ POST /check-in   │               │                                            │                       │                    │
   │─────────────────►│ JWT ok,       │                                            │                       │                    │
   │                  │ gắn X-User-*  │                                            │                       │                    │
   │                  │──────────────►│ @PreAuthorize RECEPTIONIST                  │                       │                    │
   │                  │               │ [A] (nếu chọn Bác sĩ) GET /internal/users/{id} ─► auth               │                    │
   │                  │               │ [B] (nếu có hẹn) GET /internal/appointments/{id} ─► appointment      │                    │
   │                  │               │ [C] GET_LOCK('vetclinic:visit-pet:<petId>')                         │                    │
   │                  │               │ [D] BEGIN ─ kiểm tra ─ INSERT pet_visits ─ history ─ detail ─ invoice ─ outbox ─ COMMIT ─►│
   │                  │               │ [E] RELEASE_LOCK                                                     │                    │
   │◄──── 201 ────────│◄──────────────│                                                                      │                    │
   │                  │               │            OutboxRelay (≤ 500 ms) đọc outbox_events PENDING ─────────────────────────►│ visit.checked_in
   │                  │               │                                                                      │   ┌───────────────┤
   │                  │               │              appointment: CONFIRMED → CHECKED_IN ◄────────────────────────┤ notification: báo Lễ tân
   │                  │               │              clinical QueueIssuerListener: ca cấp cứu → phiếu priority 2 ◄┘ reporting: visit_facts
```

### 2.2. Phần ngoài giao dịch: `checkIn()` [L149-L189](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L149-L189)

Method **không** có `@Transactional` (chú thích [L144-L148](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L144-L148)): lời gọi Feign phải nằm ngoài giao dịch, và khóa theo thú cưng phải giữ tới **sau** commit.

| Dòng | Việc | Gọi ra ngoài | Lỗi |
|---|---|---|---|
| L151 | Người thao tác = Lễ tân hiện tại (`SecurityUtils`) | – | – |
| L156 | Nếu Lễ tân chọn Bác sĩ ngay: `fetchActiveDoctor` ([L772-L782](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L772-L782)) | Feign `GET auth /internal/users/{id}` | Không phải Bác sĩ / không ACTIVE → `CLIN_1316`; auth sập → `SYS_1004` |
| L161-L163 | Lịch hẹn đã được tiếp nhận rồi | `SELECT EXISTS pet_visits WHERE appointment_id = ?` | `CLIN_1306` |
| L164-L168 | Lấy lịch hẹn | Feign `GET appointment /internal/appointments/{id}` | `APPT_1202` |
| L169-L171 | Phải `CONFIRMED` và **đúng ngày hôm nay** (giờ VN qua `clock`) | – | `APPT_1205` |
| L172-L178 | Thú cưng phải khớp lịch; lý do khám lấy từ lịch nếu Lễ tân không nhập | – | `SYS_1001` |
| L180-L182 | Vãng lai thì bắt buộc có `petId` | – | `SYS_1001` |
| L187-L188 | `lockService.runLocked("vetclinic:visit-pet:<petId>", ...)` rồi `transactionTemplate.execute(createVisit)` | MySQL `GET_LOCK` (Hiển) | Đợi khóa quá hạn → `SYS_1008` |

Vì sao cần khóa theo thú cưng: hai Lễ tân (hoặc bấm đúp) cùng check-in một thú cưng; cả hai đều đọc "chưa có đợt khám mở" rồi cùng `INSERT` → hai đợt khám song song cho một con. `GET_LOCK` tuần tự hóa hai request; khóa nhả **sau** commit nên request thứ hai chắc chắn thấy đợt khám thứ nhất.

### 2.3. Phần trong giao dịch: `createVisit()` [L191-L234](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L191-L234)

| Bước | Dòng | Việc | Tác động CSDL `pet_clinic_clinical_db` |
|---|---|---|---|
| 1 | L193-L194 | Nạp thú cưng chưa xóa mềm | `SELECT pets JOIN species WHERE id = ? AND deleted_at IS NULL` (`APPT_1201` nếu không có) |
| 2 | L195-L197 | Thú cưng còn đợt khám ở trạng thái mở (`VisitStatus.ACTIVE`) | `SELECT EXISTS ... status IN (...)` → `CLIN_1306` |
| 3 | L198-L200 | Kiểm tra lại lịch hẹn đã tiếp nhận (lần này trong khóa) | `SELECT EXISTS` |
| 4 | L203-L216 | Tạo `PetVisit`: mã `VIS-YYYY-XXXXXX` (đuôi ngẫu nhiên, UNIQUE), `status = WAITING`, `checked_in_at`, `receptionist_id`, `is_emergency`, `doctor_id` + `doctor_name_snapshot` (nếu chọn) | **`INSERT pet_visits`** (id UUIDv7, `version = 0`) |
| 5 | L218-L221 | `support.record(..., null → WAITING, ...)` ghi chú "Tiếp nhận khách vãng lai / có lịch hẹn #… (CẤP CỨU), chọn Bác sĩ #…" | **`INSERT pet_visit_status_histories`** (`from_status = NULL`, `to_status = WAITING`, `changed_by_user_id` = Lễ tân) |
| 6 | L224-L225 | Lấy dịch vụ khám `EXAM_GEN` còn hoạt động | `SELECT services WHERE code = 'EXAM_GEN'` (`CLIN_1320`) |
| 7 | L226 → [createDetail#L521-L533](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L521-L533) | Tạo dòng chỉ định phí khám `PENDING` | **`INSERT visit_service_details`** |
| 7a | [createInvoice#L120-L131](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L120-L131) | Lấy giá đang hiệu lực (`ServicePriceBook.current`) và **chụp** `unit_price`, `vat_rate` vào hóa đơn (EX-20: đổi giá sau không ảnh hưởng) | `SELECT service_prices` đang mở; **`INSERT service_invoices`** (`SINV-YYYY-XXXXXX`, `PENDING`, 1 hóa đơn / 1 dòng chỉ định – UNIQUE) |
| 7b | [recordDetail#L104-L115](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L104-L115) | Nhật ký chỉ định `action = ORDERED` | **`INSERT visit_service_detail_histories`** |
| 8 | L230-L232 | `outboxWriter.write("VISIT", visitId, new VisitCheckedInEvent(...))` với tên thú cưng, mã loài, chủ nuôi, tên Bác sĩ (snapshot) | **`INSERT outbox_events`** (`routing_key = visit.checked_in`, `PENDING`) |
| 9 | L233 | Trả chi tiết ca (kèm phí khám vừa lập) | COMMIT cả 6 lệnh INSERT cùng lúc |

Sau đó controller gọi `enricher.enrich(...)` để gắn số phòng Bác sĩ (gọi auth **sau** commit, lỗi thì bỏ qua) và trả **201**.

**Không có gì được ghi sang CSDL appointment trong giao dịch này** (database per service). Không phát phiếu trong giao dịch tiếp đón: ca thường chờ thu phí (`ServiceInvoicePaidEvent` → phát phiếu), ca cấp cứu nhận phiếu từ listener.

### 2.4. Sau commit: ai làm gì với `visit.checked_in`

| Consumer | Code | Việc | Ghi |
|---|---|---|---|
| appointment-service | [VisitCheckedInListener#L28-L38](../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/event/VisitCheckedInListener.java#L28-L38) | Vãng lai (`appointmentId == null`) thì bỏ qua; có hẹn thì `idempotentConsumer.run(eventId, ...)` → `markCheckedIn` | `INSERT processed_events`; `UPDATE appointments SET status = 'CHECKED_IN'`; `INSERT appointment_status_histories (CONFIRMED → CHECKED_IN)`; nhận trùng thì bỏ qua ([L413](../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/service/impl/AppointmentServiceImpl.java#L413)) |
| clinical-service | [QueueIssuerListener#L106](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/queue/QueueIssuerListener.java#L106) (Hiển) | Ca cấp cứu (hoặc phí khám không cần thu trước) → phát phiếu `DOCTOR` priority 2 trên Redis | Redis `ticket:*`, `queue:*` |
| notification-service | [onVisitCheckedIn#L180](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L180) (Khởi) | Đẩy tới `/topic/role/RECEPTIONIST` (mục chờ thu phí), Bác sĩ được chọn, chủ nuôi | Bộ nhớ |
| reporting-service | listener (Hiển) | Tăng lượt khám trong ngày | `visit_facts` |

**Đây là ví dụ nhất quán sau (eventual consistency):** trong khoảng dưới 1 giây sau khi Lễ tân bấm, lịch hẹn vẫn hiện `CONFIRMED`. Chấp nhận được vì không quyết định nghiệp vụ nào dựa vào khoảng đó; check-in lần hai đã bị chặn bằng `existsByAppointmentId` ở chính clinical.

---

## 3. Phân công Bác sĩ (UC-21, Q2)

[assignDoctor#L296-L300](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L296-L300) → [applyAssignment#L302-L317](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L302-L317):

1. **Ngoài giao dịch:** `fetchActiveDoctor` kiểm tra với auth-service **tại thời điểm ghi** (EX-17: Bác sĩ vừa bị khóa thì `CLIN_1316`).
2. **Trong giao dịch:** `support.lock(visitId)` = `SELECT ... FOR UPDATE` ([PetVisitRepository#L30-L32](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/repository/PetVisitRepository.java#L30-L32)); chỉ ca `WAITING`; `UPDATE pet_visits SET doctor_id, doctor_name_snapshot` (trạng thái không đổi nên không ghi lịch sử).
3. `queue.reassignDoctorTicket` (Hiển): sau commit, phiếu đang chờ chuyển sang hàng đợi Bác sĩ mới, **giữ số và thứ tự**.

Gỡ phân công: [unassignDoctor#L317-L330](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L317-L330), phiếu về `UNASSIGNED`.

## 4. Hủy tiếp nhận (T03, EX-03)

[cancel#L716-L731](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L716-L731), chỉ Lễ tân, body `{"reason": "..."}`:

| Việc | CSDL |
|---|---|
| Khóa dòng đợt khám, phải `WAITING` | `SELECT ... FOR UPDATE` |
| `cancelOpenDetails`: dịch vụ khám → `CANCELLED`; hóa đơn phí khám **chưa thu → `CANCELLED`, đã thu → giữ `PAID`** (phí khám không hoàn) | `UPDATE visit_service_details`, `INSERT visit_service_detail_histories (CANCELLED)`, `UPDATE service_invoices` |
| `queue.cancelActiveTickets`: phiếu đang chờ → `CANCELLED` (lịch sử phiếu trong giao dịch, xóa Redis sau commit) | `INSERT queue_ticket_histories` |
| `support.transition(→ CANCELLED, reason)`: lý do ghi vào `notes` của dòng lịch sử (không có cột `cancel_reason`) | `UPDATE pet_visits`, `INSERT pet_visit_status_histories` |
| `publishVisitCancelled` ([L734-L737](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L734-L737)) | `INSERT outbox_events (visit.cancelled)` |

## 5. Ngoại lệ đã xử lý trong luồng

| EX | Tình huống | Xử lý |
|---|---|---|
| EX-02 | Khách vãng lai | Cùng endpoint, `appointmentId = null`; khách đến sau khi lịch đã `NO_SHOW` cũng nhận như vãng lai |
| EX-03 | Khách bỏ về khi đang chờ | `POST /{id}/cancel` |
| EX-04 | Cấp cứu | `isEmergency = true` → phiếu priority 2 đứng đầu mọi hàng đợi, thu sau |
| – | Check-in trùng (bấm đúp, hai quầy) | Khóa tên theo thú cưng + `CLIN_1306` |
| – | Lịch không đúng ngày / chưa duyệt | `APPT_1205` |
| EX-17 | Chọn Bác sĩ vừa bị khóa | `CLIN_1316` (kiểm tra lúc ghi) |

## 6. Thử tận tay (theo Task 3.2)

```bash
curl -X POST $G/api/v1/clinical/pet-visits/check-in -H "Authorization: Bearer $TOKEN_REC" -H 'Content-Type: application/json' \
  -d '{"petId":"019a9442-d820-7000-8000-000000000002","appointmentId":null,"isEmergency":false,"reasonForVisit":"Ngứa, rụng lông"}'
# 201, status WAITING, có 1 hóa đơn phí khám 100000.00 PENDING
# Gửi lại lần nữa → 409 CLIN_1306
docker compose exec mysql-server mysql -uroot -p -e "SELECT routing_key,status FROM pet_clinic_clinical_db.outbox_events ORDER BY id DESC LIMIT 3"
```

## 7. Tự kiểm tra

1. Vì sao `checkIn()` không có `@Transactional` mà dùng `transactionTemplate` bên trong?
2. Vì sao không gọi Feign `POST /appointments/{id}/check-in` để đổi trạng thái lịch hẹn ngay?
3. Nếu RabbitMQ sập đúng lúc check-in, lịch hẹn có bao giờ chuyển `CHECKED_IN` không? Nhờ đâu?
4. Check-in tạo những dòng nào trong những bảng nào?
5. Vì sao hóa đơn phải chụp `unit_price` chứ không tham chiếu bảng giá?
