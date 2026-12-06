export default function BookingStepsNav({ step }) {
  const clampedStep = Math.min(Math.max(Number(step) || 1, 1), 4);
  const progressPercent = ((clampedStep - 1) / 3) * 100;

  return (
    <div className="steps-nav">
      <div className="steps-nav-track" aria-hidden="true">
        <div
          className="steps-nav-progress"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      <div
        className={`step-item ${step === 1 ? "active" : step > 1 ? "done" : ""}`}
      >
        <div className="step-number">{step > 1 ? "✓" : "1"}</div>
        <span className="step-label">Chọn Bác Sĩ</span>
      </div>
      <div
        className={`step-item ${step === 2 ? "active" : step > 2 ? "done" : ""}`}
      >
        <div className="step-number">{step > 2 ? "✓" : "2"}</div>
        <span className="step-label">Chọn Ca Trực</span>
      </div>
      <div
        className={`step-item ${step === 3 ? "active" : step > 3 ? "done" : ""}`}
      >
        <div className="step-number">{step > 3 ? "✓" : "3"}</div>
        <span className="step-label">Thông Tin BN</span>
      </div>
      <div className={`step-item ${step === 4 ? "active done" : ""}`}>
        <div className="step-number">4</div>
        <span className="step-label">Phiếu Hẹn</span>
      </div>
    </div>
  );
}
