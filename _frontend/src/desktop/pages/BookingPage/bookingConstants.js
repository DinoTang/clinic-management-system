/**
 * HẰNG SỐ & API DÙNG CHO TRANG ĐẶT LỊCH KHÁM BỆNH (PATIENT BOOKING PAGE)
 *
 * Các đường dẫn để dạng tương đối và được gọi qua axios. Trong app Android,
 * src/config/serverConfig.js đặt axios.defaults.baseURL = địa chỉ máy chủ đã
 * cấu hình, nên chúng tự trỏ đúng IP laptop (kể cả khi đổi địa chỉ lúc đang chạy).
 * Web/desktop không đặt baseURL nên vẫn đi qua proxy "/api" như cũ.
 */
import "../../../config/serverConfig";

export const SPECIALTY_API = "/api/specialties";
export const DOCTOR_API = "/api/doctors";
export const SCHEDULE_API = "/api/doctor-schedules";
export const APPOINTMENT_API = "/api/appointments";

export const createInitialBookingData = (today, patientProfile = null) => ({
  specialtyId: "",
  doctorId: "",
  examinationDate: today,
  selectedSchedule: null,
  patientId: patientProfile?.patientId || "BN001",
  patientName: patientProfile?.fullName || "",
  phoneNumber: patientProfile?.phone || "",
  reason: "",
});
