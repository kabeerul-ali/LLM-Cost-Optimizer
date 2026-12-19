/** A public report must always point to the frontend, not the API host or an untrusted request header. */
export function parseWebOrigin(value: string | undefined, production = false): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (production && (url.protocol !== "https:" || /^(localhost\.?|127\.|0\.|\[::1\]|\[::\])/.test(url.hostname))) return null;
    return url.origin;
  } catch { return null; }
}

export function publicAppOrigin(env: NodeJS.ProcessEnv = process.env): string | null {
  const production = env.NODE_ENV === "production";
  if (env.APP_URL?.trim()) return parseWebOrigin(env.APP_URL, production);
  return production ? null : "http://127.0.0.1:5173";
}

export function allowedFrontendOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const production = env.NODE_ENV === "production";
  const configured = (env.CORS_ORIGINS ?? "").split(",").map(value => parseWebOrigin(value, production));
  const defaults = !production ? ["http://127.0.0.1:5173", "http://localhost:5173"] : [];
  return [...new Set([publicAppOrigin(env), ...configured, ...defaults].filter((value): value is string => Boolean(value)))];
}
