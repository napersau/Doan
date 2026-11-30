# KẾ HOẠCH & LỊCH TRÌNH TOÀN DIỆN THỰC HIỆN ĐỒ ÁN TỐT NGHIỆP
## ĐỀ TÀI: HỆ THỐNG QUẢN LÝ PHÒNG KHÁM THÚ Y

> **Thời gian thực hiện toàn khóa:** 24/08/2026 – 20/11/2026 (Tổng cộng **13 tuần / 89 ngày**)  
> **Mốc bắt đầu:** Ngày 24/08/2026  
> **Thời điểm hiện tại:** Ngày 18/11/2026 (Tuần thứ 13 – Về đích; cập nhật tài liệu theo nhận xét chi tiết của GVHD về thiết kế CSDL và kiến trúc phân tán)  
> **Phiên bản tài liệu:** 4.0 – đồng bộ bộ tài liệu thiết kế v4.0 (ngày 18/11 cập nhật theo nhận xét chi tiết của GVHD: 6 rủi ro trong Notes – N+1 / báo cáo, toàn vẹn phân tán, ENUM cứng, khóa lạc quan trên hàng đợi, đơn thuốc sai service, `file_url` – và các góp ý về khóa UUID, tách hồ sơ người dùng, giá có lịch sử, tách `pet_visits`, hàng đợi dùng cache). Bản 3.0: góp ý về hóa đơn; 16–17/11: tách thanh toán khỏi quy trình khám.  
> **Cập nhật 30/11/2026:** chia lại nhiệm vụ code Backend giữa Hiển và Khởi (mục 1.1, Tuần 9 → 13, Gantt, Phụ lục): Hiển nhận phần nhất quán dữ liệu phân tán (Outbox + consumer idempotent, hàng đợi Redis, tranh chấp đồng thời, Circuit Breaker, EX-17 → EX-20, `reporting-service`); Khởi giữ hạ tầng và giao tiếp (Docker, Eureka, Gateway + JWT, `auth-service`, RabbitMQ, Feign client, WebSocket); bổ sung mục nâng mã nguồn v4.0 (20/11 – 22/11).  
> **Mốc đích đến (Target Milestone):** Ngày 20/11/2026 – Nộp bản thảo Báo cáo hoàn chỉnh + Demo sản phẩm chạy mượt mà để Giảng viên hướng dẫn (GVHD) nghiệm thu duyệt bảo vệ trước Hội đồng.  
> **Kiến trúc áp dụng:** Microservices Architecture (Java 21, Spring Boot 4.1.1, Spring Cloud 2025.1.2, RabbitMQ, MySQL 8.0, React Vite, Docker Compose).

---

## 1. Thông tin Chung & Ma trận Phân công Trách nhiệm (RACI Matrix)

### 1.1. Danh sách Thành viên & Vai trò Chính
1. **Lưu Minh Hiển (Trưởng nhóm):**
   - Chịu trách nhiệm: Quản lý tiến độ chung, Khảo sát & Phân tích nghiệp vụ, Kiến trúc hệ thống, Backend Engineer (Phân hệ Đặt lịch, Khám lâm sàng, Hóa đơn & Bán thuốc; nhất quán dữ liệu phân tán: Transactional Outbox + consumer idempotent, hàng đợi Redis, tranh chấp đồng thời, Circuit Breaker, EX-17 → EX-20, `reporting-service`), Viết báo cáo & Tổng duyệt.
2. **Nguyễn Đức Khởi (Thành viên):**
   - Chịu trách nhiệm: Phân tích & Thiết kế kỹ thuật, Backend Engineer (`auth-service`, Phân hệ Cận lâm sàng, Thông báo realtime WebSocket, hạ tầng RabbitMQ và Feign client dùng chung), Hạ tầng Docker Compose, Eureka, API Gateway, Viết báo cáo kỹ thuật.
3. **Vũ Hồng Linh (Thành viên):**
   - Chịu trách nhiệm: UI/UX Designer, Frontend Engineer (Toàn bộ giao diện React: Khách hàng Portal & Nội bộ Staff), Ghép nối REST API qua Gateway, Kiểm thử giao diện người dùng.

### 1.2. Ma trận Trách nhiệm Toàn khóa (RACI Matrix)
- **R (Responsible):** Người trực tiếp thực hiện.
- **A (Accountable):** Người chịu trách nhiệm phê duyệt cuối cùng (Trưởng nhóm).
- **C (Consulted):** Người được tham vấn chuyên môn.
- **I (Informed):** Người được thông báo kết quả.

| Nhóm Hạng mục Công việc | Lưu Minh Hiển | Nguyễn Đức Khởi | Vũ Hồng Linh |
| :--- | :---: | :---: | :---: |
| **Khảo sát nghiệp vụ, WBS & Lập phạm vi đề tài** | **A / R** | R | R |
| **Đặc tả Yêu cầu (SRS, Use Case, Business Rules)** | **A / R** | R | I |
| **Mô hình hóa Hành vi (State Machine, Activity, Sequence)** | **A / R** | R | C |
| **Thiết kế CSDL (ERD, Data Dictionary, SQL Schema)** | **A / R** | R | C |
| **Thiết kế Giao diện Prototype UI/UX (Figma)** | C | C | **A / R** |
| **Thiết kế Kiến trúc Hệ thống (Microservices Architecture)** | **A / R** | R | I |
| **Thiết lập Hạ tầng (Docker Compose, Eureka, Gateway, RabbitMQ)** | A | **R** | I |
| **Phát triển Backend Microservices (5 Services)** | **R** | **R** | I |
| **Phát triển Frontend Web App (React SPA)** | C | C | **A / R** |
| **Tích hợp Hệ thống & Kiểm thử Chức năng E2E** | **A / R** | R | R |
| **Soạn thảo Cuốn Báo cáo Đồ án (Microsoft Word)** | **A / R** | R | R |
| **Thiết kế Slide Thuyết trình & Chuẩn bị Kịch bản Demo** | **A / R** | R | R |

---

## 2. Bảng Tổng quan Tiến độ Toàn khóa (13 Tuần: 24/08/2026 – 20/11/2026)

| Tuần | Khoảng Thời gian | Giai đoạn | Trọng tâm Công việc | Tình trạng |
| :---: | :---: | :---: | :--- | :---: |
| **Tuần 1** | 24/08 – 30/08/2026 | **Phân tích** | Khảo sát thực tế phòng khám, Xác định đề tài & Phạm vi bài toán | **ĐÃ XONG** |
| **Tuần 2** | 31/08 – 06/09/2026 | **Phân tích** | Cấu trúc phân rã công việc (WBS) & Mô tả quy trình nghiệp vụ | **ĐÃ XONG** |
| **Tuần 3** | 07/09 – 13/09/2026 | **Phân tích** | Xác định Yêu cầu chức năng (FR) & Phi chức năng (NFR) | **ĐÃ XONG** |
| **Tuần 4** | 14/09 – 20/09/2026 | **Phân tích** | Lập sơ đồ Use Case & Đặc tả chi tiết các Use Case cốt lõi | **ĐÃ XONG** |
| **Tuần 5** | 21/09 – 27/09/2026 | **Thiết kế** | Mô hình hóa máy trạng thái (State Machine Diagram) 6 thực thể | **ĐÃ XONG** |
| **Tuần 6** | 28/09 – 04/10/2026 | **Thiết kế** | Sơ đồ Hoạt động phân làn (Activity Diagram) & Tổng hợp Ngoại lệ | **ĐÃ XONG** |
| **Tuần 7** | 05/10 – 11/10/2026 | **Thiết kế** | Thiết kế CSDL (ERD, Data Dictionary), UI/UX Figma & Kiến trúc Microservices | **ĐÃ XONG** |
| **Tuần 8** | 12/10 – 18/10/2026 | **Khởi tạo** | Sơ đồ Lớp, Tuần tự & Dựng Khung dự án (Docker, Eureka, Gateway, React) | **ĐÃ XONG** |
| **Tuần 9** | 19/10 – 25/10/2026 | **Sprint 1** | Core Booking & Reception (`auth`, `appointment`, Check-in) + Báo cáo Ch.1,2 | **ĐÃ XONG** |
| **Tuần 10** | 26/10 – 01/11/2026 | **Sprint 2** | Core Clinical (`clinical-service`: Khám 2 pha, Hàng đợi Lab & CĐHA) | **ĐÃ XONG** |
| **Tuần 11** | 02/11 – 08/11/2026 | **Sprint 3** | Core Finance & Stock (thu tiền hóa đơn dịch vụ, bán thuốc theo đơn, WebSocket realtime) + Báo cáo Ch.3 | **ĐÃ XONG** |
| **Tuần 12** | 09/11 – 15/11/2026 | **Sprint 4** | Cập nhật tài liệu thiết kế v3.0 theo góp ý GVHD, Tích hợp Gateway, Kiểm thử E2E, Nạp Seed Data + Báo cáo Ch.4,5 | **ĐÃ XONG** |
| **Tuần 13** *(Hiện tại)* | **16/11 – 20/11/2026** | **Về đích** | **Cập nhật tài liệu & mã nguồn theo góp ý GVHD lần 2 (phiếu xếp hàng, thu tiền trước – xếp hàng sau) và nhận xét chi tiết 18/11 (tài liệu v4.0: UUID, hồ sơ người dùng, bảng giá, Redis, Outbox, reporting-service)**, nâng mã nguồn lên v4.0 (20/11 – 22/11), Tổng duyệt, Slide thuyết trình, Quay Video Demo & Nộp GVHD nghiệm thu | **ĐANG LÀM** |

