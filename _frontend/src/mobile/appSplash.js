// Điều khiển màn chờ MediGo (#app-splash trong index.html).
// - hideAppSplash(): gỡ màn chờ khi giao diện bệnh nhân đã sẵn sàng (gọi nhiều lần cũng không sao).
// - showAppSplash(): bật lại màn chờ, ví dụ ngay sau khi đăng nhập, rồi trang chủ tự gỡ khi tải xong.
// Phần tử được giữ lại trong DOM (chỉ ẩn đi) để có thể bật lại.

const MIN_VISIBLE_MS = 700; // tránh chớp một cái rồi tắt khi dữ liệu về quá nhanh
const MAX_VISIBLE_MS = 10000; // phòng hờ: không bao giờ kẹt ở màn chờ

let shownAt = window.__appSplashStart || Date.now();
let visible = true;
let hideTimer = 0;
let safetyTimer = 0;

const getSplash = () => document.getElementById("app-splash");

export function hideAppSplash() {
  const el = getSplash();
  if (!el || !visible) return;
  visible = false;
  window.clearTimeout(safetyTimer);

  const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - shownAt));
  hideTimer = window.setTimeout(() => {
    el.classList.add("is-hidden");
    el.setAttribute("aria-hidden", "true");
  }, wait);
}

export function showAppSplash() {
  const el = getSplash();
  if (!el) return;
  window.clearTimeout(hideTimer);
  window.clearTimeout(safetyTimer);
  shownAt = Date.now();
  visible = true;
  el.classList.remove("is-hidden");
  el.removeAttribute("aria-hidden");
  safetyTimer = window.setTimeout(hideAppSplash, MAX_VISIBLE_MS);
}

window.__hideAppSplash = hideAppSplash;
