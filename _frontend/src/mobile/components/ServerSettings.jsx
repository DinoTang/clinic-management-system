import { useState } from "react";
import {
  getServerUrl,
  normalizeServerUrl,
  setServerUrl,
  testServerConnection,
} from "../../config/serverConfig";
import "./ServerSettings.css";

/**
 * Ô "Địa chỉ máy chủ" trong app Android: nhập IP laptop đang chạy backend,
 * bấm "Kiểm tra kết nối" rồi "Lưu". Chỉ hiển thị khi chạy trong app native.
 */
function ServerIcon({ size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="7" rx="2" />
      <rect x="3" y="13" width="18" height="7" rx="2" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </svg>
  );
}

function displayHost(url) {
  return url.replace(/^https?:\/\//, "");
}

function ServerSettings({ onSaved }) {
  const [currentUrl, setCurrentUrl] = useState(getServerUrl);
  const [open, setOpen] = useState(() => !getServerUrl());
  const [draft, setDraft] = useState(() => displayHost(getServerUrl()));
  const [status, setStatus] = useState(null); // { type: "ok" | "error" | "info", text }
  const [testing, setTesting] = useState(false);

  const openSheet = () => {
    setDraft(displayHost(currentUrl));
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

  const save = async () => {
    const normalized = normalizeServerUrl(draft);
    if (!normalized) {
      setStatus({ type: "error", text: "Địa chỉ không hợp lệ. Ví dụ: 192.168.1.10:8080" });
      return;
    }
    const saved = setServerUrl(normalized);
    setCurrentUrl(saved);
    setDraft(displayHost(saved));
    setOpen(false);
    onSaved?.(saved);
  };

  return (
    <>
      <button
        aria-label={currentUrl ? "Cấu hình địa chỉ máy chủ" : "Chưa cấu hình máy chủ"}
        className={`server-chip${currentUrl ? " server-chip-icon" : " server-chip-warning"}`}
        onClick={openSheet}
        title={currentUrl ? "Cấu hình địa chỉ máy chủ" : "Chưa cấu hình máy chủ"}
        type="button"
      >
        <ServerIcon size={currentUrl ? 17 : 18} />
        {!currentUrl && <span>Chưa cấu hình máy chủ</span>}
      </button>

      {open && (
        <div className="server-sheet-backdrop" onClick={() => currentUrl && setOpen(false)}>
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

            {currentUrl && (
              <button
                className="server-sheet-close"
                onClick={() => setOpen(false)}
                type="button"
              >
                Đóng
              </button>
            )}
          </section>
        </div>
      )}
    </>
  );
}

export default ServerSettings;
