import { describe, expect, it } from "vitest";
import { MODEL_OPTIONS, resolveCatalogueModel } from "./model-catalog";

describe("verified model catalogue", () => {
  it("contains unique provider and model identifiers", () => {
    const keys = MODEL_OPTIONS.map((model) => `${model.provider}:${model.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("contains finite non-negative token prices", () => {
    for (const model of MODEL_OPTIONS) {
      expect(model.pricing.inputPerMillion).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(model.pricing.inputPerMillion)).toBe(true);
      expect(model.pricing.outputPerMillion).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(model.pricing.outputPerMillion)).toBe(true);
    }
  });

  it("keeps deprecated OpenAI models for baseline pricing only", () => {
    const deprecated = MODEL_OPTIONS.filter((model) => model.lifecycle === "deprecated");
    expect(deprecated.map((model) => model.id)).toEqual(["gpt-4o-mini", "gpt-4o"]);
  });

  it("has active OpenAI recommendation candidates", () => {
    const active = MODEL_OPTIONS.filter(
      (model) => model.provider === "OpenAI" && model.lifecycle !== "deprecated",
    );
    expect(active.map((model) => model.id)).toEqual(["gpt-5.4-mini", "gpt-5.4", "gpt-6.3-astra", "gpt-6.2-sol", "gpt-6-luna"]);
  });
  it("includes Mistral models with their documented API IDs and rates", () => {
    const mistral = MODEL_OPTIONS.filter((model) => model.provider === "Mistral");
    expect(mistral.map((model) => model.id)).toEqual([
      "mistral-small-2603",
      "mistral-large-4-0",
      "ministral-3b-2512",
      "ministral-8b-2512",
      "ministral-14b-2512",
    ]);
    expect(mistral.find((model) => model.id === "mistral-small-2603")?.pricing).toEqual({
      inputPerMillion: 0.15,
      outputPerMillion: 0.6,
    });
    expect(mistral.find((model) => model.id === "mistral-large-4-0")?.pricing).toEqual({
      inputPerMillion: 0.7,
      outputPerMillion: 2.1,
      cachedInputPerMillion: 0.07,
    });
  });

  it("does not assume cached token discounts for Ministral models with unlisted rates", () => {
    const ministral = MODEL_OPTIONS.filter(model => model.id.startsWith("ministral-"));
    expect(ministral).toHaveLength(3);
    for (const model of ministral) expect(model.pricing.cachedInputPerMillion).toBeUndefined();
  });

  it("includes Anthropic models with cache read, write TTL, and Batch prices", () => {
    const claude = MODEL_OPTIONS.filter((model) => model.provider === "Anthropic");
    expect(claude.map((model) => model.id)).toEqual(["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"]);
    expect(claude.find((model) => model.id === "claude-sonnet-5-5")?.pricing).toEqual({
      inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.1,
      cacheWrite5mPerMillion: 2.5, cacheWrite1hPerMillion: 4,
      batchInputPerMillion: 1, batchOutputPerMillion: 5,
    });
    expect(claude.find((model) => model.id === "claude-opus-5-5")?.pricing).toEqual({
      inputPerMillion: 4, outputPerMillion: 20, cachedInputPerMillion: 0.2,
      cacheWrite5mPerMillion: 5, cacheWrite1hPerMillion: 8,
      batchInputPerMillion: 2, batchOutputPerMillion: 10,
    });
    expect(claude.find((model) => model.id === "claude-haiku-5-5")?.pricing).toMatchObject({
      inputPerMillion: 0.5, outputPerMillion: 2.5, cachedInputPerMillion: 0.05,
      cacheWrite5mPerMillion: 0.625, cacheWrite1hPerMillion: 1,
      batchInputPerMillion: 0.25, batchOutputPerMillion: 1.25,
    });
  });

  it("includes Groq GPT-OSS models with documented IDs and token rates", () => {
    const groq = MODEL_OPTIONS.filter((model) => model.provider === "Groq");
    expect(groq.map((model) => model.id)).toEqual([
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
    ]);
    expect(groq[0].pricing).toEqual({
      inputPerMillion: 0.17,
      outputPerMillion: 0.36,
      cachedInputPerMillion: 0.09,
    });
    expect(groq[1].pricing).toEqual({
      inputPerMillion: 0.33,
      outputPerMillion: 0.71,
      cachedInputPerMillion: 0.17,
    });
  });

  it("includes the verified Google Gemini Developer API catalogue and stacked discounts", () => {
    const google = MODEL_OPTIONS.filter((model) => model.provider === "Google");
    expect(google.map((model) => model.id)).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
      "gemini-4-hydrogen",
      "gemini-4-neon",
      "gemini-4-carbon",
    ]);
    for (const model of google) {
      expect(model.pricing.cachedInputPerMillion).toBeDefined();
      expect(model.pricing.batchInputPerMillion).toBeDefined();
      expect(model.pricing.batchOutputPerMillion).toBeDefined();
      expect(model.pricing.batchStacksWithCache).toBe(true);
    }
    expect(google[0].pricing).toMatchObject({
      inputPerMillion: 0.3,
      outputPerMillion: 2.5,
      cachedInputPerMillion: 0.03,
      batchInputPerMillion: 0.15,
      batchOutputPerMillion: 1.25,
    });
    expect(google[1].pricingNote).toContain("31 December 2026");
    expect(google[1].pricing).toMatchObject({
      inputPerMillion: 0.75,
      outputPerMillion: 3.75,
      cachedInputPerMillion: 0.075,
      batchInputPerMillion: 0.375,
      batchOutputPerMillion: 1.875,
    });
  });


  it("includes DeepSeek models with peak-hour pricing and cache-hit rates", () => {
    const deepseek = MODEL_OPTIONS.filter((model) => model.provider === "DeepSeek");
    expect(deepseek.map((model) => model.id)).toEqual([
      "deepseek-flash",
      "deepseek-v4-pro",
    ]);
    expect(deepseek[0].pricing).toEqual({
      inputPerMillion: 0.3,
      outputPerMillion: 1.2,
      cachedInputPerMillion: 0.006,
    });
    expect(deepseek[1].pricing).toEqual({
      inputPerMillion: 1.32,
      outputPerMillion: 3.96,
      cachedInputPerMillion: 0.044,
    });
    expect(deepseek.every((model) => model.pricingNote?.includes("peak-hour rates"))).toBe(true);
    expect(deepseek.every((model) => model.pricing.batchInputPerMillion === undefined)).toBe(true);
  });
  it("includes selected Together AI serverless models with cached rates and no Batch discounts", () => {
    const together = MODEL_OPTIONS.filter((model) => model.provider === "Together");
    expect(together.map((model) => model.id)).toEqual([
      "MiniMaxAI/MiniMax-M3.1-Flash",
      "zai-org/GLM-5.3-Flash",
      "moonshotai/Kimi-K3.1-Pro",
    ]);
    expect(together.map((model) => model.qualityTier)).toEqual(["economy", "balanced", "frontier"]);
    expect(together.map((model) => model.pricing)).toEqual([
      { inputPerMillion: 0.15, outputPerMillion: 0.6, cachedInputPerMillion: 0.015 },
      { inputPerMillion: 0.15, outputPerMillion: 0.5, cachedInputPerMillion: 0.03 },
      { inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.2 },
    ]);
    expect(together.every((model) => model.pricing.batchInputPerMillion === undefined)).toBe(true);
  });
});


describe("catalogue model resolution", () => {
  it("matches the reported uppercase GPT-5.4 extraction and preserves the canonical ID", () => {
    expect(resolveCatalogueModel("OpenAI", " GPT-5.4 ")?.id).toBe("gpt-5.4");
  });
  it("matches exact display labels and retains case-sensitive canonical IDs", () => {
    expect(resolveCatalogueModel("OpenAI", "GPT-5.4 mini")?.id).toBe("gpt-5.4-mini");
    expect(resolveCatalogueModel("Anthropic", "Claude Sonnet 5.5")?.id).toBe("claude-sonnet-5-5");
    expect(resolveCatalogueModel("Together", "minimaxai/minimax-m3.1-flash")?.id).toBe("MiniMaxAI/MiniMax-M3.1-Flash");
  });
  it("never guesses unknown, missing, partial or cross-provider models", () => {
    expect(resolveCatalogueModel("OpenAI", "gpt-5")).toBeUndefined();
    expect(resolveCatalogueModel("OpenAI", "")).toBeUndefined();
    expect(resolveCatalogueModel("Anthropic", "GPT-5.4")).toBeUndefined();
    expect(resolveCatalogueModel("Anthropic", "Claude Sonnet")).toBeUndefined();
  });
});

describe("active provider tier coverage", () => {
  it("covers all three planning tiers for the five full-coverage providers", () => {
    for (const provider of ["OpenAI", "Anthropic", "Google", "Mistral", "Together"]) {
      const tiers = new Set(MODEL_OPTIONS.filter(model => model.provider === provider && model.lifecycle === "active").map(model => model.qualityTier));
      expect([...tiers].sort()).toEqual(["balanced", "economy", "frontier"]);
    }
  });
  it("preserves the documented two-tier limitations without inventing models", () => {
    for (const provider of ["DeepSeek", "Groq"]) {
      const active = MODEL_OPTIONS.filter(model => model.provider === provider && model.lifecycle === "active");
      expect(active).toHaveLength(2);
      expect(new Set(active.map(model => model.qualityTier)).size).toBe(2);
    }
  });
});
