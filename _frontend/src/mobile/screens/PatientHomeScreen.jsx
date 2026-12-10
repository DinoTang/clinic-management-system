import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import Avatar from "../components/Avatar";
import { hideAppSplash } from "../appSplash";
import { getAppointments, getCachedAppointments } from "../services/patientApi";

const terminalStatuses = [
  "DaKham",
  "EXAMINED",
  "HoanTat",
  "DaHuy",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
  "KhongDen",
  "NO_SHOW",
  "QuaHan",
  "Đã khám",
  "Hoàn tất",
  "Đã hủy",
  "Không đến",
  "Quá hạn",
];

const upcomingStatusLabels = {
  DaDat: "Đã đặt lịch",
  BOOKED: "Đã đặt lịch",
  "Đã đặt": "Đã đặt lịch",
  DaDen: "Đã tiếp đón",
  ARRIVED: "Đã tiếp đón",
  "Đã đến": "Đã tiếp đón",
  DaKham: "Đã khám",
  EXAMINED: "Đã khám",
  "Đã khám": "Đã khám",
  HoanTat: "Hoàn tất khám",
  COMPLETED: "Hoàn tất khám",
  "Hoàn tất": "Hoàn tất khám",
  DaHuy: "Đã hủy",
  CANCELLED: "Đã hủy",
  "Đã hủy": "Đã hủy",
  KhongDen: "Không đến",
  NO_SHOW: "Không đến",
  "Không đến": "Không đến",
  QuaHan: "Quá hạn",
  "Quá hạn": "Quá hạn",
};

function hhmm(value) {
  return value ? String(value).slice(0, 5) : "";
}

function selectNextAppointment(data) {
  if (!Array.isArray(data)) return null;
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  const upcoming = data
    .filter(
      (appointment) =>
        !terminalStatuses.includes(appointment.status) &&
        !["DaKham", "HoanTat", "QuaHan"].includes(appointment.queueStatus) &&
        appointment.date >= today,
    )
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return upcoming[0] || null;
}

