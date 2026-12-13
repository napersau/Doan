# GIẢI THÍCH CHI TIẾT THIẾT KẾ CƠ SỞ DỮ LIỆU & ERD (DATA DICTIONARY ĐẦY ĐỦ)
## HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y (VET CLINIC – v4.0)

> **Tài liệu nguồn đối chiếu:** [schema_init.sql](schema_init.sql) (v4.0), [seed_demo_data.sql](seed_demo_data.sql), [THIET_KE_CO_SO_DU_LIEU_ERD.md](THIET_KE_CO_SO_DU_LIEU_ERD.md).  
> **Mục đích tài liệu này:** Giúp đọc hiểu sâu toàn bộ thiết kế **5 CSDL MySQL (52 bảng, 4 VIEW) + Redis 7**, giải thích rõ **từng mối quan hệ**, và chi tiết **100% từng thuộc tính** theo 4 tiêu chí: *(1) Kiểu & ràng buộc · (2) Dùng để làm gì · (3) Khi nào dữ liệu thay đổi · (4) Ví dụ giá trị lưu thực tế*.

---

## MỤC LỤC

1. [Tổng quan kiến trúc lưu trữ & 6 quy tắc vàng của CSDL v4.0](#1-tổng-quan-kiến-trúc-lưu-trữ--6-quy-tắc-vàng-của-csdl-v40)
2. [`pet_clinic_auth_db` (`auth-service` – 9 bảng)](#2-pet_clinic_auth_db-auth-service--9-bảng)
3. [`pet_clinic_appointment_db` (`appointment-service` – 4 bảng)](#3-pet_clinic_appointment_db-appointment-service--4-bảng)
4. [`pet_clinic_clinical_db` (`clinical-service` – 24 bảng + 2 VIEW)](#4-pet_clinic_clinical_db-clinical-service--24-bảng--2-view)
5. [`pet_clinic_billing_pharmacy_db` (`billing-pharmacy-service` – 10 bảng + 2 VIEW)](#5-pet_clinic_billing_pharmacy_db-billing-pharmacy-service--10-bảng--2-view)
6. [`pet_clinic_reporting_db` (`reporting-service` – 5 bảng CQRS)](#6-pet_clinic_reporting_db-reporting-service--5-bảng-cqrs)
7. [Hai bảng hạ tầng dùng chung (`outbox_events`, `processed_events`) & Cấu trúc Redis 7](#7-hai-bảng-hạ-tầng-dùng-chung-outbox_events-processed_events--cấu-trúc-redis-7)

---

## 1. Tổng quan kiến trúc lưu trữ & 6 quy tắc vàng của CSDL v4.0

| Thành phần lưu trữ | Service sở hữu | Số bảng / cấu trúc | Vai trò |
| :--- | :--- | :---: | :--- |
| **`pet_clinic_auth_db`** | `auth-service` (`:8081`) | 9 bảng | Tài khoản, vai trò, 4 bảng hồ sơ người dùng, refresh token, outbox. |
| **`pet_clinic_appointment_db`** | `appointment-service` (`:8082`) | 4 bảng | Lịch hẹn, lịch sử đổi trạng thái, outbox, processed events. |
| **`pet_clinic_clinical_db`** | `clinical-service` (`:8083`) | 24 bảng + 2 VIEW | Danh mục & giá dịch vụ, thú cưng, đợt khám, sinh hiệu, bệnh án, chỉ định, CLS, ảnh, hóa đơn dịch vụ, đơn thuốc, lịch sử phiếu, outbox, processed. |
| **`pet_clinic_billing_pharmacy_db`** | `billing-pharmacy-service` (`:8084`) | 10 bảng + 2 VIEW | Danh mục thuốc, hoạt chất, lịch sử giá, tồn kho, hóa đơn thuốc, nhật ký kho, outbox, processed. |
| **`pet_clinic_reporting_db`** | `reporting-service` (`:8086`) | 5 bảng | Mô hình đọc CQRS phẳng cho báo cáo (chỉ ghi qua sự kiện RabbitMQ). |
| **Redis 7 (AOF)** | `clinical-service` | 7 loại key | Hàng đợi phiếu xếp hàng đang `WAITING` / `IN_SERVICE` (Lua script nguyên tử). |
| **Docker Volume (`/app/uploads`)** | `clinical-service` | Tệp nhị phân | Lưu ảnh CĐHA (`jpg`, `png`, `dcm`); CSDL chỉ lưu đường dẫn tương đối `file_key`. |

### 6 quy tắc vàng giải thích "tại sao thiết kế như vậy?"
1. **Khóa chính phân tầng**:
   - **UUIDv7 (`BINARY(16)`)**: cho thực thể nghiệp vụ lộ ra API/sự kiện (`users`, `pets`, `appointments`, `pet_visits`, `services`, `medicines`, hóa đơn, đơn thuốc...) → sinh sẵn ở Java trước khi INSERT để ghi ngay vào `outbox_events`, tăng dần theo thời gian (không phân mảnh B+Tree như UUIDv4), không đoán được ID. Đọc trong SQL bằng `BIN_TO_UUID(id)`.
   - **`BIGINT AUTO_INCREMENT`**: cho bảng append-only nhiều dòng nội bộ (`*_histories`, `*_prices`, `vital_signs`, `inventory_transactions`, `outbox_events`, `revenue_facts`...).
   - **`SMALLINT AUTO_INCREMENT` + `code UNIQUE`**: cho danh mục nhỏ (`roles`, `species`, `service_categories`, `medicine_categories`, `lab_test_items`).
   - **Shared PK (1–1)** và **Composite PK** cho bảng mở rộng/bảng nối (`user_profiles`, `medical_records`, `medicine_stocks`, `user_roles`, `processed_events`...).
2. **Database-per-Service & Khóa ngoại Logic (`LFK`)**: Cùng CSDL dùng `FOREIGN KEY` vật lý; chéo CSDL lưu `BINARY(16)` có Index (gọi là `LFK`), xác minh lúc tạo qua OpenFeign chỉ đọc. Không xóa cứng danh mục/tài khoản nên `LFK` cũ luôn tra cứu được.
3. **Bỏ MySQL `ENUM`**: Danh mục mở rộng được chuyển thành bảng riêng (`roles`, `species`, `service_categories`, `medicine_categories`); trạng thái nghiệp vụ lưu `VARCHAR(20)` và kiểm soát bằng Java `enum`.
4. **Cột `*_snapshot` chống N+1**: Chụp tên/SĐT từ service khác (`owner_name_snapshot`, `doctor_name_snapshot`, `pet_name_snapshot`, `medicine_name_snapshot`) và cập nhật bất đồng bộ khi nhận `UserProfileUpdatedEvent` / `PetUpdatedEvent`.
5. **Không lưu số tiền dẫn xuất trong CSDL giao dịch**: Tổng tiền trước thuế, VAT, tiền phải trả được tính bằng VIEW (`v_service_invoice_amounts`, `v_medicine_invoice_amounts`). Ngoại lệ có chủ đích là `medicine_stocks.quantity_on_hand` (để trừ kho nguyên tử) và toàn bộ `pet_clinic_reporting_db` (read model).
6. **Khóa lạc quan (`version BIGINT`)**: Chống ghi đè đồng thời trên `users`, `appointments`, `pet_visits`, `medical_records`, `visit_service_details`, `service_invoices`, `medicine_stocks`, `medicine_invoices`.

---

## 2. `pet_clinic_auth_db` (`auth-service` – 9 bảng)

### 2.1. Sơ đồ ERD & Giải thích quan hệ

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : "user_id (Composition 1-N)"
    ROLES ||--o{ USER_ROLES : "role_id (Association N-1)"
    USERS ||--o| USER_PROFILES : "user_id (Composition 1-1 Shared PK)"
    USERS ||--o| STAFF_PROFILES : "user_id (Composition 1-1 Shared PK)"
    STAFF_PROFILES ||--o| VETERINARIAN_PROFILES : "user_id (Composition 1-1 Shared PK)"
    USERS ||--o| PET_OWNER_PROFILES : "user_id (Composition 1-1 Shared PK)"
    USERS ||--o{ REFRESH_TOKENS : "user_id (Composition 1-N, CASCADE)"
```

- **Tại sao tách `users` thành 5 bảng (`users` + 4 bảng `*_profiles`)?** `users` chỉ giữ thông tin đăng nhập tối thiểu. Mọi người đều có 1 dòng `user_profiles`. Nhân sự mới có `staff_profiles` (và chỉ Bác sĩ có thêm `veterinarian_profiles`), còn khách hàng mới có `pet_owner_profiles` → tránh hàng chục cột `NULL` dư thừa trên 1 bảng `users` khổng lồ.
- **`users` ↔ `user_roles` ↔ `roles` (N–N tách qua bảng trung gian `UserRole`)**: Một tài khoản có thể kiêm nhiều vai trò (vd: Bác sĩ kiêm Admin), lưu kèm `assigned_at`.
- **`users` → `refresh_tokens` (1–N, `ON DELETE CASCADE`)**: Một người có thể đăng nhập nhiều thiết bị/phiên; token được xoay vòng và thu hồi đồng loạt khi đổi mật khẩu hoặc bị khóa.

---

### 2.2. Chi tiết từng bảng trong `pet_clinic_auth_db`

#### Bảng 1: `roles` (Danh mục vai trò hệ thống)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SMALLINT` `PK` `AUTO_INCREMENT` | Khóa chính nội bộ của vai trò. | Ghi 1 lần lúc seed (`schema_init.sql`), không đổi. | `2` |
| `code` | `VARCHAR(30)` `NOT NULL` `UK` | Mã vai trò chuẩn khớp `RoleCode` trong Java & JWT. | Ghi lúc tạo mới; không sửa với vai trò lõi. | `'VETERINARIAN'` |
| `name` | `VARCHAR(100)` `NOT NULL` | Tên hiển thị tiếng Việt trên giao diện & chức danh mặc định. | Admin cập nhật tên hiển thị (ít khi đổi). | `'Bác sĩ thú y khám chính'` |
| `description` | `VARCHAR(255)` `NULL` | Mô tả ngắn phạm vi quyền hạn. | Admin cập nhật mô tả. | `'Khám lâm sàng, chỉ định CLS...'` |
| `is_system` | `BOOLEAN` `NOT NULL` `DEFAULT FALSE` | Đánh dấu 6 vai trò lõi (`TRUE` = không cho xóa/tắt). | Ghi lúc seed (`TRUE` cho 6 role lõi). | `1` (`TRUE`) |
| `is_active` | `BOOLEAN` `NOT NULL` `DEFAULT TRUE` | Xóa mềm vai trò (`FALSE` = ngừng gán mới). | Đổi khi Admin ngừng sử dụng vai trò tùy chỉnh. | `1` (`TRUE`) |

#### Bảng 2: `users` (Tài khoản đăng nhập – chỉ thông tin xác thực)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BINARY(16)` `PK` | UUIDv7 định danh toàn cục của người dùng (làm `LFK` khắp hệ thống). | Sinh 1 lần lúc đăng ký / tạo tài khoản, bất biến. | `019a9442-d810-7000-8000-000000000002` |
| `username` | `VARCHAR(100)` `NOT NULL` `UK` | Tên đăng nhập (khách mặc định là SĐT, nhân sự do Admin đặt). | Ghi lúc tạo tài khoản, không đổi. | `'bs_tien'` hoặc `'0912000008'` |
| `password_hash` | `VARCHAR(255)` `NOT NULL` | Mật khẩu đã băm bằng BCrypt (strength 12). | Đổi khi user gọi `/change-password` hoặc Admin/Lễ tân gọi `/reset-password`. | `'$2a$12$QfxJtMwsg2Wd72ZkvcQ.Be...'` |
| `status` | `VARCHAR(20)` `NOT NULL` `DEFAULT 'ACTIVE'` | Trạng thái tài khoản: `ACTIVE` \| `LOCKED` \| `INACTIVE`. | Đổi khi Admin bấm Khóa (`LOCKED`), Mở khóa (`ACTIVE`), Ngừng hoạt động (`INACTIVE`); phát `UserStatusChangedEvent`. | `'ACTIVE'` |
| `last_login_at` | `TIMESTAMP` `NULL` | Mốc đăng nhập thành công gần nhất. | Cập nhật mỗi lần `POST /auth/login` thành công (bằng `UPDATE` trực tiếp không tăng `version` để tránh deadlock). | `'2026-12-01 06:30:12'` |
| `created_at` | `TIMESTAMP` `NOT NULL` | Thời điểm tạo tài khoản (UTC). | Tự ghi lúc `INSERT`, bất biến. | `'2026-11-30 02:00:00'` |
| `updated_at` | `TIMESTAMP` `NOT NULL` | Thời điểm bản ghi `users` được sửa gần nhất. | Tự cập nhật khi đổi `password_hash`, `status`... | `'2026-12-01 06:35:00'` |
| `version` | `BIGINT` `NOT NULL` `DEFAULT 0` | Khóa lạc quan (`@Version`) chống sửa đồng thời. | Hibernate tự `+1` mỗi lần `UPDATE` entity `User`. | `2` |

#### Bảng 3: `user_roles` (Bảng nối N–N tài khoản & vai trò – Entity `UserRole`)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `BINARY(16)` `PK` `FK → users(id)` | Tài khoản được gán vai trò. | Ghi lúc tạo tài khoản hoặc `PUT /users/{id}/roles`; xóa dòng nếu bị gỡ vai trò. | `019a9442-d810-7000-8000-000000000002` |
| `role_id` | `SMALLINT` `PK` `FK → roles(id)` | Vai trò được gán. | Ghi cùng `user_id`; cặp `(user_id, role_id)` duy nhất. | `2` (`VETERINARIAN`) |
| `assigned_at` | `TIMESTAMP` `NOT NULL` | Mốc thời gian gán vai trò đó cho tài khoản. | Ghi 1 lần lúc thêm dòng; giữ nguyên nếu vai trò đó không bị gỡ trong `replaceRoles()`. | `'2026-11-30 02:00:00'` |

#### Bảng 4: `user_profiles` (Thông tin cá nhân chung – 1–1 Shared PK với `users`)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `BINARY(16)` `PK` `FK → users(id)` | Khóa chính dùng chung với `users.id` (bảo đảm 1–1). | Ghi 1 lần lúc tạo tài khoản, bất biến. | `019a9442-d810-7000-8000-000000000008` |
| `full_name` | `VARCHAR(150)` `NOT NULL` | Họ tên đầy đủ hiển thị trên giao diện, hóa đơn, bệnh án. | Đổi qua `PUT /auth/me` hoặc `PUT /users/{id}/profile` → phát `UserProfileUpdatedEvent` cập nhật snapshot khắp hệ thống. | `'Hoàng Thị Lan'` |
| `phone_number` | `VARCHAR(20)` `NOT NULL` `UK` | SĐT duy nhất (dùng tìm khách tại quầy & liên hệ). | Đổi qua `/auth/me` hoặc `/users/{id}/profile` → phát `UserProfileUpdatedEvent`. | `'0912000008'` |
| `email` | `VARCHAR(150)` `NULL` `UK` | Email nhận thông báo lịch hẹn, phiếu thu, đơn thuốc. | Đổi qua `/auth/me` hoặc `/users/{id}/profile` → phát `UserProfileUpdatedEvent`. | `'nam.demo@example.com'` |
| `gender` | `VARCHAR(10)` `NULL` | Giới tính: `MALE` \| `FEMALE` \| `OTHER`. | Đổi khi cập nhật hồ sơ. | `'FEMALE'` |
| `date_of_birth` | `DATE` `NULL` | Ngày sinh. | Đổi khi cập nhật hồ sơ. | `'1995-08-20'` |
| `address` | `VARCHAR(255)` `NULL` | Địa chỉ liên hệ. | Đổi khi cập nhật hồ sơ. | `'123 Xuân Thủy, Cầu Giấy, Hà Nội'` |
| `avatar_key` | `VARCHAR(255)` `NULL` | Đường dẫn tương đối ảnh đại diện (dự phòng mở rộng). | Đổi khi cập nhật avatar. | `NULL` |
| `updated_at` | `TIMESTAMP` `NOT NULL` | Mốc sửa hồ sơ cá nhân gần nhất. | Tự cập nhật mỗi lần `UPDATE` bảng `user_profiles`. | `'2026-12-01 07:10:00'` |

#### Bảng 5: `staff_profiles` (Hồ sơ nhân sự – 1–1 Shared PK với `users`, chỉ nhân viên)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `BINARY(16)` `PK` `FK → users(id)` | Khóa chung với `users.id`. | Tạo khi Admin gọi `POST /api/v1/staff`, bất biến. | `019a9442-d810-7000-8000-000000000002` |
| `employee_code` | `VARCHAR(20)` `NOT NULL` `UK` | Mã nhân viên tự sinh (`NV0001`, `NV0002`...). | Sinh 1 lần lúc tạo nhân sự, bất biến. | `'NV0002'` |
| `citizen_id` | `VARCHAR(20)` `NULL` `UK` | Số CCCD duy nhất của nhân viên. | Ghi lúc tạo hoặc Admin sửa qua `PUT /api/v1/staff/{id}`. | `'079092001234'` |
| `position_title` | `VARCHAR(100)` `NOT NULL` | Chức danh hiển thị. | Đổi khi Admin sửa nhân sự hoặc tự động đổi theo vai trò chính mới trong `setRoles`. | `'Bác sĩ thú y'` |
| `department` | `VARCHAR(100)` `NULL` | Bộ phận công tác. | Đổi khi Admin sửa nhân sự hoặc đổi vai trò chính. | `'Khám bệnh'` |
| `room_number` | `VARCHAR(20)` `NULL` `IDX` | Số phòng làm việc cố định của Bác sĩ / KTV. | Admin sửa qua `PUT /staff/{id}` (hoặc tự xóa về `NULL` nếu gỡ hết vai trò có phòng) → phát `UserProfileUpdatedEvent`. | `'P101'` |
| `employment_type` | `VARCHAR(20)` `NOT NULL` | Hình thức làm việc: `FULL_TIME` \| `PART_TIME`. | Admin sửa qua `PUT /staff/{id}`. | `'FULL_TIME'` |
| `hire_date` | `DATE` `NOT NULL` | Ngày vào làm. | Ghi lúc tạo, Admin có thể sửa. | `'2026-01-02'` |
| `termination_date` | `DATE` `NULL` | Ngày nghỉ việc (`CHECK >= hire_date`). | Admin cập nhật khi nhân sự nghỉ việc. | `NULL` |
| `emergency_contact_name` | `VARCHAR(150)` `NULL` | Tên người liên hệ khẩn cấp. | Admin sửa qua `PUT /staff/{id}`. | `'Nguyễn Văn A'` |
| `emergency_contact_phone` | `VARCHAR(20)` `NULL` | SĐT liên hệ khẩn cấp. | Admin sửa qua `PUT /staff/{id}`. | `'0909111222'` |
| `notes` | `TEXT` `NULL` | Ghi chú nhân sự nội bộ. | Admin sửa qua `PUT /staff/{id}`. | `NULL` |

#### Bảng 6: `veterinarian_profiles` (Hồ sơ chuyên môn thú y – 1–1 Shared PK với `staff_profiles`)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `BINARY(16)` `PK` `FK → staff_profiles(user_id)` | Bắt buộc có trước khi gán vai trò `VETERINARIAN`. | Tạo khi tạo Bác sĩ hoặc `PUT /staff/{id}/vet-profile`, bất biến. | `019a9442-d810-7000-8000-000000000002` |
| `license_number` | `VARCHAR(50)` `NOT NULL` `UK` | Số chứng chỉ hành nghề thú y (duy nhất). | Admin cập nhật qua `PUT /staff/{id}/vet-profile`. | `'CCHN-TY-2020-0002'` |
| `license_issued_date` | `DATE` `NOT NULL` | Ngày cấp chứng chỉ. | Admin cập nhật qua `vet-profile`. | `'2020-05-10'` |
| `license_issued_by` | `VARCHAR(150)` `NOT NULL` | Cơ quan cấp chứng chỉ. | Admin cập nhật qua `vet-profile`. | `'Chi cục Chăn nuôi, Thủy sản và Thú y Hà Nội'` |
| `license_expiry_date` | `DATE` `NULL` | Ngày hết hạn (`CHECK > license_issued_date`). | Admin cập nhật khi gia hạn chứng chỉ. | `'2030-05-10'` |
| `academic_degree` | `VARCHAR(50)` `NOT NULL` | Học vị chuyên môn. | Admin cập nhật qua `vet-profile`. | `'Bác sĩ thú y'` |
| `specialty` | `VARCHAR(150)` `NULL` | Chuyên khoa (Nội khoa, Ngoại khoa, Da liễu...). | Admin cập nhật qua `vet-profile`. | `'Nội khoa'` |
| `graduated_from` | `VARCHAR(150)` `NULL` | Trường tốt nghiệp. | Admin cập nhật qua `vet-profile`. | `'Học viện Nông nghiệp Việt Nam'` |
| `career_start_year` | `SMALLINT` `NULL` | Năm bắt đầu hành nghề (dùng tính số năm kinh nghiệm động). | Admin cập nhật qua `vet-profile`. | `2014` |
| `biography` | `TEXT` `NULL` | Giới thiệu bác sĩ hiển thị trên Portal. | Admin cập nhật qua `vet-profile`. | `'10 năm kinh nghiệm nội khoa thú nhỏ'` |

#### Bảng 7: `pet_owner_profiles` (Hồ sơ khách hàng / chủ nuôi – 1–1 Shared PK với `users`)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | `BINARY(16)` `PK` `FK → users(id)` | Khóa chung với `users.id` (chỉ có ở `PET_OWNER`). | Tạo khi tự đăng ký hoặc Lễ tân tạo khách, bất biến. | `019a9442-d810-7000-8000-000000000008` |
| `customer_code` | `VARCHAR(20)` `NOT NULL` `UK` | Mã khách hàng tự sinh (`KH0001`, `KH0002`...). | Sinh 1 lần lúc tạo khách, bất biến. | `'KH0001'` |
| `registered_channel` | `VARCHAR(20)` `NOT NULL` | Kênh tạo tài khoản: `ONLINE` (tự đăng ký) \| `AT_CLINIC` (Lễ tân tạo). | Ghi 1 lần lúc tạo, bất biến. | `'AT_CLINIC'` |
| `preferred_contact` | `VARCHAR(20)` `NOT NULL` | Kênh liên hệ ưu tiên: `PHONE` \| `EMAIL` \| `APP`. | Đổi khi cập nhật tùy chọn liên hệ. | `'PHONE'` |
| `notes` | `TEXT` `NULL` | Ghi chú chăm sóc khách hàng. | Đổi khi cập nhật hồ sơ khách. | `NULL` |
| `created_at` | `TIMESTAMP` `NOT NULL` | Thời điểm trở thành khách hàng. | Tự ghi lúc `INSERT`, bất biến. | `'2026-11-30 02:00:00'` |

#### Bảng 8: `refresh_tokens` (Phiên đăng nhập & xoay vòng Refresh Token)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` `PK` `AUTO_INCREMENT` | Khóa chính nội bộ của phiên token. | Tự tăng khi đăng nhập / refresh. | `101` |
| `user_id` | `BINARY(16)` `NOT NULL` `FK → users(id)` | Chủ sở hữu phiên đăng nhập. | Ghi lúc tạo token, bất biến. | `019a9442-d810-7000-8000-000000000008` |
| `token_hash` | `CHAR(64)` `NOT NULL` `UK` | Giá trị băm SHA-256 hex của refresh token (không lưu token gốc). | Ghi lúc tạo token, bất biến. | `'e3b0c44298fc1c149afbf4c8996fb924...'` |
| `expiry_date` | `TIMESTAMP` `NOT NULL` | Thời điểm hết hạn (mặc định `+7 ngày` từ lúc phát). | Ghi lúc tạo; job `RefreshTokenCleanupScheduler` (03:00 hàng ngày) xóa các dòng quá hạn > 1 ngày. | `'2026-12-08 06:30:12'` |
| `revoked` | `BOOLEAN` `NOT NULL` `DEFAULT FALSE` | Đánh dấu token đã dùng/thu hồi (`TRUE`). | Chuyển `TRUE` khi: `refresh` xoay vòng, `logout`, đổi/reset mật khẩu, đổi vai trò, khóa tài khoản, hoặc phát hiện **dùng lại token cũ** (thu hồi sạch toàn bộ phiên của user). | `0` → `1` |
| `created_at` | `TIMESTAMP` `NOT NULL` | Thời điểm phát token. | Tự ghi lúc `INSERT`, bất biến. | `'2026-12-01 06:30:12'` |

#### Bảng 9: `outbox_events` *(xem cấu trúc chi tiết ở [Mục 7](#7-hai-bảng-hạ-tầng-dùng-chung-outbox_events-processed_events--cấu-trúc-redis-7))*
- `auth-service` ghi 2 sự kiện vào bảng này: `UserProfileUpdatedEvent` (`user.profile_updated`) và `UserStatusChangedEvent` (`user.status_changed`).

---

## 3. `pet_clinic_appointment_db` (`appointment-service` – 4 bảng)

### 3.1. Sơ đồ ERD & Giải thích quan hệ

```mermaid
erDiagram
    APPOINTMENTS ||--o{ APPOINTMENT_STATUS_HISTORIES : "appointment_id (FK vật lý, CASCADE)"
```

- **`appointments` → `appointment_status_histories` (1–N, `ON DELETE CASCADE`)**: Mọi chuyển đổi trạng thái (`PENDING → CONFIRMED → CHECKED_IN`, `CANCELLED`, `NO_SHOW`, kể cả đổi giờ `from_status == to_status`) đều ghi thêm 1 dòng audit. Các trường `confirmedBy`, `cancelledAt`, `cancelReason` trả ra API đều suy ra từ bảng lịch sử này thay vì lưu dư trên `appointments`.
- **Liên kết liên service (LFK)**: `pet_id` trỏ tới `clinical.pets(id)`, `owner_id` và `changed_by_user_id` trỏ tới `auth.users(id)`.

---

### 3.2. Chi tiết từng bảng trong `pet_clinic_appointment_db`

#### Bảng 10: `appointments` (Lịch hẹn khám)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BINARY(16)` `PK` | UUIDv7 định danh lịch hẹn. | Sinh 1 lần lúc tạo lịch (`POST /appointments`), bất biến. | `019a9501-12ab-7000-8000-000000000101` |
| `appointment_code` | `VARCHAR(50)` `NOT NULL` `UK` | Mã lịch hẹn hiển thị cho khách/lễ tân (`APT-yyyyMMdd-XXXXXX`). | Sinh 1 lần lúc tạo lịch, bất biến. | `'APT-20261202-839201'` |
| `pet_id` | `BINARY(16)` `NOT NULL` `LFK` | Trỏ `clinical.pets(id)` (xác minh qua `PetClient` lúc tạo). | Ghi lúc tạo lịch, bất biến. | `019a9442-d820-7000-8000-000000000002` |
| `owner_id` | `BINARY(16)` `NOT NULL` `LFK` | Trỏ `auth.users(id)` của chủ nuôi. | Ghi lúc tạo; chỉ cập nhật trên các lịch `PENDING`/`CONFIRMED` nếu nhận `PetUpdatedEvent` đổi chủ. | `019a9442-d810-7000-8000-000000000008` |
| `pet_name_snapshot` | `VARCHAR(100)` `NOT NULL` | Snapshot tên thú cưng để tránh gọi Feign N+1 khi liệt kê lịch. | Chụp lúc tạo; cập nhật tự động khi nhận `PetUpdatedEvent`. | `'Milo'` |
| `owner_name_snapshot` | `VARCHAR(150)` `NOT NULL` | Snapshot họ tên chủ nuôi. | Chụp lúc tạo; cập nhật tự động khi nhận `UserProfileUpdatedEvent` / `PetUpdatedEvent`. | `'Hoàng Thị Lan'` |
| `owner_phone_snapshot` | `VARCHAR(20)` `NOT NULL` | Snapshot SĐT chủ nuôi. | Chụp lúc tạo; cập nhật tự động khi nhận `UserProfileUpdatedEvent`. | `'0912000008'` |
| `appointment_date` | `DATE` `NOT NULL` | Ngày hẹn khám (giờ phòng khám `Asia/Ho_Chi_Minh`). | Ghi lúc tạo; đổi khi gọi `POST /appointments/{id}/reschedule`. | `'2026-12-03'` |
| `start_time` | `TIME` `NOT NULL` | Giờ bắt đầu khung 30 phút (1 trong 14 khung: `08:00–11:00`, `13:30–16:30`). | Ghi lúc tạo; đổi khi gọi `reschedule`. | `'09:00:00'` |
| `reason` | `TEXT` `NOT NULL` | Lý do khám khách mô tả. | Ghi lúc tạo, không sửa. | `'Tiêm nhắc lại và kiểm tra sức khỏe'` |
| `booking_channel` | `VARCHAR(20)` `NOT NULL` | Kênh đặt: `ONLINE` (khách đặt → `PENDING`) \| `PHONE` \| `WALK_IN` (lễ tân đặt → `CONFIRMED`). | Ghi 1 lần lúc tạo, bất biến. | `'ONLINE'` |
| `status` | `VARCHAR(20)` `NOT NULL` | Trạng thái: `PENDING` \| `CONFIRMED` \| `CHECKED_IN` \| `CANCELLED` \| `NO_SHOW`. | Đổi qua các API `confirm`, `cancel`, `no-show`, nhận `VisitCheckedInEvent` (`→ CHECKED_IN`), hoặc 2 scheduler tự quét quá hạn. | `'CONFIRMED'` |
| `created_at` | `TIMESTAMP` `NOT NULL` | Thời điểm tạo lịch (UTC). | Tự ghi lúc `INSERT`, bất biến. | `'2026-12-02 04:00:00'` |
| `version` | `BIGINT` `NOT NULL` `DEFAULT 0` | Khóa lạc quan (`@Version`). | Tự `+1` mỗi lần cập nhật lịch hẹn. | `1` |

#### Bảng 11: `appointment_status_histories` (Audit Trail lịch hẹn – chỉ thêm)
| Thuộc tính | Kiểu & Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `BIGINT` `PK` `AUTO_INCREMENT` | Khóa chính tự tăng theo thứ tự sự kiện. | Chỉ `INSERT`, không bao giờ `UPDATE`. | `15` |
| `appointment_id` | `BINARY(16)` `NOT NULL` `FK → appointments(id)` | Lịch hẹn tương ứng. | Ghi lúc phát sinh chuyển trạng thái / đổi giờ. | `019a9501-12ab-7000-8000-000000000101` |
| `from_status` | `VARCHAR(20)` `NULL` | Trạng thái trước khi đổi (`NULL` ở dòng tạo mới ban đầu). | Ghi lúc `INSERT`. | `'PENDING'` |
| `to_status` | `VARCHAR(20)` `NOT NULL` | Trạng thái sau khi đổi (khi `reschedule` thì `from_status == to_status`). | Ghi lúc `INSERT`. | `'CONFIRMED'` |
| `changed_by_user_id` | `BINARY(16)` `NULL` `LFK` | Người thao tác (`auth.users.id`); `NULL` nếu do Scheduler hệ thống tự quét `NO_SHOW` / hết hạn `PENDING`. | Ghi lúc `INSERT`. | `019a9442-d810-7000-8000-000000000005` |
| `notes` | `TEXT` `NULL` | Lý do hủy, ghi chú đổi giờ, hoặc mã đợt khám khi check-in. | Ghi lúc `INSERT`. | `'Khách bận đột xuất'` |
| `created_at` | `TIMESTAMP` `NOT NULL` | Thời điểm thay đổi trạng thái (dùng suy ra `confirmedAt`/`cancelledAt`/`updatedAt`). | Tự ghi lúc `INSERT`, bất biến. | `'2026-12-02 04:15:00'` |

#### Bảng 12–13: `outbox_events` & `processed_events` *(xem [Mục 7](#7-hai-bảng-hạ-tầng-dùng-chung-outbox_events-processed_events--cấu-trúc-redis-7))*
- Phát: `AppointmentBookedEvent`, `AppointmentStatusChangedEvent`, `AppointmentNoShowEvent`.
- Nhận: `VisitCheckedInEvent`, `UserProfileUpdatedEvent`, `PetUpdatedEvent`.


---

## 4. CSDL `pet_clinic_clinical_db` (`clinical-service`, 24 bảng + 2 VIEW)

Đây là CSDL lớn nhất và đóng vai trò lõi nghiệp vụ khám chữa bệnh, quản lý **6 nhóm nghiệp vụ con**:
- **3A. Danh mục & Bảng giá (7 bảng):** `species`, `service_categories`, `services`, `service_prices`, `lab_test_items`, `service_lab_test_items`, `lab_test_reference_ranges`.
- **3B. Hồ sơ thú cưng & Đợt khám (5 bảng):** `pets`, `pet_visits`, `vital_signs`, `medical_records`, `pet_visit_status_histories`.
- **3C. Chỉ định dịch vụ, Kết quả CLS & Hóa đơn dịch vụ (6 bảng):** `visit_service_details`, `visit_service_detail_histories`, `lab_test_results`, `imaging_results`, `imaging_attachments`, `service_invoices`.
- **3D. Đơn thuốc (2 bảng):** `prescriptions`, `prescription_items`.
- **3E. Lịch sử hàng đợi (2 bảng):** `queue_ticket_histories`, `queue_ticket_history_items` (phiếu đang chờ/đang phục vụ nằm ở Redis).
- **3F. Hạ tầng sự kiện (2 bảng):** `outbox_events`, `processed_events`.

### 4.1. Sơ đồ ERD — Nhóm 3A (Danh mục, Bảng giá & Chỉ số XN)

```mermaid
erDiagram
    species ||--o{ lab_test_reference_ranges : "có ngưỡng tham chiếu"
    lab_test_items ||--o{ lab_test_reference_ranges : "có ngưỡng theo loài"
    service_categories ||--o{ services : "phân loại"
    services ||--o{ service_prices : "lịch sử giá"
    services ||--o{ service_lab_test_items : "gồm chỉ số"
    lab_test_items ||--o{ service_lab_test_items : "thuộc gói XN"

    species {
        SMALLINT id PK
        VARCHAR code UK
        VARCHAR name
        BOOLEAN is_active
    }
    service_categories {
        SMALLINT id PK
        VARCHAR code UK
        VARCHAR name
        VARCHAR queue_type
        BOOLEAN requires_prepayment
    }
    services {
        BINARY_16 id PK
        SMALLINT category_id FK
        VARCHAR code UK
        VARCHAR name
        VARCHAR unit
        BOOLEAN is_active
    }
    service_prices {
        BIGINT id PK
        BINARY_16 service_id FK
        DECIMAL price
        DECIMAL vat_rate
        DATETIME effective_from
        DATETIME effective_to
    }
    lab_test_items {
        SMALLINT id PK
        VARCHAR code UK
        VARCHAR name
        VARCHAR unit
    }
    service_lab_test_items {
        BINARY_16 service_id PK,FK
        SMALLINT lab_test_item_id PK,FK
    }
    lab_test_reference_ranges {
        SMALLINT lab_test_item_id PK,FK
        SMALLINT species_id PK,FK
        DECIMAL min_value
        DECIMAL max_value
    }
```

### 4.2. Sơ đồ ERD — Nhóm 3B (Thú cưng, Đợt khám, Sinh hiệu & Bệnh án)

```mermaid
erDiagram
    species ||--o{ pets : "thuộc loài"
    pets ||--o{ pet_visits : "có nhiều đợt khám"
    pet_visits ||--o{ vital_signs : "đo sinh hiệu nhiều lần"
    pet_visits ||--o| medical_records : "1-1 Shared PK (bệnh án)"
    pet_visits ||--o{ pet_visit_status_histories : "audit trạng thái"

    pets {
        BINARY_16 id PK
        BINARY_16 owner_id "LFK auth.users"
        SMALLINT species_id FK
        VARCHAR pet_code UK
        VARCHAR name
        TIMESTAMP deleted_at
    }
    pet_visits {
        BINARY_16 id PK
        VARCHAR visit_code UK
        BINARY_16 pet_id FK
        BINARY_16 appointment_id UK "LFK appointment"
        BINARY_16 doctor_id "LFK auth.users"
        VARCHAR status
        BIGINT version
    }
    vital_signs {
        BIGINT id PK
        BINARY_16 visit_id FK
        DECIMAL weight_kg
        DECIMAL temperature_c
        TIMESTAMP recorded_at
    }
    medical_records {
        BINARY_16 visit_id PK,FK
        TEXT preliminary_diagnosis
        TEXT final_diagnosis
        DATE follow_up_date
        BIGINT version
    }
    pet_visit_status_histories {
        BIGINT id PK
        BINARY_16 visit_id FK
        VARCHAR from_status
        VARCHAR to_status
        TIMESTAMP created_at
    }
```

### 4.3. Sơ đồ ERD — Nhóm 3C, 3D, 3E (Chỉ định DV, Kết quả, Hóa đơn DV, Đơn thuốc & Hàng đợi)

```mermaid
erDiagram
    pet_visits ||--o{ visit_service_details : "chỉ định dịch vụ"
    services ||--o{ visit_service_details : "dịch vụ được dùng"
    visit_service_details ||--o{ visit_service_detail_histories : "audit tiến độ"
    visit_service_details ||--o{ lab_test_results : "kết quả chỉ số XN"
    lab_test_items ||--o{ lab_test_results : "chỉ số"
    visit_service_details ||--o| imaging_results : "1-1 kết quả CĐHA"
    imaging_results ||--o{ imaging_attachments : "tệp ảnh đính kèm"
    visit_service_details ||--|| service_invoices : "1-1 hóa đơn DV"
    pet_visits ||--o| prescriptions : "0..1 đơn thuốc"
    prescriptions ||--o{ prescription_items : "chi tiết thuốc"
    pet_visits ||--o{ queue_ticket_histories : "lịch sử xếp hàng"
    queue_ticket_histories ||--o{ queue_ticket_history_items : "gồm DV CLS"
    visit_service_details ||--o{ queue_ticket_history_items : "gắn phiếu CLS"
```

### 4.4. Giải thích các quan hệ quan trọng trong `pet_clinic_clinical_db`

1. **`services` — `service_prices` (1–N, Effective-Dated):** Tách bảng giá khỏi thông tin dịch vụ để hỗ trợ đổi giá không ghi đè quá khứ. Giá hiện hành có `effective_to IS NULL`; khi đổi giá, hệ thống đóng dòng cũ (`effective_to = now`) và thêm dòng mới trong cùng giao dịch.
2. **`services` — `lab_test_items` (N–N qua `service_lab_test_items`):** Một gói xét nghiệm (như `LAB_CBC`) gồm nhiều chỉ số (`WBC`, `RBC`, `HGB`, `PLT`), và một chỉ số có thể xuất hiện trong nhiều gói khác nhau.
3. **`lab_test_items` — `species` (N–N có thuộc tính qua `lab_test_reference_ranges`):** Mỗi cặp `(chỉ số, loài)` có đúng 1 ngưỡng bình thường `[min_value, max_value]` (ví dụ `PLT` của Chó là `200–500`, của Mèo là `300–700`).
4. **`pet_visits` — `medical_records` (1–0..1, Shared PK):** `medical_records.visit_id` vừa là PK vừa là FK. Khi Lễ tân mới tiếp đón (`WAITING`), `medical_records` chưa tồn tại; chỉ khi Bác sĩ bắt đầu khám (`IN_PROGRESS`) mới tạo bản ghi bệnh án.
5. **`pet_visits` — `vital_signs` (1–N):** Cho phép đo sinh hiệu nhiều lần trong cùng một đợt khám (lúc tiếp đón đo cân nặng/nhiệt độ, sau truyền dịch đo lại để theo dõi). Cân nặng hiện tại của thú cưng là `weight_kg` mới nhất.
6. **`visit_service_details` — `service_invoices` (1–1, UK `visit_service_detail_id`):** Hệ thống thiết kế **mỗi dịch vụ chỉ định có 1 hóa đơn dịch vụ riêng** để hỗ trợ thu tiền trước từng phần (`EXAMINATION`, `LABORATORY`, `IMAGING`) và hoàn tiền độc lập khi hủy 1 dịch vụ CLS đã đóng tiền.
7. **`visit_service_details` — `lab_test_results` (1–N) & `imaging_results` (1–0..1):** Một chỉ định XN trả về nhiều dòng chỉ số (`lab_test_results`), còn một chỉ định CĐHA trả về đúng 1 bản kết luận (`imaging_results`) kèm 0..N ảnh (`imaging_attachments`).
8. **`pet_visits` — `prescriptions` (1–0..1, UK `visit_id`):** Mỗi đợt khám có tối đa 1 đơn thuốc. `prescriptions` đặt tại `clinical_db` vì là chỉ định chuyên môn của Bác sĩ (gắn FK vật lý với `pet_visits`); còn việc bán thuốc và trừ kho nằm ở `billing_pharmacy_db` thông qua `PrescriptionCreatedEvent`.
9. **`queue_ticket_histories` — `visit_service_details` (N–N qua `queue_ticket_history_items`):** Một phiếu xếp hàng phòng XN/CĐHA có thể gom nhiều chỉ định dịch vụ cùng loại (ví dụ vừa siêu âm vừa X-quang hoặc 2 gói XN) trong 1 lần gọi.

---

### 4.5. Chi tiết từng bảng trong `pet_clinic_clinical_db`

#### Bảng #14: `species` — Danh mục loài thú cưng

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `SMALLINT AUTO_INCREMENT PK` | Khóa chính định danh loài. | Tạo khi seed hoặc Admin thêm loài mới. Không đổi. | `1` (Chó), `2` (Mèo) |
| `code` `VARCHAR(30) NOT NULL UK` | Mã loài ổn định cho nghiệp vụ và báo cáo. | Tạo lúc thêm loài; không đổi. | `DOG`, `CAT` |
| `name` `VARCHAR(100) NOT NULL` | Tên loài hiển thị trên UI. | Đổi khi Admin cập nhật danh mục. | `Chó`, `Mèo` |
| `description` `VARCHAR(255) NULL` | Mô tả/tên khoa học. | Đổi khi Admin cập nhật. | `Loài chó (Canis lupus familiaris)` |
| `is_active` `BOOLEAN NOT NULL DEFAULT TRUE` | Bật/tắt sử dụng loài (xóa mềm). | Admin ẩn loài không còn tiếp nhận. | `1` (`TRUE`) |

#### Bảng #15: `service_categories` — Nhóm dịch vụ

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `SMALLINT AUTO_INCREMENT PK` | Khóa chính nhóm dịch vụ. | Tạo lúc seed/thêm nhóm. Không đổi. | `1` |
| `code` `VARCHAR(30) NOT NULL UK` | Mã nhóm chuẩn hóa dùng trong logic hàng đợi & báo cáo. | Cố định sau khi tạo. | `EXAMINATION`, `VACCINATION`, `DEWORMING`, `LABORATORY`, `IMAGING`, `SURGERY` |
| `name` `VARCHAR(100) NOT NULL` | Tên nhóm hiển thị cho người dùng. | Admin sửa tên hiển thị. | `Khám bệnh`, `Xét nghiệm`, `Chẩn đoán hình ảnh` |
| `queue_type` `VARCHAR(20) NULL` | Xác định loại hàng đợi Redis (`DOCTOR` \| `LABORATORY` \| `IMAGING` \| `NULL`). Nếu `NULL`: thực hiện trực tiếp tại phòng Bác sĩ, không phát phiếu xếp hàng riêng. | Admin cấu hình luồng phòng khám. | `DOCTOR`, `LABORATORY`, `IMAGING`, `NULL` |
| `requires_prepayment` `BOOLEAN NOT NULL DEFAULT FALSE` | `TRUE` = thu tiền xong mới phát phiếu hàng đợi (Khám, XN, CĐHA); `FALSE` = làm ngay, thu lúc chốt ca (Tiêm phòng, Tẩy giun, Thủ thuật...). | Admin thay đổi chính sách thu phí. | `1` (Khám/XN/CĐHA), `0` (Tiêm phòng/Tẩy giun) |
| `display_order` `SMALLINT NOT NULL DEFAULT 0` | Thứ tự sắp xếp hiển thị trên UI. | Admin sắp xếp lại danh mục. | `1`, `2`, ..., `9` |
| `is_active` `BOOLEAN NOT NULL DEFAULT TRUE` | Trạng thái hoạt động của nhóm. | Admin bật/tắt nhóm. | `1` (`TRUE`) |

#### Bảng #16: `services` — Danh mục dịch vụ (không chứa giá)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh dịch vụ. | Tạo khi seed hoặc Admin tạo dịch vụ. Không đổi. | `0x0195...` |
| `category_id` `SMALLINT NOT NULL FK -> service_categories(id)` | Thuộc nhóm dịch vụ nào (quyết định `queue_type` và `requires_prepayment`). | Admin chuyển nhóm dịch vụ. | `1` (`EXAMINATION`), `6` (`LABORATORY`) |
| `code` `VARCHAR(50) NOT NULL UK` | Mã dịch vụ duy nhất để tra cứu nhanh và xuất báo cáo. | Tạo lúc khởi tạo dịch vụ. | `EXAM_GEN`, `VAC_7B`, `DEWORM`, `LAB_CBC`, `IMG_US_AB`, `IMG_XRAY` |
| `name` `VARCHAR(150) NOT NULL` | Tên dịch vụ hiển thị trên bảng giá, phiếu chỉ định, hóa đơn. | Admin cập nhật thông tin dịch vụ. | `Khám lâm sàng tổng quát`, `Xét nghiệm tổng phân tích tế bào máu (CBC)` |
| `description` `TEXT NULL` | Mô tả chi tiết phạm vi dịch vụ. | Admin cập nhật. | `Khám tổng thể, kiểm tra thân nhiệt, cân nặng và triệu chứng` |
| `unit` `VARCHAR(30) NOT NULL DEFAULT 'Lần'` | Đơn vị tính dịch vụ. | Admin cập nhật. | `Lần`, `Mũi`, `Tư thế` |
| `estimated_minutes` `SMALLINT NULL` | Thời gian thực hiện dự kiến (phút) để ước lượng lịch/chờ đợi. | Admin cập nhật. | `20`, `30`, `15` |
| `preparation_notes` `VARCHAR(255) NULL` | Lưu ý chuẩn bị cho chủ nuôi trước khi làm dịch vụ. | Admin cập nhật. | `Nhịn ăn 6 - 8 giờ trước khi siêu âm` |
| `is_active` `BOOLEAN NOT NULL DEFAULT TRUE` | Ngừng cung cấp dịch vụ (xóa mềm để hóa đơn cũ vẫn đọc được). | Admin ngừng/mở lại dịch vụ. | `1` (`TRUE`) |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo dịch vụ. | Ghi 1 lần lúc tạo. | `2026-01-01 00:00:00` |
| `updated_at` `TIMESTAMP NOT NULL ON UPDATE CURRENT_TIMESTAMP` | Thời điểm sửa dịch vụ gần nhất. | MySQL tự cập nhật khi `UPDATE`. | `2026-11-15 09:00:00` |

#### Bảng #17: `service_prices` — Lịch sử giá dịch vụ (Effective-Dated)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng giá. | Thêm mới mỗi khi thiết lập/đổi giá. Không sửa số tiền, không xóa. | `1` |
| `service_id` `BINARY(16) NOT NULL FK -> services(id)` | Dịch vụ được áp giá. | Ghi lúc tạo dòng giá. Không đổi. | `0x0195...` (`EXAM_GEN`) |
| `price` `DECIMAL(12,2) NOT NULL CHECK (>= 0)` | Đơn giá trước thuế (VNĐ). | **Bất biến** sau khi tạo; muốn đổi giá phải đóng dòng cũ và chèn dòng mới. | `100000.00`, `250000.00` |
| `vat_rate` `DECIMAL(4,2) NOT NULL DEFAULT 0.00 CHECK (0..1)` | Thuế suất VAT áp dụng (tỷ lệ thập phân: `0.00` = 0%, `0.08` = 8%). | Bất biến trong dòng giá. | `0.00` |
| `effective_from` `DATETIME NOT NULL` (UK với `service_id`) | Thời điểm bắt đầu có hiệu lực. | Ghi lúc tạo dòng giá. Không đổi. | `2026-01-01 00:00:00` |
| `effective_to` `DATETIME NULL CHECK (NULL OR > effective_from)` | Thời điểm kết thúc hiệu lực. `NULL` = **giá đang áp dụng**. | Đổi 1 lần duy nhất từ `NULL` thành thời điểm đóng giá khi Admin ban hành giá mới. | `NULL` (đang áp dụng) hoặc `2026-12-01 00:00:00` |
| `change_reason` `VARCHAR(255) NULL` | Lý do điều chỉnh giá phục vụ kiểm toán. | Ghi lúc tạo dòng giá. | `Bảng giá khởi tạo`, `Điều chỉnh giá vật tư Q4/2026` |
| `created_by` `BINARY(16) NOT NULL LFK -> auth.users` | Admin thực hiện ban hành giá. | Ghi lúc tạo dòng giá. | `0x0195...` (Admin) |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo bản ghi giá. | Ghi 1 lần lúc tạo. | `2026-01-01 00:00:00` |

#### Bảng #18: `lab_test_items` — Danh mục chỉ số xét nghiệm

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `SMALLINT AUTO_INCREMENT PK` | Khóa chính chỉ số XN. | Tạo khi seed/thêm chỉ số. | `1` |
| `code` `VARCHAR(50) NOT NULL UK` | Mã chỉ số chuẩn y khoa. | Cố định sau khi tạo. | `WBC`, `RBC`, `HGB`, `PLT` |
| `name` `VARCHAR(100) NOT NULL` | Tên đầy đủ của chỉ số. | Admin cập nhật. | `Bạch cầu (White Blood Cells)` |
| `unit` `VARCHAR(30) NOT NULL` | Đơn vị đo chỉ số. | Admin cập nhật. | `10^9/L`, `10^12/L`, `g/dL` |
| `description` `VARCHAR(255) NULL` | Mô tả ý nghĩa chỉ số. | Admin cập nhật. | `Số lượng bạch cầu tổng số` |
| `is_active` `BOOLEAN NOT NULL DEFAULT TRUE` | Bật/tắt chỉ số. | Admin bật/tắt. | `1` (`TRUE`) |

#### Bảng #19: `service_lab_test_items` — Bảng nối Gói XN ↔ Chỉ số XN

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `service_id` `BINARY(16) PK, FK -> services(id)` | Dịch vụ xét nghiệm (ví dụ `LAB_CBC`). | Admin cấu hình danh sách chỉ số của gói XN. | `0x0195...` (`LAB_CBC`) |
| `lab_test_item_id` `SMALLINT PK, FK -> lab_test_items(id)` | Chỉ số thuộc gói XN đó. | Thêm/xóa khi Admin chỉnh sửa thành phần gói XN. | `1` (`WBC`), `2` (`RBC`), `3` (`HGB`), `4` (`PLT`) |

#### Bảng #20: `lab_test_reference_ranges` — Ngưỡng tham chiếu chỉ số theo loài

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `lab_test_item_id` `SMALLINT PK, FK -> lab_test_items(id)` | Chỉ số XN. | Ghi khi cấu hình ngưỡng. | `1` (`WBC`) |
| `species_id` `SMALLINT PK, FK -> species(id)` | Loài thú cưng áp dụng ngưỡng. | Ghi khi cấu hình ngưỡng. | `1` (`DOG`), `2` (`CAT`) |
| `min_value` `DECIMAL(8,2) NOT NULL CHECK (<= max_value)` | Ngưỡng dưới bình thường (dưới mức này hiển thị `LOW`). | Admin/chuyên môn cập nhật theo chuẩn máy xét nghiệm mới. | `6.00` (WBC Chó), `200.00` (PLT Chó) |
| `max_value` `DECIMAL(8,2) NOT NULL` | Ngưỡng trên bình thường (vượt mức này hiển thị `HIGH`). | Admin/chuyên môn cập nhật. | `17.00` (WBC Chó), `500.00` (PLT Chó) |

#### Bảng #21: `pets` — Hồ sơ thú cưng

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh thú cưng. | Tạo khi Chủ nuôi hoặc Lễ tân thêm thú cưng. Không đổi. | `0x0195...` |
| `owner_id` `BINARY(16) NOT NULL LFK -> auth.users` | Chủ sở hữu thú cưng. | Ghi lúc tạo; hiếm khi đổi (chỉ khi chuyển chủ). | `0x0195...` (Trần Minh Tuấn) |
| `owner_name_snapshot` `VARCHAR(150) NOT NULL` | Bản sao tên chủ nuôi để tra cứu tại quầy không cần gọi `auth-service`. | Tạo lúc thêm pet; tự cập nhật khi nhận `UserProfileUpdatedEvent`. | `Trần Minh Tuấn` |
| `owner_phone_snapshot` `VARCHAR(20) NOT NULL` | Bản sao SĐT chủ nuôi (có index để Lễ tân tìm nhanh bằng SĐT). | Tạo lúc thêm pet; tự cập nhật khi nhận `UserProfileUpdatedEvent`. | `0912345678` |
| `species_id` `SMALLINT NOT NULL FK -> species(id)` | Loài thú cưng (dùng tra cứu ngưỡng XN theo loài). | Ghi lúc tạo; sửa nếu nhập nhầm. | `1` (`DOG`), `2` (`CAT`) |
| `pet_code` `VARCHAR(50) NOT NULL UK` | Mã hồ sơ thú cưng dễ đọc cho quầy tiếp đón. | Hệ thống sinh lúc tạo. Không đổi. | `PET-2026-0001` |
| `name` `VARCHAR(100) NOT NULL` | Tên thú cưng. | Đổi khi chủ nuôi/Lễ tân sửa (phát `PetUpdatedEvent`). | `Milo`, `Mimi` |
| `breed` `VARCHAR(100) NULL` | Giống loài. | Sửa khi cập nhật hồ sơ pet. | `Corgi Pembroke`, `Mèo Anh lông ngắn` |
| `gender` `VARCHAR(10) NOT NULL DEFAULT 'UNKNOWN'` | Giới tính (`MALE` \| `FEMALE` \| `UNKNOWN`). | Sửa khi cập nhật hồ sơ pet. | `MALE`, `FEMALE` |
| `date_of_birth` `DATE NULL` | Ngày sinh để tính tuổi thú cưng. | Sửa khi cập nhật hồ sơ pet. | `2024-03-15` |
| `color` `VARCHAR(100) NULL` | Màu lông. | Sửa khi cập nhật hồ sơ pet. | `Vàng trắng`, `Xám xanh` |
| `is_neutered` `BOOLEAN NOT NULL DEFAULT FALSE` | Đã triệt sản hay chưa. | Đổi sang `TRUE` sau khi thú cưng triệt sản. | `0` (`FALSE`), `1` (`TRUE`) |
| `microchip_number` `VARCHAR(30) NULL UK` | Số chip định danh (nếu có gắn chip). | Cập nhật khi gắn chip. | `900118002345678` hoặc `NULL` |
| `identifying_characteristics` `TEXT NULL` | Đặc điểm nhận dạng riêng (vết sẹo, đốm lông...). | Sửa khi cập nhật hồ sơ. | `Có đốm trắng ở chóp đuôi` |
| `allergies` `TEXT NULL` | Tiền sử dị ứng thuốc/thức ăn — hiển thị cảnh báo nổi bật khi Bác sĩ kê đơn. | Bác sĩ/Chủ nuôi cập nhật khi phát hiện dị ứng. | `Dị ứng kháng sinh nhóm Penicillin` |
| `notes` `TEXT NULL` | Ghi chú tính cách/lưu ý khi tiếp xúc. | Cập nhật khi cần. | `Hơi nhát người lạ, cần đeo rọ mõm khi tiêm` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo hồ sơ. | Ghi 1 lần lúc tạo. | `2026-11-01 08:15:00` |
| `updated_at` `TIMESTAMP NOT NULL ON UPDATE CURRENT_TIMESTAMP` | Thời điểm sửa hồ sơ gần nhất. | MySQL tự cập nhật khi `UPDATE`. | `2026-11-20 09:00:00` |
| `deleted_at` `TIMESTAMP NULL` | Xóa mềm hồ sơ thú cưng (vẫn giữ lịch sử khám cũ). | Đổi từ `NULL` sang timestamp khi xóa pet. | `NULL` |

#### Bảng #22: `pet_visits` — Đợt khám (thông tin hành chính & trạng thái luồng)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh đợt khám. | Tạo khi Lễ tân check-in (từ lịch hẹn hoặc vãng lai). Không đổi. | `0x0195...` |
| `visit_code` `VARCHAR(50) NOT NULL UK` | Mã phiếu khám dễ đọc in trên phiếu chờ/bệnh án. | Hệ thống sinh lúc check-in. Không đổi. | `VST-20261125-0001` |
| `pet_id` `BINARY(16) NOT NULL FK -> pets(id)` | Thú cưng được khám. | Ghi lúc check-in. Không đổi. | `0x0195...` (`Milo`) |
| `appointment_id` `BINARY(16) NULL UK LFK -> appointment.appointments` | Liên kết 1–1 về lịch hẹn nếu check-in từ lịch đặt trước (`NULL` nếu khách vãng lai). | Ghi lúc check-in. Không đổi. | `0x0195...` hoặc `NULL` |
| `doctor_id` `BINARY(16) NULL LFK -> auth.users` | Bác sĩ phụ trách đợt khám (`NULL` nếu chưa phân công). | Gán lúc check-in hoặc Lễ tân/Admin phân công lại; đặt về `NULL` nếu Bác sĩ bị khóa tài khoản (`UserStatusChangedEvent`). | `0x0195...` (BS. Lê Hoàng Nam) |
| `doctor_name_snapshot` `VARCHAR(150) NULL` | Bản sao tên Bác sĩ tránh N+1 khi liệt kê danh sách ca khám. | Gán cùng `doctor_id`; tự cập nhật khi nhận `UserProfileUpdatedEvent`. | `BS. Lê Hoàng Nam` |
| `receptionist_id` `BINARY(16) NOT NULL LFK -> auth.users` | Lễ tân thực hiện tiếp đón check-in. | Ghi lúc check-in. Không đổi. | `0x0195...` (Lễ tân) |
| `is_emergency` `BOOLEAN NOT NULL DEFAULT FALSE` | Đánh dấu ca cấp cứu (ưu tiên `priority = 2` trên hàng đợi Redis, bỏ qua chờ thu phí trước nếu cần). | Ghi lúc check-in; có thể bật lên nếu thú cưng diễn biến nặng. | `0` (`FALSE`), `1` (`TRUE`) |
| `reason_for_visit` `TEXT NULL` | Lý do đến khám chủ nuôi khai báo với Lễ tân. | Ghi lúc check-in; Lễ tân có thể bổ sung trước khi khám. | `Bỏ ăn 2 ngày, nôn dịch vàng` |
| `status` `VARCHAR(20) NOT NULL DEFAULT 'WAITING'` | Trạng thái vòng đời đợt khám: `WAITING` → `IN_PROGRESS` → (`WAITING_RESULTS` → `RESULTS_READY`) → `WAITING_PAYMENT` → `COMPLETED` (hoặc `CANCELLED`). | Thay đổi qua từng bước nghiệp vụ: thu phí khám/gọi số, chỉ định CLS, KTV trả đủ kết quả, Bác sĩ chốt ca, Lễ tân thu đủ hóa đơn. | `WAITING`, `IN_PROGRESS`, `WAITING_RESULTS`, `RESULTS_READY`, `WAITING_PAYMENT`, `COMPLETED`, `CANCELLED` |
| `checked_in_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tiếp đón vào phòng khám. | Ghi 1 lần lúc check-in. | `2026-11-25 08:55:00` |
| `version` `BIGINT NOT NULL DEFAULT 0` | Khóa lạc quan (`@Version`) chống xung đột cập nhật đồng thời trạng thái đợt khám. | Tự tăng `+1` mỗi lần `UPDATE pet_visits`. | `0`, `1`, `2`, `3` |

#### Bảng #23: `vital_signs` — Sinh hiệu / Tiền trạm

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính lượt đo sinh hiệu. | Thêm mới mỗi lần Lễ tân/Điều dưỡng/Bác sĩ đo sinh hiệu. | `1` |
| `visit_id` `BINARY(16) NOT NULL FK -> pet_visits(id)` | Đợt khám tương ứng. | Ghi lúc tạo. Không đổi. | `0x0195...` |
| `weight_kg` `DECIMAL(5,2) NULL CHECK (> 0)` | Cân nặng (kg) — căn cứ tính liều thuốc & theo dõi tăng trưởng. | Ghi lúc đo (có thể thêm lượt đo mới). | `12.50` |
| `temperature_c` `DECIMAL(4,1) NULL CHECK (30..45)` | Thân nhiệt (°C) — phát hiện sốt/hạ thân nhiệt. | Ghi lúc đo. | `38.6` |
| `heart_rate_bpm` `SMALLINT NULL` | Nhịp tim (nhịp/phút). | Ghi lúc đo. | `110` |
| `respiratory_rate_bpm` `SMALLINT NULL` | Nhịp thở (lần/phút). | Ghi lúc đo. | `24` |
| `body_condition_score` `TINYINT NULL CHECK (1..9)` | Điểm thể trạng BCS thang 1–9 (5 = lý tưởng). | Ghi lúc đo. | `5` |
| `mucous_membrane_color` `VARCHAR(30) NULL` | Màu niêm mạc mắt/lợi (đánh giá thiếu máu, sốc). | Ghi lúc đo. | `Hồng`, `Nhợt nhạt`, `Vàng` |
| `capillary_refill_sec` `DECIMAL(3,1) NULL` | Thời gian làm đầy mao mạch CRT (giây, bình thường < 2s). | Ghi lúc đo. | `1.5` |
| `notes` `VARCHAR(255) NULL` | Ghi chú thêm khi đo. | Ghi lúc đo. | `Hơi run nhẹ do lo lắng` |
| `recorded_by` `BINARY(16) NOT NULL LFK -> auth.users` | Nhân viên thực hiện đo. | Ghi lúc đo. Không đổi. | `0x0195...` |
| `recorded_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm đo sinh hiệu. | Ghi 1 lần lúc tạo. | `2026-11-25 08:58:00` |

#### Bảng #24: `medical_records` — Hồ sơ bệnh án chuyên môn (1–1 Shared PK với `pet_visits`)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `visit_id` `BINARY(16) PK, FK -> pet_visits(id)` | Khóa chính chia sẻ với `pet_visits`. | Tạo khi Bác sĩ bắt đầu khám (`IN_PROGRESS`). Không đổi. | `0x0195...` |
| `anamnesis` `TEXT NULL` | Bệnh sử chi tiết, triệu chứng do chủ nuôi mô tả. | Bác sĩ cập nhật trong pha khám; khóa khi ca `COMPLETED`. | `Nôn 3 lần từ tối qua, phân hơi lỏng, vẫn uống nước` |
| `clinical_findings` `TEXT NULL` | Kết quả khám lâm sàng (nghe tim phổi, sờ nắn ổ bụng...). | Bác sĩ cập nhật trong pha khám. | `Bụng mềm, ấn vùng thượng vị có phản ứng đau nhẹ, không sốt` |
| `preliminary_diagnosis` `TEXT NULL` | Chẩn đoán sơ bộ (pha 1, trước khi có kết quả XN/CĐHA). | Bác sĩ ghi trước khi chỉ định CLS. | `Nghi ngờ viêm dạ dày - ruột cấp` |
| `final_diagnosis` `TEXT NULL` | Chẩn đoán xác định (pha 2, sau khi đọc kết quả CLS). | Bác sĩ chốt trước khi kết thúc khám. | `Viêm dạ dày cấp tính, chưa có dấu hiệu xuất huyết` |
| `treatment_plan` `TEXT NULL` | Phác đồ điều trị tổng thể. | Bác sĩ ghi khi chốt khám. | `Tiêm chống nôn, uống kháng sinh 5 ngày, ăn cháo loãng` |
| `doctor_advice` `TEXT NULL` | Dặn dò chủ nuôi chăm sóc tại nhà. | Bác sĩ ghi khi chốt khám. | `Chia nhỏ 4 bữa/ngày, không cho ăn đồ dầu mỡ, theo dõi phân` |
| `follow_up_date` `DATE NULL` | Ngày hẹn tái khám dự kiến. | Bác sĩ chọn khi chốt khám. | `2026-12-02` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm mở bệnh án. | Ghi 1 lần lúc tạo. | `2026-11-25 09:05:00` |
| `updated_at` `TIMESTAMP NOT NULL ON UPDATE CURRENT_TIMESTAMP` | Thời điểm Bác sĩ lưu bệnh án gần nhất. | MySQL tự cập nhật mỗi lần lưu nháp/chốt. | `2026-11-25 09:42:00` |
| `version` `BIGINT NOT NULL DEFAULT 0` | Khóa lạc quan chống ghi đè nếu Bác sĩ mở nhiều tab. | Tự tăng `+1` mỗi lần `UPDATE`. | `0`, `1`, `2` |

#### Bảng #25: `pet_visit_status_histories` — Audit trail trạng thái đợt khám

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng lịch sử. | Chỉ `INSERT` (append-only) mỗi khi `pet_visits.status` đổi. | `1` |
| `visit_id` `BINARY(16) NOT NULL FK -> pet_visits(id) ON DELETE CASCADE` | Đợt khám chuyển trạng thái. | Ghi lúc tạo log. | `0x0195...` |
| `from_status` `VARCHAR(20) NULL` | Trạng thái trước đó (`NULL` ở lần tạo đầu tiên). | Ghi lúc tạo log. | `NULL`, `WAITING`, `IN_PROGRESS` |
| `to_status` `VARCHAR(20) NOT NULL` | Trạng thái mới chuyển sang. | Ghi lúc tạo log. | `WAITING`, `IN_PROGRESS`, `WAITING_RESULTS`, `COMPLETED` |
| `changed_by_user_id` `BINARY(16) NULL LFK -> auth.users` | Người thực hiện thao tác (`NULL` nếu hệ thống tự chuyển, ví dụ sau khi trả đủ CLS). | Ghi lúc tạo log. | `0x0195...` hoặc `NULL` |
| `notes` `TEXT NULL` | Ghi chú/lý do chuyển trạng thái (đặc biệt khi hủy ca). | Ghi lúc tạo log. | `Bác sĩ gọi vào phòng khám P101` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm chuyển trạng thái. | Ghi 1 lần lúc tạo. | `2026-11-25 09:05:00` |

#### Bảng #26: `visit_service_details` — Chỉ định dịch vụ trong đợt khám

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh dòng chỉ định dịch vụ. | Tạo khi Lễ tân tạo phí khám hoặc Bác sĩ chỉ định thêm dịch vụ. Không đổi. | `0x0195...` |
| `visit_id` `BINARY(16) NOT NULL FK -> pet_visits(id)` | Đợt khám chứa chỉ định này. | Ghi lúc tạo. Không đổi. | `0x0195...` |
| `service_id` `BINARY(16) NOT NULL FK -> services(id)` | Dịch vụ được chỉ định. | Ghi lúc tạo. Không đổi. | `0x0195...` (`LAB_CBC`) |
| `quantity` `INT NOT NULL DEFAULT 1 CHECK (> 0)` | Số lượng thực hiện (ví dụ: chụp X-quang `2` tư thế). | Ghi lúc chỉ định; có thể sửa khi chưa `PAID`/chưa làm. | `1`, `2` |
| `status` `VARCHAR(20) NOT NULL DEFAULT 'PENDING'` | Tiến độ chuyên môn: `PENDING` → `IN_PROGRESS` → `COMPLETED` (hoặc `CANCELLED`). | Cập nhật khi KTV bắt đầu làm, trả kết quả, Bác sĩ hoàn thành thủ thuật, hoặc hủy chỉ định. | `PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |
| `notes` `TEXT NULL` | Yêu cầu chuyên môn của Bác sĩ cho KTV (ví dụ vùng cần chụp). | Bác sĩ nhập lúc chỉ định. | `Chụp X-quang vùng ngực tư thế nghiêng phải và nằm ngửa` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo chỉ định. | Ghi 1 lần lúc tạo. | `2026-11-25 09:12:00` |
| `version` `BIGINT NOT NULL DEFAULT 0` | Khóa lạc quan chống cập nhật tiến độ đồng thời. | Tự tăng `+1` mỗi lần `UPDATE`. | `0`, `1` |

#### Bảng #27: `visit_service_detail_histories` — Audit trail tiến độ dịch vụ

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng audit. | Chỉ `INSERT` mỗi khi có hành động lên chỉ định. | `1` |
| `visit_service_detail_id` `BINARY(16) NOT NULL FK -> visit_service_details(id) ON DELETE CASCADE` | Chỉ định dịch vụ bị tác động. | Ghi lúc tạo log. | `0x0195...` |
| `from_status` `VARCHAR(20) NULL` | Trạng thái cũ (`NULL` khi mới chỉ định). | Ghi lúc tạo log. | `NULL`, `PENDING`, `IN_PROGRESS` |
| `to_status` `VARCHAR(20) NOT NULL` | Trạng thái mới. | Ghi lúc tạo log. | `PENDING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED` |
| `action` `VARCHAR(30) NOT NULL` | Tên hành động nghiệp vụ: `ORDERED` \| `START_PROCESSING` \| `SAMPLE_COLLECTED` \| `COMPLETED` \| `CANCELLED`. | Ghi lúc tạo log. | `ORDERED`, `START_PROCESSING`, `COMPLETED` |
| `changed_by_user_id` `BINARY(16) NOT NULL LFK -> auth.users` | Người thực hiện hành động (Bác sĩ, KTV XN, KTV CĐHA, Lễ tân). | Ghi lúc tạo log. | `0x0195...` |
| `reason` `TEXT NULL` | Lý do (bắt buộc khi `CANCELLED`). | Ghi lúc tạo log. | `Chủ nuôi không muốn chụp X-quang nữa` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm thực hiện. | Ghi 1 lần lúc tạo. | `2026-11-25 09:25:00` |

#### Bảng #28: `lab_test_results` — Kết quả từng chỉ số xét nghiệm

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng kết quả. | Tạo khi KTV XN nhập kết quả cho từng chỉ số trong gói. | `1` |
| `visit_service_detail_id` `BINARY(16) NOT NULL FK -> visit_service_details(id)` (UK với `lab_test_item_id`) | Chỉ định xét nghiệm tương ứng. | Ghi lúc tạo. Không đổi. | `0x0195...` |
| `lab_test_item_id` `SMALLINT NOT NULL FK -> lab_test_items(id)` | Chỉ số được đo (`WBC`, `RBC`...). | Ghi lúc tạo. Không đổi. | `1` (`WBC`) |
| `result_value` `DECIMAL(8,2) NOT NULL` | Giá trị đo được thực tế từ máy xét nghiệm. | KTV XN nhập (có thể sửa trước khi chốt hoàn tất). | `19.40` (cao hơn ngưỡng Chó `6.00–17.00`) |
| `min_value_snapshot` `DECIMAL(8,2) NOT NULL` | Snapshot ngưỡng dưới tại thời điểm làm XN (tránh sai lệch lịch sử nếu danh mục ngưỡng đổi sau này). | Hệ thống sao chép từ `lab_test_reference_ranges` lúc lưu kết quả. Không đổi. | `6.00` |
| `max_value_snapshot` `DECIMAL(8,2) NOT NULL` | Snapshot ngưỡng trên tại thời điểm làm XN. | Hệ thống sao chép từ `lab_test_reference_ranges` lúc lưu kết quả. Không đổi. | `17.00` |
| `performed_by` `BINARY(16) NOT NULL LFK -> auth.users` | KTV xét nghiệm thực hiện. | Ghi lúc lưu kết quả. | `0x0195...` (KTV XN) |
| `notes` `TEXT NULL` | Ghi chú mẫu bệnh phẩm/nhận xét của KTV. | KTV nhập khi cần. | `Mẫu hơi tán huyết nhẹ` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm trả kết quả chỉ số. | Ghi 1 lần lúc tạo. | `2026-11-25 09:35:00` |

#### Bảng #29: `imaging_results` — Kết quả Chẩn đoán hình ảnh

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh phiếu kết quả CĐHA. | Tạo khi KTV CĐHA nhập kết quả. Không đổi. | `0x0195...` |
| `visit_service_detail_id` `BINARY(16) NOT NULL UK FK -> visit_service_details(id)` | Liên kết 1–1 với chỉ định CĐHA. | Ghi lúc tạo. Không đổi. | `0x0195...` |
| `description` `TEXT NOT NULL` | Mô tả chi tiết hình ảnh siêu âm/X-quang. | KTV CĐHA nhập và có thể cập nhật trước khi hoàn tất. | `Thành dạ dày hơi dày nhẹ 4.2mm, không thấy dị vật cản quang, gan thận bình thường` |
| `conclusion` `TEXT NOT NULL` | Kết luận tóm tắt cho Bác sĩ đọc nhanh. | KTV CĐHA nhập. | `Hình ảnh gợi ý viêm dạ dày cấp, không tắc ruột` |
| `performed_by` `BINARY(16) NOT NULL LFK -> auth.users` | KTV CĐHA thực hiện. | Ghi lúc tạo. | `0x0195...` (KTV CĐHA) |
| `performed_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm trả kết quả CĐHA. | Ghi lúc tạo. | `2026-11-25 09:40:00` |

#### Bảng #30: `imaging_attachments` — Tệp ảnh CĐHA đính kèm

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh tệp ảnh (khó đoán URL tải). | Tạo khi KTV upload ảnh. Không đổi. | `0x0195...` |
| `imaging_result_id` `BINARY(16) NOT NULL FK -> imaging_results(id) ON DELETE CASCADE` | Phiếu kết quả CĐHA sở hữu ảnh. | Ghi lúc upload. Không đổi. | `0x0195...` |
| `file_key` `VARCHAR(255) NOT NULL UK` | Đường dẫn tương đối trên Object Storage/Docker Volume; URL có chữ ký được sinh lúc đọc. | Hệ thống sinh lúc upload. Không đổi. | `imaging/2026/11/0195a3f1-....jpg` |
| `original_file_name` `VARCHAR(255) NOT NULL` | Tên tệp gốc lúc KTV chọn tải lên. | Ghi lúc upload. | `sieu_am_o_bung_milo_01.jpg` |
| `content_type` `VARCHAR(100) NOT NULL` | MIME type của tệp. | Ghi lúc upload. | `image/jpeg`, `image/png` |
| `file_size` `BIGINT NOT NULL CHECK (> 0)` | Kích thước tệp tính bằng byte. | Ghi lúc upload. | `485120` (~474 KB) |
| `uploaded_by` `BINARY(16) NOT NULL LFK -> auth.users` | Người tải ảnh lên. | Ghi lúc upload. | `0x0195...` (KTV CĐHA) |
| `uploaded_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tải lên. | Ghi 1 lần lúc tạo. | `2026-11-25 09:39:10` |

#### Bảng #31: `service_invoices` — Hóa đơn dịch vụ (1–1 với `visit_service_details`)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh hóa đơn dịch vụ. | Tạo tự động ngay khi tạo `visit_service_details`. Không đổi. | `0x0195...` |
| `invoice_code` `VARCHAR(50) NOT NULL UK` | Mã hóa đơn in trên biên lai. | Hệ thống sinh lúc tạo. Không đổi. | `SINV-20261125-0001` |
| `visit_service_detail_id` `BINARY(16) NOT NULL UK FK -> visit_service_details(id)` | Liên kết 1–1 với chỉ định dịch vụ. | Ghi lúc tạo. Không đổi. | `0x0195...` |
| `unit_price` `DECIMAL(12,2) NOT NULL CHECK (>= 0)` | **Snapshot đơn giá** từ `service_prices` hiệu lực tại thời điểm chỉ định (không đổi nếu bảng giá tăng/giảm sau này). | Ghi lúc tạo hóa đơn. Không đổi. | `250000.00` |
| `vat_rate` `DECIMAL(4,2) NOT NULL DEFAULT 0.00 CHECK (0..1)` | **Snapshot thuế suất VAT** tại thời điểm chỉ định. | Ghi lúc tạo hóa đơn. Không đổi. | `0.00` |
| `discount_amount` `DECIMAL(12,2) NOT NULL DEFAULT 0.00 CHECK (>= 0)` | Số tiền giảm giá (VNĐ) áp dụng cho hóa đơn này. | Lễ tân có thể nhập trước khi xác nhận `PAID`. | `0.00`, `20000.00` |
| `payment_status` `VARCHAR(20) NOT NULL DEFAULT 'PENDING'` | Trạng thái thanh toán: `PENDING` \| `PAID` \| `CANCELLED` \| `REFUNDED`. | `PENDING` → `PAID` khi Lễ tân thu tiền (phát `ServiceInvoicePaidEvent` + phát phiếu xếp hàng nếu cần); `PENDING` → `CANCELLED` nếu hủy chưa thu; `PAID` → `REFUNDED` khi hoàn tiền dịch vụ hủy (phát `ServiceInvoiceRefundedEvent`). | `PENDING`, `PAID`, `REFUNDED` |
| `cashier_id` `BINARY(16) NULL LFK -> auth.users` | Lễ tân xác nhận thu tiền. | Đổi từ `NULL` sang ID Lễ tân khi chuyển `PAID`. | `0x0195...` (Lễ tân) |
| `paid_at` `TIMESTAMP NULL` | Thời điểm thu tiền thành công (dùng làm ngày ghi nhận doanh thu). | Đổi từ `NULL` sang timestamp khi chuyển `PAID`. | `2026-11-25 09:15:30` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo hóa đơn. | Ghi 1 lần lúc tạo. | `2026-11-25 09:12:00` |
| `version` `BIGINT NOT NULL DEFAULT 0` | Khóa lạc quan chống thu tiền hoặc hoàn tiền 2 lần đồng thời. | Tự tăng `+1` mỗi lần `UPDATE`. | `0`, `1` |

> **Lưu ý chuẩn hóa 3NF:** `service_invoices` **không lưu** `total_amount` hay `payable_amount` vì đó là giá trị dẫn xuất từ `visit_service_details.quantity`, `unit_price`, `vat_rate`, `discount_amount`. Mọi truy vấn đọc số tiền dùng VIEW `v_service_invoice_amounts`.

#### Bảng #32: `prescriptions` — Đơn thuốc (0..1 / đợt khám)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh đơn thuốc (được truyền qua `PrescriptionCreatedEvent` sang `billing-pharmacy-service`). | Tạo khi Bác sĩ kê đơn cho đợt khám. Không đổi. | `0x0195...` |
| `visit_id` `BINARY(16) NOT NULL UK FK -> pet_visits(id)` | Liên kết 1–1 với đợt khám. | Ghi lúc tạo đơn. Không đổi. | `0x0195...` |
| `doctor_notes` `TEXT NULL` | Ghi chú chung cho cả đơn thuốc. | Bác sĩ sửa được khi đợt khám còn `IN_PROGRESS` / `RESULTS_READY`; khóa khi chốt ca. | `Uống sau ăn 30 phút, nhớ uống đủ liều kháng sinh` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo đơn thuốc. | Ghi 1 lần lúc tạo. | `2026-11-25 09:45:00` |

#### Bảng #33: `prescription_items` — Chi tiết từng thuốc được kê

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng thuốc trong đơn. | Thêm/xóa khi Bác sĩ chỉnh sửa đơn trước lúc chốt ca. | `1` |
| `prescription_id` `BINARY(16) NOT NULL FK -> prescriptions(id) ON DELETE CASCADE` | Đơn thuốc cha. | Ghi lúc thêm dòng. Không đổi. | `0x0195...` |
| `medicine_id` `BINARY(16) NOT NULL LFK -> billing_pharmacy.medicines` (UK với `prescription_id`) | Tham chiếu logic sang danh mục thuốc ở `billing-pharmacy-service`. | Ghi lúc Bác sĩ chọn thuốc. Không đổi. | `0x0195...` (`MED_AMOX`) |
| `medicine_name_snapshot` `VARCHAR(150) NOT NULL` | Tên thuốc chụp lại lúc kê để bệnh án đọc độc lập không cần gọi `billing-pharmacy`. | Ghi lúc thêm dòng từ danh mục thuốc. | `Clavamox 250mg` |
| `unit_snapshot` `VARCHAR(30) NOT NULL` | Đơn vị tính chụp lại lúc kê. | Ghi lúc thêm dòng. | `Viên`, `Lọ` |
| `quantity` `INT NOT NULL CHECK (> 0)` | Số lượng Bác sĩ kê cho liệu trình. | Bác sĩ sửa trước khi chốt ca. | `10` |
| `dosage` `VARCHAR(100) NOT NULL` | Liều dùng mỗi lần. | Bác sĩ nhập. | `1 viên / lần` |
| `frequency` `VARCHAR(100) NOT NULL` | Tần suất dùng trong ngày. | Bác sĩ nhập. | `2 lần / ngày (sáng, tối)` |
| `duration_days` `INT NOT NULL CHECK (> 0)` | Số ngày dùng thuốc. | Bác sĩ nhập. | `5` |
| `instructions` `TEXT NULL` | Hướng dẫn cách dùng riêng cho thuốc này. | Bác sĩ nhập. | `Cho uống nguyên viên hoặc nghiền trộn thức ăn ướt` |

#### Bảng #34: `queue_ticket_histories` — Lịch sử phiếu xếp hàng đã kết thúc

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính bản ghi lịch sử phiếu. | Chỉ `INSERT` 1 lần khi phiếu chuyển `DONE` hoặc `CANCELLED` trên Redis (ghi trong cùng giao dịch cập nhật trạng thái đợt khám/dịch vụ). | `1` |
| `ticket_id` `BINARY(16) NOT NULL UK` | UUIDv7 sinh lúc phát phiếu trên Redis; `UNIQUE` chống ghi trùng. | Ghi lúc kết thúc phiếu. | `0x0195...` |
| `queue_type` `VARCHAR(20) NOT NULL` | Loại hàng đợi: `DOCTOR` \| `LABORATORY` \| `IMAGING`. | Ghi lúc kết thúc phiếu. | `DOCTOR`, `LABORATORY`, `IMAGING` |
| `service_date` `DATE NOT NULL` (UK với `queue_type, ticket_no`) | Ngày làm việc của phiếu xếp hàng. | Ghi lúc kết thúc phiếu. | `2026-11-25` |
| `ticket_no` `INT NOT NULL` | Số thứ tự phiếu tăng dần theo ngày & loại hàng đợi (từ `queue:seq` trên Redis). | Ghi lúc kết thúc phiếu. | `1`, `2`, `15` |
| `visit_id` `BINARY(16) NOT NULL FK -> pet_visits(id)` | Đợt khám tương ứng. | Ghi lúc kết thúc phiếu. | `0x0195...` |
| `doctor_id` `BINARY(16) NULL LFK -> auth.users` | Bác sĩ phục vụ (chỉ có giá trị khi `queue_type = 'DOCTOR'`). | Ghi lúc kết thúc phiếu. | `0x0195...` hoặc `NULL` |
| `priority` `TINYINT NOT NULL DEFAULT 0 CHECK (0..2)` | Mức ưu tiên: `2` = Cấp cứu, `1` = Quay lại sau khi có kết quả CLS, `0` = Thường. | Ghi lúc kết thúc phiếu. | `0`, `1`, `2` |
| `final_status` `VARCHAR(20) NOT NULL` | Trạng thái kết thúc của phiếu: `DONE` \| `CANCELLED`. | Ghi lúc kết thúc phiếu. | `DONE`, `CANCELLED` |
| `issued_at` `TIMESTAMP NOT NULL` | Thời điểm phát phiếu lên hàng đợi. | Sao chép từ Redis lúc kết thúc phiếu. | `2026-11-25 08:56:00` |
| `issued_by` `BINARY(16) NULL LFK -> auth.users` | Người phát phiếu (`NULL` nếu hệ thống tự phát sau khi thu tiền). | Sao chép từ Redis. | `0x0195...` hoặc `NULL` |
| `called_count` `SMALLINT NOT NULL DEFAULT 0` | Số lần đã bấm gọi số/loa trên màn hình hàng đợi. | Sao chép từ Redis lúc kết thúc phiếu. | `1`, `2` |
| `started_at` `TIMESTAMP NULL` | Thời điểm bắt đầu phục vụ (`IN_SERVICE`), dùng tính thời gian chờ `started_at - issued_at`. | Sao chép từ Redis (`NULL` nếu bị hủy khi còn đang `WAITING`). | `2026-11-25 09:05:00` |
| `ended_at` `TIMESTAMP NOT NULL` | Thời điểm phiếu hoàn tất hoặc bị hủy. | Ghi lúc kết thúc phiếu. | `2026-11-25 09:48:00` |
| `cancel_reason` `VARCHAR(255) NULL` | Lý do hủy phiếu (nếu `final_status = 'CANCELLED'`). | Ghi lúc hủy phiếu. | `Khách hủy ca khám trước khi vào phòng` hoặc `NULL` |

#### Bảng #35: `queue_ticket_history_items` — Các dịch vụ CLS thuộc 1 phiếu hàng đợi

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `history_id` `BIGINT PK, FK -> queue_ticket_histories(id) ON DELETE CASCADE` | Phiếu hàng đợi XN/CĐHA đã kết thúc. | Ghi 1 lần khi lưu lịch sử phiếu XN/CĐHA. | `12` |
| `visit_service_detail_id` `BINARY(16) PK, FK -> visit_service_details(id)` | Chỉ định dịch vụ CLS nằm trong phiếu đó. | Ghi 1 lần khi lưu lịch sử phiếu. | `0x0195...` (`LAB_CBC`) |

#### Bảng #36 (`outbox_events`) & #37 (`processed_events`)
Cấu trúc giống [Mục 7.1](#71-bảng-outbox_events-trên-4-csdl-auth-appointment-clinical-billing_pharmacy) và [Mục 7.2](#72-bảng-processed_events-trên-4-csdl-appointment-clinical-billing_pharmacy-reporting).
- **Phát (`outbox_events`):** `PetUpdatedEvent`, `VisitCheckedInEvent`, `ServiceInvoicePaidEvent`, `ServiceInvoiceRefundedEvent`, `ParaclinicalResultsReadyEvent`, `PrescriptionCreatedEvent`, `VisitCompletedEvent`, `VisitCancelledEvent`.
- **Nhận (`processed_events`):** `UserProfileUpdatedEvent`, `UserStatusChangedEvent`.

### 4.6. Các VIEW trong `pet_clinic_clinical_db`

| Tên VIEW | Nguồn dữ liệu | Cột tính toán & Công dụng |
|---|---|---|
| `v_service_invoice_amounts` | `service_invoices` JOIN `visit_service_details`, `services`, `service_categories` | Tính động `amount_before_vat = quantity * unit_price`, `vat_amount = quantity * unit_price * vat_rate`, `payable_amount = quantity * unit_price * (1 + vat_rate) - discount_amount` (đều làm tròn 2 chữ số). Đảm bảo chuẩn 3NF, không lưu số tiền dẫn xuất. |
| `v_current_service_prices` | `services` JOIN `service_categories`, `service_prices` | Lọc nhanh danh sách dịch vụ kèm **giá đang hiệu lực tại thời điểm `NOW()`** (`effective_from <= NOW() AND (effective_to IS NULL OR effective_to > NOW())`). |


---

## 5. CSDL `pet_clinic_billing_pharmacy_db` (`billing-pharmacy-service`, 10 bảng + 2 VIEW)

CSDL quản lý danh mục thuốc, hoạt chất, lịch sử giá bán thuốc, tồn kho thời gian thực, hóa đơn thuốc nháp/đã thu và sổ cái biến động kho.

### 5.1. Sơ đồ ERD

```mermaid
erDiagram
    medicine_categories ||--o{ medicines : "phân nhóm"
    medicines ||--o{ medicine_ingredients : "hoạt chất"
    medicines ||--o{ medicine_prices : "lịch sử giá"
    medicines ||--|| medicine_stocks : "1-1 Shared PK (tồn kho)"
    medicines ||--o{ medicine_invoice_items : "dòng bán thuốc"
    medicine_invoices ||--o{ medicine_invoice_items : "chi tiết hóa đơn"
    medicines ||--o{ inventory_transactions : "nhật ký nhập/xuất"
    medicine_invoices ||--o{ inventory_transactions : "xuất bán (EXPORT_SALE)"

    medicine_categories {
        SMALLINT id PK
        VARCHAR code UK
        VARCHAR name
        BOOLEAN is_active
    }
    medicines {
        BINARY_16 id PK
        SMALLINT category_id FK
        VARCHAR code UK
        VARCHAR name
        VARCHAR base_unit
        INT min_stock_alert
    }
    medicine_ingredients {
        BIGINT id PK
        BINARY_16 medicine_id FK
        VARCHAR ingredient_name
        DECIMAL strength_value
        VARCHAR strength_unit
    }
    medicine_prices {
        BIGINT id PK
        BINARY_16 medicine_id FK
        DECIMAL sale_price
        DECIMAL vat_rate
        DATETIME effective_from
        DATETIME effective_to
    }
    medicine_stocks {
        BINARY_16 medicine_id PK,FK
        INT quantity_on_hand
        BIGINT version
    }
    medicine_invoices {
        BINARY_16 id PK
        VARCHAR invoice_code UK
        BINARY_16 prescription_id UK "LFK clinical.prescriptions"
        BINARY_16 visit_id "LFK clinical.pet_visits"
        VARCHAR payment_status
        BIGINT version
    }
    medicine_invoice_items {
        BIGINT id PK
        BINARY_16 medicine_invoice_id FK
        BINARY_16 medicine_id FK
        INT prescribed_quantity
        INT quantity
        DECIMAL unit_price
    }
    inventory_transactions {
        BIGINT id PK
        BINARY_16 medicine_id FK
        VARCHAR transaction_type
        INT quantity
        BINARY_16 medicine_invoice_id FK
    }
```

### 5.2. Giải thích các quan hệ quan trọng

1. **`medicines` — `medicine_stocks` (1–1, Shared PK):** Tách bảng tồn kho khỏi bảng danh mục thuốc vì `medicine_stocks` bị khóa dòng và cập nhật liên tục mỗi khi bán/nhập thuốc, tránh làm khóa đọc/ghi bảng `medicines`. Đây là **phi chuẩn hóa có chủ đích**: luôn duy trì bất biến `medicine_stocks.quantity_on_hand = SUM(inventory_transactions.quantity)` để trừ kho nguyên tử (`WHERE quantity_on_hand >= :qty`) mà không cần cộng toàn bộ nhật ký.
2. **`medicines` — `medicine_prices` (1–N, Effective-Dated):** Giống hệt cơ chế `service_prices`: đổi giá = đóng dòng cũ (`effective_to = now`) + chèn dòng mới.
3. **`medicine_invoices` ↔ `clinical.prescriptions` (1–1 Logic via `prescription_id UK`):** Khi Bác sĩ chốt ca có đơn thuốc, `clinical-service` phát `PrescriptionCreatedEvent` → `billing-pharmacy-service` tự tạo 1 hóa đơn thuốc nháp (`PENDING`). Nếu khách mua tại quầy: thu tiền + trừ `medicine_stocks` + ghi `inventory_transactions` (`EXPORT_SALE`) trong **cùng 1 giao dịch ACID**; nếu khách mua ngoài: hủy hóa đơn nháp (`CANCELLED`).
4. **`medicine_invoices` — `inventory_transactions` (1–N, optional FK):** Chỉ các giao dịch xuất bán (`EXPORT_SALE`) mới trỏ `medicine_invoice_id`; giao dịch nhập kho (`IMPORT`) và kiểm kê (`ADJUSTMENT`) để `NULL`.

---

### 5.3. Chi tiết từng bảng trong `pet_clinic_billing_pharmacy_db`

#### Bảng #38: `medicine_categories` — Nhóm thuốc

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `SMALLINT AUTO_INCREMENT PK` | Khóa chính nhóm thuốc. | Tạo khi seed hoặc Admin thêm nhóm. | `1` |
| `code` `VARCHAR(30) NOT NULL UK` | Mã nhóm chuẩn hóa cho lọc & báo cáo. | Cố định sau khi tạo. | `ANTIBIOTIC`, `VACCINE`, `ANTIPARASITIC`, `SUPPLEMENT` |
| `name` `VARCHAR(100) NOT NULL` | Tên nhóm thuốc hiển thị. | Admin cập nhật. | `Kháng sinh`, `Vắc-xin`, `Thuốc trị ký sinh trùng` |
| `is_active` `BOOLEAN NOT NULL DEFAULT TRUE` | Bật/tắt nhóm thuốc. | Admin bật/tắt. | `1` (`TRUE`) |

#### Bảng #39: `medicines` — Danh mục thuốc & quy cách (không chứa giá, không chứa tồn kho)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh thuốc. | Tạo khi seed hoặc Admin thêm thuốc. Không đổi. | `0x0195...` |
| `category_id` `SMALLINT NOT NULL FK -> medicine_categories(id)` | Nhóm thuốc. | Admin chuyển nhóm thuốc. | `1` (`ANTIBIOTIC`) |
| `code` `VARCHAR(50) NOT NULL UK` | Mã thuốc duy nhất. | Tạo lúc thêm thuốc. | `MED_AMOX`, `MED_VANG_7B`, `MED_PURE_4B`, `MED_DRON_DOG` |
| `name` `VARCHAR(150) NOT NULL` | Tên thương mại của thuốc. | Admin cập nhật. | `Clavamox 250mg`, `Vaccine Vanguard Plus 5/L (7 bệnh)` |
| `dosage_form` `VARCHAR(50) NOT NULL` | Dạng bào chế. | Admin cập nhật. | `Viên nén`, `Lọ tiêm đông khô` |
| `strength` `VARCHAR(50) NULL` | Hàm lượng tổng hiển thị nhanh. | Admin cập nhật. | `250mg`, `1 liều`, `NULL` |
| `base_unit` `VARCHAR(30) NOT NULL` | Đơn vị bán lẻ & quản lý tồn kho nhỏ nhất. | Ghi lúc tạo (tránh đổi khi đã có tồn kho). | `Viên`, `Lọ`, `Ống` |
| `packaging_spec` `VARCHAR(150) NOT NULL` | Quy cách đóng gói của nhà sản xuất. | Admin cập nhật. | `Hộp 10 vỉ x 10 viên`, `Hộp 25 liều (lọ vaccine + lọ dung môi)` |
| `manufacturer` `VARCHAR(150) NULL` | Hãng sản xuất. | Admin cập nhật. | `Zoetis`, `Boehringer Ingelheim`, `Elanco` |
| `country_of_origin` `VARCHAR(100) NULL` | Quốc gia sản xuất. | Admin cập nhật. | `Hoa Kỳ`, `Pháp`, `Đức` |
| `registration_number` `VARCHAR(50) NULL` | Số đăng ký lưu hành thuốc thú y. | Admin cập nhật. | `ZO-2026-0891` hoặc `NULL` |
| `storage_conditions` `VARCHAR(255) NULL` | Điều kiện bảo quản (dây chuyền lạnh, nhiệt độ phòng...). | Admin cập nhật. | `Bảo quản lạnh 2 - 8 độ C`, `Nơi khô ráo, dưới 25 độ C` |
| `requires_prescription` `BOOLEAN NOT NULL DEFAULT TRUE` | Thuốc kê đơn (`TRUE`) hay không kê đơn (`FALSE`). | Admin cấu hình. | `1` (Clavamox), `0` (Drontal Plus) |
| `min_stock_alert` `INT NOT NULL DEFAULT 10 CHECK (>= 0)` | Ngưỡng cảnh báo sắp hết hàng; khi `quantity_on_hand <= min_stock_alert` sẽ phát `MedicineLowStockEvent`. | Admin điều chỉnh theo tốc độ tiêu thụ. | `20`, `10`, `15` |
| `is_active` `BOOLEAN NOT NULL DEFAULT TRUE` | Ngừng kinh doanh (xóa mềm để hóa đơn cũ vẫn tra cứu được). | Admin ẩn/hiện thuốc. | `1` (`TRUE`) |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo thuốc. | Ghi 1 lần lúc tạo. | `2026-01-01 00:00:00` |
| `updated_at` `TIMESTAMP NOT NULL ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật gần nhất. | MySQL tự cập nhật khi `UPDATE`. | `2026-11-18 10:00:00` |

#### Bảng #40: `medicine_ingredients` — Thành phần hoạt chất của thuốc

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng hoạt chất. | Thêm/xóa khi Admin khai báo thành phần thuốc. | `1` |
| `medicine_id` `BINARY(16) NOT NULL FK -> medicines(id) ON DELETE CASCADE` | Thuốc chứa hoạt chất này. | Ghi lúc tạo. | `0x0195...` (`Clavamox 250mg`) |
| `ingredient_name` `VARCHAR(150) NOT NULL` (UK với `medicine_id`) | Tên hoạt chất (giúp Bác sĩ đối chiếu với tiền sử dị ứng `pets.allergies`). | Admin cập nhật. | `Amoxicillin`, `Clavulanic acid`, `Praziquantel` |
| `strength_value` `DECIMAL(10,3) NULL` | Hàm lượng số của hoạt chất (có thể `NULL` với vắc-xin). | Admin cập nhật. | `200.000`, `50.000`, `NULL` |
| `strength_unit` `VARCHAR(20) NULL` | Đơn vị đo hàm lượng hoạt chất. | Admin cập nhật. | `mg`, `ml`, `IU`, `NULL` |

#### Bảng #41: `medicine_prices` — Lịch sử giá bán thuốc (Effective-Dated)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng giá thuốc. | Thêm mới mỗi khi thiết lập/đổi giá bán. Không sửa giá cũ. | `1` |
| `medicine_id` `BINARY(16) NOT NULL FK -> medicines(id)` | Thuốc được áp giá. | Ghi lúc tạo. Không đổi. | `0x0195...` (`MED_AMOX`) |
| `sale_price` `DECIMAL(12,2) NOT NULL CHECK (>= 0)` | Giá bán lẻ trước VAT trên 1 `base_unit` (VNĐ). | Bất biến trong dòng giá. | `15000.00`, `180000.00`, `45000.00` |
| `vat_rate` `DECIMAL(4,2) NOT NULL DEFAULT 0.05 CHECK (0..1)` | Thuế suất VAT thuốc (mặc định `0.05` = 5%). | Bất biến trong dòng giá. | `0.05` |
| `effective_from` `DATETIME NOT NULL` (UK với `medicine_id`) | Thời điểm bắt đầu áp dụng giá. | Ghi lúc tạo. | `2026-01-01 00:00:00` |
| `effective_to` `DATETIME NULL CHECK (NULL OR > effective_from)` | Thời điểm hết hiệu lực (`NULL` = giá đang áp dụng). | Đổi 1 lần từ `NULL` sang thời điểm đóng giá khi Admin ban hành giá mới. | `NULL` |
| `change_reason` `VARCHAR(255) NULL` | Lý do đổi giá. | Ghi lúc tạo. | `Bảng giá khởi tạo`, `Nhà cung cấp tăng giá nhập` |
| `created_by` `BINARY(16) NOT NULL LFK -> auth.users` | Admin ban hành giá. | Ghi lúc tạo. | `0x0195...` (Admin) |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo bản ghi. | Ghi 1 lần lúc tạo. | `2026-01-01 00:00:00` |

#### Bảng #42: `medicine_stocks` — Tồn kho hiện tại (1–1 Shared PK với `medicines`)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `medicine_id` `BINARY(16) PK, FK -> medicines(id)` | Khóa chính chia sẻ với `medicines`. | Tạo ngay khi tạo thuốc (mặc định `0`). Không đổi. | `0x0195...` (`MED_AMOX`) |
| `quantity_on_hand` `INT NOT NULL DEFAULT 0 CHECK (>= 0)` | Số lượng tồn kho thực tế hiện tại (theo `base_unit`). Bất biến `= SUM(inventory_transactions.quantity)`. | Tăng khi `IMPORT`, giảm nguyên tử khi `EXPORT_SALE` (thu tiền hóa đơn thuốc), tăng/giảm khi `ADJUSTMENT`. | `200`, `50`, `40`, `100` |
| `updated_at` `TIMESTAMP NOT NULL ON UPDATE CURRENT_TIMESTAMP` | Thời điểm biến động tồn kho gần nhất. | MySQL tự cập nhật mỗi lần nhập/xuất/kiểm kê. | `2026-11-25 10:02:00` |
| `version` `BIGINT NOT NULL DEFAULT 0` | Khóa lạc quan chống race condition khi nhiều Lễ tân bán cùng 1 loại thuốc. | Tự tăng `+1` mỗi lần `UPDATE`. | `0`, `1`, `2` |

#### Bảng #43: `medicine_invoices` — Hóa đơn thuốc (tối đa 1 / đơn thuốc)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BINARY(16) PK` | UUIDv7 định danh hóa đơn thuốc. | Tự động tạo (`PENDING`) khi nhận `PrescriptionCreatedEvent`. Không đổi. | `0x0195...` |
| `invoice_code` `VARCHAR(50) NOT NULL UK` | Mã hóa đơn thuốc in cho khách. | Hệ thống sinh lúc tạo. Không đổi. | `MINV-20261125-0001` |
| `prescription_id` `BINARY(16) NOT NULL UK LFK -> clinical.prescriptions` | Khóa ngoại logic duy nhất đảm bảo mỗi đơn thuốc chỉ sinh tối đa 1 hóa đơn. | Ghi lúc nhận sự kiện. Không đổi. | `0x0195...` |
| `visit_id` `BINARY(16) NOT NULL LFK -> clinical.pet_visits` | Tra cứu hóa đơn thuốc theo đợt khám. | Ghi lúc nhận sự kiện. Không đổi. | `0x0195...` |
| `customer_name_snapshot` `VARCHAR(150) NOT NULL` | Bản sao tên chủ nuôi để in hóa đơn không gọi chéo service. | Lấy từ `PrescriptionCreatedEvent`. | `Trần Minh Tuấn` |
| `customer_phone_snapshot` `VARCHAR(20) NOT NULL` | Bản sao SĐT chủ nuôi. | Lấy từ `PrescriptionCreatedEvent`. | `0912345678` |
| `pet_name_snapshot` `VARCHAR(100) NOT NULL` | Bản sao tên thú cưng. | Lấy từ `PrescriptionCreatedEvent`. | `Milo` |
| `doctor_name_snapshot` `VARCHAR(150) NOT NULL` | Bản sao tên Bác sĩ kê đơn. | Lấy từ `PrescriptionCreatedEvent`. | `BS. Lê Hoàng Nam` |
| `discount_amount` `DECIMAL(12,2) NOT NULL DEFAULT 0.00 CHECK (>= 0)` | Giảm giá (VNĐ) áp dụng cho hóa đơn thuốc. | Lễ tân có thể nhập trước khi thu tiền. | `0.00`, `10000.00` |
| `payment_status` `VARCHAR(20) NOT NULL DEFAULT 'PENDING'` | Trạng thái: `PENDING` (nháp chờ khách quyết định) \| `PAID` (đã thu & đã trừ kho) \| `CANCELLED` (khách mua ngoài/hủy). | Đổi sang `PAID` khi Lễ tân thu tiền (phát `MedicineInvoicePaidEvent`) hoặc `CANCELLED` nếu khách không mua tại phòng khám. | `PENDING`, `PAID`, `CANCELLED` |
| `cashier_id` `BINARY(16) NULL LFK -> auth.users` | Lễ tân thực hiện thu tiền. | Đổi từ `NULL` sang ID Lễ tân khi `PAID`. | `0x0195...` |
| `paid_at` `TIMESTAMP NULL` | Thời điểm thu tiền thuốc. | Đổi từ `NULL` sang timestamp khi `PAID`. | `2026-11-25 10:02:15` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm sinh hóa đơn nháp. | Ghi 1 lần lúc tạo. | `2026-11-25 09:50:05` |
| `version` `BIGINT NOT NULL DEFAULT 0` | Khóa lạc quan chống thu tiền hoặc hủy đồng thời. | Tự tăng `+1` mỗi lần `UPDATE`. | `0`, `1` |

#### Bảng #44: `medicine_invoice_items` — Dòng thuốc trên hóa đơn

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng thuốc. | Tạo khi sinh hóa đơn nháp; có thể bị xóa nếu khách bỏ bớt thuốc trước khi trả tiền. | `1` |
| `medicine_invoice_id` `BINARY(16) NOT NULL FK -> medicine_invoices(id) ON DELETE CASCADE` | Hóa đơn thuốc cha. | Ghi lúc tạo. | `0x0195...` |
| `medicine_id` `BINARY(16) NOT NULL FK -> medicines(id)` (UK với `medicine_invoice_id`) | Thuốc được bán. | Ghi lúc tạo. | `0x0195...` (`MED_AMOX`) |
| `prescribed_quantity` `INT NOT NULL` | Số lượng Bác sĩ kê ban đầu (lấy từ sự kiện) để Lễ tân đối chiếu. | Ghi 1 lần từ sự kiện. Không đổi. | `10` |
| `quantity` `INT NOT NULL CHECK (> 0)` | Số lượng khách thực mua (có thể nhiều/ít/bằng số kê nhưng không vượt tồn kho `BR-32`). | Lễ tân chỉnh sửa khi hóa đơn còn `PENDING`; khóa khi `PAID`. | `10` hoặc `6` |
| `unit_price` `DECIMAL(12,2) NOT NULL CHECK (>= 0)` | **Snapshot giá bán** từ `medicine_prices` hiệu lực lúc thu tiền. | Khởi tạo lúc tạo nháp và chốt lại giá hiệu lực lúc `PAID`. | `15000.00` |
| `vat_rate` `DECIMAL(4,2) NOT NULL CHECK (0..1)` | **Snapshot VAT** tại thời điểm thu tiền. | Chốt cùng `unit_price` lúc `PAID`. | `0.05` |

#### Bảng #45: `inventory_transactions` — Sổ cái nhật ký biến động kho

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính bút toán kho. | **Chỉ `INSERT` (append-only)**; không sửa, không xóa để đảm bảo kiểm toán kho. | `1` |
| `medicine_id` `BINARY(16) NOT NULL FK -> medicines(id)` | Thuốc biến động kho. | Ghi lúc tạo bút toán. | `0x0195...` (`MED_AMOX`) |
| `transaction_type` `VARCHAR(20) NOT NULL` | Loại giao dịch: `IMPORT` (nhập hàng) \| `EXPORT_SALE` (xuất bán theo hóa đơn) \| `ADJUSTMENT` (kiểm kê/hỏng/hết hạn). | Ghi lúc tạo bút toán. | `IMPORT`, `EXPORT_SALE`, `ADJUSTMENT` |
| `quantity` `INT NOT NULL CHECK (<> 0)` | Số lượng biến động **có dấu**: dương (`+`) khi nhập/tăng kiểm kê, âm (`-`) khi xuất bán/giảm kiểm kê. | Ghi lúc tạo bút toán. | `+200`, `-10`, `-2` |
| `unit_cost` `DECIMAL(12,2) NULL` | Giá vốn nhập kho trên 1 `base_unit` (chỉ có giá trị khi `IMPORT`). | Admin/Dược sĩ nhập khi nhập lô hàng mới. | `9500.00` hoặc `NULL` |
| `medicine_invoice_id` `BINARY(16) NULL FK -> medicine_invoices(id)` | Hóa đơn thuốc nguồn (bắt buộc khi `EXPORT_SALE`, `NULL` khi `IMPORT`/`ADJUSTMENT`). | Hệ thống tự điền khi thu tiền hóa đơn thuốc. | `0x0195...` hoặc `NULL` |
| `notes` `VARCHAR(255) NULL` | Ghi chú lô nhập, nhà cung cấp hoặc lý do kiểm kê. | Ghi lúc tạo bút toán. | `Tồn kho đầu kỳ`, `Xuất bán hóa đơn MINV-20261125-0001`, `Hao hụt 2 viên bị ẩm` |
| `created_by` `BINARY(16) NOT NULL LFK -> auth.users` | Người thực hiện nhập/xuất/điều chỉnh. | Ghi lúc tạo bút toán. | `0x0195...` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm phát sinh giao dịch kho. | Ghi 1 lần lúc tạo. | `2026-11-25 10:02:15` |

#### Bảng #46 (`outbox_events`) & #47 (`processed_events`)
Cấu trúc giống [Mục 7.1](#71-bảng-outbox_events-trên-4-csdl-auth-appointment-clinical-billing_pharmacy) và [Mục 7.2](#72-bảng-processed_events-trên-4-csdl-appointment-clinical-billing_pharmacy-reporting).
- **Phát (`outbox_events`):** `MedicineInvoicePaidEvent`, `MedicineLowStockEvent`.
- **Nhận (`processed_events`):** `PrescriptionCreatedEvent`.

### 5.4. Các VIEW trong `pet_clinic_billing_pharmacy_db`

| Tên VIEW | Nguồn dữ liệu | Cột tính toán & Công dụng |
|---|---|---|
| `v_medicine_invoice_amounts` | `medicine_invoices` JOIN `medicine_invoice_items` (`GROUP BY`) | Tính động `amount_before_vat = SUM(quantity * unit_price)`, `vat_amount = SUM(quantity * unit_price * vat_rate)`, `payable_amount = SUM(quantity * unit_price * (1 + vat_rate)) - discount_amount`. |
| `v_current_medicine_prices` | `medicines` JOIN `medicine_prices`, `medicine_stocks` | Trả về danh mục thuốc kèm **giá bán hiện hành** và **tồn kho `quantity_on_hand`** trong 1 câu truy vấn cho màn hình kê đơn & bán thuốc. |

---

## 6. CSDL `pet_clinic_reporting_db` (`reporting-service`, 5 bảng — CQRS Read Model)

Khác với 4 CSDL giao dịch ở trên (chuẩn hóa 3NF), `pet_clinic_reporting_db` là **Read Model (CQRS)** gồm các bảng phẳng, **phi chuẩn hóa có chủ đích**, chỉ được ghi bất đồng bộ bởi các event listener của `reporting-service`. Nhờ đó mọi báo cáo dashboard/doanh thu/hiệu suất chỉ cần **1 truy vấn SQL duy nhất**, không JOIN chéo service và hoàn toàn có thể dựng lại bằng cách phát lại sự kiện.

### 6.1. Sơ đồ luồng sự kiện vào `pet_clinic_reporting_db`

```mermaid
flowchart LR
    E1["VisitCheckedInEvent / Completed / Cancelled"] --> VF[("visit_facts")]
    E1 --> DDP[("doctor_daily_performances")]
    E2["ServiceInvoicePaidEvent / Refunded"] --> RF[("revenue_facts")]
    E2 --> DRS[("daily_revenue_summaries")]
    E2 --> DDP
    E3["MedicineInvoicePaidEvent"] --> RF
    E3 --> DRS
    E4["UserProfileUpdatedEvent / PetUpdatedEvent"] --> VF
    E4 --> DDP
    PE[("processed_events")] -. "Chống xử lý trùng" .-> VF
    PE -. "Chống xử lý trùng" .-> RF
```

### 6.2. Chi tiết từng bảng trong `pet_clinic_reporting_db`

#### Bảng #48: `visit_facts` — Bảng sự kiện đợt khám (1 dòng / đợt khám)

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `visit_id` `BINARY(16) PK` | ID đợt khám (trùng `clinical.pet_visits.id`). | Tạo khi nhận `VisitCheckedInEvent`. Không đổi. | `0x0195...` |
| `visit_code` `VARCHAR(50) NOT NULL` | Mã đợt khám để hiển thị/tra cứu báo cáo chi tiết. | Ghi lúc tạo. Không đổi. | `VST-20261125-0001` |
| `business_date` `DATE NOT NULL` | Ngày nghiệp vụ (ngày check-in) để lọc/gom nhóm theo ngày/tháng. | Ghi lúc tạo. Không đổi. | `2026-11-25` |
| `checked_in_at` `TIMESTAMP NOT NULL` | Thời điểm tiếp đón. | Ghi lúc tạo. | `2026-11-25 08:55:00` |
| `completed_at` `TIMESTAMP NULL` | Thời điểm hoàn thành đợt khám (tính tổng thời gian lưu trú). | Đổi từ `NULL` sang timestamp khi nhận `VisitCompletedEvent`. | `2026-11-25 10:05:00` hoặc `NULL` |
| `current_status` `VARCHAR(20) NOT NULL` | Trạng thái hiện tại của đợt khám phục vụ đếm số ca theo trạng thái. | Cập nhật khi nhận `VisitCompletedEvent` (`COMPLETED`) hoặc `VisitCancelledEvent` (`CANCELLED`). | `WAITING`, `COMPLETED`, `CANCELLED` |
| `is_emergency` `BOOLEAN NOT NULL` | Cờ ca cấp cứu để thống kê tỷ lệ cấp cứu. | Ghi lúc tạo. | `0` (`FALSE`), `1` (`TRUE`) |
| `pet_id` `BINARY(16) NOT NULL` | ID thú cưng. | Ghi lúc tạo. | `0x0195...` |
| `pet_name` `VARCHAR(100) NOT NULL` | Tên thú cưng (phi chuẩn hóa). | Ghi lúc tạo; đồng bộ lại khi nhận `PetUpdatedEvent`. | `Milo` |
| `species_code` `VARCHAR(30) NOT NULL` | Mã loài để thống kê cơ cấu Chó/Mèo. | Ghi lúc tạo. | `DOG`, `CAT` |
| `owner_id` `BINARY(16) NOT NULL` | ID chủ nuôi (thống kê khách quay lại). | Ghi lúc tạo. | `0x0195...` |
| `owner_name` `VARCHAR(150) NOT NULL` | Tên chủ nuôi (phi chuẩn hóa). | Ghi lúc tạo; đồng bộ lại khi nhận `UserProfileUpdatedEvent`. | `Trần Minh Tuấn` |
| `doctor_id` `BINARY(16) NULL` | ID Bác sĩ phụ trách. | Ghi lúc tạo hoặc cập nhật khi hoàn thành. | `0x0195...` |
| `doctor_name` `VARCHAR(150) NULL` | Tên Bác sĩ (phi chuẩn hóa). | Ghi lúc tạo; đồng bộ lại khi nhận `UserProfileUpdatedEvent`. | `BS. Lê Hoàng Nam` |
| `updated_at` `TIMESTAMP NOT NULL ON UPDATE CURRENT_TIMESTAMP` | Thời điểm bản ghi đọc được cập nhật gần nhất. | MySQL tự cập nhật khi có sự kiện mới. | `2026-11-25 10:05:02` |

#### Bảng #49: `revenue_facts` — Chi tiết từng dòng tiền đã thu hoặc đã hoàn

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính dòng doanh thu. | **Chỉ `INSERT`** khi nhận `ServiceInvoicePaidEvent`, `ServiceInvoiceRefundedEvent`, hoặc `MedicineInvoicePaidEvent`. | `1` |
| `revenue_type` `VARCHAR(20) NOT NULL` | Nguồn doanh thu: `SERVICE` (dịch vụ) \| `MEDICINE` (bán thuốc). | Ghi lúc nhận sự kiện. | `SERVICE`, `MEDICINE` |
| `entry_type` `VARCHAR(20) NOT NULL` (UK với `source_invoice_id, item_id`) | Loại bút toán: `SALE` (thu tiền, số dương) \| `REFUND` (hoàn tiền, số âm). | Ghi lúc nhận sự kiện. | `SALE`, `REFUND` |
| `source_invoice_id` `BINARY(16) NOT NULL` | ID hóa đơn gốc (`service_invoices.id` hoặc `medicine_invoices.id`). | Ghi lúc nhận sự kiện. | `0x0195...` |
| `invoice_code` `VARCHAR(50) NOT NULL` | Mã hóa đơn gốc để đối soát kế toán. | Ghi lúc nhận sự kiện. | `SINV-20261125-0001`, `MINV-20261125-0001` |
| `item_id` `BINARY(16) NOT NULL` | `service_id` (nếu `SERVICE`) hoặc `medicine_id` (nếu `MEDICINE`). | Ghi lúc nhận sự kiện. | `0x0195...` |
| `item_code` `VARCHAR(50) NOT NULL` | Mã dịch vụ hoặc mã thuốc. | Ghi lúc nhận sự kiện. | `LAB_CBC`, `MED_AMOX` |
| `item_name` `VARCHAR(150) NOT NULL` | Tên dịch vụ hoặc tên thuốc tại thời điểm bán. | Ghi lúc nhận sự kiện. | `Xét nghiệm tổng phân tích tế bào máu (CBC)` |
| `category_code` `VARCHAR(30) NOT NULL` | Mã nhóm dịch vụ / nhóm thuốc để phân tích cơ cấu doanh thu. | Ghi lúc nhận sự kiện. | `LABORATORY`, `ANTIBIOTIC` |
| `category_name` `VARCHAR(100) NOT NULL` | Tên nhóm hiển thị trên biểu đồ báo cáo. | Ghi lúc nhận sự kiện. | `Xét nghiệm`, `Kháng sinh` |
| `visit_id` `BINARY(16) NOT NULL` | Đợt khám liên quan. | Ghi lúc nhận sự kiện. | `0x0195...` |
| `doctor_id` `BINARY(16) NULL` | Bác sĩ phụ trách đợt khám (dùng ghi nhận doanh thu dịch vụ cho Bác sĩ). | Ghi lúc nhận sự kiện. | `0x0195...` |
| `doctor_name` `VARCHAR(150) NULL` | Tên Bác sĩ. | Ghi lúc nhận sự kiện. | `BS. Lê Hoàng Nam` |
| `cashier_id` `BINARY(16) NULL` | Lễ tân thu tiền/hoàn tiền. | Ghi lúc nhận sự kiện. | `0x0195...` |
| `business_date` `DATE NOT NULL` | Ngày ghi nhận doanh thu (theo `occurred_at`). | Ghi lúc nhận sự kiện. | `2026-11-25` |
| `occurred_at` `TIMESTAMP NOT NULL` | Thời điểm thu tiền (`paid_at`) hoặc hoàn tiền. | Ghi lúc nhận sự kiện. | `2026-11-25 09:15:30` |
| `quantity` `INT NOT NULL` | Số lượng (âm nếu `REFUND`). | Ghi lúc nhận sự kiện. | `1`, `10`, `-1` |
| `amount_before_vat` `DECIMAL(14,2) NOT NULL` | Thành tiền trước thuế (âm nếu `REFUND`). | Tính sẵn từ sự kiện. | `250000.00`, `-250000.00` |
| `vat_amount` `DECIMAL(14,2) NOT NULL` | Tiền thuế VAT (âm nếu `REFUND`). | Tính sẵn từ sự kiện. | `0.00`, `7500.00` |
| `discount_amount` `DECIMAL(14,2) NOT NULL` | Số tiền giảm giá phân bổ. | Lấy từ sự kiện. | `0.00` |
| `net_amount` `DECIMAL(14,2) NOT NULL` | Doanh thu thuần thực nhận (`amount_before_vat + vat_amount - discount_amount`; âm nếu `REFUND`). | Tính sẵn từ sự kiện. | `250000.00`, `157500.00` |

#### Bảng #50: `daily_revenue_summaries` — Tổng hợp doanh thu theo ngày / loại / nhóm

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `business_date` `DATE PK` | Ngày tổng hợp doanh thu. | Upsert (`INSERT ... ON DUPLICATE KEY UPDATE`) trong cùng giao dịch với `INSERT revenue_facts`. | `2026-11-25` |
| `revenue_type` `VARCHAR(20) PK` | `SERVICE` \| `MEDICINE`. | Phần của khóa chính tổng hợp. | `SERVICE`, `MEDICINE` |
| `category_code` `VARCHAR(30) PK` | Mã nhóm dịch vụ / nhóm thuốc. | Phần của khóa chính tổng hợp. | `EXAMINATION`, `LABORATORY`, `ANTIBIOTIC` |
| `category_name` `VARCHAR(100) NOT NULL` | Tên nhóm hiển thị nhanh trên báo cáo. | Ghi khi tạo dòng tổng hợp. | `Khám bệnh`, `Xét nghiệm` |
| `line_count` `INT NOT NULL DEFAULT 0` | Tổng số dòng giao dịch trong ngày của nhóm. | Cộng `+1` (hoặc `-1` khi hoàn tiền) mỗi lần upsert. | `14` |
| `amount_before_vat` `DECIMAL(16,2) NOT NULL DEFAULT 0` | Tổng doanh thu trước VAT trong ngày. | Cộng dồn từ `revenue_facts`. | `3500000.00` |
| `vat_amount` `DECIMAL(16,2) NOT NULL DEFAULT 0` | Tổng VAT trong ngày. | Cộng dồn từ `revenue_facts`. | `175000.00` |
| `discount_amount` `DECIMAL(16,2) NOT NULL DEFAULT 0` | Tổng giảm giá trong ngày. | Cộng dồn từ `revenue_facts`. | `50000.00` |
| `net_amount` `DECIMAL(16,2) NOT NULL DEFAULT 0` | Tổng doanh thu thuần trong ngày. | Cộng dồn từ `revenue_facts`. | `3625000.00` |
| `updated_at` `TIMESTAMP NOT NULL ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cộng dồn gần nhất. | MySQL tự cập nhật mỗi lần upsert. | `2026-11-25 17:30:10` |

#### Bảng #51: `doctor_daily_performances` — Hiệu suất Bác sĩ theo ngày

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `business_date` `DATE PK` | Ngày thống kê hiệu suất. | Upsert khi có sự kiện liên quan đến Bác sĩ trong ngày. | `2026-11-25` |
| `doctor_id` `BINARY(16) PK` | ID Bác sĩ. | Phần của khóa chính tổng hợp. | `0x0195...` |
| `doctor_name` `VARCHAR(150) NOT NULL` | Tên Bác sĩ (phi chuẩn hóa). | Ghi lúc tạo; đồng bộ lại khi nhận `UserProfileUpdatedEvent`. | `BS. Lê Hoàng Nam` |
| `completed_visits` `INT NOT NULL DEFAULT 0` | Số ca khám hoàn thành trong ngày. | Cộng `+1` khi nhận `VisitCompletedEvent`. | `12` |
| `cancelled_visits` `INT NOT NULL DEFAULT 0` | Số ca khám bị hủy trong ngày. | Cộng `+1` khi nhận `VisitCancelledEvent`. | `1` |
| `emergency_visits` `INT NOT NULL DEFAULT 0` | Số ca cấp cứu Bác sĩ đã tiếp nhận trong ngày. | Cộng `+1` khi nhận `VisitCheckedInEvent` có `is_emergency = TRUE`. | `2` |
| `service_net_revenue` `DECIMAL(16,2) NOT NULL DEFAULT 0` | Tổng doanh thu dịch vụ thuần phát sinh từ các ca của Bác sĩ trong ngày. | Cộng/trừ khi nhận `ServiceInvoicePaidEvent` / `ServiceInvoiceRefundedEvent`. | `4850000.00` |
| `updated_at` `TIMESTAMP NOT NULL ON UPDATE CURRENT_TIMESTAMP` | Thời điểm cập nhật gần nhất. | MySQL tự cập nhật mỗi lần upsert. | `2026-11-25 17:45:00` |

#### Bảng #52: `processed_events`
Cấu trúc giống [Mục 7.2](#72-bảng-processed_events-trên-4-csdl-appointment-clinical-billing_pharmacy-reporting).
- **Nhận:** `VisitCheckedInEvent`, `VisitCompletedEvent`, `VisitCancelledEvent`, `ServiceInvoicePaidEvent`, `ServiceInvoiceRefundedEvent`, `MedicineInvoicePaidEvent`, `UserProfileUpdatedEvent`, `PetUpdatedEvent`.

---

## 7. Bảng hạ tầng sự kiện (Outbox / Idempotency) & Cấu trúc Redis 7

### 7.1. Bảng `outbox_events` (trên 4 CSDL: `auth`, `appointment`, `clinical`, `billing_pharmacy`)

Đảm bảo **Transactional Outbox Pattern**: bản ghi nghiệp vụ và bản ghi sự kiện được ghi trong **cùng 1 giao dịch cục bộ MySQL**, sau đó tác vụ nền (`OutboxPublisher`) mới đọc và đẩy lên RabbitMQ, tránh mất sự kiện khi RabbitMQ tạm gián đoạn.

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `id` `BIGINT AUTO_INCREMENT PK` | Khóa chính tự tăng để poller quét theo thứ tự thời gian. | Tạo cùng giao dịch nghiệp vụ. | `101` |
| `event_id` `BINARY(16) NOT NULL UK` | UUIDv7 duy nhất của sự kiện (bên nhận dùng làm khóa idempotency trong `processed_events`). | Sinh lúc ghi outbox. Không đổi. | `0x0195...` |
| `aggregate_type` `VARCHAR(50) NOT NULL` | Loại thực thể gốc phát sinh sự kiện. | Ghi lúc tạo. | `PetVisit`, `ServiceInvoice`, `Prescription`, `MedicineInvoice` |
| `aggregate_id` `BINARY(16) NOT NULL` | ID của thực thể gốc. | Ghi lúc tạo. | `0x0195...` |
| `event_type` `VARCHAR(100) NOT NULL` | Tên lớp sự kiện miền. | Ghi lúc tạo. | `PrescriptionCreatedEvent`, `ServiceInvoicePaidEvent` |
| `routing_key` `VARCHAR(100) NOT NULL` | Khóa định tuyến trên Topic Exchange của RabbitMQ. | Ghi lúc tạo. | `clinical.prescription.created`, `clinical.service_invoice.paid` |
| `payload` `JSON NOT NULL` | Toàn bộ nội dung sự kiện dạng JSON (chứa sẵn snapshot tên/giá/items). | Ghi lúc tạo. Không đổi. | `{"eventId":"...","prescriptionId":"...","items":[...]}` |
| `status` `VARCHAR(20) NOT NULL DEFAULT 'PENDING'` | Trạng thái phát: `PENDING` \| `PUBLISHED` \| `FAILED`. | `PENDING` → `PUBLISHED` khi đẩy lên RabbitMQ thành công; `FAILED` nếu vượt số lần thử lại. | `PENDING`, `PUBLISHED`, `FAILED` |
| `attempt_count` `INT NOT NULL DEFAULT 0` | Số lần đã thử đẩy lên RabbitMQ. | Tăng `+1` mỗi lần gửi thất bại. | `0`, `1`, `3` |
| `next_attempt_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm thử gửi lại tiếp theo (exponential backoff). | Lùi về tương lai khi gửi lỗi. | `2026-11-25 09:51:00` |
| `last_error` `VARCHAR(500) NULL` | Thông báo lỗi gần nhất nếu đẩy thất bại. | Ghi khi gặp lỗi kết nối RabbitMQ. | `Connection refused` hoặc `NULL` |
| `created_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm sự kiện được tạo. | Ghi 1 lần lúc tạo. | `2026-11-25 09:50:00` |
| `published_at` `TIMESTAMP NULL` | Thời điểm đẩy lên RabbitMQ thành công. | Đổi từ `NULL` sang timestamp khi `status = 'PUBLISHED'`. | `2026-11-25 09:50:01` |

### 7.2. Bảng `processed_events` (trên 4 CSDL: `appointment`, `clinical`, `billing_pharmacy`, `reporting`)

Đảm bảo **Idempotent Consumer**: vì RabbitMQ giao hàng *at-least-once*, một sự kiện có thể đến 2 lần. Trước khi xử lý, consumer `INSERT IGNORE` (hoặc kiểm tra PK) vào bảng này trong **cùng giao dịch** với việc cập nhật dữ liệu; nếu trùng PK thì bỏ qua ngay.

| Thuộc tính & Kiểu / Ràng buộc | Dùng để làm gì | Khi nào dữ liệu thay đổi | Ví dụ dữ liệu thực tế |
|---|---|---|---|
| `event_id` `BINARY(16) PK` | UUID của sự kiện đã xử lý (trùng `outbox_events.event_id`). | Ghi 1 lần khi xử lý thành công sự kiện. | `0x0195...` |
| `consumer` `VARCHAR(100) PK` | Tên listener/handler xử lý (cho phép nhiều handler độc lập trong cùng 1 service cùng nhận 1 `event_id`). | Ghi lúc xử lý sự kiện. | `ReportingRevenueListener`, `BillingPrescriptionListener` |
| `processed_at` `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Thời điểm xử lý xong sự kiện. | Ghi 1 lần lúc xử lý. | `2026-11-25 09:50:02` |

### 7.3. Cấu trúc khóa Redis 7 của Hàng đợi (`clinical-service`)

Phiếu xếp hàng đang hoạt động (`WAITING` / `IN_SERVICE`) được lưu trên **Redis 7** (bật AOF `appendfsync everysec`) và thao tác hoàn toàn bằng **Lua script nguyên tử** để đạt độ trễ thấp cho màn hình hiển thị hàng đợi thời gian thực. Khi phiếu kết thúc (`DONE` / `CANCELLED`), hệ thống ghi vĩnh viễn vào `queue_ticket_histories` (MySQL) và xóa khỏi Redis. Nếu Redis mất dữ liệu, `QueueRebuildJob` sẽ dựng lại từ MySQL.

| Mẫu khóa (Key Pattern) | Kiểu Redis | Cấu trúc giá trị / Công thức Score | TTL | Khi nào thay đổi | Ví dụ thực tế |
|---|---|---|---|---|---|
| `queue:{yyyyMMdd}:{type}:{target}` | `ZSET` | `member = ticketId`; `score = (2 - priority) * 10^13 + issuedAtEpochMillis`. Quét `ZRANGE` tăng dần sẽ tự động lấy **ưu tiên cao trước** (`2` Cấp cứu → `1` Quay lại có kết quả CLS → `0` Thường), cùng mức ưu tiên thì **đến trước phục vụ trước**. | Hết ngày / dọn cuối ngày | `ZADD` khi phát phiếu hoặc đổi ưu tiên; `ZREM` khi bắt đầu gọi vào phòng (`IN_SERVICE`) hoặc hủy phiếu. | `queue:20261125:DOCTOR:0195a3f1-...`, `queue:20261125:DOCTOR:UNASSIGNED`, `queue:20261125:LABORATORY:ALL`, `queue:20261125:IMAGING:ALL` |
| `ticket:{ticketId}` | `HASH` | Các field: `queueType`, `serviceDate`, `ticketNo`, `visitId`, `doctorId`, `priority`, `status` (`WAITING` \| `IN_SERVICE`), `issuedAt`, `issuedBy`, `calledCount`, `lastCalledAt`, `startedAt`, `vsdIds`, `petName`, `ownerName`, `roomNumber`. | 36 giờ | Tạo khi phát phiếu; cập nhật `calledCount`/`lastCalledAt` khi gọi loa, `status=IN_SERVICE` + `startedAt` khi vào phòng; xóa khi chốt `DONE`/`CANCELLED`. | `ticket:0195a3f2-...` → `{ticketNo: "5", status: "WAITING", priority: "1", petName: "Milo"}` |
| `queue:seq:{yyyyMMdd}:{queueType}` | `STRING` (Integer) | Bộ đếm `INCR` sinh `ticket_no` liên tục bắt đầu từ `1` theo từng ngày và từng loại hàng đợi. | 48 giờ | Tăng `+1` nguyên tử mỗi khi phát 1 phiếu mới. | `queue:seq:20261125:DOCTOR` → `"15"` |
| `queue:dedupe:{eventId}` | `STRING` | Lưu `ticketId` đã phát ứng với `eventId` (chống phát phiếu trùng khi nhận lại sự kiện thu tiền). | 48 giờ | Ghi 1 lần bằng `SET NX` khi phát phiếu tự động từ sự kiện. | `queue:dedupe:0195a3f0-...` → `"0195a3f2-..."` |
| `queue:visit:{visitId}` | `SET` | Tập các `ticketId` đang mở của một đợt khám. | Theo vòng đời phiếu | `SADD` khi phát phiếu; `SREM` khi xong; dùng để hủy đồng loạt mọi phiếu đang mở nếu đợt khám bị `CANCELLED`. | `queue:visit:0195a3e9-...` → `{"0195a3f2-..."}` |
