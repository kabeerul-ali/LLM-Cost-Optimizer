import { describe, expect, it } from "vitest";
import { workloadListSchema } from "./workload-schema";

const valid = {
  id: "w1",
  name: "Support assistant",
  provider: "OpenAI",
  model: "gpt-4o",
  requestsPerMonth: 12000,
  inputTokensPerRequest: 1600,
  outputTokensPerRequest: 400,
  taskType: "chat",
  qualityRequirement: "balanced",
  repeatedPrefixPercent: 35,
  batchEligiblePercent: 20,
};

describe("workloadListSchema", () => {
  it("accepts a valid workload", () => {
    expect(workloadListSchema.safeParse([valid]).success).toBe(true);
  });

  it("rejects negative request counts", () => {
    expect(workloadListSchema.safeParse([{ ...valid, requestsPerMonth: -1 }]).success).toBe(false);
  });

  it("rejects percentages above 100", () => {
    expect(workloadListSchema.safeParse([{ ...valid, repeatedPrefixPercent: 101 }]).success).toBe(false);
  });

  it("rejects unknown provider names", () => {
    expect(workloadListSchema.safeParse([{ ...valid, provider: "Unknown" }]).success).toBe(false);
  });

  it("rejects cache-read and cache-write shares above 100% combined", () => {
    expect(workloadListSchema.safeParse([{ ...valid, repeatedPrefixPercent: 70, cacheWritePercent: 40 }]).success).toBe(false);
  });

  it("accepts an explicit Anthropic cache-write TTL", () => {
    expect(workloadListSchema.safeParse([{ ...valid, provider: "Anthropic", model: "claude-sonnet-5-5", repeatedPrefixPercent: 30, cacheWritePercent: 20, cacheWriteTtl: "1h" }]).success).toBe(true);
  });

  it("rejects empty workload lists", () => {
    expect(workloadListSchema.safeParse([]).success).toBe(false);
  });
});
