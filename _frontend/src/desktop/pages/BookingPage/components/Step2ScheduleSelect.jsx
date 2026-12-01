import {
  getShiftMeta,
  normalizeHHmm,
} from "../../SchedulePage/scheduleConstants.js";

function getCurrentHHmm() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes(),
  ).padStart(2, "0")}`;
}

export default function Step2ScheduleSelect({
  today,
  bookingData,
  setBookingData,
  onDateChange,
  loading,
  availableSchedules,
  onBack,
  onNext,
}) {
  const nowHHmm = getCurrentHHmm();

  return (
    <div>
      <div className="form-group">
        <div>
          <label className="input-label">Ngày Khám Dự Kiến *</label>
          <input
            type="date"
            className="form-control"
            min={today}
            value={bookingData.examinationDate}
            onChange={onDateChange}
          />
        </div>

        <div>
          <label className="input-label">Chọn Ca Khám (4 ca/ngày):</label>
          {loading ? (
            <p style={{ color: "#64748b" }}>Đang nạp các ca trực...</p>
          ) : availableSchedules.length === 0 ? (
            <div
              style={{
                padding: "16px",
                background: "#fff3cd",
                borderRadius: "8px",
                color: "#856404",
              }}
            >
              Không có ca trực nào trong ngày này. Vui lòng chọn ngày khác!
            </div>
          ) : (
            <div className="schedules-grid">
              {availableSchedules.map((item) => {
                const shiftMeta = getShiftMeta(item.startTime, item.endTime);
                const maxSlots = Number(item.maxPatients ?? 0);
                const booked = Number(item.bookedCount ?? 0);
                const remaining =
                  item.remainingSlots !== undefined &&
                  item.remainingSlots !== null
                    ? Number(item.remainingSlots)
                    : Math.max(0, maxSlots - booked);
                const isEnded =
                  item.status === "DaKetThuc" ||
                  (Boolean(bookingData.examinationDate) &&
                    bookingData.examinationDate < today);
                const isPastToday =
                  bookingData.examinationDate === today &&
                  Boolean(shiftMeta.endTime) &&
                  normalizeHHmm(item.endTime) <= nowHHmm;
                const isFull = item.status === "DaDay" || remaining <= 0;
                const isClosed =
                  item.status !== "MoDangKy" && item.status !== "AVAILABLE";
                const isDisabled = isEnded || isPastToday || isFull || isClosed;
                const isSelected =
                  !isDisabled && bookingData.selectedSchedule?.id === item.id;
                const roomCode = item.roomId || item.room?.id || "N/A";
                const roomLabel = item.room?.roomName
                  ? `${roomCode} - ${item.room.roomName}`
                  : roomCode;

                return (
                  <div
                    key={item.id}
                    className={`schedule-card ${isSelected ? "selected" : ""} ${
                      isDisabled ? "is-disabled" : ""
                    }`}
                    onClick={() => {
                      if (isDisabled) return;
                      setBookingData((prev) => ({
                        ...prev,
                        selectedSchedule: item,
                      }));
                    }}
                  >
                    <div className="schedule-card-top">
                      <h4>{shiftMeta.shortLabel}</h4>
                      {isEnded || isPastToday ? (
                        <span className="slot-badge slot-expired">
                          {isEnded ? "Đã kết thúc" : "Đã qua giờ"}
                        </span>
                      ) : isFull ? (
                        <span className="slot-badge slot-full">Hết slot</span>
                      ) : (
                        <span className="slot-badge slot-available">
                          Còn {remaining}/{maxSlots} slot
                        </span>
                      )}
                    </div>
                    <p className="schedule-time-range">{shiftMeta.timeRange}</p>
                    <p>
                      Phòng: <span className="badge-room">{roomLabel}</span>
                    </p>
                    <p style={{ fontSize: "12px", color: "#64748b" }}>
                      Mã ca: <b>{item.id}</b> · Đã đặt: {booked}/{maxSlots}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="button-row">
        <button className="btn-secondary" onClick={onBack}>
          ⬅ Quay lại
        </button>
        <button
          className="btn-primary"
          disabled={!bookingData.selectedSchedule}
          onClick={onNext}
        >
          Tiếp tục: Điền thông tin BN ➔
        </button>
      </div>
    </div>
  );
}
