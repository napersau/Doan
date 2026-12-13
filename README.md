# VetClinic: Hệ thống quản lý phòng khám thú y PawCare

Đồ án tốt nghiệp. Hệ thống quản lý một phòng khám thú y theo **kiến trúc microservices**. Phạm vi gồm cả quy trình của phòng khám: chủ nuôi đặt lịch trực tuyến, lễ tân tiếp đón, thu phí và phát số thứ tự, Bác sĩ khám, phòng xét nghiệm và chẩn đoán hình ảnh làm cận lâm sàng, kê đơn, thu tiền, bán thuốc trừ kho, cuối cùng là báo cáo doanh thu.

| Thành viên | Vai trò |
|---|---|
| Lưu Minh Hiển | Trưởng nhóm, Backend (Outbox, hàng đợi Redis, xử lý đồng thời, Circuit Breaker, ngoại lệ phân tán, báo cáo) |
| Nguyễn Đức Khởi | Backend và DevOps (Docker, Eureka, API Gateway, xác thực, RabbitMQ, Feign, WebSocket, Xét nghiệm / CĐHA) |
| Vũ Hồng Linh | Frontend (React) |

---

## 1. Chức năng theo vai trò

| Vai trò | Chức năng chính |
|---|---|
| **Chủ nuôi** | Đăng ký tài khoản; quản lý thú cưng; xem khung giờ trống và đặt lịch, đổi lịch, hủy lịch (trước giờ hẹn ít nhất 2 giờ); xem lịch sử khám, kết quả xét nghiệm và đơn thuốc; nhận số thứ tự và thông báo theo thời gian thực |
| **Lễ tân** | Duyệt lịch hẹn; tiếp đón khách có hẹn, khách vãng lai và ca cấp cứu; phân công Bác sĩ; thu phí khám, phí cận lâm sàng và hóa đơn cuối ca (có giảm giá, ghi công nợ); bán thuốc theo đơn; in hóa đơn thuốc; mục **Ca đã xử lý** để lọc, thống kê và xuất CSV |
| **Bác sĩ** | Hàng đợi của mình; gọi số; ghi sinh hiệu và hồ sơ khám; chỉ định xét nghiệm, chẩn đoán hình ảnh và dịch vụ làm tại phòng; xem kết quả cận lâm sàng; kết luận và kê đơn; **in đơn thuốc**; chốt ca; mục **Ca đã khám** để lọc, thống kê và xuất CSV |
| **KTV xét nghiệm / KTV chẩn đoán hình ảnh** | Hàng đợi phòng; gọi số; nhập chỉ số xét nghiệm (tự đánh giá Thấp / Bình thường / Cao theo khoảng tham chiếu); tải ảnh X-quang, siêu âm (JPEG, PNG, DICOM) |
| **Quản trị viên** | Tài khoản và nhân sự; danh mục loài, dịch vụ, bảng giá có hiệu lực theo ngày; danh mục thuốc và kho; báo cáo doanh thu, hiệu suất Bác sĩ, lượt khám; mở lại hồ sơ đã khóa; dựng lại hàng đợi và báo cáo |

Quy tắc nghiệp vụ đáng chú ý:
- **Thu trước, phát số sau.** Đóng phí khám xong mới có số vào hàng đợi Bác sĩ. Cận lâm sàng cũng phải nộp tiền xong mới có số vào phòng xét nghiệm hoặc chẩn đoán hình ảnh.
- **Ca cấp cứu** có số ngay và đứng đầu mọi hàng đợi; thu tiền sau.
- **Giá được chụp lại lúc chỉ định.** Đổi bảng giá không ảnh hưởng ca đang mở.
- **Thu tiền thuốc, trừ kho và ghi nhật ký kho nằm trong một giao dịch.** Thiếu kho thì hủy toàn bộ; hai quầy thu trùng một hóa đơn thì một quầy bị từ chối.

---

## 2. Kiến trúc

```
                 Trình duyệt (React, :3000)
                          │  REST + WebSocket (STOMP)
                          ▼
                 API Gateway (:8080)  ── kiểm tra JWT, định tuyến, CORS
                          │
   ┌──────────┬───────────┼─────────────┬──────────────┬──────────────┐
   ▼          ▼           ▼             ▼              ▼              ▼
  auth   appointment   clinical   billing-pharmacy  notification   reporting
 (8081)    (8082)       (8083)        (8084)          (8085)         (8086)
   │          │           │  └── Redis (hàng đợi)       │              │
   └──────────┴───── MySQL (mỗi service một CSDL) ──────┴──────────────┘
                          │
              RabbitMQ (sự kiện, Transactional Outbox)   Eureka (8761)
```

