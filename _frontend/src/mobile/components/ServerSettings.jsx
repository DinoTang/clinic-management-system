import { useRef, useState } from "react";
import {
  getServerUrl,
  normalizeServerUrl,
  setServerUrl,
  testServerConnection,
} from "../../config/serverConfig";
import "./ServerSettings.css";

const TAPS_TO_OPEN = 10;

function displayHost(url) {
  return url.replace(/^https?:\/\//, "");
}

function ServerSettings({ onSaved }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState(null); // { type: "ok" | "error" | "info", text }
  const [testing, setTesting] = useState(false);
  const cornerTaps = useRef(0);

  const handleCornerTap = () => {
    cornerTaps.current += 1;
    if (cornerTaps.current < TAPS_TO_OPEN) return;
    cornerTaps.current = 0;
    setDraft(displayHost(getServerUrl()));
    setStatus(null);
    setOpen(true);
  };

  const runTest = async () => {
    setTesting(true);
    setStatus({ type: "info", text: "Đang kiểm tra..." });
    const result = await testServerConnection(draft);
    setTesting(false);
    setStatus(
      result.ok
        ? { type: "ok", text: `Kết nối thành công tới ${displayHost(result.url)}` }
        : { type: "error", text: result.message },
    );
    return result.ok;
  };

  const save = () => {
    const normalized = normalizeServerUrl(draft);
    if (!normalized) {
      setStatus({ type: "error", text: "Địa chỉ không hợp lệ. Ví dụ: 192.168.1.10:8080" });
      return;
    }
    const saved = setServerUrl(normalized);
    setOpen(false);
    onSaved?.(saved);
  };

  return (
    <>
      <button
        aria-label="Chạm 10 lần để mở cài đặt địa chỉ máy chủ"
        className="server-settings-corner"
        onClick={handleCornerTap}
        type="button"
      />

      {open && (
        <div className="server-sheet-backdrop" onClick={() => setOpen(false)}>
          <section
            aria-labelledby="server-sheet-title"
            aria-modal="true"
            className="server-sheet"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <h2 id="server-sheet-title">Địa chỉ máy chủ</h2>
            <p className="server-sheet-hint">
              Nhập địa chỉ IP của laptop đang chạy backend (cùng mạng Wi-Fi với
              điện thoại). Xem IP bằng lệnh <code>ipconfig</code> trên laptop.
            </p>

            <label className="server-sheet-field">
              <span>http://</span>
              <input
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                inputMode="url"
                onChange={(event) => {
                  setDraft(event.target.value);
                  setStatus(null);
                }}
                onKeyDown={(event) => event.key === "Enter" && runTest()}
                placeholder="192.168.1.10:8080"
                spellCheck={false}
                value={draft}
              />
            </label>

            {status && (
              <p className={`server-sheet-status is-${status.type}`} role="status">
                {status.text}
              </p>
            )}

            <div className="server-sheet-actions">
              <button
                className="server-sheet-secondary"
                disabled={testing || !draft.trim()}
                onClick={runTest}
                type="button"
              >
                {testing ? "Đang kiểm tra..." : "Kiểm tra kết nối"}
              </button>
              <button
                className="server-sheet-primary"
                disabled={testing || !draft.trim()}
                onClick={save}
                type="button"
              >
                Lưu
              </button>
            </div>

            <button
              className="server-sheet-close"
              onClick={() => setOpen(false)}
              type="button"
            >
              Đóng
            </button>
          </section>
        </div>
      )}
    </>
  );
}

export default ServerSettings;
