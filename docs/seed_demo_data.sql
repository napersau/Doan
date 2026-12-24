-- ==============================================================================
-- SEED DỮ LIỆU DEMO v4.0 (chỉ dùng cho môi trường dev/demo, chạy SAU schema_init.sql)
-- UUID cố định theo quyết định D11 của LO_TRINH_SUA_CODE_V4.md; mọi lệnh curl kiểm thử trong Lộ trình
-- (LICH_TRINH_XAY_DUNG_MA_NGUON_VA_HUONG_DAN_TEST.md, Task 1.2.3) và các bộ e2e dựa trên các định danh này.
--
-- Mật khẩu chung của MỌI tài khoản demo (kể cả admin): Admin@123
-- (cùng hash BCrypt strength 12 với admin trong schema_init.sql)
--
-- Tài khoản: id người dùng là UUIDv7 cố định 019a9442-d810-7000-8000-0000000000NN
--   01 admin (đã có trong schema_init.sql, @u_admin)
--   02 bs_tien (VETERINARIAN, P101) · 03 bs_an (P102) · 04 bs_mai (P103) · 05 letan_hoa (RECEPTIONIST)
--   06 ktv_lab_minh (LAB_TECHNICIAN, P201) · 07 ktv_cdha_dung (IMAGING_TECHNICIAN, P202)
--   08 khach_lan (PET_OWNER; thú cưng Lu, Milo) · 09 khach_nam · 10 khach_huong · 11 khach_duc · 12 khach_thao · 13 khach_binh
-- Thú cưng: UUIDv7 cố định 019a9442-d820-7000-8000-0000000000NN (NN = số thứ tự: Lu = 01, Milo = 02 ... Cam = 14).
-- Dịch vụ, thuốc, nhóm, loài, vai trò: đã có trong schema_init.sql (UUID / mã ổn định theo bảng danh mục).
-- Hồ sơ chuyên môn của 3 Bác sĩ (veterinarian_profiles) là bắt buộc với vai trò VETERINARIAN; owner_*_snapshot của thú cưng lấy
-- từ user_profiles của chủ nuôi (ứng dụng cập nhật về sau bằng UserProfileUpdatedEvent).
-- LƯU Ý: seed thêm người dùng, thú cưng và DỮ LIỆU DEMO ở cuối file (20 lịch hẹn, 18 đợt khám đã hoàn tất kèm hóa đơn đã thu,
-- đơn thuốc, kết quả xét nghiệm, số liệu báo cáo). Tồn kho thuốc giữ nguyên (Clavamox 200, Drontal 100).
-- Trước khi chạy e2e phải BỎ từ mục "LỊCH HẸN MẪU" đến hết file: e2e cần dữ liệu trống để đếm lịch, đợt khám và doanh thu.
-- ==============================================================================
SET NAMES utf8mb4;

-- Mỗi file .sql trong docker-entrypoint-initdb.d chạy bằng một phiên mysql riêng nên biến phải khai báo lại ở đây.
SET @u_bs_tien = UUID_TO_BIN('019a9442-d810-7000-8000-000000000002');
SET @u_bs_an = UUID_TO_BIN('019a9442-d810-7000-8000-000000000003');
SET @u_bs_mai = UUID_TO_BIN('019a9442-d810-7000-8000-000000000004');
SET @u_letan_hoa = UUID_TO_BIN('019a9442-d810-7000-8000-000000000005');
SET @u_ktv_lab_minh = UUID_TO_BIN('019a9442-d810-7000-8000-000000000006');
SET @u_ktv_cdha_dung = UUID_TO_BIN('019a9442-d810-7000-8000-000000000007');
SET @u_khach_lan = UUID_TO_BIN('019a9442-d810-7000-8000-000000000008');
SET @u_khach_nam = UUID_TO_BIN('019a9442-d810-7000-8000-000000000009');
SET @u_khach_huong = UUID_TO_BIN('019a9442-d810-7000-8000-000000000010');
SET @u_khach_duc = UUID_TO_BIN('019a9442-d810-7000-8000-000000000011');
SET @u_khach_thao = UUID_TO_BIN('019a9442-d810-7000-8000-000000000012');
SET @u_khach_binh = UUID_TO_BIN('019a9442-d810-7000-8000-000000000013');

