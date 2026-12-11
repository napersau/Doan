# BÁO CÁO KIỂM TRA CHUẨN ĐẶT TÊN PHƯƠNG THỨC (METHOD NAMING AUDIT)

## 1. Năm tiêu chí kiểm tra & Đánh giá tổng quan

Quét toàn bộ phương thức `public` và phương thức `interface` trên **6 Microservices** (`auth-service`, `appointment-service`, `billing-pharmacy-service`, `clinical-service`, `reporting-service`, `notification-service`):

| STT | Tiêu chí | Mức độ đạt | Nhận xét chung |
|---|---|---|---|
| 1 | Sử dụng `lowerCamelCase` | **Đạt 100%** | Toàn bộ phương thức đều tuân thủ `lowerCamelCase`, không có `snake_case` hay viết hoa chữ đầu. |
| 2 | Bắt đầu bằng động từ / cụm động từ | **Chưa đồng đều (~75%)** | Các hàm ghi/xử lý (`create*`, `update*`, `delete*`, `cancel*`, `confirm*`, `submit*`, `changePrice`, `importStock`...) đạt chuẩn tốt; nhưng **nhiều hàm đọc (`GET`) ở Controller & Service đặt tên bằng danh từ** theo URL. |
| 3 | Thể hiện rõ hành động & mục đích | **Khá tốt** | Một số tên quá ngắn thiếu ngữ cảnh khi đứng độc lập trên Class Diagram (`me()`, `file()`, `board()`, `queue()`, `recent()`, `status()`). |
| 4 | Ngắn gọn nhưng đầy đủ ý nghĩa | **Tốt** | Độ dài tên phương thức gọn, không rườm rà. |
| 5 | Hạn chế viết tắt & từ mơ hồ | **Tốt** | Hầu như không lạm dụng viết tắt ở Controller/Service; chỉ có một vài tên viết tắt ngắn trong nội bộ `queue/` (`seq`, `dedupe`, `meta`). |

---

## 2. Danh sách các phương thức chưa đạt chuẩn theo từng Microservice

### 2.1. `auth-service`

| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `AuthController.java` | 64 | `me()` | Không bắt đầu bằng động từ; quá ngắn/mơ hồ | `getCurrentUser()` |
| `StaffController.java` | 61 | `doctors()` | Không bắt đầu bằng động từ | `getActiveDoctors()` |
| `InternalUserController.java` | 34 | `activeDoctorCount()` | Không bắt đầu bằng động từ | `countActiveDoctors()` |
| `InternalUserController.java` | 40 | `doctors()` | Không bắt đầu bằng động từ | `getActiveDoctors()` |
| `JwtTokenProvider.java` | 55 | `accessTokenTtlSeconds()` | Không bắt đầu bằng động từ | `getAccessTokenTtlSeconds()` |
| `UserEventPublisher.java` | 33 | `statusChanged()` | Không bắt đầu bằng động từ | `publishStatusChanged()` |
| `UserEventPublisher.java` | 40 | `profileUpdated()` | Không bắt đầu bằng động từ | `publishProfileUpdated()` |
| `UserRepository.java` | 61 | `touchLastLogin()` | Động từ `touch` hơi mơ hồ | `updateLastLoginAt()` |

---

### 2.2. `appointment-service`

| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `AppointmentController.java` | 49 | `slots()` | Không bắt đầu bằng động từ | `getAvailableSlots()` |
| `AppointmentController.java` | 96 | `history()` | Không bắt đầu bằng động từ | `getAppointmentHistory()` |
| `AppointmentController.java` | 126 | `noShow()` | Không bắt đầu bằng động từ | `markNoShow()` |
| `AppointmentController.java` | 133 | `report()` | Không bắt đầu bằng động từ | `getAppointmentReport()` |
| `AppointmentReportService.java` | 31 | `summary()` | Không bắt đầu bằng động từ; ngắn/mơ hồ | `getAppointmentSummary()` |
| `SlotLockService.java` | 99 | `slotLock()` | Không bắt đầu bằng động từ | `buildSlotLockKey()` |
| `SlotLockService.java` | 104 | `petDayLock()` | Không bắt đầu bằng động từ | `buildPetDayLockKey()` |

