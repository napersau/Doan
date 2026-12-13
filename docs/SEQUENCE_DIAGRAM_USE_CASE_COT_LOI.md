# SƠ ĐỒ TUẦN TỰ THIẾT KẾ CHI TIẾT (DESIGN SEQUENCE DIAGRAM) – 15 USE CASE CỐT LÕI

> **Mục tiêu tài liệu:** Cung cấp trọn bộ **15 sơ đồ tuần tự thiết kế chi tiết (PlantUML)** tương ứng 1-1 với 15 Use Case cốt lõi (`UC-01` → `UC-15`) trong [DAC_TA_USE_CASE_COT_LOI.md](DAC_TA_USE_CASE_COT_LOI.md), bám sát mã nguồn thực tế v4.0 (Frontend React + Backend Spring Boot Microservices) và kèm **Bảng kiểm tra chéo Balancing (`Sequence ↔ Design Class Diagram`)** cho từng sơ đồ.
>
> **Quy ước ký pháp chuẩn UML áp dụng thống nhất:**
> - **Ký pháp Lifeline theo mô hình BCE (Visual Paradigm & PlantUML):** Toàn bộ lifeline đều được khai báo gọn trên hàng đầu theo đúng 3 loại chuẩn: **`boundary`** (Boundary Lifeline — trang React `:*Page`, lớp API `:*Api`, Feign `:*Client`, `:OutboxWriter`), **`control`** (Control Lifeline — `:*Controller`, `:*ServiceImpl`, `:QueueCoordinator`, `:*Repository`, `:QueueRedisRepository`), và **`entity`** (Entity Lifeline — các thực thể miền như `appt:Appointment`, `visit:PetVisit`, `record:MedicalRecord`, `detail:VisitServiceDetail`, `result:ImagingResult`, `invoices[i]:ServiceInvoice`, `invoice:MedicineInvoice`, `lines[i]:MedicineInvoiceItem`, `openPrice:ServicePrice`, `newPrice:ServicePrice`). Tách rõ `box "Frontend (React)"` và `box "Backend (...)"` qua ranh giới `api-gateway` (JWT).
> - **Đặt tên Lifeline:** `:ClassName` cho các thành phần xử lý singleton; `tenBien:ClassName` cho thực thể nghiệp vụ cụ thể; `danhSach[i]:ClassName` cho phần tử thực thể duyệt trong vòng lặp `loop`.
> - **Balancing 100% với DCD:** Toàn bộ lifeline tầng Backend đều tồn tại trong [CLASS_LIST_BY_MODULE.md](CLASS_LIST_BY_MODULE.md) và mọi thông điệp gọi hàm đều khớp 1-1 với phương thức `public` thật trong mã nguồn (không có message mồ côi; không đưa lớp helper nội bộ ngoài DCD làm lifeline).
> - **5 loại thông điệp & khung tương tác:** Gọi đồng bộ (`->`), trả về (`-->`), tạo đối tượng mới (`create` + `-->`), tự gọi nội bộ, bất đồng bộ qua `OutboxWriter` (kèm chú thích luồng sau commit qua `OutboxRelay → RabbitMQ`), và khung `alt`, `opt`, `loop` có điều kiện `[guard]` rõ ràng.

---

## UC-01: Đặt lịch hẹn khám trực tuyến

- **Tác nhân chính:** Chủ thú cưng (`PET_OWNER`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Customer/BookingPage.js`, `fe/src/api/endpoints.js` (`appointmentsApi`), `AppointmentController`, `SlotService`, `AppointmentServiceImpl` (`appointment-service`)

```plantuml
@startuml
title sd UC-01: Đặt lịch hẹn khám trực tuyến (Chủ thú cưng)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Chủ thú cưng" as Owner

box "Frontend (React)" #EEF5FF
    boundary ":BookingPage" as Page
    boundary ":appointmentsApi" as Api
end box

box "Backend (appointment-service)" #F3FBF3
    control ":AppointmentController" as Ctrl
    control ":SlotService" as SlotSvc
    control ":AppointmentServiceImpl" as Svc
    boundary ":AuthClient" as AuthC
    boundary ":PetClient" as PetC
    control ":AppointmentRepository" as Repo
    control ":AppointmentStatusHistoryRepository" as HistRepo
    entity "appt:Appointment" as Appt
    boundary ":OutboxWriter" as Outbox
end box

box "Backend (auth-service)" #FFF8E7
    control ":InternalUserController" as AuthCtrl
    control ":UserServiceImpl" as UserSvc
    control ":UserRepository" as UserRepo
end box

box "Backend (clinical-service)" #FDF2F8
    control ":InternalClinicalController" as ClinCtrl
    control ":PetServiceImpl" as PetSvc
    control ":PetRepository" as PetRepo
end box

== Bước 1: Tra cứu khung giờ khám trống ==

Owner -> Page ++ : chọn thú cưng và ngày dự kiến khám (date)
Page -> Api ++ : slots(date)
Api -> Ctrl ++ : GET /api/v1/appointments/slots?date=...\ngetSlots(date)
Ctrl -> SlotSvc ++ : getSlots(date)
SlotSvc -> AuthC ++ : getActiveDoctorCount()
AuthC -> AuthCtrl ++ : GET /internal/users/active-doctors/count\ncountActiveDoctors()
AuthCtrl -> UserSvc ++ : countActiveDoctors()
UserSvc -> UserRepo ++ : countByRoleAndStatus(VETERINARIAN, ACTIVE)
return count
UserSvc --> AuthCtrl -- : count
AuthCtrl --> AuthC -- : 200 ApiResponse<Long>
AuthC --> SlotSvc -- : activeDoctors (sức chứa = activeDoctors × 2)
SlotSvc -> Repo ++ : countBookedBySlot(date, OCCUPYING)
return bookedCounts
SlotSvc --> Ctrl -- : List<SlotAvailabilityResponse> (14 khung 30 phút)
Ctrl --> Api -- : 200 ApiResponse
Api --> Page -- : danh sách khung giờ còn trống
Page --> Owner -- : hiển thị khung giờ còn chỗ / đã kín

== Bước 2: Xác nhận đặt lịch hẹn trực tuyến (PENDING) ==

Owner -> Page ++ : chọn thú cưng, khung giờ, nhập lý do & xác nhận đặt lịch
Page -> Api ++ : create(body)
Api -> Ctrl ++ : POST /api/v1/appointments\ncreate(request)
Ctrl -> Svc ++ : create(request)

note over Svc, PetRepo
  Kiểm tra liên dịch vụ (OpenFeign) đặt NGOÀI giao dịch CSDL
end note

Svc -> PetC ++ : getPet(request.petId())
PetC -> ClinCtrl ++ : GET /internal/pets/{id}\ngetPetSummary(id)
ClinCtrl -> PetSvc ++ : getSummary(id)
PetSvc -> PetRepo ++ : findWithSpeciesByIdAndDeletedAtIsNull(id)
return pet
PetSvc --> ClinCtrl -- : PetSummaryResponse
ClinCtrl --> PetC -- : 200 ApiResponse
PetC --> Svc -- : pet (kiểm tra tồn tại, đúng chủ nuôi & chụp snapshot)

Svc -> AuthC ++ : getActiveDoctorCount()
AuthC -> AuthCtrl ++ : GET /internal/users/active-doctors/count\ncountActiveDoctors()
AuthCtrl -> UserSvc ++ : countActiveDoctors()
UserSvc -> UserRepo ++ : countByRoleAndStatus(VETERINARIAN, ACTIVE)
return count
UserSvc --> AuthCtrl -- : count
AuthCtrl --> AuthC -- : 200 ApiResponse<Long>
AuthC --> Svc -- : activeDoctors

Svc -> Svc : GET_LOCK(slotKey, petDateKey) [khóa MySQL chống đặt trùng]

note over Svc, Outbox
  Trong 1 giao dịch cục bộ ACID (TransactionTemplate)
end note

Svc -> Repo ++ : countByAppointmentDateAndStartTimeAndStatusIn(date, start, OCCUPYING)
return booked
Svc -> Repo ++ : existsByPetIdAndAppointmentDateAndStatusIn(petId, date, OCCUPYING)
return duplicate

alt [booked >= capacity || duplicate == true]
    Svc --> Ctrl : throw AppException(SLOT_CAPACITY_EXCEEDED / DUPLICATE_APPOINTMENT)
    Ctrl --> Api : 409 ApiResponse lỗi
    Api --> Page : lỗi hết chỗ / trùng lịch trong ngày
    Page --> Owner : hiển thị cảnh báo chọn lại khung giờ
else [hợp lệ]
    Svc --> Appt : <<create>> (channel = ONLINE, status = PENDING)
    Svc -> Repo ++ : saveAndFlush(appt)
    return saved
    Svc -> HistRepo ++ : save(AppointmentStatusHistory(null -> PENDING))
    return saved
    Svc -> Outbox ++ : write("APPOINTMENT", appt.id, AppointmentBookedEvent)
    return
    note right of Outbox
      Bất đồng bộ sau commit (OutboxRelay -> RabbitMQ):
      notification-service gửi thông báo & email mã lịch hẹn (Chờ xác nhận)
    end note
    Svc --> Ctrl -- : AppointmentResponse
    Ctrl --> Api -- : 201 ApiResponse<AppointmentResponse>
    Api --> Page -- : lịch hẹn PENDING vừa tạo
    Page --> Owner -- : hiển thị mã lịch hẹn APT-...
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-01`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `slots(date)`, `create(body)` | `:appointmentsApi` | `appointmentsApi.slots`, `appointmentsApi.create` | FE Boundary (`endpoints.js`) |
| `getSlots(date)` | `:AppointmentController` / `:SlotService` | `+ getSlots(LocalDate)` | BE DCD (Module 2) — Khớp 1-1 |
| `create(request)` | `:AppointmentController` / `:AppointmentServiceImpl` | `+ create(CreateAppointmentRequest)` | BE DCD (Module 2) — Khớp 1-1 |
| `getPet(petId)` | `:PetClient` | `+ getPet(UUID)` | BE DCD (Module 2) — Khớp 1-1 |
| `getPetSummary(id)` / `getSummary(id)` / `findWithSpeciesByIdAndDeletedAtIsNull(id)` | `:InternalClinicalController` / `:PetServiceImpl` / `:PetRepository` | Các phương thức `public` tương ứng | BE DCD (Module 3A) — Khớp 1-1 |
| `getActiveDoctorCount()` | `:AuthClient` | `+ getActiveDoctorCount()` | BE DCD (Module 2) — Khớp 1-1 |
| `countActiveDoctors()` / `countByRoleAndStatus(...)` | `:InternalUserController` / `:UserServiceImpl` / `:UserRepository` | Các phương thức `public` tương ứng | BE DCD (Module 1B) — Khớp 1-1 |
| `countBookedBySlot(...)`, `countByAppointmentDateAndStartTimeAndStatusIn(...)`, `existsByPetIdAndAppointmentDateAndStatusIn(...)`, `saveAndFlush(appt)` | `:AppointmentRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 2) — Khớp 1-1 |
| `save(AppointmentStatusHistory)` | `:AppointmentStatusHistoryRepository` | `+ save(AppointmentStatusHistory)` | BE DCD (Module 2) — Khớp 1-1 |
| `write("APPOINTMENT", appt.id, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---

## UC-02: Đặt lịch hẹn khám hộ khách hàng

- **Tác nhân chính:** Lễ tân (`RECEPTIONIST`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Reception/AppointmentsPage.js`, `fe/src/api/endpoints.js` (`appointmentsApi`), `AppointmentController`, `SlotService`, `AppointmentServiceImpl` (`appointment-service`)

