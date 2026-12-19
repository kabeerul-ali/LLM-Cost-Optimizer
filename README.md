# Meterwise — React + Express + Neon

Meterwise is a free, no-login LLM cost optimizer for engineers and founders who want to understand and reduce production API spend. Users describe one or more workloads, review deterministic cost and savings estimates, compare eligible models, and optionally save a privacy-filtered shareable report. AI is used only to extract workload details; pricing calculations and recommendations remain deterministic and source-documented.

## Current implementation

- [x] Separate React/Vite frontend and Express/Node.js TypeScript backend
- [x] Responsive landing page and manual workload entry
- [x] Deterministic input/output token cost calculator
- [x] Initial unit tests for cost calculations
- [x] Provider-aware model matching (prevents cross-provider pricing)
- [x] Browser-local workload draft persistence across page reloads
- [x] Task-aware economy routing scenario with explicit assumptions and non-overlapping traffic shares
- [x] Savings contribution chart for model downgrade, caching, Batch, and routing
- [x] Quality-tier model selection in a configurable optimization engine
- [x] Model-specific cached-input and Batch API pricing for OpenAI, plus cache-read/write TTL and stacked Batch pricing for Anthropic
- [x] Provider-aware cache and Batch pricing with separate hypothetical Meterline capacity scenario
- [x] Multi-provider catalogue for OpenAI, Mistral, Groq, Anthropic, Google Gemini API, DeepSeek API, and Together AI
- [x] Selected Together AI Serverless catalogue with model-specific cached-input pricing and Batch eligibility checks
- [ ] Quality benchmarks and measured optimization eligibility (tier heuristics are not benchmark guarantees)
- [x] Gemini-first plain-English workload intake with Zod validation and editable review
- [x] Claude on Amazon Bedrock fallback when Gemini is unavailable or returns invalid extraction
- [x] Server-side provider credentials, bounded timeouts/output, shared $5/day Redis budget reservations, and per-network limits
- [x] AI extraction review notes, inferred-field markers, and manual fallback when both providers are unavailable
- [x] Neon PostgreSQL lead capture with validated report snapshots, rate limiting, optional role/spend band, call intent, and price-alert interest capture
- [x] Resend transactional lead-summary email with delivery status and idempotency
- [x] Opaque public report links with contact/company fields excluded from public pages
- [x] Responsive shareable report pages with dynamic Open Graph/Twitter metadata and generated social preview images
- [x] GitHub Actions CI workflow configured for lint, type-check, tests, and build on main pushes/PRs
- [ ] Verify CI for latest React + Express commit; remaining external provider end-to-end tests
- [ ] Production deployment and Lighthouse verification

## Getting started

This is a separate React + Express variant; the original Next.js + Neon implementation remains on `feat/provider-model-catalogue`. It intentionally uses PostgreSQL rather than MongoDB because Neon is explicitly permitted in the brief. The two branches use the same schema; use a separate development database if you do not want to mix their reports.

```powershell
npm ci
Copy-Item backend/example.env backend/.env
# Fill backend/.env with your existing server-only credentials
npm run db:migrate
npm run dev
```

