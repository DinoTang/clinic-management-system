import { useEffect, useMemo, useState } from "react";
import Paginate from "../../../../layouts/components/Paginate.jsx";
import { getShiftMeta } from "../scheduleConstants.js";

const PAGE_SIZE = 10;

export function ScheduleListTable({
  searchTerm,
  setSearchTerm,
  loading,
  filteredSchedules,
  onOpenEditModal,
  onDeleteSchedule,
}) {
  const [page, setPage] = useState(0);

  const totalPages = Math.max(1, Math.ceil(filteredSchedules.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
  }, [page, safePage]);

  const pagedSchedules = useMemo(
    () =>
      filteredSchedules.slice(
        safePage * PAGE_SIZE,
        (safePage + 1) * PAGE_SIZE,
      ),
    [filteredSchedules, safePage],
  );

  const paginationData = {
    empty: filteredSchedules.length === 0,
    first: safePage === 0,
    last: safePage >= totalPages - 1,
    totalPages,
  };

  return (
    <div className="card-box-table">
      <div className="table-header-bar">
        <h2
          style={{
            fontSize: "18px",
            margin: 0,
            color: "#0d47a1",
            fontWeight: 600,
          }}
        >
          Danh Sách Lịch Trực
        </h2>
        <input
          type="text"
          className="search-input"
          placeholder="Tìm theo mã lịch, phòng, bác sĩ..."
          value={searchTerm}
          onChange={(e) => {
            setPage(0);
            setSearchTerm(e.target.value);
          }}
        />
      </div>

      <div className="table-scroll-wrapper">
        <table className="schedule-table">
          <thead>
            <tr>
              <th>Mã Lịch</th>
              <th>Phòng</th>
              <th>Bác Sĩ</th>
              <th>Ngày Khám</th>
              <th>Ca Trực</th>
              <th>Slot (Còn / Tổng)</th>
              <th>Trạng Thái</th>
              <th>Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan="8"
                  style={{
                    textAlign: "center",
                    padding: "24px",
                    color: "#64748b",
                  }}
                >
                  Đang nạp dữ liệu...
                </td>
              </tr>
            ) : filteredSchedules.length === 0 ? (
              <tr>
                <td
                  colSpan="8"
                  style={{
                    textAlign: "center",
                    padding: "24px",
                    color: "#64748b",
                  }}
                >
                  Không tìm thấy lịch trực phù hợp
                </td>
              </tr>
            ) : (
              pagedSchedules.map((item) => {
                const shiftMeta = getShiftMeta(item.startTime, item.endTime);
                const maxSlots = Number(item.maxPatients ?? 0);
                const booked = Number(item.bookedCount ?? 0);
                const remaining =
                  item.remainingSlots !== undefined &&
                  item.remainingSlots !== null
                    ? Number(item.remainingSlots)
                    : Math.max(0, maxSlots - booked);
                const roomCode = item.roomId || item.room?.id || "N/A";
                const isEnded = item.status === "DaKetThuc";
                const isCancelled = item.status === "Huy";
                const isOpenStatus =
                  !isEnded &&
                  !isCancelled &&
                  (item.status === "MoDangKy" || item.status === "AVAILABLE") &&
                  remaining > 0;
                const statusBadgeClass = isOpenStatus
                  ? "badge-available"
                  : isEnded
                    ? "badge-ended"
                    : !isCancelled && (item.status === "DaDay" || remaining <= 0)
                      ? "badge-full"
                      : "badge-other";
                const statusLabel = isEnded
                  ? "Đã kết thúc"
                  : !isCancelled && (item.status === "DaDay" || remaining <= 0)
                    ? "Hết slot (DaDay)"
                    : item.status;
                return (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>
                      <span className="badge-room">{roomCode}</span>
                    </td>
                    <td>{item.doctor ? item.doctor.id : "N/A"}</td>
                    <td>{item.examinationDate}</td>
                    <td style={{ color: "#334155" }}>
                      <div style={{ fontWeight: 600 }}>
                        {shiftMeta.shortLabel}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        {shiftMeta.timeRange}
                      </div>
                    </td>
                    <td>
                      <div
                        style={{
                          fontWeight: 600,
                          color: remaining > 0 ? "#0f766e" : "#dc2626",
                        }}
                      >
                        Còn {remaining}/{maxSlots}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>
                        Đã đặt: {booked}
                      </div>
                    </td>
                    <td>
                      <span className={`badge-status ${statusBadgeClass}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td>
                      <div
                        style={{
                          display: "flex",
                          gap: "6px",
                          justifyContent: "center",
                        }}
                      >
                        <button
                          className="btn-edit-action"
                          onClick={() => onOpenEditModal(item)}
                        >
                          Sửa
                        </button>
                        <button
                          className="btn-delete"
                          onClick={() => onDeleteSchedule(item.id)}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!loading && filteredSchedules.length > 0 && (
        <div style={{ flexShrink: 0 }}>
          <Paginate data={paginationData} page={safePage} setPage={setPage} />
        </div>
      )}
    </div>
  );
}
