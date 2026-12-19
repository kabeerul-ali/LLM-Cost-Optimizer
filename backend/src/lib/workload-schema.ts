import { z } from "zod";

/** Runtime validation shared by the form/API boundary; values are bounded to avoid abuse. */
export const workloadSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(120),
  provider: z.enum(["OpenAI", "Anthropic", "Google", "Mistral", "DeepSeek", "Groq", "Together"]),
  model: z.string().trim().min(1, "Please select your current model.").max(160),
  requestsPerMonth: z.number().finite().min(0).max(1_000_000_000),
  inputTokensPerRequest: z.number().finite().min(0).max(10_000_000),
  outputTokensPerRequest: z.number().finite().min(0).max(10_000_000),
  taskType: z.enum(["chat", "classification", "summarization", "code", "rag", "agent"]),
  qualityRequirement: z.enum(["frontier", "balanced", "lowest-cost"]),
  repeatedPrefixPercent: z.number().finite().min(0, "Cache-hit share must be between 0 and 100%.").max(100, "Cache-hit share must be between 0 and 100%."),
  cacheWritePercent: z.number().finite().min(0).max(100).optional(),
  cacheWriteTtl: z.enum(["5m", "1h"]).optional(),
  batchEligiblePercent: z.number().finite().min(0, "Batch eligible share must be between 0 and 100%.").max(100, "Batch eligible share must be between 0 and 100%."),
}).superRefine((workload, context) => {
  if (workload.repeatedPrefixPercent + (workload.cacheWritePercent ?? 0) > 100) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["cacheWritePercent"], message: "Cache-read and cache-write shares cannot exceed 100% combined." });
  }
});

export const workloadListSchema = z.array(workloadSchema).min(1).max(50);
export type ValidatedWorkload = z.infer<typeof workloadSchema>;
