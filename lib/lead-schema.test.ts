import { describe, expect, it } from "vitest";
import { leadCaptureSchema } from "./lead-schema";

import { optimizationWorkload, validLead } from "./lead-fixture";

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
