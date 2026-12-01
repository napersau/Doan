# 04. `common-library`: phần Khởi viết

Phụ trách: Khởi (Task 1.3.1 → 1.3.4: lớp phản hồi, mã lỗi, bảo mật header, Feign interceptor / error decoder, sự kiện + `EventRouting` + `RabbitCommonConfig`). Hiển viết 1.3.5 (Outbox, consumer idempotent, `NamedLockService`, Circuit Breaker).
Phần Feign và RabbitMQ của thư viện được giải thích riêng ở [06](06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md); file này nói về **hợp đồng phản hồi, xử lý lỗi, bảo mật header** và **cách thư viện chung được nạp vào 8 service khác nhau**.

---

## 1. Vì sao cần thư viện dùng chung

7 service Spring cùng phải: trả JSON cùng khuôn, cùng bảng mã lỗi, cùng cách đọc danh tính từ Gateway, cùng định nghĩa sự kiện. Chép tay vào từng service thì sớm muộn sẽ lệch (một service trả `error_code`, service khác `errorCode`; một bên đặt routing key `visit.checkedin`, bên kia `visit.checked_in` → sự kiện đi lạc). Thư viện chung là **một nguồn sự thật** cho các hợp đồng đó.

Bẫy của microservice: thư viện chung tạo **khớp nối lúc biên dịch** giữa các service. Nhóm giữ nó chỉ chứa hợp đồng và hạ tầng, **không chứa logic nghiệp vụ**.

---

## 2. Hợp đồng phản hồi `ApiResponse<T>`

