import axios from "axios";
import { apiUrl } from "../../config/serverConfig";

/**
 * Lấy Google Web Client ID dùng chung cho cả app Android (native) và Web (GIS).
 * Ưu tiên VITE_GOOGLE_WEB_CLIENT_ID nếu có lúc build, còn không sẽ hỏi backend.
 */
export async function resolveWebClientId() {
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

/** Gửi Google ID Token lên backend để xác minh và đổi lấy JWT của MediGo. */
export async function exchangeGoogleIdToken(idToken) {
  const { data } = await axios.post(apiUrl("/api/auth/google-mobile"), { idToken });
  return data;
}
