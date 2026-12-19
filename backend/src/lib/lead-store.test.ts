import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { leadCaptureSchema } from "./lead-schema";
import { validLead } from "./lead-fixture";

const { sqlMock, transactionMock } = vi.hoisted(() => ({
  sqlMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/lib/database", () => ({
  getSql: () => Object.assign(sqlMock, { transaction: transactionMock }),
}));

import { saveLead, updateLeadEmailStatus } from "./lead-store";

const input = leadCaptureSchema.parse({ ...validLead, email: "Alex@Example.com" });

beforeEach(() => {
  sqlMock.mockReset();
  transactionMock.mockReset();
  sqlMock.mockImplementation((parts: TemplateStringsArray, ...values: unknown[]) => ({
    query: parts.join("?"), values,
  }));
  transactionMock.mockResolvedValue([]);
});

describe("Neon lead persistence", () => {
  it("creates a public report and a lead in one transaction with parameterized values", async () => {
    const result = await saveLead(input);
    expect(result.duplicate).toBe(false);
    if (result.duplicate) throw new Error("Unexpected duplicate");
    expect(result.publicReportId).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(result.leadId).toMatch(/^[0-9a-f-]{36}$/);

    const [reportInsert, leadInsert] = transactionMock.mock.calls[0][0];
    expect(reportInsert.query).toContain("INSERT INTO public.public_reports");
    expect(reportInsert.values).toEqual([result.publicReportId, JSON.stringify(input.report)]);
    expect(leadInsert.query).toContain("INSERT INTO public.leads");
    expect(leadInsert.values.slice(0, 5)).toEqual([
      result.leadId, input.name, "alex@example.com",
      createHash("sha256").update("alex@example.com").digest("hex"),
      createHash("sha256").update(JSON.stringify(input.report)).digest("hex"),
    ]);
    expect(leadInsert.values.at(-1)).toBe(result.publicReportId);
  });

  it("returns the original token on a duplicate and does not insert another report", async () => {
    const original = "Abcdefghijklmnopqrstuvwxyz123456";
    transactionMock.mockRejectedValue({ code: "23505" });
    sqlMock.mockImplementationOnce(() => "report insert")
      .mockImplementationOnce(() => "lead insert")
      .mockResolvedValueOnce([{ public_report_id: original }]);
    await expect(saveLead(input)).resolves.toEqual({ duplicate: true, publicReportId: original });
    expect(transactionMock).toHaveBeenCalledTimes(1);
    const [parts, hash, fingerprint] = sqlMock.mock.calls[2];
    expect(parts.join("?")).toContain("WHERE email_hash = ? AND report_fingerprint = ?");
    expect(hash).toBe(createHash("sha256").update("alex@example.com").digest("hex"));
    expect(fingerprint).toBe(createHash("sha256").update(JSON.stringify(input.report)).digest("hex"));
  });

  it("does not report unrelated unique violations as a successful duplicate", async () => {
    transactionMock.mockRejectedValue({ code: "23505" });
    sqlMock.mockImplementationOnce(() => "report insert")
      .mockImplementationOnce(() => "lead insert")
      .mockResolvedValueOnce([]);
    await expect(saveLead(input)).rejects.toEqual({ code: "23505" });
  });

  it("propagates database failure rather than reporting a saved lead", async () => {
    transactionMock.mockRejectedValue(new Error("Database offline"));
    await expect(saveLead(input)).rejects.toThrow("Database offline");
    expect(sqlMock).toHaveBeenCalledTimes(2);
  });

  it("updates email status without modifying report data", async () => {
    await updateLeadEmailStatus("lead-id", "sent", "provider-id");
    const [parts, status, provider, id] = sqlMock.mock.calls[0];
    expect(parts.join("?")).toMatch(/UPDATE public\.leads\s+SET email_status = \?/);
    expect([status, provider, id]).toEqual(["sent", "provider-id", "lead-id"]);
  });
});