USE pet_clinic_auth_db;
-- Tài khoản nhân sự (admin đã có trong schema_current.sql)
INSERT INTO users (id, username, password_hash, status) VALUES
(@u_bs_tien, 'bs_tien', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_bs_an, 'bs_an', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_bs_mai, 'bs_mai', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_letan_hoa, 'letan_hoa', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_ktv_lab_minh, 'ktv_lab_minh', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_ktv_cdha_dung, 'ktv_cdha_dung', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE');
INSERT INTO user_roles (user_id, role_id) VALUES
(@u_bs_tien, (SELECT id FROM roles WHERE code = 'VETERINARIAN')),
(@u_bs_an, (SELECT id FROM roles WHERE code = 'VETERINARIAN')),
(@u_bs_mai, (SELECT id FROM roles WHERE code = 'VETERINARIAN')),
(@u_letan_hoa, (SELECT id FROM roles WHERE code = 'RECEPTIONIST')),
(@u_ktv_lab_minh, (SELECT id FROM roles WHERE code = 'LAB_TECHNICIAN')),
(@u_ktv_cdha_dung, (SELECT id FROM roles WHERE code = 'IMAGING_TECHNICIAN'));
INSERT INTO user_profiles (user_id, full_name, phone_number, email) VALUES
(@u_bs_tien, 'Nguyễn Văn Tiến', '0902000002', NULL),
(@u_bs_an, 'Trần Bình An', '0902000003', NULL),
(@u_bs_mai, 'Lê Thị Mai', '0902000004', NULL),
(@u_letan_hoa, 'Phạm Thu Hoa', '0902000005', NULL),
(@u_ktv_lab_minh, 'Đỗ Quang Minh', '0902000006', NULL),
(@u_ktv_cdha_dung, 'Vũ Tiến Dũng', '0902000007', NULL);
INSERT INTO staff_profiles (user_id, employee_code, position_title, department, room_number, hire_date) VALUES
(@u_bs_tien, 'NV0002', 'Bác sĩ thú y', 'Khám bệnh', 'P101', '2026-01-02'),
(@u_bs_an, 'NV0003', 'Bác sĩ thú y', 'Khám bệnh', 'P102', '2026-01-02'),
(@u_bs_mai, 'NV0004', 'Bác sĩ thú y', 'Khám bệnh', 'P103', '2026-01-02'),
(@u_letan_hoa, 'NV0005', 'Lễ tân', 'Tiếp đón', NULL, '2026-01-02'),
(@u_ktv_lab_minh, 'NV0006', 'KTV xét nghiệm', 'Xét nghiệm', 'P201', '2026-01-02'),
(@u_ktv_cdha_dung, 'NV0007', 'KTV chẩn đoán hình ảnh', 'Chẩn đoán hình ảnh', 'P202', '2026-01-02');
-- Hồ sơ chuyên môn của Bác sĩ (bắt buộc với vai trò VETERINARIAN)
INSERT INTO veterinarian_profiles (user_id, license_number, license_issued_date, license_issued_by, academic_degree, specialty, career_start_year) VALUES
(@u_bs_tien, 'CCHN-TY-2020-0002', '2020-05-10', 'Chi cục Chăn nuôi, Thủy sản và Thú y Hà Nội', 'Bác sĩ thú y', 'Nội khoa', 2014),
(@u_bs_an, 'CCHN-TY-2020-0003', '2020-05-10', 'Chi cục Chăn nuôi, Thủy sản và Thú y Hà Nội', 'Bác sĩ thú y', 'Ngoại khoa', 2016),
(@u_bs_mai, 'CCHN-TY-2021-0004', '2020-05-10', 'Chi cục Chăn nuôi, Thủy sản và Thú y Hà Nội', 'Bác sĩ thú y', 'Da liễu', 2018);

-- Chủ nuôi (mật khẩu chung Admin@123): tài khoản + vai trò PET_OWNER + hồ sơ cá nhân + hồ sơ khách hàng
INSERT INTO users (id, username, password_hash, status) VALUES
(@u_khach_lan, 'khach_lan', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_khach_nam, 'khach_nam', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_khach_huong, 'khach_huong', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_khach_duc, 'khach_duc', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_khach_thao, 'khach_thao', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE'),
(@u_khach_binh, 'khach_binh', '$2a$12$QfxJtMwsg2Wd72ZkvcQ.BeADCJqgMjJ7OPeBqNkj1um98Jt/dcBPG', 'ACTIVE');
INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u JOIN roles r ON r.code = 'PET_OWNER' WHERE u.username LIKE 'khach\_%';
INSERT INTO user_profiles (user_id, full_name, phone_number, email) VALUES
(@u_khach_lan, 'Hoàng Thị Lan', '0912000008', NULL),
(@u_khach_nam, 'Nguyễn Hoàng Nam', '0912000009', 'nam.demo@example.com'),
(@u_khach_huong, 'Lê Thị Hương', '0912000010', 'huong.demo@example.com'),
(@u_khach_duc, 'Trần Minh Đức', '0912000011', NULL),
(@u_khach_thao, 'Phạm Thanh Thảo', '0912000012', 'thao.demo@example.com'),
(@u_khach_binh, 'Võ Quốc Bình', '0912000013', NULL);
INSERT INTO pet_owner_profiles (user_id, customer_code, registered_channel) VALUES
(@u_khach_lan, 'KH0001', 'AT_CLINIC'),
(@u_khach_nam, 'KH0002', 'AT_CLINIC'),
(@u_khach_huong, 'KH0003', 'AT_CLINIC'),
(@u_khach_duc, 'KH0004', 'AT_CLINIC'),
(@u_khach_thao, 'KH0005', 'AT_CLINIC'),
(@u_khach_binh, 'KH0006', 'AT_CLINIC');

USE pet_clinic_clinical_db;
-- species_id: 1 = Chó (DOG), 2 = Mèo (CAT) theo seed của schema_current.sql
-- Thú cưng: UUID cố định 019a9442-d820-7000-8000-0000000000NN (D11, NN = số thứ tự cũ: Lu = 01, Milo = 02...).
-- owner_*_snapshot lấy từ user_profiles của chủ nuôi (cùng máy MySQL; ứng dụng cập nhật bằng UserProfileUpdatedEvent).
INSERT INTO pets (id, owner_id, owner_name_snapshot, owner_phone_snapshot, species_id, pet_code, name, breed, gender) VALUES
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000001'), @u_khach_lan, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_lan), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_lan), 2, 'PET-2026-0001', 'Lu', 'Mèo Anh lông ngắn', 'FEMALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000002'), @u_khach_lan, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_lan), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_lan), 1, 'PET-2026-0002', 'Milo', 'Poodle', 'MALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000003'), @u_khach_nam, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_nam), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_nam), 1, 'PET-2026-0003', 'Bông', 'Poodle', 'FEMALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000004'), @u_khach_nam, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_nam), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_nam), 1, 'PET-2026-0004', 'Mực', 'Labrador', 'MALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000005'), @u_khach_huong, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_huong), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_huong), 2, 'PET-2026-0005', 'Kitty', 'Mèo Ba Tư', 'FEMALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000006'), @u_khach_huong, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_huong), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_huong), 2, 'PET-2026-0006', 'Tom', 'Mèo mướp', 'MALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000007'), @u_khach_huong, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_huong), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_huong), 2, 'PET-2026-0007', 'Luna', 'Mèo Anh lông dài', 'FEMALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000008'), @u_khach_duc, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_duc), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_duc), 1, 'PET-2026-0008', 'Béo', 'Corgi', 'MALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000009'), @u_khach_duc, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_duc), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_duc), 1, 'PET-2026-0009', 'Sóc', 'Phốc sóc', 'FEMALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000010'), @u_khach_thao, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_thao), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_thao), 1, 'PET-2026-0010', 'Vàng', 'Golden Retriever', 'MALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000011'), @u_khach_thao, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_thao), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_thao), 2, 'PET-2026-0011', 'Mimi', 'Mèo Xiêm', 'FEMALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000012'), @u_khach_binh, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_binh), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_binh), 1, 'PET-2026-0012', 'Rex', 'Becgie Đức', 'MALE'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000013'), @u_khach_binh, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_binh), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_binh), 1, 'PET-2026-0013', 'Nâu', 'Chó ta', 'UNKNOWN'),
(UUID_TO_BIN('019a9442-d820-7000-8000-000000000014'), @u_khach_binh, (SELECT full_name FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_binh), (SELECT phone_number FROM pet_clinic_auth_db.user_profiles WHERE user_id = @u_khach_binh), 2, 'PET-2026-0014', 'Cam', 'Mèo tam thể', 'FEMALE');

-- ==============================================================================
-- LỊCH HẸN MẪU: 20 lịch từ hôm nay đến hết 3 ngày sau (ngày tính theo giờ Việt Nam tại lúc nạp).
-- Ghi thẳng vào bảng nên không phát sự kiện, không gửi email. Mỗi thú cưng tối đa một lịch một ngày;
-- hôm nay chừa Lu, Milo, Mực, Luna, Vàng, Nâu để còn đặt lịch thử.
-- Lịch trong ngày đã quá giờ sẽ tự chuyển vắng mặt (CONFIRMED) hoặc hủy (PENDING) như lịch thật.
-- ==============================================================================
USE pet_clinic_appointment_db;
SET time_zone = '+00:00';
SET @today = DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR);
SET @booked_day = DATE_FORMAT(@today - INTERVAL 1 DAY, '%Y%m%d');
SET @u_letan_hoa = UUID_TO_BIN('019a9442-d810-7000-8000-000000000005');