---

### 2.3. `billing-pharmacy-service`

| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `MedicineController.java` | 79 | `prices()` | Không bắt đầu bằng động từ | `getMedicinePrices()` |
| `MedicineController.java` | 107 | `transactions()` | Không bắt đầu bằng động từ | `getInventoryTransactions()` |
| `MedicineController.java` | 118 | `categories()` | Không bắt đầu bằng động từ | `getMedicineCategories()` |
| `MedicineService.java` / `Impl` | 31 / 208 | `prices()` | Không bắt đầu bằng động từ | `getMedicinePrices()` |
| `MedicineService.java` / `Impl` | 42 / 256 | `transactions()` | Không bắt đầu bằng động từ | `getInventoryTransactions()` |
| `MedicineService.java` / `Impl` | 44 / 268 | `categories()` | Không bắt đầu bằng động từ | `getMedicineCategories()` |
| `MedicineInvoiceController.java` | 37 | `byVisit()` | Không bắt đầu bằng động từ | `getInvoicesByVisit()` |
| `InternalMedicineInvoiceController.java` | 27 | `status()` | Không bắt đầu bằng động từ; quá ngắn | `getPrescriptionInvoiceStatus()` |
| `MedicineInvoiceService.java` / `Impl` | 45 / 181 | `statusOfPrescription()` | Không bắt đầu bằng động từ | `getPrescriptionInvoiceStatus()` |
| `MedicinePriceBook.java` | 34 | `current()` | Không bắt đầu bằng động từ; mơ hồ | `getCurrentPrice()` |

---

### 2.4. `clinical-service`

#### A. Nhóm Catalog & Pet
| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `CatalogController.java` | 167 | `serviceLabTestItems()` | Không bắt đầu bằng động từ | `getServiceLabTestItems()` |
| `ServicePriceBook.java` | 33 | `current()` | Không bắt đầu bằng động từ; mơ hồ | `getCurrentPrice()` |
| `PetController.java` | 79 | `medicalHistory()` | Không bắt đầu bằng động từ | `getMedicalHistory()` |
| `PetController.java` | 93 | `visits()` | Không bắt đầu bằng động từ | `getPetVisits()` |
| `InternalClinicalController.java` | 32 | `pet()` | Không bắt đầu bằng động từ; quá ngắn | `getPetSummary()` |

#### B. Nhóm Visit, Medical Record & Prescription
| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `VisitController.java` | 60 | `queue()` | Không bắt đầu bằng động từ; ngắn | `getDoctorQueueBoard()` |
| `VisitController.java` | 67 | `myQueue()` | Không bắt đầu bằng động từ | `getMyDoctorQueue()` |
| `VisitController.java` | 95 | `history()` | Không bắt đầu bằng động từ | `getVisitHistory()` |
| `VisitController.java` | 134 | `vitalSigns()` | Không bắt đầu bằng động từ | `getVitalSigns()` |
| `VisitController.java` | 141 | `medicalRecord()` | Không bắt đầu bằng động từ | `getMedicalRecord()` |
| `VisitController.java` | 152 | `paraclinicalOrders()` | Không bắt đầu bằng động từ | `orderParaclinicalServices()` |
| `VisitController.java` | 160 | `inRoomServices()` | Không bắt đầu bằng động từ | `orderInRoomServices()` |
| `VisitService.java` / `Impl` | 59 / 402 | `vitalSigns()` | Không bắt đầu bằng động từ | `getVitalSigns()` |
| `VisitService.java` / `Impl` | 114 / 741 | `myVisits()` | Không bắt đầu bằng động từ | `getMyVisits()` |
| `VisitService.java` / `Impl` | 119 / 751 | `summary()` | Không bắt đầu bằng động từ; mơ hồ | `getVisitSummary()` |
| `VisitService.java` / `Impl` | 122 / 758 | `summaries()` | Không bắt đầu bằng động từ | `getVisitSummaries()` |
| `InternalVisitController.java` | 29, 35 | `summary()`, `summaries()` | Không bắt đầu bằng động từ | `getVisitSummary()`, `getVisitSummaries()` |
| `MedicalHistoryService.java` / `Impl` | 14 / 68 | `history()` | Không bắt đầu bằng động từ | `getMedicalHistory()` |
| `PrescriptionService.java` / `Impl` | 27 / 265 | `summariesByVisit()` | Không bắt đầu bằng động từ | `getPrescriptionSummariesByVisit()` |
| `MedicineInvoiceClient.java` | 16 | `status()` | Không bắt đầu bằng động từ; ngắn | `getPrescriptionInvoiceStatus()` |