function PatientHomeScreen({ onNavigate, Icon, doctorGender = "MALE", patientId }) {
  const [nextAppointment, setNextAppointment] = useState(() =>
    patientId ? selectNextAppointment(getCachedAppointments(patientId)) : null,
  );
  const [loading, setLoading] = useState(
    () => !!patientId && !getCachedAppointments(patientId),
  );
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    if (!patientId) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;

    const fetchUpcoming = () => {
      getAppointments(patientId)
        .then((data) => {
          if (cancelled) return;
          const next = selectNextAppointment(data);
          setNextAppointment(next);
          if (
            next &&
            (next.queueNumber != null ||
              next.status === "DaDen" ||
              next.status === "ARRIVED" ||
              next.status === "Đã đến")
          ) {
            setShowQr(false);
          }
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          if (!getCachedAppointments(patientId)) {
            setNextAppointment(null);
          }
          setLoading(false);
        });
    };

    fetchUpcoming();
    const interval = setInterval(fetchUpcoming, 4000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [patientId]);

  // Lịch khám đầu tiên đã có (từ cache hoặc máy chủ) → gỡ màn chờ MediGo.
  useEffect(() => {
    if (!loading) hideAppSplash();
  }, [loading]);

  const doneStatuses = ["HoanTat", "COMPLETED", "Hoàn tất", "EXAMINED", "Đã khám"];
  const arrivedStatuses = ["DaDen", "ARRIVED", "Đã đến"];
  const isDone = (apt) =>
    doneStatuses.includes(apt.status) || apt.queueStatus === "DaKham" || apt.queueStatus === "HoanTat";
  const isDeferred = (apt) => apt.deferred || (apt.deferCount && apt.deferCount > 0);

  let visitDate = null;
  if (nextAppointment) {
    const date = new Date(`${nextAppointment.date}T00:00:00`);
    visitDate = {
      weekday: new Intl.DateTimeFormat("vi-VN", { weekday: "long" })
        .format(date)
        .replace(/^./, (char) => char.toUpperCase()),
      dayMonth: `${date.getDate()} tháng ${date.getMonth() + 1}`,
    };
  }
  const queued = nextAppointment && (nextAppointment.queueNumber != null || arrivedStatuses.includes(nextAppointment.status));

  const menu = [
    { id: "appointments", label: "Lịch khám của tôi", hint: "Xem, đổi hoặc hủy lịch hẹn", icon: "calendar" },
    { id: "records", label: "Hồ sơ bệnh án", hint: "Kết quả các lần khám", icon: "records" },
    { id: "prescription", label: "Đơn thuốc", hint: "Thuốc và cách dùng", icon: "pill" },
    { id: "invoices", label: "Hóa đơn", hint: "Chi phí đã thanh toán", icon: "invoice" },
    { id: "profile", label: "Thông tin cá nhân", hint: "Số điện thoại, địa chỉ, tiền sử", icon: "shield" },
  ];

  return (
    <div className="home">
      <section aria-live="polite" className={`visit-pass${queued ? " is-queued" : ""}${!nextAppointment && !loading ? " is-empty" : ""}`}>
        {loading ? (
          <div className="visit-pass__main">
            <p className="visit-pass__label">Lịch khám sắp tới</p>
            <p className="visit-pass__loading">Đang tải lịch khám…</p>
          </div>
        ) : !nextAppointment ? (
          <div className="visit-pass__main">
            <p className="visit-pass__label">Lịch khám sắp tới</p>
            <h2 className="visit-pass__title">Bạn chưa có lịch khám nào</h2>
          </div>
        ) : queued ? (
          <>
            <div className="visit-pass__main">
              <p className="visit-pass__status">
                <span className="visit-pass__pulse" />
                {isDone(nextAppointment)
                  ? "Đã hoàn tất khám"
                  : nextAppointment.queueStatus === "DangKham"
                    ? "Đến lượt bạn, mời vào phòng"
                    : isDeferred(nextAppointment)
                      ? `Nhỡ lượt lần ${nextAppointment.deferCount || 1}, đang chờ gọi lại`
                      : "Đã tiếp đón, đang chờ gọi"}
              </p>
              <div className="visit-pass__queue">
                <strong>
                  {nextAppointment.queueNumber != null ? String(nextAppointment.queueNumber).padStart(2, "0") : "--"}
                </strong>
                <span>Số thứ tự của bạn</span>
              </div>
            </div>
            <div className="visit-pass__stub">
              <dl className="visit-pass__facts">
                <div><dt>Phòng</dt><dd>{nextAppointment.roomName || "Lễ tân sẽ báo"}</dd></div>
                <div><dt>Bác sĩ</dt><dd>{nextAppointment.doctorName || "Chưa phân công"}</dd></div>
              </dl>
              <p className="visit-pass__hint">
                {isDeferred(nextAppointment) && nextAppointment.queueStatus === "ChoKham"
                  ? "Bạn vắng mặt khi được gọi nên lượt đã chuyển xuống cuối hàng chờ. Số thứ tự giữ nguyên, hãy có mặt trước cửa phòng."
                  : "Chú ý loa gọi và màn hình trước cửa phòng khám."}
              </p>
            </div>
          </>
        ) : (
          <>
            <button className="visit-pass__main visit-pass__open" onClick={() => onNavigate("appointments")} type="button">
              <span className="visit-pass__label">Lịch khám sắp tới</span>
              <span className="visit-pass__date">
                <strong>{visitDate.weekday}, {visitDate.dayMonth}</strong>
                <span>
                  {hhmm(nextAppointment.time)}
                  {nextAppointment.endTime ? ` – ${hhmm(nextAppointment.endTime)}` : ""}
                </span>
              </span>
              <span className="visit-pass__chip">
                {upcomingStatusLabels[nextAppointment.status] || nextAppointment.status}
              </span>
            </button>
            <div className="visit-pass__stub">
              <div className="visit-pass__doctor">
                <span className="visit-pass__avatar">
                  <Avatar gender={doctorGender} type="doctor" />
                </span>
                <span>
                  <strong>{nextAppointment.doctorName || "Bác sĩ sẽ được phân công"}</strong>
                  <span>
                    {nextAppointment.specialtyName || "Chuyên khoa khám"}
                    {nextAppointment.roomName ? ` · ${nextAppointment.roomName}` : ""}
                  </span>
                </span>
              </div>
              <button className="visit-pass__qr" onClick={() => setShowQr(true)} type="button">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="3" height="3" />
                  <rect x="19" y="14" width="2" height="2" /><rect x="14" y="19" width="2" height="2" />
                  <rect x="18" y="18" width="3" height="3" />
                </svg>
                Hiện mã QR để check-in
              </button>
            </div>
          </>
        )}
      </section>

      <button className="home-book" onClick={() => onNavigate("booking")} type="button">
        <span className="home-book__plus" aria-hidden="true" />
        Đặt lịch khám mới
      </button>

      <nav aria-label="Dịch vụ của bạn" className="home-menu">
        {menu.map((item) => (
          <button className="home-menu__row" key={item.id} onClick={() => onNavigate(item.id)} type="button">
            <span className="home-menu__icon"><Icon name={item.icon} size={22} /></span>
            <span className="home-menu__text">
              <strong>{item.label}</strong>
              <span>{item.hint}</span>
            </span>
            <Icon name="chevron" size={18} />
          </button>
        ))}
      </nav>

      {showQr && nextAppointment && (
        <div className="qr-modal-backdrop" onClick={() => setShowQr(false)}>
          <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="qr-modal-header">
              <strong>Mã QR lịch hẹn</strong>
              <button className="qr-modal-close" onClick={() => setShowQr(false)} type="button" aria-label="Đóng">&#x2715;</button>
            </div>
            <div className="qr-modal-body">
              <QRCodeSVG
                value={nextAppointment.id}
                size={200}
                bgColor="#ffffff"
                fgColor="#133A6F"
                level="M"
                style={{ display: "block", margin: "0 auto" }}
              />
              <p className="qr-appointment-id">{nextAppointment.id}</p>
              <p className="qr-hint">Đưa mã này cho lễ tân quét để check-in.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PatientHomeScreen;
