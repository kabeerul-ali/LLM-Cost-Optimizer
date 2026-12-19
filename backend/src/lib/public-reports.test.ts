import { beforeEach, describe, expect, it, vi } from "vitest";

const { queryMock } = vi.hoisted(() => ({ queryMock: vi.fn() }));

vi.mock("@/lib/database", () => ({ getSql: () => queryMock }));

import { findPublicReport } from "./public-reports";

const report = {
  currentMonthlySpend: 12,
  optimizedMonthlySpend: 5.2,
  monthlySavings: 6.8,
  annualSavings: 81.6,
  workloads: [{
    id: "w1",
    name: "Support assistant",
    provider: "OpenAI",
    model: "gpt-4o",
    requestsPerMonth: 12000,
    inputTokensPerRequest: 1600,
    outputTokensPerRequest: 400,
    taskType: "chat",
    qualityRequirement: "balanced",
    repeatedPrefixPercent: 35,
    batchEligiblePercent: 20,
  }],
  optimizationWorkloads: [{
    topModelOptions: [{ id: "gpt-5.4-mini", label: "GPT-5.4 mini", qualityTier: "balanced", standardMonthlyCost: 8, tradeoff: "" }],
    workloadId: "w1",
    workloadName: "Support assistant",
    currentModel: "GPT-4o",
    recommendedModel: "GPT-5.4 mini",
    currentMonthlyCost: 12,
    modelAdjustedMonthlyCost: 8,
    cacheSavings: 1,
    batchSavings: 0.5,
    routingSavings: 0,
    committedCapacitySavings: 1.3,
    optimizedMonthlyCost: 5.2,
    monthlySavings: 6.8,
    savingsPercent: 56.6,
    notes: ["Illustrative estimate"],
  }],
};

describe("findPublicReport", () => {
  beforeEach(() => queryMock.mockReset());

  it("queries by opaque token and returns only the public report snapshot", async () => {
    const createdAt = new Date("2026-12-16T00:00:00.000Z");
    queryMock.mockResolvedValue([{ report, created_at: createdAt.toISOString(), email: "private@example.com", company: "Private Co" }]);

    const result = await findPublicReport("Abcdefghijklmnopqrstuvwxyz123456");

    const [parts, token] = queryMock.mock.calls[0];
    expect(parts.join("?")).toMatch(/SELECT report, created_at FROM public\.public_reports\s+WHERE public_report_id = \?/);
    expect(token).toBe("Abcdefghijklmnopqrstuvwxyz123456");
    expect(result).toEqual({ report, createdAt });
    expect(result).not.toHaveProperty("email");
    expect(result).not.toHaveProperty("company");
  });

  it("does not query Neon for malformed report identifiers", async () => {
    await expect(findPublicReport("../private")).resolves.toBeNull();
    expect(queryMock).not.toHaveBeenCalled();
  });

  it("does not expose a malformed stored report snapshot", async () => {
    queryMock.mockResolvedValue([{ report: { currentMonthlySpend: "not-a-number" } }]);
    await expect(findPublicReport("Abcdefghijklmnopqrstuvwxyz123456")).resolves.toBeNull();
  });

  it("returns null when the token does not exist", async () => {
    queryMock.mockResolvedValue([]);
    await expect(findPublicReport("Abcdefghijklmnopqrstuvwxyz123456")).resolves.toBeNull();
  });
});
