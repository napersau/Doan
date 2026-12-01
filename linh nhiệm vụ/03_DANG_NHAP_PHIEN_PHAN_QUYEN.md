# 03. Đăng nhập, phiên làm việc và phân quyền trên giao diện

Các file: [LoginPage.js](../fe/src/pages/Auth/LoginPage.js), [AuthContext.js](../fe/src/contexts/AuthContext.js), [session.js](../fe/src/api/session.js), [client.js](../fe/src/api/client.js), [normalize.js](../fe/src/api/normalize.js), [RequireAuth.js](../fe/src/components/auth/RequireAuth.js), [RequireRole.js](../fe/src/components/auth/RequireRole.js), [accessPolicy.js](../fe/src/constants/accessPolicy.js).

---

## 1. Luồng đăng nhập từng bước

```
Người dùng gõ tên + mật khẩu, tick "Ghi nhớ" → bấm Đăng nhập
  LoginPage.handleSubmit                                     LoginPage.js L18-L36
    → useAuth().login(username, password, remember)          AuthContext.js L28-L36
        → authApi.login  = request('/api/v1/auth/login', { method:'POST', auth:false })   endpoints.js L12
             fetch POST http://localhost:8080/api/v1/auth/login
             Gateway: đường dẫn công khai, không kiểm JWT → auth-service kiểm BCrypt, ghi refresh_tokens
             ← { accessToken, refreshToken, tokenType, expiresIn, user: {id, username, fullName, roles[], roomNumber...} }
        → setSession({accessToken, refreshToken, user}, remember)   session.js L20-L26
             remember ? localStorage : sessionStorage   (xóa bản ở nơi còn lại)
        → setUser(normalizeUser(user))                        normalize.js L3-L7  (id thành chuỗi, roles là mảng)
    → chọn trang đích (mục 2) → navigate(...)
  NotificationProvider thấy userId mới → mở WebSocket       (file 05)
```

