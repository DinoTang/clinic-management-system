import { getLocalDateString } from "../../../utils/date.js";

export const SCHEDULE_API = "/api/doctor-schedules";
export const DOCTOR_API = "/api/doctors";
export const ROOM_API = "/api/rooms";

export const SHIFT_OPTIONS = [
  {
    id: "CA1",
    label: "Ca 1 (Sáng 1)",
    shortLabel: "Ca 1 · Sáng 1",
    period: "Sáng",
    startTime: "07:30",
    endTime: "09:30",
    timeRange: "07:30 - 09:30",
  },
  {
    id: "CA2",
    label: "Ca 2 (Sáng 2)",
    shortLabel: "Ca 2 · Sáng 2",
    period: "Sáng",
    startTime: "09:30",
    endTime: "11:30",
    timeRange: "09:30 - 11:30",
  },
  {
    id: "CA3",
    label: "Ca 3 (Chiều 1)",
    shortLabel: "Ca 3 · Chiều 1",
    period: "Chiều",
    startTime: "13:30",
    endTime: "15:30",
    timeRange: "13:30 - 15:30",
  },
  {
    id: "CA4",
    label: "Ca 4 (Chiều 2)",
    shortLabel: "Ca 4 · Chiều 2",
    period: "Chiều",
    startTime: "15:30",
    endTime: "17:30",
    timeRange: "15:30 - 17:30",
  },
];

export const normalizeHHmm = (timeStr) =>
  timeStr ? String(timeStr).trim().slice(0, 5) : "";

export const detectShiftId = (startTime, endTime) => {
  const start = normalizeHHmm(startTime);
  const end = normalizeHHmm(endTime);
  const matched = SHIFT_OPTIONS.find(
    (shift) => shift.startTime === start && shift.endTime === end,
  );
  return matched ? matched.id : "";
};

export const getShiftMeta = (startTime, endTime) => {
  const start = normalizeHHmm(startTime);
  const end = normalizeHHmm(endTime);
  const matched = SHIFT_OPTIONS.find(
    (shift) => shift.startTime === start && shift.endTime === end,
  );
  if (matched) return matched;
  return {
    id: "CUSTOM",
    label: "Khung giờ khác",
    shortLabel: "Khung giờ tùy chỉnh",
    period: start && start < "12:00" ? "Sáng" : "Chiều",
    startTime: start,
    endTime: end,
    timeRange: `${start || "--:--"} - ${end || "--:--"}`,
  };
};

export const SCHEDULE_STATUS_OPTIONS = [
  { value: "MoDangKy", label: "MoDangKy" },
  { value: "AVAILABLE", label: "AVAILABLE" },
  { value: "DaDay", label: "DaDay" },
  { value: "DaKetThuc", label: "DaKetThuc" },
  { value: "Huy", label: "Huy" },
];

export const getInitialScheduleForm = () => ({
  doctorId: "",
  roomId: "",
  examinationDate: getLocalDateString(),
  selectedShifts: ["CA1"],
  startTime: "07:30",
  endTime: "09:30",
  maxPatients: 10,
  status: "MoDangKy",
});
