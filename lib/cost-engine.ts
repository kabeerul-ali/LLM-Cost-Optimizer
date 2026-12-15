export type TokenPricing = {
  inputPerMillion: number;
  outputPerMillion: number;
  cachedInputPerMillion?: number;
  batchInputPerMillion?: number;
  batchOutputPerMillion?: number;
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
  /** Estimated share of input tokens that receive a prompt-cache hit. */
  repeatedPrefixPercent: number;
  batchEligiblePercent: number;
};

export type ModelOption = {
  provider: string;
  id: string;
  label: string;
  qualityTier: QualityTier;
  /** Deprecated models remain available for baseline cost calculations, never as new recommendations. */
  lifecycle?: "active" | "deprecated";
  pricing: TokenPricing;
};

export type OptimizationAssumptions = {
  /** Assignment-specific hypothetical Meterline contract discount, not a provider price. */
  committedCapacityDiscountPercent: number;
};

export type WorkloadCost = Workload & {
  monthlyInputCost: number;
  monthlyOutputCost: number;
  monthlyTotal: number;
};

export type RankedModelOption = {
  id: string;
  label: string;
  qualityTier: QualityTier;
  standardMonthlyCost: number;
};

export type WorkloadOptimization = {
  workloadId: string;
  topModelOptions: RankedModelOption[];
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

function assertPricing(pricing: TokenPricing): void {
  const values = [
    pricing.inputPerMillion,
    pricing.outputPerMillion,
    pricing.cachedInputPerMillion,
    pricing.batchInputPerMillion,
    pricing.batchOutputPerMillion,
  ];
  if (values.some((value) => value !== undefined && (!Number.isFinite(value) || value < 0))) {
    throw new Error("Workload and pricing values must be finite non-negative numbers.");
  }
  if (
    pricing.cachedInputPerMillion !== undefined &&
    pricing.cachedInputPerMillion > pricing.inputPerMillion
  ) {
    throw new Error("Cached input price cannot exceed standard input price.");
  }
  if (
    pricing.batchInputPerMillion !== undefined &&
    pricing.batchInputPerMillion > pricing.inputPerMillion
  ) {
    throw new Error("Batch input price cannot exceed standard input price.");
  }
  if (
    pricing.batchOutputPerMillion !== undefined &&
    pricing.batchOutputPerMillion > pricing.outputPerMillion
  ) {
    throw new Error("Batch output price cannot exceed standard output price.");
  }
}

/** Calculates deterministic standard-rate spend from the supplied price catalogue. */
export function calculateWorkloadCost(
  workload: Workload,
  pricing: TokenPricing,
): WorkloadCost {
  assertPricing(pricing);
  const values = [
    workload.requestsPerMonth,
    workload.inputTokensPerRequest,
    workload.outputTokensPerRequest,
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
 * Uses model-specific cached-input and batch rates. Batch-eligible requests are
 * costed separately from cache-eligible non-batch requests, so the same tokens
 * can never receive both discounts. Meterline capacity is a separate scenario.
 */
export function optimizeWorkloads(
  workloads: Workload[],
  models: ModelOption[],
  assumptions: OptimizationAssumptions,
): OptimizationSummary {
  assertPercent(assumptions.committedCapacityDiscountPercent, "Committed-capacity discount");

  const optimized = workloads.map((workload): WorkloadOptimization => {
    assertPercent(workload.repeatedPrefixPercent, "Estimated cache-hit share");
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
      (model) =>
        model.lifecycle !== "deprecated" &&
        QUALITY_RANK[model.qualityTier] >= requiredRank,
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
    const pricing = selected.model.pricing;

    const batchShare = pricing.batchInputPerMillion !== undefined &&
      pricing.batchOutputPerMillion !== undefined
      ? workload.batchEligiblePercent / 100
      : 0;
    const nonBatchShare = 1 - batchShare;
    const monthlyInputTokens = workload.requestsPerMonth * workload.inputTokensPerRequest;
    const monthlyOutputTokens = workload.requestsPerMonth * workload.outputTokensPerRequest;

    const cacheSavings = pricing.cachedInputPerMillion === undefined
      ? 0
      : (monthlyInputTokens / MILLION) *
        nonBatchShare *
        (workload.repeatedPrefixPercent / 100) *
        (pricing.inputPerMillion - pricing.cachedInputPerMillion);

    const batchSavings = batchShare === 0
      ? 0
      : (monthlyInputTokens / MILLION) * batchShare *
          (pricing.inputPerMillion - pricing.batchInputPerMillion!) +
        (monthlyOutputTokens / MILLION) * batchShare *
          (pricing.outputPerMillion - pricing.batchOutputPerMillion!);

    const afterProviderPricing = Math.max(0, modelAdjustedCost - cacheSavings - batchSavings);
    const committedCapacitySavings =
      afterProviderPricing * (assumptions.committedCapacityDiscountPercent / 100);
    const optimizedMonthlyCost = Math.max(0, afterProviderPricing - committedCapacitySavings);
    const monthlySavings = currentCost.monthlyTotal - optimizedMonthlyCost;
    const notes: string[] = [];

    if (currentModel.lifecycle === "deprecated") {
      notes.push("The current model is deprecated. The recommendation is selected only from active catalogue models.");
    }
    if (selected.model.id !== currentModel.id) {
      notes.push(`Model option changed from ${currentModel.label} to ${selected.model.label}.`);
    } else {
      notes.push("Current model is the lowest-cost active option in the supplied catalogue.");
    }
    if (modelAdjustedCost > currentCost.monthlyTotal) {
      notes.push("The active model recommendation increases standard model cost before cache, batch, and committed-capacity adjustments. Validate quality and total cost before migrating.");
    }
    if (cacheSavings > 0) {
      notes.push("Cached-input savings use this model's listed cached-input rate on the estimated cache-hit share of non-batch input tokens.");
    } else if (workload.repeatedPrefixPercent > 0) {
      notes.push("No cached-input rate is listed for this model, so no cache savings are estimated.");
    }
    if (batchSavings > 0) {
      notes.push("Batch savings use this model's listed batch input/output rates on batch-eligible requests only.");
    } else if (workload.batchEligiblePercent > 0) {
      notes.push("No complete batch input/output rate pair is listed for this model, so no batch savings are estimated.");
    }
    if (committedCapacitySavings > 0) {
      notes.push("Meterline committed-capacity discount is a separate hypothetical assignment scenario, not a provider discount.");
    }

    return {
      workloadId: workload.id,
      topModelOptions: candidates.slice(0, 3).map(({ model, cost }) => ({
        id: model.id,
        label: model.label,
        qualityTier: model.qualityTier,
        standardMonthlyCost: cost.monthlyTotal,
      })),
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