| Service | Trách nhiệm | CSDL |
|---|---|---|
| `service-registry` | Eureka, đăng ký và tìm service | – |
| `api-gateway` | Cổng vào duy nhất: xác thực JWT, định tuyến, CORS, chặn `/internal/**` | – |
| `auth-service` | Đăng nhập, Access / Refresh Token, người dùng, nhân sự, hồ sơ Bác sĩ | `pet_clinic_auth_db` |
| `appointment-service` | Khung giờ, đặt lịch, tự đánh dấu khách không đến | `pet_clinic_appointment_db` |
| `clinical-service` | Thú cưng, danh mục dịch vụ, đợt khám, hàng đợi, cận lâm sàng, hóa đơn dịch vụ, đơn thuốc | `pet_clinic_clinical_db` |
| `billing-pharmacy-service` | Danh mục thuốc, giá, tồn kho, hóa đơn thuốc | `pet_clinic_billing_pharmacy_db` |
| `notification-service` | Thông báo thời gian thực (WebSocket) và email | – |
| `reporting-service` | Báo cáo theo mô hình CQRS, chỉ đọc sự kiện | `pet_clinic_reporting_db` |
| `common-library` | Mã dùng chung: phản hồi API, mã lỗi, bảo mật, Outbox, chống xử lý trùng sự kiện, Feign | – |

Kỹ thuật chính:
- **Giao tiếp giữa service**
  - Ghi: chỉ bằng sự kiện **RabbitMQ**. Sự kiện được ghi vào bảng `outbox_events` trong cùng giao dịch nghiệp vụ, rồi `OutboxRelay` gửi đi. Phía nhận chống xử lý trùng bằng bảng `processed_events`.
  - Đọc: bằng **OpenFeign**, có timeout 2 giây và **Circuit Breaker** (Resilience4j).
- **Hàng đợi** dùng **Redis** (ZSET và các script Lua nguyên tử). Thứ tự theo giờ thu tiền. Hàng đợi tự dựng lại từ MySQL khi Redis mất dữ liệu.
- **Xử lý đồng thời** dựa trên ràng buộc UNIQUE, khóa lạc quan `@Version`, khóa dòng và khóa có tên của MySQL (`GET_LOCK`).
- **Định danh** dùng UUIDv7 lưu `BINARY(16)`. Thời gian lưu UTC; ngày nghiệp vụ tính theo giờ Việt Nam.

---

## 3. Công nghệ

| Thành phần | Phiên bản |
|---|---|
| Java / Spring Boot / Spring Cloud | 21 / 4.1.1 / 2025.1.3 |
| MySQL / RabbitMQ / Redis | 8.0 / 3.12 / 7 |
| Frontend | React 19 (Create React App), React Router 6, CSS thuần, `fetch`, STOMP tự viết |
| Triển khai | Docker Compose (13 container) |

---

## 4. Cấu trúc thư mục

```
.
├── vetclinic-backend/      Maven multi-module: 8 service + common-library, một Dockerfile dùng chung
├── fe/                     Giao diện React (fe/README.md)
├── docs/                   Tài liệu thiết kế v4.0; schema_init.sql và seed_demo_data.sql được Docker nạp trực tiếp
├── e2e/                    Kiểm thử end-to-end trên hệ thống Docker thật (e2e/README.md)
├── scripts/                Kiểm tra từng service với MySQL / RabbitMQ / Redis thật
├── docker-compose.yml      Cấu hình chạy chính (chỉ mở cổng 8080 và 3000)
├── docker-compose.dev.yml  Mở thêm cổng hạ tầng khi phát triển (MySQL, RabbitMQ, Eureka, Mailpit)
├── docker-compose.db.yml   Đưa MySQL sang cổng 3307 khi máy đã có MySQL chiếm 3306
└── .env.example            Mẫu biến môi trường
```

---

## 5. Chạy hệ thống bằng Docker

**Yêu cầu:** Docker Desktop (hoặc Docker Engine có Compose v2), còn trống khoảng 6 GB RAM.

```bash
git clone https://github.com/napersau/Doan.git
cd Doan
cp .env.example .env        # điền MYSQL_ROOT_PASSWORD, RABBITMQ_*, JWT_SECRET (sinh bằng: openssl rand -hex 32)
docker compose up -d --build
docker compose ps           # chờ cả 13 container "healthy" (lần đầu khoảng 10 phút)
```

| Địa chỉ | Dùng cho |
|---|---|
| http://localhost:3000 | Giao diện web |
| http://localhost:8080 | API Gateway |

Thêm `-f docker-compose.dev.yml` để mở RabbitMQ UI (:15672), Eureka (:8761) và Mailpit (:8025, hộp thư giả để xem email demo).

