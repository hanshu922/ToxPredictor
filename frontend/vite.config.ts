import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Local dev: 127.0.0.1:8080. Docker Compose: set VITE_DEV_PROXY_TARGET=http://app:8080
const apiTarget = process.env.VITE_DEV_PROXY_TARGET ?? "http://127.0.0.1:8080";

const apiProxy = {
  "/api": {
    target: apiTarget,
    changeOrigin: true,
  },
  "/health": {
    target: apiTarget,
    changeOrigin: true,
  },
} as const;

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { ...apiProxy },
  },
  preview: {
    proxy: { ...apiProxy },
  },
});