---

## 3. Lịch trình Chi tiết Từng Tuần (Week-by-Week Breakdown)

---

### Tuần 1: Khảo sát Thực tế, Xác định Đề tài & Lập Phạm vi (24/08 – 30/08/2026)
- **Mục tiêu tuần:** Xác định đề tài, thống nhất mục tiêu nghiên cứu và khoanh vùng phạm vi bài toán phòng khám thú y.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển (Trưởng nhóm):**
    * Thu thập tài liệu, khảo sát quy trình vận hành thực tế tại các phòng khám thú y đô thị.
    * Xác định đối tượng phục vụ: Khách hàng (Chủ thú cưng) và Nhân sự phòng khám (Bác sĩ, Lễ tân).
    * Phác thảo đề cương sơ bộ của đồ án gửi xin ý kiến định hướng ban đầu của GVHD.
  - **Nguyễn Đức Khởi:**
    * Khảo sát các giải pháp phần mềm quản lý phòng khám hiện có trên thị trường (phân tích điểm mạnh, điểm yếu).
    * Đề xuất phạm vi tập trung vào mô hình khám chữa bệnh ngoại trú (Outpatient Care) để đảm bảo tính khả thi.
  - **Vũ Hồng Linh:**
    * Khảo sát hành vi người dùng: Quy trình khách hàng đặt lịch khám qua điện thoại/web và quy trình tiếp đón tại quầy sảnh.
    * Thu thập mẫu phiếu tiếp nhận, sổ y bạ, phiếu chỉ định xét nghiệm và đơn thuốc thực tế làm tư liệu thiết kế.
- **Kết quả đầu ra (Deliverables):**
  - Bản Đề cương tổng quan đồ án (Project Proposal) được GVHD thông qua.
  - Văn bản thống nhất phạm vi: Tập trung vào khám ngoại trú hai pha, không làm lưu chuồng nội trú phức tạp.

---

### Tuần 2: Phân rã Công việc (WBS) & Mô tả Quy trình Nghiệp vụ (31/08 – 06/09/2026)
- **Mục tiêu tuần:** Chuẩn hóa toàn bộ dòng chảy nghiệp vụ thực tế và xây dựng Cấu trúc Phân rã Công việc (WBS).
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Xây dựng Cấu trúc phân rã công việc WBS (Work Breakdown Structure) đa cấp độ cho dự án.
    * Mô tả chi tiết quy trình tiếp đón, check-in, phân công bác sĩ vào phòng khám cố định.
    * Mô tả quy trình khám lâm sàng sơ bộ (Giai đoạn 1) và quy trình hội chẩn chốt ca (Giai đoạn 2).
  - **Nguyễn Đức Khởi:**
    * Mô tả quy trình vận hành cận lâm sàng song song: Hàng đợi Phòng Xét nghiệm (Lab) và Hàng đợi Phòng Chẩn đoán hình ảnh (CĐHA).
    * Mô tả quy trình tài chính: Hóa đơn riêng cho từng dịch vụ, thu tiền thanh toán và quy trình bán thuốc theo đơn (khách được chọn mua tại phòng khám hoặc mua ngoài) kèm trừ kho an toàn.
  - **Vũ Hồng Linh:**
    * Sơ đồ hóa luồng trải nghiệm người dùng (User Journey Map) cho Chủ thú cưng và Nhân viên tiếp đón.
    * Phân tích các bước thao tác trên màn hình cần thiết cho từng vai trò nghiệp vụ.
- **Kết quả đầu ra (Deliverables):**
  - Bản tài liệu Mô tả nghiệp vụ phòng khám thú y phiên bản đầu tiên (`TAI_LIEU_MO_TA_NGHIEP_VU_PHONG_KHAM_THU_Y.md`).
  - Cây phân rã công việc WBS hoàn chỉnh.

---

### Tuần 3: Danh mục Yêu cầu Chức năng (FR) & Phi chức năng (NFR) (07/09 – 13/09/2026)
- **Mục tiêu tuần:** Đặc tả danh mục yêu cầu hệ thống theo chuẩn công nghiệp và phân loại mức độ ưu tiên MoSCoW.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Xây dựng danh mục Yêu cầu chức năng cho các Phân hệ Quản trị (FR-01 → FR-07), Khách hàng & Thú cưng (FR-08 → FR-11), Đặt lịch hẹn (FR-12 → FR-18) và Tiếp đón & Hàng đợi riêng từng Bác sĩ (FR-19 → FR-26).
    * Xây dựng danh mục Yêu cầu Khám lâm sàng GĐ 1 (FR-27 → FR-34) và GĐ 2 (FR-46 → FR-54).
    * Chuẩn hóa 6 vai trò chính thức: `ADMIN`, `VETERINARIAN`, `RECEPTIONIST`, `LAB_TECHNICIAN`, `IMAGING_TECHNICIAN`, `PET_OWNER`.
  - **Nguyễn Đức Khởi:**
    * Xây dựng danh mục Yêu cầu Cận lâm sàng Lab & CĐHA (FR-35 đến FR-45).
    * Xây dựng danh mục Yêu cầu Thanh toán & Bán thuốc (FR-55 → FR-66) và Hồ sơ bệnh án & Báo cáo (FR-67 → FR-70).
    * Thiết lập danh mục 8 Yêu cầu Phi chức năng (NFR-01 → NFR-08): Hiệu năng, Bảo mật (RBAC, BCrypt, JWT), Độ tin cậy (ACID Transactions, Snapshot giá), Khả dụng, Bảo trì.
  - **Vũ Hồng Linh:**
    * Rà soát tính khả thi của các yêu cầu chức năng đối với giao diện người dùng.
    * Phân loại các trường dữ liệu bắt buộc (Validation Rules) trên từng form giao diện.
- **Kết quả đầu ra (Deliverables):**
  - File hoàn chỉnh: `YEU_CAU_CHUC_NANG_VA_PHI_CHUC_NANG.md` gồm **70 Yêu cầu chức năng (FR-01 → FR-70)** và **8 Yêu cầu phi chức năng (NFR-01 → NFR-08)** (số liệu theo bản v3.0).

---

### Tuần 4: Lập Sơ đồ Use Case & Đặc tả Use Case Cốt lõi (14/09 – 20/09/2026)
- **Mục tiêu tuần:** Xây dựng Sơ đồ Use Case và viết bảng đặc tả chi tiết 2 cột theo chuẩn RUP/IEEE cho toàn bộ các ca sử dụng cốt lõi.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Vẽ Sơ đồ Use Case phân rã theo từng tác nhân (Chủ thú cưng, Lễ tân, Bác sĩ, Kỹ thuật viên).
    * Soạn thảo bảng đặc tả chi tiết cho: UC-14 (Đặt lịch online), UC-15 (Quản lý lịch cá nhân), UC-16 (Đặt lịch tại quầy), UC-17 (Duyệt lịch hẹn), UC-18 (Quản lý hồ sơ), UC-19 (Check-in), UC-20 (Giám sát & Điều phối hàng đợi khám bệnh), UC-21 (Xếp ca vào hàng đợi riêng của Bác sĩ).
    * Đặc tả UC-22 & UC-23 (Khám lâm sàng sơ bộ & Chỉ định cận lâm sàng).
  - **Nguyễn Đức Khởi:**
    * Đặc tả UC-25 & UC-26 (Tiếp nhận mẫu, Thực hiện cận lâm sàng Lab & CĐHA, Trả kết quả).
    * Đặc tả UC-30, 31, 33 (Hội chẩn kết quả GĐ 2, Kê đơn thuốc điện tử & Chốt đợt khám).
    * Đặc tả UC-34, 35 (Thanh toán hóa đơn dịch vụ & Thu công nợ) và UC-36 (Bán thuốc theo đơn – tùy chọn, trừ kho an toàn).
    * Xây dựng Ma trận truy vết thực thể nghiệp vụ (CRUD Matrix) và Chỉ mục Quy tắc nghiệp vụ (BR-01 → BR-36; BR-32, BR-33 bổ sung ở v3.0, BR-34 "Gọi theo từng dòng" bổ sung khi rà soát 11/11 – cập nhật 13/11, BR-35 "Thu tiền trước – xếp hàng sau" và BR-36 "Hoàn tiền" bổ sung 17/11).
  - **Vũ Hồng Linh:**
    * Đối chiếu các luồng sự kiện (Luồng chính, Luồng rẽ nhánh, Ngoại lệ) trong Use Case với luồng wireframe giao diện.
- **Kết quả đầu ra (Deliverables):**
  - File hoàn chỉnh: `DAC_TA_USE_CASE_CORE.md` (chuẩn đặc tả RUP/IEEE chi tiết từng bước tương tác, danh mục 39 Use Case).

---

