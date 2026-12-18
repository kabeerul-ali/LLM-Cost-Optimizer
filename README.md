# LLM Cost Optimizer

A workload-based LLM spend analysis tool. Users enter their current API workloads, estimate monthly spend, and explore ways to reduce costs while keeping task quality requirements in view.

## Current implementation

- [x] Initial Next.js + TypeScript application scaffold
- [x] Responsive landing page and manual workload entry
- [x] Deterministic input/output token cost calculator
- [x] Initial unit tests for cost calculations
- [x] Provider-aware model matching (prevents cross-provider pricing)
- [x] Quality-tier model selection in a configurable optimization engine
- [x] Model-specific cached-input and Batch API pricing for OpenAI, plus cache-read/write TTL and stacked Batch pricing for Anthropic
- [x] Provider-aware cache and Batch pricing with separate hypothetical Meterline capacity scenario
- [x] Initial multi-provider catalogue for OpenAI, Mistral, Groq, and Anthropic
- [ ] Additional provider catalogue (Google, DeepSeek, Together), quality benchmarks, and measured optimization eligibility
- [x] Gemini-first plain-English workload intake with Zod validation and editable review
- [x] Claude on Amazon Bedrock fallback when Gemini is unavailable or returns invalid extraction
- [x] Server-side provider credentials, bounded timeouts/output, shared $5/day Redis budget reservations, and per-network limits
- [x] AI extraction review notes and manual fallback when both providers are unavailable
- [x] MongoDB Atlas lead capture with validated report snapshots and rate limiting
- [x] Resend transactional lead-summary email with delivery status and idempotency
- [x] Opaque public report links with contact/company fields excluded from public pages
- [x] Responsive shareable report pages with dynamic Open Graph/Twitter metadata and generated social preview images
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

Manual workload entry does not require API keys. AI intake uses Gemini when `GEMINI_API_KEY` is configured, and can fall back to Claude when `AWS_BEARER_TOKEN_BEDROCK`, `AWS_REGION`, and `AWS_MODEL_ID` are configured. Production requires `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for shared AI-budget and lead-rate-limit guards. Lead capture also requires `MONGODB_URI` (and optionally `MONGODB_DATABASE`). Copy `.env.example` to `.env.local` and follow [`ENV_SETUP.md`](./ENV_SETUP.md). See [`AI_INTAKE.md`](./AI_INTAKE.md) for extraction flow, limits, and privacy caveats. Never put secret keys in client-side variables such as `NEXT_PUBLIC_*`.

## Important pricing note

The executable catalogue includes OpenAI GPT-5.4 mini and GPT-5.4 as active recommendation candidates, plus GPT-4o and GPT-4o mini as deprecated baseline-only models. Standard input/output, cached-input, and supported Batch API rates are stored per model. Cache-read and cache-write shares are user estimates. Anthropic prompt-cache TTL charges and Batch modifiers are calculated separately and stacked as documented. The 20% Meterline committed-capacity discount is a separate hypothetical assignment scenario, not an OpenAI price. See [PRICING_SOURCES.md](./PRICING_SOURCES.md) for sources, caveats, and checked dates.


## Provider catalogue safety

The optimization engine now matches models by both provider and model ID. A model from another provider can never be selected as a cheaper candidate. Providers without a verified catalogue are kept unavailable in the UI; estimates pause rather than borrowing OpenAI prices. The current OpenAI entries have official source URLs and a checked date recorded in `PRICING_SOURCES.md`; estimates remain planning scenarios because actual cache hits and batch eligibility are not observed from provider usage.


## Pricing data status (18 December 2026)

The executable catalogue currently contains four OpenAI models, two Mistral models, two Groq-hosted GPT-OSS models, and two Anthropic Claude API models. GPT-5.4 mini and GPT-5.4, Mistral Small 4, Mistral Large 4, Groq GPT-OSS 20B, Groq GPT-OSS 120B, Claude Sonnet 5.5, and Claude Opus 5.5 are active recommendation candidates; GPT-4o and GPT-4o mini are deprecated and retained only for existing-workload baseline calculations. Gemini, DeepSeek, and Together remain disabled until their exact API identifiers, pricing dimensions, cache-write/storage terms, batch eligibility, and lifecycle status are represented and tested. See [PRICING_SOURCES.md](./PRICING_SOURCES.md) and [MODEL_TIERS.md](./MODEL_TIERS.md).


## Lead capture

After calculating a workload scenario, users can submit their name, work email, and optional company. The server validates the contact details and report snapshot, rate-limits submissions (five per IP per hour), applies a honeypot check, and stores the record in the MongoDB Atlas `leads` collection. Raw IP addresses are not persisted. Configure `MONGODB_URI`, `MONGODB_DATABASE`, and the shared Upstash Redis variables before production use. When `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are configured, the server sends a summary email after the lead is stored. Email failure does not discard the lead; the API returns a separate email status. Each saved report receives a cryptographically random URL-safe token. The public `/report/[id]` page retrieves only a validated report snapshot and intentionally excludes contact name, email, and company. Public links are bearer links: anyone who has the URL can view the workload names, model choices, cost breakdown, and recommendation notes. Links are not listed in search engines (`noindex`). Configure `APP_URL` to the deployed public base URL so the API returns canonical links and Resend emails contain the correct URL. Generated Open Graph images and report-specific social metadata provide a branded share preview.
