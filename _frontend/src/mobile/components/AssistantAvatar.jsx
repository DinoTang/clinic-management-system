import { useId } from "react";

/**
 * "Gobi" – linh vật trợ lý AI của MediGo.
 * Bé robot bác sĩ: đầu trắng bóng, kính mặt xanh đậm với mắt cười cong màu cyan,
 * miệng hồng, má hồng, tai nghe xanh, ăng-ten bi xanh. Chỉ có phần đầu.
 * SVG thuần nên sắc nét ở mọi kích thước và không cần tải ảnh.
 */
function AssistantAvatar({ size = 40, blink = true, className = "" }) {
  // id riêng cho từng instance để gradient/clip không đụng nhau khi có nhiều avatar trên trang
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (name) => `gobi-${name}-${uid}`;
  const ref = (name) => `url(#${id(name)})`;

  return (
    <svg
      aria-hidden="true"
      className={`assistant-avatar${blink ? " assistant-avatar--blink" : ""}${className ? ` ${className}` : ""}`}
      height={size}
      viewBox="0 0 64 64"
      width={size}
    >
      <defs>
        <clipPath id={id("clip")}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
        <linearGradient id={id("bg")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#BFE0FF" />
          <stop offset="1" stopColor="#5FA6FF" />
        </linearGradient>
        <linearGradient id={id("shell")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.7" stopColor="#F3F8FF" />
          <stop offset="1" stopColor="#D6E6FA" />
        </linearGradient>
        <linearGradient id={id("visor")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1E3A7B" />
          <stop offset="1" stopColor="#0E1C4D" />
        </linearGradient>
        <linearGradient id={id("blue")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#4FA3FF" />
          <stop offset="1" stopColor="#1F6FE0" />
        </linearGradient>
        <radialGradient cx="0.35" cy="0.3" id={id("ball")} r="0.75">
          <stop offset="0" stopColor="#8FCBFF" />
          <stop offset="0.45" stopColor="#3A90FA" />
          <stop offset="1" stopColor="#1A5FCC" />
        </radialGradient>
      </defs>

      <g clipPath={ref("clip")}>
        {/* nền */}
        <circle cx="32" cy="32" fill={ref("bg")} r="32" />
        <circle cx="12" cy="10" fill="#FFFFFF" opacity="0.35" r="14" />

        {/* chỉ có đầu: dời xuống cho nằm giữa khung tròn */}
        <g transform="translate(0 6.5)">
        {/* ===== ăng-ten ===== */}
        <path d="M32 13V7.6" stroke="#2A7BEA" strokeLinecap="round" strokeWidth="2" />
        <circle cx="32" cy="6.2" fill={ref("ball")} r="3.6" />
        <circle cx="30.9" cy="5" fill="#FFFFFF" opacity="0.8" r="1" />

        {/* ===== tai nghe hai bên ===== */}
        <g>
          <ellipse cx="9.6" cy="30.5" fill={ref("blue")} rx="4.6" ry="7.6" />
          <path d="M11.8 24.6c1.3 3.8 1.3 8 0 11.8" fill="none" stroke="#9BE7FF" strokeLinecap="round" strokeWidth="1.4" />
          <ellipse cx="54.4" cy="30.5" fill={ref("blue")} rx="4.6" ry="7.6" />
          <path d="M52.2 24.6c-1.3 3.8-1.3 8 0 11.8" fill="none" stroke="#9BE7FF" strokeLinecap="round" strokeWidth="1.4" />
        </g>

        {/* ===== đầu ===== */}
        <rect fill={ref("shell")} height="37" rx="17.5" width="42" x="11" y="11.5" />
        {/* viền bóng phía trên đầu */}
        <path d="M19 15.5c4-2 8.4-2.6 13-2.6" fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeWidth="1.6" opacity="0.9" />

        {/* kính mặt */}
        <rect fill={ref("visor")} height="24" rx="11.5" width="34" x="15" y="17.5" />
        <path d="M18.5 24c1-3.2 3.6-4.6 7.5-4.6h5" fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeWidth="1.3" opacity="0.18" />

        {/* mắt cười cong */}
        <g className="assistant-avatar__eyes">
          <path
            d="M21 30.2q3.9-5 7.8 0M35.2 30.2q3.9-5 7.8 0"
            fill="none"
            stroke="#6FE6FF"
            strokeLinecap="round"
            strokeWidth="2.5"
          />
        </g>

        {/* miệng mở cười */}
        <path d="M28.6 33.2h6.8c0 3.4-1.5 5.3-3.4 5.3s-3.4-1.9-3.4-5.3z" fill="#FF6F8E" />
        <path d="M30.1 37.1c.5-1 1.1-1.4 1.9-1.4s1.4.4 1.9 1.4c-.5.9-1.1 1.4-1.9 1.4s-1.4-.5-1.9-1.4z" fill="#FFB1C1" />

        {/* má hồng */}
        <g fill="#FF8FB1" opacity="0.85">
          <ellipse cx="21.4" cy="35.6" rx="2.3" ry="1.25" />
          <ellipse cx="42.6" cy="35.6" rx="2.3" ry="1.25" />
        </g>
        </g>
      </g>
    </svg>
  );
}

export default AssistantAvatar;
