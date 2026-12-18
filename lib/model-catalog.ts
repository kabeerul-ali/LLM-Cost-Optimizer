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
    provider: "Anthropic", id: "claude-opus-5-5", label: "Claude Opus 5.5",
    qualityTier: "frontier", lifecycle: "active",
    pricing: { inputPerMillion: 4, outputPerMillion: 20, cachedInputPerMillion: 0.2,
      cacheWrite5mPerMillion: 5, cacheWrite1hPerMillion: 8,
      batchInputPerMillion: 2, batchOutputPerMillion: 10 },
  },
];