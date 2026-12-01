/**
 * "Gobi" – linh vật trợ lý AI của MediGo.
 * Một bé robot tròn màu xanh, mắt to, má hồng, ăng-ten hình chữ thập y tế.
 * SVG thuần nên sắc nét ở mọi kích thước và không cần tải ảnh.
 */
function AssistantAvatar({ size = 40, blink = true, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={`assistant-avatar${blink ? " assistant-avatar--blink" : ""}${className ? ` ${className}` : ""}`}
      height={size}
      viewBox="0 0 64 64"
      width={size}
    >
      <defs>
        <linearGradient id="gobi-bg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#5BB8FF" />
          <stop offset="1" stopColor="#2F80ED" />
        </linearGradient>
      </defs>
      {/* nền tròn */}
      <circle cx="32" cy="32" fill="url(#gobi-bg)" r="32" />
      {/* ăng-ten chữ thập */}
      <path d="M32 15.5v-4" stroke="#FFFFFF" strokeLinecap="round" strokeWidth="2.4" />
      <rect fill="#FF8FA3" height="9" rx="2" width="3.4" x="30.3" y="4.2" />
      <rect fill="#FF8FA3" height="3.4" rx="1.7" width="9" x="27.5" y="7" />
      {/* tai */}
      <rect fill="#DCEFFF" height="11" rx="3" width="5" x="8.5" y="30" />
      <rect fill="#DCEFFF" height="11" rx="3" width="5" x="50.5" y="30" />
      {/* đầu */}
      <rect fill="#FFFFFF" height="34" rx="15" width="40" x="12" y="16" />
      {/* mặt kính */}
      <rect fill="#163B65" height="21" rx="10.5" width="31" x="16.5" y="22" />
      {/* mắt */}
      <g className="assistant-avatar__eyes">
        <ellipse cx="25.5" cy="32" fill="#7FF0FF" rx="3.3" ry="4.2" />
        <ellipse cx="38.5" cy="32" fill="#7FF0FF" rx="3.3" ry="4.2" />
        <circle cx="26.6" cy="30.4" fill="#FFFFFF" r="1.2" />
        <circle cx="39.6" cy="30.4" fill="#FFFFFF" r="1.2" />
      </g>
      {/* miệng cười */}
      <path d="M29 38.2q3 2.6 6 0" fill="none" stroke="#7FF0FF" strokeLinecap="round" strokeWidth="1.8" />
      {/* má hồng */}
      <ellipse cx="18.8" cy="40.5" fill="#FF8FA3" opacity="0.85" rx="2.6" ry="1.7" />
      <ellipse cx="45.2" cy="40.5" fill="#FF8FA3" opacity="0.85" rx="2.6" ry="1.7" />
      {/* thân nhỏ */}
      <path d="M22 50h20a8 8 0 0 1 8 8v6H14v-6a8 8 0 0 1 8-8z" fill="#FFFFFF" />
      <path d="M32 53.5v6M29 56.5h6" stroke="#2F80ED" strokeLinecap="round" strokeWidth="2.2" />
    </svg>
  );
}

export default AssistantAvatar;
