import axios from "axios";
import { Capacitor } from "@capacitor/core";

/**
 * Cấu hình địa chỉ máy chủ backend cho Web/Desktop (qua VITE_API_BASE_URL) và app Android (MediGo).
 *
 * - Web / Electron (desktop): mặc định giữ đường dẫn tương đối "/api/..."
 *   (đi qua proxy của Vite). Nếu đặt VITE_API_BASE_URL trong .env (ví dụ link ngrok),
 *   mọi lời gọi axios và fetch("/api/...") sẽ gọi thẳng tới URL đó.
 * - App Android (Capacitor): không có proxy, nên mọi lời gọi /api phải
 *   trỏ tới địa chỉ laptop đang chạy backend, ví dụ http://192.168.1.10:8080.
 *   Địa chỉ này do người dùng nhập trong app và lưu ở localStorage, nên khi
 *   IP laptop đổi chỉ cần sửa trong app, không phải build lại APK.
 */

const STORAGE_KEY = "medigo-server-url";
const DEFAULT_PORT = "8080";
const NGROK_HOST_PATTERN = /\.ngrok(?:-free)?\./i;

export const isNativeApp = () => Capacitor.isNativePlatform();

export const isAndroidApp = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

function isNgrokUrl(url) {
  return typeof url === "string" && NGROK_HOST_PATTERN.test(url);
}

/** Chuẩn hoá chuỗi người dùng nhập: thêm http://, cổng 8080 mặc định, bỏ "/" cuối. */
export function normalizeServerUrl(input) {
  let value = String(input || "").trim();
  if (!value) return "";

  if (!/^https?:\/\//i.test(value)) {
    value = `http://${value}`;
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    return "";
  }

  if (!url.port && url.protocol === "http:") {
    url.port = DEFAULT_PORT;
  }

  // Chỉ giữ origin: người dùng có thể lỡ dán cả ".../api"
  return url.origin;
}

function readStoredServerUrl() {
  try {
    return localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

/** Địa chỉ máy chủ hiện tại (trên web/desktop đọc VITE_API_BASE_URL nếu có; trên APK đọc localStorage). */
export function getServerUrl() {
  if (!isNativeApp()) {
    return normalizeServerUrl(import.meta.env.VITE_API_BASE_URL || "");
  }
  return readStoredServerUrl() || import.meta.env.VITE_DEFAULT_SERVER_URL || "";
}

export function hasServerUrl() {
  return !isNativeApp() || Boolean(getServerUrl());
}

/** Ghép đường dẫn API với địa chỉ máy chủ. */
export function apiUrl(path) {
  const base = getServerUrl();
  if (!base || /^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`;
}

function applyAxiosBaseUrl() {
  const base = getServerUrl();
  if (base) {
    axios.defaults.baseURL = base;
    if (isNgrokUrl(base)) {
      axios.defaults.headers.common["ngrok-skip-browser-warning"] = "true";
    } else {
      delete axios.defaults.headers.common["ngrok-skip-browser-warning"];
    }
  } else {
    delete axios.defaults.baseURL;
    delete axios.defaults.headers.common["ngrok-skip-browser-warning"];
  }
}

function installFetchApiInterceptor() {
  if (typeof globalThis.fetch !== "function" || globalThis.__medigoFetchPatched) {
    return;
  }
  const nativeFetch = globalThis.fetch.bind(globalThis);
  globalThis.__medigoFetchPatched = true;

  globalThis.fetch = (input, init) => {
    const base = getServerUrl();
    if (!base) {
      return nativeFetch(input, init);
    }

    let targetInput = input;
    let targetUrl = typeof input === "string" ? input : input?.url || "";

    if (typeof input === "string" && input.startsWith("/api")) {
      targetUrl = apiUrl(input);
      targetInput = targetUrl;
    }

    const targetsConfiguredBackend =
      targetUrl.startsWith(base) || (typeof input === "string" && input.startsWith("/api"));

    if (!targetsConfiguredBackend || !isNgrokUrl(base)) {
      return nativeFetch(targetInput, init);
    }

    const headers = new Headers(
      init?.headers || (input instanceof Request ? input.headers : undefined),
    );
    if (!headers.has("ngrok-skip-browser-warning")) {
      headers.set("ngrok-skip-browser-warning", "true");
    }

    return nativeFetch(targetInput, { ...init, headers });
  };
}

export function setServerUrl(input) {
  const normalized = normalizeServerUrl(input);
  try {
    if (normalized) {
      localStorage.setItem(STORAGE_KEY, normalized);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    /* localStorage không khả dụng: vẫn dùng được trong phiên hiện tại */
  }
  applyAxiosBaseUrl();
  return normalized;
}

/**
 * Gọi GET /api/health để kiểm tra laptop có phản hồi không.
 * Trả về { ok: true } hoặc { ok: false, message }.
 */
export async function testServerConnection(input, timeoutMs = 5000) {
  const base = normalizeServerUrl(input);
  if (!base) {
    return { ok: false, message: "Địa chỉ không hợp lệ. Ví dụ: 192.168.1.10:8080" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers = isNgrokUrl(base) ? { "ngrok-skip-browser-warning": "true" } : undefined;
    const response = await fetch(`${base}/api/health`, {
      method: "GET",
      headers,
      signal: controller.signal,
    });
    const contentType = response.headers.get("content-type") || "";
    if (!response.ok || contentType.includes("text/html")) {
      return {
        ok: false,
        message: contentType.includes("text/html")
          ? "Đường dẫn trả về trang HTML thay vì API Backend (kiểm tra cảnh báo ngrok hoặc URL)."
          : `Máy chủ phản hồi lỗi ${response.status}. Hãy kiểm tra backend đã cập nhật bản mới chưa.`,
      };
    }
    return { ok: true, url: base };
  } catch (error) {
    return {
      ok: false,
      message:
        error?.name === "AbortError"
          ? "Hết thời gian chờ. Kiểm tra laptop và điện thoại cùng Wi-Fi, backend đang chạy và cổng 8080 đã mở trên tường lửa."
          : "Không kết nối được. Kiểm tra địa chỉ IP, cùng Wi-Fi, backend đang chạy và tường lửa.",
    };
  } finally {
    clearTimeout(timer);
  }
}

// Áp dụng ngay khi module được nạp (cho cả axios và fetch).
applyAxiosBaseUrl();
installFetchApiInterceptor();