**Tài khoản mẫu.** Mật khẩu chung là `Admin@123`.

| Vai trò | Tên đăng nhập |
|---|---|
| Quản trị viên | `admin` |
| Bác sĩ | `bs_tien` (P101), `bs_an` (P102), `bs_mai` (P103) |
| Lễ tân | `letan_hoa` |
| KTV xét nghiệm / chẩn đoán hình ảnh | `ktv_lab_minh` (P201) / `ktv_cdha_dung` (P202) |
| Chủ nuôi | `khach_lan` (thú cưng Lu, Milo), `khach_nam`, `khach_huong`, `khach_duc`, `khach_thao`, `khach_binh` |

Các lệnh thường dùng:

```bash
docker compose up -d --build clinical-service frontend   # chỉ build lại các service vừa sửa
docker compose down                                       # dừng, giữ dữ liệu
docker compose down -v                                    # dừng và XÓA dữ liệu (bắt buộc sau khi sửa docs/schema_init.sql hoặc seed)
```

> Không commit file `.env`. Nếu `.env` cấu hình SMTP thật, hệ thống sẽ gửi email thật tới địa chỉ của chủ nuôi.

---

## 6. Phát triển

```bash
# Backend (JDK 21)
cd vetclinic-backend
mvn clean install                         # build và chạy unit test toàn bộ
mvn -pl clinical-service clean install    # chỉ một module (thêm common-library đứng trước nếu có sửa nó)

# Frontend
cd fe
cp .env.example .env                      # REACT_APP_API_URL=http://localhost:8080
npm install
npm start                                 # http://localhost:3000, tự tải lại khi sửa
CI=true npm test && npm run build         # build phải báo "Compiled successfully"
```

Có thể chạy hạ tầng bằng Docker (`docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d mysql-server rabbitmq-broker redis service-registry`) và chạy từng service trong IDE.

---

## 7. Kiểm thử

| Mức | Cách chạy | Nội dung |
|---|---|---|
| Unit test backend | `mvn clean install` trong `vetclinic-backend/` | Service, state machine, mã lỗi, Outbox, idempotency; các test cần Redis thật tự bỏ qua nếu không có Redis |
| Unit test frontend | `CI=true npm test` trong `fe/` | Lớp API, STOMP, định dạng, đọc số tiền bằng chữ, xuất CSV, validation |
| Kiểm tra từng service | `bash scripts/service_check.sh <module>` và các script trong `scripts/` | Chạy jar với MySQL / RabbitMQ / Redis thật; Hibernate `validate` khớp lược đồ |
| End-to-end | `docker compose down -v && docker compose up -d --build`, rồi `bash e2e/run_all.sh` | Luồng khám đầy đủ, thông báo, giao diện trên Chrome headless, chức năng phụ, quét mọi trang, ngoại lệ phân tán (tắt / bật RabbitMQ, Redis, service) |

Chi tiết từng bộ kiểm thử: [e2e/README.md](e2e/README.md).

---

## 8. Tài liệu

Tài liệu thiết kế nằm trong [docs/](docs/). Thứ tự ưu tiên khi có mâu thuẫn:

1. `schema_init.sql`: DDL thật (5 CSDL, 52 bảng).
2. `THIET_KE_CO_SO_DU_LIEU_ERD.md`, `DANH_SACH_KIEU_ENUM_HE_THONG.md`.
3. `THIET_KE_KIEN_TRUC_MICROSERVICES.md`: service, sự kiện RabbitMQ, Feign, Outbox, Redis.
4. `QUY_CHUAN_THIET_KE_VA_LAP_TRINH_BACKEND_SPRINGBOOT.md`: mã lỗi, URI, mẫu giao dịch.
5. `THIET_KE_SO_DO_TRANG_THAI_STATE_MACHINE.md`, `TONG_HOP_NGOAI_LE_VA_XU_LY_HE_THONG.md`.
6. Đặc tả use case, yêu cầu chức năng / phi chức năng, sơ đồ hoạt động, sơ đồ tuần tự, mô tả nghiệp vụ.

Những chỗ mã nguồn làm khác tài liệu được ghi trong [DANH_SACH_SUA_TAI_LIEU_V4.md](DANH_SACH_SUA_TAI_LIEU_V4.md).

---

## 9. Ngoài phạm vi

Gửi SMS; quên mật khẩu tự phục vụ; hoàn tiền hóa đơn thuốc; ca kíp và nghỉ phép của Bác sĩ; màn hình gọi số ở sảnh; giới hạn tần suất gọi API (Rate Limiting) ở Gateway. Báo cáo chỉ phản ánh sự kiện từ lúc reporting-service chạy (dựng lại được tối đa 6 ngày gần nhất).
