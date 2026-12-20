import { optimizeWorkloads, type OptimizationAssumptions, type OptimizationSummary, type Workload } from "./cost-engine";
import { MODEL_OPTIONS } from "./model-catalog";
import { workloadListSchema } from "./workload-schema";

export type LiveEstimate = { summary: OptimizationSummary; error: null } | { summary: null; error: string };

/** One calculation feeds the live dashboard, reviewed breakdown and saved report. */
export function estimateWorkloads(workloads: Workload[], assumptions: OptimizationAssumptions, reviewPending = false): LiveEstimate {
  if (reviewPending) return { summary: null, error: "Review the extracted workload fields, then confirm them to calculate your costs." };
  const parsed = workloadListSchema.safeParse(workloads);
  if (!parsed.success) return { summary: null, error: parsed.error.issues[0]?.message ?? "Review your workload details." };
  if (workloads.some(workload => !MODEL_OPTIONS.some(model => model.id === workload.model && model.provider === workload.provider))) {
    return { summary: null, error: "Select a verified current model for every workload." };
  }
  try {
    return { summary: optimizeWorkloads(parsed.data, MODEL_OPTIONS, assumptions), error: null };
  } catch (error) {
    return { summary: null, error: error instanceof Error ? error.message : "Unable to calculate this scenario. Review your inputs." };
  }
}

export function compareSpend(current: number, optimized: number): { currentWidth: number; optimizedWidth: number } {
  const max = Math.max(0, current, optimized);
  if (!Number.isFinite(max) || max <= 0) return { currentWidth: 0, optimizedWidth: 0 };
  const width = (value: number) => Math.min(100, Math.max(0, value / max * 100));
  return { currentWidth: width(current), optimizedWidth: width(optimized) };
}
