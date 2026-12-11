# NÂNG CẤP CHƯƠNG 3: KIẾN TRÚC TỔNG THỂ, GIAO TIẾP MODULE VÀ TRIỂN KHAI DOCKER COMPOSE (BẢN KÈM MÃ SƠ ĐỒ PLANTUML)

> **Mục tiêu tài liệu:** Lưu giữ đầy đủ nội dung kỹ thuật kèm **mã nguồn 2 sơ đồ PlantUML** (Hình 66 & Hình 69) để đối chiếu khi vẽ Visual Paradigm hoặc kiểm tra lại luồng giao tiếp.  
> **Bản sạch để dán vào báo cáo Word (không chứa mã PlantUML):** xem [CHUONG_3_BO_SUNG_BAO_CAO.md](CHUONG_3_BO_SUNG_BAO_CAO.md).

---

## PHẦN 1: MÃ SƠ ĐỒ HÌNH 66 – KIẾN TRÚC TỔNG THỂ VÀ GIAO TIẾP MICROSERVICES (PLANTUML)

```plantuml
@startuml
title Kiến trúc tổng thể và giao tiếp Microservices - VetClinic
top to bottom direction
skinparam shadowing false
skinparam componentStyle rectangle
skinparam nodesep 40
skinparam ranksep 55
skinparam padding 8
skinparam defaultFontSize 12
skinparam ArrowFontSize 10
skinparam packageTitleAlignment left

package "1. Tầng Client" #EEF5FF {
  component "**Frontend Web**\nReact 19 + Nginx (:3000)" as FE #D6E8FF
}

package "2. Tầng Cổng vào & Khám phá" #FFF8E7 {
  component "**api-gateway**\nWebFlux + JWT (:8080)\n//Cổng Public duy nhất//" as GW #FFE4B5
  component "**service-registry**\nEureka Server (:8761)" as EUREKA #FFE4B5
  GW .[#B45309]right.> EUREKA : Fetch Registry (lb://)
}

package "3. Tầng Dịch vụ Microservices (Spring Boot 4.1.1 / Java 21)" as LAYER_MS #F3FBF3 {
  component "**auth-service**\n:8081" as AUTH #D8F3DC
  component "**appointment-service**\n:8082" as APPT #D8F3DC
  component "**clinical-service**\n:8083" as CLIN #B7E4C7
  component "**billing-pharmacy**\n:8084" as BILL #D8F3DC
  component "**notification-service**\n:8085" as NOTI #E9D8FD
  component "**reporting-service**\n:8086" as REP #E9D8FD

  AUTH -[hidden]right-> APPT
  APPT -[hidden]right-> CLIN
  CLIN -[hidden]right-> BILL
  BILL -[hidden]right-> NOTI
  NOTI -[hidden]right-> REP
}

package "4. Tầng Thông điệp & Hệ thống ngoài" #FFF0F3 {
  queue "**RabbitMQ 3.12 (:5672)**\nExchange: clinic.events / DLX: clinic.events.dlx\n(17 sự kiện / 28 queues)" as MQ #FFCCD5
  node "<<external>>\n**SMTP / Mailpit**\n(:1025)" as SMTP #FFE5EC
  MQ -[hidden]right-> SMTP
}

package "5. Tầng Lưu trữ (Database-per-Service)" #F0F4F8 {
  database "**auth_db**\n(9 bảng)" as DB_AUTH #FFFFFF
  database "**appointment_db**\n(4 bảng)" as DB_APPT #FFFFFF
  database "**clinical_db**\n(24 bảng)" as DB_CLIN #FFFFFF
  database "**Redis 7**\n(:6379, 6 Lua)" as REDIS #FFD6A5
  folder "**Volume**\n/app/uploads" as VOL #E2E8F0
  database "**billing_db**\n(10 bảng)" as DB_BILL #FFFFFF
  database "**reporting_db**\n(5 bảng)" as DB_REP #FFFFFF

  DB_AUTH -[hidden]right-> DB_APPT
  DB_APPT -[hidden]right-> DB_CLIN
  DB_CLIN -[hidden]right-> REDIS
  REDIS -[hidden]right-> VOL
  VOL -[hidden]right-> DB_BILL
  DB_BILL -[hidden]right-> DB_REP
}

' === 1. Client -> Gateway & Eureka ===
FE -[#1D4ED8,thickness=2]-> GW : HTTP/REST & WS/STOMP
LAYER_MS .[#B45309]up.> EUREKA : Register / Heartbeat & Discovery (6 services)

' === 2. Gateway -> 6 Services (nối gọn vào Package) ===
GW -[#1D4ED8,thickness=2]-> LAYER_MS : HTTP lb:// (6 services) & WS lb:ws:// (notification)\n(gắn X-User-Id, X-User-Roles)

' === 3. Giao tiếp đồng bộ OpenFeign (GET /internal/**, Timeout 2s + Circuit Breaker) ===
APPT .[#0F766E].> AUTH : Đếm bác sĩ
APPT .[#0F766E].> CLIN : Kiểm tra thú cưng
CLIN .[#0F766E].> AUTH : Kiểm tra bác sĩ
CLIN .[#0F766E].> APPT : Đọc lịch hẹn
CLIN .[#0F766E].> BILL : Tra thuốc & HĐ thuốc
NOTI .[#0F766E].> AUTH : Lấy email/SĐT
NOTI .[#0F766E].> CLIN : Lấy thông tin ca khám
REP .[#64748B].> AUTH : Dựng lại báo cáo
REP .[#64748B].> CLIN : Dựng lại báo cáo
REP .[#64748B].> BILL : Dựng lại báo cáo

' === 4. Giao tiếp bất đồng bộ RabbitMQ (AMQP) & SMTP ===
AUTH -[#BE123C]-> MQ : Phát: Đổi hồ sơ, khóa TK
APPT <-[#BE123C]-> MQ : Phát: Lịch hẹn\nNhận: Check-in, đổi tên
CLIN <-[#BE123C]-> MQ : Phát: Ca khám, HĐ DV, đơn thuốc\nNhận: Thu phí, khóa BS
BILL <-[#BE123C]-> MQ : Phát: Thu thuốc, sắp hết kho\nNhận: Đơn thuốc mới
MQ -[#9F1239]-> NOTI : Nhận: 11 sự kiện thông báo
MQ -[#9F1239]-> REP : Nhận: 8 sự kiện báo cáo
NOTI -[#C026D3]-> SMTP : Gửi email (lịch hẹn, phiếu thu)

' === 5. Lưu trữ riêng (Database-per-Service) ===
AUTH -[#334155]-> DB_AUTH : JDBC
APPT -[#334155]-> DB_APPT : JDBC
CLIN -[#334155]-> DB_CLIN : JDBC
CLIN -[#EA580C]-> REDIS : RESP / 6 Lua
CLIN -[#475569]-> VOL : File I/O
BILL -[#334155]-> DB_BILL : JDBC
REP -[#334155]-> DB_REP : JDBC

legend bottom
  |= Màu / Nét |= Cơ chế giao tiếp |
  | <color:#1D4ED8>━━▶</color> | HTTP/REST & WebSocket qua API Gateway (gắn X-User-Id, X-User-Roles) |
  | <color:#0F766E>╌╌▶</color> | Đồng bộ OpenFeign chỉ đọc `/internal/**` (Timeout 2s + Circuit Breaker; Dựng lại báo cáo 15s) |
  | <color:#BE123C>━━▶</color> | Bất đồng bộ RabbitMQ AMQP (`clinic.events`, Outbox → Idempotent Consumer) |
  | <color:#334155>━━▶</color> | Lưu trữ riêng của từng service (5 MySQL DB logic, Redis 7, Volume, SMTP) |
endlegend
@enduml
```

---

## PHẦN 2: MÃ SƠ ĐỒ HÌNH 69 – TRIỂN KHAI 13 CONTAINER BẰNG DOCKER COMPOSE (PLANTUML)

```plantuml
@startuml
title Sơ đồ triển khai 13 Container (Docker Compose - vetclinic-net)
top to bottom direction
skinparam shadowing false
skinparam nodesep 35
skinparam ranksep 50
skinparam padding 8
skinparam defaultFontSize 12
skinparam ArrowFontSize 10

node "**Trình duyệt Client**\n(Khách hàng / Nhân viên)" as BROWSER #EEF5FF

node "Docker Host (docker-compose.yml)" {
  rectangle "Mạng nội bộ cô lập: vetclinic-net (Bridge Network)" #F8FAFC {

    package "Tầng 3: Lớp biên — Khởi động sau cùng (2 cổng Public duy nhất)" #FFF8E7 {
      node "**frontend**\nnginx:1.27-alpine\n128 MB | :3000 -> :80" as C_FE #FFE4B5
      node "**api-gateway**\nTemurin 21 JRE (non-root)\n512 MB | :8080 -> :8080" as C_GW #FFE4B5
      C_FE .[#64748B]right.> C_GW : depends_on (healthy)
    }

    package "Tầng 2: 6 Microservices — Chỉ nội bộ (mỗi container 512 MB, TZ=UTC)" as T2_MS #F3FBF3 {
      node "**auth-service**\n:8081" as C_AUTH #D8F3DC
      node "**appointment-service**\n:8082" as C_APPT #D8F3DC
      node "**clinical-service**\n:8083" as C_CLIN #B7E4C7
      node "**billing-pharmacy**\n:8084" as C_BILL #D8F3DC
      node "**notification-service**\n:8085" as C_NOTI #E9D8FD
      node "**reporting-service**\n:8086" as C_REP #E9D8FD

      C_AUTH -[hidden]right-> C_APPT
      C_APPT -[hidden]right-> C_CLIN
      C_CLIN -[hidden]right-> C_BILL
      C_BILL -[hidden]right-> C_NOTI
      C_NOTI -[hidden]right-> C_REP
    }

    package "Tầng 1: Hạ tầng lõi — Khởi động trước (Chỉ nội bộ)" #F0F4F8 {
      node "**service-registry**\nEureka :8761 (512 MB)" as C_EUR #CBD5E1
      node "**mysql-server**\nmysql:8.0 (:3306)\n5 DB logic (52 bảng)" as C_DB #CBD5E1
      node "**redis**\nredis:7-alpine (:6379)\nAOF everysec" as C_RED #FFD6A5
      node "**rabbitmq-broker**\nrabbitmq:3.12 (:5672)" as C_MQ #FFCCD5
      node "**mailpit**\nv1.21 (SMTP :1025)" as C_MAIL #FFE5EC

      C_EUR -[hidden]right-> C_DB
      C_DB -[hidden]right-> C_RED
      C_RED -[hidden]right-> C_MQ
      C_MQ -[hidden]right-> C_MAIL
    }
  }

  package "Docker Named Volumes (Lưu trữ bền vững)" #F1F5F9 {
    database "**mysql-data**" as V_DB #FFFFFF
    database "**redis-data**" as V_RED #FFFFFF
    database "**rabbitmq-data**" as V_MQ #FFFFFF
    folder "**imaging-data**\n(/app/uploads)" as V_IMG #FFFFFF

    V_DB -[hidden]right-> V_RED
    V_RED -[hidden]right-> V_MQ
    V_MQ -[hidden]right-> V_IMG
  }
}

' Lưu lượng public
BROWSER -[#1D4ED8,thickness=2]-> C_FE : HTTP :3000
BROWSER -[#1D4ED8,thickness=2]-> C_GW : HTTP/WS :8080

' Gateway -> 6 Microservices (nối gọn vào Package) & Eureka
C_GW -[#1D4ED8,thickness=2]-> T2_MS : HTTP lb:// & WS lb:ws:// (6 services)
C_GW .[#B45309].> C_EUR : Fetch Registry
T2_MS .[#B45309].> C_EUR : Register / Heartbeat (6 services)

' Microservices -> Hạ tầng
C_AUTH -[#334155]-> C_DB
C_APPT -[#334155]-> C_DB
C_CLIN -[#334155]-> C_DB
C_BILL -[#334155]-> C_DB
C_REP -[#334155]-> C_DB

C_CLIN -[#EA580C]-> C_RED
C_CLIN -[#475569]-> V_IMG : mount

C_AUTH -[#BE123C]-> C_MQ
C_APPT -[#BE123C]-> C_MQ
C_CLIN -[#BE123C]-> C_MQ
C_BILL -[#BE123C]-> C_MQ
C_NOTI -[#BE123C]-> C_MQ
C_REP -[#BE123C]-> C_MQ
C_NOTI -[#C026D3]-> C_MAIL : SMTP

' Volumes
C_DB -[#64748B]-> V_DB : mount
C_RED -[#64748B]-> V_RED : mount
C_MQ -[#64748B]-> V_MQ : mount
@enduml
```
