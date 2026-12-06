import { useCallback, useEffect, useRef, useState } from "react";
import { askAssistant, errorMessage, getAssistantStatus } from "../services/patientApi";
import AssistantAvatar from "./AssistantAvatar";
import "./AssistantBubble.css";

const GREETING = "Chào bạn! Mình là Gobi, trợ lý của MediGo 💙 Bạn cần hướng dẫn về lịch khám, hồ sơ hay quy trình tại phòng khám?";
const HISTORY_LIMIT = 10;
const BUBBLE_SIZE = 60;
const EDGE_GAP = 10;
const TOP_LIMIT = 96; // dưới thanh tiêu đề
const BOTTOM_LIMIT = 96; // trên thanh điều hướng
const DRAG_THRESHOLD = 6;
const POSITION_KEY = "medigo-assistant-bubble";
const SUGGESTIONS = [
  "Tôi nên chuẩn bị gì trước khi khám?",
  "Làm sao để đặt lịch khám?",
  "Tôi bị đau họng nên khám khoa nào?",
];

/** Câu trả lời mẫu khi máy chủ chưa bật trợ lý AI. */
function offlineAnswer(text) {
  const normalized = text.toLocaleLowerCase("vi");
  if (normalized.includes("đặt lịch") || normalized.includes("lịch khám")) {
    return "Bạn vào mục “Lịch khám” → “Đặt lịch khám mới”, rồi chọn chuyên khoa, bác sĩ, ngày, giờ và nhập lý do khám nhé.";
  }
  if (normalized.includes("đơn thuốc") || normalized.includes("thuốc")) {
    return "Bạn mở mục “Hồ sơ” và chọn tab “Đơn thuốc” để xem hướng dẫn trong đơn. Hãy dùng thuốc theo chỉ định của bác sĩ nhé.";
  }
  if (normalized.includes("chuẩn bị") || normalized.includes("trước khi khám")) {
    return "Bạn nên đến sớm 15 phút, mang giấy tờ tùy thân, thẻ bảo hiểm (nếu có), danh sách thuốc đang dùng và kết quả khám trước đây.";
  }
  return "Mình có thể hướng dẫn cách dùng ứng dụng và quy trình khám. Mình không chẩn đoán bệnh hay kê đơn. Trường hợp khẩn cấp, hãy gọi 115.";
}

function viewport() {
  const frame = document.querySelector(".mobile-phone-screen");
  if (frame && frame.clientWidth > 0 && frame.clientHeight > 0) {
    return { width: frame.clientWidth, height: frame.clientHeight };
  }
  return { width: window.innerWidth, height: window.innerHeight };
}

function clampY(y) {
  const { height } = viewport();
  return Math.min(Math.max(y, TOP_LIMIT), height - BOTTOM_LIMIT - BUBBLE_SIZE);
}

function snapX(side) {
  const { width } = viewport();
  return side === "left" ? EDGE_GAP : width - BUBBLE_SIZE - EDGE_GAP;
}

function defaultPosition() {
  return { x: snapX("right"), y: clampY(0.62 * viewport().height), side: "right" };
}

function readSavedPosition() {
  try {
    const saved = JSON.parse(localStorage.getItem(POSITION_KEY) || "null");
    if (saved && (saved.side === "left" || saved.side === "right") && Number.isFinite(saved.ratio)) {
      return saved;
    }
  } catch {
    // bỏ qua: dùng vị trí mặc định
  }
  return { side: "right", ratio: 0.62 };
}

function savePosition(side, y) {
  try {
    localStorage.setItem(POSITION_KEY, JSON.stringify({ side, ratio: y / viewport().height }));
  } catch {
    // bỏ qua: chỉ là tiện ích ghi nhớ vị trí
  }
}

/** Trạng thái hội thoại, giữ nguyên khi đóng/mở bong bóng. */
function useAssistantChat() {
  const [messages, setMessages] = useState([]);
  const [mode, setMode] = useState("checking"); // checking | ai | offline
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    getAssistantStatus()
      .then((available) => active && setMode(available ? "ai" : "offline"))
      .catch(() => active && setMode("offline"));
    return () => { active = false; };
  }, []);

  const ask = useCallback(async (value) => {
    const text = value.trim();
    if (!text || sending) return false;
    const history = messages
      .filter((item) => !item.error)
      .slice(-HISTORY_LIMIT)
      .map(({ role, content }) => ({ role, content }));
    setMessages((current) => [...current, { role: "user", content: text }]);

    if (mode !== "ai") {
      setMessages((current) => [...current, { role: "assistant", content: offlineAnswer(text) }]);
      return true;
    }

    setSending(true);
    try {
      const reply = await askAssistant(text, history);
      setMessages((current) => [...current, { role: "assistant", content: reply }]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        { role: "assistant", content: errorMessage(error, "Không kết nối được trợ lý, bạn thử lại nhé."), error: true },
      ]);
    } finally {
      setSending(false);
    }
    return true;
  }, [messages, mode, sending]);

  return { messages, mode, sending, ask };
}

