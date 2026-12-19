import type { ModelOption } from "@/lib/cost-engine";

/**
 * Verified API catalogue.
 *
 * All token prices are USD per 1 million tokens. Keep this data separate from
 * the UI so provider expansion and price reviews do not require editing pages.
 * Quality tiers are provisional product heuristics; see MODEL_TIERS.md.
 */
export const MODEL_OPTIONS: ModelOption[] = [
  {
    provider: "OpenAI",
    id: "gpt-4o-mini",
    label: "GPT-4o mini (deprecated)",
    qualityTier: "balanced",
    lifecycle: "deprecated",
    pricing: {
      inputPerMillion: 0.15,
      outputPerMillion: 0.6,
      cachedInputPerMillion: 0.075,
      batchInputPerMillion: 0.075,
      batchOutputPerMillion: 0.3,
    },
  },
  {
    provider: "OpenAI",
    id: "gpt-4o",
    label: "GPT-4o (deprecated)",
    qualityTier: "frontier",
    lifecycle: "deprecated",
    pricing: {
      inputPerMillion: 2.5,
      outputPerMillion: 10,
      cachedInputPerMillion: 1.25,
      batchInputPerMillion: 1.25,
      batchOutputPerMillion: 5,
    },
  },
  {
    provider: "OpenAI",
    id: "gpt-5.4-mini",
    label: "GPT-5.4 mini",
    qualityTier: "balanced",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 0.75,
      outputPerMillion: 4.5,
      cachedInputPerMillion: 0.075,
      batchInputPerMillion: 0.375,
      batchOutputPerMillion: 2.25,
    },
  },
  {
    provider: "OpenAI",
    id: "gpt-5.4",
    label: "GPT-5.4",
    qualityTier: "frontier",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 2.5,
      outputPerMillion: 15,
      cachedInputPerMillion: 0.25,
    },
  },
  {
    provider: "OpenAI",
    id: "gpt-6.3-astra",
    label: "GPT-6.3 Astra",
    qualityTier: "frontier",
    lifecycle: "active",
    pricing: { inputPerMillion: 8, outputPerMillion: 40, cachedInputPerMillion: 0.4, batchInputPerMillion: 4, batchOutputPerMillion: 20 },
  },
  {
    provider: "OpenAI",
    id: "gpt-6.2-sol",
    label: "GPT-6.2 Sol",
    qualityTier: "balanced",
    lifecycle: "active",
    pricing: { inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.1, batchInputPerMillion: 1, batchOutputPerMillion: 5 },
  },
  {
    provider: "OpenAI",
    id: "gpt-6-luna",
    label: "GPT-6 Luna",
    qualityTier: "economy",
    lifecycle: "active",
    pricing: { inputPerMillion: 0.1, outputPerMillion: 0.5, cachedInputPerMillion: 0.01, batchInputPerMillion: 0.05, batchOutputPerMillion: 0.25 },
  },
  {
    provider: "Mistral",
    id: "mistral-small-2603",
    label: "Mistral Small 4",
    qualityTier: "balanced",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 0.15,
      outputPerMillion: 0.6,
    },
  },
  {
    provider: "Mistral",
    id: "mistral-large-4-0",
    label: "Mistral Large 4",
    qualityTier: "frontier",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 0.7,
      outputPerMillion: 2.1,
      cachedInputPerMillion: 0.07,
    },
  },
  {
    provider: "Mistral",
    id: "ministral-3b-2512",
    label: "Ministral 3 3B",
    qualityTier: "economy",
    lifecycle: "active",
    pricing: { inputPerMillion: 0.1, outputPerMillion: 0.1, cachedInputPerMillion: 0.01 },
  },
  {
    provider: "Mistral",
    id: "ministral-8b-2512",
    label: "Ministral 3 8B",
    qualityTier: "balanced",
    lifecycle: "active",
    pricing: { inputPerMillion: 0.15, outputPerMillion: 0.15, cachedInputPerMillion: 0.015 },
  },
  {
    provider: "Mistral",
    id: "ministral-14b-2512",
    label: "Ministral 3 14B",
    qualityTier: "balanced",
    lifecycle: "active",
    pricing: { inputPerMillion: 0.2, outputPerMillion: 0.2, cachedInputPerMillion: 0.02 },
  },
  {
    provider: "Groq",
    id: "openai/gpt-oss-20b",
    label: "GPT-OSS 20B (Groq)",
    qualityTier: "balanced",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 0.17,
      outputPerMillion: 0.36,
      cachedInputPerMillion: 0.09,
    },
  },
  {
    provider: "Groq",
    id: "openai/gpt-oss-120b",
    label: "GPT-OSS 120B (Groq)",
    qualityTier: "frontier",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 0.33,
      outputPerMillion: 0.71,
      cachedInputPerMillion: 0.17,
    },
  },
  {
    provider: "Anthropic", id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5",
    qualityTier: "balanced", lifecycle: "active",
    pricing: { inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.1,
      cacheWrite5mPerMillion: 2.5, cacheWrite1hPerMillion: 4,
      batchInputPerMillion: 1, batchOutputPerMillion: 5 },
  },
  {
    provider: "Anthropic",
    id: "claude-haiku-5-5",
    label: "Claude Haiku 5.5",
    qualityTier: "economy",
    lifecycle: "active",
    pricingNote: "Uses conservative rates for prompts over 100,000 tokens; shorter prompts are cheaper. Batch and cache rates are also modeled conservatively.",
    pricing: { inputPerMillion: 0.5, outputPerMillion: 2.5, cachedInputPerMillion: 0.05, cacheWrite5mPerMillion: 0.625, cacheWrite1hPerMillion: 1, batchInputPerMillion: 0.25, batchOutputPerMillion: 1.25 },
  },
  {
    provider: "Anthropic", id: "claude-opus-5-5", label: "Claude Opus 5.5",
    qualityTier: "frontier", lifecycle: "active",
    pricing: { inputPerMillion: 4, outputPerMillion: 20, cachedInputPerMillion: 0.2,
      cacheWrite5mPerMillion: 5, cacheWrite1hPerMillion: 8,
      batchInputPerMillion: 2, batchOutputPerMillion: 10 },
  },

  {
    provider: "Google",
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    qualityTier: "economy",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 0.3,
      outputPerMillion: 2.5,
      cachedInputPerMillion: 0.03,
      batchInputPerMillion: 0.15,
      batchOutputPerMillion: 1.25,
      batchStacksWithCache: true,
    },
  },
  {
    provider: "Google",
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash",
    qualityTier: "balanced",
    lifecycle: "active",
    pricingNote: "Introductory pricing ends 31 December 2026; standard rates double on 1 January 2027. Refresh pricing before using this estimate after that date.",
    pricing: {
      // Introductory rates through 2026-12-31; Google doubles these on 2027-01-01.
      inputPerMillion: 0.75,
      outputPerMillion: 3.75,
      cachedInputPerMillion: 0.075,
      batchInputPerMillion: 0.375,
      batchOutputPerMillion: 1.875,
      batchStacksWithCache: true,
    },
  },
  {
    provider: "Google",
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    qualityTier: "balanced",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 1.5,
      outputPerMillion: 7.5,
      cachedInputPerMillion: 0.075,
      batchInputPerMillion: 0.75,
      batchOutputPerMillion: 3.75,
      batchStacksWithCache: true,
    },
  },
  {
    provider: "Google",
    id: "gemini-4-neon",
    label: "Gemini 4 Neon",
    qualityTier: "frontier",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 3,
      outputPerMillion: 15,
      cachedInputPerMillion: 0.15,
      batchInputPerMillion: 1.5,
      batchOutputPerMillion: 7.5,
      batchStacksWithCache: true,
    },
  },
  {
    provider: "Google",
    id: "gemini-4-carbon",
    label: "Gemini 4 Carbon",
    qualityTier: "frontier",
    lifecycle: "active",
    pricing: {
      inputPerMillion: 4,
      outputPerMillion: 20,
      cachedInputPerMillion: 0.2,
      batchInputPerMillion: 2,
      batchOutputPerMillion: 10,
      batchStacksWithCache: true,
    },
  },

  {
    provider: "DeepSeek",
    id: "deepseek-flash",
    label: "DeepSeek V4.1 Flash",
    qualityTier: "economy",
    lifecycle: "active",
    pricingNote: "Uses conservative peak-hour rates. DeepSeek off-peak rates are 50% lower during its published off-peak schedule; this estimate does not model time-of-day usage.",
    pricing: {
      inputPerMillion: 0.3,
      outputPerMillion: 1.2,
      cachedInputPerMillion: 0.006,
    },
  },
  {
    provider: "DeepSeek",
    id: "deepseek-v4-pro",
    label: "DeepSeek V4 Pro",
    qualityTier: "frontier",
    lifecycle: "active",
    pricingNote: "Uses conservative peak-hour rates. DeepSeek off-peak rates are 50% lower during its published off-peak schedule; this estimate does not model time-of-day usage.",
    pricing: {
      inputPerMillion: 1.32,
      outputPerMillion: 3.96,
      cachedInputPerMillion: 0.044,
    },
  },
  {
    provider: "Together",
    id: "MiniMaxAI/MiniMax-M3.1-Flash",
    label: "MiniMax M3.1 Flash (Together)",
    qualityTier: "economy",
    lifecycle: "active",
    pricing: { inputPerMillion: 0.15, outputPerMillion: 0.6, cachedInputPerMillion: 0.015 },
  },
  {
    provider: "Together",
    id: "zai-org/GLM-5.3-Flash",
    label: "GLM-5.3 Flash (Together)",
    qualityTier: "balanced",
    lifecycle: "active",
    pricing: { inputPerMillion: 0.15, outputPerMillion: 0.5, cachedInputPerMillion: 0.03 },
  },
  {
    provider: "Together",
    id: "moonshotai/Kimi-K3.1-Pro",
    label: "Kimi K3.1 Pro (Together)",
    qualityTier: "frontier",
    lifecycle: "active",
    pricing: { inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.2 },
  },
];

/** Resolve only unambiguous, provider-scoped catalogue identifiers or display names. */
export function resolveCatalogueModel(provider: string, suppliedModel: string): ModelOption | undefined {
  const query = suppliedModel.trim();
  if (!query) return undefined;
  const candidates = MODEL_OPTIONS.filter(model => model.provider === provider);
  const exact = candidates.find(model => model.id === query);
  if (exact) return exact;
  const normalized = query.toLowerCase();
  const matches = candidates.filter(model =>
    model.id.toLowerCase() === normalized ||
    model.label.toLowerCase() === normalized ||
    model.label.replace(/ \(deprecated\)$/i, "").toLowerCase() === normalized,
  );
  return matches.length === 1 ? matches[0] : undefined;
}
