import express, { type Request as ExpressRequest, type Response as ExpressResponse } from "express";
import helmet from "helmet";
import { handleIntake } from "./routes/intake";
import { handleLeads } from "./routes/leads";
import { renderReportImage } from "./routes/report-og";
import { findPublicReport } from "./lib/public-reports";
import { isValidPublicReportId } from "./lib/public-report-id";

function appOrigin(req: ExpressRequest): string {
  const candidate = process.env.APP_URL?.trim();
  if (candidate) {
    try {
      const url = new URL(candidate);
      if (url.protocol === "http:" || url.protocol === "https:") return url.origin;
    } catch { /* Use the local default for invalid configuration. */ }
  }
  return process.env.NODE_ENV === "production" ? `${req.protocol}://${req.get("host")}` : "http://127.0.0.1:5173";
}

function toWebRequest(req: ExpressRequest): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(name, value);
    else if (Array.isArray(value)) headers.set(name, value.join(", "));
  }
  return new Request(new URL(req.originalUrl, appOrigin(req)), {
    method: req.method,
    headers,
    body: typeof req.body === "string" ? req.body : "",
  });
}

async function sendWebResponse(response: Response, res: ExpressResponse) {
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.status(response.status).send(Buffer.from(await response.arrayBuffer()));
}

export function makeApp() {
  const app = express();
  app.disable("x-powered-by");
  const trustedHops = Number(process.env.TRUST_PROXY_HOPS || 0);
  app.set("trust proxy", Number.isInteger(trustedHops) && trustedHops >= 0 && trustedHops <= 10 ? trustedHops : false);
  app.use(helmet({
    contentSecurityPolicy: { directives: { "img-src": ["'self'", "data:"], "style-src": ["'self'", "'unsafe-inline'"] } },
  }));
  // Cross-origin API access is restricted to configured frontend origins.
  app.use("/api", (req, res, next) => {
    const origin = req.get("origin");
    const allowed = (process.env.CORS_ORIGINS || process.env.APP_URL || "http://127.0.0.1:5173,http://localhost:5173").split(",").map(value => value.trim());
    res.vary("Origin");
    // Social preview images must be embeddable on the separate frontend.
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
    if (origin && allowed.includes(origin)) {
      res.set("Access-Control-Allow-Origin", origin);
      res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.set("Access-Control-Allow-Headers", "Content-Type");
      res.set("Access-Control-Expose-Headers", "Retry-After");
    }
    if (req.method === "OPTIONS") { res.sendStatus(origin && allowed.includes(origin) ? 204 : 403); return; }
    next();
  });
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.post("/api/gemini-intake", express.text({ type: "*/*", limit: 12_000 }), async (req, res) => {
    await sendWebResponse(await handleIntake(toWebRequest(req), req.ip || "unknown"), res);
  });
  app.post("/api/leads", express.text({ type: "*/*", limit: 32_000 }), async (req, res) => {
    await sendWebResponse(await handleLeads(toWebRequest(req), req.ip || "unknown"), res);
  });

  app.get("/api/reports/:id", async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!isValidPublicReportId(req.params.id)) { res.status(404).json({ error: "Report not found." }); return; }
    try {
      const saved = await findPublicReport(req.params.id);
      if (!saved) { res.status(404).json({ error: "Report not found." }); return; }
      res.json(saved);
    } catch { res.status(503).json({ error: "Report is temporarily unavailable." }); }
  });

  app.get("/api/reports/:id/og", async (req, res) => {
    if (!isValidPublicReportId(req.params.id)) { res.sendStatus(404); return; }
    try {
      const saved = await findPublicReport(req.params.id);
      if (!saved) { res.sendStatus(404); return; }
      await sendWebResponse(renderReportImage(String(saved.report.monthlySavings), String(saved.report.annualSavings)), res);
    } catch { res.sendStatus(503); }
  });
  app.get("/api/report-og", async (req, res) => {
    const monthly = typeof req.query.monthly === "string" ? req.query.monthly : null;
    const annual = typeof req.query.annual === "string" ? req.query.annual : null;
    await sendWebResponse(renderReportImage(monthly, annual), res);
  });
  app.use("/api", (_req, res) => res.status(404).json({ error: "Endpoint not found." }));

  app.get("/", (_req, res) => res.json({ service: "Meterwise API", status: "ok" }));
  app.use((_req, res) => res.status(404).json({ error: "Endpoint not found." }));
  app.use((error: unknown, _req: ExpressRequest, res: ExpressResponse, _next: express.NextFunction) => {
    void _next;
    const status = error && typeof error === "object" && "status" in error && error.status === 413 ? 413 : 500;
    res.status(status).json({ error: status === 413 ? "Request body is too large." : "Unexpected server error." });
  });
  return app;
}
