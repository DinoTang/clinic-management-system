# App Android MediGo (bệnh nhân)

MediGo là app Android dành cho **bệnh nhân**: đăng ký, đăng nhập (số điện thoại
hoặc Google), đặt lịch khám, nhận phiếu QR, xem lịch hẹn và bệnh án. Lễ tân, bác
sĩ, thu ngân vẫn dùng app **desktop** như cũ. Cả hai dùng **chung một backend
và một database** chạy trên laptop, nên lịch bệnh nhân vừa đặt trên điện thoại
hiện ngay trên desktop.

```text
 Điện thoại (MediGo)  ──Wi-Fi──►  Laptop: Spring Boot :8080  ◄──  Desktop (Electron)
                                          │
                                        MySQL
```

App được đóng gói bằng [Capacitor](https://capacitorjs.com/) từ chính mã React
trong `_frontend` (phần `src/mobile`). Mã desktop không thay đổi cách chạy.

---

## 1. Điều kiện

- Điện thoại và laptop **cùng một mạng Wi-Fi**.
- Laptop đang chạy **backend** (cổng 8080) và **MySQL**.
- **Cổng 8080 đã mở** trên Windows Firewall (mục 5).
- Có internet khi đăng nhập Google.
- Đây là APK để **demo / dùng nội bộ**. Muốn đưa lên Google Play hoặc dùng qua
  4G thì cần đưa backend lên server có HTTPS.

## 2. Build APK

### Cách A: dùng dòng lệnh (máy đã có Android SDK + JDK 21)

```powershell
cd _frontend
npm ci
npm run android:apk
```

Lệnh này build giao diện (`vite build`), chép vào project Android
(`npx cap sync android`) rồi chạy `gradlew assembleDebug`.

File APK nằm ở:

```text
_frontend\android\app\build\outputs\apk\debug\app-debug.apk
```

> Nếu Gradle báo không tìm thấy SDK, tạo file `_frontend/android/local.properties`
> với nội dung `sdk.dir=C:/Users/<tên-user>/AppData/Local/Android/Sdk`.

### Cách B: dùng Android Studio

1. Cài [Android Studio](https://developer.android.com/studio).
2. Chạy:

   ```powershell
   cd _frontend
   npm ci
   npm run android:sync
   npm run android:open
   ```

3. Trong Android Studio: **Build > Build App Bundle(s) / APK(s) > Build APK(s)**.

Mỗi lần sửa mã React, chạy lại `npm run android:sync` (hoặc `npm run android:apk`)
để APK nhận bản mới.

### Cài lên điện thoại

- Chép `app-debug.apk` sang điện thoại rồi mở để cài (cho phép "Cài ứng dụng
  không rõ nguồn gốc"), **hoặc**
- Bật USB debugging rồi chạy:
  `"%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" install -r _frontend\android\app\build\outputs\apk\debug\app-debug.apk`

## 3. Chạy song song desktop + Android

1. Trên laptop, chạy MySQL và backend:

   ```powershell
   cd _backend
   .\mvnw.cmd spring-boot:run
   ```

2. Mở desktop như bình thường (`npm run electron:dev` hoặc bản đã cài).
3. Xem IP Wi-Fi của laptop:

   ```powershell
   ipconfig
   ```

   Lấy dòng **IPv4 Address** của card Wi-Fi, ví dụ `192.168.1.10`.

4. Mở MediGo trên điện thoại. Lần đầu app hiện ô **Địa chỉ máy chủ**:
   - Nhập `192.168.1.10:8080` (không nhập cổng thì app tự thêm `:8080`).
   - Bấm **Kiểm tra kết nối** → phải báo "Kết nối thành công".
   - Bấm **Lưu**.
5. Đăng ký / đăng nhập, đặt lịch. Trên desktop (lễ tân), lịch hẹn mới hiện ngay.

**Khi IP laptop thay đổi** (đổi Wi-Fi, khởi động lại router…): ở màn hình đăng
nhập bấm nút địa chỉ máy chủ ở góc trên bên phải, nhập IP mới. **Không cần build
lại APK.** (Muốn đổi khi đang đăng nhập: vào Cá nhân → Đăng xuất.)

## 4. Đăng nhập Google trên Android

Luồng Google của web (`/oauth2/authorization/google`) **không chạy trong app**:
Google chặn đăng nhập trong WebView và không chấp nhận IP nội bộ làm redirect
URI. Vì vậy app dùng **Google Sign-In native**:

1. App gọi Google Sign-In của Android (Credential Manager) và nhận **ID Token**.
2. App gửi ID Token tới `POST /api/auth/google-mobile`.
3. Backend xác minh chữ ký, hạn dùng, issuer và audience của token với Google,
   tạo/tìm tài khoản bệnh nhân rồi trả JWT như đăng nhập thường.

Web và desktop vẫn dùng luồng Google cũ, không thay đổi.

### 4.1. Lấy SHA-1 của máy build

APK debug được ký bằng debug keystore của máy build. Lấy SHA-1:

```powershell
keytool -list -v -keystore "$env:USERPROFILE\.android\debug.keystore" -alias androiddebugkey -storepass android -keypass android
```

hoặc:

```powershell
cd _frontend\android
.\gradlew signingReport
```

Chép giá trị dòng **SHA1:** (dạng `AB:CD:...`).

### 4.2. Tạo OAuth Client trên Google Cloud Console

Làm trong **cùng project** đã có OAuth Client loại *Web application* mà backend
đang dùng (xem phần Google OAuth2 trong `README.md`).

1. Vào **APIs & Services > Credentials > Create Credentials > OAuth client ID**.
2. Application type: **Android**.
3. Package name: `com.clinic.medigo`
4. SHA-1 certificate fingerprint: giá trị lấy ở mục 4.1.
5. Bấm **Create**. (Không cần chép Client ID của Android vào đâu cả.)

Nếu OAuth consent screen đang ở chế độ **Testing**, thêm email Google dùng để
thử vào mục **Test users**.

### 4.3. Backend

Không cần thêm cấu hình: backend dùng lại
`spring.security.oauth2.client.registration.google.client-id` (Web Client ID)
trong `application.properties` để:

- xác minh audience của ID Token, và
- cung cấp Web Client ID cho app qua `GET /api/auth/google-mobile/config`.

> Lưu ý quan trọng: app phải dùng **Web Client ID** để xin ID Token. Android
> Client ID chỉ để Google nhận diện APK (package + SHA-1).

Nếu muốn chấp nhận thêm client ID khác, thêm vào `application.properties`:

```properties
app.google.allowed-client-ids=xxx.apps.googleusercontent.com
```

### 4.4. Khi build trên máy khác hoặc build bản release

Mỗi keystore có SHA-1 riêng. Build APK trên máy khác, hoặc ký bản release bằng
keystore riêng, thì **phải thêm SHA-1 tương ứng** (tạo thêm một Android OAuth
Client với cùng package `com.clinic.medigo`). Nếu không, Google báo lỗi
`[28444] Developer console is not set up correctly`.

## 5. Mở cổng 8080 trên Windows Firewall

Mở **PowerShell bằng quyền Administrator**:

```powershell
New-NetFirewallRule -DisplayName "Clinic backend 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private
```

Mạng Wi-Fi của laptop cần để ở chế độ **Private** (Settings > Network &
internet > Wi-Fi > tên mạng > Network profile type > Private). Nếu bắt buộc dùng
mạng Public, đổi `-Profile Private` thành `-Profile Any`.

Kiểm tra từ điện thoại: mở Chrome, vào `http://192.168.1.10:8080/api/health`,
phải thấy `{"status":"UP",...}`.

Gỡ quy tắc khi không cần nữa:

```powershell
Remove-NetFirewallRule -DisplayName "Clinic backend 8080"
```

## 6. Những gì đã thay đổi trong mã nguồn

| Phần | Thay đổi |
| --- | --- |
| `_frontend/capacitor.config.json`, `_frontend/android/` | Project Capacitor Android, app id `com.clinic.medigo`, tên MediGo. WebView chạy `http://localhost`, cho phép HTTP trong mạng nội bộ (`network_security_config.xml`). |
| `_frontend/src/App.jsx` | Khi chạy trong app Android, mở thẳng giao diện bệnh nhân. Web/desktop giữ router cũ. |
| `_frontend/src/config/serverConfig.js` | Lưu địa chỉ máy chủ, ghép vào các lời gọi `/api` (chỉ trong app Android), kiểm tra kết nối. |
| `patientApi.js`, `bookingConstants.js`, `authService.js` | Lời gọi API phía bệnh nhân đi tới địa chỉ máy chủ đã cấu hình. Web/desktop vẫn dùng `/api` qua proxy. |
| `src/mobile/components/ServerSettings.jsx` | Ô **Địa chỉ máy chủ** + nút **Kiểm tra kết nối**. |
| `src/mobile/services/nativeGoogleAuth.js`, `AuthPage.jsx` | Nút Google dùng Google Sign-In native trên Android (plugin `@capgo/capacitor-social-login`); web/desktop giữ nút cũ. |
| `PatientMobileApp.jsx` | Nút Back của Android quay về Trang chủ, ở Trang chủ thì thoát app. |
| `SecurityConfig.java` | CORS cấu hình một chỗ, cho phép thêm origin của app Android (`http://localhost`, `https://localhost`, `capacitor://localhost`). Có thể đổi bằng `app.cors.allowed-origins`. |
| Các controller | Bỏ `@CrossOrigin("http://localhost:5173")` lặp lại; CORS do `SecurityConfig` xử lý chung. |
| `AuthController.java`, `GoogleIdTokenVerifier.java` | `POST /api/auth/google-mobile` (xác minh Google ID Token, trả JWT) và `GET /api/auth/google-mobile/config`. |
| `HealthController.java` | `GET /api/health` cho nút Kiểm tra kết nối. |

## 7. Xử lý lỗi thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| "Hết thời gian chờ" khi kiểm tra kết nối | Sai IP, khác Wi-Fi, backend chưa chạy, hoặc tường lửa chặn cổng 8080. Thử mở `http://<IP>:8080/api/health` bằng Chrome trên điện thoại. |
| "Máy chủ phản hồi lỗi 404" | Backend đang chạy bản cũ, chưa có `/api/health`. Chạy lại backend từ nhánh này. |
| Google: `[28444] Developer console is not set up correctly` | Chưa tạo Android OAuth Client hoặc sai package / SHA-1 (mục 4.2, 4.4). |
| Google: "chưa đăng nhập tài khoản Google nào" | Thêm tài khoản Google vào điện thoại (Cài đặt > Tài khoản). |
| Google: "Backend chưa cấu hình Google client-id" | Điền `spring.security.oauth2.client.registration.google.client-id` trong `application.properties`. |
| Google: 401 "Audience không khớp" | Web Client ID và Android Client ID phải cùng một project Google Cloud. |
| Wi-Fi công cộng / trường học chặn kết nối giữa các máy | Dùng điểm phát Wi-Fi (hotspot) từ điện thoại hoặc router riêng. |

## 8. Trợ lý AI (Gemini)

Màn **Trợ lý phòng khám** trong app gọi `POST /api/assistant/chat` trên backend;
backend dùng **Spring AI** gọi Gemini. API key chỉ nằm ở backend, không có trong APK.

```text
MediGo ──/api/assistant/chat──► Spring Boot (Spring AI) ──► Gemini API
```

### 8.1. Bật trợ lý

1. Tạo API key tại <https://aistudio.google.com/apikey> (đăng nhập Google, bấm **Create API key**).
2. Thêm vào `_backend/src/main/resources/application.properties`:

   ```properties
   spring.ai.model.chat=google-genai
   spring.ai.google.genai.api-key=<API key vừa tạo>
   ```

3. Chạy lại backend. Mở trợ lý trong app: dòng chú thích dưới ô nhập sẽ ghi
   "Trả lời do AI (Gemini) tạo…".

Chưa bật (hoặc không có key) thì backend vẫn chạy bình thường và trợ lý dùng câu
trả lời mẫu như trước. Đổi model, giới hạn câu hỏi/phút hay sửa system prompt
(`AssistantChatService.java`) chỉ cần chạy lại backend, **không cần build lại APK**.

### 8.2. Hoạt động thế nào

- Phải đăng nhập mới hỏi được (JWT); mỗi tài khoản tối đa 10 câu/phút
  (`app.assistant.max-requests-per-minute`).
- Backend không lưu hội thoại: app gửi kèm 10 tin nhắn gần nhất mỗi lần hỏi.
  Thoát màn trợ lý thì cuộc trò chuyện bị xóa.
- System prompt giới hạn trợ lý ở hướng dẫn dùng app, quy trình khám và kiến thức
  sức khỏe phổ thông; không chẩn đoán, không kê đơn, gặp dấu hiệu nguy hiểm thì
  khuyên gọi 115.
- Mặc định dùng model `gemini-3.5-flash-lite` (có gói miễn phí). Đổi bằng
  `spring.ai.google.genai.chat.options.model`.

| Hiện tượng | Cách xử lý |
| --- | --- |
| Chú thích ghi "Máy chủ chưa bật trợ lý AI" | Chưa thêm 2 dòng ở mục 8.1, hoặc backend chưa chạy lại. |
| "Trợ lý đang bận, vui lòng thử lại sau." | Gemini báo lỗi: sai API key, hết hạn mức miễn phí, tên model không còn, hoặc laptop mất internet. Xem log backend dòng `Gọi Gemini thất bại`. |
| "Bạn hỏi hơi nhanh…" | Vượt giới hạn câu hỏi/phút. |
| "Vui lòng đăng nhập để dùng trợ lý." | Phiên đăng nhập hết hạn, đăng nhập lại. |
