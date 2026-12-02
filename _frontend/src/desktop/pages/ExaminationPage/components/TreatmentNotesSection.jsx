import {
  FOLLOW_UP_PRESETS,
  addWeeksToDate,
  buildFollowUpSummary,
} from "../../../../utils/followUp.js";

export default function TreatmentNotesSection({
  exam,
  setExam,
  examEditable,
  examDate,
  followUp,
  onSelectFollowUpPreset,
  onFollowUpDateChange,
  onFollowUpNoteChange,
}) {
  const minFollowUpDate = addWeeksToDate(examDate, 0) || examDate;
  const summary = buildFollowUpSummary(followUp);

  return (
    <div className="exam-form-section" style={{ marginTop: "12px" }}>
      <label htmlFor="ex-notes">
        Ghi chú điều trị <span className="exam-required">*</span>
      </label>
      <textarea
        id="ex-notes"
        rows="2"
        placeholder="Hướng điều trị, dặn dò, theo dõi..."
        value={exam.notes}
        disabled={!examEditable}
        onChange={(e) => setExam({ ...exam, notes: e.target.value })}
      />

      <div className="exam-followup-box">
        <div className="exam-followup-header">
          <label>Hẹn tái khám (tùy chọn)</label>
          {summary && (
            <span className="exam-followup-preview">
              Dự kiến: {summary}
            </span>
          )}
        </div>

        <div className="exam-followup-chips">
          {FOLLOW_UP_PRESETS.map((opt) => {
            const active = (followUp?.preset || "") === opt.value;
            return (
              <button
                key={opt.value || "none"}
                type="button"
                disabled={!examEditable}
                className={`exam-followup-chip${active ? " is-active" : ""}`}
                onClick={() => onSelectFollowUpPreset(opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {followUp?.preset && (
          <div className="exam-followup-fields">
            <div>
              <label htmlFor="ex-followup-date">Ngày hẹn tái khám</label>
              <input
                id="ex-followup-date"
                type="date"
                value={followUp.date || ""}
                min={minFollowUpDate}
                disabled={!examEditable}
                onChange={(e) => onFollowUpDateChange(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ex-followup-note">Dặn dò tái khám</label>
              <input
                id="ex-followup-note"
                type="text"
                placeholder="VD: Nhịn ăn sáng, mang KQ xét nghiệm..."
                value={followUp.note || ""}
                disabled={!examEditable}
                onChange={(e) => onFollowUpNoteChange(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
