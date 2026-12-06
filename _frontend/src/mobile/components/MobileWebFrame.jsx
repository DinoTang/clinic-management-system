import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import "./MobileWebFrame.css";

/**
 * Khung mô phỏng điện thoại cho bản Web Mobile (deploy Vercel).
 * - Trên màn hình lớn (PC / Tablet): hiển thị khung máy ~414px căn giữa màn hình,
 *   giữ toàn bộ position: fixed và @container queries gói gọn bên trong màn hình máy.
 * - Trên màn hình điện thoại thật (<= 520px): tự ẩn viền, bung full 100% màn hình.
 *   Cho phép kéo xuống để pull-to-refresh, nhưng chặn kéo lên quá đáy để không kéo theo footer.
 */
function MobileWebFrame({ children }) {
  const stageRef = useRef(null);
  const [gmailPreview, setGmailPreview] = useState(null);
  const [gmailModalOpen, setGmailModalOpen] = useState(false);

  useEffect(() => {
    const onGmailEvent = (event) => {
      if (window.innerWidth <= 520 || !event?.detail) return;
      setGmailPreview(event.detail);
      setGmailModalOpen(false);
    };
    window.addEventListener("medigo:gmail-preview", onGmailEvent);
    return () => window.removeEventListener("medigo:gmail-preview", onGmailEvent);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    let lastY = 0;

    const findScrollableDown = (target) => {
      let el = target instanceof Element ? target : null;
      while (el && el !== stage) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          el.scrollHeight > el.clientHeight + 1
        ) {
          return el;
        }
        el = el.parentElement;
      }
      return null;
    };

    const onTouchStart = (e) => {
      if (e.touches.length === 1) {
        lastY = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e) => {
      if (window.innerWidth > 520 || e.touches.length !== 1) return;
      const currentY = e.touches[0].clientY;
      const deltaY = currentY - lastY;
      lastY = currentY;

      // Chỉ chặn kéo lên (deltaY < 0) khi không còn nội dung cuộn xuống được;
      // kéo xuống (deltaY >= 0) vẫn cho phép bình thường để dùng pull-to-refresh.
      if (deltaY < 0) {
        const scrollable = findScrollableDown(e.target);
        const canScrollDown =
          scrollable &&
          scrollable.scrollTop + scrollable.clientHeight < scrollable.scrollHeight - 1;
        if (!canScrollDown && e.cancelable) {
          e.preventDefault();
        }
      }
    };

    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });

    return () => {
      stage.removeEventListener("touchstart", onTouchStart);
      stage.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return (
    <div className="mobile-web-stage" ref={stageRef}>
      <div className="mobile-phone-chassis">
        <div className="mobile-phone-screen">
          <div className="iphone-dynamic-island" aria-hidden="true">
            <span className="iphone-island-speaker" />
            <span className="iphone-island-camera" />
          </div>
          {children}
          {gmailPreview && !gmailModalOpen && (
            <div
              className="iphone-gmail-banner"
              onClick={() => setGmailModalOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setGmailModalOpen(true);
              }}
            >
              <span className="iphone-gmail-icon" aria-hidden="true">M</span>
              <div className="iphone-gmail-copy">
                <div className="iphone-gmail-top">
                  <strong>Gmail</strong>
                  <span>bây giờ</span>
                </div>
                <p className="iphone-gmail-subject">
                  [MediGo Clinic] Xác nhận lịch hẹn #{gmailPreview.appointmentId || "Mới"}
                </p>
                <p className="iphone-gmail-meta">
                  {gmailPreview.toEmail
                    ? `Tới: ${gmailPreview.toEmail} · Chạm để xem`
                    : "Chạm để xem chi tiết email xác nhận"}
                </p>
              </div>
              <button
                aria-label="Đóng thông báo Gmail"
                className="iphone-gmail-close"
                onClick={(e) => {
                  e.stopPropagation();
                  setGmailPreview(null);
                }}
                type="button"
              >
                ×
              </button>
            </div>
          )}

          {gmailPreview && gmailModalOpen && (
            <div
              className="iphone-gmail-modal-backdrop"
              onClick={() => setGmailModalOpen(false)}
            >
              <div
                className="iphone-gmail-modal"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-label="Nội dung Gmail xác nhận đặt lịch"
              >
                <div className="iphone-gmail-modal-bar">
                  <span className="iphone-gmail-icon" aria-hidden="true">M</span>
                  <strong>Gmail — Hộp thư đến</strong>
                  <button
                    aria-label="Đóng"
                    className="iphone-gmail-close"
                    onClick={() => setGmailModalOpen(false)}
                    type="button"
                  >
                    ×
                  </button>
                </div>
                <div className="iphone-gmail-modal-body">
                  <h4>
                    [MediGo Clinic] Xác nhận đặt lịch hẹn khám #
                    {gmailPreview.appointmentId}
                  </h4>
                  <p className="iphone-gmail-address">
                    <b>Từ:</b> Phòng Khám Đa Khoa MediGo
                    <br />
                    <b>Đến:</b> {gmailPreview.toEmail || "Email bệnh nhân"}
                  </p>
                  <div className="iphone-gmail-details">
                    <div><span>Bệnh nhân:</span><b>{gmailPreview.patientName}</b></div>
                    <div><span>Chuyên khoa:</span><b>{gmailPreview.specialtyName || "—"}</b></div>
                    <div><span>Bác sĩ:</span><b>{gmailPreview.doctorName}</b></div>
                    {gmailPreview.roomDisplay && (
                      <div><span>Phòng khám:</span><b>{gmailPreview.roomDisplay}</b></div>
                    )}
                    <div><span>Ngày khám:</span><b>{gmailPreview.appointmentDate}</b></div>
                    <div><span>Giờ hẹn:</span><b>{gmailPreview.appointmentTime || "—"}</b></div>
                    <div><span>Lý do:</span><b>{gmailPreview.reason}</b></div>
                  </div>
                  {gmailPreview.appointmentId && (
                    <div className="iphone-gmail-qr">
                      <QRCodeSVG value={gmailPreview.appointmentId} size={96} />
                      <span>Mã check-in: {gmailPreview.appointmentId}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="iphone-home-indicator" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default MobileWebFrame;
