/**
 * HẰNG SỐ & ĐỊA CHỈ API DÙNG CHO TRANG TIẾP ĐÓN BỆNH NHÂN (RECEPTION PAGE)
 */

export const RECEPTION_API = "/api/receptions";
export const CHECKIN_API = "/api/checkin";
export const ROOM_API = "/api/rooms";
export const DOCTOR_API = "/api/doctors";
export const PATIENT_API = "/api/patients";
export const SPECIALTY_API = "/api/specialties";
export const SCHEDULE_API = "/api/doctor-schedules";

export const FALLBACK_SPECIALTIES = [
  { id: "CK_NOI", name: "Chuyên Khoa Nội Tổng Quát" },
  { id: "CK_NHI", name: "Chuyên Khoa Nhi" },
  { id: "CK_TIM", name: "Chuyên Khoa Tim Mạch" },
  { id: "CK_RHM", name: "Chuyên Khoa Răng Hàm Mặt" },
  { id: "CK_MAT", name: "Chuyên Khoa Mắt" },
];

export const DEFAULT_NORMAL_VITALS = {
  pulse: "75",
  temperature: "36.5",
  bloodPressure: "120/80",
  weight: "60",
  height: "165",
};

export const createInitialFormData = (today, loggedInStaffId = "") => ({
  patientId: "",
  employeeId: loggedInStaffId || "",
  roomId: "",
  doctorId: "",
  appointmentId: "",
  receptionDate: today,
  receptionType: "",
  initialSymptoms: "",
  patientName: "",
  patientPhone: "",
  patientGender: "Nam",
  patientDob: "",
  patientAddress: "",
  ...DEFAULT_NORMAL_VITALS,
});