#### C. Nhóm Paraclinic & Service Billing
| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `ParaclinicController.java` | 36 | `labQueue()` | Không bắt đầu bằng động từ | `getLabQueue()` |
| `ParaclinicController.java` | 42 | `imagingQueue()` | Không bắt đầu bằng động từ | `getImagingQueue()` |
| `ParaclinicController.java` | 49 | `sampleCollected()` | Không bắt đầu bằng động từ | `markSampleCollected()` |
| `ParaclinicController.java` | 75 | `labForm()` | Không bắt đầu bằng động từ | `getLabTestForm()` |
| `ParaclinicController.java` | 92 | `labResults()` | Không bắt đầu bằng động từ | `getLabResults()` |
| `ParaclinicController.java` | 100 | `imagingResult()` | Không bắt đầu bằng động từ | `getImagingResult()` |
| `ParaclinicService.java` / `Impl` | 23 / 141 | `queue()` | Không bắt đầu bằng động từ | `getParaclinicalQueue()` |
| `ParaclinicService.java` / `Impl` | 26 / 251 | `sampleCollected()` | Không bắt đầu bằng động từ | `markSampleCollected()` |
| `ParaclinicService.java` / `Impl` | 32 / 331 | `labForm()` | Không bắt đầu bằng động từ | `getLabTestForm()` |
| `ParaclinicService.java` / `Impl` | 48 / 356 | `labResults()` | Không bắt đầu bằng động từ | `getLabResults()` |
| `FileController.java` | 37 | `file()` | Không bắt đầu bằng động từ; quá ngắn | `downloadImagingFile()` |
| `ServiceInvoiceController.java` | 37 | `statement()` | Không bắt đầu bằng động từ | `getInvoiceStatement()` |
| `ServiceInvoiceController.java` | 43 | `discount()` | Danh từ/động từ chưa rõ hành động | `applyDiscount()` |
| `ServiceInvoiceController.java` | 61 | `cashierPending()` | Không bắt đầu bằng động từ | `getPendingInvoices()` |
| `ServiceInvoiceController.java` | 69 | `withDebt()` | Không bắt đầu bằng động từ | `getVisitsWithDebt()` |
| `ServiceInvoiceService.java` / `Impl` | 18 / 81 | `statement()` | Không bắt đầu bằng động từ | `getInvoiceStatement()` |
| `ServiceInvoiceService.java` / `Impl` | 25 / 128 | `discount()` | Chưa rõ hành động | `applyDiscount()` |
| `ServiceInvoiceService.java` / `Impl` | 40 / 246 | `cashierPending()` | Không bắt đầu bằng động từ | `getPendingInvoices()` |
| `ServiceInvoiceService.java` / `Impl` | 43 / 276 | `visitsWithDebt()` | Không bắt đầu bằng động từ | `getVisitsWithDebt()` |

