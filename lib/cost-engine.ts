export type TokenPricing = {
  inputPerMillion: number;
  outputPerMillion: number;
};

export type TaskType = "chat" | "classification" | "summarization" | "code" | "rag" | "agent";
export type QualityRequirement = "frontier" | "balanced" | "lowest-cost";

export type Workload = {
  id: string;
  name: string;
  provider: string;
  model: string;
  requestsPerMonth: number;
  inputTokensPerRequest: number;
  outputTokensPerRequest: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPercent: number;
  batchEligiblePercent: number;
};

export type WorkloadCost = Workload & {
  monthlyInputCost: number;
  monthlyOutputCost: number;
  monthlyTotal: number;
};

export type CostSummary = {
  workloads: WorkloadCost[];
  monthlyTotal: number;
  annualTotal: number;
};

const MILLION = 1_000_000;

/**
 * Calculates a deterministic estimate from provider list prices.
 * Pricing must be sourced and kept current in the pricing catalogue.
 */
export function calculateWorkloadCost(
  workload: Workload,
  pricing: TokenPricing,
): WorkloadCost {
  const values = [
    workload.requestsPerMonth,
    workload.inputTokensPerRequest,
    workload.outputTokensPerRequest,
    pricing.inputPerMillion,
    pricing.outputPerMillion,
  ];

  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error("Workload and pricing values must be finite non-negative numbers.");
  }

  const monthlyInputTokens =
    workload.requestsPerMonth * workload.inputTokensPerRequest;
  const monthlyOutputTokens =
    workload.requestsPerMonth * workload.outputTokensPerRequest;
  const monthlyInputCost = (monthlyInputTokens / MILLION) * pricing.inputPerMillion;
  const monthlyOutputCost = (monthlyOutputTokens / MILLION) * pricing.outputPerMillion;

  return {
    ...workload,
    monthlyInputCost,
    monthlyOutputCost,
    monthlyTotal: monthlyInputCost + monthlyOutputCost,
  };
}

export function calculateCostSummary(
  workloads: Workload[],
  pricingByModel: Record<string, TokenPricing>,
): CostSummary {
  const calculated = workloads.map((workload) => {
    const pricing = pricingByModel[workload.model];
    if (!pricing) {
      throw new Error(`Pricing is not available for model: ${workload.model}`);
    }
    return calculateWorkloadCost(workload, pricing);
  });

  const monthlyTotal = calculated.reduce((total, item) => total + item.monthlyTotal, 0);

  return {
    workloads: calculated,
    monthlyTotal,
    annualTotal: monthlyTotal * 12,
  };
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}
