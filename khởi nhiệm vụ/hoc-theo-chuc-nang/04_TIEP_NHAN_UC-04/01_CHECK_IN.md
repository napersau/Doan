# UC-04 (1/2): Tiếp nhận thú cưng (check-in), chuyển SM-01 **T01** (`→ WAITING`)

> Mục tiêu: Lễ tân tiếp nhận khách **có lịch hẹn** (chọn `appointmentId`) hoặc **vãng lai** (chọn `petId`). Hệ thống:
> 1. tạo đợt khám `pet_visits` ở trạng thái `WAITING`;
> 2. lập dịch vụ khám + **hóa đơn phí khám PENDING**;
> 3. phát `VisitCheckedInEvent`, để appointment đổi lịch hẹn sang `CHECKED_IN`, notification báo màn hình, reporting đếm lượt khám, và clinical phát phiếu ngay nếu là **cấp cứu**.
>
> Ca thường **chưa có số thứ tự** cho tới khi nộp phí khám (phát phiếu sau khi thu tiền là phần của Hiển).
> Phân công: luồng tiếp nhận, Feign, khóa tên, outbox → RabbitMQ **[Khởi]**; phát phiếu Redis / `QueueIssuerListener` **[Hiển]**.

## 1. Lời gọi từ FE

```http
POST /api/v1/clinical/pet-visits/check-in          Authorization: Bearer <JWT lễ tân>
{ "appointmentId": "0199...", "reasonForVisit": "Bỏ ăn 2 ngày", "isEmergency": false, "doctorId": null }
-- hoặc khách vãng lai:
{ "petId": "0199...", "reasonForVisit": "...", "isEmergency": true }
```

