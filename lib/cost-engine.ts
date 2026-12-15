export type TokenPricing = {
  inputPerMillion: number;
  outputPerMillion: number;
};

export type TaskType = "chat" | "classification" | "summarization" | "code" | "rag" | "agent";
export type QualityRequirement = "frontier" | "balanced" | "lowest-cost";
export type QualityTier = "frontier" | "balanced" | "economy";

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

export type ModelOption = {
  provider: string;
  id: string;
  label: string;
  qualityTier: QualityTier;
  pricing: TokenPricing;
};

export type OptimizationAssumptions = {
  cachedInputDiscountPercent: number;
  batchDiscountPercent: number;
  committedCapacityDiscountPercent: number;
};

export type WorkloadCost = Workload & {
  monthlyInputCost: number;
  monthlyOutputCost: number;
  monthlyTotal: number;
};

export type WorkloadOptimization = {
  workloadId: string;
  workloadName: string;
  currentModel: string;
  recommendedModel: string;
  currentMonthlyCost: number;
  modelAdjustedMonthlyCost: number;
  cacheSavings: number;
  batchSavings: number;
  committedCapacitySavings: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  savingsPercent: number;
  notes: string[];
};

export type OptimizationSummary = {
  workloads: WorkloadOptimization[];
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercent: number;
  assumptions: OptimizationAssumptions;
};

const MILLION = 1_000_000;
const QUALITY_RANK: Record<QualityTier, number> = {
  economy: 0,
  balanced: 1,
  frontier: 2,
};

function assertPercent(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`${label} must be between 0 and 100.`);
  }
}

/** Calculates deterministic spend from the supplied price catalogue. */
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

  const monthlyInputTokens = workload.requestsPerMonth * workload.inputTokensPerRequest;
  const monthlyOutputTokens = workload.requestsPerMonth * workload.outputTokensPerRequest;
  const monthlyInputCost = (monthlyInputTokens / MILLION) * pricing.inputPerMillion;
  const monthlyOutputCost = (monthlyOutputTokens / MILLION) * pricing.outputPerMillion;

  return {
    ...workload,
    monthlyInputCost,
    monthlyOutputCost,
    monthlyTotal: monthlyInputCost + monthlyOutputCost,
  };
}

/**
 * Applies model choice, cache, batch, then committed-capacity discounts in sequence.
 * Each subsequent lever applies only to the remaining spend, preventing double-counting.
 * All discounts are explicit scenario inputs; this function does not assume provider terms.
 */
export function optimizeWorkloads(
  workloads: Workload[],
  models: ModelOption[],
  assumptions: OptimizationAssumptions,
): OptimizationSummary {
  assertPercent(assumptions.cachedInputDiscountPercent, "Cached input discount");
  assertPercent(assumptions.batchDiscountPercent, "Batch discount");
  assertPercent(assumptions.committedCapacityDiscountPercent, "Committed-capacity discount");

  const optimized = workloads.map((workload): WorkloadOptimization => {
    assertPercent(workload.repeatedPrefixPercent, "Repeated prefix share");
    assertPercent(workload.batchEligiblePercent, "Batch eligible share");

    const providerModels = models.filter((model) => model.provider === workload.provider);
    const currentModel = providerModels.find((model) => model.id === workload.model);
    if (!currentModel) {
      throw new Error(
        `Pricing is not available for ${workload.provider} model: ${workload.model}`,
      );
    }

    const requiredRank =
      workload.qualityRequirement === "frontier" ? QUALITY_RANK.frontier :
      workload.qualityRequirement === "balanced" ? QUALITY_RANK.balanced : QUALITY_RANK.economy;

    const eligibleModels = providerModels.filter(
      (model) => QUALITY_RANK[model.qualityTier] >= requiredRank,
    );
    if (eligibleModels.length === 0) {
      throw new Error(`No model meets the quality requirement for workload: ${workload.name}`);
    }

    const currentCost = calculateWorkloadCost(workload, currentModel.pricing);
    const candidates = eligibleModels
      .map((model) => ({
        model,
        cost: calculateWorkloadCost({ ...workload, model: model.id }, model.pricing),
      }))
      .sort((a, b) => a.cost.monthlyTotal - b.cost.monthlyTotal);
    const selected = candidates[0];
    const modelAdjustedCost = selected.cost.monthlyTotal;

    const cacheSavings =
      selected.cost.monthlyInputCost *
      (workload.repeatedPrefixPercent / 100) *
      (assumptions.cachedInputDiscountPercent / 100);
    const afterCache = Math.max(0, modelAdjustedCost - cacheSavings);

    const batchSavings =
      afterCache *
      (workload.batchEligiblePercent / 100) *
      (assumptions.batchDiscountPercent / 100);
    const afterBatch = Math.max(0, afterCache - batchSavings);

    const committedCapacitySavings =
      afterBatch * (assumptions.committedCapacityDiscountPercent / 100);
    const optimizedMonthlyCost = Math.max(0, afterBatch - committedCapacitySavings);
    const monthlySavings = currentCost.monthlyTotal - optimizedMonthlyCost;
    const notes: string[] = [];

    if (selected.model.id !== currentModel.id) {
      notes.push(`Model option changed from ${currentModel.label} to ${selected.model.label}.`);
    } else {
      notes.push("Current model is the lowest-cost eligible option in the supplied catalogue.");
    }
    if (cacheSavings > 0) notes.push("Repeated-prefix caching scenario applied to eligible input spend.");
    if (batchSavings > 0) notes.push("Batch scenario applied to the eligible share of remaining spend.");
    if (committedCapacitySavings > 0) notes.push("Committed-capacity scenario applied to remaining spend.");

    return {
      workloadId: workload.id,
      workloadName: workload.name,
      currentModel: currentModel.label,
      recommendedModel: selected.model.label,
      currentMonthlyCost: currentCost.monthlyTotal,
      modelAdjustedMonthlyCost: modelAdjustedCost,
      cacheSavings,
      batchSavings,
      committedCapacitySavings,
      optimizedMonthlyCost,
      monthlySavings,
      savingsPercent: currentCost.monthlyTotal > 0
        ? (monthlySavings / currentCost.monthlyTotal) * 100
        : 0,
      notes,
    };
  });

  const currentMonthlySpend = optimized.reduce((sum, item) => sum + item.currentMonthlyCost, 0);
  const optimizedMonthlySpend = optimized.reduce((sum, item) => sum + item.optimizedMonthlyCost, 0);
  const monthlySavings = currentMonthlySpend - optimizedMonthlySpend;

  return {
    workloads: optimized,
    currentMonthlySpend,
    optimizedMonthlySpend,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsPercent: currentMonthlySpend > 0 ? (monthlySavings / currentMonthlySpend) * 100 : 0,
    assumptions,
  };
}

export function calculateCostSummary(
  workloads: Workload[],
  pricingByModel: Record<string, TokenPricing>,
) {
  const calculated = workloads.map((workload) => {
    const pricing = pricingByModel[workload.model];
    if (!pricing) throw new Error(`Pricing is not available for model: ${workload.model}`);
    return calculateWorkloadCost(workload, pricing);
  });
  const monthlyTotal = calculated.reduce((total, item) => total + item.monthlyTotal, 0);
  return { workloads: calculated, monthlyTotal, annualTotal: monthlyTotal * 12 };
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}
