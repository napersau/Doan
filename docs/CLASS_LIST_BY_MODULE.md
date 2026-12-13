# DANH SÁCH CLASS THEO MODULE (ĐÃ LỌC GỌN CHO CLASS DIAGRAM)

> **Quy tắc lọc áp dụng:**
> - **Giữ:** `Controller`, `*Request` / `*Response` DTO, `Service` (interface + impl), `Repository`, `Entity` (đủ thuộc tính & phương thức), `Feign Client` / `Event Listener` cốt lõi, và `Enum` gắn trực tiếp với `Entity` (chỉ nối Enum với Entity sở hữu nó).
> - **Bỏ:** `Record` nội bộ / projection / nested input, `Helper` / `Assembler` / `Mapper` / `PriceBook` / `Storage` / `Signer`, và `Enum` không gắn Entity.
> - **Class bên ngoài có nối tới (chỉ giữ chiều ĐI RA – Outgoing):** Chỉ liệt kê các lớp thuộc module khác mà module hiện tại trực tiếp gọi hoặc phụ thuộc; không vẽ ngược các lớp của module khác gọi vào (chiều đó đã được thể hiện ở sơ đồ của module gọi tới).

---

## 1. `auth-service`

### Module 1A: Auth & Security
**Class trong module:**
- `AuthController`
- `LoginRequest`, `RegisterRequest`, `RefreshTokenRequest`, `LogoutRequest`, `ChangePasswordRequest`, `UpdateProfileRequest`, `AuthResponse`, `TokenRefreshResponse`
- `AuthService`, `AuthServiceImpl`, `JwtTokenProvider`, `LoginAttemptService`
- `RefreshTokenRepository`
- `RefreshToken`
- `UserStatus`, `RoleCode`

**Class bên ngoài có nối tới (chiều đi ra):**
- `UserService`, `UserRepository`, `User`, `UserRole`, `Role`, `UserResponse`

---

### Module 1B: User, Staff & RBAC
**Class trong module:**
- `UserController`, `AccountController`, `StaffController`, `RoleController`, `InternalUserController`
- `CreateUserRequest`, `ResetPasswordRequest`, `SetRolesRequest`, `UpdateUserProfileRequest`, `CreateStaffRequest`, `UpdateStaffRequest`, `VetProfileRequest`, `UserResponse`, `UserSummaryResponse`, `StaffResponse`, `RoleResponse`
- `UserService`, `UserServiceImpl`, `StaffService`, `StaffServiceImpl`
- `UserRepository`, `RoleRepository`, `UserProfileRepository`, `StaffProfileRepository`, `VeterinarianProfileRepository`, `PetOwnerProfileRepository`
- `User`, `Role`, `UserRole`, `UserProfile`, `StaffProfile`, `VeterinarianProfile`, `PetOwnerProfile`
- `Gender`, `EmploymentType`, `RegisteredChannel`, `ContactChannel`

**Class bên ngoài có nối tới (chiều đi ra):**
- `RefreshTokenRepository`, `UserStatus`, `RoleCode`, `OutboxWriter`

---

## 2. `appointment-service`

### Module 2: Appointment
**Class trong module:**
- `AppointmentController`, `InternalAppointmentController`
- `CreateAppointmentRequest`, `RescheduleAppointmentRequest`, `CancelAppointmentRequest`, `AppointmentResponse`, `AppointmentHistoryResponse`, `SlotAvailabilityResponse`, `AppointmentReportResponse`, `PetSummaryResponse`, `UserSummaryResponse`
- `AppointmentService`, `AppointmentServiceImpl`, `SlotService`, `AppointmentReportService`
- `AuthClient`, `PetClient`, `VisitCheckedInListener`, `SnapshotListeners`
- `AppointmentRepository`, `AppointmentStatusHistoryRepository`
- `Appointment`, `AppointmentStatusHistory`
- `AppointmentStatus`, `BookingChannel`

**Class bên ngoài có nối tới (chiều đi ra):**
- `InternalUserController`, `InternalClinicalController`, `OutboxWriter`, `IdempotentConsumer`

---

## 3. `clinical-service`