### Tuần 5: Mô hình hóa Máy Trạng thái (State Machine Diagrams) (21/09 – 27/09/2026)
- **Mục tiêu tuần:** Thiết kế sơ đồ máy trạng thái biểu diễn toàn diện vòng đời của các thực thể nghiệp vụ quan trọng.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Thiết kế Sơ đồ trạng thái Lịch hẹn (`APPOINTMENT`: PENDING $\rightarrow$ CONFIRMED $\rightarrow$ CHECKED_IN / CANCELLED / NO_SHOW).
    * Thiết kế Sơ đồ trạng thái Đợt khám cốt lõi (`PET_VISIT`: WAITING $\rightarrow$ IN_PROGRESS $\rightarrow$ WAITING_RESULTS $\rightarrow$ RESULTS_READY $\rightarrow$ IN_PROGRESS $\rightarrow$ WAITING_PAYMENT $\rightarrow$ COMPLETED).
    * Xây dựng ma trận chuyển đổi trạng thái (T01 → T14, T13 đã bỏ), quy tắc hàng đợi (Q1 → Q6: phát phiếu khi thu tiền xong, thứ tự, phân công, gọi số theo từng dòng, khách vắng / quay lại, phiếu ưu tiên cho ca có kết quả) và Sơ đồ trạng thái phục vụ của Bác sĩ (`AVAILABLE` / `BUSY`).
  - **Nguyễn Đức Khởi:**
    * Thiết kế Sơ đồ trạng thái Dịch vụ kỹ thuật (`VISIT_SERVICE_DETAIL`: PENDING $\rightarrow$ IN_PROGRESS $\rightarrow$ COMPLETED / CANCELLED).
    * Thiết kế Sơ đồ trạng thái Hóa đơn dịch vụ (`SERVICE_INVOICE`: PENDING $\rightarrow$ PAID / CANCELLED, PAID $\rightarrow$ REFUNDED – tạo cùng lúc chỉ định, hủy theo dịch vụ, hoàn tiền khi phòng khám không làm được).
    * *Bổ sung 17/11:* Sơ đồ trạng thái Phiếu xếp hàng (`QUEUE_TICKET`, SM-07: WAITING $\rightarrow$ IN_SERVICE $\rightarrow$ DONE / CANCELLED).
    * Thiết kế Sơ đồ trạng thái Hóa đơn thuốc (`MEDICINE_INVOICE`: PENDING $\rightarrow$ PAID / CANCELLED – chỉ phát sinh khi khách mua thuốc tại phòng khám).
    * *Ghi chú v3.0:* Đơn thuốc (`PRESCRIPTION`) không còn vòng đời trạng thái riêng – đơn thuốc chỉ là chỉ định chuyên môn, không có giá và không có trạng thái.
  - **Vũ Hồng Linh:**
    * Thiết kế bảng màu và nhãn trạng thái (Status Badges) tương ứng trên giao diện (xanh lá, vàng cam, xanh dương, đỏ) đảm bảo tính đồng bộ trực quan.
- **Kết quả đầu ra (Deliverables):**
  - File hoàn chỉnh: `THIET_KE_SO_DO_TRANG_THAI_STATE_MACHINE.md` v3.0 (7 máy trạng thái SM-01 → SM-07: Đợt khám, Trạng thái Bác sĩ, Chỉ định dịch vụ, Lịch hẹn, Hóa đơn dịch vụ, Hóa đơn thuốc, Phiếu xếp hàng – SM-07 bổ sung 17/11; kèm sơ đồ điều phối đa thực thể).

---

### Tuần 6: Sơ đồ Hoạt động Phân làn (Activity Diagrams) & Xử lý Ngoại lệ (28/09 – 04/10/2026)
- **Mục tiêu tuần:** Mô hình hóa các luồng nghiệp vụ phức tạp bằng biểu đồ phân làn Swimlanes và tổng hợp toàn diện các tình huống ngoại lệ.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Thiết kế AD-01: Chu trình khám chữa bệnh ngoại trú 2 pha tổng thể (6 phân làn trách nhiệm).
    * Thiết kế AD-02: Quy trình tiếp đón, xếp ca vào hàng đợi riêng từng Bác sĩ & gọi số theo từng dòng.
    * Thiết kế AD-03: Thăm khám lâm sàng GĐ 1 & Ra chỉ định cận lâm sàng.
  - **Nguyễn Đức Khởi:**
    * Thiết kế AD-04: Tiến trình thực hiện cận lâm sàng song song tại 2 phòng Lab & CĐHA (Fork & Join) và cơ chế chống xung đột liên phòng.
    * Thiết kế AD-05: Đón lại ca tái khám GĐ 2, chẩn đoán xác định & kê đơn thuốc.
    * Thiết kế AD-06: Thu tiền hóa đơn dịch vụ (phần A) & Bán thuốc theo đơn – tùy chọn, trừ kho nguyên tử (phần B).
    * Biên soạn tài liệu Tổng hợp ngoại lệ hệ thống: Phân tích **16 tình huống ngoại lệ (EX-01 → EX-16**; *cập nhật 18/11:* 20 tình huống, thêm EX-17 → EX-20 cho lỗi phân tán, giá thay đổi: vắng mặt, hủy ca, khách bỏ về giữ công nợ, giảm giá vượt hóa đơn, thiếu kho khi bán thuốc, bán trùng...) và giải pháp xử lý.
  - **Vũ Hồng Linh:**
    * Thiết kế các hộp thoại thông báo lỗi (Error Modals) và cảnh báo (Alert Banners) tương ứng với 16 ngoại lệ trên giao diện.
- **Kết quả đầu ra (Deliverables):**
  - File hoàn chỉnh: `THIET_KE_SO_DO_HOAT_DONG_ACTIVITY.md` (6 sơ đồ hoạt động phân làn Swimlane chuẩn).
  - File hoàn chỉnh: `TONG_HOP_NGOAI_LE_VA_XU_LY_HE_THONG.md` (16 ngoại lệ và giải pháp xử lý).

---

### Tuần 7: Thiết kế CSDL (ERD), Prototype UI/UX & Kiến trúc Microservices (05/10 – 11/10/2026)
- **Mục tiêu tuần:** Hoàn thành thiết kế CSDL quan hệ (bản v3.0: 25 bảng; cập nhật 16/11: 27 bảng; v4.0 ngày 18/11: 52 bảng trên 5 CSDL + Redis), bộ mã script SQL, prototype UI/UX Figma và kiến trúc Microservices.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Thiết kế Sơ đồ thực thể - mối quan hệ (ERD) chuẩn 3NF gồm **25 bảng** trên 4 CSDL logic (auth 3, appointment 2, clinical 14, billing-pharmacy 6); *cập nhật 16/11:* **27 bảng** (clinical 16, thêm `queue_tickets`, `queue_ticket_items`; `services.requires_prepayment`; bỏ `queue_order`).
    * Soạn thảo Từ điển dữ liệu chi tiết (Data Dictionary, nay 27 bảng) và danh mục **10 Kiểu Enum** CSDL (nay 12, thêm `QueueType`, `TicketStatus`; + `LabEvaluation` ở tầng ứng dụng).
    * Viết mã nguồn CSDL `schema_init.sql`: 25 khóa ngoại nội bộ, 2 VIEW tính tiền (`v_service_invoice_amounts`, `v_medicine_invoice_amounts`), các bảng audit trail, `service_invoices` (1 hóa đơn / dịch vụ), `medicine_invoices` + `medicine_invoice_items` (hóa đơn thuốc tùy chọn); bỏ `invoices`, `invoice_items` và các cột tổng tiền dẫn xuất.
  - **Nguyễn Đức Khởi:**
    * Nghiên cứu và thiết kế Kiến trúc hệ thống Microservices: Phân rã 5 service nghiệp vụ + 2 service hạ tầng (Gateway, Eureka), cơ chế giao tiếp OpenFeign / RabbitMQ.
    * Hoàn thiện tài liệu kiến trúc: `THIET_KE_KIEN_TRUC_MICROSERVICES.md`.
  - **Vũ Hồng Linh:**
    * Hoàn thành 100% bản thiết kế giao diện UI/UX trên Figma: Màn hình Portal khách hàng, Màn hình Tiếp đón Lễ tân, Màn hình Bệnh án Bác sĩ 2 pha, Màn hình KTV Lab, Màn hình KTV CĐHA, Màn hình Thu ngân (hóa đơn dịch vụ & bán thuốc theo đơn), Màn hình Quản trị Admin.
- **Kết quả đầu ra (Deliverables):**
  - File hoàn chỉnh: `THIET_KE_CO_SO_DU_LIEU_ERD.md`, `DANH_SACH_KIEU_ENUM_HE_THONG.md`, `schema_init.sql`.
  - File hoàn chỉnh: `THIET_KE_KIEN_TRUC_MICROSERVICES.md`.
  - Link Figma UI/UX Prototype hoàn thiện sẵn sàng cắt giao diện.

---

