import react from '@vitejs/plugin-react'
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const apiProxy = {
  "/api": {
    // target: "http://localhost:8080",
    target: "https://musty-dreamboat-carpentry.ngrok-free.dev/",
    changeOrigin: true,
    secure: true,
    configure: (proxy) => {
      proxy.on("proxyReq", (proxyRequest) => {
        proxyRequest.removeHeader("origin");
        proxyRequest.setHeader("ngrok-skip-browser-warning", "true");
      });
    },
  },
};

function mobileWebHtmlPlugin(mode) {
  return {
    name: "medigo-mobile-web-html",
    transformIndexHtml(html) {
      if (mode !== "mobile-web") return html;
      const pcFrameSplashCss = `<style>
      @media (min-width: 521px) {
        body {
          background:
            radial-gradient(circle at 18% 15%, rgba(160, 212, 255, 0.45), transparent 46%),
            radial-gradient(circle at 82% 85%, rgba(159, 232, 219, 0.38), transparent 48%),
            linear-gradient(145deg, #e7f2fe 0%, #f4f9ff 52%, #e6f3fc 100%);
        }
        #app-splash {
          inset: auto;
          top: 50%;
          left: 50%;
          width: calc(min(414px, 100vw - 32px) - 22px);
          height: calc(min(868px, 100dvh - 32px) - 22px);
          transform: translate(-50%, -50%);
          border-radius: 37px;
          box-shadow:
            0 0 0 11px #171c24,
            0 0 0 13px #3b424d,
            0 28px 70px rgba(14, 38, 66, 0.32);
        }
      }
    </style>`;
      return html
        .replace(
          /<link rel="icon"[^>]*>/,
          `<link rel="icon" type="image/png" href="/medigo-icon.png" />\n    <link rel="apple-touch-icon" href="/medigo-icon.png" />`,
        )
        .replace(
          /<meta name="description"[^>]*>/,
          `<meta name="description" content="MediGo - Đặt lịch khám và quản lý hồ sơ sức khỏe" />`,
        )
        .replace(/<title>.*?<\/title>/, "<title>MediGo</title>")
        .replace("</head>", `    ${pcFrameSplashCss}\n  </head>`);
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    mobileWebHtmlPlugin(mode),
  ],
  server: {
    host: "0.0.0.0",
    proxy: apiProxy,
  },
  preview: {
    host: "0.0.0.0",
    proxy: apiProxy,
  },
}));
