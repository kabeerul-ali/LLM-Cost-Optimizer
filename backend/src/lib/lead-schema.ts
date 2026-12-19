import { z } from "zod";
import { workloadListSchema } from "./workload-schema";

const optimizationWorkloadSchema = z.object({
  topModelOptions: z.array(z.object({
    id: z.string().min(1).max(160),
    label: z.string().min(1).max(160),
    qualityTier: z.enum(["frontier", "balanced", "economy"]),
    standardMonthlyCost: z.number().finite().min(0).max(1_000_000_000),
    tradeoff: z.string().max(300).optional().default(""),
  })).max(3),
  workloadId: z.string().min(1).max(100),
  workloadName: z.string().min(1).max(120),
  currentModel: z.string().min(1).max(160),
  recommendedModel: z.string().min(1).max(160),
  currentMonthlyCost: z.number().finite().min(0).max(1_000_000_000),
  modelAdjustedMonthlyCost: z.number().finite().min(0).max(1_000_000_000),
  cacheSavings: z.number().finite().min(-1_000_000_000).max(1_000_000_000),
  batchSavings: z.number().finite().min(-1_000_000_000).max(1_000_000_000),
  routingSavings: z.number().finite().min(0).max(1_000_000_000).optional().default(0),
  committedCapacitySavings: z.number().finite().min(0).max(1_000_000_000),
  optimizedMonthlyCost: z.number().finite().min(0).max(1_000_000_000),
  monthlySavings: z.number().finite().min(-1_000_000_000).max(1_000_000_000),
  savingsPercent: z.number().finite().min(-100_000).max(100_000),
  notes: z.array(z.string().max(500)).max(20),
});

export const reportSnapshotSchema = z.object({
  currentMonthlySpend: z.number().finite().min(0).max(1_000_000_000),
  optimizedMonthlySpend: z.number().finite().min(0).max(1_000_000_000),
  monthlySavings: z.number().finite().min(-1_000_000_000).max(1_000_000_000),
  annualSavings: z.number().finite().min(-12_000_000_000).max(12_000_000_000),
  workloads: workloadListSchema,
  optimizationWorkloads: z.array(optimizationWorkloadSchema).min(1).max(50),
});

export type ReportSnapshot = z.infer<typeof reportSnapshotSchema>;

export const leadCaptureSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(100).optional().default(""),
  monthlySpendBand: z.enum(["", "under-100", "100-1k", "1k-10k", "10k-50k", "50k-plus"]).optional().default(""),
  requestMeterlineCall: z.boolean().optional().default(false),
  priceDropAlerts: z.boolean().optional().default(false),
  fax_number: z.string().max(200).optional().default(""),
  report: reportSnapshotSchema,
});

export type LeadCaptureInput = z.infer<typeof leadCaptureSchema>;
