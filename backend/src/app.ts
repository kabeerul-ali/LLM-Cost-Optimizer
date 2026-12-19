import express, { type Request as ExpressRequest, type Response as ExpressResponse } from "express";
import helmet from "helmet";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { handleIntake } from "./routes/intake";
import { handleLeads } from "./routes/leads";
import { renderReportImage } from "./routes/report-og";
import { findPublicReport, type PublicReport } from "./lib/public-reports";
import { isValidPublicReportId } from "./lib/public-report-id";
import { formatUsd } from "./lib/cost-engine";

const frontendDir = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));
const htmlFile = fileURLToPath(new URL("../../frontend/dist/index.html", import.meta.url));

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

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));
}

export function reportMetadata(id: string, report: PublicReport | null, origin: string): string {
  const title = report ? "LLM cost optimization report | Meterwise" : "Report not found | Meterwise";
  const description = report
    ? `Estimated monthly savings: ${formatUsd(report.report.monthlySavings)}. Explore the workload-level breakdown.`
    : "The requested report is unavailable.";
  const pageUrl = new URL(`/report/${encodeURIComponent(id)}`, origin).toString();
  const ogUrl = new URL(`/api/reports/${encodeURIComponent(id)}/og`, origin).toString();
  const tags = [
    '<meta name="robots" content="noindex, nofollow">',
    '<meta property="og:type" content="website">',
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
  ];
  if (report) tags.push(
    `<meta property="og:image" content="${escapeHtml(ogUrl)}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta name="twitter:image" content="${escapeHtml(ogUrl)}">`,
  );
  return tags.join("\n");
}

export function makeApp({ serveFrontend = false } = {}) {
  const app = express();
  app.disable("x-powered-by");
  const trustedHops = Number(process.env.TRUST_PROXY_HOPS || 0);
  app.set("trust proxy", Number.isInteger(trustedHops) && trustedHops >= 0 && trustedHops <= 10 ? trustedHops : false);
  app.use(helmet({
    contentSecurityPolicy: { directives: { "img-src": ["'self'", "data:"], "style-src": ["'self'", "'unsafe-inline'"] } },
  }));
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

  // API-only is the default. Serving React from Express is reserved for an
  // explicitly requested all-in-one deployment with crawlable social metadata.
  if (serveFrontend) {
    app.get("/report/:id", async (req, res) => {
      let saved: PublicReport | null = null;
      let status = 404;
      try {
        if (isValidPublicReportId(req.params.id)) saved = await findPublicReport(req.params.id);
        if (saved) status = 200;
      } catch { status = 503; }
      const html = await readFile(htmlFile, "utf8");
      res.status(status).set("Cache-Control", "no-store").type("html")
        .send(html.replace("</head>", `${reportMetadata(req.params.id, saved, appOrigin(req))}\n</head>`));
    });
    app.use(express.static(frontendDir, { index: "index.html" }));
    app.get("/", (_req, res) => res.sendFile(htmlFile));
  } else {
    app.get("/", (_req, res) => res.json({ service: "Meterwise API", status: "ok" }));
  }
  app.use((_req, res) => res.status(404).json({ error: "Endpoint not found." }));
  app.use((error: unknown, _req: ExpressRequest, res: ExpressResponse, _next: express.NextFunction) => {
    void _next;
    const status = error && typeof error === "object" && "status" in error && error.status === 413 ? 413 : 500;
    res.status(status).json({ error: status === 413 ? "Request body is too large." : "Unexpected server error." });
  });
  return app;
}
