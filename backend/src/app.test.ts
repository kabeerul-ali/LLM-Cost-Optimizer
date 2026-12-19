import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import { validLead } from "./lib/lead-fixture";
import { reportSnapshotSchema } from "./lib/lead-schema";

const { saveMock, updateMock, emailMock, rateMock, reportMock } = vi.hoisted(() => ({
  saveMock: vi.fn(), updateMock: vi.fn(), emailMock: vi.fn(), rateMock: vi.fn(), reportMock: vi.fn(),
}));
vi.mock("./lib/lead-store", () => ({ saveLead: saveMock, updateLeadEmailStatus: updateMock }));
vi.mock("./lib/brevo-email", () => ({ sendLeadConfirmationEmail: emailMock }));
vi.mock("./lib/lead-rate-limit", () => ({ checkLeadRateLimit: rateMock }));
vi.mock("./lib/public-reports", () => ({ findPublicReport: reportMock }));

import { makeApp } from "./app";

const token = "Abcdefghijklmnopqrstuvwxyz123456";
const report = reportSnapshotSchema.parse(validLead.report);
const stored = { report, createdAt: new Date("2026-12-16T00:00:00Z") };

let server: Server;
let origin: string;

beforeAll(async () => {
  await new Promise<void>((resolve, reject) => { server = makeApp().listen(0, "127.0.0.1", (error) => error ? reject(error) : resolve()); });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("HTTP server failed to listen");
  origin = `http://127.0.0.1:${address.port}`;
});
afterAll(async () => { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("APP_URL", "https://example.com");
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubEnv("AWS_BEARER_TOKEN_BEDROCK", "");
  rateMock.mockResolvedValue({ allowed: true, retryAfterSeconds: 3600 });
  saveMock.mockResolvedValue({ duplicate: false, leadId: "lead-id", publicReportId: token });
  emailMock.mockResolvedValue({ status: "sent", providerMessageId: "email-id" });
  updateMock.mockResolvedValue(undefined);
  reportMock.mockResolvedValue(stored);
});
afterEach(() => vi.unstubAllEnvs());

const post = async (path: string, data: unknown) => fetch(origin + path, {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data),
});

describe("Express API", () => {
  it("keeps the default backend API-only even when React has been built", async () => {
    const root = await fetch(origin + "/");
    expect(root.headers.get("content-type")).toContain("application/json");
    expect(await root.json()).toEqual({ service: "Meterwise API", status: "ok" });
    expect((await fetch(origin + "/report/invalid")).status).toBe(404);
    expect((await fetch(origin + "/assets/test.js")).status).toBe(404);
  });
  it("serves health checks", async () => {
    expect(await (await fetch(origin + "/api/health")).json()).toEqual({ status: "ok" });
  });
  it("allows manual intake when AI keys are missing", async () => {
    const response = await post("/api/gemini-intake", { text: "Support chatbot on OpenAI, 10000 requests per month." });
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("manual entry");
  });
  it("rejects invalid intake and excessive payloads", async () => {
    expect((await post("/api/gemini-intake", { text: "x" })).status).toBe(400);
    expect((await post("/api/gemini-intake", { text: "a".repeat(13_000) })).status).toBe(413);
  });
  it("saves a lead and returns a canonical report URL", async () => {
    const response = await post("/api/leads", validLead);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ success: true, leadId: "lead-id", emailStatus: "sent", reportUrl: `https://example.com/report/${token}` });
    expect(emailMock).toHaveBeenCalledTimes(1);
    expect(emailMock.mock.calls[0][3]).toBe("lead-id");
    expect(emailMock.mock.calls[0][4]).toBe(`https://example.com/report/${token}`);
    expect(updateMock).toHaveBeenCalledWith("lead-id", "sent", "email-id");
  });
  it("uses the Netlify frontend origin rather than the incoming Render API host", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_URL", "https://my-meterwise.netlify.app/");
    const response = await post("/api/leads", validLead);
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.reportUrl).toBe(`https://my-meterwise.netlify.app/report/${token}`);
    expect(emailMock.mock.calls[0][4]).toBe(body.reportUrl);
  });
  it.each(["", "http://localhost:5173", "https://127.0.0.1", "https://example.com/report/", "javascript:alert(1)"])("does not create or email a broken production link when APP_URL is %s", async (value) => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_URL", value);
    const response = await post("/api/leads", validLead);
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("APP_URL");
    expect(saveMock).not.toHaveBeenCalled();
    expect(emailMock).not.toHaveBeenCalled();
  });
  it("defaults to the Vite frontend in local development without trusting the API host", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("APP_URL", "");
    const response = await post("/api/leads", validLead);
    expect(response.status).toBe(201);
    expect((await response.json()).reportUrl).toBe(`http://127.0.0.1:5173/report/${token}`);
  });
  it("returns an existing report without sending a duplicate email", async () => {
    saveMock.mockResolvedValue({ duplicate: true, publicReportId: token });
    const response = await post("/api/leads", validLead);
    expect(await response.json()).toMatchObject({ duplicate: true, reportUrl: `https://example.com/report/${token}` });
    expect(emailMock).not.toHaveBeenCalled();
  });
  it("retains a saved report when email delivery fails", async () => {
    emailMock.mockResolvedValue({ status: "failed" });
    const response = await post("/api/leads", validLead);
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ success: true, emailStatus: "failed" });
  });
  it("stops rate-limited requests before saving", async () => {
    rateMock.mockResolvedValue({ allowed: false, retryAfterSeconds: 60 });
    const response = await post("/api/leads", validLead);
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
    expect(saveMock).not.toHaveBeenCalled();
  });
  it("reports database failure without sending mail", async () => {
    saveMock.mockRejectedValue(new Error("Database offline"));
    const response = await post("/api/leads", validLead);
    expect(response.status).toBe(503);
    expect(emailMock).not.toHaveBeenCalled();
    expect(JSON.stringify(await response.json())).not.toContain("Database offline");
  });
  it("quietly discards honeypot submissions", async () => {
    const response = await post("/api/leads", { ...validLead, fax_number: "bot" });
    expect(await response.json()).toEqual({ success: true, discarded: true });
    expect(saveMock).not.toHaveBeenCalled();
  });
  it("returns public report data with no lead contact fields", async () => {
    const response = await fetch(origin + `/api/reports/${token}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ report, createdAt: stored.createdAt.toISOString() });
  });
  it("rejects malformed and missing tokens", async () => {
    expect((await fetch(origin + "/api/reports/invalid")).status).toBe(404);
    expect(reportMock).not.toHaveBeenCalled();
    reportMock.mockResolvedValue(null);
    expect((await fetch(origin + `/api/reports/${token}`)).status).toBe(404);
  });
  it("renders a 1200×630 social preview PNG with the saved amounts", async () => {
    const response = await fetch(origin + `/api/reports/${token}/og`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/png");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
    expect(reportMock).toHaveBeenCalledWith(token);
  });
  it("allows only configured browser origins on preflight", async () => {
    const allowed = await fetch(origin + "/api/leads", { method: "OPTIONS", headers: { Origin: "https://example.com", "Access-Control-Request-Method": "POST" } });
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get("access-control-allow-origin")).toBe("https://example.com");
    const rejected = await fetch(origin + "/api/leads", { method: "OPTIONS", headers: { Origin: "https://untrusted.example" } });
    expect(rejected.status).toBe(403);
    expect(rejected.headers.get("access-control-allow-origin")).toBeNull();
  });
});