| Bước | Dòng | Ghi chú |
|---|---|---|
| Gửi | [AuthContext#L30](../fe/src/contexts/AuthContext.js#L30) | `auth: false`: không gắn token, **không tự refresh** khi 401 (sai mật khẩu cũng là 401) |
| Lỗi | [L35](../fe/src/contexts/AuthContext.js#L35) | Trả `{success:false, message}`; trang hiện lỗi dưới ô mật khẩu. Sai mật khẩu: `AUTH_1103`; khóa: `AUTH_1107`; sai 5 lần: `AUTH_1112` (429) |
| Lưu phiên | [session.js#L20-L26](../fe/src/api/session.js#L20-L26) | "Ghi nhớ" → `localStorage` (đóng trình duyệt vẫn còn); không → `sessionStorage` (đóng tab là mất) |
| Chuẩn hóa | [normalize.js#L3-L7](../fe/src/api/normalize.js#L3-L7) | Một người có thể nhiều vai trò (`roles`), dữ liệu cũ chỉ có `role` vẫn chạy |

## 2. Chuyển về đúng trang sau đăng nhập (và chống chuyển hướng độc)

[LoginPage.js#L28-L35](../fe/src/pages/Auth/LoginPage.js#L28-L35):
- Khi bị `RequireAuth` đá về đăng nhập, trang định vào được nhớ trong `location.state.from` ([RequireAuth.js#L9](../fe/src/components/auth/RequireAuth.js#L9)).
- Đăng nhập xong chỉ quay lại trang đó nếu **hợp lệ**: phải bắt đầu bằng `/` nhưng không phải `//` (chặn chuyển sang trang web khác — lỗi *open redirect*), và người dùng phải có vai trò của khu vực đó (Lễ tân không được quay về `/admin/...`).
- Không hợp lệ → trang chủ theo vai trò (`getRoleHome`).

## 3. Phiên được giữ và đồng bộ thế nào

[AuthContext.js](../fe/src/contexts/AuthContext.js):

| Tình huống | Xử lý | Dòng |
|---|---|---|
| Mở lại trình duyệt | `useState` đọc phiên đã lưu → vào thẳng, không đăng nhập lại | [L12](../fe/src/contexts/AuthContext.js#L12) |
| Phiên cũ có thể đã bị khóa / đổi vai trò | Gọi `GET /auth/me` xác nhận lại với máy chủ, cập nhật hồ sơ | [L23-L26](../fe/src/contexts/AuthContext.js#L23-L26) |
| Đăng nhập / đăng xuất ở **tab khác** | Nghe sự kiện `storage` của trình duyệt | [L15-L20](../fe/src/contexts/AuthContext.js#L15-L20) |
| Refresh thất bại (Refresh Token hết hạn / bị thu hồi) | `client.js` xóa phiên + phát sự kiện `vetclinic:session-expired` → context đặt `user = null` → `RequireAuth` đưa về trang đăng nhập | [client.js#L57-L60](../fe/src/api/client.js#L57-L60) |
| Đăng xuất | Xóa phiên cục bộ **trước**, rồi gọi `POST /auth/logout` để backend thu hồi Refresh Token (lỗi mạng cũng không sao) | [L50-L54](../fe/src/contexts/AuthContext.js#L50-L54) |
| Chủ nuôi đăng ký | `POST /auth/register` rồi tự đăng nhập bằng số điện thoại | [L38-L41](../fe/src/contexts/AuthContext.js#L38-L41) |

## 4. Tự làm mới Access Token (trọng tâm)

[client.js#L81-L91](../fe/src/api/client.js#L81-L91) — hàm `request` mà mọi API dùng:

```
1. send(...) gắn Authorization: Bearer <accessToken hiện tại>
2. Trả 401 và đang có refreshToken?
     → token = await refreshAccessToken()       (L84)
     → send lại đúng request đó với token mới    (L85)
3. Lỗi → ném ApiError(code, status, fieldErrors); thành công → trả payload.data
```

[refreshAccessToken#L43-L64](../fe/src/api/client.js#L43-L64) — **single-flight**:

```js
let refreshing = null;                       // Promise refresh đang chạy (nếu có)
export function refreshAccessToken() {
  if (!refreshing) {                         // chỉ request ĐẦU TIÊN tạo lời gọi
    refreshing = fetch('/api/v1/auth/refresh', { body: { refreshToken } })
      .then(... patchSession({accessToken, refreshToken}) ...)   // lưu cặp mới
      .catch(... clearSession(); dispatch SESSION_EXPIRED ...)    // thất bại → về đăng nhập
      .finally(() => { refreshing = null; });
  }
  return refreshing;                         // các request sau CHỜ CHUNG Promise này
}
```

**Vì sao bắt buộc:** backend dùng *Token Rotation* — mỗi Refresh Token dùng **một lần**; gửi lại token đã dùng bị coi là bị đánh cắp → backend thu hồi **mọi** phiên của tài khoản (`AUTH_1105`). Trang điều phối tải 4 API cùng lúc; nếu Access Token vừa hết hạn, cả 4 cùng nhận 401. Không có single-flight → 4 lời gọi refresh cùng token → người dùng bị đá ra. Test: [client.test.js#L46](../fe/src/api/client.test.js#L46) ("nhiều request cùng bị 401 chỉ gọi /refresh một lần").

`patchSession` ([session.js#L29-L36](../fe/src/api/session.js#L29-L36)) ghi token mới **vào đúng nơi cũ** (localStorage hay sessionStorage).

WebSocket cũng dùng chung hàm này: nếu frame `CONNECT` bị từ chối vì token hết hạn → gọi `refreshAccessToken()` rồi nối lại ([stomp.js#L45-L47](../fe/src/api/stomp.js#L45-L47)).

## 5. Phân quyền trên giao diện

- [accessPolicy.js](../fe/src/constants/accessPolicy.js): 6 vai trò khớp `roles.code` backend, nhãn, trang chủ; `rolesOf(user)` ([L24](../fe/src/constants/accessPolicy.js#L24)), `hasAnyRole(user, allowed)` ([L27](../fe/src/constants/accessPolicy.js#L27)).
- [RequireRole.js#L7-L21](../fe/src/components/auth/RequireRole.js#L7-L21): bọc `RequireAuth`; sai vai trò hiện trang "403 Bạn không có quyền truy cập" + nút "Về khu vực của tôi".
- Menu chỉ hiện mục của vai trò ([navigation.js](../fe/src/constants/navigation.js)).

**Ba lớp, nói rõ khi bảo vệ:**

| Lớp | Ở đâu | Chặn gì |
|---|---|---|
| Giao diện | `RequireRole`, menu theo vai trò | Trải nghiệm: không cho thấy thứ không dùng được |
| Gateway | `JwtAuthenticationFilter` | Không token / token sai / hết hạn → **401** |
| Service | `@PreAuthorize("hasRole(...)")` | Sai vai trò → **403**, dù người dùng sửa JS trên trình duyệt |

## 6. Lưu token ở đâu, có an toàn không? (câu hỏi phản biện hay gặp)

- **Đang làm:** `localStorage` / `sessionStorage`. Ưu: đơn giản, không cần cookie, không dính CSRF. Nhược: nếu trang bị chèn mã độc (XSS) thì mã đó đọc được token.
- **Giảm rủi ro đang có:** React tự escape mọi chuỗi khi hiển thị (không dùng `dangerouslySetInnerHTML`); Access Token sống 30 phút; Refresh Token xoay vòng và bị thu hồi khi dùng lại; header `nosniff`, `X-Frame-Options: DENY` ở nginx.
- **Hướng tốt hơn (nói là hướng phát triển):** Refresh Token trong cookie `HttpOnly; Secure; SameSite=Strict` (JS không đọc được), Access Token chỉ giữ trong bộ nhớ; thêm Content-Security-Policy.

## 7. Thử tận tay

1. Đăng nhập `letan_hoa / Admin@123` không tick "Ghi nhớ" → F12 → Application → Session Storage thấy `vetclinic_session`; đóng tab mở lại → phải đăng nhập lại.
2. Đăng nhập Lễ tân, gõ URL `/admin/users` → trang 403.
3. F12 → Network, sửa `accessToken` trong storage thành chuỗi sai, tải lại trang điều phối → thấy nhiều request 401 nhưng **chỉ một** `/auth/refresh`, rồi các request chạy lại thành công.
4. Đăng nhập **có tick "Ghi nhớ"**, mở hai tab; đăng xuất ở tab này → tab kia cũng về trang đăng nhập (sự kiện `storage` chỉ có với `localStorage`; `sessionStorage` vốn riêng từng tab).

## 8. Tự kiểm tra

1. Vì sao `login` gọi với `auth: false`?
2. Hai request cùng nhận 401 thì có mấy lời gọi `/refresh`? Nếu là hai thì hậu quả gì?
3. Lễ tân sửa code để vào được trang Admin thì xem được dữ liệu không? Vì sao?
4. "Ghi nhớ đăng nhập" khác nhau gì về nơi lưu?
5. Open redirect là gì, trang đăng nhập chặn thế nào?
