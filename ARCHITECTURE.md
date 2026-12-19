# Architecture

## Product
Meterwise is a free, no-login LLM workload cost estimator for engineers and founders. It compares the user's current model with eligible models from the same provider and estimates pricing levers from published API rates.

## Stack decision
- React 19 + Vite in frontend/: interactive form, cost summary and public report UI. Express 5 + Node.js in backend/: intake, lead persistence, report API and dynamic Open Graph images/HTML metadata. Express is API-only by default; Vite proxies /api in development. An explicit all-in-one production start mode serves the compiled frontend and crawlable social metadata.
- TypeScript: typed workload, model-pricing, and report contracts.
- Zod: runtime validation for manual workloads, AI output, and lead submissions.
- Neon PostgreSQL: stores submitted leads and public report snapshots in separate tables.
- Upstash Redis REST: shared rate-limit and AI-budget counters in production.
- Gemini API: primary plain-English intake; Claude through Amazon Bedrock is the configured fallback.
- Resend: transactional report email.
- Vitest, ESLint, TypeScript, GitHub Actions: automated quality checks.

Neon is explicitly listed in the assignment. The driver uses parameterized serverless HTTP SQL queries and transactions. The app does not require a database for manual cost estimation.

## System diagram
```mermaid
flowchart TD
  A[Visitor] --> B[React workload form]
  B --> C[Zod workload validation]
  B --> D[POST /api/gemini-intake]
  D --> E[Shared budget and rate guard]
  E --> F[Gemini API]
  F -->|failure or invalid output| G[Claude on Amazon Bedrock]
  F -->|valid JSON| H[Zod extraction validation]
  G --> H
  H -->|failure| B
  H -->|success + review notes| B
  C --> I[Deterministic cost engine]
  I --> J[Results and model comparisons]
  J --> K[POST /api/leads]
  K --> L[Neon PostgreSQL]
  K --> M[Resend]
  L --> N[Public /report/[id]]
  N --> O[Dynamic Open Graph image]
```

## Data flow
1. Visitor enters one or more workload lines manually, or submits a plain-English description.
2. The AI route enforces request length and reserves shared budget before calling a provider. Gemini is primary; Claude on Bedrock is fallback.
3. Provider output is parsed as JSON and validated with Zod. Missing or uncertain facts are represented as review notes; no costs are calculated by the LLM.
4. The browser shows extracted values for review/editing. The deterministic cost engine uses the model catalogue and workload assumptions to calculate the baseline and optimization scenario.
5. After results are shown, the visitor may submit contact details. The server validates and rate-limits the request, stores the report snapshot, then attempts transactional email.
6. The public report route resolves an opaque token and renders only workload/report fields. Contact name, email, and company are not included in the public report. The page is public to anyone with its link and is marked noindex.
7. The report page metadata references a generated Open Graph/Twitter preview image.

## Cost and latency bounds
- Manual entry works without any AI credentials.
- Intake text is capped at 5,000 characters and the API body at 12 KB.
- Gemini output is capped at 768 tokens and has a 25-second timeout; Bedrock fallback has a 45-second timeout.
- A shared $5/day AI budget reservation and per-network attempt limit are enforced through Upstash in production. The route fails closed if the shared budget guard is unavailable.
- Cost math and recommendation selection are deterministic TypeScript, not LLM-generated.
- Lead submissions are size-limited, schema-validated, honeypot-checked, and rate-limited.
- Secrets are server-side environment variables; never expose them through NEXT_PUBLIC variables.

## Scaling to 10,000 reports/day
- Move report generation to a queue and use idempotent workers for email and report persistence.
- Review PostgreSQL indexes and scheduled retention policies based on an explicit privacy policy.
- Use Redis-backed distributed rate limits and budget reservations across all server instances.
- Cache immutable model catalogue versions and attach a catalogue version to every saved report.
- Add structured observability for intake provider latency, fallback rate, validation failures, database errors, and email status without logging raw workload descriptions or secrets.
- Load-test report reads and writes; add connection-pool limits and backpressure.
- Add automated provider-price freshness checks and alert on stale catalogue entries.

## Known limitations
- Quality tiers are planning heuristics, not measured equivalence guarantees. Production routing requires representative workload benchmarks.
- The estimate uses user-entered token volumes and cache/batch eligibility rather than live provider telemetry. Task-aware routing uses documented heuristic splits by task type and is disabled for frontier-only workloads; it is not a measured quality guarantee.
- The Meterline 20% committed-capacity benefit is a hypothetical assignment scenario, not an available provider contract.
- Anyone with a public report URL can view its workload and savings data.