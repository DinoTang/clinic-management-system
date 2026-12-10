# Clinic Management System · MediGo

Hệ thống quản lý phòng khám đa khoa gồm **một backend Spring Boot** dùng chung cho hai ứng dụng:

- **Clinic Management (desktop)**: dành cho Admin, Bác sĩ, Lễ tân và Thu ngân. Chạy trên Windows bằng Electron, hoặc mở trên trình duyệt.
- **MediGo (bệnh nhân)**: đặt lịch khám, nhận phiếu hẹn QR, xem hồ sơ, đơn thuốc, hóa đơn và hỏi trợ lý AI **Gobi**. Có bản **Android (APK)** và bản Windows.

Cả hai ứng dụng gọi chung một backend và một database MySQL. Vì vậy lịch bệnh nhân vừa đặt trên điện thoại hiện ngay ở quầy lễ tân.

<p align="center">
  <img src="docs/images/admin-dashboard.png" alt="Trang tổng quan của Admin" width="72%">
  &nbsp;
  <img src="docs/images/mobile-home.png" alt="Trang chủ MediGo" width="22%">
</p>

---

## Mục lục

1. [Tính năng](#1-tính-năng)
2. [Kiến trúc và công nghệ](#2-kiến-trúc-và-công-nghệ)
3. [Cấu trúc thư mục](#3-cấu-trúc-thư-mục)
4. [Yêu cầu cài đặt](#4-yêu-cầu-cài-đặt)
5. [Cài đặt từ đầu](#5-cài-đặt-từ-đầu)
6. [Chạy dự án khi phát triển](#6-chạy-dự-án-khi-phát-triển)
7. [Build bản desktop Windows (.exe)](#7-build-bản-desktop-windows-exe)
8. [App Android MediGo (APK)](#8-app-android-medigo-apk)
9. [Đăng nhập Google](#9-đăng-nhập-google)
10. [Trợ lý AI Gobi (Gemini)](#10-trợ-lý-ai-gobi-gemini)
11. [Thanh toán VNPAY, email và tài liệu API](#11-thanh-toán-vnpay-email-và-tài-liệu-api)
12. [Kiểm thử](#12-kiểm-thử)
13. [Ảnh minh họa](#13-ảnh-minh-họa)
14. [Xử lý lỗi thường gặp](#14-xử-lý-lỗi-thường-gặp)
15. [Tài liệu thêm](#15-tài-liệu-thêm)

---

## 1. Tính năng

| Vai trò | Ứng dụng | Chức năng chính |
| --- | --- | --- |
| **Admin** | Desktop | Trang tổng quan (doanh thu, lượt khám, tình hình vận hành). Quản lý tài khoản và phân quyền, bệnh nhân, bác sĩ, chuyên khoa, phòng khám, lịch trực, lịch hẹn, thuốc và tồn kho, dịch vụ y tế, hóa đơn. |
| **Bác sĩ** | Desktop | Hàng đợi khám theo ngày, gọi bệnh nhân tiếp theo, ghi hồ sơ và khám lâm sàng (mã ICD-10), kê đơn thuốc, chỉ định dịch vụ, hẹn tái khám. |
| **Lễ tân** | Desktop | Tiếp nhận bệnh nhân hẹn trước hoặc đến trực tiếp, check-in bằng **quét QR** phiếu hẹn qua webcam, đo sinh hiệu, xếp hàng đợi theo phòng. |
| **Thu ngân** | Desktop | Lập hóa đơn từ bệnh án, thu tiền mặt, chuyển khoản hoặc **VNPAY Sandbox**. |
| **Bệnh nhân** | MediGo (Android / Windows / web) | Đăng ký và đăng nhập bằng số điện thoại hoặc **Google**. Đặt lịch theo 4 bước, nhận phiếu hẹn QR, đổi hoặc hủy lịch. Xem hồ sơ bệnh án, đơn thuốc, hóa đơn. Hỏi trợ lý AI **Gobi**. |

Một số quy tắc nghiệp vụ quan trọng:
- Check-in QR chỉ hợp lệ đúng ngày và trong khung giờ của ca khám.
- Ca trực đã qua tự chuyển sang trạng thái kết thúc. Không tạo được lịch trực cho ngày trong quá khứ.
- Không hủy được lịch hẹn khi đã quá khung giờ khám.
- Lễ tân chỉ tiếp nhận được bệnh nhân trong ngày hôm nay, và chỉ vào bác sĩ hoặc phòng còn đang hoạt động.
- Mỗi hồ sơ khám chỉ có một đơn thuốc. Lượt khám đã hoàn tất thì không chuyển ngược trạng thái được.

Chi tiết xem [`_backend/docs/requirements`](_backend/docs/requirements).

---

## 2. Kiến trúc và công nghệ

```mermaid
flowchart LR
    subgraph Clients
        D["Clinic Management<br/>(Electron / trình duyệt)<br/>Admin · Bác sĩ · Lễ tân · Thu ngân"]
        M["MediGo<br/>(Android APK / Electron / web)<br/>Bệnh nhân"]
    end
    D -- "REST /api (JWT)" --> B
    M -- "REST /api qua Wi-Fi (JWT)" --> B
    B["Spring Boot backend<br/>:8080"] --> DB[("MySQL / MariaDB<br/>quanlyphongkham")]
    B -. "Xác minh đăng nhập" .-> G["Google OAuth2 / ID Token"]
    B -. "Trả lời trợ lý" .-> AI["Gemini (Spring AI)"]
    B -. "Thanh toán" .-> V["VNPAY Sandbox"]
    B -. "Gửi email" .-> SMTP["Gmail SMTP"]
```

| Thành phần | Công nghệ |
| --- | --- |
| Backend | Java 21, Spring Boot 4.1, Spring Security + JWT (jjwt 0.12), Spring Data JPA (Hibernate), OAuth2 Client, Spring Mail, Spring AI 2.0 (Google GenAI), springdoc-openapi 3 (Swagger UI), Lombok, Maven Wrapper |
| Database | MySQL 8 / MariaDB 10.4 (XAMPP), database `quanlyphongkham` |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, Axios, Recharts, html5-qrcode, qrcode.react, jsPDF, SweetAlert2 |
| Desktop | Electron 44 + electron-builder (bộ cài NSIS cho Windows) |
| Mobile | Capacitor 8 (Android, app id `com.clinic.medigo`), `@capgo/capacitor-social-login` (Google Sign-In native) |

---

## 3. Cấu trúc thư mục

```text
clinic-management-system/
├── _backend/                         # Spring Boot (cổng 8080)
│   ├── src/main/java/com/clinic/management/
│   │   ├── _auth, _user, _patient, _doctor, _staff      # tài khoản và hồ sơ
│   │   ├── _specialty, _room, _schedule                 # danh mục, lịch trực
│   │   ├── _appointment, _checkin, _reception           # đặt lịch, check-in, tiếp đón
│   │   ├── _medical_record, _prescription, _service_assignment, _medicine, _service_catalog
│   │   ├── _billing (VNPAY), _dashboard, _email, _assistant (Gemini)
│   │   └── config, security, common
│   ├── src/main/resources/
│   │   ├── example.application.properties   # mẫu cấu hình (có trên git)
│   │   ├── application.properties           # cấu hình thật (KHÔNG có trên git)
│   │   └── ai-assistant.properties          # mặc định của trợ lý AI
│   └── docs/                            # tài liệu: API, kiến trúc, ERD, SQL, nghiệp vụ
├── _frontend/                        # React + Vite + Electron + Capacitor
│   ├── src/desktop, src/pages        # giao diện desktop (Admin, Bác sĩ, Nhân viên)
│   ├── src/mobile                    # giao diện bệnh nhân MediGo
│   ├── electron/                     # main process Electron
│   ├── android/                      # project Android (Capacitor)
│   └── electron-builder.mobile.json  # cấu hình đóng gói MediGo cho Windows
└── docs/images/                      # ảnh minh họa trong README
```

---

## 4. Yêu cầu cài đặt

| Phần mềm | Phiên bản | Dùng cho |
| --- | --- | --- |
| [Git](https://git-scm.com/) | mới nhất | lấy mã nguồn |
| [JDK](https://adoptium.net/) | **21** trở lên | chạy backend, build APK |
| [Node.js](https://nodejs.org/) | **20.19+ hoặc 22.12+** (khuyên dùng bản LTS) | frontend, Electron, Capacitor |
| [XAMPP](https://www.apachefriends.org/) (MariaDB) hoặc MySQL 8 | bất kỳ bản gần đây | database |
| [Android Studio](https://developer.android.com/studio) | mới nhất (Android SDK 36) | chỉ cần khi build APK |

Không cần cài Maven, vì dự án đã có sẵn Maven Wrapper (`mvnw.cmd`).

---

## 5. Cài đặt từ đầu

### 5.1. Lấy mã nguồn và cài thư viện

```powershell
git clone https://github.com/DinoTang/clinic-management-system.git
cd clinic-management-system\_frontend
npm ci
```

### 5.2. Tạo database

1. Mở **XAMPP Control Panel** và bấm **Start** ở dòng **MySQL**.
2. Vào <http://localhost/phpmyadmin> (cần Start cả Apache), hoặc dùng HeidiSQL hay MySQL Workbench.
3. Tạo database `quanlyphongkham` với collation `utf8mb4_unicode_ci`.
4. Chọn database đó, vào tab **Import** và chọn file [`_backend/docs/database/quanlyphongkham.sql`](_backend/docs/database/quanlyphongkham.sql). Nhóm có thể gửi nhau bản SQL mới hơn, import theo cách tương tự.

Hoặc import bằng dòng lệnh:

```powershell
C:\xampp\mysql\bin\mysql.exe -uroot -e "CREATE DATABASE quanlyphongkham CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
cmd /c "C:\xampp\mysql\bin\mysql.exe -uroot quanlyphongkham < _backend\docs\database\quanlyphongkham.sql"
```

> File SQL **không có lệnh xóa bảng**, nên phải import vào một database trống. Muốn nạp lại từ đầu, hãy sao lưu rồi xóa database cũ trước.
>
> Backend để `spring.jpa.hibernate.ddl-auto=update`, nên bảng còn thiếu sẽ được tạo tự động khi chạy, ví dụ `giaodichthanhtoan`. Lần chạy đầu, log có thể hiện vài dòng `Cannot change column ... used in a foreign key constraint`. Đây chỉ là cảnh báo của Hibernate, backend vẫn khởi động bình thường.

**Tài khoản để đăng nhập thử:** mật khẩu trong file SQL đã được mã hóa BCrypt. Muốn đăng nhập thử trên máy mình, chạy lệnh sau để đặt mật khẩu `Demo@12345` cho các tài khoản mẫu. **Chỉ dùng cho database ở máy cá nhân.**

```sql
UPDATE nguoidung
SET MATKHAU = '$2a$10$KF9cCLENpsy7GD8D2Y9sUenE.zxYGxWyFNPdlHqhAd74Uafdu15oO'  -- Demo@12345
WHERE TENDANGNHAP IN ('admin', 'dr_nam', 'nv_mai', 'nv_hung', 'bn_an');
```

| Tài khoản | Vai trò | Đăng nhập ở |
| --- | --- | --- |
| `admin` | Admin | Desktop |
| `dr_nam` | Bác sĩ | Desktop |
| `nv_mai` | Lễ tân | Desktop |
| `nv_hung` | Thu ngân | Desktop |
| `0912345678` (tài khoản `bn_an`) | Bệnh nhân | MediGo (đăng nhập bằng số điện thoại) |

### 5.3. Cấu hình backend

Copy file mẫu thành file cấu hình thật:

```powershell
cd _backend\src\main\resources
copy example.application.properties application.properties
```

Mở `application.properties` rồi điền các giá trị sau:

| Khóa | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `spring.datasource.url` | ✅ | Ví dụ `jdbc:mysql://localhost:3306/quanlyphongkham?useUnicode=true&characterEncoding=UTF-8&connectionCollation=utf8mb4_unicode_ci` |
| `spring.datasource.username` / `password` | ✅ | XAMPP mặc định là `root` và mật khẩu để trống |
| `jwt.secret` | ✅ | Chuỗi bí mật để ký JWT, dài ít nhất 64 ký tự. Cả nhóm dùng chung một giá trị. |
| `app.frontend-url` | | Mặc định `http://localhost:5173` |
| `spring.security.oauth2.client.registration.google.client-id` / `client-secret` | Cần khi dùng Google | Web Client trên Google Cloud, xem [mục 9](#9-đăng-nhập-google) |
| `spring.mail.username` / `password` | Cần khi gửi email | Gmail và **App Password** của Gmail |
| `spring.ai.model.chat`, `spring.ai.google.genai.api-key` | Cần khi bật Gobi AI | Xem [mục 10](#10-trợ-lý-ai-gobi-gemini) |
| `app.cors.allowed-origins` | | Danh sách origin được gọi API. Để trống thì dùng mặc định, đã gồm cả app Android. |

> ⚠️ `application.properties` đã nằm trong `.gitignore`. **Đừng bao giờ commit file này**, vì trong đó có mật khẩu, client secret và API key. Khi người khác cần, hãy gửi riêng cho họ.

### 5.4. Chạy backend

```powershell
cd _backend
.\mvnw.cmd spring-boot:run
```

Đợi đến khi log hiện `Started ClinicManagementSystemApplication`. Sau đó kiểm tra:

- <http://localhost:8080/api/health>: phải trả về `{"status":"UP",...}`
- <http://localhost:8080/swagger-ui/index.html>: tài liệu API

---

## 6. Chạy dự án khi phát triển

Luôn bật **MySQL** và **backend** trước, xem mục 5.4. Sau đó chạy trong thư mục `_frontend`:

| Lệnh | Mở ra |
| --- | --- |
| `npm run dev` | Web tại <http://localhost:5173>. Desktop ở `/login`, MediGo ở `/app`. |
| `npm run electron:dev` | Cửa sổ Electron **Clinic Management** (desktop) |
| `npm run electron:dev:mobile` | Cửa sổ Electron **MediGo** (khung điện thoại) |

Vite chuyển tiếp mọi lời gọi `/api` sang `http://localhost:8080`, nên không cần cấu hình gì thêm. Sửa code React thì giao diện tự tải lại.

<p align="center">
  <img src="docs/images/desktop-login.png" alt="Đăng nhập desktop" width="60%">
  &nbsp;
  <img src="docs/images/mobile-login.png" alt="Đăng nhập MediGo" width="20%">
</p>

> Desktop tự chuyển tới đúng không gian làm việc theo vai trò của tài khoản: Admin vào `/admin`, Bác sĩ vào `/doctor/examination`, Nhân viên vào `/staff/reception`.

---

## 7. Build bản desktop Windows (.exe)

```powershell
cd _frontend
npm ci
npm run electron:build          # Clinic Management -> _frontend\release\
npm run electron:build:mobile   # MediGo cho Windows -> _frontend\release-mobile\
npm run electron:build:all      # build cả hai
```

Kết quả là bộ cài dạng `Clinic Management Setup x.x.x.exe`. Nhấp đúp để cài, sau đó mở app từ shortcut ngoài Desktop.

**Lưu ý quan trọng:**
- Bản desktop sau khi cài **chỉ là giao diện**. App gọi backend ở `localhost:8080` và **không tự bật backend hay MySQL**. Mỗi lần dùng, phải bật MySQL và chạy backend theo mục 5.4 trước.
- Lúc build, bộ cài chép kèm cả thư mục `_backend/src`, **gồm luôn `application.properties`**. Vì vậy chỉ gửi file `.exe` trong nhóm, **không đăng lên mạng**.
- Thư mục `release/`, `release-mobile/` và `node_modules/` được tạo ra trên máy, không commit lên git.
- Nếu chỉ cần chạy demo trên máy đã có mã nguồn thì không phải build. Cứ chạy `npm run electron:dev` song song với backend là được.

---

## 8. App Android MediGo (APK)

MediGo được đóng gói bằng [Capacitor](https://capacitorjs.com/) từ chính mã React trong `_frontend/src/mobile`. Điện thoại kết nối tới backend chạy trên laptop qua Wi-Fi:

```text
Điện thoại (MediGo) ──Wi-Fi──► Laptop: Spring Boot :8080 ◄── Desktop (Electron)
                                         │
                                       MySQL
```

**Điều kiện:**
- Điện thoại và laptop dùng **cùng một mạng Wi-Fi**.
- Laptop đang chạy backend và MySQL.
- Cổng 8080 đã được mở trên tường lửa, xem mục 8.4.
- Có internet nếu muốn đăng nhập Google.

APK này là **bản debug để demo hoặc dùng nội bộ**. Muốn đưa lên Google Play hoặc dùng qua 4G thì phải đưa backend lên server có HTTPS.

### 8.1. Build APK

**Cách A: dùng dòng lệnh** (máy đã có Android SDK và JDK 21)

```powershell
cd _frontend
npm ci
npm run android:apk
```

Lệnh này chạy lần lượt: `vite build`, rồi `npx cap sync android`, rồi `gradlew assembleDebug`. Nếu bị báo `'gradlew' is not recognized`, chạy tách thành 2 bước:

```powershell
npm run android:sync
cd android
.\gradlew.bat assembleDebug
```

APK nằm ở `_frontend\android\app\build\outputs\apk\debug\app-debug.apk`.

> Nếu Gradle báo không tìm thấy SDK, tạo file `_frontend/android/local.properties` với nội dung `sdk.dir=C:/Users/<tên-user>/AppData/Local/Android/Sdk`.

**Cách B: dùng Android Studio**

```powershell
cd _frontend
npm run android:sync
npm run android:open
```

Trong Android Studio, chọn **Build > Build App Bundle(s) / APK(s) > Build APK(s)**.

### 8.2. Khi nào phải build lại APK?

| Thay đổi | Build lại APK? |
| --- | --- |
| Sửa code React trong `_frontend/src` (giao diện, màn hình mobile) | ✅ Có |
| Sửa backend Java, cấu hình `application.properties`, database | ❌ Không, chỉ cần chạy lại backend |
| Đổi IP laptop, đổi máy chạy backend | ❌ Không, chỉ cần đổi **Địa chỉ máy chủ** trong app |
| Đổi Google Client ID, API key Gemini | ❌ Không, app tự lấy từ backend |

### 8.3. Cài và kết nối

1. Cài APK lên điện thoại theo một trong hai cách:
   - Chép file `app-debug.apk` sang điện thoại rồi mở để cài. Điện thoại phải cho phép cài ứng dụng không rõ nguồn gốc.
   - Bật USB debugging rồi chạy:
     ```powershell
     & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r _frontend\android\app\build\outputs\apk\debug\app-debug.apk
     ```
2. Trên laptop, chạy `ipconfig` rồi xem dòng **IPv4 Address** của card Wi-Fi, ví dụ `192.168.1.10`.
3. Mở MediGo. Chạm 10 lần vào góc trên bên trái màn hình đăng nhập để mở **Địa chỉ máy chủ**, rồi nhập `192.168.1.10:8080`, bấm **Kiểm tra kết nối**, rồi bấm **Lưu**.
4. Đăng ký hoặc đăng nhập rồi đặt lịch. Lịch hẹn mới sẽ hiện ngay trên desktop của lễ tân.

Khi IP laptop thay đổi, chạm 10 lần vào góc trên bên trái màn hình đăng nhập rồi nhập IP mới. **Không cần build lại APK.**

### 8.4. Mở cổng 8080 trên Windows Firewall

Mở PowerShell **bằng quyền Administrator** rồi chạy:

```powershell
New-NetFirewallRule -DisplayName "Clinic backend 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private
```

- Mạng Wi-Fi của laptop phải để ở chế độ **Private**. Nếu bắt buộc dùng mạng Public, đổi tham số thành `-Profile Any`.
- Kiểm tra từ điện thoại: mở Chrome, vào `http://192.168.1.10:8080/api/health`.
- Gỡ quy tắc khi không cần nữa: `Remove-NetFirewallRule -DisplayName "Clinic backend 8080"`.

### 8.5. Chạy backend trên máy khác để demo

APK giữ nguyên. Trên máy chạy backend, cần làm 4 việc:
1. Có database `quanlyphongkham` (import file SQL).
2. Có `application.properties`: copy từ máy đang chạy được, gửi riêng chứ không qua git. Phải có cùng Google Client ID và secret.
3. Mở cổng 8080.
4. Trên điện thoại, đổi **Địa chỉ máy chủ** sang IP của máy đó.

---

## 9. Đăng nhập Google

| Nơi dùng | Cách hoạt động |
| --- | --- |
| Web / desktop | Dùng luồng OAuth2 của Spring Security. Truy cập `/oauth2/authorization/google`, Google gọi về `/login/oauth2/code/google`, rồi chuyển tới `/api/auth/oauth-success`. |
| App Android | Dùng **Google Sign-In native**. App lấy ID Token, gửi tới `POST /api/auth/google-mobile`, backend xác minh rồi trả về JWT. Không dùng được luồng web, vì Google chặn đăng nhập trong WebView và không chấp nhận IP nội bộ làm redirect URI. |

### 9.1. Tạo OAuth Client trên Google Cloud Console

Làm tất cả trong **cùng một project** tại <https://console.cloud.google.com/>:

1. **Google Auth Platform > Branding / Audience** (màn hình OAuth consent):
   - Đặt tên app, ví dụ MediGo, rồi chọn email hỗ trợ.
   - Chọn đối tượng **External**.
   - Ở chế độ **Testing**, vào **Audience > Test users** để thêm email của những người sẽ đăng nhập thử, tối đa 100 người.
2. **Clients > Create client > Web application**:
   - Authorized JavaScript origins: `http://localhost:5173`
   - Authorized redirect URIs: `http://localhost:8080/login/oauth2/code/google`
   - Chép **Client ID** và **Client secret** vào `application.properties`:
     ```properties
     spring.security.oauth2.client.registration.google.client-id=xxxx.apps.googleusercontent.com
     spring.security.oauth2.client.registration.google.client-secret=GOCSPX-xxxx
     ```
3. **Clients > Create client > Android** (dành cho APK):
   - Package name: `com.clinic.medigo`
   - SHA-1: lấy từ debug keystore của **máy build APK** bằng lệnh:
     ```powershell
     keytool -list -v -keystore "$env:USERPROFILE\.android\debug.keystore" -alias androiddebugkey -storepass android -keypass android
     ```
     Nếu máy không có lệnh `keytool`, dùng `.\gradlew.bat signingReport` trong thư mục `_frontend\android`.
   - Không cần chép Android Client ID vào đâu cả.

App luôn dùng **Web Client ID** để xin ID Token, và lấy giá trị này từ backend qua `GET /api/auth/google-mobile/config`. Android Client chỉ giúp Google nhận diện APK qua package và SHA-1. Muốn backend chấp nhận thêm client ID khác, thêm `app.google.allowed-client-ids=...` vào `application.properties`.

> Mỗi máy build APK hoặc mỗi keystore release có một SHA-1 riêng. Build APK ở máy khác thì phải **thêm một Android Client** với SHA-1 của máy đó. Nếu không, Google báo lỗi `[28444] Developer console is not set up correctly`.
>
> Cấu hình mới trên Google Cloud có thể mất từ 5 phút đến vài giờ mới có hiệu lực.

---

## 10. Trợ lý AI Gobi (Gemini)

Gobi là bong bóng chat có thể kéo thả trong MediGo. App gọi `POST /api/assistant/chat` trên backend, rồi backend dùng **Spring AI** để gọi Gemini. API key chỉ nằm ở backend, không có trong APK.

<p align="center"><img src="docs/images/mobile-gobi.png" alt="Trợ lý Gobi" width="260"></p>

**Bật trợ lý:**
1. Tạo API key tại <https://aistudio.google.com/apikey>.
2. Thêm vào `application.properties`:
   ```properties
   spring.ai.model.chat=google-genai
   spring.ai.google.genai.api-key=<API key>
   # tùy chọn
   # spring.ai.google.genai.chat.options.model=gemini-3.5-flash-lite
   # app.assistant.max-requests-per-minute=10
   ```
3. Chạy lại backend.

**Cách hoạt động:**
- Chưa bật hoặc chưa có key thì backend vẫn chạy bình thường, và Gobi trả lời bằng câu mẫu có sẵn.
- Phải đăng nhập mới hỏi được Gobi. Mỗi tài khoản hỏi tối đa 10 câu mỗi phút.
- Backend không lưu hội thoại. Mỗi lần hỏi, app gửi kèm 10 tin nhắn gần nhất.
- System prompt (`AssistantChatService.java`) giới hạn Gobi ở việc hướng dẫn dùng app, quy trình khám và kiến thức sức khỏe phổ thông. Gobi không chẩn đoán, không kê đơn, và khuyên gọi 115 khi gặp dấu hiệu nguy hiểm.

---

## 11. Thanh toán VNPAY, email và tài liệu API

- **VNPAY Sandbox:** thu ngân chọn phương thức VNPAY, backend tạo URL thanh toán sandbox (`/api/billing/vnpay/create-url`). Thử bằng thẻ test của VNPAY Sandbox.
- **Email:** gửi email xác nhận đặt lịch và các thông báo qua Gmail SMTP. Cần điền `spring.mail.username` và mật khẩu ứng dụng (App Password) của Gmail. Nếu bỏ trống, các chức năng khác vẫn chạy.
- **Swagger UI:** <http://localhost:8080/swagger-ui/index.html>, kèm OpenAPI JSON tại `/v3/api-docs`. Mô tả hợp đồng API xem [`_backend/docs/api/api-contract.md`](_backend/docs/api/api-contract.md).

<p align="center"><img src="docs/images/swagger-ui.png" alt="Swagger UI" width="70%"></p>

---

## 12. Kiểm thử

```powershell
cd _backend
.\mvnw.cmd test
```

Các test nằm trong `_backend/src/test`. Trong đó có kiểm tra khung giờ check-in QR (`CheckInWindowValidationTest`) và kiểm tra thứ tự quy trình khám (`WorkflowValidationTest`).

Frontend: `npm run lint` trong thư mục `_frontend`.

---

## 13. Ảnh minh họa

### Desktop: Admin

| Tổng quan | Lịch làm việc |
| --- | --- |
| ![Tổng quan](docs/images/admin-dashboard.png) | ![Lịch trực](docs/images/admin-schedules.png) |
| **Theo dõi lịch hẹn** | **Thuốc và tồn kho** |
| ![Lịch hẹn](docs/images/admin-appointments.png) | ![Thuốc](docs/images/admin-medicines.png) |
| **Hóa đơn** | **Đăng nhập** |
| ![Hóa đơn](docs/images/admin-invoices.png) | ![Đăng nhập](docs/images/desktop-login.png) |

### Desktop: Bác sĩ và Nhân viên

| Lễ tân: tiếp đón và hàng đợi | Thu ngân: viện phí |
| --- | --- |
| ![Tiếp đón](docs/images/staff-reception.png) | ![Thu ngân](docs/images/staff-billing.png) |
| **Bác sĩ: khám bệnh** | |
| ![Khám bệnh](docs/images/doctor-examination.png) | |

### MediGo: Bệnh nhân

| Đăng nhập | Trang chủ | Đặt lịch | Lịch khám | Hồ sơ |
| --- | --- | --- | --- | --- |
| ![](docs/images/mobile-login.png) | ![](docs/images/mobile-home.png) | ![](docs/images/mobile-booking.png) | ![](docs/images/mobile-appointments.png) | ![](docs/images/mobile-records.png) |

### Sơ đồ cơ sở dữ liệu (ERD)

![ERD](_backend/docs/database/erd.png)

---

## 14. Xử lý lỗi thường gặp

| Hiện tượng | Cách xử lý |
| --- | --- |
| Backend báo `Communications link failure` | MySQL chưa chạy (bấm Start trong XAMPP), hoặc sai URL, tài khoản, mật khẩu trong `application.properties`. |
| Backend báo `Unknown database 'quanlyphongkham'` | Chưa tạo hoặc chưa import database, xem mục 5.2. |
| Lỗi `Port 8080 was already in use` | Đang có một backend khác chạy. Tìm bằng `netstat -ano \| findstr :8080`, rồi tắt bằng `taskkill /PID <pid> /F`. |
| Desktop báo "Không thể kết nối backend tại localhost:8080" | Backend chưa chạy hoặc chưa khởi động xong. |
| Đăng nhập báo sai mật khẩu với tài khoản mẫu | Mật khẩu trong file SQL đã mã hóa. Đặt lại mật khẩu theo mục 5.2. |
| MediGo báo "Hết thời gian chờ" khi kiểm tra kết nối | Sai IP, khác Wi-Fi, backend chưa chạy, hoặc tường lửa chặn cổng 8080. Thử mở `http://<IP>:8080/api/health` bằng Chrome trên điện thoại. |
| Google: `[28444] Developer console is not set up correctly` | Chưa có Android Client đúng package `com.clinic.medigo` và SHA-1 của máy build, hoặc cấu hình mới chưa có hiệu lực. Đợi vài phút rồi thử lại. |
| Google: "Access blocked" hoặc lỗi 403 | Email chưa có trong **Test users** của OAuth consent screen. |
| Google: "Backend chưa cấu hình Google client-id" | Điền Web Client ID vào `application.properties` rồi chạy lại backend. |
| Google: lỗi 401 "Audience không khớp" | Web Client và Android Client phải nằm trong cùng một project Google Cloud. |
| Gobi trả lời "Trợ lý đang bận" | Sai API key Gemini, hết hạn mức miễn phí, hoặc mất internet. Xem log backend ở dòng `Gọi Gemini thất bại`. |
| Wi-Fi trường học hoặc quán cà phê chặn kết nối giữa các máy | Dùng điểm phát Wi-Fi (hotspot) từ điện thoại. |

---

## 15. Tài liệu thêm

- Phạm vi và nghiệp vụ: [`scope.md`](_backend/docs/requirements/scope.md), [`business-rules.md`](_backend/docs/requirements/business-rules.md), [`status-flow.md`](_backend/docs/requirements/status-flow.md)
- Kiến trúc: [`project-architecture.md`](_backend/docs/architecture/project-architecture.md)
- API: [`api-contract.md`](_backend/docs/api/api-contract.md)
- Database: [`quanlyphongkham.sql`](_backend/docs/database/quanlyphongkham.sql), [`migrations/`](_backend/docs/database/migrations), [`erd.png`](_backend/docs/database/erd.png)
- Phân công nhóm: [`team-task-assignment.md`](_backend/docs/team-task-assignment.md)
