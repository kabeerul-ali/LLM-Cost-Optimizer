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
});
