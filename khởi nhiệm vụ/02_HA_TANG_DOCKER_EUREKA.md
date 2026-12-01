# 02. Hạ tầng: Docker Compose, Dockerfile dùng chung, Eureka

Phụ trách: Khởi (Tuần 8 dựng khung, Tuần 12 ổn định, v4.0 Phase 6 thêm Redis, Phase 8.2 nạp lược đồ từ `docs/`, Phase 8.3 kịch bản dừng / bật container).

---

## 1. Bức tranh 13 container

```
                       máy host
        :3000 ─────────────┐        ┌───────────── :8080
                           ▼        ▼
                     ┌──────────┐ ┌─────────────┐
                     │ frontend │→│ api-gateway │  (chỉ 2 cổng này mở ra ngoài)
                     └──────────┘ └──────┬──────┘
   mạng nội bộ vetclinic-net             │ lb://<tên service> (hỏi Eureka)
  ┌────────────────────────────────────────────────────────────────────────┐
  │ service-registry   auth   appointment   clinical   billing   notification   reporting │
  │        ▲             │         │            │  │        │          │            │      │
  │        └──── đăng ký ┴─────────┴────────────┘  │        │          │            │      │
  │ mysql-server (5 CSDL)   rabbitmq-broker   redis (chỉ clinical)   mailpit (SMTP)       │
  └────────────────────────────────────────────────────────────────────────┘
```

| Container | Image | Cổng trong mạng | Mở ra host? |
|---|---|---|---|
| `mysql-server` | `mysql:8.0` | 3306 | Chỉ ở `docker-compose.dev.yml` |
| `rabbitmq-broker` | `rabbitmq:3.12-management` | 5672, 15672 | Chỉ ở dev |
| `redis` | `redis:7-alpine` | 6379 | Chỉ ở dev |
| `mailpit` | `axllent/mailpit:v1.21` | 1025, 8025 | Chỉ ở dev |
| `service-registry` | build từ `Dockerfile` | 8761 | Chỉ ở dev |
| `api-gateway` | build | 8080 | **Có** |
| 6 service nghiệp vụ | build | 8081 → 8086 | **Không** (chống giả mạo header) |
| `frontend` | build từ `fe/` (nginx) | 80 | **Có**, ra 3000 |

---

## 2. `docker-compose.yml` đọc từng khối

File: [docker-compose.yml](../docker-compose.yml)

### 2.1. Khối cấu hình dùng lại (YAML anchor)

