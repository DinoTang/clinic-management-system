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

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    host: "0.0.0.0",
    proxy: apiProxy,
  },
  preview: {
    host: "0.0.0.0",
    proxy: apiProxy,
  },
})
