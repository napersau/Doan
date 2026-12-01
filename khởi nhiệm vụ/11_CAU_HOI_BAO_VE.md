# 11. Câu hỏi bảo vệ cho phần của Khởi

Cách dùng: che phần trả lời, tự nói thành tiếng trong 30–60 giây, rồi so. Câu trả lời mẫu cố ý ngắn; khi nói thì thêm **một ví dụ trong dự án** và **một link code** (đã ghi sẵn).
Mức: ★ cơ bản (chắc chắn bị hỏi), ★★ hiểu sâu, ★★★ phản biện / bẫy.

---

## A. Kiến trúc microservice

**A1 ★ Microservice là gì, khác monolith ở đâu?**
Nhiều service nhỏ, mỗi service một năng lực nghiệp vụ, tiến trình riêng, CSDL riêng, triển khai độc lập, giao tiếp qua mạng. Monolith là một khối triển khai chung một CSDL. Được: triển khai / scale / cô lập lỗi từng phần. Mất: phức tạp vận hành, dữ liệu phân tán, lỗi mạng. → [01 §A1](01_KIEN_THUC_MICROSERVICE_DA_AP_DUNG.md)

**A2 ★ Hệ thống chia thành những service nào, căn cứ chia?**
2 hạ tầng (Eureka, Gateway) + 6 nghiệp vụ (auth, appointment, clinical, billing-pharmacy, notification, reporting). Căn cứ: năng lực nghiệp vụ và **ranh giới nhất quán dữ liệu** – tiền + trạng thái ca khám chung clinical, tiền thuốc + kho chung billing, nên không cần giao dịch phân tán.

**A3 ★★ Phòng khám nhỏ, dùng microservice có quá tay không?**
Thừa nhận: với tải hiện tại monolith là đủ. Nhóm chọn microservice có chủ đích để áp dụng các kỹ thuật phân tán (Gateway, discovery, sự kiện, outbox, CQRS), và giữ thiết kế thực dụng: một container MySQL nhiều CSDL logic, Docker Compose thay Kubernetes, không Saga.

**A4 ★ Database per service là gì? Một container MySQL thì có vi phạm không?**
Mỗi service sở hữu lược đồ của mình, không service nào kết nối CSDL của service khác. Ranh giới là quyền sở hữu dữ liệu, không phải số máy chủ; tách container chỉ là đổi `DB_HOST`.

