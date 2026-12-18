import { describe, expect, it } from "vitest";
import { MODEL_OPTIONS } from "./model-catalog";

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
    expect(active.map((model) => model.id)).toEqual(["gpt-5.4-mini", "gpt-5.4"]);
  });
  it("includes Mistral models with their documented API IDs and rates", () => {
    const mistral = MODEL_OPTIONS.filter((model) => model.provider === "Mistral");
    expect(mistral.map((model) => model.id)).toEqual([
      "mistral-small-2603",
      "mistral-large-4-0",
    ]);
    expect(mistral[0].pricing).toEqual({
      inputPerMillion: 0.15,
      outputPerMillion: 0.6,
    });
    expect(mistral[1].pricing).toEqual({
      inputPerMillion: 0.7,
      outputPerMillion: 2.1,
      cachedInputPerMillion: 0.07,
    });
  });

  it("includes Anthropic models with cache read, write TTL, and Batch prices", () => {
    const claude = MODEL_OPTIONS.filter((model) => model.provider === "Anthropic");
    expect(claude.map((model) => model.id)).toEqual(["claude-sonnet-5-5", "claude-opus-5-5"]);
    expect(claude[0].pricing).toEqual({
      inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.1,
      cacheWrite5mPerMillion: 2.5, cacheWrite1hPerMillion: 4,
      batchInputPerMillion: 1, batchOutputPerMillion: 5,
    });
    expect(claude[1].pricing).toEqual({
      inputPerMillion: 4, outputPerMillion: 20, cachedInputPerMillion: 0.2,
      cacheWrite5mPerMillion: 5, cacheWrite1hPerMillion: 8,
      batchInputPerMillion: 2, batchOutputPerMillion: 10,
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
});