CREATE TEMPORARY TABLE demo_appointments (
    n INT PRIMARY KEY, day_offset INT NOT NULL, start_time TIME NOT NULL, pet_no INT NOT NULL,
    channel VARCHAR(20) NOT NULL, status VARCHAR(20) NOT NULL, reason VARCHAR(100) NOT NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

INSERT INTO demo_appointments VALUES
( 1, 0, '09:00',  3, 'PHONE',  'CONFIRMED', 'Tái khám viêm da'),
( 2, 0, '09:30',  5, 'ONLINE', 'CONFIRMED', 'Tiêm nhắc vaccine dại'),
( 3, 0, '10:30',  8, 'ONLINE', 'PENDING',   'Bỏ ăn từ tối qua'),
( 4, 0, '14:00', 11, 'ONLINE', 'CONFIRMED', 'Khám sức khỏe định kỳ'),
( 5, 0, '14:30', 14, 'PHONE',  'CONFIRMED', 'Nôn và tiêu chảy'),
( 6, 0, '15:00',  6, 'ONLINE', 'PENDING',   'Tẩy giun định kỳ'),
( 7, 0, '15:30', 12, 'ONLINE', 'CONFIRMED', 'Đi khập khiễng chân sau'),
( 8, 0, '16:00',  9, 'ONLINE', 'PENDING',   'Ngứa, rụng lông nhiều'),
( 9, 1, '08:30',  1, 'PHONE',  'CONFIRMED', 'Tái khám sau xét nghiệm'),
(10, 1, '09:00',  4, 'ONLINE', 'PENDING',   'Ho khan về đêm'),
(11, 1, '10:00', 10, 'ONLINE', 'CONFIRMED', 'Tiêm phòng 5 bệnh'),
(12, 1, '14:00',  7, 'ONLINE', 'PENDING',   'Chảy nước mắt, dụi mắt'),
(13, 1, '15:00', 13, 'PHONE',  'CONFIRMED', 'Khám răng miệng, hơi thở hôi'),
(14, 2, '09:30',  2, 'ONLINE', 'CONFIRMED', 'Tiêm nhắc mũi 2'),
(15, 2, '10:30',  3, 'ONLINE', 'PENDING',   'Gãi tai, lắc đầu liên tục'),
(16, 2, '13:30', 11, 'PHONE',  'CONFIRMED', 'Tư vấn triệt sản'),
(17, 2, '16:00', 12, 'ONLINE', 'CANCELLED', 'Kiểm tra cân nặng'),
(18, 3, '08:00',  5, 'ONLINE', 'PENDING',   'Biếng ăn, sụt cân'),
(19, 3, '14:30', 14, 'PHONE',  'CONFIRMED', 'Tái khám tiêu hóa'),
(20, 3, '15:30',  8, 'ONLINE', 'PENDING',   'Khám tổng quát');

-- id cố định 019a9442-d830-7000-8000-0000000000NN; mã APT-<hôm qua>-DEMONN
INSERT INTO appointments (id, appointment_code, pet_id, owner_id, pet_name_snapshot, owner_name_snapshot, owner_phone_snapshot,
                          appointment_date, start_time, reason, booking_channel, status, created_at, version)
SELECT UUID_TO_BIN(CONCAT('019a9442-d830-7000-8000-', LPAD(d.n, 12, '0'))), CONCAT('APT-', @booked_day, '-DEMO', LPAD(d.n, 2, '0')),
       p.id, p.owner_id, p.name, p.owner_name_snapshot, p.owner_phone_snapshot,
       @today + INTERVAL d.day_offset DAY, d.start_time, d.reason, d.channel, d.status,
       UTC_TIMESTAMP() - INTERVAL (25 - d.n) * 20 MINUTE,
       IF(d.channel = 'ONLINE' AND d.status <> 'PENDING', 1, 0)
FROM demo_appointments d
JOIN pet_clinic_clinical_db.pets p ON p.id = UUID_TO_BIN(CONCAT('019a9442-d820-7000-8000-', LPAD(d.pet_no, 12, '0')));

-- Lịch sử: chủ nuôi gửi (ONLINE) hoặc Lễ tân tạo (PHONE), rồi xác nhận / hủy
INSERT INTO appointment_status_histories (appointment_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT id, NULL, IF(booking_channel = 'ONLINE', 'PENDING', 'CONFIRMED'), IF(booking_channel = 'ONLINE', owner_id, @u_letan_hoa),
       IF(booking_channel = 'ONLINE', 'Chủ nuôi gửi yêu cầu đặt lịch qua cổng trực tuyến',
          CONCAT('Lễ tân tạo lịch hẹn qua kênh ', booking_channel)),
       created_at
FROM appointments WHERE appointment_code LIKE 'APT-%-DEMO%';

INSERT INTO appointment_status_histories (appointment_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT id, 'PENDING', status, IF(status = 'CONFIRMED', @u_letan_hoa, owner_id),
       IF(status = 'CONFIRMED', 'Lễ tân xác nhận lịch hẹn', 'Chủ nuôi bận việc, xin hủy lịch'),
       created_at + INTERVAL 10 MINUTE
FROM appointments WHERE appointment_code LIKE 'APT-%-DEMO%' AND booking_channel = 'ONLINE' AND status <> 'PENDING';

DROP TEMPORARY TABLE demo_appointments;

-- ==============================================================================
-- ĐỢT KHÁM ĐÃ HOÀN TẤT: 18 ca trong 14 ngày trước ngày nạp, đã thu đủ tiền dịch vụ và thuốc.
-- Ghi thẳng vào bảng (không phát sự kiện, không gửi email) nên số liệu báo cáo cũng được ghi trực tiếp ở cuối.
-- KHÔNG bấm "Dựng lại báo cáo" (Admin): chức năng đó xóa vài ngày gần nhất rồi dựng từ outbox, mà dữ liệu mẫu không có outbox.
-- id cố định: đợt khám d840, chỉ định d850, hóa đơn dịch vụ d860, đơn thuốc d870, hóa đơn thuốc d880, kết quả CĐHA d890.
-- ==============================================================================
USE pet_clinic_clinical_db;
SET time_zone = '+00:00';
SET @today = DATE(UTC_TIMESTAMP() + INTERVAL 7 HOUR);
SET @year = YEAR(@today);

CREATE TEMPORARY TABLE dv (
    n INT PRIMARY KEY, day_ago INT NOT NULL, at_time TIME NOT NULL, pet_no INT NOT NULL, doc_no INT NOT NULL, emergency INT NOT NULL,
    reason VARCHAR(200) NOT NULL, diagnosis VARCHAR(200) NOT NULL, plan VARCHAR(200) NOT NULL, advice VARCHAR(200) NOT NULL,
    weight DECIMAL(5,2) NOT NULL, temp DECIMAL(4,1) NOT NULL, has_cls INT NOT NULL DEFAULT 0, t0 DATETIME NULL, visit_id BINARY(16) NULL
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

INSERT INTO dv (n, day_ago, at_time, pet_no, doc_no, emergency, reason, diagnosis, plan, advice, weight, temp) VALUES
( 1, 14, '09:00',  2, 3, 0, 'Đến lịch tiêm phòng', 'Sức khỏe tốt, đủ điều kiện tiêm', 'Tiêm vaccine 7 bệnh', 'Kiêng tắm 7 ngày, theo dõi sốt sau tiêm', 6.40, 38.6),
( 2, 13, '10:00',  5, 4, 0, 'Mệt mỏi, ăn ít 2 ngày', 'Nhiễm khuẩn đường hô hấp trên', 'Kháng sinh 5 ngày', 'Giữ ấm, cho uống đủ nước', 3.80, 39.4),
( 3, 12, '14:00',  8, 2, 0, 'Nôn sau khi ăn', 'Viêm dạ dày ruột cấp', 'Kháng sinh, ăn thức ăn mềm', 'Chia nhỏ bữa, tái khám nếu còn nôn', 11.20, 39.1),
( 4, 11, '09:30',  6, 3, 0, 'Tẩy giun định kỳ', 'Khỏe mạnh, tẩy giun định kỳ', 'Tẩy giun', 'Tẩy lại sau 3 tháng', 4.60, 38.5),
( 5, 10, '15:00', 12, 2, 0, 'Đi khập khiễng chân trước', 'Chấn thương phần mềm, không gãy xương', 'Kháng sinh, hạn chế vận động', 'Không cho chạy nhảy 10 ngày', 31.50, 38.8),
( 6,  9, '08:30', 11, 4, 0, 'Đến lịch tiêm phòng', 'Sức khỏe tốt, đủ điều kiện tiêm', 'Tiêm vaccine 4 bệnh', 'Theo dõi sau tiêm 24 giờ', 3.40, 38.4),
( 7,  8, '10:30', 10, 3, 0, 'Khám sức khỏe trước khi phối giống', 'Sức khỏe bình thường', 'Tẩy giun dự phòng', 'Duy trì chế độ ăn hiện tại', 28.70, 38.5),
( 8,  7, '14:30',  3, 4, 0, 'Ngứa, gãi nhiều', 'Viêm da nhiễm khuẩn nhẹ', 'Kháng sinh 3 ngày, vệ sinh da', 'Giữ da khô, tái khám sau 1 tuần', 5.10, 38.7),
( 9,  6, '09:00',  9, 2, 0, 'Bụng to, đi ngoài phân lỏng', 'Nhiễm giun tròn đường ruột', 'Tẩy giun', 'Vệ sinh chỗ nằm, tẩy lại sau 2 tuần', 2.90, 38.6),
(10,  5, '16:00', 14, 3, 0, 'Sụt cân, uống nhiều nước', 'Thiếu máu nhẹ, theo dõi thận', 'Kháng sinh, bổ sung dinh dưỡng', 'Tái khám và xét nghiệm lại sau 2 tuần', 3.20, 39.0),
(11,  4, '09:30',  4, 2, 0, 'Đến lịch tiêm phòng', 'Sức khỏe tốt, đủ điều kiện tiêm', 'Tiêm vaccine 7 bệnh', 'Kiêng tắm 7 ngày', 27.40, 38.5),
(12,  4, '14:00',  7, 4, 0, 'Chảy nước mắt', 'Viêm kết mạc', 'Kháng sinh 4 ngày, rửa mắt', 'Không để thú cưng dụi mắt', 3.90, 38.8),
(13,  3, '10:00', 13, 3, 1, 'Bị xe va quệt, khó thở', 'Chấn thương phần mềm vùng ngực', 'Kháng sinh 7 ngày, nghỉ ngơi', 'Theo dõi nhịp thở, quay lại ngay nếu khó thở', 14.80, 39.6),
(14,  2, '09:00',  1, 2, 0, 'Đến lịch tiêm phòng', 'Sức khỏe tốt, đủ điều kiện tiêm', 'Tiêm vaccine 4 bệnh', 'Theo dõi sau tiêm 24 giờ', 4.10, 38.5),
(15,  2, '15:30',  2, 4, 0, 'Tẩy giun định kỳ', 'Khỏe mạnh, tẩy giun định kỳ', 'Tẩy giun', 'Tẩy lại sau 3 tháng', 6.50, 38.6),
(16,  1, '10:00',  8, 2, 0, 'Tái khám tiêu hóa', 'Đã hồi phục, còn viêm ruột nhẹ', 'Kháng sinh 5 ngày', 'Ăn thức ăn dễ tiêu thêm 1 tuần', 11.60, 38.7),
(17,  1, '14:00',  5, 3, 0, 'Hắt hơi nhiều', 'Kích ứng đường hô hấp', 'Theo dõi tại nhà', 'Tránh bụi, khói thuốc', 3.85, 38.5),
(18,  1, '16:00', 12, 2, 0, 'Tái khám chân, kiểm tra ổ bụng', 'Chân đã ổn, ổ bụng bình thường', 'Không cần dùng thuốc', 'Tăng dần vận động', 31.80, 38.6);

UPDATE dv SET t0 = TIMESTAMP(@today - INTERVAL day_ago DAY, at_time) - INTERVAL 7 HOUR,
              visit_id = UUID_TO_BIN(CONCAT('019a9442-d840-7000-8000-', LPAD(n, 12, '0')));

-- Chỉ định: k = 0 là phí khám, k >= 1 là dịch vụ thêm
CREATE TEMPORARY TABLE ds (n INT NOT NULL, k INT NOT NULL, code VARCHAR(50) NOT NULL, PRIMARY KEY (n, k))
    DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
INSERT INTO ds (n, k, code) SELECT n, 0, 'EXAM_GEN' FROM dv;
INSERT INTO ds (n, k, code) VALUES
(1,1,'VAC_7B'), (2,1,'LAB_CBC'), (3,1,'IMG_US_AB'), (4,1,'DEWORM'), (5,1,'IMG_XRAY'), (6,1,'VAC_4B'), (7,1,'LAB_CBC'),
(9,1,'DEWORM'), (10,1,'LAB_CBC'), (10,2,'IMG_US_AB'), (11,1,'VAC_7B'), (13,1,'IMG_XRAY'), (13,2,'LAB_CBC'),
(14,1,'VAC_4B'), (15,1,'DEWORM'), (16,1,'LAB_CBC'), (18,1,'IMG_US_AB');

-- Ghép dịch vụ với giá hiện hành và mốc giờ (phút tính từ lúc tiếp đón)
CREATE TEMPORARY TABLE dl AS
SELECT d.n, d.k, s.id service_id, s.code, s.name, c.code category_code, c.name category_name,
       CASE c.code WHEN 'EXAMINATION' THEN 'EXAM' WHEN 'LABORATORY' THEN 'LAB' WHEN 'IMAGING' THEN 'IMG' ELSE 'ROOM' END kind,
       pr.price, pr.vat_rate,
       UUID_TO_BIN(CONCAT('019a9442-d850-7000-8000-', LPAD(d.n * 10 + d.k, 12, '0'))) detail_id,
       UUID_TO_BIN(CONCAT('019a9442-d860-7000-8000-', LPAD(d.n * 10 + d.k, 12, '0'))) invoice_id,
       CONCAT('SINV-', @year, '-DEMO', LPAD(d.n * 10 + d.k, 3, '0')) invoice_code
FROM ds d
JOIN services s ON s.code = d.code
JOIN service_categories c ON c.id = s.category_id
JOIN v_current_service_prices pr ON pr.service_id = s.id;

CREATE TEMPORARY TABLE cls_visits AS SELECT DISTINCT n FROM dl WHERE kind IN ('LAB', 'IMG');
UPDATE dv JOIN cls_visits c ON c.n = dv.n SET dv.has_cls = 1;

INSERT INTO pet_visits (id, visit_code, pet_id, doctor_id, doctor_name_snapshot, receptionist_id, is_emergency, reason_for_visit, status, checked_in_at, version)
SELECT v.visit_id, CONCAT('VIS-', @year, '-DEMO', LPAD(v.n, 2, '0')), UUID_TO_BIN(CONCAT('019a9442-d820-7000-8000-', LPAD(v.pet_no, 12, '0'))),
       u.user_id, u.full_name, UUID_TO_BIN('019a9442-d810-7000-8000-000000000005'), v.emergency, v.reason, 'COMPLETED', v.t0, 5
FROM dv v JOIN pet_clinic_auth_db.user_profiles u ON u.user_id = UUID_TO_BIN(CONCAT('019a9442-d810-7000-8000-', LPAD(v.doc_no, 12, '0')));

INSERT INTO vital_signs (visit_id, weight_kg, temperature_c, heart_rate_bpm, respiratory_rate_bpm, body_condition_score, recorded_by, recorded_at)
SELECT v.visit_id, v.weight, v.temp, 90 + v.n * 3, 20 + v.n % 9, 5, p.doctor_id, v.t0 + INTERVAL 10 MINUTE
FROM dv v JOIN pet_visits p ON p.id = v.visit_id;

INSERT INTO medical_records (visit_id, anamnesis, clinical_findings, preliminary_diagnosis, final_diagnosis, treatment_plan, doctor_advice, created_at, updated_at, version)
SELECT visit_id, reason, CONCAT('Thân nhiệt ', temp, ' °C, cân nặng ', weight, ' kg'), diagnosis, diagnosis, plan, advice,
       t0 + INTERVAL 10 MINUTE, t0 + INTERVAL 50 MINUTE, 2
FROM dv;

-- Lịch sử đợt khám (ca có XN / CĐHA đi qua chờ kết quả)
INSERT INTO pet_visit_status_histories (visit_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT visit_id, NULL, 'WAITING', UUID_TO_BIN('019a9442-d810-7000-8000-000000000005'), 'Tiếp nhận khách vãng lai', t0 FROM dv;
INSERT INTO pet_visit_status_histories (visit_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT v.visit_id, 'WAITING', 'IN_PROGRESS', p.doctor_id, 'Bác sĩ bắt đầu khám lâm sàng Giai đoạn 1', v.t0 + INTERVAL 10 MINUTE
FROM dv v JOIN pet_visits p ON p.id = v.visit_id;
INSERT INTO pet_visit_status_histories (visit_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT v.visit_id, 'IN_PROGRESS', 'WAITING_RESULTS', p.doctor_id, 'Bác sĩ chỉ định cận lâm sàng, ca chuyển sang chờ kết quả', v.t0 + INTERVAL 18 MINUTE
FROM dv v JOIN pet_visits p ON p.id = v.visit_id WHERE v.has_cls = 1;
INSERT INTO pet_visit_status_histories (visit_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT visit_id, 'WAITING_RESULTS', 'RESULTS_READY', NULL, 'Đã có đủ kết quả cận lâm sàng', t0 + INTERVAL 40 MINUTE FROM dv WHERE has_cls = 1;
INSERT INTO pet_visit_status_histories (visit_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT v.visit_id, 'RESULTS_READY', 'IN_PROGRESS', p.doctor_id, 'Bác sĩ bắt đầu khám Giai đoạn 2 (đọc kết quả cận lâm sàng)', v.t0 + INTERVAL 44 MINUTE
FROM dv v JOIN pet_visits p ON p.id = v.visit_id WHERE v.has_cls = 1;
INSERT INTO pet_visit_status_histories (visit_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT v.visit_id, 'IN_PROGRESS', 'WAITING_PAYMENT', p.doctor_id, 'Bác sĩ chốt chuyên môn, khóa hồ sơ bệnh án và chuyển sang thanh toán', v.t0 + INTERVAL 50 MINUTE
FROM dv v JOIN pet_visits p ON p.id = v.visit_id;
INSERT INTO pet_visit_status_histories (visit_id, from_status, to_status, changed_by_user_id, notes, created_at)
SELECT visit_id, 'WAITING_PAYMENT', 'COMPLETED', UUID_TO_BIN('019a9442-d810-7000-8000-000000000005'), 'Đã thu đủ hóa đơn dịch vụ, hoàn tất đợt khám',
       t0 + INTERVAL 55 MINUTE FROM dv;

INSERT INTO visit_service_details (id, visit_id, service_id, quantity, status, notes, created_at, version)
SELECT l.detail_id, v.visit_id, l.service_id, 1, 'COMPLETED', IF(l.kind = 'EXAM', 'Phí khám lâm sàng (lập lúc tiếp đón)', NULL),
       v.t0 + INTERVAL IF(l.kind = 'EXAM', 0, 18) MINUTE, IF(l.kind = 'ROOM', 1, 2)
FROM dl l JOIN dv v ON v.n = l.n;

-- Lịch sử chỉ định: ORDERED -> START_PROCESSING -> (lấy mẫu) -> COMPLETED; người làm: Bác sĩ, KTV xét nghiệm (06), KTV CĐHA (07)
CREATE TEMPORARY TABLE dh AS
SELECT l.detail_id, v.visit_id, v.t0, l.kind, v.has_cls,
       CASE l.kind WHEN 'LAB' THEN UUID_TO_BIN('019a9442-d810-7000-8000-000000000006')
                   WHEN 'IMG' THEN UUID_TO_BIN('019a9442-d810-7000-8000-000000000007') ELSE p.doctor_id END worker_id,
       IF(l.kind = 'EXAM', UUID_TO_BIN('019a9442-d810-7000-8000-000000000005'), p.doctor_id) orderer_id
FROM dl l JOIN dv v ON v.n = l.n JOIN pet_visits p ON p.id = v.visit_id;

INSERT INTO visit_service_detail_histories (visit_service_detail_id, from_status, to_status, action, changed_by_user_id, created_at)
SELECT detail_id, NULL, 'PENDING', 'ORDERED', orderer_id, t0 + INTERVAL IF(kind = 'EXAM', 0, 18) MINUTE FROM dh;
INSERT INTO visit_service_detail_histories (visit_service_detail_id, from_status, to_status, action, changed_by_user_id, created_at)
SELECT detail_id, 'PENDING', 'IN_PROGRESS', 'START_PROCESSING', worker_id,
       t0 + INTERVAL CASE kind WHEN 'EXAM' THEN 10 WHEN 'ROOM' THEN 20 ELSE 28 END MINUTE FROM dh;
INSERT INTO visit_service_detail_histories (visit_service_detail_id, from_status, to_status, action, changed_by_user_id, created_at)
SELECT detail_id, 'IN_PROGRESS', 'IN_PROGRESS', 'SAMPLE_COLLECTED', worker_id, t0 + INTERVAL 32 MINUTE FROM dh WHERE kind = 'LAB';
INSERT INTO visit_service_detail_histories (visit_service_detail_id, from_status, to_status, action, changed_by_user_id, created_at)
SELECT detail_id, 'IN_PROGRESS', 'COMPLETED', 'COMPLETED', worker_id,
       t0 + INTERVAL CASE kind WHEN 'EXAM' THEN IF(has_cls = 1, 18, 50) WHEN 'ROOM' THEN 21 ELSE 40 END MINUTE FROM dh;

-- Hóa đơn dịch vụ đã thu: phí khám thu lúc tiếp đón (cấp cứu thu sau), XN / CĐHA thu trước khi làm, dịch vụ tại phòng thu khi chốt ca
INSERT INTO service_invoices (id, invoice_code, visit_service_detail_id, unit_price, vat_rate, discount_amount, payment_status, cashier_id, paid_at, created_at, version)
SELECT l.invoice_id, l.invoice_code, l.detail_id, l.price, l.vat_rate, 0, 'PAID', UUID_TO_BIN('019a9442-d810-7000-8000-000000000005'),
       v.t0 + INTERVAL CASE WHEN l.kind = 'ROOM' OR v.emergency = 1 THEN 55 WHEN l.kind = 'EXAM' THEN 3 ELSE 22 END MINUTE,
       v.t0 + INTERVAL IF(l.kind = 'EXAM', 0, 18) MINUTE, 1
FROM dl l JOIN dv v ON v.n = l.n;

-- Kết quả xét nghiệm (khoảng tham chiếu chụp theo loài)
CREATE TEMPORARY TABLE dr (n INT NOT NULL, item VARCHAR(30) NOT NULL, val DECIMAL(8,2) NOT NULL) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
INSERT INTO dr VALUES
(2,'WBC',21.30),(2,'RBC',7.20),(2,'HGB',11.50),(2,'PLT',420),     (7,'WBC',11.20),(7,'RBC',6.80),(7,'HGB',14.90),(7,'PLT',310),
(10,'WBC',12.40),(10,'RBC',4.60),(10,'HGB',9.80),(10,'PLT',510),  (13,'WBC',18.60),(13,'RBC',6.10),(13,'HGB',13.40),(13,'PLT',180),
(16,'WBC',9.70),(16,'RBC',7.00),(16,'HGB',15.20),(16,'PLT',350);
INSERT INTO lab_test_results (visit_service_detail_id, lab_test_item_id, result_value, min_value_snapshot, max_value_snapshot, performed_by, created_at)
SELECT l.detail_id, i.id, r.val, g.min_value, g.max_value, UUID_TO_BIN('019a9442-d810-7000-8000-000000000006'), v.t0 + INTERVAL 40 MINUTE
FROM dr r
JOIN dl l ON l.n = r.n AND l.kind = 'LAB'
JOIN dv v ON v.n = r.n
JOIN lab_test_items i ON i.code = r.item
JOIN pets pet ON pet.id = UUID_TO_BIN(CONCAT('019a9442-d820-7000-8000-', LPAD(v.pet_no, 12, '0')))
JOIN lab_test_reference_ranges g ON g.lab_test_item_id = i.id AND g.species_id = pet.species_id;

-- Kết quả chẩn đoán hình ảnh (mẫu không kèm tệp ảnh)
INSERT INTO imaging_results (id, visit_service_detail_id, description, conclusion, performed_by, performed_at)
SELECT UUID_TO_BIN(CONCAT('019a9442-d890-7000-8000-', LPAD(l.n * 10 + l.k, 12, '0'))), l.detail_id,
       IF(l.code = 'IMG_XRAY', 'Phim chụp rõ, cấu trúc xương đều, không thấy đường gãy', 'Gan, thận, lách, bàng quang kích thước bình thường'),
       IF(l.code = 'IMG_XRAY', 'Chưa phát hiện tổn thương xương', 'Chưa phát hiện bất thường ổ bụng'),
       UUID_TO_BIN('019a9442-d810-7000-8000-000000000007'), v.t0 + INTERVAL 40 MINUTE
FROM dl l JOIN dv v ON v.n = l.n WHERE l.kind = 'IMG';

-- Đơn thuốc và hóa đơn thuốc đã thu
CREATE TEMPORARY TABLE dm (n INT NOT NULL, code VARCHAR(50) NOT NULL, qty INT NOT NULL, dosage VARCHAR(100) NOT NULL,
    frequency VARCHAR(100) NOT NULL, days INT NOT NULL, PRIMARY KEY (n, code)) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;
INSERT INTO dm VALUES
(2,'MED_AMOX',10,'1 viên','Ngày 2 lần',5), (3,'MED_AMOX',14,'1 viên','Ngày 2 lần',7), (5,'MED_AMOX',10,'1 viên','Ngày 2 lần',5),
(7,'MED_DRON_DOG',2,'2 viên','Uống 1 lần',1), (8,'MED_AMOX',6,'1 viên','Ngày 2 lần',3), (9,'MED_DRON_DOG',1,'1 viên','Uống 1 lần',1),
(10,'MED_AMOX',10,'1 viên','Ngày 2 lần',5), (12,'MED_AMOX',8,'1 viên','Ngày 2 lần',4), (13,'MED_AMOX',14,'1 viên','Ngày 2 lần',7),
(15,'MED_DRON_DOG',1,'1 viên','Uống 1 lần',1), (16,'MED_AMOX',10,'1 viên','Ngày 2 lần',5);

CREATE TEMPORARY TABLE di AS
SELECT m.n, m.qty, m.dosage, m.frequency, m.days, med.id medicine_id, med.code, med.name, med.base_unit, c.code category_code, c.name category_name,
       pr.sale_price, pr.vat_rate,
       UUID_TO_BIN(CONCAT('019a9442-d870-7000-8000-', LPAD(m.n, 12, '0'))) prescription_id,
       UUID_TO_BIN(CONCAT('019a9442-d880-7000-8000-', LPAD(m.n, 12, '0'))) invoice_id,
       CONCAT('MINV-', @year, '-DEMO', LPAD(m.n, 2, '0')) invoice_code
FROM dm m
JOIN pet_clinic_billing_pharmacy_db.medicines med ON med.code = m.code
JOIN pet_clinic_billing_pharmacy_db.medicine_categories c ON c.id = med.category_id
JOIN pet_clinic_billing_pharmacy_db.v_current_medicine_prices pr ON pr.medicine_id = med.id;

INSERT INTO prescriptions (id, visit_id, doctor_notes, created_at)
SELECT i.prescription_id, v.visit_id, v.advice, v.t0 + INTERVAL 48 MINUTE FROM di i JOIN dv v ON v.n = i.n;
INSERT INTO prescription_items (prescription_id, medicine_id, medicine_name_snapshot, unit_snapshot, quantity, dosage, frequency, duration_days)
SELECT prescription_id, medicine_id, name, base_unit, qty, dosage, frequency, days FROM di;

INSERT INTO pet_clinic_billing_pharmacy_db.medicine_invoices (id, invoice_code, prescription_id, visit_id, customer_name_snapshot, customer_phone_snapshot,
    pet_name_snapshot, doctor_name_snapshot, discount_amount, payment_status, cashier_id, paid_at, created_at, version)
SELECT i.invoice_id, i.invoice_code, i.prescription_id, v.visit_id, pet.owner_name_snapshot, pet.owner_phone_snapshot, pet.name, p.doctor_name_snapshot,
       0, 'PAID', UUID_TO_BIN('019a9442-d810-7000-8000-000000000005'), v.t0 + INTERVAL 57 MINUTE, v.t0 + INTERVAL 50 MINUTE, 1
FROM di i JOIN dv v ON v.n = i.n JOIN pet_visits p ON p.id = v.visit_id JOIN pets pet ON pet.id = p.pet_id;
INSERT INTO pet_clinic_billing_pharmacy_db.medicine_invoice_items (medicine_invoice_id, medicine_id, prescribed_quantity, quantity, unit_price, vat_rate)
SELECT invoice_id, medicine_id, qty, qty, sale_price, vat_rate FROM di;

-- Sổ kho: nhập bù đúng số đã bán rồi xuất bán, nên medicine_stocks giữ nguyên và vẫn bằng tổng sổ kho
INSERT INTO pet_clinic_billing_pharmacy_db.inventory_transactions (medicine_id, transaction_type, quantity, notes, created_by, created_at)
SELECT medicine_id, 'IMPORT', SUM(qty), 'Nhập bổ sung (dữ liệu demo)', UUID_TO_BIN('019a9442-d810-7000-8000-000000000001'),
       UTC_TIMESTAMP() - INTERVAL 16 DAY
FROM di GROUP BY medicine_id;
INSERT INTO pet_clinic_billing_pharmacy_db.inventory_transactions (medicine_id, transaction_type, quantity, medicine_invoice_id, created_by, created_at)
SELECT i.medicine_id, 'EXPORT_SALE', -i.qty, i.invoice_id, UUID_TO_BIN('019a9442-d810-7000-8000-000000000005'), v.t0 + INTERVAL 57 MINUTE
FROM di i JOIN dv v ON v.n = i.n;

-- ---------------- Mô hình đọc của reporting-service (thay cho các sự kiện) ----------------
INSERT INTO pet_clinic_reporting_db.visit_facts (visit_id, visit_code, business_date, checked_in_at, completed_at, current_status, is_emergency,
    pet_id, pet_name, species_code, owner_id, owner_name, doctor_id, doctor_name)
SELECT p.id, p.visit_code, DATE(v.t0 + INTERVAL 7 HOUR), v.t0, v.t0 + INTERVAL 55 MINUTE, 'COMPLETED', p.is_emergency,
       pet.id, pet.name, sp.code, pet.owner_id, pet.owner_name_snapshot, p.doctor_id, p.doctor_name_snapshot
FROM dv v JOIN pet_visits p ON p.id = v.visit_id JOIN pets pet ON pet.id = p.pet_id JOIN species sp ON sp.id = pet.species_id;

INSERT INTO pet_clinic_reporting_db.revenue_facts (revenue_type, entry_type, source_invoice_id, invoice_code, item_id, item_code, item_name,
    category_code, category_name, visit_id, doctor_id, doctor_name, cashier_id, business_date, occurred_at, quantity,
    amount_before_vat, vat_amount, discount_amount, net_amount)
SELECT 'SERVICE', 'SALE', si.id, si.invoice_code, l.service_id, l.code, l.name, l.category_code, l.category_name, p.id, p.doctor_id, p.doctor_name_snapshot,
       si.cashier_id, DATE(si.paid_at + INTERVAL 7 HOUR), si.paid_at, 1,
       si.unit_price, ROUND(si.unit_price * si.vat_rate, 2), 0, si.unit_price + ROUND(si.unit_price * si.vat_rate, 2)
FROM dl l JOIN service_invoices si ON si.id = l.invoice_id JOIN dv v ON v.n = l.n JOIN pet_visits p ON p.id = v.visit_id;

INSERT INTO pet_clinic_reporting_db.revenue_facts (revenue_type, entry_type, source_invoice_id, invoice_code, item_id, item_code, item_name,
    category_code, category_name, visit_id, doctor_id, doctor_name, cashier_id, business_date, occurred_at, quantity,
    amount_before_vat, vat_amount, discount_amount, net_amount)
SELECT 'MEDICINE', 'SALE', i.invoice_id, i.invoice_code, i.medicine_id, i.code, i.name, i.category_code, i.category_name, p.id, p.doctor_id,
       p.doctor_name_snapshot, UUID_TO_BIN('019a9442-d810-7000-8000-000000000005'), DATE(v.t0 + INTERVAL 57 MINUTE + INTERVAL 7 HOUR),
       v.t0 + INTERVAL 57 MINUTE, i.qty, i.sale_price * i.qty, ROUND(i.sale_price * i.qty * i.vat_rate, 2), 0,
       i.sale_price * i.qty + ROUND(i.sale_price * i.qty * i.vat_rate, 2)
FROM di i JOIN dv v ON v.n = i.n JOIN pet_visits p ON p.id = v.visit_id;

INSERT INTO pet_clinic_reporting_db.daily_revenue_summaries (business_date, revenue_type, category_code, category_name, line_count,
    amount_before_vat, vat_amount, discount_amount, net_amount)
SELECT business_date, revenue_type, category_code, category_name, COUNT(*), SUM(amount_before_vat), SUM(vat_amount), SUM(discount_amount), SUM(net_amount)
FROM pet_clinic_reporting_db.revenue_facts WHERE invoice_code LIKE '%-DEMO%'
GROUP BY business_date, revenue_type, category_code, category_name
ON DUPLICATE KEY UPDATE line_count = daily_revenue_summaries.line_count + VALUES(line_count),
    amount_before_vat = daily_revenue_summaries.amount_before_vat + VALUES(amount_before_vat),
    vat_amount = daily_revenue_summaries.vat_amount + VALUES(vat_amount),
    discount_amount = daily_revenue_summaries.discount_amount + VALUES(discount_amount),
    net_amount = daily_revenue_summaries.net_amount + VALUES(net_amount);

INSERT INTO pet_clinic_reporting_db.doctor_daily_performances (business_date, doctor_id, doctor_name, completed_visits, cancelled_visits,
    emergency_visits, service_net_revenue)
SELECT f.business_date, f.doctor_id, f.doctor_name, COUNT(*), 0, SUM(f.is_emergency),
       COALESCE(SUM((SELECT SUM(r.net_amount) FROM pet_clinic_reporting_db.revenue_facts r
                     WHERE r.visit_id = f.visit_id AND r.revenue_type = 'SERVICE')), 0)
FROM pet_clinic_reporting_db.visit_facts f
WHERE f.visit_code LIKE '%-DEMO%'
GROUP BY f.business_date, f.doctor_id, f.doctor_name
ON DUPLICATE KEY UPDATE completed_visits = doctor_daily_performances.completed_visits + VALUES(completed_visits),
    emergency_visits = doctor_daily_performances.emergency_visits + VALUES(emergency_visits),
    service_net_revenue = doctor_daily_performances.service_net_revenue + VALUES(service_net_revenue);

DROP TEMPORARY TABLE dv, ds, dl, cls_visits, dh, dr, dm, di;

-- ==============================================================================
-- DANH MỤC BỔ SUNG CHO DEMO: thêm 1 gói xét nghiệm (sinh hóa máu, 5 chỉ số) và 6 thuốc kèm giá, tồn kho đầu kỳ.
-- Khoảng tham chiếu là giá trị minh họa cho demo, không dùng để chẩn đoán thật.
-- ==============================================================================
SET NAMES utf8mb4;
SET @u_admin = UUID_TO_BIN('019a9442-d800-7729-87cc-fbb1ceda8817');
SET @s_bio = UUID_TO_BIN('019a9442-d8a0-7000-8000-000000000001');
SET @m_doxy = UUID_TO_BIN('019a9442-d8b0-7000-8000-000000000001');
SET @m_marbo = UUID_TO_BIN('019a9442-d8b0-7000-8000-000000000002');
SET @m_nexg = UUID_TO_BIN('019a9442-d8b0-7000-8000-000000000003');
SET @m_revo = UUID_TO_BIN('019a9442-d8b0-7000-8000-000000000004');
SET @m_nutri = UUID_TO_BIN('019a9442-d8b0-7000-8000-000000000005');
SET @m_forti = UUID_TO_BIN('019a9442-d8b0-7000-8000-000000000006');

USE pet_clinic_clinical_db;
START TRANSACTION;

INSERT INTO services (id, category_id, code, name, unit, estimated_minutes, description, preparation_notes)
SELECT @s_bio, c.id, 'LAB_BIO', 'Xét nghiệm sinh hóa máu (chức năng gan, thận)', 'Lần', 45,
       'Đánh giá men gan, chức năng thận và đường huyết', 'Nhịn ăn 8 giờ trước khi lấy máu'
FROM service_categories c WHERE c.code = 'LABORATORY';

INSERT INTO service_prices (service_id, price, vat_rate, effective_from, change_reason, created_by) VALUES
(@s_bio, 300000.00, 0.00, '2026-01-01 00:00:00', 'Bảng giá khởi tạo', @u_admin);

INSERT INTO lab_test_items (code, name, unit, description) VALUES
('ALT', 'Men gan ALT', 'U/L', 'Alanine aminotransferase'),
('AST', 'Men gan AST', 'U/L', 'Aspartate aminotransferase'),
('BUN', 'Urê máu (BUN)', 'mg/dL', 'Nitơ urê trong máu'),
('CREA', 'Creatinine', 'mg/dL', 'Chức năng lọc của thận'),
('GLU', 'Đường huyết (Glucose)', 'mg/dL', 'Nồng độ glucose trong máu');

INSERT INTO service_lab_test_items (service_id, lab_test_item_id)
SELECT @s_bio, id FROM lab_test_items WHERE code IN ('ALT', 'AST', 'BUN', 'CREA', 'GLU');

INSERT INTO lab_test_reference_ranges (lab_test_item_id, species_id, min_value, max_value)
SELECT i.id, s.id, v.min_v, v.max_v
FROM (
    SELECT 'ALT' AS item, 'DOG' AS sp, 10.00 AS min_v, 125.00 AS max_v
    UNION ALL SELECT 'AST', 'DOG', 0.00, 50.00
    UNION ALL SELECT 'BUN', 'DOG', 7.00, 27.00
    UNION ALL SELECT 'CREA', 'DOG', 0.50, 1.80
    UNION ALL SELECT 'GLU', 'DOG', 74.00, 143.00
    UNION ALL SELECT 'ALT', 'CAT', 12.00, 130.00
    UNION ALL SELECT 'AST', 'CAT', 0.00, 48.00
    UNION ALL SELECT 'BUN', 'CAT', 16.00, 36.00
    UNION ALL SELECT 'CREA', 'CAT', 0.80, 2.40
    UNION ALL SELECT 'GLU', 'CAT', 74.00, 159.00
) v
JOIN lab_test_items i ON i.code = v.item
JOIN species s ON s.code = v.sp;
COMMIT;

USE pet_clinic_billing_pharmacy_db;
START TRANSACTION;

INSERT INTO medicines (id, category_id, code, name, dosage_form, strength, base_unit, packaging_spec, manufacturer, country_of_origin, storage_conditions, requires_prescription, min_stock_alert)
SELECT v.id, c.id, v.code, v.name, v.form, v.strength, v.unit, v.pack, v.maker, v.origin, v.storage, v.rx, v.min_alert
FROM (
    SELECT @m_doxy AS id, 'ANTIBIOTIC' AS cat, 'MED_DOXY' AS code, 'Doxycycline 100mg' AS name, 'Viên nén' AS form, '100mg' AS strength, 'Viên' AS unit, 'Hộp 10 vỉ x 10 viên' AS pack, 'Vemedim' AS maker, 'Việt Nam' AS origin, 'Nơi khô ráo, dưới 30 độ C' AS storage, TRUE AS rx, 30 AS min_alert
    UNION ALL SELECT @m_marbo, 'ANTIBIOTIC', 'MED_MARBO', 'Marbocyl P 20mg', 'Viên nén', '20mg', 'Viên', 'Hộp 10 vỉ x 10 viên', 'Vetoquinol', 'Pháp', 'Nơi khô ráo, tránh ánh sáng', TRUE, 20
    UNION ALL SELECT @m_nexg, 'ANTIPARASITIC', 'MED_NEXGARD', 'NexGard trị ve rận cho chó 10 - 25kg', 'Viên nhai', '68mg', 'Viên', 'Hộp 3 viên', 'Boehringer Ingelheim', 'Pháp', 'Nơi khô ráo, dưới 30 độ C', FALSE, 10
    UNION ALL SELECT @m_revo, 'ANTIPARASITIC', 'MED_REVOLUTION', 'Revolution nhỏ gáy trị ký sinh trùng cho mèo', 'Ống nhỏ gáy', '45mg', 'Ống', 'Hộp 3 ống', 'Zoetis', 'Hoa Kỳ', 'Dưới 30 độ C, tránh ánh sáng', FALSE, 10
    UNION ALL SELECT @m_nutri, 'SUPPLEMENT', 'MED_NUTRIPLUS', 'Gel dinh dưỡng Nutri-Plus 120g', 'Gel uống', NULL, 'Tuýp', 'Tuýp 120g', 'Virbac', 'Pháp', 'Nơi khô ráo, dưới 30 độ C', FALSE, 5
    UNION ALL SELECT @m_forti, 'SUPPLEMENT', 'MED_FORTIFLORA', 'Men tiêu hóa FortiFlora', 'Bột pha', '1g', 'Gói', 'Hộp 30 gói', 'Purina', 'Hoa Kỳ', 'Nơi khô ráo, dưới 25 độ C', FALSE, 30
) v JOIN medicine_categories c ON c.code = v.cat;

INSERT INTO medicine_ingredients (medicine_id, ingredient_name, strength_value, strength_unit) VALUES
(@m_doxy, 'Doxycycline', 100.000, 'mg'),
(@m_marbo, 'Marbofloxacin', 20.000, 'mg'),
(@m_nexg, 'Afoxolaner', 68.000, 'mg'),
(@m_revo, 'Selamectin', 45.000, 'mg'),
(@m_nutri, 'Vitamin và khoáng chất tổng hợp', NULL, NULL),
(@m_forti, 'Enterococcus faecium SF68', NULL, NULL);

INSERT INTO medicine_prices (medicine_id, sale_price, vat_rate, effective_from, change_reason, created_by) VALUES
(@m_doxy, 8000.00, 0.05, '2026-01-01 00:00:00', 'Bảng giá khởi tạo', @u_admin),
(@m_marbo, 18000.00, 0.05, '2026-01-01 00:00:00', 'Bảng giá khởi tạo', @u_admin),
(@m_nexg, 165000.00, 0.05, '2026-01-01 00:00:00', 'Bảng giá khởi tạo', @u_admin),
(@m_revo, 180000.00, 0.05, '2026-01-01 00:00:00', 'Bảng giá khởi tạo', @u_admin),
(@m_nutri, 150000.00, 0.05, '2026-01-01 00:00:00', 'Bảng giá khởi tạo', @u_admin),
(@m_forti, 22000.00, 0.05, '2026-01-01 00:00:00', 'Bảng giá khởi tạo', @u_admin);

INSERT INTO medicine_stocks (medicine_id, quantity_on_hand) VALUES
(@m_doxy, 300), (@m_marbo, 150), (@m_nexg, 60), (@m_revo, 45), (@m_nutri, 30), (@m_forti, 200);

INSERT INTO inventory_transactions (medicine_id, transaction_type, quantity, notes, created_by) VALUES
(@m_doxy, 'IMPORT', 300, 'Tồn kho đầu kỳ', @u_admin),
(@m_marbo, 'IMPORT', 150, 'Tồn kho đầu kỳ', @u_admin),
(@m_nexg, 'IMPORT', 60, 'Tồn kho đầu kỳ', @u_admin),
(@m_revo, 'IMPORT', 45, 'Tồn kho đầu kỳ', @u_admin),
(@m_nutri, 'IMPORT', 30, 'Tồn kho đầu kỳ', @u_admin),
(@m_forti, 'IMPORT', 200, 'Tồn kho đầu kỳ', @u_admin);
COMMIT;