The root development command runs both applications independently. For separate terminals, run `cd backend` and `npm run dev`, then in another terminal run `cd frontend` and `npm run dev`. The backend root returns JSON status even if the React production build exists. The frontend is available only on port 5173 by default. `npm start` inside backend runs the production API only. The optional root-level `npm start` serves both the UI and API for an all-in-one production deployment with crawlable report metadata. To run this full production application locally: `npm run build` then `npm start` (set APP_URL=http://localhost:5000 for this production-mode local test, and configure the shared Upstash guard).

Open http://127.0.0.1:5173 (React). The backend runs at http://localhost:5000. Manual calculations work without a database. To save leads and public reports, configure `DATABASE_URL` in `backend/.env` and run `npm run db:migrate` once against that database before starting the server. The migration is additive and safe to rerun.

## Scripts

- `npm run db:migrate` — initialize the Neon tables on the selected database (Node 22+, direct URL preferred)
- `npm run dev` — start Vite and Express together
- `npm start` — serve built React frontend and API via Express (production safeguards enabled)
- `npm run build` — production build
- `npm run lint` — lint checks
- `npm run typecheck` — TypeScript checks
- `npm test` — automated tests

## Environment variables

Manual workload entry does not require API keys. AI intake uses Gemini when `GEMINI_API_KEY` is configured, and can fall back to Claude when `AWS_BEARER_TOKEN_BEDROCK`, `AWS_REGION`, and `AWS_MODEL_ID` are configured. Production requires `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for shared AI-budget and lead-rate-limit guards. Lead capture also requires `DATABASE_URL` (the Neon connection string) and the database schema created with `npm run db:migrate`. Copy `backend/example.env` to `backend/.env` and follow [`ENV_SETUP.md`](./ENV_SETUP.md). See [`AI_INTAKE.md`](./AI_INTAKE.md) for extraction flow, limits, and privacy caveats. Never put secret keys in client-side variables such as `VITE_*`.

## Important pricing note

The executable catalogue includes OpenAI, Anthropic Claude API, Google Gemini Developer API, DeepSeek API, Together AI Serverless, Mistral, and Groq models. Standard input/output, cached-input, and supported Batch API rates are stored per model. Cache-read and cache-write shares are user estimates. Anthropic and Google Gemini Batch modifiers are applied after cache pricing where their documentation says the discounts stack. Gemini 3.8 Flash has introductory pricing through 31 December 2026 and higher standard rates from 1 January 2027. The 20% Meterline committed-capacity discount is a separate hypothetical assignment scenario, not a provider price. See [PRICING_SOURCES.md](./PRICING_SOURCES.md) for sources, caveats, and checked dates.


## Provider catalogue safety

The optimization engine matches models by both provider and model ID. A model from another provider can never be selected as a cheaper candidate. Providers without a verified catalogue are kept unavailable in the UI; estimates pause rather than borrowing another provider's prices. Enabled model rates and source URLs are recorded in `PRICING_SOURCES.md`; estimates remain planning scenarios because actual cache hits and batch eligibility are not observed from provider usage.


## Pricing data status (19 December 2026)

The catalogue includes seven OpenAI entries (five active and two deprecated baseline-only), five Google Gemini API models, five Mistral models, three Anthropic Claude API models, two DeepSeek API models, two priced Groq-hosted GPT-OSS models, and three Together AI Serverless models. The catalogue now includes GPT-6.3 Astra, GPT-6.2 Sol, GPT-6 Luna, Claude Haiku 5.5, and Ministral 3 3B/8B/14B. Model IDs and rates are recorded in [PRICING_SOURCES.md](./PRICING_SOURCES.md). DeepSeek currently exposes only two priced direct API model IDs, and Groq's other small production Llama models are contact-sales; those providers therefore do not yet meet the assignment's strict three-priced-model requirement. Do not invent missing model prices. Quality tiers and routing splits remain planning assumptions until supported by workload-specific benchmark runs.

## Lead capture

After reviewing and calculating a workload scenario, users can submit their name, work email, and optional company, role, and monthly spend band. High-savings users can request a Meterline call; users with less than $50/month estimated savings can register interest in price-change updates (automated alert delivery is not active yet). The server validates the contact details and report snapshot, rate-limits submissions (five per IP per hour), applies a honeypot check, and atomically stores the contact in PostgreSQL `leads` and the public snapshot in `public_reports`. Raw IP addresses are not persisted. Configure `DATABASE_URL` and the shared Upstash Redis variables before production use. When `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are configured, the server sends a summary email after the lead is stored. Email failure does not discard the lead; the API returns a separate email status. Each saved report receives a cryptographically random URL-safe token. The public `/report/[id]` page retrieves only a validated report snapshot and intentionally excludes contact name, email, company, role, spend band, and follow-up preferences. Public links are bearer links: anyone who has the URL can view the workload names, model choices, cost breakdown, and recommendation notes. Links are not listed in search engines (`noindex`). Configure `APP_URL` to the deployed public base URL so the API returns canonical links and Resend emails contain the correct URL. Generated Open Graph images and report-specific social metadata provide a branded share preview.

**Existing data:** the previous MongoDB database is not deleted or imported by this migration. Reports created there will not resolve in the Neon-backed application until their snapshots and original tokens are explicitly imported. Keep the old database/backup if those links are important.


## Assignment deliverables

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [BUILD_LOG.md](./BUILD_LOG.md) — fill with the real six-day history; current file is a template
- [RETRO.md](./RETRO.md) — answer from actual build experience
- [TESTS.md](./TESTS.md)
- [PRICING_SOURCES.md](./PRICING_SOURCES.md)
- [MODEL_TIERS.md](./MODEL_TIERS.md)
- [PROMPTS.md](./PROMPTS.md)
- [GTM.md](./GTM.md)
- [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) — scenario assumptions, not actual company metrics
- [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) — must be completed with three real interviews
- [LANDING_COPY.md](./LANDING_COPY.md)
- [METRICS.md](./METRICS.md)

The README still needs three genuine product screenshots, a real demo-video URL, and the deployed URL before submission.


## Evidence required before submission

- [ ] Add at least three genuine screenshots of the deployed product.
- [ ] Add a real demo-video URL.
- [ ] Add the live deployed URL and confirm it is reachable.
- [ ] Record Lighthouse mobile results: Performance 85+, Accessibility 90+, Best Practices 90+.
- [ ] Confirm the latest CI checks are green.


## Decisions

1. **React and Express with separate folders:** Vite provides the client application, Express owns the API, public report HTML metadata and image generation. The shared typed cost and validation modules live in backend/src/lib and only browser-safe modules are imported by React. Express serves the compiled frontend in production, so there is no cross-origin dependency.
2. **Deterministic TypeScript for cost math instead of asking an LLM:** token prices, cache rules, Batch eligibility, routing assumptions, and committed-capacity discounts must be inspectable and testable. The LLM is restricted to extracting workload facts; Zod validates those facts before a user reviews them.
3. **Manual entry remains available when AI is unavailable:** AI providers can time out, reject requests, return invalid JSON, or exhaust the shared budget. Manual workload entry therefore remains the fallback and does not depend on an AI key.
4. **Neon PostgreSQL for lead/report persistence:** Neon is explicitly listed in the assignment. Separate tables isolate contact fields from public report reads; transactional inserts and a unique deduplication constraint preserve consistency.
5. **Conservative, provider-specific pricing instead of filling catalogue gaps with guesses:** models are matched within their provider, unsupported prices pause estimates, and cache/Batch behavior is modeled only where a documented rate is available. Quality tiers and routing splits are labeled as hypotheses, not benchmark guarantees.

## Deploy

Deploy this variant as a Node.js web service (for example, Render). Express serves the built React assets and API together; do not deploy only the frontend static files.

1. Import the `feat/react-express-neon` branch in a Node.js web service at the repository root.
2. Use Node.js 22.12+; build command: `npm ci && npm run build`; start command: `npm start`. The host supplies PORT. Do not use a static-only hosting configuration.
3. Add the production environment variables from `backend/example.env` in the host's project settings. At minimum, configure `APP_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `DATABASE_URL` for production lead capture and shared abuse protection. Add Gemini and Bedrock credentials for AI intake, and Resend credentials for transactional email.
4. Run `npm run db:migrate` from a trusted local terminal connected to the deployment database before the first deployment using Neon. The existing Neon schema is compatible. Set TRUST_PROXY_HOPS only to the actual number of trusted ingress proxy hops so per-IP limits cannot be bypassed. Set `APP_URL` to the exact deployed origin, redeploy, and test manual calculation, AI intake, lead persistence, email delivery, and a newly generated public report URL.
5. Keep all credentials server-side. Never add them to `VITE_*` variables or commit them to the repository.

A deployment is not considered complete until its URL is reachable and the above production flows have been tested. The live URL, three genuine screenshots, demo-video URL, and measured mobile Lighthouse scores must be added below before submission.

## Submission evidence

- **Live deployment:** pending — add the reachable production URL.
- **Demo video:** pending — add a real walkthrough URL.
- **Screenshots:** pending — add at least three genuine screenshots of the working product.
- **Mobile Lighthouse:** pending — record Performance (85+), Accessibility (90+), and Best Practices (90+) from the deployed URL.
