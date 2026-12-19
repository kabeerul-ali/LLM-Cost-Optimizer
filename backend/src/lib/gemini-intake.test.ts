import { describe, expect, it } from "vitest";
import {
  buildGeminiIntakePrompt,
  geminiIntakeResponseSchema,
  intakeRequestSchema,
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
