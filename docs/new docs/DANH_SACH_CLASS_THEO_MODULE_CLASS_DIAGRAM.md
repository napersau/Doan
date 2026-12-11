# DANH SÁCH CLASS THEO MODULE & PHÂN TẦNG ĐỂ VẼ CLASS DIAGRAM

Tài liệu này chia toàn bộ mã nguồn Backend của dự án **`vet-clinic`** thành **12 Module chức năng** thuộc **6 Microservices + 1 Module dùng chung (`common-library` — Outbox & Idempotent Event)**, phục vụ vẽ **Design Class Diagram theo phương pháp zoom từng module**:
- **Lớp thuộc chính module đang vẽ:** vẽ **đầy đủ** (tên lớp, thuộc tính, phương thức, quan hệ).
- **Lớp thuộc module khác có liên hệ trực tiếp:** vẽ **hộp gọn (chỉ hiện tên lớp)**, ẩn thuộc tính và phương thức.
- **Lớp ở module khác không liên hệ:** bỏ khỏi biểu đồ.

---

## 1. Quy tắc lọc Class & Hệ thống Tầng kiến trúc

### 1.1. Quy tắc giữ lại và loại bỏ

| Nhóm | Quyết định | Cụ thể |
|---|---|---|
| **Giữ lại** | **Đưa vào danh sách** | `Controller` nghiệp vụ, `DTO` (`*Request`, `*Response`), `Record` nghiệp vụ/truy vấn, `Service` / `ServiceImpl` (và các dịch vụ nghiệp vụ đặc thù: `JwtTokenProvider`, `LoginAttemptService`, `SlotService`, `SlotLockService`, `ServicePriceBook`, `MedicinePriceBook`, `FileUrlSigner`, `QueueCoordinator`, `QueueRedisRepository`, `ImagingStorage`, `NotificationDispatcher`, `EmailService`), `Feign Client`, `Event Listener`, `Repository`, `Entity`, `Enum`. |
| **Loại bỏ** | **Không đưa vào** | **Cấu hình:** `*Application`, `*Config`, `*Properties`, `OutboxConfiguration`, `IdempotentConsumerConfiguration`, `EnableOutbox`, `EnableIdempotentConsumer`, `OutboxPackageRegistrar`. **Exception:** `AppException`, `ErrorCode`. **Helper / Hỗ trợ chia nhỏ code:** `*Mapper`, `*Assembler`, `*Enricher`, `*Support`, `*Specifications`, `TokenHasher`, `ValidationPatterns`, `AccountRules`, `SlotPolicy`, `InvoiceAmounts`, `MedicineInvoiceAmounts`, `QueueKeys`, `VisitTimeline`, `ReportingGate`, `PeopleLookup`, `ProcessedEvents`, `UserEventPublisher`, `StockAlertPublisher`, `*Scheduler`, `*Job`, `Internal*Controller` *(trừ `InternalOutboxController` ở Module 7)*. **Lớp hạ tầng:** `ApiResponse`, `PageResponse`, `api-gateway`, `service-registry`, `OutboxClients`. **Khóa tổ hợp JPA:** `UserRole.Key`, `ServiceLabTestItem.Key`, `LabTestReferenceRange.Key`, `DailyRevenueSummaryId`, `DoctorDailyPerformanceId`, `ProcessedEventId`. |

### 1.2. Các tầng kiến trúc dùng để phân loại

1. **`Presentation (Controller)`** — Tiếp nhận HTTP Request, định tuyến REST API.
2. **`Presentation (DTO / Record)`** — Dữ liệu vào/ra (`*Request`, `*Response`) và `Record` mang dữ liệu nghiệp vụ/truy vấn.
3. **`Business (Service)`** — Interface dịch vụ nghiệp vụ, lớp cài đặt `*ServiceImpl` và các dịch vụ nghiệp vụ cốt lõi.
4. **`Integration (Client / Event)`** — OpenFeign `*Client` gọi sang Microservice khác và `*Listener` lắng nghe RabbitMQ.
5. **`Data Access (Repository)`** — Giao tiếp MySQL (Spring Data JPA) hoặc Redis (`QueueRedisRepository`).
6. **`Domain (Entity)`** — Các lớp `@Entity` ánh xạ bảng CSDL.
7. **`Domain (Enum)`** — Các kiểu liệt kê `<<enumeration>>` biểu diễn trạng thái & phân loại nghiệp vụ.

---

## 2. Chi tiết các Module theo từng Microservice

---

### 2.1. `auth-service` (`pet_clinic_auth_db`) — 2 Module

#### Module 1A: Xác thực & Phiên đăng nhập (`Auth & Security`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `AuthController` | Presentation (Controller) | Class | API đăng nhập, đăng ký, refresh token, đăng xuất, đổi mật khẩu, cập nhật hồ sơ cá nhân |
| 2 | `LoginRequest` | Presentation (DTO / Record) | Record | Dữ liệu đầu vào đăng nhập |
| 3 | `RegisterRequest` | Presentation (DTO / Record) | Record | Dữ liệu đăng ký tài khoản chủ nuôi |
| 4 | `RefreshTokenRequest` | Presentation (DTO / Record) | Record | Chuỗi refresh token gửi lên để cấp mới JWT |
| 5 | `LogoutRequest` | Presentation (DTO / Record) | Record | Yêu cầu thu hồi refresh token khi đăng xuất |
| 6 | `ChangePasswordRequest` | Presentation (DTO / Record) | Record | Yêu cầu đổi mật khẩu |
| 7 | `UpdateProfileRequest` | Presentation (DTO / Record) | Record | Chủ nuôi tự cập nhật hồ sơ cá nhân |
| 8 | `AuthResponse` | Presentation (DTO / Record) | Record | Trả về Access Token, Refresh Token và thông tin User |
| 9 | `TokenRefreshResponse` | Presentation (DTO / Record) | Record | Trả về cặp Access/Refresh Token mới |
| 10 | `AuthService` | Business (Service) | Interface | Hợp đồng nghiệp vụ xác thực & làm mới phiên |
| 11 | `AuthServiceImpl` | Business (Service) | Class | Cài đặt đăng nhập, xoay vòng & thu hồi refresh token |
| 12 | `JwtTokenProvider` | Business (Service) | Class | Sinh và ký JWT Access Token |
| 13 | `LoginAttemptService` | Business (Service) | Class | Theo dõi số lần đăng nhập sai & chống brute-force |
| 14 | `RefreshTokenRepository` | Data Access (Repository) | Interface | Truy vấn, thu hồi và dọn `RefreshToken` |
| 15 | `RefreshToken` | Domain (Entity) | Entity | Lưu hash refresh token, hạn dùng và trạng thái thu hồi |
| 16 | `UserStatus` | Domain (Enum) | Enum | Trạng thái tài khoản (`ACTIVE`, `LOCKED`, `INACTIVE`) |
| 17 | `RoleCode` | Domain (Enum) | Enum | Mã vai trò hệ thống (`ADMIN`, `VETERINARIAN`, `RECEPTIONIST`...) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `auth-service` (Module 1B):* `UserService`, `UserRepository`, `User`, `UserRole`, `Role`, `UserResponse`.
- *Chéo Microservice khác:* Không có.