### Tuần 8: Sơ đồ Lớp, Tuần tự & Khởi tạo Khung Dự án (Skeleton) (12/10 – 18/10/2026) *(ĐÃ XONG)*
- **Mục tiêu tuần:** Hoàn thành Sơ đồ Lớp (Class Diagram), Sơ đồ Tuần tự (Sequence Diagram) và dựng khung hạ tầng kỹ thuật chạy được trên Docker.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Thiết kế **Sơ đồ Lớp chi tiết (Class Diagram)**: Biểu diễn các Entity, Repository, Service và Controller của từng phân hệ.
    * Thiết kế **Sơ đồ Tuần tự (Sequence Diagram)**: Cho 3 luồng phức tạp nhất: (1) Đặt lịch & Thuật toán tính slot động; (2) Chỉ định cận lâm sàng & Xử lý song song; (3) Ca có kết quả nhận phiếu ưu tiên vào hàng đợi Bác sĩ & Đón ca GĐ 2.
    * Khởi tạo Git Repository chung, thiết lập quy chuẩn commit và nhánh phát triển (`main`, `develop`, `feature/*`).
  - **Nguyễn Đức Khởi:**
    * Viết file `docker-compose.yml`: Cấu hình container MySQL 8.0 (khởi tạo 4 logical database), RabbitMQ Server (kèm Management UI trên port `15672`), cấu hình Docker Volume lưu ảnh chẩn đoán.
    * Khởi tạo 2 service hạ tầng cốt lõi: `service-registry` (Spring Cloud Eureka Server :8761) và `api-gateway` (Spring Cloud Gateway :8080).
    * Dựng khung dự án `auth-service` (:8081): kết nối DB `pet_clinic_auth_db`, tạo Entity `User`, `Role`.
  - **Vũ Hồng Linh:**
    * Khởi tạo dự án Frontend React (Vite + TailwindCSS / Ant Design).
    * Cấu hình thư viện Axios, cài đặt Interceptor tự động gắn Bearer Token vào Header và xử lý điều hướng khi gặp lỗi 401/403.
    * Xây dựng Layout khung hoàn chỉnh: Header, Sidebar hiển thị menu động theo vai trò (Admin, Bác sĩ, Lễ tân, Kỹ thuật viên, Khách hàng), Auth Route Guards, trang Login.
- **Kết quả đầu ra (Milestone 1 - Ngày 18/10/2026):**
  - Tài liệu Sơ đồ Lớp và Sơ đồ Tuần tự hoàn chỉnh.
  - Lộ trình chi tiết xây dựng mã nguồn & checklist kiểm thử: [LICH_TRINH_XAY_DUNG_MA_NGUON_VA_HUONG_DAN_TEST.md](LICH_TRINH_XAY_DUNG_MA_NGUON_VA_HUONG_DAN_TEST.md).
  - Toàn bộ khung hạ tầng Backend chạy thành công qua lệnh `docker compose up -d` (MySQL, RabbitMQ, Eureka, Gateway sẵn sàng).
  - Frontend đăng nhập được (dữ liệu mock) và hiển thị đúng Sidebar phân quyền.

---

### Tuần 9: Sprint 1 - Tiếp đón, Đặt lịch & Phân quyền + Báo cáo Ch.1,2 (19/10 – 25/10/2026)
- **Mục tiêu tuần:** Hoàn thành trọn vẹn luồng Đặt lịch trực tuyến và Tiếp đón tại sảnh; hoàn thành Chương 1 & 2 cuốn Báo cáo.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Phát triển `appointment-service` (:8082):
      - Nghiệp vụ khách đặt lịch trực tuyến (`appointments`), Lễ tân duyệt / hủy & lưu vết lịch sử chuyển đổi trạng thái (`appointment_status_histories`).
      - Cài đặt **Thuật toán tính toán sức chứa slot tiếp nhận động** theo số Bác sĩ `ACTIVE` ($Capacity_{slot} = N_{active} \times 2$), đếm qua Feign client sang `auth-service` (không fallback, lỗi trả `SYS_1004`).
      - **Chống đặt trùng khi đặt đồng thời:** `NamedLockService` (`GET_LOCK` MySQL trên kết nối riêng) cho kiểm tra khung giờ còn chỗ và "một thú cưng một lịch / ngày"; khóa dòng `findByIdForUpdate` khi đổi trạng thái lịch hẹn; mã `APT-` dựa ràng buộc UNIQUE + đuôi ngẫu nhiên.
      - Cài đặt Scheduled Task quét tự động chuyển `NO_SHOW` khi quá `start_time + 30 phút` (EX-01), chạy theo giờ Việt Nam.
    * Viết cuốn Báo cáo đồ án: **Phần mở đầu (Lời cam đoan, Lời cảm ơn, Mục lục) và Chương 1 (Tổng quan đề tài & Nghiệp vụ phòng khám thú y)**.
  - **Nguyễn Đức Khởi:**
    * Hoàn thiện `auth-service` (:8081):
      - Đăng ký, đăng nhập, mã hóa BCrypt, cấp phát cặp JWT Access Token (TTL 30 phút) & Stateful Refresh Token (TTL 7 ngày) có Token Rotation và phát hiện token bị dùng lại.
      - Quản lý tài khoản nhân sự nội bộ, phân bổ số phòng làm việc cố định (`room_number`).
    * **Hạ tầng RabbitMQ dùng chung** trong `common-library`: topic exchange `clinic.events`, `EventRouting` (routing key), `RabbitCommonConfig` (queue bền vững + DLQ, retry 1 s / 2 s / 4 s, converter JSON).
    * **Hạ tầng Feign dùng chung:** `FeignClientInterceptor` (chuyển tiếp header người dùng), `CustomFeignErrorDecoder` (lỗi service con → `AppException` đúng mã), các client `/internal/**` timeout 2 giây (đếm Bác sĩ `ACTIVE`, tra người dùng) cho Hiển dùng.
    * Phát triển API Tiếp đón tại quầy: Tiếp nhận lịch hẹn $\rightarrow$ Check-in (không cân đo) $\rightarrow$ Khởi tạo Đợt khám (`pet_visits` ở trạng thái `WAITING`) hoặc đón tiếp khách vãng lai (Walk-in); phát `VisitCheckedInEvent` để `appointment-service` chuyển lịch sang `CHECKED_IN`; API phân công Bác sĩ.
    * Viết cuốn Báo cáo đồ án: **Chương 2 (Cơ sở lý thuyết & Công nghệ áp dụng: Microservices, Spring Cloud, RabbitMQ, React, Docker, MySQL)**.
  - **Vũ Hồng Linh:**
    * Cắt và ghép API các màn hình chức năng:
      - Màn hình Đặt lịch khám trực tuyến (Customer Portal): Chọn thú cưng, chọn ngày, lưới khung giờ 30 phút hiển thị số chỗ còn trống, nhập triệu chứng ban đầu.
      - Màn hình Tiếp đón tại quầy (Receptionist): Danh sách lịch hẹn trong ngày, bấm nút "Check-in", form tạo khách vãng lai cấp tốc.
      - Màn hình Điều phối hàng đợi khám bệnh: Danh sách chờ phân công và hàng đợi riêng của từng Bác sĩ (số người chờ, gợi ý Bác sĩ ít người chờ nhất), chọn Bác sĩ và bấm "Xếp vào hàng đợi" bất kỳ lúc nào.
- **Kết quả đầu ra (Milestone 2 - Ngày 25/10/2026):**
  - Chạy thông suốt luồng: Khách đặt lịch $\rightarrow$ Lễ tân check-in $\rightarrow$ Bác sĩ được phân công tiếp nhận ca vào hàng đợi.
  - Bản thảo Word **Chương 1 và Chương 2** hoàn thành 100%.

---