function AssistantPanel({ chat, onClose, onMinimize }) {
  const [question, setQuestion] = useState("");
  const endRef = useRef(null);
  const inputRef = useRef(null);
  const { messages, mode, sending, ask } = chat;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  const submit = async (value) => {
    if (await ask(value)) setQuestion("");
  };

  const status = mode === "ai"
    ? "Đang hoạt động"
    : mode === "offline" ? "Chế độ trả lời mẫu" : "Đang kết nối…";

  return (
    <div className="assistant-panel-backdrop" onClick={onMinimize}>
      <section
        aria-label="Trò chuyện với trợ lý MediGo"
        aria-modal="true"
        className="assistant-panel"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="assistant-panel__header">
          <span className="assistant-panel__avatar">
            <AssistantAvatar size={42} />
            <i className={`assistant-panel__presence${mode === "ai" ? " is-online" : ""}`} />
          </span>
          <span className="assistant-panel__title">
            <strong>Gobi · Trợ lý MediGo</strong>
            <small>{status}</small>
          </span>
          <button aria-label="Thu nhỏ" className="assistant-panel__icon-button" onClick={onMinimize} type="button">
            <svg fill="none" height="22" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" viewBox="0 0 24 24" width="22"><path d="M5 12h14" /></svg>
          </button>
          <button aria-label="Đóng và ẩn bong bóng" className="assistant-panel__icon-button" onClick={onClose} type="button">
            <svg fill="none" height="22" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" viewBox="0 0 24 24" width="22"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>

        <div className="assistant-panel__body" aria-live="polite">
          <div className="assistant-panel__intro">
            <AssistantAvatar size={72} />
            <strong>Gobi</strong>
            <p>Hướng dẫn chung về ứng dụng và quy trình khám. Không chẩn đoán, không kê đơn. Khẩn cấp hãy gọi 115.</p>
          </div>

          <div className="assistant-row">
            <AssistantAvatar size={28} blink={false} />
            <div className="assistant-message assistant-reply">{GREETING}</div>
          </div>

          {messages.map((item, index) => (
            item.role === "user" ? (
              <div className="assistant-row assistant-row--user" key={index}>
                <div className="assistant-message assistant-question">{item.content}</div>
              </div>
            ) : (
              <div className="assistant-row" key={index}>
                <AssistantAvatar size={28} blink={false} />
                <div className={`assistant-message assistant-reply${item.error ? " assistant-error" : ""}`}>{item.content}</div>
              </div>
            )
          ))}

          {sending && (
            <div className="assistant-row">
              <AssistantAvatar size={28} blink={false} />
              <div aria-label="Gobi đang trả lời" className="assistant-message assistant-reply assistant-typing"><i /><i /><i /></div>
            </div>
          )}

          {messages.length === 0 && (
            <div className="assistant-suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} onClick={() => submit(suggestion)} type="button">{suggestion}</button>
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          className="assistant-panel__composer"
          onSubmit={(event) => { event.preventDefault(); submit(question); }}
        >
          <input
            aria-label="Câu hỏi"
            maxLength={1000}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={sending ? "Gobi đang trả lời…" : "Nhắn cho Gobi..."}
            ref={inputRef}
            value={question}
          />
          <button aria-label="Gửi" disabled={sending || !question.trim()} type="submit">
            <svg fill="currentColor" height="22" viewBox="0 0 24 24" width="22"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" /></svg>
          </button>
        </form>
        {mode === "offline" && (
          <p className="assistant-panel__caption">Máy chủ chưa bật AI, đang dùng câu trả lời mẫu.</p>
        )}
      </section>
    </div>
  );
}

/**
 * Bong bóng trợ lý nổi kiểu "chat head" của Messenger:
 * kéo thả tự do, thả ra thì hít vào cạnh màn hình, kéo xuống dấu × để ẩn, chạm để mở khung chat.
 */
function AssistantBubble({ open, onOpenChange, visible, onVisibleChange }) {
  const chat = useAssistantChat();
  const [position, setPosition] = useState(() => {
    const saved = readSavedPosition();
    return { x: snapX(saved.side), y: clampY(saved.ratio * viewport().height), side: saved.side };
  });
  const [dragging, setDragging] = useState(false);
  const [overDismiss, setOverDismiss] = useState(false);
  const [seenCount, setSeenCount] = useState(-1);
  const [hiding, setHiding] = useState(false);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const prevVisibleRef = useRef(visible);

  useEffect(() => {
    if (!prevVisibleRef.current && visible) {
      setPosition(defaultPosition());
    }
    prevVisibleRef.current = visible;
  }, [visible]);

  // Số tin chưa đọc: lời chào (tính là 1 tin) + câu trả lời đến khi khung chat đang đóng.
  const assistantCount = chat.messages.filter((item) => item.role === "assistant").length;
  if (open && seenCount !== assistantCount) {
    setSeenCount(assistantCount);
  }
  const unread = open ? 0 : Math.max(0, assistantCount - seenCount);

  // Giữ bong bóng trong màn hình (hoặc khung điện thoại) khi xoay máy / đổi kích thước.
  useEffect(() => {
    const onResize = () => setPosition((current) => ({ ...current, x: snapX(current.side), y: clampY(current.y) }));
    onResize();
    window.addEventListener("resize", onResize);
    const frame = document.querySelector(".mobile-phone-screen");
    let observer;
    if (frame && typeof ResizeObserver === "function") {
      observer = new ResizeObserver(onResize);
      observer.observe(frame);
    }
    return () => {
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, []);

  const dismissCenter = () => {
    const { width, height } = viewport();
    return { x: width / 2, y: height - BOTTOM_LIMIT - 40 };
  };

  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    suppressClickRef.current = false;
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: position.x,
      originY: position.y,
      moved: false,
    };
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      drag.moved = true;
      setDragging(true);
    }
    const { width, height } = viewport();
    let x = Math.min(Math.max(drag.originX + dx, 0), width - BUBBLE_SIZE);
    let y = Math.min(Math.max(drag.originY + dy, 0), height - BUBBLE_SIZE);
    const target = dismissCenter();
    const near = Math.hypot(x + BUBBLE_SIZE / 2 - target.x, y + BUBBLE_SIZE / 2 - target.y) < 59;
    setOverDismiss(near);
    setPosition((current) => ({ ...current, x, y }));
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || !drag.moved) return;
    suppressClickRef.current = true;
    setDragging(false);
    if (overDismiss) {
      setOverDismiss(false);
      setHiding(true);
      try {
        localStorage.removeItem(POSITION_KEY);
      } catch {
        // bỏ qua
      }
      window.setTimeout(() => {
        setHiding(false);
        setPosition(defaultPosition());
        onVisibleChange(false);
      }, 220);
      return;
    }
    const side = position.x + BUBBLE_SIZE / 2 < viewport().width / 2 ? "left" : "right";
    const y = clampY(position.y);
    setPosition({ x: snapX(side), y, side });
    savePosition(side, y);
  };

  const closeAndHide = () => {
    try {
      localStorage.removeItem(POSITION_KEY);
    } catch {
      // bỏ qua
    }
    setPosition(defaultPosition());
    onOpenChange(false);
    onVisibleChange(false);
  };

  if (!visible) return null;

  return (
    <>
      {!open && (
        <>
          <div aria-hidden="true" className={`assistant-dismiss${dragging ? " is-visible" : ""}${overDismiss ? " is-active" : ""}`}>
            <svg fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4" viewBox="0 0 24 24" width="24"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </div>
          <button
            aria-label={`Mở trợ lý Gobi${unread ? `, ${unread} tin nhắn mới` : ""}`}
            className={`assistant-bubble${dragging ? " is-dragging" : ""}${hiding ? " is-hiding" : ""} is-${position.side}`}
            onClick={() => {
              if (suppressClickRef.current) {
                suppressClickRef.current = false;
                return;
              }
              onOpenChange(true);
            }}
            onPointerCancel={onPointerUp}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            style={{ transform: `translate3d(${position.x}px, ${position.y}px, 0)` }}
            type="button"
          >
            <AssistantAvatar size={BUBBLE_SIZE - 6} />
            {unread > 0 && <span className="assistant-bubble__badge">{unread}</span>}
            {unread > 0 && !dragging && (
              <span className="assistant-bubble__hint">Hỏi Gobi nhé!</span>
            )}
          </button>
        </>
      )}
      {open && <AssistantPanel chat={chat} onClose={closeAndHide} onMinimize={() => onOpenChange(false)} />}
    </>
  );
}

export default AssistantBubble;
