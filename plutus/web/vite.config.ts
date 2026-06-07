import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The web app is fully static and local-first. The only network dependency is
// the optional AI agent, which lives in `server/` and is reached via /api.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: process.env.PLUTUS_API_URL ?? "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});
