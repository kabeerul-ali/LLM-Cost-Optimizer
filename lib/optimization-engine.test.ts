import { describe, expect, it } from "vitest";
import { optimizeWorkloads, type ModelOption, type Workload } from "./cost-engine";

const workload: Workload = {
  id: "support",
  name: "Support chat",
  provider: "OpenAI",
  model: "frontier-model",
  requestsPerMonth: 40_000,
  inputTokensPerRequest: 2_000,
  outputTokensPerRequest: 500,
  taskType: "chat",
  qualityRequirement: "balanced",
  repeatedPrefixPercent: 25,
  batchEligiblePercent: 10,
};

const models: ModelOption[] = [
  {
    provider: "OpenAI",
    id: "frontier-model",
    label: "Frontier",
    qualityTier: "frontier",
    pricing: { inputPerMillion: 2, outputPerMillion: 8 },
  },
  {
    provider: "OpenAI",
    id: "balanced-model",
    label: "Balanced",
    qualityTier: "balanced",
    pricing: {
      inputPerMillion: 0.5,
      outputPerMillion: 2,
      cachedInputPerMillion: 0.25,
      batchInputPerMillion: 0.25,
      batchOutputPerMillion: 1,
    },
  },
  {
    provider: "OpenAI",
    id: "economy-model",
    label: "Economy",
    qualityTier: "economy",
    pricing: { inputPerMillion: 0.1, outputPerMillion: 0.4 },
  },
];

const assumptions = { committedCapacityDiscountPercent: 20 };

