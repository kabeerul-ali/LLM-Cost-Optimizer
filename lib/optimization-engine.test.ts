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
  { provider: "OpenAI", id: "frontier-model", label: "Frontier", qualityTier: "frontier", pricing: { inputPerMillion: 2, outputPerMillion: 8 } },
  { provider: "OpenAI", id: "balanced-model", label: "Balanced", qualityTier: "balanced", pricing: { inputPerMillion: 0.5, outputPerMillion: 2 } },
  { provider: "OpenAI", id: "economy-model", label: "Economy", qualityTier: "economy", pricing: { inputPerMillion: 0.1, outputPerMillion: 0.4 } },
];

const assumptions = {
  cachedInputDiscountPercent: 50,
  batchDiscountPercent: 50,
  committedCapacityDiscountPercent: 20,
};

describe("optimizeWorkloads", () => {
  it("chooses the cheapest model that satisfies the quality requirement", () => {
    const result = optimizeWorkloads([workload], models, assumptions);
    expect(result.workloads[0].recommendedModel).toBe("Balanced");
    expect(result.currentMonthlySpend).toBe(320);
    expect(result.workloads[0].modelAdjustedMonthlyCost).toBe(80);
  });

  it("keeps frontier workloads on a frontier-tier model", () => {
    const result = optimizeWorkloads(
      [{ ...workload, qualityRequirement: "frontier" }],
      models,
      assumptions,
    );
    expect(result.workloads[0].recommendedModel).toBe("Frontier");
  });

  it("applies discounts sequentially without double-counting", () => {
    const result = optimizeWorkloads([workload], models, assumptions);
    const item = result.workloads[0];
    expect(item.cacheSavings).toBe(5);
    expect(item.batchSavings).toBe(3.75);
    expect(item.committedCapacitySavings).toBe(14.25);
    expect(item.optimizedMonthlyCost).toBe(57);
    expect(item.monthlySavings).toBe(263);
    expect(result.annualSavings).toBe(3156);
  });

  it("does not invent savings when every optimization lever is zero", () => {
    const result = optimizeWorkloads([workload], models, {
      cachedInputDiscountPercent: 0,
      batchDiscountPercent: 0,
      committedCapacityDiscountPercent: 0,
    });
    expect(result.workloads[0].optimizedMonthlyCost).toBe(80);
  });

  it("rejects discount assumptions outside the 0–100 range", () => {
    expect(() => optimizeWorkloads([workload], models, {
      ...assumptions,
      batchDiscountPercent: 101,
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
});