---

#### Module 1B: Quản lý Người dùng, Nhân sự & Phân quyền (`User, Staff & RBAC`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `UserController` | Presentation (Controller) | Class | API quản trị tài khoản người dùng & đặt lại mật khẩu |
| 2 | `AccountController` | Presentation (Controller) | Class | API gán vai trò và cập nhật hồ sơ tài khoản |
| 3 | `StaffController` | Presentation (Controller) | Class | API quản lý nhân sự phòng khám & hồ sơ bác sĩ thú y |
| 4 | `RoleController` | Presentation (Controller) | Class | API tra cứu danh mục vai trò hệ thống |
| 5 | `CreateUserRequest` | Presentation (DTO / Record) | Record | Dữ liệu tạo tài khoản người dùng mới |
| 6 | `ResetPasswordRequest` | Presentation (DTO / Record) | Record | Yêu cầu Admin đặt lại mật khẩu |
| 7 | `SetRolesRequest` | Presentation (DTO / Record) | Record | Danh sách vai trò gán cho tài khoản |
| 8 | `UpdateUserProfileRequest` | Presentation (DTO / Record) | Record | Cập nhật hồ sơ người dùng bởi Admin |
| 9 | `CreateStaffRequest` | Presentation (DTO / Record) | Record | Dữ liệu tạo hồ sơ nhân sự mới |
| 10 | `UpdateStaffRequest` | Presentation (DTO / Record) | Record | Dữ liệu cập nhật hồ sơ nhân sự |
| 11 | `VetProfileRequest` | Presentation (DTO / Record) | Record | Dữ liệu chứng chỉ & chuyên môn bác sĩ thú y |
| 12 | `UserResponse` | Presentation (DTO / Record) | Record | Thông tin chi tiết tài khoản & vai trò |
| 13 | `UserSummaryResponse` | Presentation (DTO / Record) | Record | Thông tin tóm tắt người dùng (cũng phục vụ nội bộ) |
| 14 | `StaffResponse` | Presentation (DTO / Record) | Record | Thông tin chi tiết nhân sự & hồ sơ bác sĩ |
| 15 | `RoleResponse` | Presentation (DTO / Record) | Record | Thông tin vai trò hệ thống |
| 16 | `UserService` | Business (Service) | Interface | Hợp đồng nghiệp vụ quản lý tài khoản & chủ nuôi |
| 17 | `UserServiceImpl` | Business (Service) | Class | Cài đặt tạo/sửa/khóa/gán quyền người dùng |
| 18 | `StaffService` | Business (Service) | Interface | Hợp đồng nghiệp vụ quản lý nhân sự & bác sĩ |
| 19 | `StaffServiceImpl` | Business (Service) | Class | Cài đặt quản lý `StaffProfile` và `VeterinarianProfile` |
| 20 | `UserRepository` | Data Access (Repository) | Interface | Truy vấn `User` kèm `@EntityGraph` |
| 21 | `RoleRepository` | Data Access (Repository) | Interface | Truy vấn danh mục `Role` |
| 22 | `UserProfileRepository` | Data Access (Repository) | Interface | Truy vấn hồ sơ cá nhân `UserProfile` |
| 23 | `StaffProfileRepository` | Data Access (Repository) | Interface | Truy vấn hồ sơ nhân sự `StaffProfile` |
| 24 | `VeterinarianProfileRepository` | Data Access (Repository) | Interface | Truy vấn hồ sơ chuyên môn `VeterinarianProfile` |
| 25 | `PetOwnerProfileRepository` | Data Access (Repository) | Interface | Truy vấn hồ sơ khách hàng `PetOwnerProfile` |
| 26 | `User` | Domain (Entity) | Entity | Tài khoản đăng nhập & Aggregate Root của cụm hồ sơ |
| 27 | `Role` | Domain (Entity) | Entity | Danh mục vai trò RBAC |
| 28 | `UserRole` | Domain (Entity) | Entity | Thực thể liên kết N–N gán vai trò cho tài khoản |
| 29 | `UserProfile` | Domain (Entity) | Entity | Thông tin cá nhân chung (1–1 Shared PK) |
| 30 | `StaffProfile` | Domain (Entity) | Entity | Hồ sơ nhân sự phòng khám (1–0..1 Shared PK) |
| 31 | `VeterinarianProfile` | Domain (Entity) | Entity | Hồ sơ chứng chỉ hành nghề thú y (1–0..1 Shared PK) |
| 32 | `PetOwnerProfile` | Domain (Entity) | Entity | Hồ sơ khách hàng / chủ nuôi (1–0..1 Shared PK) |
| 33 | `Gender` | Domain (Enum) | Enum | Giới tính (`MALE`, `FEMALE`, `OTHER`) |
| 34 | `EmploymentType` | Domain (Enum) | Enum | Hình thức lao động (`FULL_TIME`, `PART_TIME`) |
| 35 | `RegisteredChannel` | Domain (Enum) | Enum | Kênh đăng ký (`ONLINE`, `AT_CLINIC`) |
| 36 | `ContactChannel` | Domain (Enum) | Enum | Kênh liên hệ ưu tiên (`PHONE`, `EMAIL`, `APP`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `auth-service` (Module 1A):* `RefreshTokenRepository` *(được `UserServiceImpl` gọi thu hồi toàn bộ token khi khóa/đổi trạng thái user)*, `UserStatus`, `RoleCode`.
- *Module dùng chung (`common-library` — Module 7):* `OutboxWriter`.
- *Chéo Microservice khác:* Phát sự kiện `UserProfileUpdatedEvent`, `UserStatusChangedEvent` qua RabbitMQ (không gọi Feign sang service khác).

---

### 2.2. `appointment-service` (`pet_clinic_appointment_db`) — 1 Module

#### Module 2: Quản lý Lịch hẹn & Khung giờ (`Appointment`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `AppointmentController` | Presentation (Controller) | Class | API đặt lịch, duyệt, dời lịch, hủy, xem khung giờ trống & thống kê lịch |
| 2 | `CreateAppointmentRequest` | Presentation (DTO / Record) | Record | Dữ liệu đặt lịch hẹn mới |
| 3 | `RescheduleAppointmentRequest` | Presentation (DTO / Record) | Record | Dữ liệu dời ngày/giờ lịch hẹn |
| 4 | `CancelAppointmentRequest` | Presentation (DTO / Record) | Record | Lý do hủy lịch hẹn |
| 5 | `AppointmentResponse` | Presentation (DTO / Record) | Record | Thông tin chi tiết lịch hẹn |
| 6 | `AppointmentHistoryResponse` | Presentation (DTO / Record) | Record | Dòng lịch sử chuyển trạng thái lịch hẹn |
| 7 | `SlotAvailabilityResponse` | Presentation (DTO / Record) | Record | Danh sách khung giờ trống/đầy trong ngày |
| 8 | `AppointmentReportResponse` | Presentation (DTO / Record) | Record | Báo cáo thống kê tỷ lệ lịch hẹn |
| 9 | `PetSummaryResponse` | Presentation (DTO / Record) | Record | Dữ liệu tóm tắt thú cưng nhận từ `PetClient` |
| 10 | `UserSummaryResponse` | Presentation (DTO / Record) | Record | Dữ liệu tóm tắt chủ nuôi nhận từ `AuthClient` |
| 11 | `AppointmentFilter` | Presentation (DTO / Record) | Record | Parameter Object gom 10 tiêu chí lọc & phân trang lịch hẹn |
| 12 | `SlotBookedCount` | Presentation (DTO / Record) | Record | Projection đếm số lượt đặt theo từng khung giờ |
| 13 | `AppointmentService` | Business (Service) | Interface | Hợp đồng nghiệp vụ vòng đời lịch hẹn |
| 14 | `AppointmentServiceImpl` | Business (Service) | Class | Cài đặt đặt lịch, duyệt, dời, hủy, check-in |
| 15 | `SlotService` | Business (Service) | Class | Tính toán khung giờ trống theo năng lực phòng khám |
| 16 | `SlotLockService` | Business (Service) | Class | Khóa đồng thời khung giờ chống đặt trùng slot |
| 17 | `AppointmentReportService` | Business (Service) | Class | Tổng hợp thống kê lịch hẹn theo trạng thái/kênh |
| 18 | `AuthClient` | Integration (Client / Event) | Interface | OpenFeign gọi `auth-service` xác thực thông tin chủ nuôi |
| 19 | `PetClient` | Integration (Client / Event) | Interface | OpenFeign gọi `clinical-service` xác thực thú cưng |
| 20 | `VisitCheckedInListener` | Integration (Client / Event) | Class | Lắng nghe `VisitCheckedInEvent` chuyển lịch sang `CHECKED_IN` |
| 21 | `SnapshotListeners` | Integration (Client / Event) | Class | Lắng nghe `UserProfileUpdatedEvent` & `PetUpdatedEvent` đồng bộ snapshot |
| 22 | `AppointmentRepository` | Data Access (Repository) | Interface | Truy vấn `Appointment` và đếm slot đặt |
| 23 | `AppointmentStatusHistoryRepository` | Data Access (Repository) | Interface | Lưu và tra cứu audit trail lịch hẹn |
| 24 | `Appointment` | Domain (Entity) | Entity | Thực thể lịch hẹn khám bệnh |
| 25 | `AppointmentStatusHistory` | Domain (Entity) | Entity | Lịch sử chuyển trạng thái lịch hẹn |
| 26 | `AppointmentStatus` | Domain (Enum) | Enum | Trạng thái (`PENDING`, `CONFIRMED`, `CHECKED_IN`, `CANCELLED`, `NO_SHOW`) |
| 27 | `BookingChannel` | Domain (Enum) | Enum | Kênh đặt (`ONLINE`, `PHONE`, `WALK_IN`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `appointment-service`:* Không có (service chỉ có 1 module).
- *Module dùng chung (`common-library` — Module 7):* `OutboxWriter`, `IdempotentConsumer`.
- *Chéo Microservice khác:* `auth-service` (qua `AuthClient`), `clinical-service` (qua `PetClient` và RabbitMQ `VisitCheckedInEvent` / `PetUpdatedEvent`).

---

### 2.3. `clinical-service` (`pet_clinic_clinical_db` + Redis 7) — 4 Module

#### Module 3A: Danh mục Dịch vụ, Bảng giá & Hồ sơ Thú cưng (`Catalog & Pet`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `CatalogController` | Presentation (Controller) | Class | API quản lý loài, nhóm dịch vụ, dịch vụ, bảng giá, chỉ số XN & ngưỡng |
| 2 | `PetController` | Presentation (Controller) | Class | API quản lý hồ sơ thú cưng & tra cứu lịch sử bệnh án |
| 3 | `SpeciesRequest`, `SpeciesResponse` | Presentation (DTO / Record) | Record | Request/Response danh mục loài |
| 4 | `ServiceCategoryRequest`, `ServiceCategoryResponse` | Presentation (DTO / Record) | Record | Request/Response nhóm dịch vụ |
| 5 | `CreateServiceRequest`, `UpdateServiceRequest`, `ServiceResponse` | Presentation (DTO / Record) | Record | Request/Response danh mục dịch vụ |
| 6 | `ChangePriceRequest`, `ServicePriceResponse` | Presentation (DTO / Record) | Record | Request/Response lịch sử giá dịch vụ |
| 7 | `LabTestItemRequest`, `UpdateLabTestItemRequest`, `LabTestItemResponse` | Presentation (DTO / Record) | Record | Request/Response chỉ số xét nghiệm |
| 8 | `ServiceLabItemsRequest` | Presentation (DTO / Record) | Record | Cấu hình danh sách chỉ số của gói XN |
| 9 | `ReferenceRangeRequest`, `ReferenceRangeInput`, `ReferenceRangeResponse` | Presentation (DTO / Record) | Record | Request/Response ngưỡng tham chiếu theo loài |
| 10 | `CreatePetRequest`, `UpdatePetRequest`, `PetResponse`, `PetSummaryResponse` | Presentation (DTO / Record) | Record | Request/Response hồ sơ thú cưng |
| 11 | `UserSummaryResponse` | Presentation (DTO / Record) | Record | Thông tin chủ nuôi nhận từ `AuthClient` |
| 12 | `CatalogService` / `CatalogServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ quản lý toàn bộ danh mục & bảng giá dịch vụ |
| 13 | `ServicePriceBook` | Business (Service) | Class | Tra cứu giá hiệu lực theo thời điểm & đóng/mở dòng lịch sử giá dịch vụ |
| 14 | `PetService` / `PetServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ tạo, sửa, xóa mềm và tra cứu hồ sơ thú cưng |
| 15 | `AuthClient` | Integration (Client / Event) | Interface | OpenFeign gọi `auth-service` lấy thông tin chủ nuôi |
| 16 | `UserProfileUpdatedListener` | Integration (Client / Event) | Class | Đồng bộ `ownerNameSnapshot`, `ownerPhoneSnapshot` trên `Pet` |
| 17 | `SpeciesRepository`, `ServiceCategoryRepository`, `ClinicServiceRepository`, `ServicePriceRepository` | Data Access (Repository) | Interface | Truy vấn nhóm bảng danh mục & giá dịch vụ |
| 18 | `LabTestItemRepository`, `ServiceLabTestItemRepository`, `LabTestReferenceRangeRepository` | Data Access (Repository) | Interface | Truy vấn chỉ số XN, cấu hình gói XN và ngưỡng tham chiếu |
| 19 | `PetRepository` | Data Access (Repository) | Interface | Truy vấn hồ sơ thú cưng `Pet` |
| 20 | `Species` | Domain (Entity) | Entity | Danh mục loài (`DOG`, `CAT`) |
| 21 | `ServiceCategory` | Domain (Entity) | Entity | Nhóm dịch vụ kèm chính sách `queueType`, `requiresPrepayment` |
| 22 | `ClinicService` | Domain (Entity) | Entity | Thông tin dịch vụ phòng khám |
| 23 | `ServicePrice` | Domain (Entity) | Entity | Lịch sử giá dịch vụ hiệu lực theo thời gian |
| 24 | `LabTestItem` | Domain (Entity) | Entity | Danh mục chỉ số xét nghiệm (`WBC`, `RBC`...) |
| 25 | `ServiceLabTestItem` | Domain (Entity) | Entity | Bảng nối N–N gói dịch vụ XN ↔ chỉ số XN |
| 26 | `LabTestReferenceRange` | Domain (Entity) | Entity | Ngưỡng bình thường `[min, max]` theo chỉ số và loài |
| 27 | `Pet` | Domain (Entity) | Entity | Hồ sơ thú cưng (có xóa mềm `deletedAt`) |
| 28 | `PetGender` | Domain (Enum) | Enum | Giới tính thú cưng (`MALE`, `FEMALE`, `UNKNOWN`) |
| 29 | `ServiceKind` | Domain (Enum) | Enum | Phân loại dịch vụ (`EXAMINATION`, `PARACLINICAL`, `DIRECT`...) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `clinical-service` (Module 3B):* `MedicalHistoryService`, `MedicalHistoryEntry`, `PetVisitRepository`, `VisitResponse`.
- *Module dùng chung (`common-library` — Module 7):* `OutboxWriter`, `IdempotentConsumer`.
- *Chéo Microservice khác:* `auth-service` (qua `AuthClient` và sự kiện `UserProfileUpdatedEvent`); phát `PetUpdatedEvent`.

---

#### Module 3B: Đợt khám, Sinh hiệu, Bệnh án & Đơn thuốc (`Visit, Medical Record & Prescription`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `VisitController` | Presentation (Controller) | Class | API tiếp đón check-in, phân công bác sĩ, bắt đầu khám, ghi sinh hiệu, cập nhật bệnh án, chỉ định dịch vụ, chốt/hủy ca |
| 2 | `PrescriptionController` | Presentation (Controller) | Class | API kê đơn, sửa đơn và xem đơn thuốc của đợt khám |
| 3 | `CheckInRequest`, `AssignDoctorRequest`, `StartExamRequest`, `CloseVisitRequest`, `ReasonRequest` | Presentation (DTO / Record) | Record | Request thao tác vòng đời đợt khám |
| 4 | `VitalSignsRequest`, `VitalSignResponse` | Presentation (DTO / Record) | Record | Request/Response đo sinh hiệu |
| 5 | `UpdateMedicalRecordRequest`, `MedicalRecordResponse` | Presentation (DTO / Record) | Record | Request/Response hồ sơ bệnh án |
| 6 | `OrderServicesRequest`, `ParaclinicalOrderRequest`, `ServiceOrderItem` | Presentation (DTO / Record) | Record | Request chỉ định dịch vụ & cận lâm sàng |
| 7 | `VisitResponse`, `VisitSummaryResponse`, `VisitHistoryResponse`, `MedicalHistoryEntry` | Presentation (DTO / Record) | Record | Response chi tiết đợt khám, lịch sử trạng thái & lịch sử bệnh án |
| 8 | `PrescriptionRequest`, `PrescriptionItemRequest`, `PrescriptionResponse`, `PrescriptionItemResponse`, `PrescriptionSummary` | Presentation (DTO / Record) | Record | Request/Response đơn thuốc & chi tiết thuốc kê |
| 9 | `AppointmentSummaryResponse`, `MedicineInfo`, `MedicineInvoiceStatus` | Presentation (DTO / Record) | Record | DTO dữ liệu nhận từ Feign Client (`Appointment`, `Medicine`) |
| 10 | `VisitService` / `VisitServiceImpl` | Business (Service) | Interface / Class | Luồng nghiệp vụ trung tâm quản lý đợt khám & bệnh án |
| 11 | `PrescriptionService` / `PrescriptionServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ kê đơn thuốc, kiểm tra dị ứng & phát `PrescriptionCreatedEvent` |
| 12 | `MedicalHistoryService` / `MedicalHistoryServiceImpl` | Business (Service) | Interface / Class | Tổng hợp lịch sử bệnh án phân trang theo thú cưng |
| 13 | `AppointmentClient` | Integration (Client / Event) | Interface | OpenFeign gọi `appointment-service` kiểm tra lịch hẹn khi check-in |
| 14 | `MedicineClient`, `MedicineInvoiceClient` | Integration (Client / Event) | Interface | OpenFeign gọi `billing-pharmacy-service` kiểm tra thuốc/dị ứng & trạng thái hóa đơn thuốc |
| 15 | `UserStatusChangedListener` | Integration (Client / Event) | Class | Gỡ phân công Bác sĩ khỏi ca `WAITING` nếu tài khoản bị khóa |
| 16 | `PetVisitRepository`, `VitalSignRepository`, `MedicalRecordRepository`, `PetVisitStatusHistoryRepository`, `PrescriptionRepository` | Data Access (Repository) | Interface | Truy vấn nhóm thực thể đợt khám, sinh hiệu, bệnh án, đơn thuốc |
| 17 | `PetVisit` | Domain (Entity) | Entity | Thực thể đợt khám (hành chính & máy trạng thái) |
| 18 | `VitalSign` | Domain (Entity) | Entity | Lượt đo sinh hiệu / tiền trạm |
| 19 | `MedicalRecord` | Domain (Entity) | Entity | Hồ sơ bệnh án chuyên môn (1–0..1 Shared PK `visit_id`) |
| 20 | `PetVisitStatusHistory` | Domain (Entity) | Entity | Lịch sử chuyển trạng thái đợt khám |
| 21 | `Prescription` | Domain (Entity) | Entity | Đơn thuốc chuyên môn (Aggregate Root của `PrescriptionItem`) |
| 22 | `PrescriptionItem` | Domain (Entity) | Entity | Chi tiết từng dòng thuốc được Bác sĩ kê |
| 23 | `VisitStatus` | Domain (Enum) | Enum | Trạng thái đợt khám (`WAITING`, `IN_PROGRESS`, `WAITING_RESULTS`, `RESULTS_READY`, `WAITING_PAYMENT`, `COMPLETED`, `CANCELLED`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `clinical-service`:*
  - Từ Module 3A: `Pet`, `PetRepository`, `ClinicService`, `ClinicServiceRepository`, `AuthClient`, `UserSummaryResponse`.
  - Từ Module 3C: `VisitServiceDetail`, `VisitServiceDetailRepository`, `ServiceInvoice`.
  - Từ Module 3D: `DoctorQueueService`, `QueueBoardResponse`, `QueueCoordinator`.
- *Module dùng chung (`common-library` — Module 7):* `OutboxWriter`, `IdempotentConsumer`.
- *Chéo Microservice khác:* `appointment-service` (`AppointmentClient`), `billing-pharmacy-service` (`MedicineClient`, `MedicineInvoiceClient`), `auth-service` (`AuthClient`).

---

#### Module 3C: Cận lâm sàng & Hóa đơn Dịch vụ (`Paraclinic & Service Billing`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `ParaclinicController` | Presentation (Controller) | Class | API hàng chờ XN/CĐHA, tiếp nhận mẫu, nhập kết quả XN/CĐHA, hủy dịch vụ |
| 2 | `FileController` | Presentation (Controller) | Class | API tải tệp ảnh CĐHA qua URL có chữ ký tạm |
| 3 | `ServiceInvoiceController` | Presentation (Controller) | Class | API xem bảng kê hóa đơn dịch vụ, áp giảm giá, xác nhận thu tiền |
| 4 | `LabResultRequest`, `LabResultItemRequest`, `LabResultResponse` | Presentation (DTO / Record) | Record | Request/Response kết quả các chỉ số xét nghiệm |
| 5 | `ImagingResultResponse`, `AttachmentResponse` | Presentation (DTO / Record) | Record | Response kết quả CĐHA và tệp ảnh đính kèm |
| 6 | `CancelServiceRequest`, `OptionalReasonRequest`, `ServiceDetailResponse`, `QueueItemResponse` | Presentation (DTO / Record) | Record | Request/Response thao tác trên chỉ định dịch vụ & hàng đợi CLS |
| 7 | `ConfirmPaymentRequest`, `DiscountRequest`, `ServiceInvoiceResponse`, `InvoiceStatementResponse`, `TicketInfo` | Presentation (DTO / Record) | Record | Request/Response thu ngân hóa đơn dịch vụ |
| 8 | `ParaclinicService` / `ParaclinicServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ thực hiện XN/CĐHA, đánh giá ngưỡng và trả kết quả |
| 9 | `ServiceInvoiceService` / `ServiceInvoiceServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ giảm giá, thu tiền hóa đơn dịch vụ & phát `ServiceInvoicePaidEvent` |
| 10 | `ImagingStorage` | Business (Service) | Interface / Class | Lưu trữ & đọc tệp ảnh CĐHA trên kho lưu trữ |
| 11 | `FileUrlSigner` | Business (Service) | Class | Sinh và xác thực URL có chữ ký tạm (hết hạn sau 1 giờ) để tải ảnh CĐHA |
| 12 | `VisitServiceDetailRepository`, `VisitServiceDetailHistoryRepository`, `LabTestResultRepository`, `ImagingResultRepository`, `ImagingAttachmentRepository`, `ServiceInvoiceRepository` | Data Access (Repository) | Interface | Truy vấn chỉ định dịch vụ, kết quả CLS, ảnh đính kèm và hóa đơn dịch vụ |
| 13 | `VisitServiceDetail` | Domain (Entity) | Entity | Dòng chỉ định dịch vụ trong đợt khám |
| 14 | `VisitServiceDetailHistory` | Domain (Entity) | Entity | Lịch sử tiến độ thực hiện dịch vụ |
| 15 | `LabTestResult` | Domain (Entity) | Entity | Kết quả từng chỉ số xét nghiệm kèm ngưỡng snapshot |
| 16 | `ImagingResult` | Domain (Entity) | Entity | Kết quả mô tả & kết luận CĐHA (1–0..1) |
| 17 | `ImagingAttachment` | Domain (Entity) | Entity | Siêu dữ liệu tệp ảnh CĐHA đính kèm |
| 18 | `ServiceInvoice` | Domain (Entity) | Entity | Hóa đơn dịch vụ riêng lẻ (1–1 với `VisitServiceDetail`) |
| 19 | `ServiceDetailStatus` | Domain (Enum) | Enum | Trạng thái chỉ định (`PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) |
| 20 | `ServiceDetailAction` | Domain (Enum) | Enum | Hành động tiến độ (`ORDERED`, `START_PROCESSING`, `SAMPLE_COLLECTED`, `COMPLETED`, `CANCELLED`) |
| 21 | `PaymentStatus` | Domain (Enum) | Enum | Trạng thái thanh toán (`PENDING`, `PAID`, `CANCELLED`, `REFUNDED`) |
| 22 | `LabEvaluation` | Domain (Enum) | Enum | Đánh giá kết quả XN (`LOW`, `NORMAL`, `HIGH`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `clinical-service`:*
  - Từ Module 3A: `ClinicService`, `LabTestItem`, `LabTestItemRepository`, `LabTestItemResponse`, `ServiceLabTestItemRepository`, `LabTestReferenceRangeRepository`, `ReferenceRangeResponse`.
  - Từ Module 3B: `PetVisit`, `PetVisitRepository`, `VisitResponse`, `ReasonRequest`.
  - Từ Module 3D: `QueueCoordinator`, `QueueRedisRepository`.
- *Module dùng chung (`common-library` — Module 7):* `OutboxWriter`.
- *Chéo Microservice khác:* Phát sự kiện `ServiceInvoicePaidEvent`, `ServiceInvoiceRefundedEvent`, `ParaclinicalResultsReadyEvent` qua RabbitMQ.

---

#### Module 3D: Hàng đợi Thời gian thực (`Queue — Redis & History`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `QueueTicketController` | Presentation (Controller) | Class | API bảng hiển thị hàng đợi, gọi loa, bắt đầu phục vụ, chuyển bác sĩ, dựng lại hàng đợi |
| 2 | `DoctorController` | Presentation (Controller) | Class | API xem trạng thái rảnh/bận và danh sách ca của Bác sĩ |
| 3 | `QueueTicketResponse`, `QueueBoardResponse`, `DoctorQueueResponse`, `DoctorStatusResponse` | Presentation (DTO / Record) | Record | Response phiếu hàng đợi, bảng chờ bác sĩ & trạng thái bác sĩ |
| 4 | `TicketView`, `IssueTicketRequest`, `IssuedTicket`, `CallResult`, `QueueOutcome` | Presentation (DTO / Record) | Record | Các Record dữ liệu nội bộ trao đổi với Redis Lua scripts |
| 5 | `QueueTicketService` / `QueueTicketServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ phát, gọi, phục vụ và hủy phiếu xếp hàng |
| 6 | `DoctorQueueService` / `DoctorQueueServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ hàng đợi theo từng phòng Bác sĩ |
| 7 | `DoctorStatusService` / `DoctorStatusServiceImpl` | Business (Service) | Interface / Class | Theo dõi trạng thái rảnh/bận (`BUSY`/`AVAILABLE`) của Bác sĩ |
| 8 | `DoctorAvailabilityService` | Business (Service) | Class | Kiểm tra tải và khả năng nhận ca của Bác sĩ |
| 9 | `QueueCoordinator` | Business (Service) | Class | Điều phối phát/kết thúc phiếu đồng bộ giữa Redis và MySQL |
| 10 | `QueueRebuildService` | Business (Service) | Class | Dựng lại dữ liệu hàng đợi Redis từ MySQL khi Redis mất dữ liệu |
| 11 | `QueueIssuerListener` | Integration (Client / Event) | Class | Lắng nghe sự kiện nội bộ sau commit để tự động phát phiếu lên Redis |
| 12 | `QueueRedisRepository` | Data Access (Repository) | Class | Thực thi 6 Lua script nguyên tử trên Redis 7 |
| 13 | `QueueTicketHistoryRepository` | Data Access (Repository) | Interface | Lưu trữ lịch sử phiếu xếp hàng đã kết thúc vào MySQL |
| 14 | `QueueTicketHistory` | Domain (Entity) | Entity | Lịch sử phiếu xếp hàng `DONE`/`CANCELLED` kèm `detailIds` |
| 15 | `QueueType` | Domain (Enum) | Enum | Loại hàng đợi (`DOCTOR`, `LABORATORY`, `IMAGING`) |
| 16 | `TicketStatus` | Domain (Enum) | Enum | Trạng thái phiếu (`WAITING`, `IN_SERVICE`, `DONE`, `CANCELLED`) |
| 17 | `DoctorStatus` | Domain (Enum) | Enum | Trạng thái bác sĩ (`AVAILABLE`, `BUSY`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `clinical-service`:*
  - Từ Module 3A: `AuthClient`, `UserSummaryResponse`.
  - Từ Module 3B: `PetVisit`, `PetVisitRepository`, `VisitService`, `VisitResponse`.
  - Từ Module 3C: `VisitServiceDetail`, `VisitServiceDetailRepository`.
- *Module dùng chung (`common-library` — Module 7):* `IdempotentConsumer`.
- *Chéo Microservice khác:* `auth-service` (qua `AuthClient` lấy danh sách Bác sĩ hoạt động).

---

### 2.4. `billing-pharmacy-service` (`pet_clinic_billing_pharmacy_db`) — 2 Module

#### Module 4A: Danh mục Thuốc, Giá bán & Kho dược (`Medicine & Inventory`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `MedicineController` | Presentation (Controller) | Class | API quản lý nhóm thuốc, thuốc, hoạt chất, đổi giá, nhập kho, kiểm kê, xem nhật ký kho |
| 2 | `MedicineCategoryRequest`, `MedicineCategoryResponse` | Presentation (DTO / Record) | Record | Request/Response nhóm thuốc |
| 3 | `MedicineRequest`, `UpdateMedicineRequest`, `MedicineResponse` | Presentation (DTO / Record) | Record | Request/Response danh mục thuốc |
| 4 | `IngredientInput`, `IngredientResponse` | Presentation (DTO / Record) | Record | Request/Response thành phần hoạt chất |
| 5 | `ChangePriceRequest`, `MedicinePriceResponse` | Presentation (DTO / Record) | Record | Request/Response lịch sử giá bán thuốc |
| 6 | `InventoryImportRequest`, `InventoryAdjustRequest`, `InventoryTransactionResponse` | Presentation (DTO / Record) | Record | Request/Response nhập kho, kiểm kê & sổ cái kho |
| 7 | `MedicineService` / `MedicineServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ quản lý thuốc, giá bán & biến động tồn kho |
| 8 | `MedicinePriceBook` | Business (Service) | Class | Tra cứu giá bán thuốc hiệu lực theo thời điểm & đóng/mở lịch sử giá |
| 9 | `MedicineCategoryRepository`, `MedicineRepository`, `MedicinePriceRepository`, `MedicineStockRepository`, `InventoryTransactionRepository` | Data Access (Repository) | Interface | Truy vấn thuốc, giá, tồn kho nguyên tử và nhật ký kho |
| 10 | `MedicineCategory` | Domain (Entity) | Entity | Danh mục nhóm thuốc (`ANTIBIOTIC`, `VACCINE`...) |
| 11 | `Medicine` | Domain (Entity) | Entity | Thông tin thuốc & quy cách |
| 12 | `MedicineIngredient` | Domain (Entity) | Entity | Thành phần hoạt chất cấu thành thuốc |
| 13 | `MedicinePrice` | Domain (Entity) | Entity | Lịch sử giá bán thuốc theo thời gian hiệu lực |
| 14 | `MedicineStock` | Domain (Entity) | Entity | Tồn kho hiện tại (1–1 Shared PK `medicine_id`) |
| 15 | `InventoryTransaction` | Domain (Entity) | Entity | Sổ cái nhật ký biến động kho (append-only) |
| 16 | `InventoryTransactionType` | Domain (Enum) | Enum | Loại giao dịch kho (`IMPORT`, `EXPORT_SALE`, `ADJUSTMENT`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `billing-pharmacy-service` (Module 4B):* `MedicineInvoice` *(được `InventoryTransaction` tham chiếu `medicineInvoiceId`)*.
- *Module dùng chung (`common-library` — Module 7):* `OutboxWriter`.
- *Chéo Microservice khác:* Phát sự kiện `MedicineLowStockEvent` qua RabbitMQ khi tồn kho chạm ngưỡng cảnh báo.

---

#### Module 4B: Hóa đơn Thuốc & Thanh toán (`Medicine Billing`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `MedicineInvoiceController` | Presentation (Controller) | Class | API xem hóa đơn thuốc nháp, sửa số lượng/giảm giá, thu tiền & hủy hóa đơn (mua ngoài) |
| 2 | `MedicineInvoiceRequest` | Presentation (DTO / Record) | Record | Dữ liệu cập nhật số lượng mua thực tế & giảm giá |
| 3 | `MedicineInvoiceResponse` | Presentation (DTO / Record) | Record | Chi tiết hóa đơn thuốc kèm thành tiền, VAT, phải trả |
| 4 | `MedicineInvoiceItemResponse` | Presentation (DTO / Record) | Record | Chi tiết từng dòng thuốc trên hóa đơn |
| 5 | `MedicineInvoiceStatusResponse` | Presentation (DTO / Record) | Record | Trạng thái thanh toán hóa đơn thuốc (trả cho `clinical-service`) |
| 6 | `MedicineInvoiceService` / `MedicineInvoiceServiceImpl` | Business (Service) | Interface / Class | Nghiệp vụ tạo nháp từ đơn thuốc, thu tiền + trừ kho nguyên tử, hủy hóa đơn |
| 7 | `PrescriptionCreatedListener` | Integration (Client / Event) | Class | Lắng nghe `PrescriptionCreatedEvent` từ `clinical-service` để sinh hóa đơn thuốc nháp |
| 8 | `MedicineInvoiceRepository` | Data Access (Repository) | Interface | Truy vấn `MedicineInvoice` kèm dòng thuốc |
| 9 | `MedicineInvoice` | Domain (Entity) | Entity | Hóa đơn thuốc (Aggregate Root của `MedicineInvoiceItem`) |
| 10 | `MedicineInvoiceItem` | Domain (Entity) | Entity | Dòng thuốc bán trên hóa đơn |
| 11 | `PaymentStatus` | Domain (Enum) | Enum | Trạng thái hóa đơn (`PENDING`, `PAID`, `CANCELLED`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `billing-pharmacy-service` (Module 4A):* `Medicine`, `MedicineRepository`, `MedicineStock`, `MedicineStockRepository`, `MedicinePriceBook`, `InventoryTransaction`, `InventoryTransactionRepository`.
- *Module dùng chung (`common-library` — Module 7):* `OutboxWriter`, `IdempotentConsumer`.
- *Chéo Microservice khác:* Nhận `PrescriptionCreatedEvent` từ `clinical-service`; phát `MedicineInvoicePaidEvent` sang `reporting-service`.

---

### 2.5. `reporting-service` (`pet_clinic_reporting_db`) — 1 Module

#### Module 5: Báo cáo & Thống kê CQRS (`Reporting`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `ReportController` | Presentation (Controller) | Class | API báo cáo doanh thu theo ngày/nhóm, lượt khám, hiệu suất bác sĩ |
| 2 | `ReportAdminController` | Presentation (Controller) | Class | API quản trị dựng lại (rebuild) dữ liệu báo cáo từ Outbox |
| 3 | `RevenueDailyResponse`, `RevenueByCategoryResponse` | Presentation (DTO / Record) | Record | Response báo cáo doanh thu theo ngày & theo nhóm |
| 4 | `VisitSummaryResponse`, `DoctorPerformanceResponse`, `RebuildResponse` | Presentation (DTO / Record) | Record | Response thống kê ca khám, hiệu suất bác sĩ & kết quả rebuild |
| 5 | `DoctorLoadRow`, `StatusCount` | Presentation (DTO / Record) | Record | Projection Record truy vấn tổng hợp từ Repository |
| 6 | `ReportQueryService` | Business (Service) | Class | Truy vấn báo cáo 1-query trên Read Model |
| 7 | `ReportingProjectionService` | Business (Service) | Class | Ghi & cộng dồn các bảng Fact / Summary |
| 8 | `ReportRebuildService` | Business (Service) | Class | Xóa và dựng lại toàn bộ Read Model từ các sự kiện gốc |
| 9 | `ReportingEventProcessor` | Business (Service) | Class | Xử lý idempotent từng loại sự kiện miền cập nhật báo cáo |
| 10 | `ReportingListeners` | Integration (Client / Event) | Class | Lắng nghe 8 loại sự kiện RabbitMQ từ `auth`, `clinical`, `billing-pharmacy` |
| 11 | `VisitFactRepository`, `RevenueFactRepository`, `DailyRevenueSummaryRepository`, `DoctorDailyPerformanceRepository` | Data Access (Repository) | Interface | Truy vấn & upsert 4 bảng Read Model |
| 12 | `VisitFact` | Domain (Entity) | Entity | Bảng phẳng thống kê từng đợt khám |
| 13 | `RevenueFact` | Domain (Entity) | Entity | Bảng phẳng từng dòng doanh thu thu/hoàn |
| 14 | `DailyRevenueSummary` | Domain (Entity) | Entity | Bảng tổng hợp doanh thu theo ngày / loại / nhóm |
| 15 | `DoctorDailyPerformance` | Domain (Entity) | Entity | Bảng tổng hợp hiệu suất Bác sĩ theo ngày |
| 16 | `RevenueType` | Domain (Enum) | Enum | Nguồn doanh thu (`SERVICE`, `MEDICINE`) |
| 17 | `RevenueEntryType` | Domain (Enum) | Enum | Loại bút toán (`SALE`, `REFUND`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `reporting-service`:* Không có.
- *Module dùng chung (`common-library` — Module 7):* `IdempotentConsumer`.
- *Chéo Microservice khác:* Lắng nghe sự kiện từ `auth-service`, `clinical-service`, `billing-pharmacy-service` qua `ReportingListeners`.

---

### 2.6. `notification-service` (Stateless — WebSocket & Email) — 1 Module

#### Module 6: Thông báo Thời gian thực & Email (`Notification`)

**Các class thuộc Module (vẽ đầy đủ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `NotificationController` | Presentation (Controller) | Class | API lấy danh sách thông báo gần đây của người dùng |
| 2 | `UserSummary`, `VisitSummary` | Presentation (DTO / Record) | Record | Record dữ liệu tóm tắt người dùng/đợt khám nhận từ Feign |
| 3 | `NotificationMessage` | Presentation (DTO / Record) | Record | Payload thông báo đẩy qua WebSocket STOMP |
| 4 | `NotificationDispatcher` | Business (Service) | Class | Phân phối thông báo real-time tới đúng topic/user WebSocket |
| 5 | `NotificationHistory` | Business (Service) | Class | Bộ nhớ đệm lịch sử thông báo gần nhất trong RAM |
| 6 | `EmailService` | Business (Service) | Class | Gửi email thông báo cho chủ nuôi / quản trị viên |
| 7 | `JwtTokenVerifier` | Business (Service) | Class | Xác thực JWT khi thiết lập kết nối WebSocket |
| 8 | `StompAuthChannelInterceptor` | Business (Service) | Class | Chặn & gắn Principal xác thực cho phiên STOMP |
| 9 | `NotificationEventListener` | Integration (Client / Event) | Class | Lắng nghe sự kiện RabbitMQ từ các service để kích hoạt gửi thông báo |
| 10 | `AuthClient`, `ClinicalClient` | Integration (Client / Event) | Interface | OpenFeign tra cứu email/tên người dùng và thông tin ca khám |
| 11 | `NotificationType` | Domain (Enum) | Enum | Phân loại thông báo (`APPOINTMENT_*`, `LOW_STOCK`, `RESULTS_READY`...) |
| 12 | `Severity` | Domain (Enum) | Enum | Mức độ ưu tiên/cảnh báo thông báo (`INFO`, `WARNING`, `URGENT`...) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- *Cùng `notification-service`:* Không có.
- *Chéo Microservice khác:* `auth-service` (`AuthClient`), `clinical-service` (`ClinicalClient`), và lắng nghe sự kiện RabbitMQ từ `appointment-service`, `clinical-service`, `billing-pharmacy-service`.

---

### 2.7. `common-library` (Module dùng chung — Transactional Outbox & Idempotent Consumer) — 1 Module

#### Module 7: Outbox & Idempotent Event (`Outbox & Idempotency`)

**Các class thuộc Module (vẽ đầy đủ — vẽ riêng 1 Class Diagram gọn, không nhồi vào 11 module nghiệp vụ):**

| STT | Tên Class / Interface / Record / Enum | Tầng kiến trúc | Loại | Vai trò |
|---|---|---|---|---|
| 1 | `InternalOutboxController` | Presentation (Controller) | Class | API nội bộ cho phép `reporting-service` đọc lại sự kiện từ Outbox khi rebuild |
| 2 | `OutboxReplayItem` | Presentation (DTO / Record) | Record | Dữ liệu từng sự kiện Outbox trả về khi replay |
| 3 | `DomainEvent` | Presentation (DTO / Record) | Interface | Hợp đồng chung cho mọi sự kiện miền (`eventId`, `routingKey`, `occurredAt`) |
| 4 | `OutboxWriter` | Business (Service) | Class | Ghi sự kiện vào bảng `outbox_events` trong cùng giao dịch MySQL với nghiệp vụ |
| 5 | `OutboxRelay` | Business (Service) | Class | Tác vụ quét `outbox_events` trạng thái `PENDING` và đẩy lên RabbitMQ có retry/backoff |
| 6 | `IdempotentConsumer` | Business (Service) | Class | Chặn xử lý trùng sự kiện bằng cách kiểm tra & ghi `processed_events` trong cùng giao dịch |
| 7 | `DomainEventRabbitPublisher` | Integration (Client / Event) | Class | Gửi payload sự kiện JSON lên Topic Exchange của RabbitMQ |
| 8 | `OutboxEventRepository` | Data Access (Repository) | Interface | Truy vấn và cập nhật trạng thái `OutboxEvent` |
| 9 | `ProcessedEventRepository` | Data Access (Repository) | Interface | Kiểm tra tồn tại và lưu `ProcessedEvent` |
| 10 | `OutboxEvent` | Domain (Entity) | Entity | Bản ghi sự kiện chờ phát / đã phát (`outbox_events`) |
| 11 | `ProcessedEvent` | Domain (Entity) | Entity | Bản ghi dấu vết sự kiện đã xử lý (`processed_events`) |
| 12 | `OutboxStatus` | Domain (Enum) | Enum | Trạng thái phát sự kiện (`PENDING`, `PUBLISHED`, `FAILED`) |

**Các class bên ngoài Module gọi vào (vẽ hộp gọn chỉ hiện tên lớp):**
- Không cần vẽ thêm vào sơ đồ này (các Microservice nghiệp vụ tự nhúng Module 7 qua thư viện `common-library`).

---

## 3. Bảng tổng hợp số lượng Class theo từng Module

| STT | Service | Module | Controller | DTO / Record | Service | Client / Listener | Repository | Entity | Enum | Tổng Class trong Module |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `auth-service` | 1A — Auth & Security | 1 | 8 | 4 | 0 | 1 | 1 | 2 | **17** |
| 2 | `auth-service` | 1B — User, Staff & RBAC | 4 | 11 | 4 | 0 | 6 | 7 | 4 | **36** |
| 3 | `appointment-service` | 2 — Appointment | 1 | 11 | 5 | 4 | 2 | 2 | 2 | **27** |
| 4 | `clinical-service` | 3A — Catalog & Pet | 2 | 19 | 5 | 2 | 8 | 8 | 2 | **46** |
| 5 | `clinical-service` | 3B — Visit, MR & Prescription | 2 | 22 | 6 | 4 | 5 | 6 | 1 | **46** |
| 6 | `clinical-service` | 3C — Paraclinic & Service Billing | 3 | 14 | 6 | 0 | 6 | 6 | 4 | **39** |
| 7 | `clinical-service` | 3D — Queue (Redis & History) | 2 | 9 | 9 | 1 | 2 | 1 | 3 | **27** |
| 8 | `billing-pharmacy-service` | 4A — Medicine & Inventory | 1 | 12 | 3 | 0 | 5 | 6 | 1 | **28** |
| 9 | `billing-pharmacy-service` | 4B — Medicine Billing | 1 | 4 | 2 | 1 | 1 | 2 | 1 | **12** |
| 10 | `reporting-service` | 5 — Reporting (CQRS) | 2 | 7 | 4 | 1 | 4 | 4 | 2 | **24** |
| 11 | `notification-service` | 6 — Notification | 1 | 3 | 5 | 3 | 0 | 0 | 2 | **14** |
| 12 | `common-library` | 7 — Outbox & Idempotency | 1 | 2 | 3 | 1 | 2 | 2 | 1 | **12** |
| — | **TỔNG CỘNG** | **12 Modules / 6 Services + Common** | **21** | **122** | **56** | **17** | **42** | **45** | **25** | **328** |

> **Mẹo bố cục khi vẽ có kèm DTO/Record:** Với các module có nhiều DTO (như 3A, 3B, 3C), hãy xếp các hộp **DTO/Record thành 1 cụm gọn bên phải tầng Controller/Service** và chỉ nối nét đứt `..>` từ Controller (hoặc nhóm theo Request/Response) để trục chính `Controller → Service → Repository → Entity → Enum` luôn thẳng và dễ đọc.