describe("optimizeWorkloads", () => {
  it("chooses the cheapest model that satisfies the quality requirement", () => {
    const result = optimizeWorkloads([workload], models, assumptions);
    expect(result.workloads[0].recommendedModel).toBe("Balanced");
    expect(result.currentMonthlySpend).toBe(320);
    expect(result.workloads[0].modelAdjustedMonthlyCost).toBe(80);
  });

  it("returns up to three eligible models ordered by standard monthly cost", () => {
    const result = optimizeWorkloads(
      [{ ...workload, qualityRequirement: "lowest-cost" }],
      models,
      { committedCapacityDiscountPercent: 0 },
    );
    const options = result.workloads[0].topModelOptions;

    expect(options).toHaveLength(3);
    expect(options.map((option) => option.id)).toEqual([
      "economy-model",
      "balanced-model",
      "frontier-model",
    ]);
    expect(options.map((option) => option.standardMonthlyCost)).toEqual([16, 80, 320]);
    expect(options.every((option) => option.qualityTier !== undefined)).toBe(true);
  });

  it("limits model comparisons to active models that meet the quality requirement", () => {
    const catalogue = models.map((model) => ({
      ...model,
      lifecycle: model.id === "frontier-model" ? "deprecated" as const : "active" as const,
    }));
    const result = optimizeWorkloads([workload], catalogue, {
      committedCapacityDiscountPercent: 0,
    });
    expect(result.workloads[0].topModelOptions.map((option) => option.id))
      .toEqual(["balanced-model"]);
  });

  it("keeps frontier workloads on a frontier-tier model", () => {
    const result = optimizeWorkloads(
      [{ ...workload, qualityRequirement: "frontier" }],
      models,
      assumptions,
    );
    expect(result.workloads[0].recommendedModel).toBe("Frontier");
  });

  it("uses model-specific cache and batch rates without overlapping eligible requests", () => {
    const result = optimizeWorkloads([workload], models, assumptions);
    const item = result.workloads[0];
    expect(item.cacheSavings).toBe(4.5);
    expect(item.batchSavings).toBe(4);
    expect(item.routingSavings).toBeCloseTo(8.64);
    expect(item.committedCapacitySavings).toBeCloseTo(12.572);
    expect(item.optimizedMonthlyCost).toBeCloseTo(50.288);
    expect(item.monthlySavings).toBeCloseTo(269.712);
    expect(result.annualSavings).toBeCloseTo(3236.544);
  });

  it("does not invent cache or batch savings when the selected model has no such rates", () => {
    const result = optimizeWorkloads(
      [{ ...workload, qualityRequirement: "frontier" }],
      models,
      { committedCapacityDiscountPercent: 0 },
    );
    expect(result.workloads[0].cacheSavings).toBe(0);
    expect(result.workloads[0].batchSavings).toBe(0);
    expect(result.workloads[0].optimizedMonthlyCost).toBe(320);
  });

  it("still applies task-aware routing when cache and Batch are disabled", () => {
    const result = optimizeWorkloads([workload], models, {
      committedCapacityDiscountPercent: 0,
    });
    const noLevers = optimizeWorkloads(
      [{ ...workload, repeatedPrefixPercent: 0, batchEligiblePercent: 0 }],
      models,
      { committedCapacityDiscountPercent: 0 },
    );
    expect(noLevers.workloads[0].routingSavings).toBeCloseTo(12.8);
    expect(noLevers.workloads[0].optimizedMonthlyCost).toBeCloseTo(67.2);
    expect(result.workloads[0].optimizedMonthlyCost).toBeLessThan(noLevers.workloads[0].optimizedMonthlyCost);
  });

  it("never recommends a deprecated model and explains a deprecated current model", () => {
    const lifecycleModels: ModelOption[] = [
      { ...models[0], lifecycle: "deprecated" },
      { ...models[1], lifecycle: "active" },
      { ...models[2], lifecycle: "active" },
    ];
    const result = optimizeWorkloads([workload], lifecycleModels, {
      committedCapacityDiscountPercent: 0,
    });

    expect(result.workloads[0].currentModel).toBe("Frontier");
    expect(result.workloads[0].recommendedModel).toBe("Balanced");
    expect(result.workloads[0].notes.join(" ")).toContain("current model is deprecated");
  });

  it("fails clearly when only deprecated models meet the quality requirement", () => {
    const deprecatedOnly = models.map((model) => ({ ...model, lifecycle: "deprecated" as const }));
    expect(() => optimizeWorkloads([workload], deprecatedOnly, {
      committedCapacityDiscountPercent: 0,
    })).toThrow("No model meets the quality requirement for workload: Support chat");
  });

  it("rejects committed-capacity assumptions outside the 0–100 range", () => {
    expect(() => optimizeWorkloads([workload], models, {
      committedCapacityDiscountPercent: 101,
    })).toThrow(/between 0 and 100/);
  });

  it("fails clearly when the current model is missing from the provider catalogue", () => {
    expect(() => optimizeWorkloads([{ ...workload, model: "missing" }], models, assumptions))
      .toThrow("Pricing is not available for OpenAI model: missing");
  });

  it("never selects a cheaper model from a different provider", () => {
    const crossProviderModels: ModelOption[] = [
      ...models,
      {
        provider: "Anthropic",
        id: "anthropic-cheap",
        label: "Anthropic Cheap",
        qualityTier: "balanced",
        pricing: { inputPerMillion: 0.001, outputPerMillion: 0.001 },
      },
    ];
    const result = optimizeWorkloads([workload], crossProviderModels, assumptions);
    expect(result.workloads[0].recommendedModel).toBe("Balanced");
  });

  it("rejects a workload whose selected model belongs to another provider", () => {
    expect(() => optimizeWorkloads(
      [{ ...workload, provider: "Anthropic" }],
      models,
      assumptions,
    )).toThrow("Pricing is not available for Anthropic model: frontier-model");
  });

  it("rejects cached or batch prices above standard rates", () => {
    expect(() => optimizeWorkloads([workload], [
      {
        ...models[0],
        pricing: { inputPerMillion: 1, outputPerMillion: 1, cachedInputPerMillion: 2 },
      },
    ], { committedCapacityDiscountPercent: 0 })).toThrow(/Cached input price cannot exceed/);
  });

  it("models Anthropic cache reads, 5-minute writes, and stacked Batch discounts", () => {
    const model: ModelOption = {
      provider: "Anthropic", id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5",
      qualityTier: "balanced",
      pricing: { inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.1,
        cacheWrite5mPerMillion: 2.5, cacheWrite1hPerMillion: 4,
        batchInputPerMillion: 1, batchOutputPerMillion: 5 },
    };
    const input: Workload = { ...workload, provider: "Anthropic", model: "claude-sonnet-5-5",
      requestsPerMonth: 1_000, inputTokensPerRequest: 1_000, outputTokensPerRequest: 500,
      repeatedPrefixPercent: 30, cacheWritePercent: 20, cacheWriteTtl: "5m", batchEligiblePercent: 50 };
    const result = optimizeWorkloads([input], [model], { committedCapacityDiscountPercent: 0 }).workloads[0];
    expect(result.currentMonthlyCost).toBeCloseTo(4.8975);
    expect(result.cacheSavings).toBeCloseTo(0.47);
    expect(result.batchSavings).toBeCloseTo(1.6325);
    expect(result.optimizedMonthlyCost).toBeCloseTo(4.8975);
  });

  it("models the higher 1-hour cache-write price", () => {
    const model: ModelOption = { provider: "Anthropic", id: "claude-sonnet-5-5",
      label: "Claude Sonnet 5.5", qualityTier: "balanced",
      pricing: { inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.1,
        cacheWrite5mPerMillion: 2.5, cacheWrite1hPerMillion: 4 } };
    const input: Workload = { ...workload, provider: "Anthropic", model: "claude-sonnet-5-5",
      requestsPerMonth: 1_000, inputTokensPerRequest: 1_000, outputTokensPerRequest: 0,
      repeatedPrefixPercent: 20, cacheWritePercent: 50, cacheWriteTtl: "1h", batchEligiblePercent: 0 };
    const result = optimizeWorkloads([input], [model], { committedCapacityDiscountPercent: 0 }).workloads[0];
    expect(result.cacheSavings).toBeCloseTo(-0.62);
    expect(result.optimizedMonthlyCost).toBeCloseTo(2.62);
    expect(result.notes.join(" ")).toContain("increases this scenario's cost");
  });

  it("does not apply caching to the batch-eligible request share", () => {
    const result = optimizeWorkloads(
      [{ ...workload, batchEligiblePercent: 100 }],
      models,
      { committedCapacityDiscountPercent: 0 },
    );
    expect(result.workloads[0].cacheSavings).toBe(0);
    expect(result.workloads[0].batchSavings).toBe(40);
  });

  it("models Gemini cache savings with Batch discounts stacked on cached input", () => {
    const model: ModelOption = {
      provider: "Google",
      id: "gemini-3.8-flash",
      label: "Gemini 3.8 Flash",
      qualityTier: "balanced",
      pricing: {
        inputPerMillion: 0.75,
        outputPerMillion: 3.75,
        cachedInputPerMillion: 0.075,
        batchInputPerMillion: 0.375,
        batchOutputPerMillion: 1.875,
        batchStacksWithCache: true,
      },
    };
    const input: Workload = {
      ...workload,
      provider: "Google",
      model: "gemini-3.8-flash",
      requestsPerMonth: 1_000,
      inputTokensPerRequest: 1_000,
      outputTokensPerRequest: 500,
      repeatedPrefixPercent: 30,
      batchEligiblePercent: 50,
    };
    const result = optimizeWorkloads(
      [input],
      [model],
      { committedCapacityDiscountPercent: 0 },
    ).workloads[0];

    expect(result.currentMonthlyCost).toBeCloseTo(1.816875);
    expect(result.cacheSavings).toBeCloseTo(0.2025);
    expect(result.batchSavings).toBeCloseTo(0.605625);
    expect(result.optimizedMonthlyCost).toBeCloseTo(1.816875);
    expect(result.monthlySavings).toBeCloseTo(0);
  });

  it("does not apply Gemini cache/Batch stacking unless the model opts in", () => {
    const model: ModelOption = {
      provider: "Google",
      id: "gemini-test",
      label: "Gemini test",
      qualityTier: "balanced",
      pricing: {
        inputPerMillion: 1,
        outputPerMillion: 2,
        cachedInputPerMillion: 0.1,
        batchInputPerMillion: 0.5,
        batchOutputPerMillion: 1,
      },
    };
    const input: Workload = {
      ...workload,
      provider: "Google",
      model: "gemini-test",
      requestsPerMonth: 1_000,
      inputTokensPerRequest: 1_000,
      outputTokensPerRequest: 1_000,
      repeatedPrefixPercent: 50,
      batchEligiblePercent: 50,
    };
    const result = optimizeWorkloads(
      [input],
      [model],
      { committedCapacityDiscountPercent: 0 },
    ).workloads[0];

    expect(result.cacheSavings).toBeCloseTo(0.225);
    expect(result.batchSavings).toBeCloseTo(0.75);
    expect(result.optimizedMonthlyCost).toBeCloseTo(2.025);
  });

  it("applies DeepSeek cache-hit pricing without inventing Batch discounts", () => {
    const model: ModelOption = {
      provider: "DeepSeek",
      id: "deepseek-flash",
      label: "DeepSeek V4.1 Flash",
      qualityTier: "economy",
      pricing: {
        inputPerMillion: 0.3,
        outputPerMillion: 1.2,
        cachedInputPerMillion: 0.006,
      },
    };
    const input: Workload = {
      ...workload,
      provider: "DeepSeek",
      model: "deepseek-flash",
      qualityRequirement: "lowest-cost",
      requestsPerMonth: 1_000,
      inputTokensPerRequest: 1_000,
      outputTokensPerRequest: 500,
      repeatedPrefixPercent: 50,
      batchEligiblePercent: 100,
    };
    const result = optimizeWorkloads(
      [input],
      [model],
      { committedCapacityDiscountPercent: 0 },
    ).workloads[0];

    expect(result.currentMonthlyCost).toBeCloseTo(0.9);
    expect(result.cacheSavings).toBeCloseTo(0.147);
    expect(result.batchSavings).toBe(0);
    expect(result.optimizedMonthlyCost).toBeCloseTo(0.753);
    expect(result.notes.join(" ")).toContain("No complete batch input/output rate pair");
  });
  it("applies Together AI cached-input pricing without inventing Batch discounts", () => {
    const model: ModelOption = {
      provider: "Together",
      id: "MiniMaxAI/MiniMax-M3.1-Flash",
      label: "MiniMax M3.1 Flash (Together)",
      qualityTier: "economy",
      pricing: { inputPerMillion: 0.15, outputPerMillion: 0.6, cachedInputPerMillion: 0.015 },
    };
    const input: Workload = {
      ...workload,
      provider: "Together",
      model: "MiniMaxAI/MiniMax-M3.1-Flash",
      qualityRequirement: "lowest-cost",
      requestsPerMonth: 1_000,
      inputTokensPerRequest: 1_000,
      outputTokensPerRequest: 500,
      repeatedPrefixPercent: 50,
      batchEligiblePercent: 100,
    };
    const result = optimizeWorkloads([input], [model], { committedCapacityDiscountPercent: 0 }).workloads[0];
    expect(result.currentMonthlyCost).toBeCloseTo(0.45);
    expect(result.cacheSavings).toBeCloseTo(0.0675);
    expect(result.batchSavings).toBe(0);
    expect(result.optimizedMonthlyCost).toBeCloseTo(0.3825);
    expect(result.notes.join(" ")).toContain("No complete batch input/output rate pair");
  });
});
