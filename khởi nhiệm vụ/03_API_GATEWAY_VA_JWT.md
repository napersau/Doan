# 03. API Gateway và xác thực JWT

Phụ trách: Khởi (Tuần 8 dựng, Tuần 12 hoàn thiện bộ lọc JWT; v4.0 đổi `roles` thành danh sách, `userId` thành UUID).
Module: `api-gateway` (Spring Cloud Gateway Server WebFlux, Spring Boot 4.1.1).

---

## 1. Các file

| File | Vai trò |
|---|---|
| [ApiGatewayApplication.java](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/ApiGatewayApplication.java#L11-L18) | `scanBasePackages = "com.vetclinic"` để dùng `ApiResponse`, `ErrorCode` của `common-library`; `@ConfigurationPropertiesScan` nạp `GatewayAuthProperties` |
| [application.yml](../vetclinic-backend/api-gateway/src/main/resources/application.yml) | Route, CORS, danh sách đường dẫn công khai, Eureka |
| [GatewayAuthProperties.java](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/config/GatewayAuthProperties.java#L12-L21) | Đọc `vetclinic.gateway.jwt-secret` và `public-paths`; khóa < 32 byte thì **không cho khởi động** |
| [JwtValidator.java](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtValidator.java#L28-L39) | Kiểm tra chữ ký HS256 + hạn dùng, trả `Optional<Claims>` |
| [JwtAuthenticationFilter.java](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java) | `GlobalFilter` chạy trước mọi route |

---

## 2. Định tuyến

[application.yml#L12-L40](../vetclinic-backend/api-gateway/src/main/resources/application.yml#L12-L40):

| Route id | Đích | Tiền tố đường dẫn |
|---|---|---|
| `auth-service` | `lb://auth-service` | `/api/v1/auth/**`, `/api/v1/users/**`, `/api/v1/staff/**`, `/api/v1/roles/**` |
| `appointment-service` | `lb://appointment-service` | `/api/v1/appointments/**` |
| `clinical-service` | `lb://clinical-service` | `/api/v1/clinical/**`, `/pets/**`, `/species/**`, `/catalog/**`, `/files/**` |
| `billing-pharmacy-service` | `lb://billing-pharmacy-service` | `/api/v1/billing/**`, `/api/v1/pharmacy/**` |
| `reporting-service` | `lb://reporting-service` | `/api/v1/reports/**` |
| `notification-service` | `lb://notification-service` | `/api/v1/notifications/**` |
| `notification-websocket` | `lb:ws://notification-service` | `/ws/**` (nâng cấp kết nối WebSocket) |

- `lb://` = hỏi Eureka lấy danh sách instance rồi để Spring Cloud LoadBalancer chọn một.
- **Không có route nào cho `/internal/**`**: request `/internal/...` từ ngoài không khớp route nên Gateway trả **404**, không bao giờ tới service. (Tài liệu Task 1.5 viết "403"; e2e [backend_v4.mjs#L313](../e2e/backend_v4.mjs#L313) chấp nhận 403 hoặc 404. Khi trả lời hội đồng, nói "Gateway không định tuyến nên không truy cập được từ ngoài".)
- Route không ghi `StripPrefix`: service con nhận nguyên đường dẫn `/api/v1/...`, nên `@RequestMapping` ở controller phải khớp tiền tố (quy tắc "URI prefix Gateway – Controller – Feign phải khớp").

### CORS chỉ ở Gateway

[application.yml#L41-L51](../vetclinic-backend/api-gateway/src/main/resources/application.yml#L41-L51): `allowed-origin-patterns` lấy từ `CORS_ALLOWED_ORIGINS` (mặc định `http://localhost:3000,http://localhost:5173`), cho phép credentials, cache preflight 1 giờ. Service con **không** cấu hình CORS; nếu cả hai cùng thêm header `Access-Control-Allow-Origin` thì trình duyệt từ chối vì header trùng. `DedupeResponseHeader` ([L42](../vetclinic-backend/api-gateway/src/main/resources/application.yml#L42)) là lưới an toàn thứ hai.

---

## 3. Luồng `JwtAuthenticationFilter.filter()` từng bước

File: [JwtAuthenticationFilter.java](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java)

```
Request từ trình duyệt
   │
   ▼
[1] L54-L59  Xóa X-User-Id và X-User-Roles khỏi request (client không được tự khai danh tính)
   │
   ▼
[2] L61-L63  Là OPTIONS (preflight CORS) hoặc khớp public-paths? ──có──► chuyển tiếp, KHÔNG gắn header
   │ không
   ▼
[3] L65      extractToken (L101-L108): lấy chuỗi sau "Bearer " trong header Authorization
             → jwtValidator.parse (JwtValidator L28-L39): kiểm tra chữ ký HS256 + exp
   │
   ├── không có token / sai chữ ký / hết hạn ──► [5] unauthorized() L110-L117: 401, body ApiResponse SYS_1002
   ▼
[4] L70-L74  Lấy claim userId và roles; rolesOf (L89-L95) nối danh sách thành "VETERINARIAN,ADMIN"
             thiếu userId hoặc roles rỗng ──► 401
   │
   ▼
[6] L76-L80  Gắn X-User-Id = <uuid>, X-User-Roles = "<danh sách>" rồi chuyển tiếp tới route
```

- `getOrder() = -100` ([L84-L86](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L84-L86)): chạy trước các filter định tuyến.
- Bước [1] chạy **cả với đường dẫn công khai**: kẻ tấn công gửi `X-User-Roles: ADMIN` tới `/api/v1/auth/login` thì header cũng bị xóa.
- Danh sách công khai [application.yml#L56-L64](../vetclinic-backend/api-gateway/src/main/resources/application.yml#L56-L64): `login`, `refresh`, `logout`, `register`, `GET /appointments/slots` (khách xem khung giờ trước khi đăng nhập), `/files/**` (ảnh dùng chữ ký riêng), `/ws/**` (JWT kiểm tra trong frame STOMP), `/actuator/health/**`.
- Trả **401** (không phải 403) khi thiếu / sai / hết hạn token: giao diện thấy 401 thì tự gọi `/auth/refresh`; 403 dành cho "đã đăng nhập nhưng sai vai trò" do service con trả.
- Body lỗi dùng chung `ApiResponse.error(ErrorCode.UNAUTHORIZED)` của `common-library`, ghi bằng `JsonMapper` của Jackson 3 (WebFlux không có `GlobalExceptionHandler` servlet).

### Vì sao Gateway không gọi auth-service để kiểm tra token?

Access Token là JWT tự chứa, ký bằng khóa đối xứng `JWT_SECRET` dùng chung ([GatewayAuthProperties](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/config/GatewayAuthProperties.java)). Gateway kiểm tra chữ ký tại chỗ: không thêm một lời gọi mạng cho mỗi request, auth-service sập thì người đã đăng nhập vẫn dùng được hệ thống tới khi token hết hạn.

**Đánh đổi:** không thu hồi được Access Token trước hạn. Khóa tài khoản chỉ có hiệu lực ngay với Refresh Token; Access Token cũ còn sống tối đa 30 phút. Giảm rủi ro bằng: TTL ngắn, một số API tự kiểm tra lại trạng thái (`/auth/me` gọi `AccountRules.assertUsable`: [UserServiceImpl#L81](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/UserServiceImpl.java#L81)).

---

## 4. Toàn cảnh JWT xuyên hệ thống

| Bước | Ở đâu | Code |
|---|---|---|
| Ký token | auth-service | [JwtTokenProvider.generateAccessToken#L33-L53](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/JwtTokenProvider.java#L33-L53) |
| Kiểm tra token REST | Gateway | [JwtValidator.parse#L28-L39](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtValidator.java#L28-L39) |
| Kiểm tra token WebSocket | notification | [JwtTokenVerifier.verify#L39-L61](../vetclinic-backend/notification-service/src/main/java/com/vetclinic/notification/security/JwtTokenVerifier.java#L39-L61) |
| Đọc header, nạp SecurityContext | mọi service servlet | [HeaderAuthenticationFilter#L28-L48](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L28-L48) |
| Phân quyền | controller | `@PreAuthorize("hasRole('...')")` |
| Lấy người dùng hiện tại | service | [SecurityUtils.getCurrentUserId#L21-L31](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/SecurityUtils.java#L21-L31) |
| Chuyển tiếp danh tính khi gọi Feign | mọi service có Feign | [FeignClientInterceptor#L19-L27](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/feign/FeignClientInterceptor.java#L19-L27) |

Tên claim và header là hằng số chung trong [SecurityConstants.java#L9-L22](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/SecurityConstants.java#L9-L22) để ba nơi ký / đọc không lệch nhau.

**Payload JWT mẫu (bs_tien):**
```json
{
  "jti": "…", "sub": "019a9442-d810-7000-8000-000000000002",
  "userId": "019a9442-d810-7000-8000-000000000002",
  "roles": ["VETERINARIAN"], "username": "bs_tien",
  "fullName": "Nguyễn Văn Tiến", "roomNumber": "P101",
  "iat": 1764556800, "exp": 1764558600
}
```

Hai chi tiết đã gặp lỗi thật (CLAUDE.md §6.7):
- `userId` ký dạng **chuỗi**: nếu ký số, `jjwt-gson` đọc lại thành `5.0`.
- `signWith(key, Jwts.SIG.HS256)` ghi rõ thuật toán ([L52](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/security/JwtTokenProvider.java#L52)): khóa 64 byte mà để jjwt tự chọn thì thành HS512.

---

## 5. Thử tận tay

```bash
G=http://localhost:8080
curl -i $G/api/v1/clinical/pet-visits/queue                                   # 401, "errorCode":"SYS_1002"
curl -i -H "X-User-Roles: ADMIN" -H "X-User-Id: 019a9442-d800-7729-87cc-fbb1ceda8817" $G/api/v1/staff   # vẫn 401: header giả bị xóa
curl -i $G/internal/users/active-doctors/count                                # 404: không có route
TOKEN=$(curl -s -X POST $G/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"bs_tien","password":"Admin@123"}' | sed -E 's/.*"accessToken":"([^"]+)".*/\1/')
curl -i $G/api/v1/staff -H "Authorization: Bearer $TOKEN"                     # 403 SYS_1003 (sai vai trò, do auth-service trả)
# Lưu ý: POST /staff với body rỗng sẽ ra 400 chứ không 403, vì @Valid kiểm tra body TRƯỚC khi proxy @PreAuthorize chạy
```
Giải mã payload: dán token vào jwt.io (chỉ dùng token demo).

## 6. Tự kiểm tra

1. Vì sao phải xóa `X-User-*` **trước** khi xét đường dẫn công khai?
2. Nếu một service con lỡ mở cổng 8083 ra ngoài, kẻ tấn công làm được gì?
3. 401 và 403 khác nhau thế nào trong hệ thống này, ai trả mã nào?
4. Đổi `JWT_SECRET` ở Gateway mà quên đổi ở auth-service thì hiện tượng gì?
5. Vì sao `/ws/**` công khai ở Gateway mà vẫn an toàn?
