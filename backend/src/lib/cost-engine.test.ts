import { describe, expect, it } from "vitest";
import {
  calculateCostSummary,
  calculateWorkloadCost,
  optimizeWorkloads,
  type ModelOption,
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


const optimizationWorkload: Workload = {
  ...workload,
  requestsPerMonth: 1_000,
  inputTokensPerRequest: 1_000,
  outputTokensPerRequest: 0,
  repeatedPrefixPercent: 25,
  batchEligiblePercent: 50,
};

const optimizationModel = (id: string, pricing: ModelOption["pricing"]): ModelOption => ({
  provider: "OpenAI",
  id,
  label: id,
  qualityTier: "balanced",
  lifecycle: "active",
  pricing,
});

describe("optimizeWorkloads pricing order", () => {
  it("does not apply cache savings to the batch-eligible share for non-stacking pricing", () => {
    const result = optimizeWorkloads(
      [{ ...optimizationWorkload, model: "baseline" }],
      [optimizationModel("baseline", {
        inputPerMillion: 1,
        outputPerMillion: 0,
        cachedInputPerMillion: 0.5,
        batchInputPerMillion: 0.5,
        batchOutputPerMillion: 0,
      })],
      { committedCapacityDiscountPercent: 0 },
    );
    // Cache applies to 25% of the 50% non-batch share: 0.0625.
    // Batch applies to the separate 50% share: 0.25. Total = 0.6875.
    expect(result.optimizedMonthlySpend).toBeCloseTo(0.6875, 8);
    expect(result.workloads[0].cacheSavings).toBeCloseTo(0.0625, 8);
    expect(result.workloads[0].batchSavings).toBeCloseTo(0.25, 8);
  });

  it("ranks candidates by complete cache and Batch scenario rather than list price", () => {
    const result = optimizeWorkloads(
      [{ ...optimizationWorkload, model: "cheap-list", repeatedPrefixPercent: 80, batchEligiblePercent: 0 }],
      [
        optimizationModel("cheap-list", { inputPerMillion: 1, outputPerMillion: 0 }),
        optimizationModel("cache-efficient", {
          inputPerMillion: 1.5,
          outputPerMillion: 0,
          cachedInputPerMillion: 0.01,
        }),
      ],
      { committedCapacityDiscountPercent: 0 },
    );
    expect(result.workloads[0].recommendedModel).toBe("cache-efficient");
  });

  it("applies committed capacity after provider pricing levers", () => {
    const result = optimizeWorkloads(
      [{ ...optimizationWorkload, model: "batch-model", repeatedPrefixPercent: 0, batchEligiblePercent: 50 }],
      [optimizationModel("batch-model", {
        inputPerMillion: 1,
        outputPerMillion: 0,
        batchInputPerMillion: 0.5,
        batchOutputPerMillion: 0,
      })],
      { committedCapacityDiscountPercent: 20 },
    );
    expect(result.optimizedMonthlySpend).toBeCloseTo(0.6, 8);
    expect(result.workloads[0].batchSavings).toBeCloseTo(0.25, 8);
    expect(result.workloads[0].committedCapacitySavings).toBeCloseTo(0.15, 8);
  });

  it("does not invent Batch savings when a complete Batch price pair is unavailable", () => {
    const result = optimizeWorkloads(
      [{ ...optimizationWorkload, model: "no-batch", repeatedPrefixPercent: 0, batchEligiblePercent: 100 }],
      [optimizationModel("no-batch", { inputPerMillion: 1, outputPerMillion: 0, batchInputPerMillion: 0.5 })],
      { committedCapacityDiscountPercent: 0 },
    );
    expect(result.workloads[0].batchSavings).toBe(0);
    expect(result.optimizedMonthlySpend).toBe(1);
  });

  it("routes only the assumed easy-request share to a same-provider economy model", () => {
    const result = optimizeWorkloads(
      [{ ...optimizationWorkload, model: "balanced", taskType: "classification", repeatedPrefixPercent: 0, batchEligiblePercent: 0 }],
      [
        optimizationModel("balanced", { inputPerMillion: 1, outputPerMillion: 0 }),
        { ...optimizationModel("economy", { inputPerMillion: 0.5, outputPerMillion: 0 }), qualityTier: "economy" },
      ],
      { committedCapacityDiscountPercent: 0 },
    );
    expect(result.workloads[0].routingSavings).toBeCloseTo(0.25, 8);
    expect(result.optimizedMonthlySpend).toBeCloseTo(0.75, 8);
    expect(result.workloads[0].notes.join(" ")).toContain("Task-aware routing");
  });

  it("does not apply economy routing when the user requires frontier quality", () => {
    const result = optimizeWorkloads(
      [{ ...optimizationWorkload, model: "frontier", qualityRequirement: "frontier", taskType: "classification", repeatedPrefixPercent: 0, batchEligiblePercent: 0 }],
      [
        { ...optimizationModel("frontier", { inputPerMillion: 2, outputPerMillion: 0 }), qualityTier: "frontier" },
        { ...optimizationModel("economy", { inputPerMillion: 0.5, outputPerMillion: 0 }), qualityTier: "economy" },
      ],
      { committedCapacityDiscountPercent: 0 },
    );
    expect(result.workloads[0].routingSavings).toBe(0);
  });

  it("keeps routing savings off cache-hit and Batch-eligible traffic", () => {
    const result = optimizeWorkloads(
      [{ ...optimizationWorkload, model: "balanced", taskType: "classification", repeatedPrefixPercent: 25, batchEligiblePercent: 50 }],
      [
        optimizationModel("balanced", { inputPerMillion: 1, outputPerMillion: 0, cachedInputPerMillion: 0.5, batchInputPerMillion: 0.5, batchOutputPerMillion: 0 }),
        { ...optimizationModel("economy", { inputPerMillion: 0.5, outputPerMillion: 0 }), qualityTier: "economy" },
      ],
      { committedCapacityDiscountPercent: 0 },
    );
    expect(result.workloads[0].routingSavings).toBeCloseTo(0.09375, 8);
  });

  it("does not recommend deprecated models", () => {
    const result = optimizeWorkloads(
      [{ ...optimizationWorkload, model: "old-cheap" }],
      [
        { ...optimizationModel("old-cheap", { inputPerMillion: 0.01, outputPerMillion: 0 }), lifecycle: "deprecated" },
        optimizationModel("active", { inputPerMillion: 1, outputPerMillion: 0 }),
      ],
      { committedCapacityDiscountPercent: 0 },
    );
    expect(result.workloads[0].recommendedModel).toBe("active");
  });
});
