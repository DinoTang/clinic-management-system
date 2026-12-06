import axios from "axios";
import { useEffect, useState, useMemo } from "react";
import Swal from "sweetalert2";
import { getCollectionData } from "../../../utils/apiResponse.js";
import {
  SCHEDULE_API,
  DOCTOR_API,
  ROOM_API,
  SHIFT_OPTIONS,
  getInitialScheduleForm,
} from "./scheduleConstants.js";

export function useDoctorSchedule() {
  const [schedules, setSchedules] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // State cho form Thêm mới bên trái
  const [formData, setFormData] = useState(getInitialScheduleForm);
  const [errors, setErrors] = useState({});

  // State quản lý Modal Sửa
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState(getInitialScheduleForm);
  const [editErrors, setEditErrors] = useState({});
  const [editAvailableRooms, setEditAvailableRooms] = useState([]);
  const [editLoadingRooms, setEditLoadingRooms] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState(null);

  const fetchSchedules = () => {
    axios
      .get(SCHEDULE_API)
      .then((res) => {
        setSchedules(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchSchedules();

    axios
      .get(DOCTOR_API, { params: { page: 0, size: 200 } })
      .then((res) => setDoctors(getCollectionData(res.data)))
      .catch((err) => console.error("Lỗi nạp bác sĩ:", err));
  }, []);

  // Nút Làm mới: xóa trắng form thêm và tải lại danh sách
  const handleFullRefresh = () => {
    setLoading(true);
    fetchSchedules();
    setFormData(getInitialScheduleForm());
    setAvailableRooms([]);
    setErrors({});
  };

  // Helper lọc phòng theo bác sĩ
  const fetchRoomsForDoctor = async (doctorId, fallbackSpecialtyId = "") => {
    if (!doctorId) return [];
    const doc = doctors.find((d) => d.id === doctorId);
    const specialtyId =
      doc?.departmentId ||
      doc?.specialtyId ||
      doc?.specialty?.id ||
      fallbackSpecialtyId;
    if (specialtyId) {
      try {
        const res = await axios.get(ROOM_API, { params: { page: 0, size: 200 } });
        return getCollectionData(res.data).filter((room) => {
          const roomSpecialtyId =
            room.departmentId ||
            room.specialtyId ||
            room.machuyenkhoa ||
            room.specialty?.id;
          return String(roomSpecialtyId) === String(specialtyId);
        });
      } catch (err) {
        console.error("Lỗi tải phòng:", err);
        return [];
      }
    }
    return [];
  };

  // Xử lý đổi bác sĩ trên Form Thêm Mới
  const handleDoctorChange = async (e) => {
    const selectedDoctorId = e.target.value;
    setFormData((prev) => ({
      ...prev,
      doctorId: selectedDoctorId,
      roomId: "",
    }));
    if (errors.doctorId) setErrors((prev) => ({ ...prev, doctorId: "" }));

    setLoadingRooms(true);
    const rooms = await fetchRoomsForDoctor(selectedDoctorId);
    setAvailableRooms(rooms);
    setLoadingRooms(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleToggleShift = (shiftId) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.selectedShifts)
        ? prev.selectedShifts
        : [];
      const exists = current.includes(shiftId);
      const next = exists
        ? current.filter((id) => id !== shiftId)
        : [...current, shiftId];
      return { ...prev, selectedShifts: next };
    });
    if (errors.selectedShifts) {
      setErrors((prev) => ({ ...prev, selectedShifts: "" }));
    }
  };

  const handleSelectShifts = (shiftIds) => {
    setFormData((prev) => ({ ...prev, selectedShifts: shiftIds }));
    if (errors.selectedShifts) {
      setErrors((prev) => ({ ...prev, selectedShifts: "" }));
    }
  };

  // Validation chung
  const validate = (data, isCreate = false) => {
    const errs = {};
    if (!data.doctorId) errs.doctorId = "Vui lòng chọn bác sĩ";
    if (!data.roomId) errs.roomId = "Vui lòng chọn phòng khám";
    if (!data.examinationDate) errs.examinationDate = "Vui lòng chọn ngày khám";
    if (isCreate) {
      if (!data.selectedShifts || data.selectedShifts.length === 0) {
        errs.selectedShifts = "Vui lòng chọn ít nhất 1 ca trực";
      }
    } else {
      if (!data.startTime) errs.startTime = "Vui lòng chọn ca trực";
      if (!data.endTime) errs.endTime = "Vui lòng chọn ca trực";
      if (data.startTime && data.endTime && data.startTime >= data.endTime) {
        errs.endTime = "Giờ kết thúc phải sau giờ bắt đầu";
      }
    }
    const patients = Number(data.maxPatients);
    if (!data.maxPatients || isNaN(patients) || patients <= 0) {
      errs.maxPatients = "Số slot tối đa phải lớn hơn 0";
    }
    return errs;
  };

  const formatTimePayload = (t) => (t && t.length === 5 ? `${t}:00` : t);

  // Thêm lịch trực mới (tạo 1 hoặc nhiều ca trong ngày)
  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    const valErrors = validate(formData, true);
    if (Object.keys(valErrors).length > 0) {
      setErrors(valErrors);
      return;
    }

    const shiftsToCreate = SHIFT_OPTIONS.filter((shift) =>
      formData.selectedShifts.includes(shift.id),
    );

    const createdIds = [];
    const failedMessages = [];

    for (const shift of shiftsToCreate) {
      const payload = {
        doctor: { id: formData.doctorId },
        roomId: formData.roomId,
        examinationDate: formData.examinationDate,
        startTime: formatTimePayload(shift.startTime),
        endTime: formatTimePayload(shift.endTime),
        maxPatients: Number(formData.maxPatients),
        status: formData.status,
        deleted: false,
      };
      try {
        await axios.post(SCHEDULE_API, payload);
        createdIds.push(shift.id);
      } catch (err) {
        console.error(err);
        const msg = err.response?.data?.message || "Lỗi thêm lịch trực";
        failedMessages.push(`${shift.shortLabel}: ${msg}`);
      }
    }

    if (failedMessages.length === 0) {
      Swal.fire({
        icon: "success",
        title: "Tạo lịch trực thành công",
        text: `Đã tạo thành công ${createdIds.length} ca trực!`,
        timer: 2000,
        showConfirmButton: true,
      });
      setFormData(getInitialScheduleForm());
      setAvailableRooms([]);
      setErrors({});
      fetchSchedules();
      return;
    }

    if (createdIds.length > 0) {
      fetchSchedules();
      setFormData((prev) => ({
        ...prev,
        selectedShifts: prev.selectedShifts.filter(
          (id) => !createdIds.includes(id),
        ),
      }));
      Swal.fire({
        icon: "warning",
        title: "Tạo lịch trực hoàn tất một phần",
        text: `Đã tạo ${createdIds.length} ca thành công, nhưng có ${failedMessages.length} ca bị lỗi: ${failedMessages.join("; ")}`,
        showConfirmButton: true,
      });
    } else {
      Swal.fire({
        icon: "error",
        title: "Không thể tạo lịch trực",
        text: failedMessages.join("; "),
        timer: 2500,
        showConfirmButton: true,
      });
    }
  };

  // Mở Modal Sửa khi click nút Sửa ở từng dòng
  const handleOpenEditModal = async (item) => {
    setEditingScheduleId(item.id);
    const docId = item.doctor?.id || item.doctorId || "";
    const fallbackSpecId =
      item.doctor?.departmentId ||
      item.doctor?.specialtyId ||
      item.doctor?.specialty?.id ||
      item.room?.specialty?.id ||
      "";

    setEditLoadingRooms(true);
    const rooms = await fetchRoomsForDoctor(docId, fallbackSpecId);
    setEditAvailableRooms(rooms);
    setEditLoadingRooms(false);

    const cleanTime = (t) => (t && t.length >= 5 ? t.substring(0, 5) : t || "");

    setEditFormData({
      doctorId: docId,
      roomId: item.roomId || item.room?.id || "",
      examinationDate:
        item.examinationDate || getInitialScheduleForm().examinationDate,
      startTime: cleanTime(item.startTime),
      endTime: cleanTime(item.endTime),
      maxPatients: item.maxPatients || 10,
      status: item.status || "MoDangKy",
    });
    setEditErrors({});
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
  };

  // Đổi bác sĩ trong Modal Sửa
  const handleEditDoctorChange = async (e) => {
    const selectedDoctorId = e.target.value;
    setEditFormData((prev) => ({
      ...prev,
      doctorId: selectedDoctorId,
      roomId: "",
    }));
    if (editErrors.doctorId)
      setEditErrors((prev) => ({ ...prev, doctorId: "" }));

    setEditLoadingRooms(true);
    const rooms = await fetchRoomsForDoctor(selectedDoctorId);
    setEditAvailableRooms(rooms);
    setEditLoadingRooms(false);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
    if (editErrors[name]) setEditErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleEditShiftSelect = (shiftId) => {
    const shift = SHIFT_OPTIONS.find((item) => item.id === shiftId);
    if (!shift) return;
    setEditFormData((prev) => ({
      ...prev,
      startTime: shift.startTime,
      endTime: shift.endTime,
    }));
    setEditErrors((prev) => ({ ...prev, startTime: "", endTime: "" }));
  };

  // Lưu cập nhật từ Modal
  const handleSaveEdit = (e) => {
    e.preventDefault();
    const valErrors = validate(editFormData, false);
    if (Object.keys(valErrors).length > 0) {
      setEditErrors(valErrors);
      return;
    }

    const payload = {
      id: editingScheduleId,
      doctor: { id: editFormData.doctorId },
      roomId: editFormData.roomId,
      examinationDate: editFormData.examinationDate,
      startTime: formatTimePayload(editFormData.startTime),
      endTime: formatTimePayload(editFormData.endTime),
      maxPatients: Number(editFormData.maxPatients),
      status: editFormData.status,
      deleted: false,
    };

    axios
      .put(`${SCHEDULE_API}/${editingScheduleId}`, payload)
      .then(() => {
        Swal.fire({
          icon: "success",
          title: "Cập nhật thành công",
          text: `Đã cập nhật lịch ${editingScheduleId}.`,
          timer: 2000,
          showConfirmButton: true,
        });
        setIsEditModalOpen(false);
        fetchSchedules();
      })
      .catch((err) => {
        console.error(err);
        Swal.fire({
          icon: "error",
          title: "Cập nhật thất bại",
          text: err.response?.data?.message || "Lỗi cập nhật lịch trực!",
          timer: 2000,
          showConfirmButton: true,
        });
      });
  };

  const handleDeleteSchedule = async (id) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Xác nhận xóa lịch trực",
      text: `Bạn có chắc chắn muốn xóa lịch trực ${id}?`,
      showCancelButton: true,
      confirmButtonText: "Xóa",
      cancelButtonText: "Hủy",
    });
    if (result.isConfirmed) {
      axios
        .delete(`${SCHEDULE_API}/${id}`)
        .then(() => {
          Swal.fire({
            icon: "success",
            title: "Xóa thành công",
            timer: 2000,
            showConfirmButton: true,
          });
          fetchSchedules();
        })
        .catch(() =>
          Swal.fire({
            icon: "error",
            title: "Xóa thất bại",
            text: "Lỗi xóa lịch trực!",
            timer: 2000,
            showConfirmButton: true,
          }),
        );
    }
  };

  const filteredSchedules = useMemo(() => {
    const query = searchTerm.toLowerCase();
    return schedules.filter((item) => {
      const scheduleId = item.id ? String(item.id).toLowerCase() : "";
      const roomId = (item.roomId || item.room?.id || "").toLowerCase();
      const doctorId =
        item.doctor && item.doctor.id ? item.doctor.id.toLowerCase() : "";
      const doctorName = (
        item.doctor?.fullName ||
        item.doctor?.user?.fullName ||
        ""
      ).toLowerCase();
      return (
        scheduleId.includes(query) ||
        roomId.includes(query) ||
        doctorId.includes(query) ||
        doctorName.includes(query)
      );
    });
  }, [schedules, searchTerm]);

  return {
    doctors,
    availableRooms,
    loading,
    loadingRooms,
    searchTerm,
    setSearchTerm,
    formData,
    errors,
    handleDoctorChange,
    handleChange,
    handleToggleShift,
    handleSelectShifts,
    handleCreateSchedule,
    handleFullRefresh,
    filteredSchedules,
    handleOpenEditModal,
    handleDeleteSchedule,
    isEditModalOpen,
    handleCloseEditModal,
    editingScheduleId,
    editFormData,
    editErrors,
    editAvailableRooms,
    editLoadingRooms,
    handleEditDoctorChange,
    handleEditChange,
    handleEditShiftSelect,
    handleSaveEdit,
  };
}