#### D. Nhóm Queue (Redis & History)
| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `DoctorController.java` | 28 | `board()` | Không bắt đầu bằng động từ; quá ngắn | `getDoctorStatusBoard()` |
| `DoctorController.java` | 35 | `myVisits()` | Không bắt đầu bằng động từ | `getMyVisits()` |
| `DoctorQueueService.java` / `Impl` | 18 / 66 | `board()` | Không bắt đầu bằng động từ | `getQueueBoard()` |
| `DoctorQueueService.java` / `Impl` | 21 / 118 | `myQueue()` | Không bắt đầu bằng động từ | `getMyQueue()` |
| `DoctorStatusService.java` / `Impl` | 19 / 35 | `statusOf()` | Không bắt đầu bằng động từ | `getDoctorStatus()` |
| `DoctorStatusService.java` / `Impl` | 22 / 41 | `board()` | Không bắt đầu bằng động từ | `getDoctorStatusBoard()` |
| `QueueCoordinator.java` | 62, 67 | `doctorKey()`, `roomKey()` | Không bắt đầu bằng động từ | `buildDoctorDedupeKey()`, `buildRoomDedupeKey()` |
| `QueueCoordinator.java` | 80, 85 | `activeDoctorTicket()`, `roomTicketOf()` | Không bắt đầu bằng động từ | `findActiveDoctorTicket()`, `findRoomTicket()` |
| `QueueKeys.java` | 26–68 | `day()`, `seq()`, `dedupe()`, `meta()`, `busy()`, `score()` | Không bắt đầu bằng động từ; viết tắt (`seq`, `dedupe`, `meta`) | `formatDay()`, `sequenceKey()`, `deduplicationKey()`, `metadataKey()`, `busyDoctorKey()`, `computeScore()` |
| `QueueRedisRepository.java` | 109, 119 | `seqExists()`, `metaPresent()` | Viết tắt (`seq`, `meta`); nên bắt đầu bằng `has*`/`is*` | `hasSequence()`, `isMetadataPresent()` |
| `QueueRedisRepository.java` | 134–165 | `waiting()`, `waitingCount()`, `ticket()`, `view()`, `waitingViews()`, `ticketsOf()` | Không bắt đầu bằng động từ | `getWaitingTicketIds()`, `countWaitingTickets()`, `getTicketFields()`, `getTicketView()`, `getWaitingTicketViews()`, `getTicketsByVisit()` |

---

### 2.5. `reporting-service`

| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `ReportController.java` | 34 | `revenueDaily()` | Không bắt đầu bằng động từ | `getDailyRevenue()` |
| `ReportController.java` | 43 | `revenueByCategory()` | Không bắt đầu bằng động từ | `getRevenueByCategory()` |
| `ReportController.java` | 52 | `doctorPerformance()` | Không bắt đầu bằng động từ | `getDoctorPerformance()` |
| `ReportController.java` | 60 | `visitSummary()` | Không bắt đầu bằng động từ | `getVisitSummary()` |
| `ReportQueryService.java` | 80 | `revenueDaily()` | Không bắt đầu bằng động từ | `getDailyRevenue()` |
| `ReportQueryService.java` | 105 | `revenueByCategory()` | Không bắt đầu bằng động từ | `getRevenueByCategory()` |
| `ReportQueryService.java` | 146 | `doctorPerformance()` | Không bắt đầu bằng động từ | `getDoctorPerformance()` |
| `ReportQueryService.java` | 168 | `visitSummary()` | Không bắt đầu bằng động từ | `getVisitSummary()` |

---

### 2.6. `notification-service`

| Class / File | Dòng | Method hiện tại | Tiêu chí chưa đạt | Gợi ý tên chuẩn |
|---|---|---|---|---|
| `NotificationController.java` | 32 | `recent()` | Không bắt đầu bằng động từ; quá ngắn | `getRecentNotifications()` |
| `NotificationHistory.java` | 45 | `recent()` | Không bắt đầu bằng động từ; quá ngắn | `getRecentNotifications()` |
| `NotificationDispatcher.java` | 28 | `toUser()` | Không bắt đầu bằng động từ | `sendToUser()` |
| `NotificationDispatcher.java` | 34 | `toRole()` | Không bắt đầu bằng động từ | `sendToRole()` |

---

## 3. Khuyến nghị áp dụng

1. **Khi vẽ Class Diagram:** Ưu tiên dùng cột **Gợi ý tên chuẩn** (`get*`, `mark*`, `apply*`, `send*`, `download*`, `count*`) để biểu đồ thỏa mãn 100% cả 5 tiêu chí đặt tên phương thức theo chuẩn OOP/UML.
2. **Khi chỉnh sửa mã nguồn (tùy chọn):** Vì các endpoint REST được định tuyến bằng `@GetMapping`/`@PostMapping` (không phụ thuộc tên hàm Java), việc đổi tên method ở tầng `Controller` **không ảnh hưởng tới Frontend**, nhưng đổi tên method ở `Service` / `Client` cần cập nhật đồng bộ ở các lớp gọi và unit test liên quan.
