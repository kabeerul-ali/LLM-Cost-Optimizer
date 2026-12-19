import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  if (process.env.NETLIFY === "true") {
    const value = loadEnv(mode, process.cwd(), "VITE_").VITE_API_URL;
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.pathname !== "/" || url.username || url.password || url.search || url.hash) throw new Error();
    } catch { throw new Error("Set Netlify VITE_API_URL to your public HTTPS Render backend origin before building."); }
  }
  return {
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": { target: "http://127.0.0.1:5000" } },
  },
  };
});