[ApiResponse.java#L19-L59](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/dto/ApiResponse.java#L19-L59)

```json
{ "status": 409, "errorCode": "BILL_1403", "message": "Hóa đơn này đã được thanh toán trước đó", "timestamp": "2026-11-22T03:15:00Z" }
{ "status": 200, "message": "Đăng nhập thành công", "data": { ... }, "timestamp": "..." }
```

- `@JsonInclude(NON_NULL)`: thành công thì không có `errorCode`, lỗi thì không có `data`.
- `success(...)` [L27-L37](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/dto/ApiResponse.java#L27-L37), `created(...)` [L40-L46](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/dto/ApiResponse.java#L40-L46) (controller phải trả kèm `ResponseEntity.status(CREATED)`), `error(...)` [L48-L58](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/dto/ApiResponse.java#L48-L58).
- `PageResponse<T>` cho danh sách phân trang.

**Vai trò trong microservice:** vì mọi service trả cùng khuôn, `CustomFeignErrorDecoder` ở bên gọi đọc được `errorCode` của bên bị gọi và ném lại đúng lỗi nghiệp vụ (xem [06 §3.3](06_GIAO_TIEP_RABBITMQ_VA_FEIGN.md)).

## 3. Bảng mã lỗi `ErrorCode` và `AppException`

- [ErrorCode.java](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/ErrorCode.java): mỗi mã gồm `code`, thông điệp tiếng Việt, `HttpStatus`. Nhóm theo tiền tố: `SYS_10xx` ([L15-L23](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/ErrorCode.java#L15-L23)), `AUTH_11xx` ([L26-L40](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/ErrorCode.java#L26-L40)), `APPT_12xx`, `CLIN_13xx`, `BILL_14xx` / `PHARM_14xx`. Quy tắc: mã mới thêm cuối nhóm, không đánh số lại (FE và test dựa vào mã).
- `fromCode(String)` [L121](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/ErrorCode.java#L121): tra ngược mã → enum, dùng trong error decoder.
- [AppException.java#L6-L19](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/AppException.java#L6-L19): `RuntimeException` mang `ErrorCode`; nghiệp vụ chỉ cần `throw new AppException(ErrorCode.X)`.

Các mã Khởi hay phải giải thích:

| Mã | HTTP | Khi nào |
|---|---|---|
| `SYS_1001` | 400 | Validate DTO sai |
| `SYS_1002` | 401 | Thiếu / sai / hết hạn token (Gateway trả) |
| `SYS_1003` | 403 | Sai vai trò (`@PreAuthorize`) |
| `SYS_1004` | 503 | Service phụ thuộc không phản hồi / mạch mở |
| `SYS_1005` | 409 | Xung đột cập nhật (`@Version`, deadlock) |
| `AUTH_1103` | 401 | Sai tên đăng nhập hoặc mật khẩu |
| `AUTH_1105` | 401 | Refresh Token đã thu hồi bị dùng lại |
| `AUTH_1107` | 401 | Tài khoản khóa / ngừng |
| `AUTH_1108` | 400 | Tạo Bác sĩ thiếu hồ sơ chuyên môn |
| `AUTH_1112` | 429 | Sai mật khẩu 5 lần |
| `CLIN_1306` | 409 | Thú cưng đang có đợt khám mở |
| `CLIN_1316` | 409 | Bác sĩ được chọn đã bị khóa |
| `CLIN_1323` | 400 | Chưa có khoảng tham chiếu cho loài |
| `CLIN_1324` | 400 | Tệp ảnh sai định dạng / quá 20 MB |

## 4. Bộ bắt lỗi tập trung

[GlobalExceptionHandler.java](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java) (`@RestControllerAdvice`, thứ tự thấp nhất):

| Ngoại lệ | Kết quả | Dòng |
|---|---|---|
| `AppException` | HTTP + mã theo `ErrorCode` | [L37-L42](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java#L37-L42) |
| `AccessDeniedException` (`@PreAuthorize`) | 403 `SYS_1003` | [L45-L48](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java#L45-L48) |
| `MethodArgumentNotValidException` (`@Valid`) | 400 `SYS_1001`, `data` = map trường → lỗi | [L51-L60](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java#L51-L60) |
| JSON sai, thiếu tham số, sai kiểu | 400 `SYS_1001` | [L63-L86](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java#L63-L86) |
| Tệp vượt `max-file-size` | 400 `CLIN_1324` | [L88-L91](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java#L88-L91) |
| Còn lại | 500 `SYS_1000`, log stacktrace ở server, ẩn với client | [L106-L111](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/GlobalExceptionHandler.java#L106-L111) |

[FeignExceptionHandler.java#L19-L32](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/exception/FeignExceptionHandler.java#L19-L32) (thứ tự cao nhất, chỉ nạp khi có Feign): lỗi kết nối / timeout thô của Feign → 503 `SYS_1004`.

## 5. Bảo mật ở service con

### 5.1. `CommonSecurityConfig`

[CommonSecurityConfig.java#L31-L72](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/CommonSecurityConfig.java#L31-L72):
- Tắt CSRF, form login, HTTP Basic, session (`STATELESS`): API dùng token, không cookie phiên.
- Đường dẫn mở sẵn ([L39-L47](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/CommonSecurityConfig.java#L39-L47)): `/actuator/health/**`, swagger, `/error`, **`/internal/**`** (consumer RabbitMQ / scheduler gọi Feign không có header người dùng); từng service thêm đường dẫn riêng qua `vetclinic.security.public-paths` ([VetclinicSecurityProperties](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/VetclinicSecurityProperties.java)), ví dụ auth mở `login/refresh/logout/register` ([auth application.yml#L56-L62](../vetclinic-backend/auth-service/src/main/resources/application.yml#L56-L62)).
- Chưa đăng nhập → 401 `SYS_1002`, sai quyền → 403 `SYS_1003` bằng JSON `ApiResponse` ([L65-L69](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/CommonSecurityConfig.java#L65-L69)).
- `addFilterBefore(new HeaderAuthenticationFilter(), ...)` ([L70](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/CommonSecurityConfig.java#L70)).

### 5.2. `HeaderAuthenticationFilter`

[HeaderAuthenticationFilter.java#L25-L58](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L25-L58):
1. Đọc `X-User-Id`, `X-User-Roles`.
2. `X-User-Id` phải là UUID hợp lệ ([L50-L57](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L50-L57)), nếu không coi như chưa đăng nhập.
3. Tách danh sách vai trò bằng dấu phẩy, mỗi vai trò thành `ROLE_<mã>` ([L36-L40](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L36-L40)). Gateway gửi mã **không tiền tố**, filter thêm `ROLE_` **đúng một lần**; `hasRole('ADMIN')` của Spring tìm `ROLE_ADMIN`.
4. Nạp `UsernamePasswordAuthenticationToken(principal = userId)` vào `SecurityContextHolder`.

Cố ý **không** đánh dấu `@Component` (chú thích [L21-L22](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/HeaderAuthenticationFilter.java#L21-L22)): Spring Boot tự đăng ký mọi bean `Filter` vào chuỗi servlet, cộng thêm lần trong SecurityFilterChain = chạy hai lần.

### 5.3. `SecurityUtils` và `RoleCode`

- [SecurityUtils.getCurrentUserId#L21-L31](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/SecurityUtils.java#L21-L31) trả `UUID` của người đang đăng nhập (dùng ghi `changed_by_user_id`, `receptionist_id`, `performed_by`...).
- [getCurrentRoles#L34-L47](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/SecurityUtils.java#L34-L47): một người có thể nhiều vai trò (v4.0); `getCurrentRole()` lấy vai trò "chính" theo thứ tự khai báo của [RoleCode](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/security/RoleCode.java#L6-L13) (ADMIN trước).

## 6. Bẫy khi nạp thư viện chung vào service khác loại (Quyết định kỹ thuật số 1)

Mọi service đều `scanBasePackages = "com.vetclinic"` ⇒ **mọi `@Component` / `@Configuration` trong `common-library` được quét ở mọi service**, kể cả:
- `api-gateway`: WebFlux, **không có** servlet API, không JPA, không Feign.
- `notification-service`: không JPA.
- `service-registry`: không phụ thuộc thư viện (loại hẳn).

Cách xử lý:

| Bean | Điều kiện | Lý do |
|---|---|---|
| `GlobalExceptionHandler`, `CommonSecurityConfig` | `@ConditionalOnWebApplication(type = SERVLET)` | Gateway WebFlux không có `HttpServletResponse` → sập lúc khởi động |
| `CommonSecurityConfig` | thêm `@ConditionalOnClass(SecurityFilterChain)` | Service không có Spring Security |
| `FeignExceptionHandler`, `CommonFeignConfig` | `@ConditionalOnClass(name = "feign.Feign")` | billing / reporting không cần Feign |
| `RabbitCommonConfig`, `DomainEventRabbitPublisher` | `@ConditionalOnClass(RabbitTemplate)` | Gateway không có RabbitMQ |
| `InternalOutboxController` (Hiển) | `@ConditionalOnClass` kiểu Spring Data | notification không có JPA |

Đồng thời dependency web / security / feign / amqp trong `common-library/pom.xml` khai `optional`: thư viện biên dịch được nhưng **không kéo** các thư viện đó vào service không cần.

## 7. Tự kiểm tra

1. Nếu bỏ `@ConditionalOnWebApplication(SERVLET)` khỏi `GlobalExceptionHandler`, service nào sập và vì sao?
2. Vì sao `HeaderAuthenticationFilter` không phải là bean?
3. Header `X-User-Roles: VETERINARIAN,ADMIN` sinh ra những quyền nào trong SecurityContext?
4. Vì sao mọi service phải trả cùng khuôn `ApiResponse`, liên quan gì tới Feign?