### Tuần 10: Sprint 2 - Khám bệnh Lâm sàng & Cận lâm sàng 2 pha (26/10 – 01/11/2026)
- **Mục tiêu tuần:** Hoàn thành toàn bộ phân hệ chuyên môn y tế: Bác sĩ khám 2 pha, Hàng đợi riêng từng Bác sĩ (gọi số theo từng dòng), Hàng đợi Lab & CĐHA tự động.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Phát triển phân hệ Bác sĩ khám lâm sàng trong `clinical-service` (:8083):
      - Bác sĩ bấm "Bắt đầu khám" GĐ 1: Ghi nhận sinh hiệu, khám thực thể, tra cứu lịch sử bệnh án.
      - Ra chỉ định dịch vụ cận lâm sàng: Chọn xét nghiệm máu, siêu âm, chụp X-quang $\rightarrow$ **mỗi dịch vụ sinh 1 hóa đơn dịch vụ `PENDING` trong cùng giao dịch** $\rightarrow$ khách nộp tiền xong mới vào 2 hàng đợi độc lập (cập nhật 17/11) $\rightarrow$ Chuyển đợt khám sang `WAITING_RESULTS` $\rightarrow$ Giải phóng Bác sĩ về `AVAILABLE`.
      - Nghiệp vụ GĐ 2: Khi ca có kết quả (`RESULTS_READY`), ca **được phát phiếu ưu tiên vào hàng đợi của Bác sĩ** (chỉ sau ca cấp cứu, cập nhật 17/11), Bác sĩ "Gọi số tiếp theo" rồi "Bắt đầu GĐ 2", tổng hợp bệnh án, chẩn đoán xác định, kê đơn thuốc và chốt ca khám.
      - **Chống đua trạng thái đợt khám:** khóa lạc quan `@Version` trên `PetVisit`; khóa dòng `pet_visits` (`findByIdForUpdate`, `READ_COMMITTED`) **trước** khi đếm dịch vụ CLS còn dở, để `WAITING_RESULTS → RESULTS_READY` xảy ra đúng một lần khi hai KTV hoàn tất cùng lúc hoặc khi hủy một trong hai dịch vụ CLS.
  - **Nguyễn Đức Khởi:**
    * Phát triển phân hệ Cận lâm sàng trong `clinical-service` (:8083):
      - Hàng đợi Phòng Xét nghiệm (Lab Queue): Tiếp nhận ca, lấy mẫu máu ("Đã lấy mẫu"), nhập chỉ số đo lường thực tế, **tự động đối chiếu tham chiếu loài (Chó/Mèo)**, lưu snapshot `min/max_value_snapshot` vào `lab_test_results` (nhãn Thấp / Chuẩn / Cao tính khi hiển thị).
      - Hàng đợi Phòng Chẩn đoán hình ảnh (Imaging Queue): Tiếp nhận ca, nhập mô tả và kết luận vào `imaging_results`, lưu tệp ảnh vào Docker Volume (`/app/uploads/imaging/`) và `imaging_attachments` trong cùng một request (chỉ JPEG / PNG / DICOM, kiểm tra magic-byte).
      - Xử lý hoàn tất cận lâm sàng: Khi tất cả chỉ định `COMPLETED` / `CANCELLED` $\rightarrow$ gọi bước chuyển `RESULTS_READY` có khóa dòng của Hiển, bắn event `ParaclinicalResultsReadyEvent` vào RabbitMQ; khai báo queue + listener cho sự kiện này.
  - **Vũ Hồng Linh:**
    * Cắt và ghép API các màn hình chuyên môn:
      - Màn hình Bác sĩ: Danh sách chờ khám, Màn hình khám GĐ 1, Hộp thoại ưu tiên ca tái khám, Màn hình Bệnh án tổng hợp GĐ 2.
      - Màn hình KTV Xét nghiệm: Danh sách chờ mẫu (có cờ cấp cứu đỏ nhấp nháy), Form nhập chỉ số có bôi màu cảnh báo (Vàng - Thấp, Xanh - Chuẩn, Đỏ - Cao).
      - Màn hình KTV Chẩn đoán hình ảnh: Danh sách chờ chụp, Form tải ảnh kéo thả, trình xem ảnh phóng to.
- **Kết quả đầu ra (Milestone 3 - Ngày 01/11/2026):**
  - Chạy mượt mà toàn bộ chu trình chuyên môn y tế 2 pha: Bác sĩ chỉ định $\rightarrow$ Phòng Lab/CĐHA thực hiện độc lập $\rightarrow$ Trả kết quả $\rightarrow$ Bác sĩ đón lại ca chốt chẩn đoán.

---

### Tuần 11: Sprint 3 - Thanh toán, Bán thuốc, Realtime & Viết Báo cáo Ch.3 (02/11 – 08/11/2026)
- **Mục tiêu tuần:** Hoàn thành thu tiền hóa đơn dịch vụ, bán thuốc theo đơn (tùy chọn) kèm trừ kho an toàn, thông báo realtime và hoàn thành Chương 3 Báo cáo.
- **Công việc chi tiết từng thành viên:**
  - **Lưu Minh Hiển:**
    * Phát triển **thu tiền hóa đơn dịch vụ** trong `clinical-service` (:8083):
      - Hóa đơn dịch vụ (`service_invoices`) đã được tạo **ngay lúc Bác sĩ chỉ định** (phí khám: lúc tiếp đón – cập nhật 17/11; phí khám, XN, CĐHA thu trước rồi mới phát phiếu xếp hàng), nằm trong `clinical-service`; chốt ca không lập thêm hóa đơn.
      - Bảng kê, giảm giá từng hóa đơn (≤ số tiền của hóa đơn đó), xác nhận thanh toán (`@Version` trên `ServiceInvoice`); khi mọi hóa đơn dịch vụ `PAID` / `CANCELLED` thì đợt khám `COMPLETED` **trong cùng giao dịch cục bộ** (không cần sự kiện liên service); thu công nợ cho ca khách bỏ về.
      - Sau commit phát `VisitCompletedEvent` (`clinical-service` → `notification-service`) để gửi phiếu thu điện tử.
    * Phát triển `billing-pharmacy-service` (:8084):
      - Kê đơn thuốc điện tử (đơn không có giá, không có trạng thái; vượt tồn kho chỉ cảnh báo).
      - **Bán thuốc theo đơn (tùy chọn):** Lập hóa đơn thuốc khi khách chọn mua tại phòng khám (snapshot giá bán); xác nhận thanh toán = chuyển `PAID` + trừ tồn kho nguyên tử (`UPDATE ... WHERE quantity_on_hand >= :qty`) + ghi nhật ký `EXPORT_SALE` trong **cùng 1 giao dịch `@Transactional`**; `@Version` trên `MedicineInvoice`; thiếu kho rollback (EX-15), thu trùng 409 (EX-16); phát `MedicineInvoicePaidEvent`, `MedicineLowStockEvent`.
    * Viết cuốn Báo cáo: **Chương 3 (Phân tích và Thiết kế hệ thống: WBS, Use Case, Activity, State Machine, Sequence, Class Diagram, ERD, Kiến trúc Microservices)**.
  - **Nguyễn Đức Khởi:**
    * Phát triển `notification-service` (:8085):
      - WebSocket STOMP: `WebSocketConfig` (simple broker, heartbeat 10 giây), `StompAuthChannelInterceptor` (JWT trong frame `CONNECT`, chỉ cho SUBSCRIBE `/user/queue/notifications` và `/topic/role/<vai trò của mình>`, cấm `SEND`).
      - Lắng nghe RabbitMQ events (chống trùng bằng `ProcessedEvents` trong bộ nhớ): đẩy thông báo realtime tới màn hình Bác sĩ (làm mới hàng đợi, huy hiệu "Có kết quả") và màn hình Lễ tân (gọi số).
      - Tích hợp gửi Email (Spring Mail, Mailpit ở môi trường dev) thông báo mã đặt lịch cho khách hàng.
      - Nhận sự kiện cảnh báo kho (`MedicineLowStockEvent` do billing phát khi thuốc chạm ngưỡng `min_stock_alert`) và báo cho Admin.
    * Phối hợp với Hiển hoàn thiện phần Thiết kế Kiến trúc và CSDL trong **Chương 3 Báo cáo**.
  - **Vũ Hồng Linh:**
    * Cắt và ghép API các màn hình tài chính & dược:
      - Màn hình Thu ngân – Hóa đơn dịch vụ: Bảng kê từng hóa đơn dịch vụ, giảm giá từng hóa đơn, xác nhận thanh toán, in phiếu thu, danh sách công nợ.
      - Màn hình Bán thuốc theo đơn: Chọn thuốc / số lượng khách mua (số kê chỉ tham khảo; không vượt tồn kho), lập hóa đơn thuốc, xác nhận thanh toán & xuất thuốc, in đơn cho khách mua ngoài.
      - Màn hình Quản trị kho dược (Admin): Danh sách thuốc, nhập kho, kiểm kê tồn kho, cảnh báo thuốc sắp hết.
      - Tích hợp WebSocket client: Nhận chuông và popup thông báo thời gian thực.
- **Kết quả đầu ra (Milestone 4 - Ngày 08/11/2026):**
  - Hệ thống hoàn thiện 100% các tính năng nghiệp vụ từ Đầu đến Cuối.
  - Bản thảo Word **Chương 3** (chương quan trọng nhất) hoàn thành đầy đủ các biểu đồ UML và sơ đồ thiết kế.

---

