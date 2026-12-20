# Architecture — Meterwise

Meterwise is a cost-planning tool for engineers and founders who need to understand and reduce LLM API expenditure. The architecture separates deterministic calculations, optional AI extraction, report persistence and email delivery so that failure in a paid or external service does not prevent manual cost analysis.

**Current deployment:** [React frontend on Netlify](https://meterwise-optimizer.netlify.app/) · [Express API on Render](https://llm-cost-optimizer-vej3.onrender.com/)

## 1. System diagram

```mermaid
flowchart LR
    U["Visitor / engineer"] -->|"HTTPS"| F["Netlify: React + Vite"]
    F <-->|"Workload draft"| L[("Browser local storage")]
    F -->|"Validated workloads"| C["Deterministic cost engine + catalogue"]
    C -->|"Live estimates and reviewed results"| F
    F -->|"JSON: AI intake / lead submission"| A["Render: Node.js + Express"]
    A -->|"Atomic reservations and rate limits"| R[("Upstash Redis")]
    A -->|"Optional structured extraction"| G["Google Gemini"]
    A -.->|"Optional fallback after budget check"| B["Claude via AWS Bedrock"]
    A -->|"Parameterized SQL"| D[("Neon PostgreSQL")]
    A -->|"Transactional HTTPS email"| E["Brevo"]
    E -->|"Report confirmation"| U
    S["Social crawler / shared-link visitor"] --> P["Netlify report edge function"]
    P -->|"Public report snapshot"| A
    S -->|"Report-specific OG image"| A
```

The browser and API are built and deployed independently. Neither the static frontend nor the social-preview edge function needs the private database connection string or AI/email keys. The edge function obtains only the public report projection from the API. The backend root is a JSON service endpoint, not a second frontend.

## 2. Why this stack?

| Choice | Reason | Trade-off |
| --- | --- | --- |
| React + Vite + TypeScript | A form-heavy product benefits from reusable components, reactive calculations and a compact static deployment. Types make numerical and report contracts explicit. | Independent hosting introduces CORS and public URL configuration; SPA social previews require additional edge handling. |
| Node.js + Express | Predictable API routes, familiar middleware and a separate deployment boundary for secrets and external calls. | Two applications must be installed, configured and tested separately. |
| Neon PostgreSQL | Reports and leads have a clear relational relationship, and atomic inserts plus unique constraints prevent duplicate persistence under concurrency. Neon is also an explicitly permitted database in the assignment. | SQL migrations and managed database availability must be handled. |
| Zod and a checked-in model catalogue | Runtime validation prevents malformed inputs and separates changing price data from deterministic calculation logic. | Price changes and tier evidence require maintenance; schema validity does not imply real-world accuracy. |
| Gemini, optional Claude, and Redis | Language models reduce the burden of entering workload numbers. A shared atomic reservation store limits provider calls across instances. | Additional credentials and network services can fail; an estimated reservation is not an exact billing limit. |
| Brevo transactional API | Report links remain useful even when email delivery fails. HTTPS integration avoids SMTP port dependencies. Brevo was selected after Resend's testing-domain restriction. | Verified sender and authorized outbound IP configuration are required; Brevo is a deviation from the specifically named assignment email options. |
| Netlify + Render + GitHub Actions | Static frontend hosting, independent API runtime, social-preview edge support and automated checks from the same repository. | Free hosting may cold-start and shared services have quotas; production monitoring is still necessary. |

The earlier Next.js prototype was replaced by a React/Express split. The earlier MongoDB persistence was replaced by Neon for assignment alignment and transactional integrity. Both decisions trade a simpler initial setup for clearer deployment and data-model boundaries.

## 3. From plain English to a public report

```mermaid
sequenceDiagram
    actor Visitor
    participant UI as React frontend
    participant API as Express API
    participant Redis
    participant AI as Gemini / optional Claude
    participant DB as Neon
    participant Mail as Brevo
    Visitor->>UI: Describe workload
    UI->>API: POST /api/gemini-intake
    API->>API: Validate body and description
    API->>Redis: Reserve attempt and budget
    alt Budget available
        API->>AI: Request structured workload JSON
        AI-->>API: Extraction response
        API->>API: Normalize model IDs and validate schema
        API-->>UI: Editable fields, inferred flags, notes
    else Unavailable or limited
        API-->>UI: Clear failure, manual entry available
    end
    Visitor->>UI: Review and edit workload details
    UI->>UI: Deterministic cost engine
    Visitor->>UI: Review cost breakdown and save
    UI->>API: POST /api/leads
    API->>API: Validate lead and report snapshot
    API->>Redis: Lead rate-limit check
    API->>DB: Atomically store report and lead
    alt New report
        API->>Mail: Send report link and summary
        Mail-->>API: Acceptance or error
        API->>DB: Attempt email status update
    else Duplicate
        API->>API: Reuse existing public report URL
    end
    API-->>UI: Public URL and email status
    UI-->>Visitor: Open, copy or share report
```

### Workload intake

The application supports provider, model, request volume, average input/output tokens, task type, quality requirement, cache-read/write estimates and batch share. Local storage preserves workload drafts across reloads. Manual entry never calls an LLM.

The AI endpoint receives a description of up to 5,000 characters and validates it with [gemini-intake.ts](backend/src/lib/gemini-intake.ts). It supplies extraction instructions and a catalogue of recognized model names, parses JSON, normalizes supported IDs, and rejects invalid structured output. Missing or inferred fields are marked for review. Unknown models remain unselected and prevent a valid estimate. The user can edit extracted fields or continue manually if extraction fails.

**Review gate:** after extraction the hero and calculator show no amounts until the user confirms the edited fields. The review state is persisted with the local draft, and older extracted drafts require a fresh confirmation. Invalid fields keep the estimate paused. Manual entry retains live estimates.

### Deterministic calculation

[Home.tsx](frontend/src/Home.tsx) passes the current workload list to [live-estimate.ts](frontend/src/lib/live-estimate.ts), which validates the inputs and invokes [cost-engine.ts](frontend/src/lib/cost-engine.ts) with the local [model catalogue](frontend/src/lib/model-catalog.ts).

The engine multiplies monthly request volume by token counts and per-million-token prices. It compares quality-eligible active models from the same provider and applies provider-aware cache pricing, batch discounts, eligible task-routing assumptions, and the hypothetical 20% Meterline committed-capacity scenario. Where pricing does not support a lever, it does not assume a discount. Non-overlapping traffic shares and explicitly supported stacking prevent the same traffic from receiving fictitious savings twice. The detailed breakdown and live summary use the same result object. Annual estimates multiply monthly savings by twelve.

Quality tiers are planning heuristics, not benchmark guarantees. Pricing is checked-in rather than fetched live. The 20% scenario is a hypothetical assignment assumption, not a contracted provider price. CI compares duplicated frontend/backend calculation, catalogue and schema files byte-for-byte to reduce drift.

### Report persistence and sharing

[leads.ts](backend/src/routes/leads.ts) validates the request, checks the honeypot and rate limit, then uses [lead-store.ts](backend/src/lib/lead-store.ts) to persist the report. The server currently stores a schema-validated **client snapshot**; it does not independently recompute or attest to its financial results.

```mermaid
erDiagram
    PUBLIC_REPORTS ||--o| LEADS : referenced_by
    PUBLIC_REPORTS {
        varchar public_report_id PK
        jsonb report
        timestamptz created_at
    }
    LEADS {
        uuid id PK
        varchar email
        char email_hash
        char report_fingerprint
        varchar public_report_id FK
        boolean request_meterline_call
        boolean price_drop_alerts
        varchar email_status
        text email_message_id
        timestamptz created_at
    }
```

The [SQL migration](backend/db/migrations/001_neon_leads.sql) defines the foreign key and unique email-hash/report-fingerprint constraint. Both inserts commit together; a concurrent duplicate returns the original public URL rather than inserting another record or sending another email. After persistence, [brevo-email.ts](backend/src/lib/brevo-email.ts) attempts a confirmation containing the report link. Provider failure does not roll back the saved report, and the application records an email status when possible. Provider acceptance is not guaranteed delivery.

Public lookups query the report table without returning the lead's contact fields. The [Netlify edge function](frontend/netlify/edge-functions/report-preview.js) retrieves the public snapshot to inject report-specific Open Graph/Twitter tags into the SPA HTML; the API renders the 1200 × 630 PNG based on saved savings values. Invalid and unavailable reports return explicit error states instead of invented numbers. Report pages are noindexed and not cached. A URL is unlisted, not authenticated: anyone holding it can see the public workload and savings.

## 4. Cost, latency and abuse protection

| Guardrail | Implemented behavior |
| --- | --- |
| AI request body | Express limits the body to 12,000 bytes and the schema limits the description to 5,000 characters. |
| LLM output | Provider requests cap generated output at 768 tokens; invalid, empty or truncated extractions are rejected. |
| Provider timeout | Gemini request timeout is 25 seconds and Claude fallback timeout is 45 seconds. The sequential path can therefore take around 70 seconds plus budget-check/network overhead; this is not a strict end-to-end deadline. |
| Shared daily AI budget | Atomic Redis script reserves $0.10 for Gemini and $0.50 for Claude before each attempt against a $5 UTC-day reservation limit. Fallback consumes a new reservation. |
| Per-network AI attempts | A maximum of 10 provider attempts per network per UTC day, including fallback attempts. |
| Lead submission | A 32,000-byte body limit, validated field lengths, honeypot, and 5 submissions per network per hour. |
| Production failure behavior | Missing shared Redis configuration or a failed reservation prevents AI calls; missing shared lead rate limits prevent report submission. Manual calculation remains available. |
| Email | Brevo request timeout is 10 seconds. A failed email does not invalidate stored reports. |
| Secrets and privacy | API keys and database secrets remain in the backend environment; CORS, Helmet, parameterized SQL and hashed rate-limit keys reduce exposure. Proxy trust is configurable and must match the actual ingress topology. |

Implementation: [intake.ts](backend/src/routes/intake.ts), [gemini-budget.ts](backend/src/lib/gemini-budget.ts), [lead-rate-limit.ts](backend/src/lib/lead-rate-limit.ts), [app.ts](backend/src/app.ts).

**Budget caveat:** the $5 threshold limits application reservations; it is not a provider billing guarantee. Actual cost depends on the chosen API, full prompt length, billing rules and any billable thinking tokens. Verify the conservative worst-case cost of each allowed model and disable unverified models or configure a provider-side spend limit before promising a hard $5 actual-cost ceiling. Redis and database network calls also need explicit bounded deadlines for a strict end-to-end latency guarantee. Local development uses in-memory limits when Redis is absent; that is not a substitute for shared production controls.

## 5. Scaling to 10,000 reports per day

Ten thousand saved reports per day corresponds to about 0.116 saved reports per second on average; an illustrative 20× burst is about 2.3 per second. These are workload assumptions, not measured capacity. The 32 KB request cap implies at most roughly 320 MB/day of incoming lead payload at that volume before protocol overhead, though actual stored report size and index/storage growth need measurement.

The feature can grow without making the calculator itself a paid API:

1. **Keep computation and static delivery at the edge.** Serve the Vite app through Netlify's CDN and keep manual math on the user's device. Scale the stateless Express API horizontally only when measured latency and traffic require it.
2. **Keep shared limits atomic.** Preserve Redis reservations across replicas. Introduce model-specific worst-case billing bounds, a global concurrency limit and a short end-to-end AI deadline. Measure blocked attempts and budget consumption; avoid automatically increasing the spend limit.
3. **Make persistence durable and economical.** Measure Neon transaction latency and storage growth, retain the unique deduplication constraint, and tune indexes from query plans. Establish a business-approved retention policy for personal and report data, including deletion procedures. If needed, independently verify report computations on the server against a versioned catalogue before accepting a trusted financial summary.
4. **Move email off the synchronous path.** Replace synchronous sending with an outbox/queue transaction and an idempotent worker. Make retries bounded and back off on 429 responses; retain delivery states and monitor failures. Report creation must remain successful when the provider is unavailable.
5. **Improve public-preview efficiency.** Cache only public immutable report images with a versioned cache key and appropriate privacy/retention rules. Measure social image generation latency. Keep report page metadata and private information out of unintended shared caches.
6. **Instrument reliability and conversion.** Track successful report creation, API p95 latency, database errors, AI reservation failures, email acceptance/delivery separately, report shares and consented contact requests. Use staged load testing with synthetic non-personal workloads, not paid LLM calls or uncontrolled email sending.

These are proposed improvements for a higher-volume deployment, not claims of currently measured capacity or implemented queueing. The current free-tier setup is appropriate for a take-home demonstration, not a production SLA.

## 6. Engineering verification and known limitations

The [CI workflow](.github/workflows/ci.yml) checks lint, types, tests and both application builds on pushes to main, and checks source parity. The final local verification includes 129 backend and 12 frontend tests.

Remaining work includes crawler verification, workload-specific quality validation, periodic catalogue maintenance and verification of worst-case actual provider billing. Live report persistence, email delivery and fallback intake were checked on 20 December 2026. Mobile Lighthouse results are recorded in README.md and TESTS.md. The high-savings option records contact intent rather than booking a meeting; the low-savings option records price-alert interest rather than running an alert service. No measured hosting capacity or user acquisition outcome is claimed.

See the [README](README.md) for installation, deployments, environment variables and the API endpoint reference.
