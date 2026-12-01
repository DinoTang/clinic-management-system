import { SHIFT_OPTIONS } from "../scheduleConstants.js";

const SHIFT_GROUPS = [
  { key: "Sáng", title: "Buổi Sáng" },
  { key: "Chiều", title: "Buổi Chiều" },
];

/**
 * Reusable 4-shift selector (2 morning, 2 afternoon shifts).
 * Supports multi-select (create mode) and single-select (edit mode).
 */
export function ShiftPicker({
  selectedIds = [],
  onToggle,
  onSelectPreset,
  allowPresets = false,
  error,
}) {
  return (
    <div className="shift-picker-wrap">
      {allowPresets && onSelectPreset && (
        <div className="shift-preset-row">
          <button
            type="button"
            className="shift-preset-btn"
            onClick={() => onSelectPreset(SHIFT_OPTIONS.map((s) => s.id))}
          >
            Cả ngày (4 ca)
          </button>
          <button
            type="button"
            className="shift-preset-btn"
            onClick={() => onSelectPreset(["CA1", "CA2"])}
          >
            2 Ca Sáng
          </button>
          <button
            type="button"
            className="shift-preset-btn"
            onClick={() => onSelectPreset(["CA3", "CA4"])}
          >
            2 Ca Chiều
          </button>
        </div>
      )}

      <div className="shift-groups">
        {SHIFT_GROUPS.map((group) => (
          <div key={group.key} className="shift-group-block">
            <span className="shift-group-title">{group.title}</span>
            <div className="shift-picker-grid">
              {SHIFT_OPTIONS.filter((s) => s.period === group.key).map(
                (shift) => {
                  const isActive = selectedIds.includes(shift.id);
                  return (
                    <button
                      key={shift.id}
                      type="button"
                      className={`shift-chip-btn ${isActive ? "is-selected" : ""}`}
                      onClick={() => onToggle(shift.id)}
                    >
                      <span className="shift-chip-name">{shift.shortLabel}</span>
                      <span className="shift-chip-time">{shift.timeRange}</span>
                    </button>
                  );
                },
              )}
            </div>
          </div>
        ))}
      </div>

      {error && <span className="error-text">{error}</span>}
    </div>
  );
}
