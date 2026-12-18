import { describe, expect, it } from "vitest";
import { leadCaptureSchema } from "./lead-schema";

const workload = {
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

const optimizationWorkload = {
  topModelOptions: [{ id: "gpt-5.4-mini", label: "GPT-5.4 mini", qualityTier: "balanced", standardMonthlyCost: 8 }],
  workloadId: "w1",
  workloadName: "Support assistant",
  currentModel: "GPT-4o",
  recommendedModel: "GPT-5.4 mini",
  currentMonthlyCost: 12,
  modelAdjustedMonthlyCost: 8,
  cacheSavings: 1,
  routingSavings: 0,
  batchSavings: 0.5,
  committedCapacitySavings: 1.3,
  optimizedMonthlyCost: 5.2,
  monthlySavings: 6.8,
  savingsPercent: 56.6,
  notes: ["Illustrative estimate"],
};

const validLead = {
  name: "Alex Example",
  email: "alex@example.com",
  company: "Example Co",
  fax_number: "",
  report: {
    currentMonthlySpend: 12,
    optimizedMonthlySpend: 5.2,
    monthlySavings: 6.8,
    annualSavings: 81.6,
    workloads: [workload],
    optimizationWorkloads: [optimizationWorkload],
  },
};

describe("leadCaptureSchema", () => {
  it("accepts a valid contact and report snapshot", () => {
    expect(leadCaptureSchema.safeParse(validLead).success).toBe(true);
  });

  it("normalizes whitespace around contact fields", () => {
    const result = leadCaptureSchema.parse({ ...validLead, name: " Alex Example ", email: " alex@example.com " });
    expect(result.name).toBe("Alex Example");
    expect(result.email).toBe("alex@example.com");
  });

  it("accepts optional role and monthly LLM spend band", () => {
    const result = leadCaptureSchema.safeParse({
      ...validLead,
      role: "Engineering Manager",
      monthlySpendBand: "10k-50k",
    });
    expect(result.success).toBe(true);
  });

  it("accepts Meterline call and price-drop alert preferences", () => {
    const result = leadCaptureSchema.safeParse({
      ...validLead,
      requestMeterlineCall: true,
      priceDropAlerts: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    expect(leadCaptureSchema.safeParse({ ...validLead, email: "not-an-email" }).success).toBe(false);
  });

  it("accepts the honeypot value so the API can silently discard bot submissions", () => {
    expect(leadCaptureSchema.safeParse({ ...validLead, fax_number: "spam-link" }).success).toBe(true);
  });

  it("accepts a negative net cache cost and defaults older reports to zero routing savings", () => {
    const result = leadCaptureSchema.safeParse({
      ...validLead,
      report: {
        ...validLead.report,
        optimizationWorkloads: [{ ...optimizationWorkload, cacheSavings: -2, routingSavings: undefined }],
      },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.report.optimizationWorkloads[0].routingSavings).toBe(0);
    }
  });

  it("rejects oversized or invalid report data", () => {
    expect(leadCaptureSchema.safeParse({
      ...validLead,
      report: { ...validLead.report, currentMonthlySpend: -1 },
    }).success).toBe(false);
  });
});