```plantuml
@startuml
title sd UC-02: Đặt lịch hẹn khám hộ khách hàng (Lễ tân)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Lễ tân" as LT

box "Frontend (React)" #EEF5FF
    boundary ":AppointmentsPage" as Page
    boundary ":appointmentsApi" as Api
end box

box "Backend (appointment-service)" #F3FBF3
    control ":AppointmentController" as Ctrl
    control ":SlotService" as SlotSvc
    control ":AppointmentServiceImpl" as Svc
    boundary ":AuthClient" as AuthC
    boundary ":PetClient" as PetC
    control ":AppointmentRepository" as Repo
    control ":AppointmentStatusHistoryRepository" as HistRepo
    entity "appt:Appointment" as Appt
    boundary ":OutboxWriter" as Outbox
end box

box "Backend (auth-service)" #FFF8E7
    control ":InternalUserController" as AuthCtrl
    control ":UserServiceImpl" as UserSvc
    control ":UserRepository" as UserRepo
end box

box "Backend (clinical-service)" #FDF2F8
    control ":InternalClinicalController" as ClinCtrl
    control ":PetServiceImpl" as PetSvc
    control ":PetRepository" as PetRepo
end box

== Bước 1: Tra cứu khung giờ khám trống ==

LT -> Page ++ : chọn khách hàng, thú cưng, kênh và ngày dự kiến khám (date)
Page -> Api ++ : slots(date)
Api -> Ctrl ++ : GET /api/v1/appointments/slots?date=...\ngetSlots(date)
Ctrl -> SlotSvc ++ : getSlots(date)
SlotSvc -> AuthC ++ : getActiveDoctorCount()
AuthC -> AuthCtrl ++ : GET /internal/users/active-doctors/count\ncountActiveDoctors()
AuthCtrl -> UserSvc ++ : countActiveDoctors()
UserSvc -> UserRepo ++ : countByRoleAndStatus(VETERINARIAN, ACTIVE)
return count
UserSvc --> AuthCtrl -- : count
AuthCtrl --> AuthC -- : 200 ApiResponse<Long>
AuthC --> SlotSvc -- : activeDoctors (sức chứa = activeDoctors × 2)
SlotSvc -> Repo ++ : countBookedBySlot(date, OCCUPYING)
return bookedCounts
SlotSvc --> Ctrl -- : List<SlotAvailabilityResponse> (14 khung 30 phút)
Ctrl --> Api -- : 200 ApiResponse
Api --> Page -- : danh sách khung giờ còn trống
Page --> LT -- : hiển thị khung giờ còn chỗ / đã kín

== Bước 2: Đặt lịch hộ khách hàng qua PHONE / WALK_IN (CONFIRMED) ==

LT -> Page ++ : chọn khách hàng, thú cưng, kênh (PHONE/WALK_IN), khung giờ & xác nhận đặt lịch
Page -> Api ++ : create(body)
Api -> Ctrl ++ : POST /api/v1/appointments\ncreate(request)
Ctrl -> Svc ++ : create(request)

note over Svc, PetRepo
  Kiểm tra chủ nuôi, thú cưng & số lượng bác sĩ qua OpenFeign NGOÀI giao dịch CSDL
end note

Svc -> AuthC ++ : getUser(request.ownerId())
AuthC -> AuthCtrl ++ : GET /internal/users/{id}\ngetUser(id)
AuthCtrl -> UserSvc ++ : getSummary(id)
UserSvc -> UserRepo ++ : findById(id)
return user
UserSvc --> AuthCtrl -- : UserSummaryResponse
AuthCtrl --> AuthC -- : 200 ApiResponse
AuthC --> Svc -- : owner (xác minh vai trò PET_OWNER & trạng thái ACTIVE)

Svc -> PetC ++ : getPet(request.petId())
PetC -> ClinCtrl ++ : GET /internal/pets/{id}\ngetPetSummary(id)
ClinCtrl -> PetSvc ++ : getSummary(id)
PetSvc -> PetRepo ++ : findWithSpeciesByIdAndDeletedAtIsNull(id)
return pet
PetSvc --> ClinCtrl -- : PetSummaryResponse
ClinCtrl --> PetC -- : 200 ApiResponse
PetC --> Svc -- : pet (kiểm tra đúng chủ nuôi & chụp snapshot)

Svc -> AuthC ++ : getActiveDoctorCount()
AuthC -> AuthCtrl ++ : GET /internal/users/active-doctors/count\ncountActiveDoctors()
AuthCtrl -> UserSvc ++ : countActiveDoctors()
UserSvc -> UserRepo ++ : countByRoleAndStatus(VETERINARIAN, ACTIVE)
return count
UserSvc --> AuthCtrl -- : count
AuthCtrl --> AuthC -- : 200 ApiResponse<Long>
AuthC --> Svc -- : activeDoctors

Svc -> Svc : GET_LOCK(slotKey, petDateKey) [khóa MySQL chống đặt trùng]

note over Svc, Outbox
  Trong 1 giao dịch cục bộ ACID (TransactionTemplate)
end note

Svc -> Repo ++ : countByAppointmentDateAndStartTimeAndStatusIn(date, start, OCCUPYING)
return booked
Svc -> Repo ++ : existsByPetIdAndAppointmentDateAndStatusIn(petId, date, OCCUPYING)
return duplicate

alt [booked >= capacity || duplicate == true]
    Svc --> Ctrl : throw AppException(SLOT_CAPACITY_EXCEEDED / DUPLICATE_APPOINTMENT)
    Ctrl --> Api : 409 ApiResponse lỗi
    Api --> Page : lỗi hết chỗ / trùng lịch trong ngày
    Page --> LT : hiển thị cảnh báo
else [hợp lệ]
    Svc --> Appt : <<create>> (channel = PHONE / WALK_IN, status = CONFIRMED)
    Svc -> Repo ++ : saveAndFlush(appt)
    return saved
    Svc -> HistRepo ++ : save(AppointmentStatusHistory(null -> CONFIRMED, changedBy = LT))
    return saved
    Svc -> Outbox ++ : write("APPOINTMENT", appt.id, AppointmentBookedEvent)
    return
    note right of Outbox
      Bất đồng bộ sau commit (OutboxRelay -> RabbitMQ):
      notification-service gửi thông báo & email xác nhận lịch hẹn cho khách
    end note
    Svc --> Ctrl -- : AppointmentResponse
    Ctrl --> Api -- : 201 ApiResponse<AppointmentResponse>
    Api --> Page -- : lịch hẹn CONFIRMED vừa tạo
    Page --> LT -- : hiển thị mã lịch hẹn APT-... (Đã xác nhận)
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-02`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `slots(date)`, `create(body)` | `:appointmentsApi` | `appointmentsApi.slots`, `appointmentsApi.create` | FE Boundary (`endpoints.js`) |
| `getSlots(date)` | `:AppointmentController` / `:SlotService` | `+ getSlots(LocalDate)` | BE DCD (Module 2) — Khớp 1-1 |
| `create(request)` | `:AppointmentController` / `:AppointmentServiceImpl` | `+ create(CreateAppointmentRequest)` | BE DCD (Module 2) — Khớp 1-1 |
| `getUser(ownerId)`, `getActiveDoctorCount()` | `:AuthClient` | `+ getUser(UUID)`, `+ getActiveDoctorCount()` | BE DCD (Module 2) — Khớp 1-1 |
| `getUser(id)`, `countActiveDoctors()` | `:InternalUserController` | `+ getUser(UUID)`, `+ countActiveDoctors()` | BE DCD (Module 1B) — Khớp 1-1 |
| `getSummary(id)`, `countActiveDoctors()` | `:UserServiceImpl` | `+ getSummary(UUID)`, `+ countActiveDoctors()` | BE DCD (Module 1B) — Khớp 1-1 |
| `findById(id)`, `countByRoleAndStatus(...)` | `:UserRepository` | `JpaRepository.findById`, `+ countByRoleAndStatus(...)` | BE DCD (Module 1B) — Khớp 1-1 |
| `getPet(petId)` | `:PetClient` | `+ getPet(UUID)` | BE DCD (Module 2) — Khớp 1-1 |
| `getPetSummary(id)` / `getSummary(id)` / `findWithSpeciesByIdAndDeletedAtIsNull(id)` | `:InternalClinicalController` / `:PetServiceImpl` / `:PetRepository` | Các phương thức `public` tương ứng | BE DCD (Module 3A) — Khớp 1-1 |
| `countBookedBySlot(...)`, `countByAppointmentDateAndStartTimeAndStatusIn(...)`, `existsByPetIdAndAppointmentDateAndStatusIn(...)`, `saveAndFlush(appt)` | `:AppointmentRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 2) — Khớp 1-1 |
| `save(AppointmentStatusHistory)` | `:AppointmentStatusHistoryRepository` | `+ save(AppointmentStatusHistory)` | BE DCD (Module 2) — Khớp 1-1 |
| `write("APPOINTMENT", appt.id, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---


## UC-03: Duyệt lịch hẹn trực tuyến

- **Tác nhân chính:** Lễ tân (`RECEPTIONIST`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Reception/AppointmentsPage.js`, `fe/src/api/endpoints.js` (`appointmentsApi`), `AppointmentController`, `AppointmentServiceImpl` (`appointment-service`)

```plantuml
@startuml
title sd UC-03: Duyệt lịch hẹn trực tuyến (search, confirm / cancel)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Lễ tân" as LT

box "Frontend (React)" #EEF5FF
    boundary ":AppointmentsPage" as Page
    boundary ":appointmentsApi" as Api
end box

box "Backend (appointment-service)" #F3FBF3
    control ":AppointmentController" as Ctrl
    control ":AppointmentServiceImpl" as Svc
    control ":AppointmentRepository" as Repo
    entity "appt:Appointment" as Appt
    control ":AppointmentStatusHistoryRepository" as HistRepo
    boundary ":OutboxWriter" as Outbox
end box

== Bước 1: Tải danh sách lịch hẹn chờ duyệt (PENDING) ==

LT -> Page ++ : mở màn hình Quản lý lịch hẹn (tab Chờ duyệt)
Page -> Api ++ : list({ status: "PENDING", sortBy: "createdAt", ascending: true })
Api -> Ctrl ++ : GET /api/v1/appointments\nsearch(...)
Ctrl -> Svc ++ : search(filter)
Svc -> Repo ++ : findAll(spec, pageable)
return Page<Appointment>
Svc --> Ctrl -- : PageResponse<AppointmentResponse>
Ctrl --> Api -- : 200 ApiResponse
Api --> Page -- : danh sách lịch hẹn PENDING
Page --> LT -- : hiển thị danh sách chờ duyệt

== Bước 2: Xác nhận hoặc từ chối lịch hẹn ==

alt [Lễ tân bấm Xác nhận lịch hẹn]
    LT -> Page ++ : bấm "Xác nhận" trên lịch hẹn
    Page -> Api ++ : confirm(id)
    Api -> Ctrl ++ : POST /api/v1/appointments/{id}/confirm\nconfirm(id)
    Ctrl -> Svc ++ : confirm(id)

    note over Svc, Outbox
      Trong 1 giao dịch cục bộ ACID (@Transactional)
    end note

    Svc -> Repo ++ : appt = findByIdForUpdate(id)
    return appt (khóa dòng FOR UPDATE)

    alt [appt.status != PENDING]
        Svc --> Ctrl : throw AppException(INVALID_APPOINTMENT_STATUS)
        Ctrl --> Api : 400 ApiResponse lỗi
        Api --> Page : thông báo lịch đã thay đổi trạng thái
        Page --> LT : hiển thị cảnh báo
    else [appt.status == PENDING]
        Svc -> Appt ++ : setStatus(CONFIRMED)
        deactivate Appt
        Svc -> Repo ++ : save(appt)
        return saved
        Svc -> HistRepo ++ : save(AppointmentStatusHistory(PENDING -> CONFIRMED))
        return saved
        Svc -> Outbox ++ : write("APPOINTMENT", appt.id, AppointmentStatusChangedEvent)
        return
        note right of Outbox
          Bất đồng bộ sau commit: notification-service
          báo & gửi email xác nhận lịch hẹn cho khách
        end note
        Svc --> Ctrl -- : AppointmentResponse
        Ctrl --> Api -- : 200 ApiResponse
        Api --> Page -- : lịch hẹn CONFIRMED
        Page --> LT -- : cập nhật trạng thái Đã xác nhận
    end

else [Lễ tân bấm Từ chối / Hủy lịch hẹn kèm lý do]
    LT -> Page ++ : nhập lý do từ chối & xác nhận
    Page -> Api ++ : cancel(id, reason)
    Api -> Ctrl ++ : POST /api/v1/appointments/{id}/cancel\ncancel(id, request)
    Ctrl -> Svc ++ : cancel(id, request)

    Svc -> Repo ++ : appt = findByIdForUpdate(id)
    return appt
    Svc -> Appt ++ : setStatus(CANCELLED)
    deactivate Appt
    Svc -> Repo ++ : save(appt)
    return saved
    Svc -> HistRepo ++ : save(AppointmentStatusHistory(PENDING -> CANCELLED, reason))
    return saved
    Svc -> Outbox ++ : write("APPOINTMENT", appt.id, AppointmentStatusChangedEvent)
    return
    Svc --> Ctrl -- : AppointmentResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : lịch hẹn CANCELLED (nhả 1 suất khung giờ)
    Page --> LT -- : cập nhật trạng thái Đã hủy
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-03`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `list(query)`, `confirm(id)`, `cancel(id, reason)` | `:appointmentsApi` | `appointmentsApi.list`, `.confirm`, `.cancel` | FE Boundary (`endpoints.js`) |
| `search(...)`, `confirm(id)`, `cancel(id, request)` | `:AppointmentController` | `+ search(...)`, `+ confirm(UUID)`, `+ cancel(UUID, CancelAppointmentRequest)` | BE DCD (Module 2) — Khớp 1-1 |
| `search(filter)`, `confirm(id)`, `cancel(id, request)` | `:AppointmentServiceImpl` | `+ search(...)`, `+ confirm(UUID)`, `+ cancel(UUID, CancelAppointmentRequest)` | BE DCD (Module 2) — Khớp 1-1 |
| `findAll(spec, pageable)`, `findByIdForUpdate(id)`, `save(appt)` | `:AppointmentRepository` | `+ findByIdForUpdate(UUID)`, `JpaRepository` / `JpaSpecificationExecutor` | BE DCD (Module 2) — Khớp 1-1 |
| `setStatus(CONFIRMED / CANCELLED)` | `appt:Appointment` | `+ setStatus(AppointmentStatus)` | BE DCD (Module 2) — Khớp 1-1 |
| `save(AppointmentStatusHistory)` | `:AppointmentStatusHistoryRepository` | `+ save(AppointmentStatusHistory)` | BE DCD (Module 2) — Khớp 1-1 |
| `write("APPOINTMENT", appt.id, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---

## UC-04: Tiếp nhận thú cưng tại quầy

- **Tác nhân chính:** Lễ tân (`RECEPTIONIST`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Reception/IntakePage.js`, `fe/src/api/endpoints.js` (`visitsApi`), `VisitController`, `VisitServiceImpl` (`clinical-service`)

```plantuml
@startuml
title sd UC-04: Tiếp nhận thú cưng tại quầy (checkIn & cancel)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Lễ tân" as LT

box "Frontend (React)" #EEF5FF
    boundary ":IntakePage" as Page
    boundary ":visitsApi" as Api
end box

box "Backend (clinical-service)" #F3FBF3
    control ":VisitController" as Ctrl
    control ":VisitServiceImpl" as Svc
    boundary ":AuthClient" as AuthC
    boundary ":AppointmentClient" as ApptC
    control ":PetRepository" as PetRepo
    control ":PetVisitRepository" as VRepo
    control ":ClinicServiceRepository" as CSRepo
    control ":VisitServiceDetailRepository" as DRepo
    control ":ServicePriceRepository" as PRepo
    control ":ServiceInvoiceRepository" as IRepo
    entity "visit:PetVisit" as Visit
    boundary ":OutboxWriter" as Outbox
end box

box "Backend (auth-service)" #FFF8E7
    control ":InternalUserController" as AuthCtrl
    control ":UserServiceImpl" as UserSvc
    control ":UserRepository" as UserRepo
end box

box "Backend (appointment-service)" #F5F3FF
    control ":InternalAppointmentController" as ApptCtrl
    control ":AppointmentServiceImpl" as ApptSvc
    control ":AppointmentRepository" as ApptRepo
end box

== Bước 1: Tiếp nhận (Check-in theo lịch hẹn hoặc vãng lai / cấp cứu) ==

LT -> Page ++ : chọn thú cưng, (tùy chọn) lịch hẹn / bác sĩ / cờ cấp cứu & bấm Tiếp nhận
Page -> Api ++ : checkIn(body)
Api -> Ctrl ++ : POST /api/v1/clinical/pet-visits/check-in\ncheckIn(request)
Ctrl -> Svc ++ : checkIn(request)

note over Svc, ApptRepo
  Gọi OpenFeign sang auth-service & appointment-service đặt NGOÀI giao dịch CSDL
end note

opt [request.doctorId() != null]
    Svc -> AuthC ++ : getUser(request.doctorId())
    AuthC -> AuthCtrl ++ : GET /internal/users/{id}\ngetUser(id)
    AuthCtrl -> UserSvc ++ : getSummary(id)
    UserSvc -> UserRepo ++ : findById(id)
    return user
    UserSvc --> AuthCtrl -- : UserSummaryResponse
    AuthCtrl --> AuthC -- : 200 ApiResponse
    AuthC --> Svc -- : doctor (kiểm tra VETERINARIAN & ACTIVE)
end

opt [request.appointmentId() != null (khách có lịch hẹn)]
    Svc -> VRepo ++ : existsByAppointmentId(appointmentId)
    return alreadyUsed
    Svc -> ApptC ++ : getAppointment(appointmentId)
    ApptC -> ApptCtrl ++ : GET /internal/appointments/{id}\ngetById(id)
    ApptCtrl -> ApptSvc ++ : getForInternal(id)
    ApptSvc -> ApptRepo ++ : findById(id)
    return appointment
    ApptSvc --> ApptCtrl -- : AppointmentResponse
    ApptCtrl --> ApptC -- : 200 ApiResponse
    ApptC --> Svc -- : appt (kiểm tra CONFIRMED, đúng ngày hôm nay & đúng petId)
end

Svc -> Svc : GET_LOCK("vetclinic:visit-pet:" + petId)

note over Svc, Outbox
  Trong 1 giao dịch cục bộ ACID (TransactionTemplate)
end note

Svc -> PetRepo ++ : findWithSpeciesByIdAndDeletedAtIsNull(petId)
return pet
Svc -> VRepo ++ : existsByPetIdAndStatusIn(petId, ACTIVE)
return hasOpenVisit

alt [hasOpenVisit == true]
    Svc --> Ctrl : throw AppException(PET_HAS_OPEN_VISIT)
    Ctrl --> Api : 409 ApiResponse lỗi
    Api --> Page : thú cưng đang có đợt khám chưa kết thúc
    Page --> LT : hiển thị cảnh báo
else [hợp lệ]
    Svc --> Visit : <<create>> (status = WAITING, emergency, doctorNameSnapshot)
    Svc -> VRepo ++ : saveAndFlush(visit)
    return saved (+ lưu PetVisitStatusHistory null -> WAITING)

    Svc -> CSRepo ++ : findByCode("EXAM_GEN")
    return examService
    Svc -> DRepo ++ : saveAndFlush(VisitServiceDetail(PENDING, qty=1))
    return detail (+ lưu VisitServiceDetailHistory ORDERED)
    Svc -> PRepo ++ : findEffective(examService.id, now)
    return effectivePrice
    Svc -> IRepo ++ : saveAndFlush(ServiceInvoice(PENDING, unitPrice, vatRate))
    return invoice

    Svc -> Outbox ++ : write("VISIT", visit.id, VisitCheckedInEvent)
    return
    note right of Outbox
      Bất đồng bộ sau commit (OutboxRelay -> RabbitMQ):
      - appointment-service: chuyển lịch hẹn -> CHECKED_IN
      - clinical (QueueIssuerListener): nếu cấp cứu -> phát ngay phiếu DOCTOR priority=2
      - reporting-service: tạo dòng visit_facts
      - notification-service: cập nhật mục chờ thu phí khám
    end note

    Svc --> Ctrl -- : VisitResponse
    Ctrl --> Api -- : 201 ApiResponse<VisitResponse>
    Api --> Page -- : đợt khám vừa tạo (VIS-...)
    Page --> LT -- : hiển thị mã đợt khám & chuyển bước thu phí khám
end

== Nhánh thay thế: Hủy đợt khám đang chờ (khách bỏ về khi WAITING) ==

opt [Lễ tân hủy đợt khám ở trạng thái WAITING]
    LT -> Page ++ : bấm Hủy tiếp nhận & nhập lý do
    Page -> Api ++ : cancel(visitId, reason)
    Api -> Ctrl ++ : POST /api/v1/clinical/pet-visits/{id}/cancel\ncancel(id, request)
    Ctrl -> Svc ++ : cancel(id, request)
    Svc -> VRepo ++ : findByIdForUpdate(id)
    return visit
    Svc -> DRepo ++ : findByVisitIdOrderByIdAsc(id)
    return details (hủy các chỉ định mở & hóa đơn PENDING)
    Svc -> VRepo ++ : save(visit[CANCELLED])
    return saved (+ lịch sử WAITING -> CANCELLED)
    Svc -> Outbox ++ : write("VISIT", visit.id, VisitCancelledEvent)
    return
    Svc --> Ctrl -- : VisitResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : đợt khám CANCELLED
    Page --> LT -- : thông báo đã hủy tiếp nhận
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-04`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `checkIn(body)`, `cancel(visitId, reason)` | `:visitsApi` | `visitsApi.checkIn`, `visitsApi.cancel` | FE Boundary (`endpoints.js`) |
| `checkIn(request)`, `cancel(id, request)` | `:VisitController` | `+ checkIn(CheckInRequest)`, `+ cancel(UUID, ReasonRequest)` | BE DCD (Module 3B) — Khớp 1-1 |
| `checkIn(request)`, `cancel(id, request)` | `:VisitServiceImpl` | `+ checkIn(CheckInRequest)`, `+ cancel(UUID, ReasonRequest)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getUser(doctorId)` | `:AuthClient` | `+ getUser(UUID)` | BE DCD (Module 3A/3B) — Khớp 1-1 |
| `getUser(id)` / `getSummary(id)` / `findById(id)` | `:InternalUserController` / `:UserServiceImpl` / `:UserRepository` | Các phương thức `public` tương ứng | BE DCD (Module 1B) — Khớp 1-1 |
| `getAppointment(appointmentId)` | `:AppointmentClient` | `+ getAppointment(UUID)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getById(id)` / `getForInternal(id)` / `findById(id)` | `:InternalAppointmentController` / `:AppointmentServiceImpl` / `:AppointmentRepository` | Các phương thức `public` tương ứng | BE DCD (Module 2) — Khớp 1-1 |
| `findWithSpeciesByIdAndDeletedAtIsNull(petId)` | `:PetRepository` | `+ findWithSpeciesByIdAndDeletedAtIsNull(UUID)` | BE DCD (Module 3A/3B) — Khớp 1-1 |
| `existsByAppointmentId`, `existsByPetIdAndStatusIn`, `saveAndFlush`, `findByIdForUpdate`, `save` | `:PetVisitRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 3B) — Khớp 1-1 |
| `findByCode("EXAM_GEN")` | `:ClinicServiceRepository` | `+ findByCode(String)` | BE DCD (Module 3A/3B) — Khớp 1-1 |
| `saveAndFlush(...)`, `findByVisitIdOrderByIdAsc(id)` | `:VisitServiceDetailRepository` | `+ findByVisitIdOrderByIdAsc(UUID)`, `saveAndFlush` | BE DCD (Module 3C/3B) — Khớp 1-1 |
| `findEffective(serviceId, now)` | `:ServicePriceRepository` | `+ findEffective(UUID, Instant)` | BE DCD (Module 3A) — Khớp 1-1 |
| `saveAndFlush(ServiceInvoice)` | `:ServiceInvoiceRepository` | `+ saveAndFlush(ServiceInvoice)` | BE DCD (Module 3C) — Khớp 1-1 |
| `write("VISIT", visit.id, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---

## UC-05: Phân công bác sĩ phụ trách ca khám

- **Tác nhân chính:** Lễ tân (`RECEPTIONIST`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Reception/QueuePage.js`, `fe/src/api/endpoints.js` (`visitsApi`), `VisitController`, `DoctorQueueServiceImpl`, `VisitServiceImpl`, `QueueCoordinator`, `QueueRedisRepository` (`clinical-service`)

```plantuml
@startuml
title sd UC-05: Phân công bác sĩ phụ trách ca khám (getQueueBoard, assignDoctor / unassignDoctor)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Lễ tân" as LT

box "Frontend (React)" #EEF5FF
    boundary ":QueuePage" as Page
    boundary ":visitsApi" as Api
end box

box "Backend (clinical-service)" #F3FBF3
    control ":VisitController" as Ctrl
    control ":DoctorQueueServiceImpl" as QSvc
    control ":VisitServiceImpl" as VSvc
    boundary ":AuthClient" as AuthC
    control ":QueueRedisRepository" as QRedis
    control ":PetVisitRepository" as VRepo
    entity "visit:PetVisit" as Visit
    control ":QueueCoordinator" as QCoord
end box

box "Backend (auth-service)" #FFF8E7
    control ":InternalUserController" as AuthCtrl
    control ":UserServiceImpl" as UserSvc
    control ":UserRepository" as UserRepo
end box

== Bước 1: Tải bảng điều phối hàng đợi & gợi ý bác sĩ ==

LT -> Page ++ : mở màn hình Điều phối hàng đợi
Page -> Api ++ : queue()
Api -> Ctrl ++ : GET /api/v1/clinical/pet-visits/queue\ngetQueueBoard()
Ctrl -> QSvc ++ : getQueueBoard()
QSvc -> AuthC ++ : getActiveDoctors()
AuthC -> AuthCtrl ++ : GET /internal/users/doctors?status=ACTIVE\ngetDoctors(ACTIVE)
AuthCtrl -> UserSvc ++ : getDoctors(ACTIVE)
UserSvc -> UserRepo ++ : findByRoleAndStatus(VETERINARIAN, ACTIVE)
return doctors
UserSvc --> AuthCtrl -- : List<UserSummaryResponse>
AuthCtrl --> AuthC -- : 200 ApiResponse
AuthC --> QSvc -- : activeDoctors (danh sách BS ACTIVE kèm số phòng)
QSvc -> QRedis ++ : findWaitingTickets(today, DOCTOR, null / doctorId)
return phiếu chờ chưa phân công & phiếu chờ từng bác sĩ
QSvc -> VRepo ++ : findDoctorIdsWithStatusIn([IN_PROGRESS])
return busyDoctorIds
QSvc -> VRepo ++ : findWithPetByIdIn(visitIds)
return visits
QSvc -> QSvc : suggestDoctorId(queues) [ít ca chờ nhất -> AVAILABLE]
QSvc --> Ctrl -- : QueueBoardResponse
Ctrl --> Api -- : 200 ApiResponse
Api --> Page -- : bảng điều phối & bác sĩ gợi ý
Page --> LT -- : hiển thị hàng đợi chưa phân công & cột từng bác sĩ

== Bước 2: Phân công / đổi bác sĩ hoặc gỡ phân công ==

alt [Lễ tân phân công hoặc đổi bác sĩ phụ trách]
    LT -> Page ++ : chọn Bác sĩ đích & bấm Phân công
    Page -> Api ++ : assignDoctor(visitId, doctorId)
    Api -> Ctrl ++ : POST /api/v1/clinical/pet-visits/{id}/assign-doctor\nassignDoctor(id, request)
    Ctrl -> VSvc ++ : assignDoctor(id, request)

    note over VSvc, UserRepo
      Kiểm tra trạng thái BS ACTIVE qua OpenFeign sang auth-service NGOÀI giao dịch
    end note

    VSvc -> AuthC ++ : getUser(request.doctorId())
    AuthC -> AuthCtrl ++ : GET /internal/users/{id}\ngetUser(id)
    AuthCtrl -> UserSvc ++ : getSummary(id)
    UserSvc -> UserRepo ++ : findById(id)
    return user
    UserSvc --> AuthCtrl -- : UserSummaryResponse
    AuthCtrl --> AuthC -- : 200 ApiResponse
    AuthC --> VSvc -- : doctor

    alt [không phải VETERINARIAN hoặc status != ACTIVE]
        VSvc --> Ctrl : throw AppException(DOCTOR_INACTIVE)
        Ctrl --> Api : 400 ApiResponse lỗi
        Api --> Page : bác sĩ không hoạt động
        Page --> LT : hiển thị thông báo chọn bác sĩ khác
    else [bác sĩ hợp lệ]
        note over VSvc, QCoord
          Trong 1 giao dịch cục bộ ACID (TransactionTemplate)
        end note

        VSvc -> VRepo ++ : visit = findByIdForUpdate(visitId)
        return visit (khóa dòng FOR UPDATE + @Version)

        alt [visit.status != WAITING]
            VSvc --> Ctrl : throw AppException(INVALID_STATUS_TRANSITION)
            Ctrl --> Api : 400 ApiResponse lỗi
            Api --> Page : ca khám đã bắt đầu, không thể đổi bác sĩ
            Page --> LT : hiển thị cảnh báo
        else [visit.status == WAITING]
            VSvc -> Visit ++ : setDoctorId(doctor.id), setDoctorNameSnapshot(doctor.fullName)
            deactivate Visit
            VSvc -> VRepo ++ : save(visit)
            return saved
            VSvc -> QCoord ++ : reassignDoctorTicket(visit.id, doctor.id)
            note right of QCoord
              Sau commit (afterCommit): gọi QueueRedisRepository.move(ticketId, doctorId)
              bằng move_ticket.lua — giữ nguyên số phiếu & điểm ưu tiên
            end note
            return
            VSvc --> Ctrl -- : VisitResponse
            Ctrl --> Api -- : 200 ApiResponse
            Api --> Page -- : đợt khám đã cập nhật bác sĩ
            Page --> LT -- : chuyển thẻ ca khám sang cột bác sĩ đích
        end
    end

else [Lễ tân gỡ phân công đưa về hàng đợi chung]
    LT -> Page ++ : bấm Gỡ phân công
    Page -> Api ++ : unassignDoctor(visitId)
    Api -> Ctrl ++ : POST /api/v1/clinical/pet-visits/{id}/unassign-doctor\nunassignDoctor(id)
    Ctrl -> VSvc ++ : unassignDoctor(id)
    VSvc -> VRepo ++ : visit = findByIdForUpdate(id)
    return visit
    VSvc -> Visit ++ : setDoctorId(null), setDoctorNameSnapshot(null)
    deactivate Visit
    VSvc -> VRepo ++ : save(visit)
    return saved
    VSvc -> QCoord ++ : reassignDoctorTicket(visit.id, null)
    return
    VSvc --> Ctrl -- : VisitResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : đợt khám về hàng đợi chưa phân công
    Page --> LT -- : cập nhật bảng điều phối
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-05`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `queue()`, `assignDoctor(visitId, doctorId)`, `unassignDoctor(visitId)` | `:visitsApi` | `visitsApi.queue`, `.assignDoctor`, `.unassignDoctor` | FE Boundary (`endpoints.js`) |
| `getQueueBoard()`, `assignDoctor(id, request)`, `unassignDoctor(id)` | `:VisitController` | `+ getQueueBoard()`, `+ assignDoctor(UUID, AssignDoctorRequest)`, `+ unassignDoctor(UUID)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getQueueBoard()` | `:DoctorQueueServiceImpl` | `+ getQueueBoard()` | BE DCD (Module 3D) — Khớp 1-1 |
| `assignDoctor(id, request)`, `unassignDoctor(id)` | `:VisitServiceImpl` | `+ assignDoctor(UUID, AssignDoctorRequest)`, `+ unassignDoctor(UUID)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getActiveDoctors()`, `getUser(doctorId)` | `:AuthClient` | `+ getActiveDoctors()`, `+ getUser(UUID)` | BE DCD (Module 3A/3D) — Khớp 1-1 |
| `getDoctors(ACTIVE)`, `getUser(id)` | `:InternalUserController` | `+ getDoctors(UserStatus)`, `+ getUser(UUID)` | BE DCD (Module 1B) — Khớp 1-1 |
| `getDoctors(ACTIVE)`, `getSummary(id)` | `:UserServiceImpl` | `+ getDoctors(UserStatus)`, `+ getSummary(UUID)` | BE DCD (Module 1B) — Khớp 1-1 |
| `findByRoleAndStatus(...)`, `findById(id)` | `:UserRepository` | `+ findByRoleAndStatus(...)`, `JpaRepository.findById` | BE DCD (Module 1B) — Khớp 1-1 |
| `findWaitingTickets(today, DOCTOR, doctorId)` | `:QueueRedisRepository` | `+ findWaitingTickets(LocalDate, QueueType, UUID)` | BE DCD (Module 3D) — Khớp 1-1 |
| `findDoctorIdsWithStatusIn`, `findWithPetByIdIn`, `findByIdForUpdate`, `save` | `:PetVisitRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 3B) — Khớp 1-1 |
| `setDoctorId(...)`, `setDoctorNameSnapshot(...)` | `visit:PetVisit` | `+ setDoctorId(UUID)`, `+ setDoctorNameSnapshot(String)` | BE DCD (Module 3B) — Khớp 1-1 |
| `reassignDoctorTicket(visitId, doctorId)` | `:QueueCoordinator` | `+ reassignDoctorTicket(UUID, UUID)` | BE DCD (Module 3D) — Khớp 1-1 |

---

## UC-06: Khám lâm sàng sơ bộ và chỉ định dịch vụ

- **Tác nhân chính:** Bác sĩ thú y (`VETERINARIAN`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Veterinarian/TodayPage.js`, `fe/src/pages/Veterinarian/VisitPage.js`, `fe/src/api/endpoints.js` (`queueTicketsApi`, `visitsApi`), `QueueTicketController`, `QueueTicketServiceImpl`, `VisitController`, `VisitServiceImpl` (`clinical-service`)

```plantuml
@startuml
title sd UC-06: Khám lâm sàng sơ bộ và chỉ định dịch vụ
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Bác sĩ thú y" as BS

box "Frontend (React)" #EEF5FF
    boundary ":VisitPage" as Page
    boundary ":queueTicketsApi" as QApi
    boundary ":visitsApi" as VApi
end box

box "Backend (clinical-service)" #F3FBF3
    control ":QueueTicketController" as QCtrl
    control ":QueueTicketServiceImpl" as QSvc
    control ":VisitController" as VCtrl
    control ":VisitServiceImpl" as VSvc
    control ":PetVisitRepository" as VRepo
    entity "visit:PetVisit" as Visit
    control ":QueueCoordinator" as QCoord
    control ":MedicalRecordRepository" as MRRepo
    control ":VitalSignRepository" as VitalRepo
    control ":ClinicServiceRepository" as CSRepo
    control ":VisitServiceDetailRepository" as DRepo
    control ":ServiceInvoiceRepository" as IRepo
    entity "record:MedicalRecord" as MR
end box

== Bước 1: Gọi số mời thú cưng vào phòng ==

BS -> Page ++ : bấm "Gọi ca tiếp theo"
Page -> QApi ++ : callNext("DOCTOR")
QApi -> QCtrl ++ : POST /api/v1/clinical/queue-tickets/call-next\ncallNext(DOCTOR)
QCtrl -> QSvc ++ : callNext(DOCTOR)
QSvc -> VRepo ++ : existsByDoctorIdAndStatus(doctorId, IN_PROGRESS)
return false
QSvc -> QSvc : QueueRedisRepository.call(ticketId) [call_ticket.lua]\n+ phát trực tiếp PatientCalledEvent
QSvc --> QCtrl -- : QueueTicketResponse
QCtrl --> QApi -- : 200 ApiResponse
QApi --> Page -- : số phiếu vừa gọi
Page --> BS -- : thông báo đã gọi số

== Bước 2: Bắt đầu khám (WAITING -> IN_PROGRESS) ==

BS -> Page ++ : bấm "Bắt đầu khám"
Page -> VApi ++ : startExam(visitId, body)
VApi -> VCtrl ++ : POST /api/v1/clinical/pet-visits/{id}/start-exam\nstartExam(id, request)
VCtrl -> VSvc ++ : startExam(id, request)
VSvc -> VRepo ++ : visit = findByIdForUpdate(id)
return visit
VSvc -> QCoord ++ : startDoctorTicket(visit.id, doctorId)
return (xác nhận có phiếu WAITING; chuyển IN_SERVICE sau commit)
VSvc --> MR : <<create>> (visitId, anamnesis)
VSvc -> MRRepo ++ : save(record)
return saved
opt [có nhập sinh hiệu lúc bắt đầu khám]
    VSvc -> VitalRepo ++ : save(VitalSign)
    return saved
end
VSvc -> Visit ++ : setStatus(IN_PROGRESS)
deactivate Visit
VSvc -> VRepo ++ : save(visit)
return saved (+ PetVisitStatusHistory WAITING -> IN_PROGRESS)
VSvc --> VCtrl -- : VisitResponse
VCtrl --> VApi -- : 200 ApiResponse
VApi --> Page -- : chi tiết đợt khám IN_PROGRESS
Page --> BS -- : mở màn hình khám bệnh

== Bước 3: Ghi nhận sinh hiệu & hồ sơ khám sơ bộ ==

BS -> Page ++ : nhập cân nặng, thân nhiệt & khám lâm sàng
Page -> VApi ++ : addVitalSigns(visitId, body)
VApi -> VCtrl ++ : POST /pet-visits/{id}/vital-signs\nrecordVitalSigns(id, request)
VCtrl -> VSvc ++ : recordVitalSigns(id, request)
VSvc -> VRepo ++ : findByIdForUpdate(id)
return visit
VSvc -> VitalRepo ++ : save(VitalSign)
return saved
VSvc --> VCtrl -- : VitalSignResponse
VCtrl --> VApi -- : 201 ApiResponse
VApi --> Page -- : sinh hiệu đã lưu

Page -> VApi ++ : updateMedicalRecord(visitId, body)
VApi -> VCtrl ++ : PUT /pet-visits/{id}/medical-record\nupdateMedicalRecord(id, request)
VCtrl -> VSvc ++ : updateMedicalRecord(id, request)
VSvc -> MRRepo ++ : findById(id)
return record (kiểm tra khóa lạc quan @Version)
VSvc -> MRRepo ++ : saveAndFlush(record)
return saved
VSvc --> VCtrl -- : MedicalRecordResponse
VCtrl --> VApi -- : 200 ApiResponse
VApi --> Page -- : hồ sơ đã cập nhật
Page --> BS -- : hiển thị đã lưu

== Bước 4: Chỉ định cận lâm sàng hoặc dịch vụ tại phòng ==

alt [Chỉ định dịch vụ cận lâm sàng (XN / CĐHA)]
    BS -> Page ++ : chọn danh sách dịch vụ CLS & bấm Chỉ định
    Page -> VApi ++ : paraclinicalOrders(visitId, serviceIds, notes)
    VApi -> VCtrl ++ : POST /pet-visits/{id}/paraclinical-orders\norderParaclinicalServices(id, request)
    VCtrl -> VSvc ++ : orderParaclinicalServices(id, request)
    VSvc -> CSRepo ++ : findByIdInAndActiveTrue(serviceIds)
    return services
    VSvc -> VRepo ++ : visit = findByIdForUpdate(id)
    return visit
    VSvc -> VitalRepo ++ : existsCompleteMeasurement(visitId)
    return hasVitals

    alt [hasVitals == false]
        VSvc --> VCtrl : throw AppException(VITAL_SIGNS_REQUIRED / CLIN_1308)
        VCtrl --> VApi : 400 ApiResponse lỗi
        VApi --> Page : yêu cầu nhập đủ cân nặng & thân nhiệt
        Page --> BS : hiển thị cảnh báo
    else [đủ điều kiện chỉ định]
        loop [mỗi service trong services]
            VSvc -> DRepo ++ : saveAndFlush(VisitServiceDetail(PENDING))
            return detail (+ VisitServiceDetailHistory ORDERED)
            VSvc -> IRepo ++ : saveAndFlush(ServiceInvoice(PENDING, snapshot giá))
            return invoice
        end
        VSvc -> QCoord ++ : finishDoctorTicket(visitId)
        return (ghi QueueTicketHistory DONE; mở khóa bận BS sau commit)
        VSvc -> Visit ++ : setStatus(WAITING_RESULTS)
        deactivate Visit
        VSvc -> VRepo ++ : save(visit)
        return saved (+ PetVisitStatusHistory IN_PROGRESS -> WAITING_RESULTS)
        opt [ca cấp cứu (visit.isEmergency() == true)]
            VSvc -> QCoord ++ : issueAfterCommit(visit, room, priority=2, ...)
            return (phát ngay phiếu phòng XN/CĐHA sau commit, không chờ thu tiền)
        end
        VSvc --> VCtrl -- : VisitResponse
        VCtrl --> VApi -- : 200 ApiResponse
        VApi --> Page -- : đợt khám WAITING_RESULTS
        Page --> BS -- : hoàn tất chỉ định, giải phóng phòng khám
    end

else [Chỉ định dịch vụ làm tại phòng (tiêm, tẩy giun...)]
    BS -> Page ++ : chọn dịch vụ tại phòng & bấm Thêm
    Page -> VApi ++ : inRoomServices(visitId, services)
    VApi -> VCtrl ++ : POST /pet-visits/{id}/in-room-services\norderInRoomServices(id, request)
    VCtrl -> VSvc ++ : orderInRoomServices(id, request)
    VSvc -> CSRepo ++ : findByIdInAndActiveTrue(serviceIds)
    return services
    VSvc -> VRepo ++ : findByIdForUpdate(id)
    return visit
    loop [mỗi dịch vụ tại phòng]
        VSvc -> DRepo ++ : saveAndFlush(VisitServiceDetail(PENDING))
        return detail
        VSvc -> IRepo ++ : saveAndFlush(ServiceInvoice(PENDING))
        return invoice
    end
    VSvc --> VCtrl -- : VisitResponse
    VCtrl --> VApi -- : 200 ApiResponse
    VApi --> Page -- : đợt khám giữ nguyên IN_PROGRESS
    Page --> BS -- : hiển thị danh sách dịch vụ tại phòng
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-06`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `callNext("DOCTOR")` | `:queueTicketsApi` | `queueTicketsApi.callNext` | FE Boundary (`endpoints.js`) |
| `startExam`, `addVitalSigns`, `updateMedicalRecord`, `paraclinicalOrders`, `inRoomServices` | `:visitsApi` | `visitsApi.*` tương ứng | FE Boundary (`endpoints.js`) |
| `callNext(DOCTOR)` | `:QueueTicketController` / `:QueueTicketServiceImpl` | `+ callNext(QueueType)` | BE DCD (Module 3D) — Khớp 1-1 |
| `startExam`, `recordVitalSigns`, `updateMedicalRecord`, `orderParaclinicalServices`, `orderInRoomServices` | `:VisitController` / `:VisitServiceImpl` | 5 phương thức `public` tương ứng | BE DCD (Module 3B) — Khớp 1-1 |
| `existsByDoctorIdAndStatus`, `findByIdForUpdate`, `save` | `:PetVisitRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 3B) — Khớp 1-1 |
| `startDoctorTicket`, `finishDoctorTicket`, `issueAfterCommit` | `:QueueCoordinator` | `+ startDoctorTicket(...)`, `+ finishDoctorTicket(...)`, `+ issueAfterCommit(...)` | BE DCD (Module 3D) — Khớp 1-1 |
| `save(record)`, `findById(id)`, `saveAndFlush(record)` | `:MedicalRecordRepository` | `JpaRepository` | BE DCD (Module 3B) — Khớp 1-1 |
| `save(VitalSign)`, `existsCompleteMeasurement(visitId)` | `:VitalSignRepository` | `+ existsCompleteMeasurement(UUID)`, `save` | BE DCD (Module 3B) — Khớp 1-1 |
| `findByIdInAndActiveTrue(serviceIds)` | `:ClinicServiceRepository` | `+ findByIdInAndActiveTrue(Collection<UUID>)` | BE DCD (Module 3A/3B) — Khớp 1-1 |
| `saveAndFlush(VisitServiceDetail)` | `:VisitServiceDetailRepository` | `JpaRepository.saveAndFlush` | BE DCD (Module 3C/3B) — Khớp 1-1 |
| `saveAndFlush(ServiceInvoice)` | `:ServiceInvoiceRepository` | `JpaRepository.saveAndFlush` | BE DCD (Module 3C) — Khớp 1-1 |

---

## UC-07: Thực hiện xét nghiệm và trả kết quả

- **Tác nhân chính:** KTV Xét nghiệm (`LAB_TECHNICIAN`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Paraclinic/QueuePage.js`, `fe/src/pages/Paraclinic/EntryPage.js`, `fe/src/api/endpoints.js` (`queueTicketsApi`, `paraclinicApi`), `QueueTicketController`, `QueueTicketServiceImpl`, `ParaclinicController`, `ParaclinicServiceImpl` (`clinical-service`)

```plantuml
@startuml
title sd UC-07: Thực hiện xét nghiệm và trả kết quả
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "KTV Xét nghiệm" as KTV

box "Frontend (React)" #EEF5FF
    boundary ":EntryPage" as Page
    boundary ":queueTicketsApi" as QApi
    boundary ":paraclinicApi" as PApi
end box

box "Backend (clinical-service)" #F3FBF3
    control ":QueueTicketController" as QCtrl
    control ":QueueTicketServiceImpl" as QSvc
    control ":ParaclinicController" as PCtrl
    control ":ParaclinicServiceImpl" as PSvc
    control ":VisitServiceDetailRepository" as DRepo
    entity "detail:VisitServiceDetail" as Detail
    control ":PetVisitRepository" as VRepo
    entity "visit:PetVisit" as Visit
    control ":LabTestItemRepository" as ItemRepo
    control ":LabTestReferenceRangeRepository" as RangeRepo
    control ":LabTestResultRepository" as ResRepo
    control ":QueueCoordinator" as QCoord
    boundary ":OutboxWriter" as Outbox
end box

== Bước 1: Gọi số và bắt đầu tiếp nhận phiếu phòng Xét nghiệm ==

KTV -> Page ++ : bấm "Gọi ca tiếp theo" & "Bắt đầu thực hiện"
Page -> QApi ++ : callNext("LABORATORY")
QApi -> QCtrl ++ : POST /queue-tickets/call-next?queueType=LABORATORY\ncallNext(LABORATORY)
QCtrl -> QSvc ++ : callNext(LABORATORY)
QSvc --> QCtrl -- : QueueTicketResponse (call_ticket.lua + PatientCalledEvent)
QCtrl --> QApi -- : 200 ApiResponse
QApi --> Page -- : số phiếu đã gọi

Page -> QApi ++ : start(ticketId)
QApi -> QCtrl ++ : POST /queue-tickets/{id}/start\nstart(ticketId)
QCtrl -> QSvc ++ : start(ticketId)
note over QSvc, VRepo
  TransactionTemplate (ISOLATION_READ_COMMITTED): khóa detail theo thứ tự ID tăng dần rồi khóa visit
end note
QSvc -> DRepo ++ : findByIdForUpdate(detailId)
return detail
QSvc -> VRepo ++ : findByIdForUpdate(visitId)
return visit (WAITING_RESULTS)
QSvc -> Detail ++ : setStatus(IN_PROGRESS)
deactivate Detail
QSvc -> DRepo ++ : save(detail)
return saved (+ VisitServiceDetailHistory START_PROCESSING)
QSvc -> QCoord ++ : startRoomTicketAfterCommit(ticketId)
return (start_ticket.lua sau commit)
QSvc --> QCtrl -- : QueueTicketResponse
QCtrl --> QApi -- : 200 ApiResponse
QApi --> Page -- : phiếu IN_SERVICE
Page --> KTV -- : chuyển trạng thái Đang lấy mẫu

== Bước 2: Xác nhận đã lấy mẫu xét nghiệm ==

KTV -> Page ++ : bấm "Đã lấy mẫu"
Page -> PApi ++ : sampleCollected(detailId)
PApi -> PCtrl ++ : POST /service-details/{id}/sample-collected\nmarkSampleCollected(detailId)
PCtrl -> PSvc ++ : markSampleCollected(detailId)
PSvc -> DRepo ++ : findByIdForUpdate(detailId)
return detail
PSvc -> VRepo ++ : findByIdForUpdate(visitId)
return visit
PSvc -> PSvc : ghi VisitServiceDetailHistory(action = SAMPLE_COLLECTED)
PSvc --> PCtrl -- : ServiceDetailResponse
PCtrl --> PApi -- : 200 ApiResponse
PApi --> Page -- : cập nhật giai đoạn Đang phân tích
Page --> KTV -- : hiển thị biểu mẫu nhập chỉ số

== Bước 3: Nạp biểu mẫu & gửi kết quả xét nghiệm ==

KTV -> Page ++ : mở biểu mẫu & nhập đầy đủ giá trị các chỉ số
Page -> PApi ++ : labForm(detailId)
PApi -> PCtrl ++ : GET /service-details/{id}/lab-form\ngetLabForm(detailId)
PCtrl -> PSvc ++ : getLabForm(detailId)
PSvc --> PCtrl -- : danh sách chỉ số & khoảng tham chiếu theo loài
PCtrl --> PApi -- : 200 ApiResponse
PApi --> Page -- : hiển thị form chỉ số

Page -> PApi ++ : saveLabResults(detailId, results)
PApi -> PCtrl ++ : POST /lab-results/{id}\nsubmitLabResults(detailId, request)
PCtrl -> PSvc ++ : submitLabResults(detailId, request)

note over PSvc, Outbox
  Trong 1 giao dịch cục bộ (READ_COMMITTED): khóa detail -> khóa visit (chống race với KTV CĐHA)
end note

PSvc -> DRepo ++ : detail = findByIdForUpdate(detailId)
return detail
PSvc -> VRepo ++ : visit = findByIdForUpdate(visitId)
return visit
PSvc -> ItemRepo ++ : findAllById(itemIds)
return labItems

loop [mỗi chỉ số trong request.results()]
    PSvc -> RangeRepo ++ : findByLabTestItemIdAndSpeciesId(labItemId, speciesId)
    return range (chụp minValueSnapshot, maxValueSnapshot vào LabTestResult)
end

PSvc -> ResRepo ++ : saveAll(results)
return saved
PSvc -> Detail ++ : setStatus(COMPLETED)
deactivate Detail
PSvc -> DRepo ++ : save(detail)
return saved (+ VisitServiceDetailHistory COMPLETED)
PSvc -> QCoord ++ : refreshRoomTicketOf(visitId, detailId)
return (nếu hết chỉ định mở trên phiếu -> ghi QueueTicketHistory DONE & finish_ticket.lua sau commit)

PSvc -> DRepo ++ : countByVisitAndKindAndStatuses(visitId, PARACLINICAL, OPEN)
return remainingOpen

opt [remainingOpen == 0 (đã xong toàn bộ chỉ định CLS của đợt khám)]
    PSvc -> Visit ++ : setStatus(RESULTS_READY)
    deactivate Visit
    PSvc -> VRepo ++ : save(visit)
    return saved (+ PetVisitStatusHistory WAITING_RESULTS -> RESULTS_READY)
    PSvc -> Outbox ++ : write("VISIT", visitId, ParaclinicalResultsReadyEvent)
    return
    note right of Outbox
      Bất đồng bộ sau commit: QueueIssuerListener phát ngay phiếu DOCTOR priority=1
      cho Bác sĩ khám chính & notification-service bật huy hiệu "Có kết quả"
    end note
end

PSvc --> PCtrl -- : List<LabResultResponse>
PCtrl --> PApi -- : 201 ApiResponse
PApi --> Page -- : kết quả kèm đánh giá LOW/NORMAL/HIGH
Page --> KTV -- : thông báo đã trả kết quả xét nghiệm
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-07`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `callNext("LABORATORY")`, `start(ticketId)` | `:queueTicketsApi` | `queueTicketsApi.callNext`, `.start` | FE Boundary (`endpoints.js`) |
| `sampleCollected`, `labForm`, `saveLabResults` | `:paraclinicApi` | `paraclinicApi.*` tương ứng | FE Boundary (`endpoints.js`) |
| `callNext(LABORATORY)`, `start(ticketId)` | `:QueueTicketController` / `:QueueTicketServiceImpl` | `+ callNext(QueueType)`, `+ start(UUID)` | BE DCD (Module 3D) — Khớp 1-1 |
| `markSampleCollected`, `getLabForm`, `submitLabResults` | `:ParaclinicController` / `:ParaclinicServiceImpl` | 3 phương thức `public` tương ứng | BE DCD (Module 3C) — Khớp 1-1 |
| `findByIdForUpdate`, `save`, `countByVisitAndKindAndStatuses` | `:VisitServiceDetailRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 3C) — Khớp 1-1 |
| `setStatus(IN_PROGRESS / COMPLETED)` | `detail:VisitServiceDetail` | `+ setStatus(ServiceDetailStatus)` | BE DCD (Module 3C) — Khớp 1-1 |
| `setStatus(RESULTS_READY)` | `visit:PetVisit` | `+ setStatus(VisitStatus)` | BE DCD (Module 3B) — Khớp 1-1 |
| `findByIdForUpdate`, `save` | `:PetVisitRepository` | `+ findByIdForUpdate(UUID)`, `save` | BE DCD (Module 3B) — Khớp 1-1 |
| `findAllById(itemIds)` | `:LabTestItemRepository` | `JpaRepository.findAllById` | BE DCD (Module 3A/3C) — Khớp 1-1 |
| `findByLabTestItemIdAndSpeciesId(...)` | `:LabTestReferenceRangeRepository` | `+ findByLabTestItemIdAndSpeciesId(Short, Short)` | BE DCD (Module 3A/3C) — Khớp 1-1 |
| `saveAll(results)` | `:LabTestResultRepository` | `JpaRepository.saveAll` | BE DCD (Module 3C) — Khớp 1-1 |
| `startRoomTicketAfterCommit`, `refreshRoomTicketOf` | `:QueueCoordinator` | `+ startRoomTicketAfterCommit(UUID)`, `+ refreshRoomTicketOf(UUID, UUID)` | BE DCD (Module 3D) — Khớp 1-1 |
| `write("VISIT", visitId, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---

## UC-08: Thực hiện chẩn đoán hình ảnh và trả kết quả

- **Tác nhân chính:** KTV Chẩn đoán hình ảnh (`IMAGING_TECHNICIAN`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Paraclinic/QueuePage.js`, `fe/src/pages/Paraclinic/EntryPage.js`, `fe/src/api/endpoints.js` (`queueTicketsApi`, `paraclinicApi`), `QueueTicketController`, `QueueTicketServiceImpl`, `ParaclinicController`, `ParaclinicServiceImpl` (`clinical-service`)

```plantuml
@startuml
title sd UC-08: Thực hiện chẩn đoán hình ảnh và trả kết quả
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "KTV Chẩn đoán\nhình ảnh" as KTV

box "Frontend (React)" #EEF5FF
    boundary ":EntryPage" as Page
    boundary ":queueTicketsApi" as QApi
    boundary ":paraclinicApi" as PApi
end box

box "Backend (clinical-service)" #F3FBF3
    control ":QueueTicketController" as QCtrl
    control ":QueueTicketServiceImpl" as QSvc
    control ":ParaclinicController" as PCtrl
    control ":ParaclinicServiceImpl" as PSvc
    control ":VisitServiceDetailRepository" as DRepo
    entity "detail:VisitServiceDetail" as Detail
    control ":PetVisitRepository" as VRepo
    entity "visit:PetVisit" as Visit
    control ":ImagingResultRepository" as ImgRepo
    control ":ImagingAttachmentRepository" as AttRepo
    control ":QueueCoordinator" as QCoord
    entity "result:ImagingResult" as ImgRes
    boundary ":OutboxWriter" as Outbox
end box

== Bước 1: Gọi số và bắt đầu thực hiện phiếu phòng CĐHA ==

KTV -> Page ++ : bấm "Gọi ca tiếp theo" & "Bắt đầu thực hiện"
Page -> QApi ++ : callNext("IMAGING")
QApi -> QCtrl ++ : POST /queue-tickets/call-next?queueType=IMAGING\ncallNext(IMAGING)
QCtrl -> QSvc ++ : callNext(IMAGING)
QSvc --> QCtrl -- : QueueTicketResponse
QCtrl --> QApi -- : 200 ApiResponse
QApi --> Page -- : số phiếu đã gọi

Page -> QApi ++ : start(ticketId)
QApi -> QCtrl ++ : POST /queue-tickets/{id}/start\nstart(ticketId)
QCtrl -> QSvc ++ : start(ticketId)
QSvc -> DRepo ++ : findByIdForUpdate(detailId)
return detail (chuyển IN_PROGRESS + START_PROCESSING)
QSvc -> QCoord ++ : startRoomTicketAfterCommit(ticketId)
return
QSvc --> QCtrl -- : QueueTicketResponse
QCtrl --> QApi -- : 200 ApiResponse
QApi --> Page -- : phiếu IN_SERVICE
Page --> KTV -- : mở form nhập mô tả, kết luận & tải ảnh

== Bước 2: Tải tệp ảnh & lưu kết quả chẩn đoán hình ảnh ==

KTV -> Page ++ : nhập mô tả, kết luận, chọn 1..10 ảnh (JPEG/PNG/DICOM) & bấm Lưu
Page -> PApi ++ : saveImagingResult(detailId, { description, conclusion, files })
PApi -> PCtrl ++ : POST /imaging-results/{id} (multipart/form-data)\nsubmitImagingResult(id, description, conclusion, files)
PCtrl -> PSvc ++ : submitImagingResult(id, description, conclusion, files)

note over PSvc
  Kiểm tra tệp & ghi đĩa NGOÀI giao dịch CSDL:
  - 1..10 tệp, <= 20 MB/tệp, đúng MIME & magic-byte (JPEG/PNG/DICOM)
  - Lưu tệp vào Docker Volume /app/uploads (imaging/yyyy/MM/<uuid>.ext)
end note

PSvc -> PSvc : validateFilesAndStoreToVolume(files)

alt [tệp sai định dạng / sai magic-byte / quá dung lượng]
    PSvc --> PCtrl : throw AppException(INVALID_IMAGING_FILE)
    PCtrl --> PApi : 400 ApiResponse lỗi
    PApi --> Page : lỗi định dạng tệp
    Page --> KTV : hiển thị cảnh báo tệp không hợp lệ
else [ghi tệp thành công -> vào giao dịch CSDL READ_COMMITTED]
    PSvc -> DRepo ++ : detail = findByIdForUpdate(detailId)
    return detail
    PSvc -> VRepo ++ : visit = findByIdForUpdate(visitId)
    return visit

    PSvc --> ImgRes : <<create>> (detailId, description, conclusion, performedBy)
    PSvc -> ImgRepo ++ : saveAndFlush(result)
    return saved
    PSvc -> AttRepo ++ : saveAll(attachments)
    return saved (chỉ lưu fileKey tương đối)
    PSvc -> Detail ++ : setStatus(COMPLETED)
    deactivate Detail
    PSvc -> DRepo ++ : save(detail)
    return saved (+ VisitServiceDetailHistory COMPLETED)
    PSvc -> QCoord ++ : refreshRoomTicketOf(visitId, detailId)
    return

    PSvc -> DRepo ++ : countByVisitAndKindAndStatuses(visitId, PARACLINICAL, OPEN)
    return remainingOpen

    opt [remainingOpen == 0 (đã xong toàn bộ chỉ định CLS)]
        PSvc -> Visit ++ : setStatus(RESULTS_READY)
        deactivate Visit
        PSvc -> VRepo ++ : save(visit)
        return saved (+ PetVisitStatusHistory WAITING_RESULTS -> RESULTS_READY)
        PSvc -> Outbox ++ : write("VISIT", visitId, ParaclinicalResultsReadyEvent)
        return
    end

    opt [lỗi khi ghi CSDL -> bù trừ xóa tệp vừa lưu]
        PSvc -> PSvc : deleteQuietly(storedFileKeys) [tránh tệp mồ côi trên đĩa]
    end

    PSvc --> PCtrl -- : ImagingResultResponse (kèm URL ký tạm HMAC 1 giờ)
    PCtrl --> PApi -- : 201 ApiResponse
    PApi --> Page -- : kết quả CĐHA & ảnh xem trước
    Page --> KTV -- : thông báo đã trả kết quả CĐHA
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-08`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `callNext("IMAGING")`, `start(ticketId)` | `:queueTicketsApi` | `queueTicketsApi.callNext`, `.start` | FE Boundary (`endpoints.js`) |
| `saveImagingResult(detailId, payload)` | `:paraclinicApi` | `paraclinicApi.saveImagingResult` | FE Boundary (`endpoints.js`) |
| `callNext(IMAGING)`, `start(ticketId)` | `:QueueTicketController` / `:QueueTicketServiceImpl` | `+ callNext(QueueType)`, `+ start(UUID)` | BE DCD (Module 3D) — Khớp 1-1 |
| `submitImagingResult(...)` | `:ParaclinicController` / `:ParaclinicServiceImpl` | `+ submitImagingResult(UUID, String, String, List<MultipartFile>)` | BE DCD (Module 3C) — Khớp 1-1 |
| `findByIdForUpdate`, `save`, `countByVisitAndKindAndStatuses` | `:VisitServiceDetailRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 3C) — Khớp 1-1 |
| `setStatus(COMPLETED)` | `detail:VisitServiceDetail` | `+ setStatus(ServiceDetailStatus)` | BE DCD (Module 3C) — Khớp 1-1 |
| `setStatus(RESULTS_READY)` | `visit:PetVisit` | `+ setStatus(VisitStatus)` | BE DCD (Module 3B) — Khớp 1-1 |
| `findByIdForUpdate`, `save` | `:PetVisitRepository` | `+ findByIdForUpdate(UUID)`, `save` | BE DCD (Module 3B) — Khớp 1-1 |
| `saveAndFlush(result)` | `:ImagingResultRepository` | `JpaRepository.saveAndFlush` | BE DCD (Module 3C) — Khớp 1-1 |
| `saveAll(attachments)` | `:ImagingAttachmentRepository` | `JpaRepository.saveAll` | BE DCD (Module 3C) — Khớp 1-1 |
| `startRoomTicketAfterCommit`, `refreshRoomTicketOf` | `:QueueCoordinator` | `+ startRoomTicketAfterCommit(UUID)`, `+ refreshRoomTicketOf(UUID, UUID)` | BE DCD (Module 3D) — Khớp 1-1 |
| `write("VISIT", visitId, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---

## UC-09: Hội chẩn kết quả, kê đơn và chốt đợt khám

- **Tác nhân chính:** Bác sĩ thú y (`VETERINARIAN`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Veterinarian/VisitPage.js`, `fe/src/api/endpoints.js` (`visitsApi`), `VisitController`, `VisitServiceImpl`, `PrescriptionController`, `PrescriptionServiceImpl` (`clinical-service`)

```plantuml
@startuml
title sd UC-09: Hội chẩn kết quả, kê đơn và chốt đợt khám
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Bác sĩ thú y" as BS

box "Frontend (React)" #EEF5FF
    boundary ":VisitPage" as Page
    boundary ":visitsApi" as Api
end box

box "Backend (clinical-service)" #F3FBF3
    control ":VisitController" as VCtrl
    control ":VisitServiceImpl" as VSvc
    control ":PrescriptionController" as PCtrl
    control ":PrescriptionServiceImpl" as PSvc
    boundary ":MedicineClient" as MedC
    boundary ":MedicineInvoiceClient" as InvC
    control ":PetVisitRepository" as VRepo
    entity "visit:PetVisit" as Visit
    control ":MedicalRecordRepository" as MRRepo
    control ":PrescriptionRepository" as PRepo
    entity "prescription:Prescription" as Pres
    control ":QueueCoordinator" as QCoord
    boundary ":OutboxWriter" as Outbox
end box

box "Backend (billing-pharmacy-service)" #FFF8E7
    control ":InternalMedicineController" as MedCtrl
    control ":MedicineServiceImpl" as MedSvc
    control ":MedicineRepository" as MedRepo
    control ":InternalMedicineInvoiceController" as MedInvCtrl
    control ":MedicineInvoiceServiceImpl" as MedInvSvc
    control ":MedicineInvoiceRepository" as MedInvRepo
end box

== Bước 1: Mở lại phiên khám giai đoạn 2 (RESULTS_READY -> IN_PROGRESS) ==

BS -> Page ++ : bấm "Bắt đầu hội chẩn (GĐ2)"
Page -> Api ++ : startPhase2(visitId)
Api -> VCtrl ++ : POST /pet-visits/{id}/start-phase2\nstartPhase2(id)
VCtrl -> VSvc ++ : startPhase2(id)
VSvc -> VRepo ++ : visit = findByIdForUpdate(id)
return visit (RESULTS_READY)
VSvc -> QCoord ++ : startDoctorTicket(visit.id, doctorId)
return (nhận phiếu ưu tiên priority=1 -> IN_SERVICE sau commit)
VSvc -> Visit ++ : setStatus(IN_PROGRESS)
deactivate Visit
VSvc -> VRepo ++ : save(visit)
return saved (+ PetVisitStatusHistory RESULTS_READY -> IN_PROGRESS)
VSvc --> VCtrl -- : VisitResponse
VCtrl --> Api -- : 200 ApiResponse
Api --> Page -- : chi tiết ca khám & kết quả CLS
Page --> BS -- : hiển thị kết quả XN / CĐHA để chẩn đoán

== Bước 2: Kê đơn thuốc (tùy chọn) ==

opt [Bác sĩ kê hoặc cập nhật đơn thuốc]
    BS -> Page ++ : chọn thuốc, liều dùng & bấm Lưu đơn thuốc
    Page -> Api ++ : savePrescription(visitId, body)
    Api -> PCtrl ++ : PUT /pet-visits/{visitId}/prescription\nsave(visitId, request)
    PCtrl -> PSvc ++ : save(visitId, request)

    note over PSvc, MedInvRepo
      Gọi OpenFeign sang billing-pharmacy-service NGOÀI giao dịch CSDL
    end note

    loop [mỗi medicineId trong đơn thuốc]
        PSvc -> MedC ++ : getMedicine(medicineId)
        MedC -> MedCtrl ++ : GET /internal/medicines/{id}\nget(id)
        MedCtrl -> MedSvc ++ : getById(id)
        MedSvc -> MedRepo ++ : findById(id)
        return medicine
        MedSvc --> MedCtrl -- : MedicineResponse
        MedCtrl --> MedC -- : 200 ApiResponse
        MedC --> PSvc -- : medicineInfo (kiểm tra còn active, lấy tên, đơn vị & tồn kho tham khảo)
    end

    opt [đợt khám đã có đơn thuốc trước đó (mở lại hồ sơ T14)]
        PSvc -> InvC ++ : getStatus(prescriptionId)
        InvC -> MedInvCtrl ++ : GET /internal/medicine-invoices/status\ngetStatus(prescriptionId)
        MedInvCtrl -> MedInvSvc ++ : getStatusByPrescription(prescriptionId)
        MedInvSvc -> MedInvRepo ++ : findByPrescriptionId(prescriptionId)
        return invoice (nếu có)
        MedInvSvc --> MedInvCtrl -- : MedicineInvoiceStatusResponse
        MedInvCtrl --> InvC -- : 200 ApiResponse
        InvC --> PSvc -- : status (nếu "PAID" -> throw PRESCRIPTION_LOCKED)
    end

    note over PSvc, PRepo
      Trong 1 giao dịch ghi (TransactionTemplate)
    end note

    PSvc -> VRepo ++ : findByIdForUpdate(visitId)
    return visit (khóa dòng chống đua tranh với closeVisit)
    PSvc -> PRepo ++ : findWithItemsByVisitId(visitId)
    return existingPrescription (hoặc null)
    PSvc --> Pres : <<create>> / cập nhật danh sách PrescriptionItem (chụp tên thuốc & đơn vị)
    PSvc -> PRepo ++ : saveAndFlush(prescription)
    return saved
    PSvc --> PCtrl -- : PrescriptionResponse (kèm stockWarnings & allergyWarning nếu có)
    PCtrl --> Api -- : 200 ApiResponse
    Api --> Page -- : đơn thuốc đã lưu & cảnh báo (nếu có)
    Page --> BS -- : hiển thị đơn thuốc
end

== Bước 3: Chốt ca khám (IN_PROGRESS -> WAITING_PAYMENT) ==

BS -> Page ++ : nhập chẩn đoán xác định, hướng điều trị & bấm "Chốt đợt khám"
Page -> Api ++ : closeVisit(visitId, body)
Api -> VCtrl ++ : POST /pet-visits/{id}/close-visit\ncloseVisit(id, request)
VCtrl -> VSvc ++ : closeVisit(id, request)

note over VSvc, Outbox
  Trong 1 giao dịch cục bộ ACID (@Transactional)
end note

VSvc -> VRepo ++ : visit = findByIdForUpdate(id)
return visit
VSvc -> MRRepo ++ : record = findById(id)
return record

alt [thiếu chẩn đoán xác định / thiếu sinh hiệu / còn dịch vụ tại phòng chưa xong]
    VSvc --> VCtrl : throw AppException(DIAGNOSIS_REQUIRED / VITAL_SIGNS_REQUIRED / IN_ROOM_SERVICE_PENDING)
    VCtrl --> Api : 400 ApiResponse lỗi
    Api --> Page : thông báo thông tin còn thiếu
    Page --> BS : hiển thị cảnh báo
else [đủ điều kiện chốt ca]
    VSvc -> MRRepo ++ : save(record)
    return saved (khóa hồ sơ khám từ trạng thái WAITING_PAYMENT)
    VSvc -> QCoord ++ : finishDoctorTicket(visitId)
    return (ghi QueueTicketHistory DONE; mở khóa bận BS sau commit)
    VSvc -> Visit ++ : setStatus(WAITING_PAYMENT)
    deactivate Visit
    VSvc -> VRepo ++ : save(visit)
    return saved (+ PetVisitStatusHistory IN_PROGRESS -> WAITING_PAYMENT)

    VSvc -> PRepo ++ : findWithItemsByVisitId(visitId)
    return prescription

    opt [prescription tồn tại]
        VSvc -> Outbox ++ : write("VISIT", visit.id, PrescriptionCreatedEvent)
        return
        note right of Outbox
          Bất đồng bộ sau commit (OutboxRelay -> RabbitMQ):
          billing-pharmacy-service (PrescriptionCreatedListener)
          tự động tạo hoặc dựng lại hóa đơn thuốc nháp PENDING
        end note
    end

    VSvc --> VCtrl -- : VisitResponse
    VCtrl --> Api -- : 200 ApiResponse
    Api --> Page -- : đợt khám WAITING_PAYMENT
    Page --> BS -- : hoàn tất khám, chuyển khách ra quầy Lễ tân
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-09`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `startPhase2`, `savePrescription`, `closeVisit` | `:visitsApi` | `visitsApi.*` tương ứng | FE Boundary (`endpoints.js`) |
| `startPhase2(id)`, `closeVisit(id, request)` | `:VisitController` / `:VisitServiceImpl` | `+ startPhase2(UUID)`, `+ closeVisit(UUID, CloseVisitRequest)` | BE DCD (Module 3B) — Khớp 1-1 |
| `save(visitId, request)` | `:PrescriptionController` / `:PrescriptionServiceImpl` | `+ save(UUID, PrescriptionRequest)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getMedicine(medicineId)` | `:MedicineClient` | `+ getMedicine(UUID)` | BE DCD (Module 3B) — Khớp 1-1 |
| `get(id)` / `getById(id)` / `findById(id)` | `:InternalMedicineController` / `:MedicineServiceImpl` / `:MedicineRepository` | Các phương thức `public` tương ứng | BE DCD (Module 4A) — Khớp 1-1 |
| `getStatus(prescriptionId)` | `:MedicineInvoiceClient` | `+ getStatus(UUID)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getStatus(prescriptionId)` / `getStatusByPrescription(...)` / `findByPrescriptionId(...)` | `:InternalMedicineInvoiceController` / `:MedicineInvoiceServiceImpl` / `:MedicineInvoiceRepository` | Các phương thức `public` tương ứng | BE DCD (Module 4B) — Khớp 1-1 |
| `findByIdForUpdate`, `save` | `:PetVisitRepository` | `+ findByIdForUpdate(UUID)`, `save` | BE DCD (Module 3B) — Khớp 1-1 |
| `setStatus(IN_PROGRESS / WAITING_PAYMENT)` | `visit:PetVisit` | `+ setStatus(VisitStatus)` | BE DCD (Module 3B) — Khớp 1-1 |
| `findById`, `save` | `:MedicalRecordRepository` | `JpaRepository` | BE DCD (Module 3B) — Khớp 1-1 |
| `findWithItemsByVisitId`, `saveAndFlush` | `:PrescriptionRepository` | `+ findWithItemsByVisitId(UUID)`, `saveAndFlush` | BE DCD (Module 3B) — Khớp 1-1 |
| `<<create>>` / cập nhật dòng thuốc | `prescription:Prescription` | Constructor / setter trên Entity `Prescription` | BE DCD (Module 3B) — Khớp 1-1 |
| `startDoctorTicket`, `finishDoctorTicket` | `:QueueCoordinator` | `+ startDoctorTicket(UUID, UUID)`, `+ finishDoctorTicket(UUID)` | BE DCD (Module 3D) — Khớp 1-1 |
| `write("VISIT", visit.id, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---

## UC-10: Thu tiền hóa đơn dịch vụ

- **Tác nhân chính:** Lễ tân (`RECEPTIONIST`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Reception/InvoiceDetailPage.js`, `fe/src/api/endpoints.js` (`visitsApi`), `ServiceInvoiceController`, `ServiceInvoiceServiceImpl` (`clinical-service`)

```plantuml
@startuml
title sd UC-10: Thu tiền hóa đơn dịch vụ (getStatement & confirmPayment)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Lễ tân" as LT

box "Frontend (React)" #EEF5FF
    boundary ":InvoiceDetailPage" as Page
    boundary ":visitsApi" as Api
end box

box "Backend (clinical-service)" #F3FBF3
    control ":ServiceInvoiceController" as Ctrl
    control ":ServiceInvoiceServiceImpl" as Svc
    control ":PetVisitRepository" as VRepo
    control ":VisitServiceDetailRepository" as DRepo
    control ":ServiceInvoiceRepository" as IRepo
    entity "invoices[i]:ServiceInvoice" as Inv
    entity "visit:PetVisit" as Visit
    boundary ":OutboxWriter" as Outbox
end box

== Bước 1: Xem bảng kê hóa đơn dịch vụ của đợt khám ==

LT -> Page ++ : mở chi tiết thanh toán của đợt khám
Page -> Api ++ : serviceInvoices(visitId)
Api -> Ctrl ++ : GET /pet-visits/{id}/service-invoices\ngetStatement(id)
Ctrl -> Svc ++ : getStatement(visitId)
Svc -> VRepo ++ : findById(visitId)
return visit
Svc -> DRepo ++ : findByVisitIdOrderByIdAsc(visitId)
return details
Svc -> IRepo ++ : findByVisitServiceDetailIdIn(detailIds)
return invoices
Svc --> Ctrl -- : InvoiceStatementResponse
Ctrl --> Api -- : 200 ApiResponse
Api --> Page -- : bảng kê các khoản PENDING / PAID / REFUNDED
Page --> LT -- : hiển thị danh sách hóa đơn cần thu

== Bước 2: Xác nhận thu tiền các hóa đơn đã chọn ==

LT -> Page ++ : chọn danh sách hóa đơn (invoiceIds) & bấm Xác nhận thu
Page -> Api ++ : confirmServicePayment(visitId, invoiceIds)
Api -> Ctrl ++ : POST /pet-visits/{id}/service-invoices/confirm-payment\nconfirmPayment(id, request)
Ctrl -> Svc ++ : confirmPayment(visitId, invoiceIds)

note over Svc, Outbox
  Trong 1 giao dịch cục bộ ACID (TransactionTemplate)
end note

Svc -> VRepo ++ : visit = findByIdForUpdate(visitId)
return visit (khóa dòng FOR UPDATE chống 2 quầy thu trùng)

alt [visit.status == CANCELLED]
    Svc --> Ctrl : throw AppException(VISIT_NOT_READY_FOR_PAYMENT)
    Ctrl --> Api : 400 ApiResponse lỗi
    Api --> Page : đợt khám đã hủy
    Page --> LT : hiển thị thông báo lỗi
else [visit hợp lệ]
    Svc -> DRepo ++ : details = findByVisitIdOrderByIdAsc(visitId)
    return details
    Svc -> IRepo ++ : invoices = findByVisitServiceDetailIdIn(detailIds)
    return invoices

    loop [mỗi id trong invoiceIds — kiểm tra toàn bộ trước khi ghi]
        Svc -> Svc : requirePending(invoices[i]) & kiểm tra chính sách thu trước
        opt [không thuộc ca / đã PAID / dịch vụ tại phòng chưa chốt ca]
            Svc --> Ctrl : throw AppException(BILL_1401 / BILL_1403 / VISIT_NOT_READY_FOR_PAYMENT)
            Ctrl --> Api : 400 / 409 ApiResponse lỗi (Rollback)
            Api --> Page : lỗi thanh toán
            Page --> LT : hiển thị cảnh báo
        end
    end

    loop [mỗi id trong invoiceIds — ghi nhận thanh toán]
        Svc -> Inv ++ : setPaymentStatus(PAID), setCashierId(cashierId), setPaidAt(now)
        deactivate Inv
        Svc -> IRepo ++ : saveAndFlush(invoices[i])
        return saved (@Version chống thu trùng)
    end

    opt [paidLines không rỗng]
        Svc -> Outbox ++ : write("VISIT", visit.id, ServiceInvoicePaidEvent)
        return
        note right of Outbox
          Bất đồng bộ sau commit (OutboxRelay -> RabbitMQ):
          - clinical (QueueIssuerListener): phát phiếu xếp hàng DOCTOR / LAB / IMAGING trên Redis
          - reporting-service: ghi revenue_facts (SALE) & bảng tổng hợp doanh thu
        end note
    end

    opt [không còn hóa đơn PENDING && visit.status == WAITING_PAYMENT (T10)]
        Svc -> Visit ++ : setStatus(COMPLETED)
        deactivate Visit
        Svc -> VRepo ++ : save(visit)
        return saved (+ PetVisitStatusHistory WAITING_PAYMENT -> COMPLETED)
        Svc -> Outbox ++ : write("VISIT", visit.id, VisitCompletedEvent)
        return
    end

    Svc --> Ctrl -- : InvoiceStatementResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : bảng kê đã cập nhật PAID (và trạng thái COMPLETED nếu xong)
    Page --> LT -- : hiển thị xác nhận thanh toán & trạng thái cấp số thứ tự
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-10`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `serviceInvoices(visitId)`, `confirmServicePayment(visitId, invoiceIds)` | `:visitsApi` | `visitsApi.serviceInvoices`, `.confirmServicePayment` | FE Boundary (`endpoints.js`) |
| `getStatement(id)`, `confirmPayment(id, request)` | `:ServiceInvoiceController` | `+ getStatement(UUID)`, `+ confirmPayment(UUID, ConfirmPaymentRequest)` | BE DCD (Module 3C) — Khớp 1-1 |
| `getStatement(visitId)`, `confirmPayment(visitId, invoiceIds)` | `:ServiceInvoiceServiceImpl` | `+ getStatement(UUID)`, `+ confirmPayment(UUID, List<UUID>)` | BE DCD (Module 3C) — Khớp 1-1 |
| `findById`, `findByIdForUpdate`, `save` | `:PetVisitRepository` | `+ findByIdForUpdate(UUID)`, `JpaRepository` | BE DCD (Module 3B) — Khớp 1-1 |
| `findByVisitIdOrderByIdAsc(visitId)` | `:VisitServiceDetailRepository` | `+ findByVisitIdOrderByIdAsc(UUID)` | BE DCD (Module 3C) — Khớp 1-1 |
| `findByVisitServiceDetailIdIn`, `saveAndFlush` | `:ServiceInvoiceRepository` | `+ findByVisitServiceDetailIdIn(Collection<UUID>)`, `saveAndFlush` | BE DCD (Module 3C) — Khớp 1-1 |
| `setPaymentStatus`, `setCashierId`, `setPaidAt` | `invoices[i]:ServiceInvoice` | Setter trên Entity `ServiceInvoice` | BE DCD (Module 3C) — Khớp 1-1 |
| `setStatus(COMPLETED)` | `visit:PetVisit` | `+ setStatus(VisitStatus)` | BE DCD (Module 3B) — Khớp 1-1 |
| `write("VISIT", visit.id, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---

## UC-11: Bán thuốc theo đơn và trừ tồn kho

- **Tác nhân chính:** Lễ tân (`RECEPTIONIST`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Reception/InvoiceDetailPage.js` (`MedicineSale`), `fe/src/api/endpoints.js` (`billingApi`), `MedicineInvoiceController`, `MedicineInvoiceServiceImpl` (`billing-pharmacy-service`)

```plantuml
@startuml
title sd UC-11: Bán thuốc theo đơn và trừ tồn kho
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Lễ tân" as LT

box "Frontend (React)" #EEF5FF
    boundary ":InvoiceDetailPage" as Page
    boundary ":billingApi" as Api
end box

box "Backend (billing-pharmacy-service)" #F3FBF3
    control ":MedicineInvoiceController" as Ctrl
    control ":MedicineInvoiceServiceImpl" as Svc
    control ":MedicineInvoiceRepository" as IRepo
    entity "invoice:MedicineInvoice" as Inv
    entity "lines[i]:MedicineInvoiceItem" as Line
    control ":MedicinePriceRepository" as PRepo
    control ":MedicineStockRepository" as SRepo
    control ":InventoryTransactionRepository" as TRepo
    boundary ":OutboxWriter" as Outbox
end box

== Bước 1: Tải hóa đơn thuốc nháp (tự tạo từ PrescriptionCreatedEvent) ==

LT -> Page ++ : mở mục Hóa đơn thuốc của đợt khám
Page -> Api ++ : medicineInvoicesByVisit(visitId)
Api -> Ctrl ++ : GET /api/v1/billing/medicine-invoices?visitId=...\nfindByVisit(visitId)
Ctrl -> Svc ++ : findByVisit(visitId)
Svc -> IRepo ++ : findWithItemsByVisitIdOrderByCreatedAtDesc(visitId)
return invoices (trạng thái PENDING nháp)
Svc --> Ctrl -- : List<MedicineInvoiceResponse>
Ctrl --> Api -- : 200 ApiResponse
Api --> Page -- : chi tiết hóa đơn thuốc nháp
Page --> LT -- : hiển thị các dòng thuốc theo đơn

== Bước 2: Điều chỉnh số lượng / bỏ dòng thuốc hoặc giảm giá (tùy chọn) ==

opt [Khách mua một phần hoặc có giảm giá]
    LT -> Page ++ : sửa số lượng (0 = bỏ dòng) / nhập giảm giá & bấm Lưu
    Page -> Api ++ : updateMedicineInvoiceItems(id, body)
    Api -> Ctrl ++ : PUT /api/v1/billing/medicine-invoices/{id}/items\nupdateItems(id, request)
    Ctrl -> Svc ++ : updateItems(id, request)
    Svc -> IRepo ++ : invoice = findByIdForUpdate(id)
    return invoice (PENDING)
    Svc -> Line ++ : setQuantity(qty) / xóa dòng nếu qty == 0
    deactivate Line
    Svc -> Inv ++ : setDiscountAmount(discount)
    deactivate Inv
    Svc -> IRepo ++ : saveAndFlush(invoice)
    return saved
    Svc --> Ctrl -- : MedicineInvoiceResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : hóa đơn nháp đã cập nhật
    Page --> LT -- : hiển thị số tiền mới
end

== Bước 3: Xác nhận thu tiền & trừ tồn kho nguyên tử hoặc hủy hóa đơn ==

alt [Lễ tân bấm Xác nhận thu tiền thuốc]
    LT -> Page ++ : bấm "Xác nhận thu tiền & xuất kho"
    Page -> Api ++ : confirmMedicinePayment(id)
    Api -> Ctrl ++ : POST /api/v1/billing/medicine-invoices/{id}/confirm-payment\nconfirmPayment(id)
    Ctrl -> Svc ++ : confirmPayment(id)

    note over Svc, Outbox
      Trong 1 giao dịch cục bộ ACID (TransactionTemplate): thu tiền + trừ kho + nhật ký kho + outbox
    end note

    Svc -> IRepo ++ : invoice = findByIdForUpdate(id)
    return invoice (kiểm tra PENDING; nếu đã PAID -> throw INVOICE_ALREADY_PAID)

    loop [mỗi lines[i] — làm mới đơn giá hiện hành lúc bán]
        Svc -> PRepo ++ : findEffective(lines[i].medicineId, now)
        return currentPrice
        Svc -> Line ++ : setUnitPrice(salePrice), setVatRate(vatRate)
        deactivate Line
    end

    Svc -> Svc : kiểm tra discount <= tổng tiền mới & sắp xếp lines theo medicineId tăng dần (chống deadlock)

    loop [mỗi lines[i] theo thứ tự medicineId tăng dần]
        Svc -> SRepo ++ : updated = deduct(medicineId, lines[i].quantity)
        return updated (UPDATE ... WHERE quantity_on_hand >= qty)

        alt [updated == 0 (tồn kho không đủ)]
            Svc --> Ctrl : throw AppException(INSUFFICIENT_STOCK) [Rollback toàn bộ giao dịch]
            Ctrl --> Api : 409 ApiResponse lỗi thiếu tồn kho
            Api --> Page : báo thuốc hết / không đủ tồn kho
            Page --> LT : hiển thị cảnh báo
        else [updated == 1 (trừ kho thành công)]
            Svc -> TRepo ++ : save(InventoryTransaction(EXPORT_SALE, -qty, invoiceId))
            return saved
        end
    end

    Svc -> Inv ++ : setPaymentStatus(PAID), setCashierId(cashierId), setPaidAt(now)
    deactivate Inv
    Svc -> IRepo ++ : saveAndFlush(invoice)
    return saved (@Version chống thu trùng)

    Svc -> Outbox ++ : write("MEDICINE_INVOICE", invoice.id, MedicineInvoicePaidEvent)
    return

    opt [tồn kho sau trừ <= minStockAlert]
        Svc -> Outbox ++ : write("MEDICINE", medicine.id, MedicineLowStockEvent)
        return
    end

    note right of Outbox
      Bất đồng bộ sau commit (OutboxRelay -> RabbitMQ):
      - reporting-service: ghi revenue_facts (MEDICINE)
      - notification-service: gửi phiếu thu thuốc & cảnh báo tồn thấp cho Admin
    end note

    Svc --> Ctrl -- : MedicineInvoiceResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : hóa đơn thuốc PAID
    Page --> LT -- : hiển thị đã thu tiền & xuất kho

else [Khách không mua thuốc tại phòng khám -> Hủy hóa đơn nháp]
    LT -> Page ++ : bấm "Hủy hóa đơn thuốc"
    Page -> Api ++ : cancelMedicineInvoice(id)
    Api -> Ctrl ++ : POST /api/v1/billing/medicine-invoices/{id}/cancel\ncancel(id)
    Ctrl -> Svc ++ : cancel(id)
    Svc -> IRepo ++ : invoice = findByIdForUpdate(id)
    return invoice
    Svc -> Inv ++ : setPaymentStatus(CANCELLED)
    deactivate Inv
    Svc -> IRepo ++ : saveAndFlush(invoice)
    return saved (không thay đổi tồn kho)
    Svc --> Ctrl -- : MedicineInvoiceResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : hóa đơn CANCELLED
    Page --> LT -- : thông báo đã hủy hóa đơn thuốc
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-11`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `medicineInvoicesByVisit`, `updateMedicineInvoiceItems`, `confirmMedicinePayment`, `cancelMedicineInvoice` | `:billingApi` | `billingApi.*` tương ứng | FE Boundary (`endpoints.js`) |
| `findByVisit`, `updateItems`, `confirmPayment`, `cancel` | `:MedicineInvoiceController` / `:MedicineInvoiceServiceImpl` | 4 phương thức `public` tương ứng | BE DCD (Module 4B) — Khớp 1-1 |
| `findWithItemsByVisitIdOrderByCreatedAtDesc`, `findByIdForUpdate`, `saveAndFlush` | `:MedicineInvoiceRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 4B) — Khớp 1-1 |
| `setDiscountAmount`, `setPaymentStatus`, `setCashierId`, `setPaidAt` | `invoice:MedicineInvoice` | Setter trên Entity `MedicineInvoice` | BE DCD (Module 4B) — Khớp 1-1 |
| `setQuantity`, `setUnitPrice`, `setVatRate` | `lines[i]:MedicineInvoiceItem` | Setter trên Entity `MedicineInvoiceItem` | BE DCD (Module 4B) — Khớp 1-1 |
| `findEffective(medicineId, now)` | `:MedicinePriceRepository` | `+ findEffective(UUID, Instant)` | BE DCD (Module 4A) — Khớp 1-1 |
| `deduct(medicineId, quantity)` | `:MedicineStockRepository` | `+ deduct(UUID, int)` | BE DCD (Module 4A/4B) — Khớp 1-1 |
| `save(InventoryTransaction)` | `:InventoryTransactionRepository` | `JpaRepository.save` | BE DCD (Module 4A/4B) — Khớp 1-1 |
| `write("MEDICINE_INVOICE" / "MEDICINE", id, event)` | `:OutboxWriter` | `+ write(String, UUID, DomainEvent)` | BE DCD (Module 7) — Khớp 1-1 |

---

## UC-12: Xem lịch sử bệnh án thú cưng của bản thân

- **Tác nhân chính:** Chủ thú cưng (`PET_OWNER`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Customer/MedicalHistoryPage.js`, `fe/src/api/endpoints.js` (`petsApi`, `paraclinicApi`), `PetController`, `MedicalHistoryServiceImpl`, `PrescriptionServiceImpl`, `ParaclinicController`, `ParaclinicServiceImpl`, `FileController` (`clinical-service`)

```plantuml
@startuml
title sd UC-12: Xem lịch sử bệnh án thú cưng của bản thân (Chủ thú cưng)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Chủ thú cưng" as Owner

box "Frontend (React)" #EEF5FF
    boundary ":MedicalHistoryPage" as Page
    boundary ":petsApi" as PetsApi
    boundary ":paraclinicApi" as PApi
end box

box "Backend (clinical-service)" #F3FBF3
    control ":PetController" as PetCtrl
    control ":MedicalHistoryServiceImpl" as HistSvc
    control ":PetRepository" as PetRepo
    control ":PetVisitRepository" as VRepo
    control ":PrescriptionServiceImpl" as PresSvc
    control ":ParaclinicController" as PCtrl
    control ":ParaclinicServiceImpl" as PSvc
    control ":ImagingAttachmentRepository" as AttRepo
    control ":FileController" as FileCtrl
end box

== Bước 1: Tải lịch sử các đợt khám đã hoàn tất của thú cưng thuộc sở hữu ==

Owner -> Page ++ : chọn chức năng Lịch sử bệnh án & chọn thú cưng của mình
Page -> PetsApi ++ : medicalHistory(petId, { page, size })
PetsApi -> PetCtrl ++ : GET /api/v1/pets/{id}/medical-history\ngetMedicalHistory(id, page, size)
PetCtrl -> HistSvc ++ : getHistory(petId, page, size)

HistSvc -> PetRepo ++ : findWithSpeciesByIdAndDeletedAtIsNull(petId)
return pet

alt [pet.ownerId != currentUserId]
    HistSvc --> PetCtrl : throw AppException(PET_NOT_FOUND)
    PetCtrl --> PetsApi : 404 ApiResponse lỗi
    PetsApi --> Page : không tìm thấy thú cưng phù hợp
    Page --> Owner : hiển thị lỗi truy cập
else [đúng quyền sở hữu]
    HistSvc -> VRepo ++ : findByPetIdAndStatus(petId, COMPLETED, pageable)
    return Page<PetVisit> (chỉ các đợt khám đã hoàn tất)
    HistSvc -> HistSvc : nạp sinh hiệu, bệnh án, kết quả XN & CĐHA của từng đợt khám
    HistSvc -> PresSvc ++ : getSummariesByVisit(visitIds)
    return Map<UUID, PrescriptionSummary>
    HistSvc --> PetCtrl -- : PageResponse<VisitResponse>
    PetCtrl --> PetsApi -- : 200 ApiResponse<PageResponse<VisitResponse>>
    PetsApi --> Page -- : danh sách lịch sử bệnh án đã hoàn tất
    Page --> Owner -- : hiển thị chi tiết từng đợt khám
end

== Bước 2: Xem ảnh chẩn đoán hình ảnh qua đường dẫn ký tạm HMAC (tùy chọn) ==

opt [Chủ thú cưng chọn xem ảnh CĐHA đính kèm]
    Owner -> Page ++ : chọn ảnh CĐHA (attachmentId)
    Page -> PApi ++ : attachmentUrl(attachmentId)
    PApi -> PCtrl ++ : GET /api/v1/clinical/imaging-attachments/{id}/url\ngetAttachmentUrl(id)
    PCtrl -> PSvc ++ : getAttachmentUrl(attachmentId)
    PSvc -> AttRepo ++ : findById(attachmentId)
    return attachment (xác thực quyền sở hữu của PET_OWNER)
    PSvc -> PSvc : ký URL tạm HMAC-SHA256 (hạn 1 giờ: /files/...?exp=...&sig=...)
    PSvc --> PCtrl -- : AttachmentResponse (url, expiresAt)
    PCtrl --> PApi -- : 200 ApiResponse
    PApi --> Page -- : URL ảnh ký tạm

    Page -> FileCtrl ++ : GET /files/imaging/...?exp=...&sig=...\ndownloadFile(request, exp, sig)
    FileCtrl -> FileCtrl : xác thực chữ ký HMAC & hạn exp -> đọc luồng tệp từ Volume
    FileCtrl --> Page -- : 200 Binary Image Stream (JPEG/PNG/DICOM)
    Page --> Owner -- : hiển thị ảnh chẩn đoán hình ảnh
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-12`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `medicalHistory(petId, query)` | `:petsApi` | `petsApi.medicalHistory` | FE Boundary (`endpoints.js`) |
| `attachmentUrl(attachmentId)` | `:paraclinicApi` | `paraclinicApi.attachmentUrl` | FE Boundary (`endpoints.js`) |
| `getMedicalHistory(id, page, size)` | `:PetController` | `+ getMedicalHistory(UUID, int, int)` | BE DCD (Module 3A) — Khớp 1-1 |
| `getHistory(petId, page, size)` | `:MedicalHistoryServiceImpl` | `+ getHistory(UUID, int, int)` | BE DCD (Module 3B) — Khớp 1-1 |
| `findWithSpeciesByIdAndDeletedAtIsNull(petId)` | `:PetRepository` | `+ findWithSpeciesByIdAndDeletedAtIsNull(UUID)` | BE DCD (Module 3A) — Khớp 1-1 |
| `findByPetIdAndStatus(...)` | `:PetVisitRepository` | `+ findByPetIdAndStatus(UUID, VisitStatus, Pageable)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getSummariesByVisit(visitIds)` | `:PrescriptionServiceImpl` | `+ getSummariesByVisit(Collection<UUID>)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getAttachmentUrl(id)` | `:ParaclinicController` / `:ParaclinicServiceImpl` | `+ getAttachmentUrl(UUID)` | BE DCD (Module 3C) — Khớp 1-1 |
| `findById(attachmentId)` | `:ImagingAttachmentRepository` | `JpaRepository.findById` | BE DCD (Module 3C) — Khớp 1-1 |
| `downloadFile(request, exp, sig)` | `:FileController` | `+ downloadFile(HttpServletRequest, Long, String)` | BE DCD (Module 3C) — Khớp 1-1 |

---

## UC-13: Tra cứu hồ sơ bệnh án thú cưng tại phòng khám

- **Tác nhân chính:** Bác sĩ thú y (`VETERINARIAN`), Lễ tân (`RECEPTIONIST`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Reception/HistoryPage.js`, `fe/src/pages/Veterinarian/HistoryPage.js`, `fe/src/api/endpoints.js` (`petsApi`, `paraclinicApi`), `PetController`, `MedicalHistoryServiceImpl`, `PrescriptionServiceImpl`, `ParaclinicController`, `ParaclinicServiceImpl`, `FileController` (`clinical-service`)

```plantuml
@startuml
title sd UC-13: Tra cứu hồ sơ bệnh án thú cưng tại phòng khám (Bác sĩ / Lễ tân)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Bác sĩ thú y /\nLễ tân" as Staff

box "Frontend (React)" #EEF5FF
    boundary ":HistoryPage" as Page
    boundary ":petsApi" as PetsApi
    boundary ":paraclinicApi" as PApi
end box

box "Backend (clinical-service)" #F3FBF3
    control ":PetController" as PetCtrl
    control ":MedicalHistoryServiceImpl" as HistSvc
    control ":PetRepository" as PetRepo
    control ":PetVisitRepository" as VRepo
    control ":PrescriptionServiceImpl" as PresSvc
    boundary ":AuthClient" as AuthC
    control ":ParaclinicController" as PCtrl
    control ":ParaclinicServiceImpl" as PSvc
    control ":ImagingAttachmentRepository" as AttRepo
    control ":FileController" as FileCtrl
end box

box "Backend (auth-service)" #FFF8E7
    control ":InternalUserController" as AuthCtrl
    control ":UserServiceImpl" as UserSvc
    control ":UserRepository" as UserRepo
end box

== Bước 1: Tra cứu toàn bộ lịch sử đợt khám của thú cưng (mọi trạng thái) ==

Staff -> Page ++ : chọn chức năng Tra cứu hồ sơ bệnh án & chọn thú cưng
Page -> PetsApi ++ : medicalHistory(petId, { page, size })
PetsApi -> PetCtrl ++ : GET /api/v1/pets/{id}/medical-history\ngetMedicalHistory(id, page, size)
PetCtrl -> HistSvc ++ : getHistory(petId, page, size)

HistSvc -> PetRepo ++ : findWithSpeciesByIdAndDeletedAtIsNull(petId)
return pet
HistSvc -> VRepo ++ : findByPetId(petId, pageable)
return Page<PetVisit> (mọi trạng thái: đang mở, hoàn thành, đã hủy)
HistSvc -> HistSvc : nạp sinh hiệu, bệnh án, kết quả XN & CĐHA của từng đợt khám
HistSvc -> PresSvc ++ : getSummariesByVisit(visitIds)
return Map<UUID, PrescriptionSummary>
HistSvc --> PetCtrl -- : PageResponse<VisitResponse>

opt [làm giàu trạng thái hoạt động / đã khóa của bác sĩ phụ trách]
    PetCtrl -> AuthC ++ : getUsers(doctorIds)
    AuthC -> AuthCtrl ++ : GET /internal/users?ids=...\ngetUsers(ids)
    AuthCtrl -> UserSvc ++ : getSummaries(ids)
    UserSvc -> UserRepo ++ : findDetailedByIdIn(ids)
    return users
    UserSvc --> AuthCtrl -- : List<UserSummaryResponse>
    AuthCtrl --> AuthC -- : 200 ApiResponse
    AuthC --> PetCtrl -- : Map<UUID, UserSummaryResponse>
end

PetCtrl --> PetsApi -- : 200 ApiResponse<PageResponse<VisitResponse>>
PetsApi --> Page -- : toàn bộ lịch sử bệnh án kèm trạng thái bác sĩ
Page --> Staff -- : hiển thị chi tiết từng đợt khám

== Bước 2: Xem ảnh chẩn đoán hình ảnh qua đường dẫn ký tạm HMAC (tùy chọn) ==

opt [Nhân sự chọn xem ảnh CĐHA đính kèm]
    Staff -> Page ++ : chọn ảnh CĐHA (attachmentId)
    Page -> PApi ++ : attachmentUrl(attachmentId)
    PApi -> PCtrl ++ : GET /api/v1/clinical/imaging-attachments/{id}/url\ngetAttachmentUrl(id)
    PCtrl -> PSvc ++ : getAttachmentUrl(attachmentId)
    PSvc -> AttRepo ++ : findById(attachmentId)
    return attachment
    PSvc -> PSvc : ký URL tạm HMAC-SHA256 (hạn 1 giờ: /files/...?exp=...&sig=...)
    PSvc --> PCtrl -- : AttachmentResponse (url, expiresAt)
    PCtrl --> PApi -- : 200 ApiResponse
    PApi --> Page -- : URL ảnh ký tạm

    Page -> FileCtrl ++ : GET /files/imaging/...?exp=...&sig=...\ndownloadFile(request, exp, sig)
    FileCtrl -> FileCtrl : xác thực chữ ký HMAC & hạn exp -> đọc luồng tệp từ Volume
    FileCtrl --> Page -- : 200 Binary Image Stream (JPEG/PNG/DICOM)
    Page --> Staff -- : hiển thị ảnh chẩn đoán hình ảnh
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-13`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `medicalHistory(petId, query)` | `:petsApi` | `petsApi.medicalHistory` | FE Boundary (`endpoints.js`) |
| `attachmentUrl(attachmentId)` | `:paraclinicApi` | `paraclinicApi.attachmentUrl` | FE Boundary (`endpoints.js`) |
| `getMedicalHistory(id, page, size)` | `:PetController` | `+ getMedicalHistory(UUID, int, int)` | BE DCD (Module 3A) — Khớp 1-1 |
| `getHistory(petId, page, size)` | `:MedicalHistoryServiceImpl` | `+ getHistory(UUID, int, int)` | BE DCD (Module 3B) — Khớp 1-1 |
| `findWithSpeciesByIdAndDeletedAtIsNull(petId)` | `:PetRepository` | `+ findWithSpeciesByIdAndDeletedAtIsNull(UUID)` | BE DCD (Module 3A) — Khớp 1-1 |
| `findByPetId(...)` | `:PetVisitRepository` | `+ findByPetId(UUID, Pageable)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getSummariesByVisit(visitIds)` | `:PrescriptionServiceImpl` | `+ getSummariesByVisit(Collection<UUID>)` | BE DCD (Module 3B) — Khớp 1-1 |
| `getUsers(doctorIds)` | `:AuthClient` | `+ getUsers(Collection<UUID>)` | BE DCD (Module 3A/3B) — Khớp 1-1 |
| `getUsers(ids)` / `getSummaries(ids)` / `findDetailedByIdIn(ids)` | `:InternalUserController` / `:UserServiceImpl` / `:UserRepository` | Các phương thức `public` tương ứng | BE DCD (Module 1B) — Khớp 1-1 |
| `getAttachmentUrl(id)` | `:ParaclinicController` / `:ParaclinicServiceImpl` | `+ getAttachmentUrl(UUID)` | BE DCD (Module 3C) — Khớp 1-1 |
| `findById(attachmentId)` | `:ImagingAttachmentRepository` | `JpaRepository.findById` | BE DCD (Module 3C) — Khớp 1-1 |
| `downloadFile(request, exp, sig)` | `:FileController` | `+ downloadFile(HttpServletRequest, Long, String)` | BE DCD (Module 3C) — Khớp 1-1 |

---

## UC-14: Cập nhật bảng giá dịch vụ

- **Tác nhân chính:** Quản trị viên (`ADMIN`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Admin/ServicesPage.js`, `fe/src/api/endpoints.js` (`catalogApi`), `CatalogController`, `CatalogServiceImpl` (`clinical-service`)

```plantuml
@startuml
title sd UC-14: Cập nhật bảng giá dịch vụ (listPrices & changePrice)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Quản trị viên" as Admin

box "Frontend (React)" #EEF5FF
    boundary ":ServicesPage" as Page
    boundary ":catalogApi" as Api
end box

box "Backend (clinical-service)" #F3FBF3
    control ":CatalogController" as Ctrl
    control ":CatalogServiceImpl" as Svc
    control ":ClinicServiceRepository" as CSRepo
    control ":ServicePriceRepository" as PRepo
    entity "openPrice:ServicePrice" as OpenP
    entity "newPrice:ServicePrice" as NewP
end box

== Bước 1: Xem lịch sử giá của dịch vụ ==

Admin -> Page ++ : chọn dịch vụ & mở lịch sử giá
Page -> Api ++ : servicePrices(serviceId)
Api -> Ctrl ++ : GET /api/v1/catalog/services/{id}/prices\nlistPrices(id)
Ctrl -> Svc ++ : listPrices(serviceId)
Svc -> CSRepo ++ : findById(serviceId)
return service
Svc -> PRepo ++ : findByServiceIdOrderByEffectiveFromDesc(serviceId)
return List<ServicePrice>
Svc --> Ctrl -- : List<ServicePriceResponse>
Ctrl --> Api -- : 200 ApiResponse
Api --> Page -- : danh sách các mốc giá theo thời gian
Page --> Admin -- : hiển thị giá hiện hành & lịch sử đổi giá

== Bước 2: Áp dụng mức giá mới (đóng dòng giá cũ + thêm dòng mới) ==

Admin -> Page ++ : nhập đơn giá mới, thuế VAT, thời điểm hiệu lực, lý do & bấm Lưu
Page -> Api ++ : changeServicePrice(serviceId, body)
Api -> Ctrl ++ : POST /api/v1/catalog/services/{id}/prices\nchangePrice(id, request)
Ctrl -> Svc ++ : changePrice(serviceId, request)

note over Svc, OpenP
  Trong 1 giao dịch cục bộ ACID (@Transactional): không ảnh hưởng hóa đơn đã chụp giá trước đó
end note

Svc -> CSRepo ++ : findById(serviceId)
return service
Svc -> PRepo ++ : openPrice = findByServiceIdAndEffectiveToIsNull(serviceId)
return openPrice (dòng giá đang hiệu lực)

alt [effectiveFrom <= openPrice.effectiveFrom]
    Svc --> Ctrl : throw AppException(PRICE_EFFECTIVE_DATE_INVALID / BILL_1410)
    Ctrl --> Api : 400 ApiResponse lỗi
    Api --> Page : thời điểm hiệu lực phải sau dòng giá hiện tại
    Page --> Admin : hiển thị thông báo lỗi
else [effectiveFrom hợp lệ]
    Svc -> OpenP ++ : setEffectiveTo(effectiveFrom)
    deactivate OpenP
    Svc -> PRepo ++ : saveAndFlush(openPrice)
    return saved (đóng dòng giá cũ, giữ nguyên giá/VAT lịch sử)

    Svc --> NewP : <<create>> (service, price, vatRate, effectiveFrom, changeReason, createdBy)
    Svc -> PRepo ++ : saveAndFlush(newPrice)
    return saved (UNIQUE(service_id, effective_from) chống ghi trùng)

    Svc --> Ctrl -- : ServicePriceResponse
    Ctrl --> Api -- : 201 ApiResponse<ServicePriceResponse>
    Api --> Page -- : dòng giá mới đã áp dụng
    Page --> Admin -- : cập nhật bảng giá dịch vụ
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-14`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `servicePrices(id)`, `changeServicePrice(id, body)` | `:catalogApi` | `catalogApi.servicePrices`, `.changeServicePrice` | FE Boundary (`endpoints.js`) |
| `listPrices(id)`, `changePrice(id, request)` | `:CatalogController` | `+ listPrices(UUID)`, `+ changePrice(UUID, ChangePriceRequest)` | BE DCD (Module 3A) — Khớp 1-1 |
| `listPrices(serviceId)`, `changePrice(serviceId, request)` | `:CatalogServiceImpl` | `+ listPrices(UUID)`, `+ changePrice(UUID, ChangePriceRequest)` | BE DCD (Module 3A) — Khớp 1-1 |
| `findById(serviceId)` | `:ClinicServiceRepository` | `JpaRepository.findById` | BE DCD (Module 3A) — Khớp 1-1 |
| `findByServiceIdOrderByEffectiveFromDesc`, `findByServiceIdAndEffectiveToIsNull`, `saveAndFlush` | `:ServicePriceRepository` | Các phương thức truy vấn & `JpaRepository` | BE DCD (Module 3A) — Khớp 1-1 |
| `setEffectiveTo(effectiveFrom)` | `openPrice:ServicePrice` | `+ setEffectiveTo(Instant)` | BE DCD (Module 3A) — Khớp 1-1 |

---

## UC-15: Xem báo cáo doanh thu và hiệu suất

- **Tác nhân chính:** Quản trị viên (`ADMIN`)
- **Mã nguồn đối chiếu:** `fe/src/pages/Admin/ReportsPage.js`, `fe/src/api/endpoints.js` (`reportsApi`), `ReportController`, `ReportQueryService` (`reporting-service`)

```plantuml
@startuml
title sd UC-15: Xem báo cáo doanh thu và hiệu suất (CQRS Read-only)
skinparam shadowing false
skinparam sequenceMessageAlign center
skinparam ParticipantPadding 10
skinparam BoxPadding 8

actor "Quản trị viên" as Admin

box "Frontend (React)" #EEF5FF
    boundary ":ReportsPage" as Page
    boundary ":reportsApi" as Api
end box

box "Backend (reporting-service — CQRS Read Model)" #F3FBF3
    control ":ReportController" as Ctrl
    control ":ReportQueryService" as Svc
    control ":DailyRevenueSummaryRepository" as RevSumRepo
    control ":DoctorDailyPerformanceRepository" as DocPerfRepo
    control ":VisitFactRepository" as VFactRepo
    control ":RevenueFactRepository" as RFactRepo
end box

note over Ctrl, RFactRepo
  Mô hình đọc CQRS: chỉ đọc pet_clinic_reporting_db (0 gọi Feign, 0 khóa giao dịch khám/thu tiền)
end note

Admin -> Page ++ : chọn kỳ báo cáo (from, to / month / date) & loại thống kê

alt [Báo cáo doanh thu theo ngày (đã trừ hoàn tiền)]
    Page -> Api ++ : revenueDaily({ from, to, type })
    Api -> Ctrl ++ : GET /api/v1/reports/revenue/daily\ngetDailyRevenue(from, to, type)
    Ctrl -> Svc ++ : getDailyRevenue(from, to, type)
    Svc -> Svc : validateDateRange(from, to) [tối đa 366 ngày]
    Svc -> RevSumRepo ++ : findInDateRange(from, to)
    return summaries (gộp SERVICE + MEDICINE, đã trừ REFUND)
    Svc --> Ctrl -- : RevenueDailyResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : chuỗi doanh thu theo ngày
    Page --> Admin -- : vẽ biểu đồ & bảng doanh thu ngày

else [Báo cáo doanh thu theo danh mục dịch vụ / thuốc]
    Page -> Api ++ : revenueByCategory({ month / from, to })
    Api -> Ctrl ++ : GET /api/v1/reports/revenue/by-category\ngetRevenueByCategory(month, from, to)
    Ctrl -> Svc ++ : getRevenueByCategory(month, from, to)
    Svc -> RevSumRepo ++ : findInDateRange(from, to)
    return summaries (nhóm theo revenueType & categoryCode)
    Svc --> Ctrl -- : RevenueByCategoryResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : doanh thu từng nhóm dịch vụ / thuốc
    Page --> Admin -- : hiển thị bảng cơ cấu doanh thu

else [Báo cáo hiệu suất bác sĩ thú y]
    Page -> Api ++ : doctorPerformance({ from, to })
    Api -> Ctrl ++ : GET /api/v1/reports/doctors/performance\ngetDoctorPerformance(from, to)
    Ctrl -> Svc ++ : getDoctorPerformance(from, to)
    Svc -> DocPerfRepo ++ : findInDateRange(from, to)
    return performances (ca hoàn tất, hủy, cấp cứu, doanh thu ròng)
    Svc --> Ctrl -- : DoctorPerformanceResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : thống kê từng bác sĩ
    Page --> Admin -- : hiển thị bảng hiệu suất bác sĩ

else [Báo cáo tổng hợp lượt khám & tải phòng]
    Page -> Api ++ : visitsSummary({ date / from, to })
    Api -> Ctrl ++ : GET /api/v1/reports/visits/summary\ngetVisitSummary(date, from, to)
    Ctrl -> Svc ++ : getVisitSummary(date, from, to)
    Svc -> VFactRepo ++ : countByStatus(from, to)
    return statusCounts
    Svc -> RFactRepo ++ : findVisitsWithPositiveNet(["LABORATORY", "IMAGING"], from, to)
    return paraclinicalVisitIds
    Svc -> VFactRepo ++ : findDoctorLoads(from, to)
    return doctorLoads
    Svc --> Ctrl -- : VisitSummaryResponse
    Ctrl --> Api -- : 200 ApiResponse
    Api --> Page -- : tổng hợp lượt khám & tỷ lệ CLS
    Page --> Admin -- : hiển thị thẻ KPI & phân bổ lượt khám
end
@enduml
```

#### Bảng kiểm tra chéo Balancing (`UC-15`)

| Message trong Sequence | Lớp nhận | Operation trong Code & DCD | Tầng / Khớp DCD |
| :--- | :--- | :--- | :--- |
| `revenueDaily`, `revenueByCategory`, `doctorPerformance`, `visitsSummary` | `:reportsApi` | `reportsApi.*` tương ứng | FE Boundary (`endpoints.js`) |
| `getDailyRevenue`, `getRevenueByCategory`, `getDoctorPerformance`, `getVisitSummary` | `:ReportController` / `:ReportQueryService` | 4 phương thức `public` tương ứng | BE DCD (Module 5) — Khớp 1-1 |
| `findInDateRange(from, to)` | `:DailyRevenueSummaryRepository` | `+ findInDateRange(LocalDate, LocalDate)` | BE DCD (Module 5) — Khớp 1-1 |
| `findInDateRange(from, to)` | `:DoctorDailyPerformanceRepository` | `+ findInDateRange(LocalDate, LocalDate)` | BE DCD (Module 5) — Khớp 1-1 |
| `countByStatus(from, to)`, `findDoctorLoads(from, to)` | `:VisitFactRepository` | `+ countByStatus(...)`, `+ findDoctorLoads(...)` | BE DCD (Module 5) — Khớp 1-1 |
| `findVisitsWithPositiveNet(types, from, to)` | `:RevenueFactRepository` | `+ findVisitsWithPositiveNet(Collection<String>, LocalDate, LocalDate)` | BE DCD (Module 5) — Khớp 1-1 |
