# LLM Cost Optimizer

A workload-based LLM spend analysis tool. Users enter their current API workloads, estimate monthly spend, and explore ways to reduce costs while keeping task quality requirements in view.

## Current implementation

- [x] Initial Next.js + TypeScript application scaffold
- [x] Responsive landing page and manual workload entry
- [x] Deterministic input/output token cost calculator
- [x] Initial unit tests for cost calculations
- [x] Provider-aware model matching (prevents cross-provider pricing)
- [x] Quality-tier model selection in a configurable optimization engine
- [x] Sequential cache, batch, and committed-capacity scenario calculations with savings attribution
- [ ] Verified provider-specific pricing, quality benchmarks, and optimization eligibility
- [ ] Gemini plain-English workload intake with schema validation and spend limits
- [ ] Persistent reports, lead capture, and transactional email
- [ ] Shareable public report pages and dynamic Open Graph images
- [ ] CI, full test coverage, and production deployment

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Scripts

- `npm run dev` — local development
- `npm run build` — production build
- `npm run lint` — lint checks
- `npm run typecheck` — TypeScript checks
- `npm test` — automated tests

## Environment variables

The current manual calculator does not require API keys, and the planned Gemini/database/email integrations are not wired yet. Copy `.env.example` to `.env.local` when preparing your local setup. See [`ENV_SETUP.md`](./ENV_SETUP.md) for where to obtain each credential, setup steps, free-tier caveats, and security rules. Never put secret keys in client-side variables such as `NEXT_PUBLIC_*`.

## Important pricing note

The current UI contains a small illustrative OpenAI-only price sample and demonstration optimization assumptions (50% cached-input discount, 50% batch discount, and 20% committed-capacity discount). These values exercise the deterministic engine; they are not verified production terms or final recommendations. Official provider pricing, cache/batch eligibility, source URLs, and checked dates must be recorded in `PRICING_SOURCES.md` before real-world recommendations are enabled.


## Provider catalogue safety

The optimization engine now matches models by both provider and model ID. A model from another provider can never be selected as a cheaper candidate. Providers without a verified catalogue are kept unavailable in the UI; estimates pause rather than borrowing OpenAI prices. The current OpenAI entries remain illustrative sample prices until their source URLs and verification dates are documented in `PRICING_SOURCES.md`.


## Pricing data status (15 December 2026)

The current executable catalogue contains only OpenAI GPT-4o and GPT-4o mini standard text-token list prices. Both are marked deprecated in the official OpenAI model documentation. The values are $2.50/$10.00 and $0.15/$0.60 per million input/output tokens respectively. Other provider choices remain disabled until their pricing dimensions and model-specific optimization terms are represented accurately. See [PRICING_SOURCES.md](./PRICING_SOURCES.md) and [MODEL_TIERS.md](./MODEL_TIERS.md).
