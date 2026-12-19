import { describe, expect, it } from "vitest";
import {
  buildGeminiIntakePrompt,
  geminiIntakeResponseSchema,
  intakeRequestSchema,
  normalizeIntakeModelIds,
  catalogueIntakeInstruction,
} from "./gemini-intake";

describe("Gemini intake validation", () => {
  it("rejects descriptions that are too short or too long", () => {
    expect(intakeRequestSchema.safeParse({ text: "too short" }).success).toBe(false);
    expect(intakeRequestSchema.safeParse({ text: "a".repeat(5_001) }).success).toBe(false);
  });

  it("accepts a valid workload extraction", () => {
    const result = geminiIntakeResponseSchema.safeParse({
      summary: "One support workload extracted.",
      workloads: [{
        name: "Support assistant",
        provider: "OpenAI",
        model: "gpt-4o-mini",
        requestsPerMonth: 50_000,
        inputTokensPerRequest: 2_000,
        outputTokensPerRequest: 500,
        taskType: "chat",
        qualityRequirement: "balanced",
        repeatedPrefixPercent: 0,
        cacheWritePercent: 0,
        cacheWriteTtl: "5m",
        batchEligiblePercent: 0,
        reviewNotes: [],
        inferredFields: [],
      }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects out-of-range percentages and unknown provider names", () => {
    const base = {
      name: "Support assistant",
      provider: "OpenAI",
      model: "",
      requestsPerMonth: 0,
      inputTokensPerRequest: 0,
      outputTokensPerRequest: 0,
      taskType: "chat",
      qualityRequirement: "balanced",
      repeatedPrefixPercent: 101,
      batchEligiblePercent: 0,
      reviewNotes: ["Confirm token volume."],
    };
    expect(geminiIntakeResponseSchema.safeParse({ summary: "", workloads: [base] }).success).toBe(false);
    expect(geminiIntakeResponseSchema.safeParse({
      summary: "",
      workloads: [{ ...base, provider: "Unknown Provider", repeatedPrefixPercent: 0 }],
    }).success).toBe(false);
  });

  it("instructs the model not to invent missing numbers or model IDs", () => {
    const prompt = buildGeminiIntakePrompt("A support chatbot handles customer questions.");
    expect(prompt).toContain("Never invent a numeric value");
    expect(prompt).toContain("Never guess a model");
    expect(prompt).toContain("inferredFields");
    expect(prompt).toContain("USER WORKLOAD DESCRIPTION:");
  });
});


describe("intake model normalization", () => {
  const base = { name: "Support chatbot", provider: "OpenAI" as const, model: "GPT-5.4", requestsPerMonth: 100000, inputTokensPerRequest: 1500, outputTokensPerRequest: 500, taskType: "chat" as const, qualityRequirement: "balanced" as const, repeatedPrefixPercent: 40, batchEligiblePercent: 25, reviewNotes: [], inferredFields: [] };
  it("normalizes the AI output that caused the reported calculation failure", () => {
    const result = normalizeIntakeModelIds({ summary: "", workloads: [base] });
    expect(result.workloads[0].model).toBe("gpt-5.4");
    expect(result.workloads[0].requestsPerMonth).toBe(100000);
  });
  it("leaves unknown and missing model information for user review", () => {
    const result = normalizeIntakeModelIds({ summary: "", workloads: [{...base, model: "unknown-model"}, {...base, model: ""}, {...base, provider: "Anthropic"}] });
    expect(result.workloads.map(w => w.model)).toEqual(["unknown-model", "", "GPT-5.4"]);
  });
  it("supplies the local catalogue to both extraction providers", () => {
    expect(catalogueIntakeInstruction()).toContain("OpenAI: gpt-5.4 (GPT-5.4)");
    expect(buildGeminiIntakePrompt("OpenAI GPT-5.4")).toContain(catalogueIntakeInstruction());
    expect(catalogueIntakeInstruction()).toContain("Never substitute a different model");
  });
});
