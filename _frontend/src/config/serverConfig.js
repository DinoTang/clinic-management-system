import axios from "axios";
import { Capacitor } from "@capacitor/core";

/**
 * Cấu hình địa chỉ máy chủ backend cho app Android (MediGo).
 *
 * - Web / Electron (desktop): giữ nguyên đường dẫn tương đối "/api/..."
 *   (đi qua proxy của Vite hoặc Electron), không thay đổi gì.
 * - App Android (Capacitor): không có proxy, nên mọi lời gọi /api phải
 *   trỏ tới địa chỉ laptop đang chạy backend, ví dụ http://192.168.1.10:8080.
 *   Địa chỉ này do người dùng nhập trong app và lưu ở localStorage, nên khi
 *   IP laptop đổi chỉ cần sửa trong app, không phải build lại APK.
 */

const STORAGE_KEY = "medigo-server-url";
const DEFAULT_PORT = "8080";

export const isNativeApp = () => Capacitor.isNativePlatform();

export const isAndroidApp = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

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

/** Địa chỉ máy chủ hiện tại ("" trên web/desktop hoặc khi chưa cấu hình). */
export function getServerUrl() {
  if (!isNativeApp()) return "";
  return readStoredServerUrl() || import.meta.env.VITE_DEFAULT_SERVER_URL || "";
}

export function hasServerUrl() {
  return !isNativeApp() || Boolean(getServerUrl());
}

/** Ghép đường dẫn API với địa chỉ máy chủ (chỉ có tác dụng trong app Android). */
export function apiUrl(path) {
  const base = getServerUrl();
  if (!base || /^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith("/") ? "" : "/"}${path}`;
}

function applyAxiosBaseUrl() {
  if (!isNativeApp()) return;
  const base = getServerUrl();
  if (base) {
    axios.defaults.baseURL = base;
  } else {
    delete axios.defaults.baseURL;
  }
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
    const response = await fetch(`${base}/api/health`, {
      method: "GET",
      signal: controller.signal,
    });
    if (!response.ok) {
      return {
        ok: false,
        message: `Máy chủ phản hồi lỗi ${response.status}. Hãy kiểm tra backend đã cập nhật bản mới chưa.`,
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

// Áp dụng ngay khi module được nạp (trước mọi lời gọi axios phía bệnh nhân).
applyAxiosBaseUrl();