### Module 3A: Catalog & Pet
**Class trong module:**
- `CatalogController`, `PetController`, `InternalClinicalController`
- `SpeciesRequest`, `SpeciesResponse`, `ServiceCategoryRequest`, `ServiceCategoryResponse`, `CreateServiceRequest`, `UpdateServiceRequest`, `ServiceResponse`, `ChangePriceRequest`, `ServicePriceResponse`, `LabTestItemRequest`, `UpdateLabTestItemRequest`, `LabTestItemResponse`, `ServiceLabItemsRequest`, `ReferenceRangeRequest`, `ReferenceRangeResponse`, `CreatePetRequest`, `UpdatePetRequest`, `PetResponse`, `PetSummaryResponse`, `UserSummaryResponse`
- `CatalogService`, `CatalogServiceImpl`, `PetService`, `PetServiceImpl`
- `AuthClient`, `UserProfileUpdatedListener`
- `SpeciesRepository`, `ServiceCategoryRepository`, `ClinicServiceRepository`, `ServicePriceRepository`, `LabTestItemRepository`, `ServiceLabTestItemRepository`, `LabTestReferenceRangeRepository`, `PetRepository`
- `Species`, `ServiceCategory`, `ClinicService`, `ServicePrice`, `LabTestItem`, `ServiceLabTestItem`, `LabTestReferenceRange`, `Pet`
- `PetGender`

**Class bên ngoài có nối tới (chiều đi ra):**
- `InternalUserController`, `MedicalHistoryService`, `PetVisit`, `PetVisitRepository`, `OutboxWriter`, `IdempotentConsumer`

---

### Module 3B: Visit, Medical Record & Prescription
**Class trong module:**
- `VisitController`, `PrescriptionController`
- `CheckInRequest`, `AssignDoctorRequest`, `StartExamRequest`, `CloseVisitRequest`, `ReasonRequest`, `VitalSignsRequest`, `VitalSignResponse`, `UpdateMedicalRecordRequest`, `MedicalRecordResponse`, `OrderServicesRequest`, `ParaclinicalOrderRequest`, `VisitResponse`, `VisitSummaryResponse`, `VisitHistoryResponse`, `PrescriptionRequest`, `PrescriptionItemRequest`, `PrescriptionResponse`, `PrescriptionItemResponse`, `AppointmentSummaryResponse`
- `VisitService`, `VisitServiceImpl`, `PrescriptionService`, `PrescriptionServiceImpl`, `MedicalHistoryService`, `MedicalHistoryServiceImpl`
- `AppointmentClient`, `MedicineClient`, `MedicineInvoiceClient`, `UserStatusChangedListener`
- `PetVisitRepository`, `VitalSignRepository`, `MedicalRecordRepository`, `PetVisitStatusHistoryRepository`, `PrescriptionRepository`
- `PetVisit`, `VitalSign`, `MedicalRecord`, `PetVisitStatusHistory`, `Prescription`, `PrescriptionItem`
- `VisitStatus`

**Class bên ngoài có nối tới (chiều đi ra):**
- `InternalAppointmentController`, `InternalMedicineController`, `InternalMedicineInvoiceController`, `Pet`, `PetRepository`, `ClinicService`, `ClinicServiceRepository`, `AuthClient`, `UserSummaryResponse`, `VisitServiceDetail`, `VisitServiceDetailRepository`, `ServiceInvoice`, `QueueCoordinator`, `OutboxWriter`, `IdempotentConsumer`

---

### Module 3C: Paraclinic & Service Billing
**Class trong module:**
- `ParaclinicController`, `FileController`, `ServiceInvoiceController`
- `LabResultRequest`, `LabResultItemRequest`, `LabResultResponse`, `ImagingResultResponse`, `AttachmentResponse`, `CancelServiceRequest`, `OptionalReasonRequest`, `ServiceDetailResponse`, `QueueItemResponse`, `ConfirmPaymentRequest`, `DiscountRequest`, `ServiceInvoiceResponse`, `InvoiceStatementResponse`
- `ParaclinicService`, `ParaclinicServiceImpl`, `ServiceInvoiceService`, `ServiceInvoiceServiceImpl`
- `VisitServiceDetailRepository`, `VisitServiceDetailHistoryRepository`, `LabTestResultRepository`, `ImagingResultRepository`, `ImagingAttachmentRepository`, `ServiceInvoiceRepository`
- `VisitServiceDetail`, `VisitServiceDetailHistory`, `LabTestResult`, `ImagingResult`, `ImagingAttachment`, `ServiceInvoice`
- `ServiceDetailStatus`, `ServiceDetailAction`, `PaymentStatus`

**Class bên ngoài có nối tới (chiều đi ra):**
- `ClinicService`, `LabTestItem`, `LabTestItemRepository`, `ServiceLabTestItemRepository`, `LabTestReferenceRangeRepository`, `PetVisit`, `PetVisitRepository`, `ReasonRequest`, `QueueCoordinator`, `QueueRedisRepository`, `OutboxWriter`

---

