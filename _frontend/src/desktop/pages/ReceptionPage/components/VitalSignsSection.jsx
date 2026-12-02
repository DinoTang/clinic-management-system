import { DEFAULT_NORMAL_VITALS } from "../receptionConstants.js";

export default function VitalSignsSection({ formData, setFormData }) {
  return (
    <div style={{ marginTop: "14px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "6px",
        }}
      >
        <label
          className="input-label"
          style={{ color: "#0369a1", marginBottom: 0 }}
        >
          Đo Chỉ Số Sinh Hiệu (Mặc định người bình thường — sửa nếu có bất thường):
        </label>
        <button
          type="button"
          onClick={() =>
            setFormData((prev) => ({ ...prev, ...DEFAULT_NORMAL_VITALS }))
          }
          style={{
            border: "1px solid #bae6fd",
            background: "#f0f9ff",
            color: "#0369a1",
            borderRadius: "6px",
            padding: "3px 8px",
            fontSize: "11.5px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Điền chuẩn bình thường
        </button>
      </div>
      <div className="vitals-grid">
        <div className="vital-item">
          <label>Mạch (lần/phút)</label>
          <input
            type="number"
            placeholder={DEFAULT_NORMAL_VITALS.pulse}
            value={formData.pulse}
            onChange={(e) =>
              setFormData({ ...formData, pulse: e.target.value })
            }
          />
        </div>
        <div className="vital-item">
          <label>Nhiệt Độ (°C)</label>
          <input
            type="number"
            step="0.1"
            placeholder={DEFAULT_NORMAL_VITALS.temperature}
            value={formData.temperature}
            onChange={(e) =>
              setFormData({ ...formData, temperature: e.target.value })
            }
          />
        </div>
        <div className="vital-item">
          <label>Huyết Áp (mmHg)</label>
          <input
            type="text"
            placeholder={DEFAULT_NORMAL_VITALS.bloodPressure}
            value={formData.bloodPressure}
            onChange={(e) =>
              setFormData({ ...formData, bloodPressure: e.target.value })
            }
          />
        </div>
        <div className="vital-item">
          <label>Cân Nặng (kg)</label>
          <input
            type="number"
            step="0.1"
            placeholder={DEFAULT_NORMAL_VITALS.weight}
            value={formData.weight}
            onChange={(e) =>
              setFormData({ ...formData, weight: e.target.value })
            }
          />
        </div>
        <div className="vital-item">
          <label>Chiều Cao (cm)</label>
          <input
            type="number"
            step="0.1"
            placeholder={DEFAULT_NORMAL_VITALS.height}
            value={formData.height}
            onChange={(e) =>
              setFormData({ ...formData, height: e.target.value })
            }
          />
        </div>
      </div>
    </div>
  );
}