### Tuần 12: Sprint 4 - Tích hợp Hệ thống, Kiểm thử E2E & Hoàn thiện Toàn bộ Báo cáo (09/11 – 15/11/2026)
- **Mục tiêu tuần:** Ghép nối toàn bộ hệ thống qua Gateway, kiểm thử toàn diện Happy Path & Ngoại lệ, hoàn thiện 100% cuốn Báo cáo Word.
- **Công việc chi tiết từng thành viên:**
  - **Cả nhóm (Hiển, Khởi, Linh):**
    * **Tích hợp toàn diện (System Integration):** Đưa toàn bộ request của Frontend đi qua cổng duy nhất `Spring Cloud Gateway (:8080)`.
    * **Phần backend riêng từng người:**
      - **Khởi:** `JwtAuthenticationFilter` ở Gateway luôn xóa `X-User-Id` / `X-User-Roles` từ client rồi gắn lại từ JWT, sai / hết hạn token trả 401 `SYS_1002` ngay tại Gateway, CORS chỉ ở Gateway, không định tuyến `/internal/**`; ổn định `docker-compose.yml` (healthcheck, Gateway khởi động sau cùng, JVM chạy UTC, `mem_limit`).
      - **Hiển:** kiểm thử tranh chấp đồng thời với MySQL thật: EX-15 (thiếu kho), EX-16 (thu trùng đồng thời), đặt khung giờ cuối cùng đồng thời, `RESULTS_READY` khi hủy một trong hai dịch vụ CLS và khi hai KTV hoàn tất cùng lúc.
    * **Cập nhật bộ tài liệu thiết kế lên v3.0 theo góp ý GVHD:** ERD (hóa đơn riêng cho từng dịch vụ, hóa đơn thuốc tùy chọn, bỏ thuộc tính dẫn xuất), State Machine, Activity, Use Case, Ngoại lệ, FR/NFR, Mô tả nghiệp vụ, Kiến trúc, Quy chuẩn Backend, Lộ trình & Kế hoạch; điều chỉnh mã nguồn tương ứng.
    * **Kiểm thử luồng nghiệp vụ chính (Happy Path Testing):** Khách đặt lịch $\rightarrow$ Lễ tân check-in $\rightarrow$ Phân công Bác sĩ $\rightarrow$ Bác sĩ khám & chỉ định $\rightarrow$ Lab & CĐHA trả kết quả $\rightarrow$ Bác sĩ kê đơn & chốt ca $\rightarrow$ Thu ngân thu tiền hóa đơn dịch vụ (ca `COMPLETED`) $\rightarrow$ (tùy chọn) Bán thuốc theo đơn.
    * **Kiểm thử các tình huống ngoại lệ (Edge Cases Testing):**
      - Test khách vắng mặt khi được gọi tại phòng khám hoặc phòng CLS $\rightarrow$ Bấm "Gọi" ở ca khác $\rightarrow$ ca vắng giữ nguyên vị trí; khách quay lại thì "Gọi lại".
      - Test khách xin hủy dịch vụ chụp X-quang giữa chừng $\rightarrow$ Hóa đơn X-quang chuyển `CANCELLED`, chỉ còn thu hóa đơn khám và xét nghiệm máu.
      - Test khách bỏ về khi chờ kết quả $\rightarrow$ Hóa đơn dịch vụ đã làm giữ làm công nợ, thu lại ở lần sau.
      - Test hết thuốc trong kho khi xác nhận bán thuốc $\rightarrow$ Giao dịch rollback an toàn, hóa đơn thuốc giữ `PENDING`, thông báo lỗi rõ ràng.
      - Chạy đủ 16 kịch bản ngoại lệ EX-01 → EX-16 theo Task 5.5 của Lộ trình.
    * **Chuẩn bị dữ liệu mẫu (Seed Data):** Mở rộng `seed_demo_data.sql` (Lộ trình Task 1.2.3) từ bộ tài khoản demo cố định (3 Bác sĩ, Lễ tân, 2 KTV, Chủ nuôi) thành khoảng 100 dòng dữ liệu mẫu (thuốc, dịch vụ, thú cưng, bệnh án mẫu) để demo mượt mà.
    * **Hoàn thiện cuốn Báo cáo đồ án:**
      - Viết **Chương 4 (Cài đặt & Thử nghiệm):** Chụp các màn hình giao diện thực tế đưa vào báo cáo kèm chú thích, bảng kết quả kiểm thử (Test Cases).
      - Viết **Chương 5 (Kết luận & Hướng phát triển):** Đánh giá ưu điểm, hạn chế và đề xuất phát triển tiếp theo.
      - Soát lỗi chính tả, căn chỉnh font chữ (Times New Roman 13), lề chuẩn (trái 3cm, phải/trên/dưới 2cm), đánh số trang, mục lục tự động.
- **Kết quả đầu ra (Milestone 5 - Ngày 15/11/2026):**
  - Toàn bộ hệ thống chạy ổn định không lỗi, khởi chạy qua 1 lệnh Docker duy nhất.
  - Cuốn Báo cáo Đồ án tốt nghiệp bằng Word hoàn chỉnh 100% từ Bìa đến Chương 5.

---

### Tuần 13: Tổng duyệt, Slide Thuyết trình, Quay Video Demo & Nộp Nghiệm thu GVHD (16/11 – 20/11/2026)
- **Mục tiêu tuần:** Cập nhật tài liệu và mã nguồn theo góp ý GVHD lần 2, hoàn thành Slide thuyết trình, video demo dự phòng, diễn tập bảo vệ thử và **nộp sản phẩm cho GVHD nghiệm thu đúng hạn 20/11/2026**.
- **Công việc chi tiết từng ngày:**
  - **Ngày 16/11 – 17/11 (Cập nhật theo góp ý GVHD lần 2):**
    * Hiển, Khởi cập nhật 15 tài liệu thiết kế theo nghiệp vụ mới: khách **nộp phí khám xong mới được phát phiếu vào hàng đợi Bác sĩ**; dịch vụ làm tại phòng (tiêm vắc-xin…) làm ngay, thu khi chốt ca; **Xét nghiệm / CĐHA nộp tiền xong mới được phát phiếu vào hàng đợi phòng**; tách hàng đợi khỏi hồ sơ khám thành bảng `queue_tickets` (+ `queue_ticket_items`); phí khám không hoàn, chỉ hoàn khi phòng khám không làm được dịch vụ đã thu.
    * Hiển điều chỉnh `clinical-service`: phát phiếu khi thu tiền xong (`TicketIssuer`, `QueueTicketService`), gọi số theo phiếu, API thu ngân 3 mục (`EXAM_FEE` / `PARACLINIC` / `FINAL`).
    * Khởi thêm bảng `queue_tickets` + `queue_ticket_items` vào `schema_init.sql`; `QueueTicketIssuedEvent`, `PatientCalledEvent` → `notification-service` đẩy thông báo gọi số.
    * Linh điều chỉnh màn hình Thu ngân, hàng đợi Bác sĩ / Lab / CĐHA theo phiếu.
  - **Ngày 18/11 (Cập nhật theo nhận xét chi tiết của GVHD – tài liệu v4.0):**
    * Khởi phân tích Notes của GVHD (6 rủi ro) và các góp ý bổ sung, cập nhật 15 tài liệu lên v4.0: khóa UUIDv7 (`BINARY(16)`), `BIGINT` chỉ cho dữ liệu nhiều – đơn giản; tách `users` / `user_roles` / `user_profiles` / `staff_profiles` / `veterinarian_profiles` / `pet_owner_profiles`; bảng danh mục thay ENUM cứng; dịch vụ và thuốc tách thông tin – giá (`service_prices`, `medicine_prices` có lịch sử) – tồn kho (`medicine_stocks`); tách `pet_visits` / `vital_signs` / `medical_records`; đơn thuốc chuyển về `clinical-service`, hóa đơn thuốc nháp tạo từ `PrescriptionCreatedEvent`, bỏ liên kết `prescription_item` ↔ `medicine_invoice_item`; hàng đợi chuyển sang **Redis** (MySQL chỉ lưu lịch sử phiếu); **Transactional Outbox** + consumer idempotent; thêm **`reporting-service`** (CQRS) cho báo cáo; tệp ảnh lưu `file_key` + URL ký tạm. Lược đồ: **52 bảng, 40 khóa ngoại, 4 VIEW**; thêm EX-17 → EX-20, NFR-09, NFR-10, BR-37 → BR-41.
    * Việc còn lại sau khi GVHD xác nhận: cập nhật mã nguồn theo lược đồ v4.0 (Lộ trình Task 1.2, 1.3.5, 2.4, 3.x, 4.x, 4.5) và Chương 3 Báo cáo.
  - **Ngày 20/11 – 22/11 (Nâng mã nguồn lên v4.0 theo `LO_TRINH_SUA_CODE_V4.md`, chia theo Phase):**
    * **Lưu Minh Hiển:**
      - Phase 1.1 – 1.5: **Transactional Outbox** (`OutboxWriter`, `OutboxRelay`: `FOR UPDATE SKIP LOCKED`, publisher confirm, `READ_COMMITTED`) + **consumer idempotent** (`IdempotentConsumer`, `processed_events`); chuyển appointment, clinical, billing, auth sang outbox.
      - Phase 3: danh mục dịch vụ UUID + bảng giá `service_prices` có lịch sử.
      - Phase 4.1 – 4.2: `pets`, `appointments` UUID + cột snapshot; tách `pet_visits` / `vital_signs` / `medical_records`.
      - Phase 4.4 (phía clinical, EX-17): phân công kiểm tra Bác sĩ qua Feign ngay lúc ghi (`CLIN_1316`); consumer `UserStatusChangedEvent` gỡ `doctor_id` ca `WAITING`, chuyển phiếu sang `UNASSIGNED`.
      - Phase 5: thuốc v4 (giá, tồn kho tách bảng), đơn thuốc về clinical, hóa đơn thuốc nháp từ `PrescriptionCreatedEvent`.
      - Phase 6 (phần mã): **hàng đợi Redis** – `QueueRedisRepository` + 6 Lua script, chuyển phát / gọi / bắt đầu / kết thúc phiếu sang Redis, `QueueRebuildService`, `QueueReconcileJob`.
      - Phase 7: **`reporting-service`** (CQRS, 8 listener, API báo cáo, dựng lại từ outbox).
      - Phase 8.1 (phần của Hiển): **Circuit Breaker** (`ResilientFeignConfig`, `FeignFailurePredicate`), `outbox_events.aggregate_id` → `BINARY(16)`.
      - Phase 8.3: kiểm thử ngoại lệ phân tán EX-17 → EX-20, NFR-09, NFR-10 (`e2e/v4_resilience`).
    * **Nguyễn Đức Khởi:**
      - Phase 0: tách lược đồ đang chạy (`db/schema_current.sql`), e2e tra id theo mã ổn định, 49 mã lỗi theo Quy chuẩn v4.0.
      - Phase 2: **auth v4** – id người dùng UUID ở mọi service, `roles` là danh sách, hồ sơ tách `user_profiles` / `staff_profiles` / `veterinarian_profiles` / `pet_owner_profiles`, quản lý nhân sự; `UserProfileUpdatedEvent`, `UserStatusChangedEvent` qua outbox; notification báo Lễ tân khi Bác sĩ bị khóa.
      - Phase 4.3: ảnh CĐHA lưu `file_key`, URL ký tạm HMAC.
      - Phase 6 (hạ tầng): container Redis 7 trong Docker Compose (AOF `everysec`, volume, healthcheck).
      - Phase 8.1 (phần của Khởi): cấu hình Feign timeout 2 giây ở các service, rà enum / khóa (`scripts/enum_audit.py`).
      - Phase 8.2: Docker Compose nạp thẳng `docs/schema_init.sql` + `docs/seed_demo_data.sql` v4.0, MySQL healthcheck.
      - Phase 8.3 (hạ tầng): kịch bản dừng / bật lại RabbitMQ, Redis, auth, appointment, clinical cho `e2e/v4_resilience`.
      - Phase 8.4: CLAUDE.md v4.0, `git tag v4.0`.
  - **Ngày 17/11 – 18/11 (Thiết kế Slide & Quay Video):**
    * Linh thiết kế bộ **Slide thuyết trình PowerPoint / Canva** ấn tượng, chuyên nghiệp (khoảng 25–30 slide): Nêu bật vấn đề thực tế, quy trình 2 pha, kiến trúc Microservices, công nghệ RabbitMQ/Docker và kết quả đạt được.
    * Khởi quay 01 video clip quay màn hình demo toàn bộ luồng nghiệp vụ dài 5–7 phút (để làm tư liệu dự phòng khi bảo vệ nếu máy tính hoặc mạng gặp sự cố).
  - **Ngày 18/11 – 19/11 (Tổng duyệt & Diễn tập bảo vệ thử - Dry-Run):**
    * Cả nhóm tổ chức diễn tập thuyết trình thử:
      - Hiển: Trình bày Mở đầu, Nghiệp vụ cốt lõi, Quy trình 2 pha, Thu tiền trước – xếp hàng sau, Hàng đợi riêng từng Bác sĩ (Redis) và xử lý giao dịch / nhất quán dữ liệu (Outbox, tranh chấp đồng thời).
      - Khởi: Trình bày Kiến trúc Microservices, Gateway + bảo mật JWT, RabbitMQ, CSDL và hạ tầng Docker.
      - Linh: Trình bày Giao diện UI/UX và trực tiếp thao tác demo phần mềm trực quan.
    * Cùng nhau ôn luyện và trả lời các câu hỏi phản biện trong phần **Defense Q&A** của tài liệu kiến trúc.
  - **Ngày 20/11/2026 (NGÀY VỀ ĐÍCH - MILESTONE QUAN TRỌNG NHẤT):**
    * **Gửi file Báo cáo Word/PDF hoàn chỉnh + Slide + Video Demo cho Giảng viên hướng dẫn (GVHD).**
    * Trình diễn demo trực tiếp cho GVHD xem để xin ý kiến nhận xét và chữ ký đồng ý cho phép bảo vệ trước Hội đồng!

