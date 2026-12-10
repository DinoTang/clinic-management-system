import axios from "axios";
import { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import { downloadTicketPdf } from "../../../utils/appointmentTicketPdf.js";
import { getCollectionData } from "../../../utils/apiResponse.js";
import { getLocalDateString } from "../../../utils/date.js";
import {
  getSymptomsBySpecialty,
  toggleSymptomText,
} from "../../constants/medicalConstants.js";
import {
  APPOINTMENT_API,
  createInitialBookingData,
  DOCTOR_API,
  SCHEDULE_API,
  SPECIALTY_API,
} from "./bookingConstants.js";

export function usePatientBooking(patientProfile = null) {
  const [step, setStep] = useState(1);
  const today = getLocalDateString();

  // Danh mục dữ liệu
  const [specialties, setSpecialties] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [filteredDoctors, setFilteredDoctors] = useState([]);
  const [availableSchedules, setAvailableSchedules] = useState([]);

  // Dữ liệu đặt lịch bệnh nhân lựa chọn
  const [bookingData, setBookingData] = useState(() =>
    createInitialBookingData(today, patientProfile),
  );

  const [bookingSuccessResult, setBookingSuccessResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const ticketRef = useRef(null);

  // Tải danh mục khoa & bác sĩ ban đầu
  useEffect(() => {
    axios
      .get(SPECIALTY_API)
      .then((res) => setSpecialties(getCollectionData(res.data)))
      .catch((err) => console.error("Lỗi tải chuyên khoa:", err));

    axios
      .get(DOCTOR_API, { params: { page: 0, size: 200 } })
      .then((res) => setDoctors(getCollectionData(res.data)))
      .catch((err) => console.error("Lỗi tải bác sĩ:", err));
  }, []);

  // Lọc bác sĩ theo chuyên khoa
  const handleSpecialtyChange = (e) => {
    const specId = e.target.value;
    setBookingData((prev) => ({
      ...prev,
      specialtyId: specId,
      doctorId: "",
      selectedSchedule: null,
    }));

    if (specId) {
      const filtered = doctors.filter(
        (d) =>
          d.departmentId === specId ||
          d.specialtyId === specId ||
          d.specialty?.id === specId,
      );
      setFilteredDoctors(filtered);
    } else {
      setFilteredDoctors([]);
    }
  };

  // Triệu chứng thường gặp theo chuyên khoa đang chọn
  const suggestedSymptoms = useMemo(() => {
    return getSymptomsBySpecialty(bookingData.specialtyId);
  }, [bookingData.specialtyId]);

  const handleToggleSymptom = (symp) => {
    setBookingData((prev) => ({
      ...prev,
      reason: toggleSymptomText(prev.reason, symp),
    }));
  };

  // Tìm kiếm các ca trực trong ngày của bác sĩ (hiển thị cả ca hết slot để BN biết tình trạng)
  const fetchAvailableSchedules = (doctorId, date) => {
    if (!doctorId || !date) return;
    setLoading(true);
    axios
      .get(`${SCHEDULE_API}/doctor/${doctorId}/date?date=${date}`)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        const sorted = list
          .filter((s) => s.status !== "Huy")
          .sort((a, b) =>
            String(a.startTime || "").localeCompare(String(b.startTime || "")),
          );
        setAvailableSchedules(sorted);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Lỗi nạp lịch trực:", err);
        setAvailableSchedules([]);
        setLoading(false);
      });
  };

  const handleDoctorChange = (e) => {
    const docId = e.target.value;
    setBookingData((prev) => ({
      ...prev,
      doctorId: docId,
      selectedSchedule: null,
    }));
    fetchAvailableSchedules(docId, bookingData.examinationDate);
  };

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setBookingData((prev) => ({
      ...prev,
      examinationDate: newDate,
      selectedSchedule: null,
    }));
    fetchAvailableSchedules(bookingData.doctorId, newDate);
  };

  // Xác nhận đặt lịch và gọi API lưu vào CSDL
  const handleConfirmBooking = () => {
    if (!bookingData.patientName.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Thiếu thông tin",
        text: "Vui lòng nhập họ và tên!",
        timer: 2000,
        showConfirmButton: true,
      });
      return;
    }
    if (!bookingData.phoneNumber.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Thiếu thông tin",
        text: "Vui lòng nhập số điện thoại!",
        timer: 2000,
        showConfirmButton: true,
      });
      return;
    }

    const { selectedSchedule, patientId, doctorId, examinationDate, reason } =
      bookingData;

    // Giờ hẹn mặc định lấy theo giờ bắt đầu ca trực
    const appointmentPayload = {
      patientId: patientId || "BN001",
      doctorId: doctorId,
      scheduleId: selectedSchedule.id,
      appointmentDate: examinationDate,
      appointmentTime: selectedSchedule.startTime,
      reason: reason || "Khám bệnh theo yêu cầu",
      status: "BOOKED",
    };

    setLoading(true);
    axios
      .post(APPOINTMENT_API, appointmentPayload)
      .then((res) => {
        const matchedDoc = doctors.find((d) => String(d.id) === String(doctorId));
        const doctorName =
          matchedDoc?.user?.fullName ||
          matchedDoc?.fullName ||
          matchedDoc?.name ||
          res.data?.doctorName ||
          "";

        setBookingSuccessResult({ ...res.data, doctorName });
        setStep(4); // Sang bước hoàn tất
        setLoading(false);

        const matchedSpec = specialties.find(
          (s) => String(s.id) === String(bookingData.specialtyId),
        );
        const roomCode = selectedSchedule?.roomId || selectedSchedule?.room?.id || "";
        const roomDisplay = selectedSchedule?.room?.roomName
          ? `${roomCode} - ${selectedSchedule.room.roomName}`
          : roomCode;
        window.dispatchEvent(
          new CustomEvent("medigo:gmail-preview", {
            detail: {
              appointmentId: res.data?.id || "",
              toEmail: patientProfile?.email || "",
              patientName:
                bookingData.patientName || patientProfile?.fullName || "Bệnh nhân",
              doctorName: doctorName || "Bác sĩ",
              specialtyName:
                matchedSpec?.specialtyName || matchedSpec?.name || "",
              roomDisplay,
              appointmentDate: examinationDate,
              appointmentTime: String(selectedSchedule?.startTime || "").slice(0, 5),
              reason: reason || "Khám bệnh theo yêu cầu",
            },
          }),
        );
      })
      .catch((err) => {
        console.error(err);
        Swal.fire({
          icon: "error",
          title: "Đặt lịch thất bại",
          text: err.response?.data?.message || "Lỗi khi đặt lịch khám!",
          timer: 2000,
          showConfirmButton: true,
        });
        setBookingData((prev) => ({ ...prev, selectedSchedule: null }));
        fetchAvailableSchedules(doctorId, examinationDate);
        setStep(2);
        setLoading(false);
      });
  };

  // Tải phiếu hẹn vừa đặt lịch thành file PDF để lưu lại hoặc in.
  const handleDownloadPdf = async () => {
    if (!bookingSuccessResult?.id) return;

    setExportingPdf(true);
    try {
      await downloadTicketPdf(
        ticketRef.current,
        `PhieuHen_${bookingSuccessResult.id}.pdf`,
      );
    } catch (err) {
      console.error("Lỗi tạo file PDF phiếu hẹn:", err);
      Swal.fire({
        icon: "error",
        title: "Không tạo được PDF",
        text: "Không tạo được file PDF phiếu hẹn: " + (err?.message || err),
        timer: 2000,
        showConfirmButton: true,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleResetBooking = () => {
    setStep(1);
    setBookingData(createInitialBookingData(today, patientProfile));
    setBookingSuccessResult(null);
  };

  return {
    today,
    step,
    setStep,
    specialties,
    doctors,
    filteredDoctors,
    availableSchedules,
    bookingData,
    setBookingData,
    bookingSuccessResult,
    loading,
    exportingPdf,
    ticketRef,
    suggestedSymptoms,
    handleSpecialtyChange,
    handleDoctorChange,
    handleDateChange,
    handleToggleSymptom,
    fetchAvailableSchedules,
    handleConfirmBooking,
    handleDownloadPdf,
    handleResetBooking,
  };
}