- [L14-L18](../docker-compose.yml#L14-L18) `x-healthcheck-timing`: nhịp healthcheck chung (10 giây, thử 15 lần, chờ khởi động 40 giây).
- [L20-L32](../docker-compose.yml#L20-L32) `x-spring-env`: biến môi trường chung cho mọi service Spring: `TZ: UTC`, `EUREKA_URL`, `DB_*`, `RABBITMQ_*`, `CORS_ALLOWED_ORIGINS`. Cú pháp `${MYSQL_ROOT_PASSWORD:?Thiếu ...}` làm Compose **dừng ngay** nếu `.env` thiếu biến.
- [L34-L37](../docker-compose.yml#L34-L37) `x-spring-service`: `restart: unless-stopped`, `mem_limit: 512m`, mạng `vetclinic-net`.
- [L39-L45](../docker-compose.yml#L39-L45) `x-depends-on-infra`: chờ Eureka, MySQL, RabbitMQ **healthy** mới khởi động service.

Mỗi service viết `<<: *spring-env` để trộn khối chung vào (YAML merge key), không phải chép 13 lần.

### 2.2. MySQL nạp lược đồ và dữ liệu demo

[L48-L70](../docker-compose.yml#L48-L70):
- `--character-set-server=utf8mb4`, `--collation-server=utf8mb4_unicode_ci` (tiếng Việt có dấu), `--default-time-zone=+00:00` (UTC).
- [L62-L64](../docker-compose.yml#L62-L64): gắn `docs/schema_init.sql` thành `01-...` và `docs/seed_demo_data.sql` thành `02-...` vào `/docker-entrypoint-initdb.d/`. Image MySQL chạy các script này **theo thứ tự tên** và **chỉ khi volume còn trống** → sửa lược đồ phải `docker compose down -v`.
- [L65-L69](../docker-compose.yml#L65-L69) healthcheck **đếm bảng `pets` ≥ 2 dòng** chứ không dùng `mysqladmin ping`. Lý do (ghi ở chú thích L66-L67): trong lúc chạy script init, MySQL đã trả lời ping qua socket nên container báo healthy quá sớm, các service lên trước khi seed nạp xong và Hibernate `validate` thất bại.

**Tác động CSDL:** lần đầu tạo 5 CSDL, 52 bảng, 4 VIEW, dữ liệu danh mục (6 vai trò, admin, 2 loài, dịch vụ, giá, chỉ số xét nghiệm, thuốc, tồn kho) và tài khoản / thú cưng demo với UUID cố định.

### 2.3. RabbitMQ, Redis, Mailpit

- [L72-L83](../docker-compose.yml#L72-L83) RabbitMQ: user / mật khẩu từ `.env`, volume `rabbitmq-data` (queue bền vững không mất khi khởi động lại), healthcheck `rabbitmq-diagnostics -q ping`.
- [L87-L98](../docker-compose.yml#L87-L98) Redis (Phase 6 của Khởi): `--appendonly yes --appendfsync everysec` = ghi nhật ký AOF mỗi giây, Redis sập thì mất tối đa khoảng 1 giây phiếu; mất hẳn thì `QueueRebuildService` (Hiển) dựng lại từ MySQL.
- [L100-L103](../docker-compose.yml#L100-L103) Mailpit: SMTP giả để xem email demo ở `:8025`.

### 2.4. Service Spring

- [L105-L117](../docker-compose.yml#L105-L117) `service-registry`: không dùng `x-spring-env` vì không có CSDL; healthcheck `curl /actuator/health`.
- [L119-L150](../docker-compose.yml#L119-L150) `api-gateway`: cổng `8080:8080`; `depends_on` **cả 6 service nghiệp vụ healthy** ([L133-L147](../docker-compose.yml#L133-L147)). Lý do (chú thích L131-L132): Gateway lấy danh sách Eureka ngay khi lên; nếu lên trước thì request đầu tiên tới service chưa đăng ký sẽ lỗi. Nhờ vậy "Gateway healthy" nghĩa là **cả hệ thống sẵn sàng**.
- [L152-L165](../docker-compose.yml#L152-L165) `auth-service`: thêm `JWT_SECRET`.
- [L183-L205](../docker-compose.yml#L183-L205) `clinical-service`: `STORAGE_ROOT`, `STORAGE_SECRET` (mặc định = `JWT_SECRET`), `REDIS_HOST`; volume `imaging-data:/app/uploads` (ảnh CĐHA sống ngoài container); chờ thêm `redis` healthy.
- [L221-L242](../docker-compose.yml#L221-L242) `notification-service`: `JWT_SECRET` (kiểm tra JWT trong STOMP CONNECT), `MAIL_HOST: mailpit`; không phụ thuộc MySQL.
- [L260-L274](../docker-compose.yml#L260-L274) `frontend`: build với `REACT_APP_API_URL`, chờ Gateway healthy.
- [L276-L283](../docker-compose.yml#L276-L283) 4 volume có tên + 1 mạng.

### 2.5. File override

- [docker-compose.dev.yml](../docker-compose.dev.yml): mở cổng MySQL / RabbitMQ / Redis / Mailpit / Eureka để chạy một service trong IDE. **Không dùng khi demo.**
- `docker-compose.db.yml` (MySQL ở 3307 khi máy có MySQL chiếm 3306), `docker-compose.nomount.yml` (Docker Desktop không bind-mount được thư mục: dựng image MySQL có sẵn script).

---

## 3. `Dockerfile` dùng chung cho 8 module

File: [vetclinic-backend/Dockerfile](../vetclinic-backend/Dockerfile)

| Dòng | Việc | Vì sao |
|---|---|---|
| [L5-L9](../vetclinic-backend/Dockerfile#L5-L9) | Giai đoạn `build` từ `maven:3.9-eclipse-temurin-21`, chép toàn bộ mã nguồn | Biên dịch trong container: máy nào cũng build được, không phụ thuộc JDK cài sẵn |
| [L8](../vetclinic-backend/Dockerfile#L8) | `-Djava.net.preferIPv4Stack=true` | Mạng build của Docker Desktop thường không có IPv6 |
| [L12-L14](../vetclinic-backend/Dockerfile#L12-L14) | `mvn -pl ${MODULE} -am package`, cache `~/.m2` với `sharing=locked` | `-am` build kèm `common-library`; cache dùng chung giữa các service build song song |
| [L16](../vetclinic-backend/Dockerfile#L16) | Giai đoạn chạy từ `eclipse-temurin:21-jre` | Image chạy chỉ có JRE, nhỏ hơn, không có Maven / mã nguồn (multi-stage build) |
| [L18-L20](../vetclinic-backend/Dockerfile#L18-L20) | Cài `curl` | Healthcheck gọi `/actuator/health` |
| [L21-L25](../vetclinic-backend/Dockerfile#L21-L25) | Tạo user `vetclinic`, `chown /app`, `USER vetclinic` | Không chạy bằng root |
| [L26](../vetclinic-backend/Dockerfile#L26) | `-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError -Duser.timezone=UTC` | Heap theo `mem_limit` của container; hết bộ nhớ thì thoát để Docker khởi động lại; JVM ở UTC |

Compose truyền `args: MODULE: auth-service` cho từng service ([docker-compose.yml#L155-L157](../docker-compose.yml#L155-L157)).

---

## 4. Eureka (`service-registry`)

### 4.1. Code

- [ServiceRegistryApplication.java#L7-L14](../vetclinic-backend/service-registry/src/main/java/com/vetclinic/registry/ServiceRegistryApplication.java#L7-L14): chỉ `@EnableEurekaServer`. Module này **không** phụ thuộc `common-library` (Task 1.4.1) để registry gọn, khởi động nhanh, không bị bean của thư viện chung làm hỏng.
- [application.yml](../vetclinic-backend/service-registry/src/main/resources/application.yml):

| Dòng | Thuộc tính | Ý nghĩa |
|---|---|---|
| L10-L11 | `hostname`, `prefer-ip-address` | Tên / IP quảng bá trong mạng Docker |
| L13-L14 | `register-with-eureka: false`, `fetch-registry: false` | Registry không tự đăng ký và không tải danh sách của chính nó (chạy một nút) |
| L17 | `enable-self-preservation: false` | Self-preservation giữ instance "chết" khi nhiều heartbeat mất cùng lúc (đề phòng lỗi mạng). Môi trường demo ít instance nên tắt để instance chết được gỡ nhanh |
| L18 | `eviction-interval-timer-in-ms: 10000` | 10 giây quét gỡ instance hết hạn |
| L21 | `use-read-only-response-cache: false` | Không trả từ cache chỉ đọc 30 giây: service mới đăng ký được thấy ngay |

### 4.2. Phía client

Mọi service có khối `eureka.client` (ví dụ [auth application.yml#L38-L44](../vetclinic-backend/auth-service/src/main/resources/application.yml#L38-L44)): `defaultZone` từ `EUREKA_URL`, `registry-fetch-interval-seconds: 5` (tải danh sách 5 giây một lần thay vì 30), `prefer-ip-address: true`.

### 4.3. Vòng đời một instance

```
auth-service khởi động
  → POST /eureka/apps/AUTH-SERVICE  (đăng ký: tên, IP, cổng, healthCheckUrl)
  → mỗi 30 giây gửi heartbeat (renew)
api-gateway mỗi 5 giây GET /eureka/apps → cache cục bộ danh sách instance
request /api/v1/auth/login → route lb://auth-service → LoadBalancer chọn 1 instance → HTTP tới IP:8081
auth-service bị dừng → hết heartbeat → sau thời hạn lease + chu kỳ eviction 10 giây → bị gỡ khỏi registry
```

---

## 5. Kịch bản dừng / bật container (Phase 8.3, phần hạ tầng của Khởi)

Bộ [e2e/v4_resilience.mjs](../e2e/v4_resilience.mjs) chạy cuối cùng trong `bash e2e/run_all.sh`: dừng rồi bật lại RabbitMQ, Redis, auth, appointment, clinical và kiểm tra hệ thống tự hồi phục (EX-18, NFR-09). Khởi viết phần điều khiển container (`docker compose stop/start`); phần kiểm tra nghiệp vụ (outbox tồn đọng rồi gửi bù, phiếu được bù) là của Hiển. Kết quả ngày 22/11/2026 ghi trong CLAUDE.md: `v4_resilience` 59 kiểm tra đạt.

---

## 6. Thử tận tay

```bash
cp .env.example .env              # điền JWT_SECRET (openssl rand -hex 32), MYSQL_ROOT_PASSWORD, RABBITMQ_*
docker compose up -d --build      # lần đầu khoảng 10 phút
docker compose ps                 # 13 container, cột STATUS phải "healthy"
curl -s localhost:8080/actuator/health
docker compose exec api-gateway curl -s http://service-registry:8761/eureka/apps | grep -o '<name>[A-Z-]*</name>'   # 7 tên service
docker compose exec redis redis-cli CONFIG GET appendonly   # yes
docker compose down -v            # xóa sạch CSDL để nạp lại lược đồ
```

## 7. Tự kiểm tra

1. Vì sao healthcheck MySQL đếm bảng `pets` chứ không `mysqladmin ping`?
2. Nếu bỏ `depends_on` của Gateway vào 6 service, hiện tượng gì xảy ra ở request đầu tiên?
3. `-pl auth-service -am` nghĩa là gì? Vì sao cần `-am`?
4. Vì sao service con không được publish cổng ra host?
5. Self-preservation của Eureka là gì, vì sao tắt?
