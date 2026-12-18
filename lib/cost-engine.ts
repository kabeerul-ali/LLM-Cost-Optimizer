export type TokenPricing = {
  inputPerMillion: number;
  outputPerMillion: number;
  cachedInputPerMillion?: number;
  cacheWrite5mPerMillion?: number;
  cacheWrite1hPerMillion?: number;
  batchInputPerMillion?: number;
  batchOutputPerMillion?: number;
  /** Provider documents Batch discounts as an additional modifier on cached input. */
  batchStacksWithCache?: boolean;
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
  /** Estimated share of input tokens served from an existing prompt cache. */
  repeatedPrefixPercent: number;
  /** Estimated share of input tokens written to prompt cache during a request. */
  cacheWritePercent?: number;
  /** Prompt cache write TTL. Defaults to 5 minutes. */
  cacheWriteTtl?: "5m" | "1h";
  batchEligiblePercent: number;
};

export type ModelOption = {
  provider: string;
  id: string;
  label: string;
  qualityTier: QualityTier;
  /** Deprecated models remain available for baseline cost calculations, never as new recommendations. */
  lifecycle?: "active" | "deprecated";
  /** Optional user-facing caveat for temporary or otherwise conditional pricing. */
  pricingNote?: string;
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
  tradeoff: string;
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
  routingSavings: number;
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
    pricing.cacheWrite5mPerMillion,
    pricing.cacheWrite1hPerMillion,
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
  if (pricing.cacheWrite5mPerMillion !== undefined && pricing.cacheWrite5mPerMillion < pricing.inputPerMillion) {
    throw new Error("5-minute cache write price cannot be below standard input price.");
  }
  if (pricing.cacheWrite1hPerMillion !== undefined && pricing.cacheWrite1hPerMillion < pricing.inputPerMillion) {
    throw new Error("1-hour cache write price cannot be below standard input price.");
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
 * Calculates the observed-provider baseline for models with provider-specific
 * cache-write pricing or documented cache/Batch stacking. This keeps current
 * spend and optimized spend on the same billing basis.
 */
export function calculateProviderWorkloadCost(workload: Workload, pricing: TokenPricing): WorkloadCost {
  if (
    !pricing.batchStacksWithCache &&
    pricing.cacheWrite5mPerMillion === undefined &&
    pricing.cacheWrite1hPerMillion === undefined
  ) {
    return calculateWorkloadCost(workload, pricing);
  }
  assertPricing(pricing);
  assertPercent(workload.repeatedPrefixPercent, "Estimated cache-read share");
  assertPercent(workload.cacheWritePercent ?? 0, "Estimated cache-write share");
  assertPercent(workload.batchEligiblePercent, "Batch eligible share");
  if (workload.repeatedPrefixPercent + (workload.cacheWritePercent ?? 0) > 100) {
    throw new Error("Cache-read and cache-write shares cannot exceed 100% combined.");
  }
  const values = [workload.requestsPerMonth, workload.inputTokensPerRequest, workload.outputTokensPerRequest];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error("Workload and pricing values must be finite non-negative numbers.");
  }
  const inputTokens = workload.requestsPerMonth * workload.inputTokensPerRequest;
  const outputTokens = workload.requestsPerMonth * workload.outputTokensPerRequest;
  const readShare = workload.repeatedPrefixPercent / 100;
  const writeShare = (workload.cacheWritePercent ?? 0) / 100;
  const uncachedShare = 1 - readShare - writeShare;
  const writeRate = workload.cacheWriteTtl === "1h"
    ? pricing.cacheWrite1hPerMillion ?? pricing.inputPerMillion
    : pricing.cacheWrite5mPerMillion ?? pricing.inputPerMillion;
  const readRate = pricing.cachedInputPerMillion ?? pricing.inputPerMillion;
  const inputBeforeBatch = inputTokens / MILLION * (
    uncachedShare * pricing.inputPerMillion + readShare * readRate + writeShare * writeRate
  );
  const batchShare = pricing.batchInputPerMillion !== undefined && pricing.batchOutputPerMillion !== undefined
    ? workload.batchEligiblePercent / 100 : 0;
  const inputBatchFactor = pricing.inputPerMillion > 0 ? (pricing.batchInputPerMillion ?? pricing.inputPerMillion) / pricing.inputPerMillion : 1;
  const outputBatchFactor = pricing.outputPerMillion > 0 ? (pricing.batchOutputPerMillion ?? pricing.outputPerMillion) / pricing.outputPerMillion : 1;
  const monthlyInputCost = inputBeforeBatch * (1 - batchShare + batchShare * inputBatchFactor);
  const monthlyOutputCost = outputTokens / MILLION * pricing.outputPerMillion *
    (1 - batchShare + batchShare * outputBatchFactor);
  return { ...workload, monthlyInputCost, monthlyOutputCost, monthlyTotal: monthlyInputCost + monthlyOutputCost };
}

/**
 * Estimates a candidate's complete post-provider-pricing cost before the
 * hypothetical Meterline capacity discount. Used for ranking so the model
 * recommendation reflects cache and Batch levers rather than list price alone.
 */
function estimateCandidateScenarioCost(workload: Workload, pricing: TokenPricing): number {
  const standard = calculateWorkloadCost(workload, pricing).monthlyTotal;
  const inputTokens = workload.requestsPerMonth * workload.inputTokensPerRequest;
  const outputTokens = workload.requestsPerMonth * workload.outputTokensPerRequest;
  const batchAvailable = pricing.batchInputPerMillion !== undefined && pricing.batchOutputPerMillion !== undefined;
  const batchShare = batchAvailable ? workload.batchEligiblePercent / 100 : 0;
  const cacheReadShare = workload.repeatedPrefixPercent / 100;
  const cacheWriteShare = workload.cacheWritePercent ?? 0;
  const specialStacking = pricing.batchStacksWithCache === true ||
    pricing.cacheWrite5mPerMillion !== undefined || pricing.cacheWrite1hPerMillion !== undefined;

  if (specialStacking) {
    const uncachedShare = Math.max(0, 1 - cacheReadShare - cacheWriteShare / 100);
    const writeShare = cacheWriteShare / 100;
    const readRate = pricing.cachedInputPerMillion ?? pricing.inputPerMillion;
    const writeRate = workload.cacheWriteTtl === "1h"
      ? pricing.cacheWrite1hPerMillion ?? pricing.inputPerMillion
      : pricing.cacheWrite5mPerMillion ?? pricing.inputPerMillion;
    const cachedInputCost = inputTokens / MILLION * (
      uncachedShare * pricing.inputPerMillion +
      cacheReadShare * readRate +
      writeShare * writeRate
    );
    const outputCost = outputTokens / MILLION * pricing.outputPerMillion;
    const batchInputFactor = batchAvailable && pricing.inputPerMillion > 0
      ? pricing.batchInputPerMillion! / pricing.inputPerMillion : 1;
    const batchOutputFactor = batchAvailable && pricing.outputPerMillion > 0
      ? pricing.batchOutputPerMillion! / pricing.outputPerMillion : 1;
    return cachedInputCost * (1 - batchShare + batchShare * batchInputFactor) +
      outputCost * (1 - batchShare + batchShare * batchOutputFactor);
  }

  const nonBatchShare = 1 - batchShare;
  const cacheSavings = pricing.cachedInputPerMillion === undefined ? 0 :
    inputTokens / MILLION * nonBatchShare * cacheReadShare *
      (pricing.inputPerMillion - pricing.cachedInputPerMillion);
  const batchSavings = batchShare === 0 ? 0 :
    inputTokens / MILLION * batchShare * (pricing.inputPerMillion - pricing.batchInputPerMillion!) +
    outputTokens / MILLION * batchShare * (pricing.outputPerMillion - pricing.batchOutputPerMillion!);
  return Math.max(0, standard - cacheSavings - batchSavings);
}

const TASK_ROUTING_SHARE: Record<TaskType, number> = {
  chat: 0.2, classification: 0.5, summarization: 0.35, code: 0.1, rag: 0.15, agent: 0.05,
};

function estimateRoutingSavings(workload: Workload, selectedModel: ModelOption, providerModels: ModelOption[]): number {
  const smallModel = providerModels.find((model) => model.lifecycle !== "deprecated" && model.qualityTier === "economy");
  if (!smallModel || smallModel.id === selectedModel.id || workload.qualityRequirement === "frontier") return 0;
  const routeShare = TASK_ROUTING_SHARE[workload.taskType] ?? 0;
  const selectedPricing = selectedModel.pricing;
  const batchShare = selectedPricing.batchInputPerMillion !== undefined && selectedPricing.batchOutputPerMillion !== undefined ? workload.batchEligiblePercent / 100 : 0;
  const excludedCacheShare = Math.min(1, workload.repeatedPrefixPercent / 100 + (workload.cacheWritePercent ?? 0) / 100);
  const eligibleShare = routeShare * (1 - batchShare) * (1 - excludedCacheShare);
  const inputTokens = workload.requestsPerMonth * workload.inputTokensPerRequest / MILLION;
  const outputTokens = workload.requestsPerMonth * workload.outputTokensPerRequest / MILLION;
  const inputDifference = Math.max(0, selectedPricing.inputPerMillion - smallModel.pricing.inputPerMillion);
  const outputDifference = Math.max(0, selectedPricing.outputPerMillion - smallModel.pricing.outputPerMillion);
  return eligibleShare * (inputTokens * inputDifference + outputTokens * outputDifference);
}

/**
 * Applies provider-specific cache and Batch pricing. Legacy catalogues retain
 * their non-overlapping cache/Batch assumption; providers explicitly marked
 * batchStacksWithCache apply Batch after cached-input pricing. Meterline capacity
 * is a separate scenario.
 */
export function optimizeWorkloads(
  workloads: Workload[],
  models: ModelOption[],
  assumptions: OptimizationAssumptions,
): OptimizationSummary {
  assertPercent(assumptions.committedCapacityDiscountPercent, "Committed-capacity discount");

  const optimized = workloads.map((workload): WorkloadOptimization => {
    assertPercent(workload.repeatedPrefixPercent, "Estimated cache-hit share");
    assertPercent(workload.cacheWritePercent ?? 0, "Estimated cache-write share");
    assertPercent(workload.batchEligiblePercent, "Batch eligible share");
    if (workload.repeatedPrefixPercent + (workload.cacheWritePercent ?? 0) > 100) {
      throw new Error("Cache-read and cache-write shares cannot exceed 100% combined.");
    }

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

    const currentCost = calculateProviderWorkloadCost(workload, currentModel.pricing);
    const candidates = eligibleModels
      .map((model) => ({
        model,
        cost: calculateWorkloadCost({ ...workload, model: model.id }, model.pricing),
        scenarioCost: estimateCandidateScenarioCost({ ...workload, model: model.id }, model.pricing) - estimateRoutingSavings(workload, model, providerModels),
      }))
      .sort((a, b) => a.scenarioCost - b.scenarioCost);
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

    let cacheSavings = 0;
    let batchSavings = 0;
    const routingSavings = estimateRoutingSavings(workload, selected.model, providerModels);

    if (
      pricing.cacheWrite5mPerMillion !== undefined ||
      pricing.cacheWrite1hPerMillion !== undefined ||
      pricing.batchStacksWithCache === true
    ) {
      // Cache reads and writes occupy distinct input-token shares. For providers
      // that document stacking, apply the Batch modifier after cache pricing.
      const readShare = workload.repeatedPrefixPercent / 100;
      const writeShare = (workload.cacheWritePercent ?? 0) / 100;
      const uncachedShare = Math.max(0, 1 - readShare - writeShare);
      const writeRate = workload.cacheWriteTtl === "1h"
        ? pricing.cacheWrite1hPerMillion ?? pricing.inputPerMillion
        : pricing.cacheWrite5mPerMillion ?? pricing.inputPerMillion;
      const readRate = pricing.cachedInputPerMillion ?? pricing.inputPerMillion;
      const adjustedInputCost = (monthlyInputTokens / MILLION) * (
        uncachedShare * pricing.inputPerMillion + readShare * readRate + writeShare * writeRate
      );
      const standardInputCost = (monthlyInputTokens / MILLION) * pricing.inputPerMillion;
      const adjustedBeforeBatch = adjustedInputCost + (monthlyOutputTokens / MILLION) * pricing.outputPerMillion;
      cacheSavings = standardInputCost - adjustedInputCost;

      if (batchShare > 0) {
        const inputFactor = pricing.inputPerMillion > 0 ? pricing.batchInputPerMillion! / pricing.inputPerMillion : 1;
        const outputFactor = pricing.outputPerMillion > 0 ? pricing.batchOutputPerMillion! / pricing.outputPerMillion : 1;
        batchSavings = batchShare * (
          adjustedInputCost * (1 - inputFactor) +
          (monthlyOutputTokens / MILLION) * pricing.outputPerMillion * (1 - outputFactor)
        );
      }
      const afterProviderPricing = Math.max(0, adjustedBeforeBatch - batchSavings - routingSavings);
      const committedCapacitySavings = afterProviderPricing * (assumptions.committedCapacityDiscountPercent / 100);
      const optimizedMonthlyCost = Math.max(0, afterProviderPricing - committedCapacitySavings);
      const monthlySavings = currentCost.monthlyTotal - optimizedMonthlyCost;
      const notes: string[] = [];
      if (currentModel.lifecycle === "deprecated") notes.push("The current model is deprecated. The recommendation is selected only from active catalogue models.");
      if (selected.model.id !== currentModel.id) notes.push(`Model option changed from ${currentModel.label} to ${selected.model.label}.`);
      else notes.push("Current model is the lowest-cost active option in the supplied catalogue.");
      if (writeShare > 0 && cacheSavings > 0) notes.push("Prompt-cache read savings are offset by estimated cache-write charges using the selected TTL.");
      else if (writeShare > 0 && cacheSavings < 0) notes.push("Estimated cache-write charges exceed cache-read savings for the selected TTL; prompt caching increases this scenario's cost.");
      else if (cacheSavings > 0) notes.push("Cached-input savings use this provider's documented cached-token rate.");
      if (batchSavings > 0) notes.push("Batch discount is applied after prompt-cache pricing, consistent with provider stacking rules.");
      if (routingSavings > 0) notes.push("Task-aware routing assumes " + (TASK_ROUTING_SHARE[workload.taskType] * 100).toFixed(0) + "% of easy " + workload.taskType + " requests use the same provider economy model. It excludes cache and Batch shares and requires workload-specific quality validation.");
      if (committedCapacitySavings > 0) notes.push("Meterline committed-capacity discount is a separate hypothetical assignment scenario, not a provider discount.");

      return {
        workloadId: workload.id,
        topModelOptions: candidates.slice(0, 3).map(({ model, cost }) => ({
          id: model.id, label: model.label, qualityTier: model.qualityTier, standardMonthlyCost: cost.monthlyTotal,
          tradeoff: model.qualityTier === "economy" ? "Lowest estimated cost; validate task quality before switching." :
            model.qualityTier === "balanced" ? "Middle ground between cost and capability; benchmark on your workload." :
              "Higher-capability option; usually higher token cost.",
        })),
        workloadName: workload.name,
        currentModel: currentModel.label,
        recommendedModel: selected.model.label,
        currentMonthlyCost: currentCost.monthlyTotal,
        modelAdjustedMonthlyCost: modelAdjustedCost,
        cacheSavings,
        batchSavings,
        routingSavings,
        committedCapacitySavings,
        optimizedMonthlyCost,
        monthlySavings,
        savingsPercent: currentCost.monthlyTotal > 0 ? (monthlySavings / currentCost.monthlyTotal) * 100 : 0,
        notes,
      };
    }

    cacheSavings = pricing.cachedInputPerMillion === undefined
      ? 0
      : (monthlyInputTokens / MILLION) * nonBatchShare *
        (workload.repeatedPrefixPercent / 100) *
        (pricing.inputPerMillion - pricing.cachedInputPerMillion);

    batchSavings = batchShare === 0
      ? 0
      : (monthlyInputTokens / MILLION) * batchShare *
          (pricing.inputPerMillion - pricing.batchInputPerMillion!) +
        (monthlyOutputTokens / MILLION) * batchShare *
          (pricing.outputPerMillion - pricing.batchOutputPerMillion!);

    const afterProviderPricing = Math.max(0, modelAdjustedCost - cacheSavings - batchSavings - routingSavings);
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
    if (routingSavings > 0) {
      notes.push("Task-aware routing assumes " + (TASK_ROUTING_SHARE[workload.taskType] * 100).toFixed(0) + "% of easy " + workload.taskType + " requests use the same provider economy model. It excludes cache and Batch shares and requires workload-specific quality validation.");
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
        tradeoff: model.qualityTier === "economy" ? "Lowest estimated cost; validate task quality before switching." :
          model.qualityTier === "balanced" ? "Middle ground between cost and capability; benchmark on your workload." :
            "Higher-capability option; usually higher token cost.",
      })),
      workloadName: workload.name,
      currentModel: currentModel.label,
      recommendedModel: selected.model.label,
      currentMonthlyCost: currentCost.monthlyTotal,
      modelAdjustedMonthlyCost: modelAdjustedCost,
      cacheSavings,
      batchSavings,
      routingSavings,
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