---

## 4. Sơ đồ Gantt Toàn khóa (24/08/2026 – 20/11/2026)

```mermaid
gantt
    title TIẾN ĐỘ TOÀN KHÓA ĐỒ ÁN TỐT NGHIỆP (24/08/2026 - 20/11/2026)
    dateFormat  YYYY-MM-DD
    axisFormat  %d/%m

    section TUẦN 1 - 7: PHÂN TÍCH & THIẾT KẾ (ĐÃ XONG)
    T1 - Khảo sát · Đề tài & Phạm vi :done, t1, 2026-08-24, 2026-08-30
    T2 - Phân rã WBS & Mô tả nghiệp vụ :done, t2, 2026-08-31, 2026-09-06
    T3 - Đặc tả Yêu cầu FR & NFR :done, t3, 2026-09-07, 2026-09-13
    T4 - Đặc tả Use Case Core :done, t4, 2026-09-14, 2026-09-20
    T5 - Sơ đồ Máy trạng thái State Machine :done, t5, 2026-09-21, 2026-09-27
    T6 - Sơ đồ Hoạt động Activity & Ngoại lệ :done, t6, 2026-09-28, 2026-10-04
    T7 - Thiết kế CSDL ERD · UI/UX & Microservices :done, t7, 2026-10-05, 2026-10-11

    section TUẦN 8: SƠ ĐỒ LỚP, TUẦN TỰ & SKELETON (12/10 - 18/10)
    Sơ đồ Lớp & Sơ đồ Tuần tự (Hiển) :done, t8_1, 2026-10-12, 2026-10-16
    Khung Docker · Gateway · Eureka (Khởi) :done, t8_2, 2026-10-13, 2026-10-18
    Khung Frontend React · Layout · Auth (Linh) :done, t8_3, 2026-10-14, 2026-10-18

    section TUẦN 9: SPRINT 1 - BOOKING & RECEPTION (19/10 - 25/10)
    appointment-service · Tính Slot · Khóa đặt lịch (Hiển) :done, t9_1, 2026-10-19, 2026-10-25
    auth-service · RabbitMQ & Feign dùng chung · Check-in (Khởi) :done, t9_2, 2026-10-19, 2026-10-24
    UI Đặt lịch · Check-in · Hàng đợi (Linh) :done, t9_3, 2026-10-20, 2026-10-25
    Viết Báo cáo Chương 1 & 2 (Nhóm) :done, t9_4, 2026-10-22, 2026-10-25

    section TUẦN 10: SPRINT 2 - CORE CLINICAL (26/10 - 01/11)
    clinical-service - Bác sĩ GĐ 1 & 2 · Khóa RESULTS_READY (Hiển) :done, t10_1, 2026-10-26, 2026-11-01
    clinical-service - Hàng đợi Lab & CĐHA (Khởi) :done, t10_2, 2026-10-26, 2026-10-31
    UI Phòng Bác sĩ · Form Lab & CĐHA (Linh) :done, t10_3, 2026-10-27, 2026-11-01

    section TUẦN 11: SPRINT 3 - BILLING & STOCK (02/11 - 08/11)
    Thu tiền HĐ dịch vụ & Bán thuốc · Trừ kho nguyên tử (Hiển) :done, t11_1, 2026-11-02, 2026-11-07
    notification-service · WebSocket STOMP · Email (Khởi) :done, t11_2, 2026-11-02, 2026-11-06
    UI Thu ngân · Bán thuốc · Kho dược (Linh) :done, t11_3, 2026-11-03, 2026-11-08
    Viết Báo cáo Chương 3 (Hiển + Khởi) :done, t11_4, 2026-11-04, 2026-11-08

    section TUẦN 12: SPRINT 4 - INTEGRATION & REPORT (09/11 - 15/11)
    Cập nhật tài liệu thiết kế v3.0 (Hiển + Khởi) :done, t12_0, 2026-11-09, 2026-11-11
    Tích hợp Gateway & Kiểm thử E2E (Nhóm) :done, t12_1, 2026-11-09, 2026-11-13
    Lọc JWT Gateway · Seed Data · Đóng gói Docker (Khởi) :done, t12_2, 2026-11-11, 2026-11-14
    Kiểm thử tranh chấp đồng thời EX-15 EX-16 (Hiển) :done, t12_4, 2026-11-11, 2026-11-13
    Viết Báo cáo Chương 4 · 5 & Soát lỗi (Nhóm) :done, t12_3, 2026-11-10, 2026-11-15

    section TUẦN 13: VỀ ĐÍCH & NGHIỆM THU GVHD (16/11 - 20/11)
    Phiếu xếp hàng - phát phiếu, thu ngân 3 mục (Hiển) :done, t13_0a, 2026-11-16, 2026-11-17
    Phiếu xếp hàng - bảng phiếu, thông báo gọi số (Khởi) :done, t13_0b, 2026-11-16, 2026-11-17
    Tài liệu v4.0 theo nhận xét chi tiết GVHD (Khởi) :active, t13_v4, 2026-11-18, 2026-11-19
    Thiết kế Slide Thuyết trình (Linh) :active, t13_1, 2026-11-16, 2026-11-18
    Quay Video Clip Demo dự phòng (Khởi) :t13_2, 2026-11-17, 2026-11-18
    Diễn tập Thuyết trình Thử (Cả nhóm) :t13_3, 2026-11-18, 2026-11-19
    NỘP BÁO CÁO & DEMO CHO GVHD NGHIỆM THU :milestone, m_end, 2026-11-20, 0d

    section NÂNG MÃ NGUỒN v4.0 (20/11 - 22/11)
    v4.0 - Outbox · Redis · Circuit Breaker · reporting (Hiển) :done, t13_v4a, 2026-11-20, 2026-11-22
    v4.0 - auth v4 · Redis container · lược đồ & seed v4 (Khởi) :done, t13_v4b, 2026-11-20, 2026-11-22
```

