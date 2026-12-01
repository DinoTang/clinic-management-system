import axios from "axios";
import { apiUrl } from "../../config/serverConfig";

/**
 * API phía bệnh nhân (mobile). Dùng chung axios instance để nhận
 * Authorization header mà PatientMobileApp đã set từ session.
 * Trong app Android, apiUrl() ghép thêm địa chỉ máy chủ đã cấu hình.
 */
const base = () => apiUrl("/api/patient");

export async function getProfile(patientId) {
  const { data } = await axios.get(`${base()}/${patientId}/profile`);
  return data;
}

export async function updateProfile(patientId, payload) {
  const { data } = await axios.put(`${base()}/${patientId}/profile`, payload);
  return data;
}

export async function getAppointments(patientId) {
  const { data } = await axios.get(`${base()}/${patientId}/appointments`);
  return data;
}

export async function cancelAppointment(appointmentId, patientId) {
  const { data } = await axios.put(
    `${base()}/appointments/${appointmentId}/cancel`,
    { patientId },
  );
  return data;
}

export async function getMedicalRecords(patientId) {
  const { data } = await axios.get(`${base()}/${patientId}/medical-records`);
  return data;
}

/** Trợ lý AI (Gemini qua backend). Trả về true nếu máy chủ đã bật trợ lý. */
export async function getAssistantStatus() {
  const { data } = await axios.get(apiUrl("/api/assistant/status"));
  return Boolean(data?.data?.available);
}

/**
 * Gửi câu hỏi cùng lịch sử gần nhất ([{ role: "user"|"assistant", content }]).
 * Trả về câu trả lời dạng chuỗi.
 */
export async function askAssistant(message, history = []) {
  const { data } = await axios.post(
    apiUrl("/api/assistant/chat"),
    { message, history },
    { timeout: 45000 },
  );
  return data?.data?.reply ?? "";
}

export function errorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}
