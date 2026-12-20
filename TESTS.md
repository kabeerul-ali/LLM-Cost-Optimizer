# Tests — Meterwise

## Reproduce the checks

From the repository root, with Node.js 22.12+:

```powershell
cd backend
npm ci
npm run lint
npm run typecheck
npm test
npm run build
cd ../frontend
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

CI: [quality workflow](.github/workflows/ci.yml). The workflow also compares browser/server calculation, catalogue and validation modules. Local automated tests do not need production secrets, and mocked provider responses do not prove that an email was delivered or live API credentials are working.

## Verified run — 20 December 2026

| Suite | Passed | Failed |
| --- | ---: | ---: |
| Backend (Vitest, 13 files) | 131 | 0 |
| Frontend (Node test runner, 2 files) | 12 | 0 |
| Total | 143 | 0 |

Latest verified CI: [run 50589739921](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/actions/runs/50589739921), including two additional tier-coverage tests.

Both applications also passed TypeScript, ESLint and their production builds. The test inventory includes the two regression cases added in the final review (unsupported Ministral cache rates and extraction confirmation).

## Backend — every automated test

Run a single file from `backend/` using `npm test -- src/lib/cost-engine.test.ts` (replace the path for other suites).

### [app.test.ts](backend/src/app.test.ts) — 21 tests

- **Passed:** Express API keeps the default backend API-only even when React has been built
- **Passed:** Express API serves health checks
- **Passed:** Express API allows manual intake when AI keys are missing
- **Passed:** Express API rejects invalid intake and excessive payloads
- **Passed:** Express API saves a lead and returns a canonical report URL
- **Passed:** Express API uses the Netlify frontend origin rather than the incoming Render API host
- **Passed:** Express API does not create or email a broken production link when APP_URL is 
- **Passed:** Express API does not create or email a broken production link when APP_URL is http://localhost:5173
- **Passed:** Express API does not create or email a broken production link when APP_URL is https://127.0.0.1
- **Passed:** Express API does not create or email a broken production link when APP_URL is https://example.com/report/
- **Passed:** Express API does not create or email a broken production link when APP_URL is javascript:alert(1)
- **Passed:** Express API defaults to the Vite frontend in local development without trusting the API host
- **Passed:** Express API returns an existing report without sending a duplicate email
- **Passed:** Express API retains a saved report when email delivery fails
- **Passed:** Express API stops rate-limited requests before saving
- **Passed:** Express API reports database failure without sending mail
- **Passed:** Express API quietly discards honeypot submissions
- **Passed:** Express API returns public report data with no lead contact fields
- **Passed:** Express API rejects malformed and missing tokens
- **Passed:** Express API renders a 1200×630 social preview PNG with the saved amounts
- **Passed:** Express API allows only configured browser origins on preflight

### [brevo-email.test.ts](backend/src/lib/brevo-email.test.ts) — 19 tests

- **Passed:** sendLeadConfirmationEmail skips delivery when Brevo credentials are incomplete
- **Passed:** sendLeadConfirmationEmail skips delivery when Brevo credentials are incomplete
- **Passed:** sendLeadConfirmationEmail skips delivery when Brevo credentials are incomplete
- **Passed:** sendLeadConfirmationEmail sends a text and HTML summary through the Brevo HTTPS API
- **Passed:** sendLeadConfirmationEmail uses the default Meterwise sender name when none is configured
- **Passed:** sendLeadConfirmationEmail rejects malformed sender addresses without a network request
- **Passed:** sendLeadConfirmationEmail rejects malformed sender addresses without a network request
- **Passed:** sendLeadConfirmationEmail rejects malformed sender addresses without a network request
- **Passed:** sendLeadConfirmationEmail rejects unsafe email links without sending mail
- **Passed:** sendLeadConfirmationEmail reports provider error 401 without throwing or retrying
- **Passed:** sendLeadConfirmationEmail reports provider error 403 without throwing or retrying
- **Passed:** sendLeadConfirmationEmail reports provider error 429 without throwing or retrying
- **Passed:** sendLeadConfirmationEmail reports provider error 503 without throwing or retrying
- **Passed:** sendLeadConfirmationEmail treats a response without a valid message ID as failed
- **Passed:** sendLeadConfirmationEmail treats a response without a valid message ID as failed
- **Passed:** sendLeadConfirmationEmail treats a response without a valid message ID as failed
- **Passed:** sendLeadConfirmationEmail treats a response without a valid message ID as failed
- **Passed:** sendLeadConfirmationEmail treats a response without a valid message ID as failed
- **Passed:** sendLeadConfirmationEmail handles a network failure without exposing exception text

### [cost-engine.test.ts](backend/src/lib/cost-engine.test.ts) — 14 tests

- **Passed:** calculateWorkloadCost calculates monthly input and output token costs
- **Passed:** calculateWorkloadCost returns zero cost for zero monthly requests
- **Passed:** calculateWorkloadCost rejects negative token counts
- **Passed:** calculateWorkloadCost rejects non-finite pricing
- **Passed:** calculateCostSummary aggregates multiple workloads and annualizes the total
- **Passed:** calculateCostSummary fails clearly when pricing is missing
- **Passed:** optimizeWorkloads pricing order does not apply cache savings to the batch-eligible share for non-stacking pricing
- **Passed:** optimizeWorkloads pricing order ranks candidates by complete cache and Batch scenario rather than list price
- **Passed:** optimizeWorkloads pricing order applies committed capacity after provider pricing levers
- **Passed:** optimizeWorkloads pricing order does not invent Batch savings when a complete Batch price pair is unavailable
- **Passed:** optimizeWorkloads pricing order routes only the assumed easy-request share to a same-provider economy model
- **Passed:** optimizeWorkloads pricing order does not apply economy routing when the user requires frontier quality
- **Passed:** optimizeWorkloads pricing order keeps routing savings off cache-hit and Batch-eligible traffic
- **Passed:** optimizeWorkloads pricing order does not recommend deprecated models

### [gemini-budget.test.ts](backend/src/lib/gemini-budget.test.ts) — 5 tests

- **Passed:** Gemini daily budget guard reserves no more than the $5 daily application budget
- **Passed:** Gemini daily budget guard limits each IP to ten requests per UTC day
- **Passed:** Gemini daily budget guard resets the local development budget on a new UTC day
- **Passed:** Gemini daily budget guard uses the higher reservation amount for Claude fallback attempts
- **Passed:** Gemini daily budget guard fails closed in production when shared Redis is not configured

### [gemini-intake.test.ts](backend/src/lib/gemini-intake.test.ts) — 7 tests

- **Passed:** Gemini intake validation rejects descriptions that are too short or too long
- **Passed:** Gemini intake validation accepts a valid workload extraction
- **Passed:** Gemini intake validation rejects out-of-range percentages and unknown provider names
- **Passed:** Gemini intake validation instructs the model not to invent missing numbers or model IDs
- **Passed:** intake model normalization normalizes the AI output that caused the reported calculation failure
- **Passed:** intake model normalization leaves unknown and missing model information for user review
- **Passed:** intake model normalization supplies the local catalogue to both extraction providers

### [lead-rate-limit.test.ts](backend/src/lib/lead-rate-limit.test.ts) — 2 tests

- **Passed:** checkLeadRateLimit allows five submissions and blocks the sixth in a local one-hour window
- **Passed:** checkLeadRateLimit starts a fresh window after the previous window expires

### [lead-schema.test.ts](backend/src/lib/lead-schema.test.ts) — 8 tests

- **Passed:** leadCaptureSchema accepts a valid contact and report snapshot
- **Passed:** leadCaptureSchema normalizes whitespace around contact fields
- **Passed:** leadCaptureSchema accepts optional role and monthly LLM spend band
- **Passed:** leadCaptureSchema accepts Meterline call and price-drop alert preferences
- **Passed:** leadCaptureSchema rejects an invalid email
- **Passed:** leadCaptureSchema accepts the honeypot value so the API can silently discard bot submissions
- **Passed:** leadCaptureSchema accepts a negative net cache cost and defaults older reports to zero routing savings
- **Passed:** leadCaptureSchema rejects oversized or invalid report data

### [lead-store.test.ts](backend/src/lib/lead-store.test.ts) — 5 tests

- **Passed:** Neon lead persistence creates a public report and a lead in one transaction with parameterized values
- **Passed:** Neon lead persistence returns the original token on a duplicate and does not insert another report
- **Passed:** Neon lead persistence does not report unrelated unique violations as a successful duplicate
- **Passed:** Neon lead persistence propagates database failure rather than reporting a saved lead
- **Passed:** Neon lead persistence updates email status without modifying report data

### [model-catalog.test.ts](backend/src/lib/model-catalog.test.ts) — 16 tests

- **Passed:** active provider tier coverage covers all three planning tiers for the five full-coverage providers
- **Passed:** active provider tier coverage preserves the documented two-tier limitations without inventing models
- **Passed:** verified model catalogue contains unique provider and model identifiers
- **Passed:** verified model catalogue contains finite non-negative token prices
- **Passed:** verified model catalogue keeps deprecated OpenAI models for baseline pricing only
- **Passed:** verified model catalogue has active OpenAI recommendation candidates
- **Passed:** verified model catalogue includes Mistral models with their documented API IDs and rates
- **Passed:** verified model catalogue does not assume cached token discounts for Ministral models with unlisted rates
- **Passed:** verified model catalogue includes Anthropic models with cache read, write TTL, and Batch prices
- **Passed:** verified model catalogue includes Groq GPT-OSS models with documented IDs and token rates
- **Passed:** verified model catalogue includes the verified Google Gemini Developer API catalogue and stacked discounts
- **Passed:** verified model catalogue includes DeepSeek models with peak-hour pricing and cache-hit rates
- **Passed:** verified model catalogue includes selected Together AI serverless models with cached rates and no Batch discounts
- **Passed:** catalogue model resolution matches the reported uppercase GPT-5.4 extraction and preserves the canonical ID
- **Passed:** catalogue model resolution matches exact display labels and retains case-sensitive canonical IDs
- **Passed:** catalogue model resolution never guesses unknown, missing, partial or cross-provider models

### [optimization-engine.test.ts](backend/src/lib/optimization-engine.test.ts) — 21 tests

- **Passed:** optimizeWorkloads chooses the cheapest model that satisfies the quality requirement
- **Passed:** optimizeWorkloads returns up to three eligible models ordered by standard monthly cost
- **Passed:** optimizeWorkloads limits model comparisons to active models that meet the quality requirement
- **Passed:** optimizeWorkloads keeps frontier workloads on a frontier-tier model
- **Passed:** optimizeWorkloads uses model-specific cache and batch rates without overlapping eligible requests
- **Passed:** optimizeWorkloads does not invent cache or batch savings when the selected model has no such rates
- **Passed:** optimizeWorkloads still applies task-aware routing when cache and Batch are disabled
- **Passed:** optimizeWorkloads never recommends a deprecated model and explains a deprecated current model
- **Passed:** optimizeWorkloads fails clearly when only deprecated models meet the quality requirement
- **Passed:** optimizeWorkloads rejects committed-capacity assumptions outside the 0–100 range
- **Passed:** optimizeWorkloads fails clearly when the current model is missing from the provider catalogue
- **Passed:** optimizeWorkloads never selects a cheaper model from a different provider
- **Passed:** optimizeWorkloads rejects a workload whose selected model belongs to another provider
- **Passed:** optimizeWorkloads rejects cached or batch prices above standard rates
- **Passed:** optimizeWorkloads models Anthropic cache reads, 5-minute writes, and stacked Batch discounts
- **Passed:** optimizeWorkloads models the higher 1-hour cache-write price
- **Passed:** optimizeWorkloads does not apply caching to the batch-eligible request share
- **Passed:** optimizeWorkloads models Gemini cache savings with Batch discounts stacked on cached input
- **Passed:** optimizeWorkloads does not apply Gemini cache/Batch stacking unless the model opts in
- **Passed:** optimizeWorkloads applies DeepSeek cache-hit pricing without inventing Batch discounts
- **Passed:** optimizeWorkloads applies Together AI cached-input pricing without inventing Batch discounts

### [public-report-id.test.ts](backend/src/lib/public-report-id.test.ts) — 2 tests

- **Passed:** public report identifiers creates URL-safe 192-bit identifiers
- **Passed:** public report identifiers rejects malformed identifiers

### [public-reports.test.ts](backend/src/lib/public-reports.test.ts) — 4 tests

- **Passed:** findPublicReport queries by opaque token and returns only the public report snapshot
- **Passed:** findPublicReport does not query Neon for malformed report identifiers
- **Passed:** findPublicReport does not expose a malformed stored report snapshot
- **Passed:** findPublicReport returns null when the token does not exist

### [workload-schema.test.ts](backend/src/lib/workload-schema.test.ts) — 7 tests

- **Passed:** workloadListSchema accepts a valid workload
- **Passed:** workloadListSchema rejects negative request counts
- **Passed:** workloadListSchema rejects percentages above 100
- **Passed:** workloadListSchema rejects unknown provider names
- **Passed:** workloadListSchema rejects cache-read and cache-write shares above 100% combined
- **Passed:** workloadListSchema accepts an explicit Anthropic cache-write TTL
- **Passed:** workloadListSchema rejects empty workload lists

## Frontend — every automated test

From `frontend/`, run `node --test live-estimate.test.mjs` or `node --test server.test.mjs`.

### [live-estimate.test.mjs](frontend/live-estimate.test.mjs)

- **Passed:** live summary uses engine output and responds to input changes and additional workloads
- **Passed:** unknown, incomplete and invalid workloads pause the preview instead of showing stale amounts
- **Passed:** zero workload and cost-increase bars have an honest denominator
- **Passed:** hero renders actual estimator amounts and no illustrative or stale values
- **Passed:** extracted workloads cannot produce live amounts until explicitly reviewed

### [server.test.mjs](frontend/server.test.mjs)

- **Passed:** social metadata uses frontend page and backend image URLs
- **Passed:** independent production frontend serves UI, assets, public metadata and 404s
- **Passed:** Netlify report deep link injects public social preview using Render API
- **Passed:** Netlify report handles missing, invalid, and temporarily unavailable reports without fake preview data
- **Passed:** Netlify report HEAD returns correct status without serving HTML body
- **Passed:** homepage has one canonical URL and absolute social cards for the configured public origin
- **Passed:** real homepage icons survive report injection while all home-specific metadata is removed

## Requirement traceability

- Cost-engine minimum: covered by the cost-engine and optimization-engine suites, including price arithmetic, annualization, non-overlapping cache and Batch traffic, routing exclusion and capacity ordering.
- AI response-validation minimum: covered by the gemini-intake suite, including invalid percentages/providers, range and shape validation, unknown model handling and the reported model alias regression.
- Persistence, rate limit, email failure, report privacy and metadata have dedicated regression tests.

## Live acceptance checks — 20 December 2026

| Scenario | Expected result | Evidence |
| --- | --- | --- |
| Manual multi-workload input and page refresh | Valid estimate; draft restored | Changed 40,000 → 80,000 requests: baseline $400 → $800; multi-workload refresh still covered by regression checks |
| AI intake on valid description with Redis configured | Editable fields and review notes | Passed through Claude Bedrock fallback: exact 80,000 requests, 2,000 input/500 output, model GPT-5.4 mini, 25% cache, 10% batch; budget remaining $4.40 |
| Invalid AI response / unavailable provider | Clear error; manual entry still usable | Automated coverage; repeat live without intentionally using budget excessively |
| Save a fresh report and open public URL | Stored report; no lead contact fields | Passed: [test report](https://meterwise-optimizer.netlify.app/report/w3EwqqTdO3BwI0ltcqU9kasno8C__2s6) shows $800.00 current, $180.05 optimized and $619.95 savings; no contact details |
| Fresh confirmation email | Accepted by Brevo and received in inbox | Passed: provider accepted the email and the matching test message was observed in the inbox at 05:30:48 UTC |
| Share report with a social crawler | Correct report-specific metadata and PNG | Mocked edge tests pass; live check pending |
| Mobile Lighthouse | Performance ≥85, Accessibility ≥90, Best Practices ≥90 | Passed on the deployed homepage before final patch: Performance 100, Accessibility 100, Best Practices 100, SEO 100. [Measured report](https://pagespeed.web.dev/analysis/https-meterwise-optimizer-netlify-app/pjj0rcn6w7dlejxq0hw4re?form_factor=mobile) |
| Budget boundary | Application reservations limited to $5/day | Tested guard; worst-case provider billing remains to be validated |

![Successful workload extraction on the pre-final-patch deployment](docs/screenshots/extraction.jpg)

The live acceptance checks above were run on the pre-final-patch deployment. The review-gate and revised pricing regression tests passed locally. Repeat the smoke checks on the final deploy; the automated budget guard does not certify actual provider billing.