---

## 5. Kế hoạch Quản trị Rủi ro Toàn khóa (Risk Management)

| Rủi ro tiềm ẩn | Mức độ | Biện pháp Phòng ngừa & Kế hoạch Dự phòng (Contingency Plan) |
| :--- | :---: | :--- |
| **1. Trễ tiến độ ghép nối API giữa Backend và Frontend** | **CAO** | - Ngay từ Tuần 8, Khởi và Hiển xuất bản tài liệu API Contract (Swagger / Postman Collection) có sẵn mẫu JSON Response để Linh code Frontend độc lập bằng Mock Data mà không phải đợi Backend code xong. |
| **2. Nghẽn tài nguyên máy khi chạy 5 Microservices** | **TRUNG BÌNH** | - Đã tối ưu chỉ dùng 1 container MySQL 8.0 (4 logical DB), bỏ MinIO chuyển sang Docker Volume.<br>- Trong quá trình phát triển: Thành viên code service nào chỉ cần chạy service đó trên IDE, các service phụ trợ khác chạy nền trên Docker Compose. |
| **3. Lỗi mạng hoặc demo bị trục trặc khi bảo vệ trực tiếp** | **CAO** | - Chuẩn bị sẵn 01 Video Clip quay màn hình toàn bộ kịch bản demo (có thuyết minh giọng đọc). Nếu máy chiếu hoặc mạng trường gặp sự cố, mở video demo ngay lập tức để không làm gián đoạn buổi bảo vệ. |
| **4. Báo cáo Word bị vỡ định dạng khi gộp chung bài của 3 người** | **TRUNG BÌNH** | - Tạo trước 01 file Template Word chuẩn (đã set sẵn Style: Heading 1, Heading 2, Normal, Table, Caption hình vẽ). Các thành viên viết vào đúng template đó, Trưởng nhóm Hiển phụ trách merge cuối cùng. |
| **5. Thành viên bị quá tải công việc vào tuần chót** | **TRUNG BÌNH** | - Phân bổ viết báo cáo song song ngay từ Tuần 9 (xong phần nào viết báo cáo phần đó), tuyệt đối không để dồn toàn bộ cuốn báo cáo vào tuần cuối cùng. |

---

## PHỤ LỤC: THAY ĐỔI SO VỚI PHIÊN BẢN TRƯỚC

| Vị trí | Bản cũ | Bản 3.0 | Lý do |
| :--- | :--- | :--- | :--- |
| Đầu tài liệu | Hiện tại 12/10/2026 (Tuần 8); Spring Boot "4.1.11" | Hiện tại 10/11/2026 (Tuần 12); Spring Boot 4.1.1, Spring Cloud 2025.1.2 | Cập nhật thời điểm; không có bản 4.1.11 |
| Mục 2, Gantt | Tuần 8 "ĐANG LÀM", Tuần 9–12 "Sắp tới" | Tuần 8–11 "ĐÃ XONG", Tuần 12 "ĐANG LÀM" kèm hạng mục cập nhật tài liệu v3.0 | Đang ở Tuần 12 |
| Tuần 3 | 66 FR, 15 NFR, phân nhóm FR lệch | 70 FR, 8 NFR, phân nhóm FR theo tài liệu FR v3.0 | Khớp số liệu thực tế |
| Tuần 4 | BR-01 → BR-31; UC-34–36 "Viện phí / Xuất thuốc" | BR-01 → BR-33; Thanh toán hóa đơn dịch vụ, Bán thuốc theo đơn (tùy chọn) | Use Case v3.0 |
| Tuần 5 | State machine Đơn thuốc (PRESCRIBED / DISPENSED), Hóa đơn viện phí, 5 sơ đồ | 6 máy trạng thái SM-01 → SM-06; đơn thuốc không còn trạng thái | State Machine v3.0 |
| Tuần 6 | 15 ngoại lệ (EX-01 → EX-15) | 16 ngoại lệ (EX-01 → EX-16) | Bổ sung EX-16 bán trùng |
| Tuần 7 | 23 bảng, 13 enum, `invoice_items` | 25 bảng, 10 enum (+ `LabEvaluation`), 25 khóa ngoại, 2 VIEW, bỏ `invoices` / `invoice_items` | ERD v3.0 |
| Tuần 8 | Liên kết `file:///c:/...` | Liên kết tương đối | Mở được trên mọi máy |
| Tuần 9 | Check-in chung chung | Check-in không cân đo, `VisitCheckedInEvent`, phân công Bác sĩ | Kiến trúc v3.0 |
| Tuần 10 | Chỉ định không gắn hóa đơn | Mỗi dịch vụ sinh 1 hóa đơn dịch vụ khi chỉ định | Hóa đơn riêng cho từng dịch vụ |
| Tuần 11 | Hóa đơn `invoices` tạo khi chốt ca ở billing; `VisitCompletedEvent` từ billing đóng đợt khám | Hóa đơn dịch vụ tạo lúc chỉ định ở `clinical-service`; ca `COMPLETED` trong giao dịch cục bộ; `VisitCompletedEvent` từ clinical sang notification; bán thuốc tùy chọn ở billing-pharmacy | Khớp danh mục sự kiện Kiến trúc mục 5.2 |
| Tuần 12 | Test "hóa đơn chỉ tính tiền xét nghiệm"; hết thuốc khi thanh toán | Hủy dịch vụ kéo theo hóa đơn; công nợ; thiếu kho khi bán thuốc; 16 kịch bản EX | Luồng v3.0 |
| Mục 4 (Gantt) | Tên task chứa dấu `:` ("T1: …", "clinical-service: …") làm sơ đồ không hiển thị | Đổi thành dấu `-`; sơ đồ hiển thị bình thường | Lỗi cú pháp Mermaid |
| Mục 2, Tuần 5 (rà soát 10/11) | "State Machine 5 thực thể" | 6 thực thể (SM-01 → SM-06) | Khớp tài liệu State Machine v3.0 |
| Mục 2, Tuần 3–6, 9–12 (rà soát 11/11) | Hàng đợi sảnh chung; phân công chỉ khi Bác sĩ rảnh; Khóa ưu tiên `AVAILABLE_PRIORITY_CALLBACK`; vắng mặt → tạm hoãn → gọi lại; BR-01 → BR-33 | Hàng đợi riêng từng Bác sĩ; Lab & CĐHA tự vào hàng đợi khi chỉ định; "Gọi số tiếp theo" / "Đẩy lùi 1 bậc"; ca có kết quả lên đầu hàng đợi Bác sĩ; BR-01 → BR-34 | Khớp yêu cầu mới về hàng đợi (State Machine §2.4, BR-34) |
| Đầu tài liệu, Mục 2, Tuần 4, 5, 7, 13, Gantt (cập nhật 17/11) | Hiện tại 10/11 (Tuần 12); BR-01 → BR-34; Q1 → Q5; 6 State Machine; 25 bảng, 10 enum; Tuần 13 chỉ tổng duyệt | Hiện tại 17/11 (Tuần 13), Tuần 12 "ĐÃ XONG"; BR-01 → BR-36; Q1 → Q6; 7 State Machine (thêm SM-07 phiếu xếp hàng); 27 bảng, 12 enum; Tuần 13 thêm hạng mục cập nhật tài liệu & mã nguồn theo góp ý GVHD lần 2 | Góp ý GVHD: tách quy trình thanh toán khỏi quy trình khám, tách dữ liệu hàng đợi khỏi hồ sơ khám |
| Đầu tài liệu, Mục 2, Tuần 6, 7, 13, Gantt (cập nhật 18/11) | Hiện tại 17/11; phiên bản 3.0; 27 bảng, 16 ngoại lệ | Hiện tại 18/11; phiên bản 4.0; thêm mục "Ngày 18/11" (tài liệu v4.0: 52 bảng, 20 ngoại lệ, Redis, Outbox, reporting-service) và dòng Gantt `t13_v4`; ghi chú cập nhật mã nguồn và Chương 3 sau khi GVHD xác nhận | Nhận xét chi tiết của GVHD ngày 18/11 |
| Đầu tài liệu, Mục 1.1, Mục 2, Tuần 9 → 13, Gantt (cập nhật 30/11) | Kiến thức backend phân tán dồn cho Khởi; v4.0 chỉ ghi "cập nhật mã nguồn sau khi GVHD xác nhận" | Hiển nhận Outbox + consumer idempotent, hàng đợi Redis, tranh chấp đồng thời, Circuit Breaker, EX-17 → EX-20, `reporting-service`; Khởi giữ Docker, Eureka, Gateway + JWT, `auth-service`, RabbitMQ, Feign client, WebSocket, Lab / CĐHA; thêm mục và section Gantt "Nâng mã nguồn v4.0 (20/11 – 22/11)" | Cân bằng khối lượng kiến thức backend giữa hai thành viên |
