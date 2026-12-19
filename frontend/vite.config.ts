import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { injectHomeOrigin, publicSiteOrigin } from "./report-metadata.mjs";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const configuredSite = env.VITE_SITE_URL?.trim();
  if (configuredSite && !publicSiteOrigin(configuredSite)) {
    throw new Error("VITE_SITE_URL must be an HTTPS frontend origin without a path, query, or credentials.");
  }
  const siteOrigin = publicSiteOrigin(configuredSite || process.env.URL);
  if (process.env.NETLIFY === "true") {
    const value = env.VITE_API_URL;
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.pathname !== "/" || url.username || url.password || url.search || url.hash) throw new Error();
    } catch { throw new Error("Set Netlify VITE_API_URL to your public HTTPS Render backend origin before building."); }
  }
  return {
  plugins: [react(), {
    name: "meterwise-home-metadata",
    transformIndexHtml: { order: "post", handler: (html) => injectHomeOrigin(html, siteOrigin ?? undefined) },
  }],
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
