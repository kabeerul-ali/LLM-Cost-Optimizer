# Automated tests

Run all tests with:

```bash
npm test
```

The current Vitest suite is organized into these files:

| Test file | Coverage |
|---|---|
| `backend/src/lib/cost-engine.test.ts` | Input/output token cost arithmetic, zero-volume workloads, invalid negative/non-finite inputs, multi-workload and annual totals, missing pricing |
| `backend/src/lib/optimization-engine.test.ts` | Model selection, routing, cache/Batch interaction and committed savings |
| `backend/src/app.test.ts` | Express API HTTP integration: validation, lead persistence and email behavior with mocked services, rate limiting, public report responses and PNG preview |
| `backend/src/lib/model-catalog.test.ts` | Unique provider/model IDs, valid non-negative prices, catalogue integrity and lifecycle assumptions |
| `backend/src/lib/workload-schema.test.ts` | Workload shape, required fields, bounds, supported providers and percentage validation |
| `backend/src/lib/gemini-intake.test.ts` | Intake length limits, valid extraction JSON, invalid provider/percentages, prompt safeguards against invented facts |
| `backend/src/lib/gemini-budget.test.ts` | Daily $5 budget reservation and budget guard behavior |
| `backend/src/lib/lead-schema.test.ts` | Lead payload validation and report snapshot constraints |
| `backend/src/lib/lead-rate-limit.test.ts` | Local one-hour submission limit and rejection after the configured maximum |
| `backend/src/lib/public-report-id.test.ts` | Cryptographically random URL-safe public report IDs and malformed-ID rejection |
| `backend/src/lib/public-reports.test.ts` | Parameterized Neon report lookup and contact-field exclusion |
| `backend/src/lib/lead-store.test.ts` | Atomic insert requests, normalized-email deduplication, database errors and email-status updates (mocked driver) |
| `backend/src/lib/resend-email.test.ts` | Missing email configuration, Resend delivery handling, safe email content and idempotency behavior |

## Assignment coverage checklist
- [x] At least five cost-engine test cases exist in `backend/src/lib/cost-engine.test.ts`.
- [x] Dedicated cost-engine assertions cover cache/Batch non-overlap, routing exclusions, frontier quality gating, model ranking, and committed-capacity order.
- [x] AI extraction tests validate the required `inferredFields` marker and malformed/defaulted output in `backend/src/lib/gemini-intake.test.ts`.
- [ ] Add route-level integration tests for Gemini timeout, invalid provider JSON, Bedrock fallback, budget exhaustion, and manual fallback response.
- [x] Lead API integration tests cover duplicate submissions, database failure, email failure, and rate limiting. Schema tests cover optional role/spend-band and call/price-alert preferences.
- [x] Report API integration tests cover invalid/unknown IDs, privacy and social metadata.

Do not treat a listed test as passing until `npm test` has been run against the current branch and the result recorded. This file describes the test suite and explicitly records remaining coverage work.