FE: `visitsApi.checkIn` ([endpoints.js:96](../../../fe/src/api/endpoints.js#L96)).

## 2. Đi qua những file nào

| # | Service | File | Method |
|---|---|---|---|
| 1 | gateway | [application.yml](../../../vetclinic-backend/api-gateway/src/main/resources/application.yml) | `/api/v1/clinical/**` → `lb://clinical-service` |
| 2 | clinical | [VisitController.java:48](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/VisitController.java#L48) | `checkIn` (`hasRole('RECEPTIONIST')`) → 201 |
| 3 | clinical | [CheckInRequest.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/dto/request/CheckInRequest.java) | `petId`, `appointmentId`, `reasonForVisit`, `isEmergency`, `doctorId` |
| 4 | clinical | [VisitServiceImpl.java:150-190](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L150) | `checkIn` (**không** `@Transactional`) |
| 5 | clinical → auth | [AuthClient.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AuthClient.java) → [InternalUserController](../../../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/controller/InternalUserController.java#L45) | `fetchActiveDoctor` (L788) khi chọn sẵn BS |
| 6 | clinical → appointment | [AppointmentClient.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/client/AppointmentClient.java) → [InternalAppointmentController](../../../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/controller/InternalAppointmentController.java) | `GET /internal/appointments/{id}` |
| 7 | common | [NamedLockService.java:55](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/lock/NamedLockService.java#L55) | `runLocked("vetclinic:visit-pet:<petId>")` |
| 8 | clinical | [VisitServiceImpl.java:192-235](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L192) | `createVisit` (trong `transactionTemplate`) |
| 9 | clinical | [VisitSupport.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L93) | `recordVisitHistory`, `createInvoice` (L120), `recordDetailHistory` (L104) |
| 10 | clinical | [VisitServiceImpl.java:537](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L537) | `createDetail` |
| 11 | common | [OutboxWriter.java](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/outbox/OutboxWriter.java#L46) | `VisitCheckedInEvent` → `visit.checked_in` |
| 12 | appointment | [VisitCheckedInListener.java](../../../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/event/VisitCheckedInListener.java) → [AppointmentServiceImpl.java:409](../../../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/service/impl/AppointmentServiceImpl.java#L409) | `markCheckedIn` |
| 13 | notification | [NotificationEventListener.java:181](../../../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/event/NotificationEventListener.java#L181) | `onVisitCheckedIn` |
| 14 | clinical | [QueueIssuerListener.java:106](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/queue/QueueIssuerListener.java#L106) | `onVisitCheckedIn`: phiếu cấp cứu **[Hiển]** |
| 15 | reporting | `ReportingListeners.onVisitCheckedIn` | `visit_facts` **[Hiển]** |
| 16 | clinical | [VisitEnricher.java](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitEnricher.java) | gắn số phòng BS (Feign, **sau commit**, lỗi thì bỏ qua) |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant GW as api-gateway
    participant VC as VisitController
    participant VS as VisitServiceImpl.checkIn<br/>(KHÔNG TX)
    participant AU as auth-service /internal
    participant AP as appointment-service /internal
    participant NL as NamedLockService
    participant TX as createVisit (transactionTemplate)
    participant DB as clinical_db
    participant MQ as RabbitMQ
    participant APL as appointment listener
    participant NO as notification
    participant QI as QueueIssuerListener [Hiển]

    GW->>VC: POST /clinical/pet-visits/check-in
    VC->>VS: checkIn(req)
    opt chọn sẵn Bác sĩ
        VS->>AU: Feign GET /internal/users/{doctorId}
        AU-->>VS: không phải BS ACTIVE → CLIN_1316
    end
    opt có appointmentId
        VS->>DB: existsByAppointmentId → CLIN_1306
        VS->>AP: Feign GET /internal/appointments/{id}
        AP-->>VS: phải CONFIRMED và đúng hôm nay, nếu không APPT_1205
    end
    VS->>NL: runLocked("vetclinic:visit-pet:<petId>")  (GET_LOCK MySQL)
    NL->>TX: transactionTemplate.execute
    TX->>DB: pet tồn tại? → APPT_1201
    TX->>DB: thú cưng đã có ca đang mở? → CLIN_1306
    TX->>DB: INSERT pet_visits (VIS-2026-XXXXXX, WAITING)
    TX->>DB: INSERT pet_visit_status_histories (null → WAITING)
    TX->>DB: INSERT visit_service_details (EXAM_GEN, PENDING)
    TX->>DB: INSERT service_invoices (SINV-..., chụp đơn giá + VAT)
    TX->>DB: INSERT visit_service_detail_histories (ORDERED)
    TX->>DB: INSERT outbox_events (VisitCheckedInEvent)
    TX-->>NL: COMMIT
    NL-->>VS: nhả khóa (đóng kết nối riêng)
    VS-->>VC: VisitResponse
    VC->>AU: VisitEnricher: Feign lấy số phòng BS (lỗi thì bỏ qua)
    VC-->>GW: 201
    Note over MQ: OutboxRelay gửi visit.checked_in
    MQ->>APL: appointment-service.visit.checked_in → CONFIRMED → CHECKED_IN
    MQ->>NO: báo Lễ tân / BS / chủ nuôi qua WebSocket
    MQ->>QI: cấp cứu → phát phiếu DOCTOR priority 2 (Redis)
```

## 4. Giải thích code

### 4.1. Vì sao `checkIn` **không** có `@Transactional`

```java
/**
 * KHÔNG @Transactional: lời gọi OpenFeign phải nằm ngoài transaction, và khóa tên phải còn giữ SAU KHI transaction commit.
 */
public VisitResponse checkIn(CheckInRequest request) { ... }
```

Hai lý do:
1. **Feign ngoài giao dịch.** Mở giao dịch nghĩa là giữ một kết nối CSDL từ pool. Feign có thể chờ tới 2 s (timeout); nếu nhiều request cùng chờ như vậy, pool cạn kết nối và cả service đứng (docs ghi rõ đây là lỗi của code mẫu `startExamination`).
2. **Khóa phải bọc ngoài giao dịch.** Nếu nhả khóa **trước** khi commit, request thứ hai có thể chen vào giữa, không thấy ca vừa tạo (vì chưa commit), và tạo thêm một ca nữa cho cùng thú cưng. Nên thứ tự là: lấy khóa → mở TX → ghi → commit → nhả khóa.

Vì vậy phần ghi chạy trong `transactionTemplate.execute(...)`, tức là **mở giao dịch bằng code** thay cho annotation.

### 4.2. Kiểm tra lịch hẹn qua Feign ([dòng 161-180](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L161))

```java
if (visitRepository.existsByAppointmentId(appointmentId))
    throw new AppException(ErrorCode.PET_HAS_OPEN_VISIT);                 // lịch đã được tiếp nhận rồi
AppointmentSummaryResponse appointment = appointmentClient.getAppointment(appointmentId).getData();
if (!"CONFIRMED".equals(appointment.status()) || !LocalDate.now(clock).equals(appointment.appointmentDate()))
    throw new AppException(ErrorCode.APPOINTMENT_NOT_CHECKABLE);          // APPT_1205: phải CONFIRMED và đúng hôm nay
petId = appointment.petId();                                              // lấy thú cưng từ lịch
if (reason == null) reason = appointment.reason();                        // lý do: lấy từ lịch nếu Lễ tân không nhập
```

- `AppointmentClient` là `@FeignClient(name = "appointment-service", path = "/internal/appointments")`. Tên service được Eureka phân giải; [FeignClientInterceptor](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/FeignClientInterceptor.java) chép `X-User-*` sang.
- Lịch không tồn tại thì appointment trả `{"errorCode":"APPT_1202"}`; [CustomFeignErrorDecoder](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/CustomFeignErrorDecoder.java#L25) ném lại đúng `AppException(APPT_1202)`, nên FE nhận đúng thông báo.
- appointment-service sập / chậm quá 2 s thì `SYS_1004` (503). Khi đó Lễ tân **vẫn tiếp nhận được theo kiểu vãng lai** (chọn `petId`, không cần Feign sang appointment).
- `LocalDate.now(clock)`: `clock` là bean múi giờ `Asia/Ho_Chi_Minh`. JVM chạy UTC, nên nếu không dùng `clock` thì 6 giờ sáng giờ VN vẫn bị tính là ngày hôm trước.

### 4.3. Khóa tên MySQL theo thú cưng ([NamedLockService](../../../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/lock/NamedLockService.java#L55))

```java
return lockService.runLocked(List.of("vetclinic:visit-pet:" + petId), () -> transactionTemplate.execute(
        tx -> createVisit(actor.id(), finalPetId, appointmentId, finalReason, emergency, doctorId, doctorName)));
```

**Vấn đề:** Lễ tân bấm đúp, hoặc hai quầy cùng tiếp nhận một thú cưng. Cả hai cùng chạy `existsByPetIdAndStatusIn(...)`, cùng thấy "chưa có ca đang mở", và tạo **hai** ca. Bảng `pet_visits` không có UNIQUE kiểu "một thú cưng một ca đang mở" (MySQL không có chỉ mục UNIQUE có điều kiện), và chưa có dòng nào để `FOR UPDATE`.

**Giải pháp:** `SELECT GET_LOCK('vetclinic:visit-pet:<petId>', 5)`. Đây là khóa theo **tên**, nên request thứ hai đợi tối đa 5 s. Khi được vào, nó thấy ca đã commit và nhận `CLIN_1306`. Chờ quá 5 s thì `SYS_1008` `RESOURCE_BUSY` (409, thử lại).

`NamedLockService` mở **kết nối riêng** (`DriverManager`, không lấy từ pool):
- khóa thuộc về kết nối, nên đóng kết nối là MySQL tự nhả khóa, không thể rò khóa;
- không chiếm kết nối của pool mà giao dịch bên trong đang dùng.

### 4.4. `createVisit`: một giao dịch, 6 lệnh INSERT ([dòng 192-235](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L192))

```java
Pet pet = petRepository.findWithSpeciesByIdAndDeletedAtIsNull(petId).orElseThrow(() -> PET_NOT_FOUND);
if (visitRepository.existsByPetIdAndStatusIn(petId, VisitStatus.ACTIVE))   // WAITING..WAITING_PAYMENT
    throw new AppException(ErrorCode.PET_HAS_OPEN_VISIT);                  // CLIN_1306

PetVisit visit = PetVisit.builder()
        .visitCode(String.format("VIS-%d-%s", LocalDate.now(clock).getYear(), Codes.generateRandomSuffix(6)))
        .pet(pet).appointmentId(appointmentId)
        .doctorId(doctorId).doctorNameSnapshot(doctorName)      // chụp tên BS (danh sách không phải gọi auth)
        .receptionistId(receptionistId).emergency(emergency).reasonForVisit(reasonForVisit)
        .status(VisitStatus.WAITING).checkedInAt(now).build();
visit = visitRepository.saveAndFlush(visit);

support.recordVisitHistory(visit.getId(), null, VisitStatus.WAITING, receptionistId, "Tiếp nhận khách ...");   // T01

ClinicService exam = serviceRepository.findByCode("EXAM_GEN")...;
createDetail(visit.getId(), exam, 1, "Phí khám lâm sàng (lập lúc tiếp đón)", receptionistId, ServiceDetailStatus.PENDING);

outboxWriter.write("VISIT", visit.getId(), new VisitCheckedInEvent(UuidV7.generate(clock), now, receptionistId,
        visit.getId(), visit.getVisitCode(), pet.getId(), appointmentId, emergency, doctorId,
        pet.getName(), pet.getSpecies().getCode(), pet.getOwnerId(), pet.getOwnerNameSnapshot(), doctorName));
```

- **Mã `VIS-2026-A1B2C3`**: đuôi ngẫu nhiên + cột UNIQUE, không dùng `count + 1` (hai request đồng thời sẽ cùng đếm ra một số).
- **Mỗi lần đổi trạng thái ghi lịch sử trong cùng giao dịch** (quy tắc SM-01): `from = null` nghĩa là bản ghi mới tạo.
- **`createDetail`** ([dòng 537](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/VisitServiceImpl.java#L537)): mỗi dòng chỉ định có **đúng một** hóa đơn riêng. [VisitSupport.createInvoice](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/VisitSupport.java#L120) lấy giá đang hiệu lực từ `service_prices` và **chụp** `unit_price`, `vat_rate` vào hóa đơn (EX-20: đổi bảng giá sau đó không ảnh hưởng ca này). Số tiền **không lưu**; tính bằng VIEW `v_service_invoice_amounts`.
- **Sự kiện mang đủ dữ liệu hiển thị** (tên thú cưng, loài, chủ nuôi, tên BS), để consumer không phải gọi ngược clinical.

### 4.5. Phía nhận `visit.checked_in`

| Consumer | Làm gì | Chống trùng |
|---|---|---|
| appointment [VisitCheckedInListener](../../../vetclinic-backend/appointment-service/src/main/java/com/vetclinic/appointment/event/VisitCheckedInListener.java) | khách vãng lai (`appointmentId == null`) thì bỏ qua; còn lại `markCheckedIn`: khóa dòng, `CONFIRMED → CHECKED_IN`, ghi lịch sử. Lịch đã `NO_SHOW` thì giữ nguyên (FR-18) | `IdempotentConsumer` |
| notification `onVisitCheckedIn` | Lễ tân: "Ca mới vào hàng đợi"; BS được chọn: làm mới hàng đợi; cấp cứu: báo **mọi BS** (CRITICAL); chủ nuôi: "Đã tiếp nhận thú cưng" | `ProcessedEvents` (bộ nhớ) |
| clinical `QueueIssuerListener` **[Hiển]** | cấp cứu → `queue.issue(DOCTOR, priority 2)` ngay; ca thường **chờ thu phí khám** | khóa dòng + kiểm tra đã có phiếu |
| reporting **[Hiển]** | thêm dòng `visit_facts` | `processed_events` |

**Vì sao appointment cập nhật bằng sự kiện mà không gọi Feign `PUT`?** Quy tắc đồ án: Feign chỉ đọc. Nếu gọi Feign ghi mà appointment sập, Lễ tân không tiếp nhận được khách; hoặc ghi được một bên, bên kia lỗi, dữ liệu lệch nhau. Với outbox: ca khám chắc chắn đã tạo, còn lịch hẹn sẽ đổi trạng thái khi appointment chạy lại.

### 4.6. Sau commit: `VisitEnricher`

Controller gọi `enricher.enrich(...)` **sau khi** service trả về (giao dịch đã đóng): Feign `GET /internal/users?ids=` lấy số phòng và cờ `doctorActive`. Lỗi thì **bỏ qua** (chỉ là thông tin hiển thị) và không làm hỏng lần tiếp nhận đã thành công.

## 5. Dữ liệu thay đổi

| Bảng (clinical_db) | Dòng mới |
|---|---|
| `pet_visits` | 1 (`WAITING`) |
| `pet_visit_status_histories` | 1 (`NULL → WAITING`) |
| `visit_service_details` | 1 (dịch vụ `EXAM_GEN`, `PENDING`) |
| `service_invoices` | 1 (`PENDING`, chụp giá) |
| `visit_service_detail_histories` | 1 (`ORDERED`) |
| `outbox_events` | 1 (`visit.checked_in`) |
| appointment_db | `appointments.status = CHECKED_IN` + `appointment_status_histories`, `processed_events` |

## 6. Mã lỗi

| Mã | HTTP | Khi nào |
|---|---|---|
| `SYS_1003` | 403 | không phải Lễ tân |
| `SYS_1001` | 400 | không chọn thú cưng / lịch; thú cưng không khớp lịch |
| `APPT_1201` | 404 | thú cưng không tồn tại / đã xóa |
| `APPT_1202` | 404 | lịch hẹn không tồn tại (từ appointment qua Feign) |
| `APPT_1205` | 400 | lịch không `CONFIRMED` hoặc không phải hôm nay |
| `CLIN_1306` | 409 | thú cưng đang có ca mở / lịch đã tiếp nhận |
| `CLIN_1316` | 409 | Bác sĩ chọn sẵn không còn `ACTIVE` |
| `SYS_1004` | 503 | auth / appointment không phản hồi (Feign) |
| `SYS_1008` | 409 | chờ khóa tên quá 5 s (`RESOURCE_BUSY`) |

## 7. Thử tận tay

UI: đăng nhập `letan_hoa` → Tiếp nhận → chọn lịch hẹn hôm nay của `khach_lan` (thú cưng Lu).

```sql
-- Ca vừa tạo + lịch sử + hóa đơn phí khám
SELECT visit_code, status, is_emergency, doctor_name_snapshot FROM pet_clinic_clinical_db.pet_visits ORDER BY checked_in_at DESC LIMIT 1;
SELECT from_status, to_status, notes FROM pet_clinic_clinical_db.pet_visit_status_histories ORDER BY id DESC LIMIT 1;
SELECT i.invoice_code, i.unit_price, i.vat_rate, i.payment_status FROM pet_clinic_clinical_db.service_invoices i ORDER BY i.created_at DESC LIMIT 1;
-- Sự kiện đã gửi và lịch hẹn đã CHECKED_IN
SELECT event_type, routing_key, status FROM pet_clinic_clinical_db.outbox_events ORDER BY id DESC LIMIT 1;
SELECT a.appointment_code, h.from_status, h.to_status, h.notes
FROM pet_clinic_appointment_db.appointment_status_histories h
JOIN pet_clinic_appointment_db.appointments a ON a.id = h.appointment_id ORDER BY h.id DESC LIMIT 1;
```

Thử đua tranh: gửi cùng một request check-in **hai lần song song** (`curl ... & curl ...`). Một lần 201, lần kia `CLIN_1306`.

Thử tách rời service: `docker stop` appointment-service rồi check-in khách vãng lai (`petId`): vẫn 201. Bật lại thì không có gì phải bù, vì khách vãng lai không có lịch hẹn.

## 8. Tự kiểm tra

1. Vì sao `checkIn` không có `@Transactional` mà dùng `transactionTemplate`?
2. Nếu nhả khóa tên **trước** khi commit thì chuyện gì có thể xảy ra?
3. Vì sao không chặn trùng bằng UNIQUE trong CSDL như khi đăng ký SĐT?
4. Hóa đơn phí khám chụp `unit_price` để làm gì? Admin đổi giá khám ngay sau đó thì hóa đơn này ra sao?
5. Vì sao appointment đổi sang `CHECKED_IN` bằng sự kiện mà không bằng Feign?
6. Ca cấp cứu và ca thường khác nhau ở điểm nào sau khi tiếp nhận?
7. auth-service sập khi đang tiếp nhận (không chọn sẵn BS): API thành công hay lỗi? Vì sao?
