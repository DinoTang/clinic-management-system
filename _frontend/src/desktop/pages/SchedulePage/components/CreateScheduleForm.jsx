import { SCHEDULE_STATUS_OPTIONS } from "../scheduleConstants.js";
import { ShiftPicker } from "./ShiftPicker.jsx";

export function CreateScheduleForm({
  formData,
  errors,
  doctors,
  availableRooms,
  loadingRooms,
  onDoctorChange,
  onChange,
  onToggleShift,
  onSelectShifts,
  onSubmit,
}) {
  const selectedShifts = Array.isArray(formData.selectedShifts)
    ? formData.selectedShifts
    : [];

  return (
    <div className="card-box" style={{ height: "fit-content" }}>
      <h2 className="card-title">Tạo Lịch Trực Mới</h2>
      <form className="form-group" onSubmit={onSubmit} noValidate>
        <div>
          <label className="input-label">Bác Sĩ *</label>
          <select
            className={`form-control ${errors.doctorId ? "input-error" : ""}`}
            name="doctorId"
            value={formData.doctorId}
            onChange={onDoctorChange}
          >
            <option value="">-- Chọn bác sĩ --</option>
            {doctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.id} -{" "}
                {doc.fullName ||
                  doc.name ||
                  (doc.user && doc.user.fullName) ||
                  "Bác sĩ"}
              </option>
            ))}
          </select>
          {errors.doctorId && (
            <span className="error-text">{errors.doctorId}</span>
          )}
        </div>

        <div>
          <label className="input-label">Phòng Khám *</label>
          <select
            className={`form-control ${errors.roomId ? "input-error" : ""}`}
            name="roomId"
            value={formData.roomId}
            onChange={onChange}
            disabled={!formData.doctorId || loadingRooms}
          >
            <option value="">
              {loadingRooms
                ? "-- Đang tải phòng... --"
                : !formData.doctorId
                  ? "-- Vui lòng chọn Bác sĩ trước --"
                  : availableRooms.length === 0
                    ? "-- Không có phòng cùng chuyên khoa --"
                    : "-- Chọn phòng khám --"}
            </option>
            {availableRooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} - {r.roomName}
              </option>
            ))}
          </select>
          {errors.roomId && <span className="error-text">{errors.roomId}</span>}
        </div>

        <div>
          <label className="input-label">Ngày Khám *</label>
          <input
            className={`form-control ${errors.examinationDate ? "input-error" : ""}`}
            type="date"
            name="examinationDate"
            value={formData.examinationDate}
            onChange={onChange}
          />
          {errors.examinationDate && (
            <span className="error-text">{errors.examinationDate}</span>
          )}
        </div>

        <div>
          <label className="input-label">
            Chọn Ca Trực (4 ca/ngày) *
          </label>
          <ShiftPicker
            selectedIds={selectedShifts}
            onToggle={onToggleShift}
            onSelectPreset={onSelectShifts}
            allowPresets
            error={errors.selectedShifts}
          />
        </div>

        <div className="form-row">
          <div>
            <label className="input-label">Số Slot / Ca (BN tối đa) *</label>
            <input
              className={`form-control ${errors.maxPatients ? "input-error" : ""}`}
              type="number"
              name="maxPatients"
              min="1"
              max="100"
              value={formData.maxPatients}
              onChange={onChange}
            />
            {errors.maxPatients && (
              <span className="error-text">{errors.maxPatients}</span>
            )}
          </div>
          <div>
            <label className="input-label">Trạng Thái</label>
            <select
              className="form-control"
              name="status"
              value={formData.status}
              onChange={onChange}
            >
              {SCHEDULE_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button type="submit" className="btn-submit">
          + Tạo {selectedShifts.length > 0 ? `${selectedShifts.length} ` : ""}Ca
          Trực
        </button>
      </form>
    </div>
  );
}
