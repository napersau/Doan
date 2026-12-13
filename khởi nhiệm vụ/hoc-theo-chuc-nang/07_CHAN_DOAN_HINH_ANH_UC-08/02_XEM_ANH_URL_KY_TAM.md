# UC-08 (2/2): Xem ảnh CĐHA bằng **URL ký tạm** (HMAC, hạn 1 giờ) **[Khởi]**

> Vấn đề: ảnh hiển thị bằng thẻ `<img src="...">`, mà **trình duyệt không gắn được header `Authorization`** cho thẻ `img`. Vì vậy `/files/**` không thể bắt buộc JWT.
> Giải pháp (Quy chuẩn 7.5), làm hai bước:
> 1. Xin URL bằng API **có JWT**. Bước này kiểm tra quyền (chủ nuôi chỉ xem ảnh thú cưng của mình).
> 2. Tải ảnh bằng URL **có chữ ký + hạn**, không cần JWT. Sửa một ký tự của URL hoặc quá hạn thì bị từ chối.

## 1. Lời gọi từ FE

```http
GET /api/v1/clinical/imaging-attachments/{attachmentId}/url      Authorization: Bearer <JWT>
→ { "url": "/files/imaging/2026/12/0199...jpg?exp=1765612345&sig=Qm9k...", "expiresAt": "2026-12-13T09:12:25Z" }

GET http://localhost:8080/files/imaging/2026/12/0199...jpg?exp=1765612345&sig=Qm9k...     (không header)
```