**A5 ★★ Không JOIN được giữa các service thì hiển thị tên Bác sĩ trong danh sách ca khám bằng cách nào?**
Cột snapshot `doctor_name_snapshot` chụp lúc phân công; tên đổi thì auth phát `UserProfileUpdatedEvent` ([UserEventPublisher#L40-L45](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/UserEventPublisher.java#L40-L45)), clinical cập nhật. Danh sách không gọi auth → auth sập danh sách vẫn chạy (NFR-10).

**A6 ★★★ Eventual consistency có làm sai nghiệp vụ không? Cho ví dụ.**
Sau check-in, lịch hẹn chuyển `CHECKED_IN` chậm dưới 1 giây. Không sai vì không quyết định nào dựa vào khoảng trễ đó: chống check-in trùng nằm ngay trong clinical (`existsByAppointmentId` + khóa theo thú cưng). Những gì cần đúng tuyệt đối (tiền, kho, trạng thái ca) nằm trong một giao dịch cục bộ.

**A7 ★★★ Vì sao không dùng Saga?**
Saga dùng khi một nghiệp vụ phải ghi nhiều service và có bước bù trừ. Nhóm thiết kế để mọi nghiệp vụ tiền / kho nằm trọn một service; phần liên service chỉ là "báo tin" không cần hoàn tác.

## B. Service Discovery, Gateway

**B1 ★ Eureka dùng để làm gì? Không có thì sao?**
Danh bạ động: service đăng ký tên + địa chỉ, gửi heartbeat; bên gọi hỏi theo tên (`lb://auth-service`). Không có thì phải ghi cứng địa chỉ, scale hay đổi IP phải sửa cấu hình.

**B2 ★★ Docker đã có DNS theo tên container, sao còn Eureka?**
DNS Docker không biết instance nào sống, không cân bằng tải theo instance, không gắn với health. Eureka có heartbeat, gỡ instance chết, LoadBalancer phía client chọn instance.

**B3 ★★ Vì sao tắt `use-read-only-response-cache` và self-preservation?**
Cache chỉ đọc làm mới 30 giây → service mới lên bị Gateway thấy chậm, request đầu lỗi "No servers available". Self-preservation giữ instance chết khi mất nhiều heartbeat; môi trường demo ít instance nên tắt để gỡ nhanh. ([02 §4](02_HA_TANG_DOCKER_EUREKA.md))

**B4 ★ API Gateway làm những gì trong hệ thống?**
Cổng vào duy nhất (8080); định tuyến theo tiền tố URI tới `lb://<service>`; xác thực JWT tập trung; xóa header giả mạo; CORS tập trung; không định tuyến `/internal/**`; proxy WebSocket.

**B5 ★ Gateway xác thực thế nào? Có gọi auth-service không?**
Không gọi. Kiểm chữ ký HS256 bằng `JWT_SECRET` dùng chung và hạn `exp` ([JwtValidator#L28-L39](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtValidator.java#L28-L39)), lấy `userId`, `roles` gắn thành `X-User-Id`, `X-User-Roles` ([JwtAuthenticationFilter#L52-L81](../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L52-L81)).

**B6 ★★ Kẻ tấn công tự gửi header `X-User-Roles: ADMIN` thì sao?**
Gateway luôn xóa hai header này ở dòng đầu filter, kể cả với đường dẫn công khai, rồi mới gắn lại từ JWT. Service con không mở cổng ra ngoài nên không vòng qua Gateway được.

**B7 ★★ Vì sao thiếu token trả 401 chứ không 403?**
401 = chưa xác thực / token hết hạn → FE tự gọi `/auth/refresh`. 403 = đã xác thực nhưng sai vai trò, do service con trả qua `@PreAuthorize`.

**B8 ★★ Gateway là điểm lỗi đơn (single point of failure)?**
Đúng trong bản demo (1 instance). Gateway stateless nên chạy nhiều bản sau load balancer / DNS được; JWT không cần session dính.

**B9 ★★★ `/internal/**` được bảo vệ thế nào? Service con lại `permitAll` đường dẫn này?**
Bảo vệ bằng mạng: Gateway không có route nên từ ngoài không tới được (404), cổng service không publish. Bên trong mạng Docker thì tin nhau. Hướng nâng cấp: mTLS hoặc token service-to-service.

## C. JWT, auth-service

**C1 ★ Access Token và Refresh Token khác nhau thế nào? TTL?**
Access: JWT tự chứa, 30 phút, không lưu server, gửi mỗi request. Refresh: chuỗi ngẫu nhiên, 7 ngày, lưu **băm** ở `refresh_tokens`, chỉ dùng để lấy cặp mới, thu hồi được.

**C2 ★ Trong JWT có những gì? Có thông tin nhạy cảm không?**
`sub`/`userId` (UUID), `roles` (danh sách), `username`, `fullName`, `roomNumber`, `iat`, `exp`, `jti`. Payload chỉ Base64, ai cũng đọc được → không chứa mật khẩu hay dữ liệu nhạy cảm; chữ ký chỉ chống **sửa**, không chống **đọc**.

**C3 ★★ Token Rotation và phát hiện dùng lại hoạt động thế nào?**
Mỗi lần refresh: thu hồi token cũ bằng `UPDATE ... WHERE id = ? AND revoked = false`, cấp token mới. Token đã thu hồi bị đem dùng lại → nghi bị đánh cắp → thu hồi mọi token của người đó, trả `AUTH_1105`. ([AuthServiceImpl.refresh#L94-L131](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/service/impl/AuthServiceImpl.java#L94-L131))

**C4 ★★★ Vì sao `@Transactional(noRollbackFor = AppException.class)` ở `refresh`?**
Nhánh phát hiện đánh cắp vừa ghi "thu hồi toàn bộ" vừa ném lỗi. Mặc định ném `RuntimeException` là rollback → mất việc thu hồi, kẻ trộm còn dùng được. `noRollbackFor` giữ lại thay đổi.

**C5 ★★★ Hai request refresh đồng thời cùng token thì sao?**
Cả hai đọc thấy `revoked = 0`. `UPDATE ... WHERE revoked = false` chạy tuần tự trên dòng: một bên được 1 dòng → cấp token mới; bên kia 0 dòng → coi là dùng lại → thu hồi hết. Vì vậy FE phải xếp hàng các lời gọi refresh.

**C6 ★★ Vì sao lưu SHA-256 của Refresh Token mà không BCrypt?**
Token là UUID ngẫu nhiên ~122 bit, không đoán được nên không cần hàm chậm; cần tra cứu theo giá trị băm (BCrypt có muối ngẫu nhiên, không tra theo băm được).

**C7 ★★ Khóa tài khoản thì người đó bị đá ra ngay không?**
Refresh Token thu hồi ngay; Access Token còn sống tối đa 30 phút (bản chất stateless). Giảm thiểu: TTL ngắn, `/auth/me` kiểm lại trạng thái. Muốn thu hồi tức thì phải có danh sách đen token (Redis) ở Gateway – hướng phát triển.

**C8 ★★ Chống dò mật khẩu và dò tài khoản thế nào?**
5 lần sai / 15 phút → `AUTH_1112` (Caffeine trong bộ nhớ); cùng thông báo cho sai tên / sai mật khẩu; username không tồn tại vẫn chạy BCrypt với hash giả để thời gian phản hồi như nhau; kiểm trạng thái khóa **sau** mật khẩu.

**C9 ★★ Vì sao kiểm tra mật khẩu theo byte, giới hạn 72?**
BCrypt chỉ dùng 72 byte đầu; tiếng Việt có dấu 1 ký tự = 2–3 byte UTF-8 nên đếm ký tự là sai. Spring Security 7 ném lỗi với mật khẩu > 72 byte.

**C10 ★★ Vì sao tách `users` ra 5 bảng hồ sơ?**
Góp ý GVHD: tách thông tin đăng nhập khỏi hồ sơ; mỗi loại người dùng có cột riêng với ràng buộc riêng (chứng chỉ hành nghề bắt buộc với Bác sĩ, mã khách hàng với chủ nuôi), tránh bảng to nhiều cột `NULL`.

**C11 ★★★ Deadlock khi đăng nhập đồng thời là gì, sửa sao?**
`INSERT refresh_tokens` lấy khóa chia sẻ trên dòng `users` (khóa ngoại), sau đó `UPDATE users.last_login_at` cần khóa độc quyền → hai giao dịch chờ nhau. Sửa: `UPDATE last_login_at` chạy **đầu** giao dịch ([UserRepository#L53-L61](../vetclinic-backend/auth-service/src/main/java/com/vetclinic/auth/repository/UserRepository.java#L53-L61)).

**C12 ★★ Khóa Bác sĩ thì các service khác biết bằng cách nào?**
Cùng giao dịch đổi trạng thái, ghi `UserStatusChangedEvent` vào outbox; relay gửi `user.status_changed`; clinical gỡ phân công ca chờ, notification báo Lễ tân; số Bác sĩ ACTIVE giảm → sức chứa khung giờ giảm.

## D. RabbitMQ

**D1 ★ Exchange, queue, binding, routing key là gì?**
Producer gửi vào exchange kèm routing key; exchange chuyển tới các queue có binding khớp; consumer đọc queue.

**D2 ★ Vì sao dùng topic exchange, mỗi consumer một queue?**
Một sự kiện nhiều service cần nhận (`visit.checked_in` tới 4 service). Mỗi service queue riêng thì ai cũng nhận bản sao; dùng chung một queue thì RabbitMQ chia tin cho một trong số đó (competing consumers).

**D3 ★★ DLQ là gì, cấu hình thế nào?**
Queue chứa tin xử lý thất bại hết lượt. Queue chính có `x-dead-letter-exchange = clinic.events.dlx`, `x-dead-letter-routing-key = <tên queue>`; `default-requeue-rejected: false` để tin bị reject đi sang DLX thay vì quay lại queue vô hạn. ([RabbitCommonConfig#L46-L55](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/RabbitCommonConfig.java#L46-L55))

**D4 ★★ Retry bao nhiêu lần?**
`max-attempts: 3`, `initial-interval: 1s`, `multiplier: 2`: chạy 3 lần (chờ 1 s rồi 2 s), vẫn lỗi thì vào DLQ. (Tài liệu ghi 1 s / 2 s / 4 s – nói đúng như code.)

**D5 ★★ RabbitMQ đảm bảo giao bao nhiêu lần? Hệ quả?**
At-least-once: có thể trùng. Consumer phải idempotent: service có CSDL dùng `processed_events` cùng giao dịch (Hiển); notification dùng `ProcessedEvents` trong bộ nhớ theo khóa (sự kiện, kênh) (Khởi).

**D6 ★★★ RabbitMQ sập lúc Lễ tân check-in thì sao?**
Check-in vẫn thành công: chỉ ghi MySQL (gồm dòng `outbox_events`). Relay thử lại có lùi dần; RabbitMQ lên lại thì sự kiện được gửi, lịch hẹn chuyển `CHECKED_IN` muộn hơn. Đã kiểm chứng trong `e2e/v4_resilience`.

**D7 ★★★ Vì sao không gửi RabbitMQ trực tiếp trong service?**
Gửi trước commit mà rollback → sự kiện "ma"; gửi sau commit mà broker sập → mất sự kiện. Outbox ghi sự kiện cùng giao dịch nghiệp vụ rồi gửi sau (dual-write problem). Ngoại lệ D9: 2 sự kiện thông báo gọi số gửi thẳng sau commit vì mất không sai dữ liệu.

**D8 ★★ Đổi cấu trúc một sự kiện đang chạy thì làm sao không vỡ?**
Chỉ thêm trường, trường mới cho phép `null`, giữ constructor cũ ([VisitCheckedInEvent#L30-L34](../vetclinic-backend/common-library/src/main/java/com/vetclinic/common/event/VisitCheckedInEvent.java#L30-L34)); không đổi tên / xóa trường đang dùng.

## E. OpenFeign

**E1 ★ Feign dùng ở đâu, quy tắc gì?**
Chỉ đọc, gọi `/internal/**`, ngoài `@Transactional`, timeout 2 giây, có Circuit Breaker. Ví dụ: clinical hỏi auth "Bác sĩ còn ACTIVE?", hỏi appointment "lịch có CONFIRMED?".

**E2 ★★ Vì sao Feign không được nằm trong `@Transactional`?**
Giữ kết nối CSDL (và khóa dòng) trong lúc chờ mạng tới 2 giây; nhiều request cùng lúc làm cạn pool Hikari, giữ khóa lâu gây chờ dây chuyền.

**E3 ★★ Lỗi 404 từ auth đi về clinical thế nào?**
`CustomFeignErrorDecoder` đọc body `ApiResponse`, lấy `errorCode` `AUTH_1101`, ném `AppException(USER_NOT_FOUND)`; clinical trả đúng 404 cho FE thay vì 500.

**E4 ★★ Header người dùng được chuyển qua Feign thế nào? Consumer RabbitMQ thì sao?**
`FeignClientInterceptor` chép `X-User-*` của request hiện tại. Consumer / scheduler không có request nên không có header → luôn gọi `/internal/**` (không yêu cầu header).

**E5 ★★★ auth-service sập thì những chức năng nào chết?**
Đăng nhập, refresh; đặt lịch (cần đếm Bác sĩ, không fallback → `SYS_1004`); check-in có chọn Bác sĩ / phân công (kiểm lúc ghi); bảng điều phối. Vẫn chạy: người đã có Access Token dùng các danh sách ca khám, lịch hẹn (snapshot), nhập kết quả XN, thu tiền; notification gửi bản rút gọn. Circuit Breaker mở sau ≥ 50% lỗi trong 20 lời gọi → trả 503 ngay.

## F. WebSocket, notification

**F1 ★ Vì sao dùng WebSocket thay vì FE hỏi định kỳ (polling)?**
Server chủ động đẩy ngay khi có sự kiện (gọi số, có kết quả), không tốn request rỗng mỗi vài giây.

**F2 ★★ Xác thực WebSocket thế nào?**
Gateway cho `/ws/**` đi qua; JWT nằm trong header của frame STOMP `CONNECT`, `StompAuthChannelInterceptor` kiểm chữ ký; `SUBSCRIBE` chỉ kênh riêng và kênh vai trò của mình; cấm `SEND`. Không đặt token trên URL vì URL bị ghi log.

**F3 ★★ notification-service không có CSDL, chống gửi trùng thế nào? Hạn chế?**
`ProcessedEvents` giữ 5000 khóa gần nhất trong bộ nhớ, đánh dấu sau khi làm xong. Hạn chế: khởi động lại mất bộ nhớ → có thể gửi trùng một lần; chấp nhận vì không sửa dữ liệu nghiệp vụ.

**F4 ★★ SMTP lỗi thì sao?**
`EmailService` ném lỗi → RabbitMQ thử lại 3 lần → DLQ. Phần đẩy WebSocket đã đánh dấu xong nên không gửi trùng.

## G. Docker

**G1 ★ Chạy cả hệ thống thế nào?**
`docker compose up -d --build`: 13 container; MySQL tự nạp `schema_init.sql` + seed; Gateway khởi động sau cùng; chỉ mở 8080 và 3000.

**G2 ★★ Healthcheck và `depends_on` để làm gì? Vì sao MySQL đếm bảng `pets`?**
Đảm bảo thứ tự: service chỉ lên khi MySQL / RabbitMQ / Eureka sẵn sàng thật. `mysqladmin ping` trả lời sớm lúc script init còn chạy → đếm dữ liệu seed cuối cùng mới chắc.

**G3 ★★ Dockerfile có gì đặc biệt?**
Một file cho mọi module (`--build-arg MODULE`), multi-stage (Maven JDK build → JRE chạy), cache `.m2`, user không phải root, heap theo `mem_limit` (`MaxRAMPercentage=75`), JVM UTC.

**G4 ★★ Ảnh CĐHA lưu ở đâu, container xóa đi có mất không?**
Docker volume `imaging-data` gắn `/app/uploads`; CSDL chỉ lưu `file_key` tương đối. Xóa container không mất; `down -v` thì mất.

## H. Lab, CĐHA

**H1 ★ Kết quả xét nghiệm đánh giá cao / thấp thế nào?**
So `result_value` với `min/max_value_snapshot` của **loài** thú cưng; nhãn `LOW/NORMAL/HIGH` tính khi trả về ([LabEvaluation#L16-L24](../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/constant/LabEvaluation.java#L16-L24)), không lưu cột.

**H2 ★★ Vì sao snapshot khoảng tham chiếu?**
Admin chỉnh khoảng chuẩn về sau thì kết quả cũ vẫn giữ nguyên ý nghĩa như lúc trả khách (tài liệu y khoa không được tự đổi) – BR-24.

**H3 ★★ Chặn tải tệp độc hại thế nào?**
Danh sách Content-Type cho phép + kiểm **magic bytes** khớp loại khai báo + ≤ 20 MB + tên tệp do server sinh (UUIDv7) + chuẩn hóa đường dẫn chống path traversal + header `nosniff` khi trả.

**H4 ★★ Lưu tệp lỗi giữa chừng hoặc ghi CSDL lỗi thì sao?**
Kiểm tra mọi tệp trước khi ghi; ghi tệp xong mới mở giao dịch; lỗi thì xóa mọi tệp đã ghi rồi ném lại lỗi → không có tệp mồ côi, không có dòng CSDL trỏ tới tệp không tồn tại.

**H5 ★★★ Thẻ `<img>` không gửi được JWT, bảo vệ ảnh thế nào?**
URL ký tạm: xin URL qua API có JWT (kiểm quyền, chủ nuôi chỉ ảnh của mình) → server trả `/files/...?exp=&sig=HMAC`; tải ảnh chỉ cần chữ ký đúng và chưa quá 1 giờ. Giống presigned URL của S3.

**H6 ★★★ Hai KTV cùng hoàn tất hai dịch vụ cuối của một ca, có kẹt không?**
Không: giao dịch `READ_COMMITTED` + khóa dòng đợt khám **trước** khi đếm dịch vụ còn mở; người đến sau chờ khóa rồi đọc dữ liệu mới nhất, thấy hết dịch vụ → chuyển `RESULTS_READY` đúng một lần. (Khóa là phần Hiển, code Lab / CĐHA của Khởi gọi vào.)

## I. Câu hỏi bẫy về phạm vi

| Câu hỏi | Trả lời đúng |
|---|---|
| "Có Rate Limiting ở Gateway không?" | **Không có trong code**, đã bỏ khỏi tài liệu ngày 22/11. Chỉ có khóa 15 phút sau 5 lần đăng nhập sai. |
| "Có gửi SMS không?" | Không, chỉ ứng dụng và email (ngoài phạm vi). |
| "Có Config Server / Kubernetes / tracing phân tán?" | Không; nêu là hướng phát triển. |
| "Phần nào không phải của em?" | Outbox + relay, consumer `processed_events`, hàng đợi Redis + Lua, khóa đồng thời, Circuit Breaker, reporting, khám 2 giai đoạn, hóa đơn dịch vụ, thuốc (Hiển); toàn bộ giao diện (Linh). Vẫn phải giải thích được chỗ code của mình gọi vào các phần đó. |
| "Tài liệu ghi frontend Vite / TypeScript / Axios?" | Mã thật dùng Create React App + `fetch`; tài liệu ghi Vite là lỗi thời (đã liệt kê ở danh sách sửa tài liệu). |