### Module 3D: Queue (Redis & History)
**Class trong module:**
- `QueueTicketController`, `DoctorController`
- `QueueTicketResponse`, `QueueBoardResponse`, `DoctorQueueResponse`, `DoctorStatusResponse`
- `QueueTicketService`, `QueueTicketServiceImpl`, `DoctorQueueService`, `DoctorQueueServiceImpl`, `DoctorStatusService`, `DoctorStatusServiceImpl`, `DoctorAvailabilityService`, `QueueCoordinator`, `QueueRebuildService`
- `QueueIssuerListener`
- `QueueRedisRepository`, `QueueTicketHistoryRepository`
- `QueueTicketHistory`
- `QueueType`, `TicketStatus`

**Class bên ngoài có nối tới (chiều đi ra):**
- `InternalUserController`, `AuthClient`, `UserSummaryResponse`, `PetVisit`, `PetVisitRepository`, `VisitService`, `VisitResponse`, `VisitServiceDetail`, `VisitServiceDetailRepository`, `IdempotentConsumer`

---

## 4. `billing-pharmacy-service`

### Module 4A: Medicine & Inventory
**Class trong module:**
- `MedicineController`, `InternalMedicineController`
- `MedicineCategoryRequest`, `MedicineCategoryResponse`, `MedicineRequest`, `UpdateMedicineRequest`, `MedicineResponse`, `IngredientResponse`, `ChangePriceRequest`, `MedicinePriceResponse`, `InventoryImportRequest`, `InventoryAdjustRequest`, `InventoryTransactionResponse`
- `MedicineService`, `MedicineServiceImpl`
- `MedicineCategoryRepository`, `MedicineRepository`, `MedicinePriceRepository`, `MedicineStockRepository`, `InventoryTransactionRepository`
- `MedicineCategory`, `Medicine`, `MedicineIngredient`, `MedicinePrice`, `MedicineStock`, `InventoryTransaction`
- `InventoryTransactionType`

**Class bên ngoài có nối tới (chiều đi ra):**
- `OutboxWriter`

---

### Module 4B: Medicine Billing
**Class trong module:**
- `MedicineInvoiceController`, `InternalMedicineInvoiceController`
- `MedicineInvoiceRequest`, `MedicineInvoiceResponse`, `MedicineInvoiceItemResponse`, `MedicineInvoiceStatusResponse`
- `MedicineInvoiceService`, `MedicineInvoiceServiceImpl`
- `PrescriptionCreatedListener`
- `MedicineInvoiceRepository`
- `MedicineInvoice`, `MedicineInvoiceItem`
- `PaymentStatus`

**Class bên ngoài có nối tới (chiều đi ra):**
- `Medicine`, `MedicineRepository`, `MedicineStock`, `MedicineStockRepository`, `InventoryTransaction`, `InventoryTransactionRepository`, `OutboxWriter`, `IdempotentConsumer`

---

## 5. `reporting-service`

### Module 5: Reporting (CQRS)
**Class trong module:**
- `ReportController`, `ReportAdminController`
- `RevenueDailyResponse`, `RevenueByCategoryResponse`, `VisitSummaryResponse`, `DoctorPerformanceResponse`, `RebuildResponse`
- `ReportQueryService`, `ReportingProjectionService`, `ReportRebuildService`, `ReportingEventProcessor`
- `ReportingListeners`
- `VisitFactRepository`, `RevenueFactRepository`, `DailyRevenueSummaryRepository`, `DoctorDailyPerformanceRepository`
- `VisitFact`, `RevenueFact`, `DailyRevenueSummary`, `DoctorDailyPerformance`
- `RevenueType`, `RevenueEntryType`

**Class bên ngoài có nối tới (chiều đi ra):**
- `IdempotentConsumer`

---

## 6. `notification-service`

### Module 6: Notification
**Class trong module:**
- `NotificationController`
- `NotificationMessage`
- `NotificationDispatcher`, `NotificationHistory`, `EmailService`
- `NotificationEventListener`, `AuthClient`, `ClinicalClient`
- `NotificationType`, `Severity`

**Class bên ngoài có nối tới (chiều đi ra):**
- `InternalUserController`

---

## 7. `common-library`

### Module 7: Outbox & Idempotent Event
**Class trong module:**
- `InternalOutboxController`
- `OutboxWriter`, `OutboxRelay`, `IdempotentConsumer`
- `DomainEventRabbitPublisher`
- `OutboxEventRepository`, `ProcessedEventRepository`
- `OutboxEvent`, `ProcessedEvent`
- `OutboxStatus`

**Class bên ngoài có nối tới (chiều đi ra):**
- Không có