FE: `paraclinicApi.attachmentUrl` ([endpoints.js](../../../fe/src/api/endpoints.js#L158)), rồi đặt `<img src={API_URL + url}>`. Khi gần `expiresAt`, FE xin URL mới.

## 2. Đi qua những file nào

| # | Bước | File | Method |
|---|---|---|---|
| 1 | Xin URL | [JwtAuthenticationFilter.java](../../../vetclinic-backend/api-gateway/src/main/java/com/vetclinic/gateway/security/JwtAuthenticationFilter.java#L53) | cần JWT |
| 2 | Xin URL | [ParaclinicController.java:110](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/ParaclinicController.java#L110) | `getAttachmentUrl` (`PET_OWNER, RECEPTIONIST, VETERINARIAN, IMAGING_TECHNICIAN, ADMIN`) |
| 3 | Xin URL | [ParaclinicServiceImpl.java:490](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L490) | `getAttachmentUrl`: kiểm tra chủ sở hữu |
| 4 | Xin URL | [FileUrlSigner.java:48](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/FileUrlSigner.java#L48) | `sign` |
| 5 | Tải ảnh | Gateway yml: `/files/**` nằm trong **public-paths** và route sang clinical | không kiểm tra JWT |
| 6 | Tải ảnh | clinical `vetclinic.security.public-paths` | `permitAll` |
| 7 | Tải ảnh | [FileController.java:36](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/FileController.java#L36) | `downloadFile` |
| 8 | Tải ảnh | [FileUrlSigner.java:55](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/FileUrlSigner.java#L55) | `verify` |
| 9 | Tải ảnh | [ImagingStorage.java:97](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/ImagingStorage.java#L97) | `load` → `FileSystemResource` |

## 3. Sơ đồ tuần tự

```mermaid
sequenceDiagram
    autonumber
    participant BR as Trình duyệt
    participant GW as api-gateway
    participant PC as ParaclinicController
    participant PS as ParaclinicServiceImpl
    participant SG as FileUrlSigner
    participant FC as FileController
    participant ST as ImagingStorage
    participant FS as /app/uploads

    BR->>GW: GET /clinical/imaging-attachments/{id}/url (Bearer JWT)
    GW->>PC: + X-User-Id, X-User-Roles
    PC->>PS: getAttachmentUrl(id)
    PS->>PS: attachment → result → chỉ định → đợt khám → pet.ownerId
    PS->>PS: PET_OWNER mà không phải chủ → SYS_1006 (giả như không tồn tại)
    PS->>SG: sign(fileKey)
    SG-->>PS: /files/<key>?exp=<now+3600>&sig=HMAC-SHA256(key+exp)
    PS-->>BR: 200 {url, expiresAt}
    BR->>GW: GET /files/<key>?exp=..&sig=.. (KHÔNG JWT, path công khai)
    GW->>FC: chuyển tiếp
    FC->>FC: key khớp regex imaging/yyyy/MM/<uuid>.(jpg|png|dcm)? không → 404
    FC->>SG: verify(key, exp, sig)
    SG-->>FC: thiếu / hết hạn / sai chữ ký → 403 SYS_1003
    FC->>ST: load(key)
    ST->>FS: đọc tệp
    FC-->>BR: 200 image/jpeg, inline, nosniff, Cache-Control private 5'
```

## 4. Giải thích code

### 4.1. Kiểm tra quyền **một lần** lúc xin URL ([getAttachmentUrl](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/impl/ParaclinicServiceImpl.java#L490))

```java
ImagingAttachment attachment = attachmentRepository.findById(attachmentId)...;   // không có → SYS_1006
ImagingResult result = imagingResultRepository.findById(attachment.getImagingResultId())...;
VisitServiceDetail detail = detailRepository.findById(result.getVisitServiceDetailId())...;
PetVisit visit = visitRepository.findWithPetById(detail.getVisitId())...;
if (role == RoleCode.PET_OWNER && !visit.getPet().getOwnerId().equals(actor))
    throw new AppException(ErrorCode.RESOURCE_NOT_FOUND);      // trả "không tìm thấy", không trả "không có quyền"
return urlSigner.sign(attachment.getFileKey());
```

Chủ nuôi xem ảnh của người khác nhận **404 thay vì 403**, để không lộ rằng id ảnh đó có tồn tại (cùng cách làm với `getById` của đợt khám).

### 4.2. Ký URL ([FileUrlSigner.sign](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/service/FileUrlSigner.java#L48))

```java
Instant expiresAt = clock.instant().plus(properties.urlTtl());     // 1 giờ (app.storage.url-ttl)
long exp = expiresAt.getEpochSecond();
return new SignedUrl("/files/" + fileKey + "?exp=" + exp + "&sig=" + computeSignature(fileKey, exp), ...);

private String computeSignature(String fileKey, long exp) {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secret, "HmacSHA256"));               // secret = STORAGE_SECRET, mặc định JWT_SECRET
    return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal((fileKey + exp).getBytes(UTF_8)));
}
```

- **HMAC-SHA256** là hàm băm có khóa: chỉ ai có `secret` mới tạo được chữ ký đúng cho một cặp `(fileKey, exp)`.
- Chữ ký phủ **cả `exp`**: sửa `exp` thành năm 2099 thì chữ ký không còn khớp.
- `Base64.getUrlEncoder().withoutPadding()`: không có `+`, `/`, `=`, nên đặt thẳng vào URL được.
- Constructor bắt buộc `secret` ≥ 16 byte; thiếu thì service **không khởi động** (fail fast).

### 4.3. Phục vụ tệp ([FileController.downloadFile](../../../vetclinic-backend/clinical-service/src/main/java/com/vetclinic/clinical/controller/FileController.java#L36))

```java
String fileKey = path.substring(path.indexOf("/files/") + "/files/".length());
if (!FILE_KEY.matcher(fileKey).matches()) throw RESOURCE_NOT_FOUND;   // imaging/\d{4}/\d{2}/<uuid>.(jpg|png|dcm)
signer.verify(fileKey, exp, sig);                                     // TRƯỚC khi chạm vào đĩa
boolean dicom = fileKey.endsWith(".dcm");
ContentDisposition disposition = (dicom ? attachment() : inline()).filename(...).build();
return ResponseEntity.ok()
        .contentType(...)
        .header(CONTENT_DISPOSITION, disposition.toString())        // JPEG/PNG xem tại chỗ, DICOM tải về
        .header("X-Content-Type-Options", "nosniff")                 // cấm trình duyệt "đoán" kiểu tệp
        .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePrivate())
        .body(storage.load(fileKey));
```

Ba lớp chặn **trước khi đọc đĩa**:
1. **Regex khuôn `file_key`**: chặn `../`, đường dẫn lạ, và đuôi khác ba loại cho phép.
2. **`verify`**:
   - thiếu tham số / quá hạn thì `SYS_1003`;
   - so chữ ký bằng `MessageDigest.isEqual`, phép so sánh **thời gian hằng số**. Phép `equals` thường dừng ở byte sai đầu tiên, nên kẻ tấn công có thể đo thời gian phản hồi để dò chữ ký từng byte.
   - Hết hạn và sai chữ ký trả **cùng một thông báo**, không lộ thông tin.
3. **`resolve` trong `ImagingStorage`**: đường dẫn sau chuẩn hóa phải nằm trong thư mục gốc.

DICOM tải về (`attachment`) vì trình duyệt không hiển thị được; cần phần mềm như RadiAnt hoặc Horos để mở.

### 4.4. Đánh đổi

- Ai có URL thì xem được trong 1 giờ (giống "link chia sẻ có hạn" của Google Drive). Chấp nhận được vì URL chỉ cấp cho người đã qua kiểm tra quyền, và hạn ngắn.
- Không cần lưu gì thêm trong CSDL: URL **sinh lúc đọc**. Đổi khóa `STORAGE_SECRET` thì mọi URL cũ mất hiệu lực ngay.

## 5. Dữ liệu thay đổi

Không ghi gì. Chỉ đọc `imaging_attachments`, `imaging_results`, `visit_service_details`, `pet_visits`, `pets` và tệp trên đĩa.

## 6. Mã lỗi

| Mã | HTTP | Khi nào |
|---|---|---|
| `SYS_1002` | 401 | xin URL mà thiếu JWT (Gateway) |
| `SYS_1003` | 403 | vai trò không được xem / URL thiếu, sai chữ ký, hết hạn |
| `SYS_1006` | 404 | attachment không tồn tại / chủ nuôi xem ảnh người khác / `file_key` sai khuôn / tệp không còn trên đĩa |

## 7. Thử tận tay

```bash
URL=$(curl -s http://localhost:8080/api/v1/clinical/imaging-attachments/<attachmentId>/url \
  -H "Authorization: Bearer $BS" | sed -E 's/.*"url":"([^"]+)".*/\1/')
curl -s -o anh.jpg -w "%{http_code} %{content_type}\n" "http://localhost:8080$URL"     # 200 image/jpeg
# Sửa 1 ký tự chữ ký -> 403
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:8080${URL%?}X"
# Sửa exp -> 403
curl -s -o /dev/null -w "%{http_code}\n" "$(echo "http://localhost:8080$URL" | sed -E 's/exp=[0-9]+/exp=4102444800/')"
# Chủ nuôi khác xin URL ảnh không phải của mình -> 404
```

Trên UI: Bác sĩ mở ca → tab Kết quả CLS → bấm ảnh. Mở DevTools, tab Network, để xem hai request (xin URL, rồi tải ảnh không có `Authorization`).

## 8. Tự kiểm tra

1. Vì sao `/files/**` phải công khai ở Gateway? Không công khai thì vỡ ở đâu?
2. Kiểm tra quyền xem ảnh nằm ở bước nào?
3. Sửa `exp` thành năm 2099 có xem được mãi không? Vì sao?
4. Vì sao dùng `MessageDigest.isEqual` mà không dùng `equals`?
5. Vì sao chủ nuôi xem ảnh của người khác nhận 404 mà không phải 403?
6. Muốn thu hồi **mọi** URL đã cấp ngay lập tức thì làm thế nào?
