import { describe, expect, it } from "vitest";
import {
  calculateCostSummary,
  calculateWorkloadCost,
  type Workload,
} from "./cost-engine";

const workload: Workload = {
  id: "support-chat",
  name: "Customer support assistant",
  provider: "OpenAI",
  model: "sample-model",
  requestsPerMonth: 40_000,
  inputTokensPerRequest: 2_000,
  outputTokensPerRequest: 500,
  taskType: "chat",
  qualityRequirement: "balanced",
  repeatedPrefixPercent: 25,
  batchEligiblePercent: 10,
};

describe("calculateWorkloadCost", () => {
  it("calculates monthly input and output token costs", () => {
    const result = calculateWorkloadCost(workload, {
      inputPerMillion: 2,
      outputPerMillion: 8,
    });

    expect(result.monthlyInputCost).toBe(160);
    expect(result.monthlyOutputCost).toBe(160);
    expect(result.monthlyTotal).toBe(320);
  });

  it("returns zero cost for zero monthly requests", () => {
    const result = calculateWorkloadCost(
      { ...workload, requestsPerMonth: 0 },
      { inputPerMillion: 2, outputPerMillion: 8 },
    );
    expect(result.monthlyTotal).toBe(0);
  });

  it("rejects negative token counts", () => {
    expect(() =>
      calculateWorkloadCost(
        { ...workload, inputTokensPerRequest: -1 },
        { inputPerMillion: 2, outputPerMillion: 8 },
      ),
    ).toThrow(/non-negative/);
  });

  it("rejects non-finite pricing", () => {
    expect(() =>
      calculateWorkloadCost(workload, {
        inputPerMillion: Number.NaN,
        outputPerMillion: 8,
      }),
    ).toThrow(/non-negative/);
  });
});

describe("calculateCostSummary", () => {
  it("aggregates multiple workloads and annualizes the total", () => {
    const second = { ...workload, id: "summarizer", requestsPerMonth: 10_000 };
    const summary = calculateCostSummary([workload, second], {
      "sample-model": { inputPerMillion: 2, outputPerMillion: 8 },
    });

    expect(summary.monthlyTotal).toBe(400);
    expect(summary.annualTotal).toBe(4_800);
    expect(summary.workloads).toHaveLength(2);
  });

  it("fails clearly when pricing is missing", () => {
    expect(() => calculateCostSummary([workload], {})).toThrow(
      "Pricing is not available for model: sample-model",
    );
  });
});
