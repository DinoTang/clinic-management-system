import { exchangeGoogleIdToken, resolveWebClientId } from "./googleAuthShared";

const GIS_SCRIPT_URL = "https://accounts.google.com/gsi/client";

let gisScriptPromise = null;

function loadGoogleIdentityScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Trình duyệt không khả dụng."));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }
  if (gisScriptPromise) return gisScriptPromise;

  gisScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => {
        if (window.google?.accounts?.id) resolve(window.google.accounts.id);
        else reject(new Error("Không khởi tạo được Google Sign-In."));
      });
      existing.addEventListener("error", () => {
        gisScriptPromise = null;
        reject(new Error("Không tải được thư viện đăng nhập Google."));
      });
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
      } else {
        gisScriptPromise = null;
        reject(new Error("Không khởi tạo được Google Sign-In."));
      }
    };
    script.onerror = () => {
      gisScriptPromise = null;
      reject(new Error("Không tải được thư viện đăng nhập Google."));
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

/**
 * Khởi tạo và render nút Google Sign-In (Google Identity Services) cho bản Web.
 * Luồng này nhận Google ID Token trực tiếp từ popup của Google rồi gửi qua
 * POST /api/auth/google-mobile nên hoạt động ổn định khi Frontend (Vercel) và
 * Backend (ngrok/VPS) khác domain (không phụ thuộc cookie session JSESSIONID).
 */
export async function mountWebGoogleButton({
  container,
  onStart,
  onSuccess,
  onError,
}) {
  if (!container) return;

  const [googleId, webClientId] = await Promise.all([
    loadGoogleIdentityScript(),
    resolveWebClientId(),
  ]);

  googleId.initialize({
    client_id: webClientId,
    callback: async (response) => {
      const idToken = response?.credential;
      if (!idToken) {
        onError?.(new Error("Google không trả về thông tin xác thực."));
        return;
      }
      onStart?.();
      try {
        const data = await exchangeGoogleIdToken(idToken);
        onSuccess?.(data);
      } catch (error) {
        onError?.(error);
      }
    },
  });

  container.innerHTML = "";
  const buttonWidth = Math.min(Math.max(container.clientWidth || 360, 260), 400);
  googleId.renderButton(container, {
    type: "standard",
    theme: "outline",
    size: "large",
    shape: "pill",
    text: "signin_with",
    logo_alignment: "left",
    locale: "vi",
    width: buttonWidth,
  });
}
