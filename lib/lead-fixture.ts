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

export const optimizationWorkload = {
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

export const validLead = {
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

