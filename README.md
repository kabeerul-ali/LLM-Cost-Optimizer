# LLM Cost Optimizer

A workload-based LLM spend analysis tool. Users enter their current API workloads, estimate monthly spend, and explore ways to reduce costs while keeping task quality requirements in view.

## Current implementation

- [x] Initial Next.js + TypeScript application scaffold
- [x] Responsive landing page and manual workload entry
- [x] Deterministic input/output token cost calculator
- [x] Initial unit tests for cost calculations
- [ ] Verified multi-provider pricing catalogue
- [ ] Task-specific model quality tiers and sourced recommendations
- [ ] Caching, batch, routing, and committed-capacity optimization engine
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

The current manual calculator does not require API keys. Future server-side integrations will be documented here and in `.env.example`. Never put secret keys in client-side variables such as `NEXT_PUBLIC_*`.

## Important pricing note

The current UI contains a small illustrative OpenAI-only price sample to exercise the calculator. It is not yet the verified production pricing catalogue and must not be treated as a final recommendation. Official provider pricing, cache/batch terms, source URLs, and checked dates will be recorded in `PRICING_SOURCES.md` before optimization recommendations are enabled.
