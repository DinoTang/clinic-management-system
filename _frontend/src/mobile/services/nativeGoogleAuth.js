import axios from "axios";
import { apiUrl, isAndroidApp } from "../../config/serverConfig";

/**
 * Đăng nhập Google native cho app Android (MediGo).
 *
 * Google chặn đăng nhập OAuth trong WebView và không nhận IP nội bộ làm
 * redirect URI, nên app không dùng luồng /oauth2/authorization/google như web.
 * Thay vào đó:
 *   1. Plugin @capgo/capacitor-social-login gọi Google Sign-In của Android
 *      (Credential Manager) và trả về ID Token.
 *   2. App gửi ID Token tới POST /api/auth/google-mobile.
 *   3. Backend xác minh token với Google rồi trả JWT như đăng nhập thường.
 *
 * Web Client ID lấy từ VITE_GOOGLE_WEB_CLIENT_ID (nếu có khi build), nếu
 * không thì hỏi backend qua GET /api/auth/google-mobile/config, nên chỉ cần
 * cấu hình client-id một chỗ trong application.properties.
 */

let initializedFor = null;

async function resolveWebClientId() {
  const fromEnv = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID;
  if (fromEnv) return fromEnv;

  const { data } = await axios.get(apiUrl("/api/auth/google-mobile/config"));
  if (!data?.webClientId) {
    throw new Error(
      "Backend chưa cấu hình Google client-id (spring.security.oauth2.client.registration.google.client-id).",
    );
  }
  return data.webClientId;
}

async function getPlugin() {
  // Nạp động để bản web/desktop không phải tải plugin.
  const { SocialLogin } = await import("@capgo/capacitor-social-login");
  return SocialLogin;
}

export async function signInWithGoogleNative() {
  if (!isAndroidApp()) {
    throw new Error("Đăng nhập Google native chỉ dùng trong app Android.");
  }

  const SocialLogin = await getPlugin();
  const webClientId = await resolveWebClientId();

  if (initializedFor !== webClientId) {
    await SocialLogin.initialize({
      google: {
        webClientId,
        mode: "online",
        // Chỉ cần ID Token để xác thực, bỏ bước xin quyền truy cập API của Google.
        skipAuthOnlyAuthorizationAfterSignIn: true,
      },
    });
    initializedFor = webClientId;
  }

  const { result } = await SocialLogin.login({
    provider: "google",
    options: {},
  });

  const idToken = result?.idToken;
  if (!idToken) {
    throw new Error("Google không trả về ID Token. Kiểm tra cấu hình OAuth Client trên Google Cloud.");
  }

  const { data } = await axios.post(apiUrl("/api/auth/google-mobile"), { idToken });
  return data;
}

/** Đăng xuất khỏi Google trên máy để lần sau được chọn lại tài khoản. */
export async function signOutGoogleNative() {
  if (!isAndroidApp() || initializedFor === null) return;
  try {
    const SocialLogin = await getPlugin();
    await SocialLogin.logout({ provider: "google" });
  } catch {
    /* bỏ qua: không ảnh hưởng tới việc đăng xuất khỏi app */
  }
}

/** Chuyển lỗi của plugin/Google thành câu dễ hiểu. */
export function describeGoogleError(error) {
  const raw = String(error?.response?.data?.message || error?.message || error || "");
  const lower = raw.toLowerCase();

  if (lower.includes("cancel")) return "";
  if (lower.includes("28444") || lower.includes("developer console")) {
    return "Google từ chối: chưa tạo OAuth Client loại Android với package com.clinic.medigo và đúng SHA-1 của máy build.";
  }
  if (lower.includes("no credential") || lower.includes("no account")) {
    return "Điện thoại chưa đăng nhập tài khoản Google nào. Vào Cài đặt > Tài khoản để thêm.";
  }
  if (error?.response?.status === 401) {
    return raw || "Backend không chấp nhận Google ID Token.";
  }
  if (!error?.response && error?.isAxiosError) {
    return "Không kết nối được máy chủ. Kiểm tra Địa chỉ máy chủ.";
  }
  return raw || "Đăng nhập Google thất bại.";
}
