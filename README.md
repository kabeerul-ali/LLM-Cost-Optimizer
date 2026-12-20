# Meterwise — LLM Cost Optimizer

![Meterwise brand and cost-optimization illustration](frontend/public/social-card.png)

Meterwise helps engineers, founders and teams paying for LLM APIs understand their monthly spend and compare potential savings before changing a production workload. It calculates model, caching, batch, routing and hypothetical committed-capacity scenarios, then lets users save and share a report without creating an account. The app separates a **React + Vite frontend** from a **Node.js + Express backend** with **Neon PostgreSQL**, and uses AI only to assist workload entry.

[![CI](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/actions/workflows/ci.yml)

**Developed by:** [Kabeerul Ali](https://github.com/kabeerul-ali)

## Live demo

| Resource | Link |
| --- | --- |
| Public application | [meterwise-optimizer.netlify.app](https://meterwise-optimizer.netlify.app/) |
| Backend API | [llm-cost-optimizer-vej3.onrender.com](https://llm-cost-optimizer-vej3.onrender.com/) |
| Backend health check | [/api/health](https://llm-cost-optimizer-vej3.onrender.com/api/health) |
| Source code | [GitHub · main](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/tree/main) |

The links above are the deployed addresses supplied and tested during development. Free hosting can introduce a cold start; the manual calculator does not need the backend to calculate an estimate.

### Try the application

1. Open the live application and enter a monthly workload, or use the AI intake box.
2. Select the provider/model, token counts, task, quality requirement and assumed cache/batch shares.
3. Review the cost breakdown, model options and individual optimization levers.
4. Save your report with your email address. Higher-savings users can request a Meterline follow-up; low-savings users can register interest in future price changes.
5. Open or copy the generated public report URL and check the confirmation email.

### Demo evidence

[Watch the 30-second project demo](frontend/public/meterwise-demo.mp4) · [Open the live application](https://meterwise-optimizer.netlify.app/)

The captioned video walks through genuine deployed application screenshots, not a continuous screen recording. The screenshots below were captured on 20 December 2026. Figures represent estimated workload scenarios, not realized savings.

**Landing page and live estimate**

![Meterwise landing page with live cost estimate](docs/screenshots/landing.jpeg)

**Workload calculator and cost snapshot**

![Meterwise workload input and cost preview](docs/screenshots/calculator.jpeg)

**Detailed cost breakdown**

![Reviewed cost breakdown and optimization levers](docs/screenshots/reviewed-breakdown.jpg)

**Public report**

![Public report showing workload and cost estimates without contact information](docs/screenshots/public-report.jpg)

[Open the test report](https://meterwise-optimizer.netlify.app/report/w3EwqqTdO3BwI0ltcqU9kasno8C__2s6)

### Mobile Lighthouse

| Category | Measured | Required |
| --- | ---: | ---: |
| Performance | 100 | 85 |
| Accessibility | 100 | 90 |
| Best Practices | 100 | 90 |
| SEO | 100 | — |

[PageSpeed Insights result](https://pagespeed.web.dev/analysis/https-meterwise-optimizer-netlify-app/pjj0rcn6w7dlejxq0hw4re?form_factor=mobile) — Lighthouse 13.8.0, emulated Moto G Power and slow 4G; captured 20 December 2026, 05:31 UTC. FCP 0.9 s, LCP 0.9 s, TBT 0 ms, CLS 0, Speed Index 1.3 s. This is a lab measurement of the deployed homepage at that time, before the final review-gate and pricing patch, not field telemetry.

![PageSpeed Insights mobile results](docs/screenshots/mobile-lighthouse.jpg)

## Contents

- [Live demo](#live-demo)
- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Decisions](#decisions)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [How the optimizer calculates costs](#how-the-optimizer-calculates-costs)
- [API reference](#api-reference)
- [Database and privacy](#database-and-privacy)
- [Testing](#testing)
- [Assignment checklist](#assignment-checklist)
- [Deployment](#deployment)
- [Branding, SEO and link previews](#branding-seo-and-link-previews)
- [Troubleshooting](#troubleshooting)
- [Limitations and assignment evidence](#limitations-and-assignment-evidence)

## Features

- **Live cost dashboard:** the headline current spend, optimized spend and estimated savings update immediately as valid workload inputs change. The dashboard pauses on incomplete or invalid inputs instead of retaining misleading totals.
- **Multi-workload calculator:** model, traffic volume, average input/output tokens, task type, quality requirement, estimated cache-hit share, optional cache-write share/TTL and batch eligibility.
- **Seven providers:** OpenAI, Anthropic Claude API, Google Gemini API, Mistral, DeepSeek, Groq and Together AI. The checked-in catalogue determines which models and prices are available.
- **Explainable recommendations:** quality-compatible active models, up to three eligible alternatives, workload-level calculations, and separate estimated savings by optimization lever. Deprecated models remain available for baseline calculation, not new recommendations.
- **AI-assisted workload entry:** describe a workload in plain English, extract structured fields through Gemini, and use Claude on Amazon Bedrock as an optional fallback. Review inferred values and unknown model IDs before calculating.
- **Local drafts:** restore workload inputs and AI review notes from browser storage.
- **Shareable reports:** capture contact details with consent-related options, persist a cost snapshot and create a public report URL that excludes lead contact data.
- **Email confirmation:** Brevo sends the report link and summary through its transactional HTTPS API. Delivery failure does not discard an already saved report.
- **Lead intent:** a follow-up request for savings over $1,000/month, and interest registration for future price alerts below $50/month; actual meeting booking and scheduled price-alert delivery are not implemented.
- **Responsive, branded interface:** consistent navigation, live summary card, mobile-friendly inputs, favicon, home-screen icons and homepage/report-specific social sharing metadata.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 7, TypeScript, CSS, Lucide icons |
| Backend | Node.js 22.12+, Express 5, TypeScript, esbuild |
| Database | Neon PostgreSQL, Neon serverless SQL driver |
| Validation | Zod, shared workload and report contracts |
| AI intake | Google Gemini API, optional Claude via Amazon Bedrock |
| Abuse controls | Upstash Redis REST API, development-only in-memory fallback |
| Email | Brevo transactional email |
| Social previews | Open Graph, Twitter/X metadata, Netlify Edge Functions, @vercel/og |
| Quality | ESLint, TypeScript, Vitest, Node.js test runner, GitHub Actions |
| Hosting | Netlify (frontend), Render (backend), independently deployable |

## Architecture

```mermaid
flowchart LR
    U[Browser] --> F[React + Vite frontend]
    F --> C[Local cost engine and model catalogue]
    F -->|AI extraction and report requests| A[Express API]
    A -->|Validate and persist| N[(Neon PostgreSQL)]
    A -->|Budget and rate limits| R[(Upstash Redis)]
    A -->|Primary extraction| G[Gemini API]
    A -. Optional fallback .-> B[Claude on Bedrock]
    A -->|Confirmation email| E[Brevo]
    S[Social crawler] --> P[Netlify report edge function]
    P -->|Public report snapshot| A
    S -->|Report preview PNG| A
```

The browser performs cost calculations locally; manual analysis does not send workloads to an AI provider. The API is responsible for optional AI extraction, validating report submissions, persisting records, and sending confirmation emails. Each application has its own package and lockfile. CI checks parity of the duplicated, browser-safe calculation, catalogue and validation modules to prevent frontend/backend drift.

A shared report deep link serves the frontend application and receives server-generated metadata from the public snapshot. The backend remains API-only: it does not render or serve the React UI.

### Data flow and scaling

1. The browser restores a draft from local storage and validates manually entered fields.
2. For AI intake, the API checks the input length, per-network usage and shared budget before contacting Gemini or the optional Claude fallback. The response must satisfy the structured workload schema.
3. Extracted and inferred fields remain editable. All estimates remain paused until users explicitly confirm extracted inputs. Confirmation runs the deterministic calculation, with the detailed breakdown and report available only after valid input. Manual entry continues to update live.
4. The deterministic calculator applies the pricing catalogue and produces a scenario, not an invoice. The frontend submits a validated report snapshot and contact information to the API.
5. The API stores the lead and public snapshot atomically in Neon, attempts a confirmation email, and returns the public URL even if email fails.
6. The Netlify edge function reads the public snapshot for crawler metadata; the backend renders the preview image without lead contact data.

To handle 10,000 saved reports per day, first measure database write latency, AI usage, preview generation latency, email acceptance and conversion rates. Keep static delivery on the CDN, use horizontally scalable stateless API instances, preserve a shared atomic budget/rate-limit store, tune PostgreSQL indexes and pooling, and move email retries to a durable queue with an idempotent worker. Generate/cache versioned preview images without exposing personal data, and apply retention and monitoring policies. These are scaling proposals, not features already deployed.

## Decisions

| Decision | Why we chose it | Trade-off |
| --- | --- | --- |
| React + Vite with a separate Express API instead of a single Next.js app | Independent frontend/backend development and deployment, a small static calculator, and a familiar component/API architecture. | Extra CORS, public-origin and edge-preview configuration; duplicated browser-safe modules require CI parity checks. |
| Neon PostgreSQL instead of MongoDB | The lead-to-report relationship, atomic inserts and duplicate detection fit a relational schema; Neon is one of the database choices explicitly named in the brief. | Requires SQL migrations and careful database connection management. |
| Deterministic estimates with an LLM only for intake | Repeatable, testable arithmetic and no AI cost for manual calculation. Structured extraction reduces form-filling effort. | Model suitability remains a heuristic, and incomplete or ambiguous extracted values need human review. |
| Shared Redis budgets and fail-closed production limits | Multiple API instances must respect a common daily reservation counter; missing budget infrastructure must not allow unlimited AI requests. | Requires another service and can temporarily disable AI intake or lead capture if Redis is unavailable. |
| Durable report storage before transactional email, using Brevo | Reports stay usable during email-provider outages; Brevo was chosen after the Resend test-domain restriction prevented general recipient delivery. | No secondary email-provider fallback; verified sender and IP configuration are required. Brevo is a documented deviation from the email providers specifically named in the assignment. |

The common principle is to keep the calculator useful without demanding credentials or a signup, while making limitations and operational dependencies explicit.

## Project structure

```text
LLM-Cost-Optimizer/
├── frontend/
│   ├── public/                    # Brand artwork, icons, manifest, robots, social card
│   ├── src/
│   │   ├── Home.tsx               # Calculator, AI intake and lead form
│   │   ├── LiveCostSummary.tsx    # Reactive monthly cost dashboard
│   │   ├── Report.tsx             # Public report page
│   │   ├── ShareReportLink.tsx     # Copy, open and native share actions
│   │   ├── lib/                  # Browser-safe cost engine, catalogue, schemas
│   │   └── styles.css
│   ├── netlify/edge-functions/    # Crawler-readable report metadata
│   ├── report-metadata.mjs         # Homepage and report metadata helpers
│   ├── server.mjs                 # Optional standalone production UI server
│   ├── example.env
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── app.ts                 # Express routes and middleware
│   │   ├── server.ts              # Backend entry point
│   │   ├── routes/               # AI intake, lead capture, report image
│   │   └── lib/                  # SQL, validation, pricing, budget, email, reports
│   ├── db/migrations/             # Versioned PostgreSQL migration
│   ├── scripts/migrate.mjs
│   ├── example.env
│   └── package.json
├── .github/workflows/ci.yml
├── netlify.toml
├── render.yaml
├── temp.js                       # Temporary local Brevo diagnostic
└── README.md
```

## Getting started

### Prerequisites

- Git
- Node.js **22.12 or newer** and npm
- A Neon database if you want to save reports
- Optional: Gemini, AWS Bedrock, Brevo and Upstash credentials

### 1. Clone the repository

```powershell
git clone -b main https://github.com/kabeerul-ali/LLM-Cost-Optimizer.git
cd LLM-Cost-Optimizer
```

Already cloned? Switch to `main` and pull updates without rewriting your local history.

```powershell
git fetch origin
git switch main
git pull --ff-only origin main
```

### 2. Start the backend (Terminal 1)

From the repository root:

```powershell
cd backend
npm ci
if (!(Test-Path .env)) { Copy-Item example.env .env }
```

Open `backend/.env` and fill in the integrations you intend to test. **Do not overwrite an existing configured .env.** For manual calculation only, you can skip the database migration and leave integration credentials empty.

If you have configured Neon:

```powershell
npm run db:migrate
npm run dev
```

Otherwise run `npm run dev` directly.

- Backend: [http://127.0.0.1:5000](http://127.0.0.1:5000)
- Health check: [http://127.0.0.1:5000/api/health](http://127.0.0.1:5000/api/health)

The backend root returns a JSON service status, not the website.

### 3. Start the frontend (Terminal 2)

Open another terminal at the repository root:

```powershell
cd frontend
npm ci
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). The Vite development proxy forwards `/api` to port 5000, so a frontend .env is not necessary for standard local development. Both terminals must remain running for integrated features.

On macOS/Linux use `cp -n example.env .env` instead of the PowerShell copy command.

## Environment variables

Create `backend/.env` from [backend/example.env](backend/example.env). Never commit actual keys, tokens or database URLs.

| Variable | Purpose |
| --- | --- |
| `PORT` | Backend port; defaults to 5000. Let Render supply its own port. |
| `NODE_ENV` | Development locally; production on the hosted service. |
| `DATABASE_URL` | Neon PostgreSQL connection string for report and lead storage. |
| `DATABASE_URL_UNPOOLED` | Optional direct PostgreSQL connection for migrations. |
| `GEMINI_API_KEY` | Primary AI workload extraction credential. |
| `AWS_BEARER_TOKEN_BEDROCK` | Optional Claude fallback credential. |
| `AWS_REGION`, `AWS_MODEL_ID` | Region and model/inference profile for the Bedrock fallback. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Required for production shared AI budget and lead rate limits. |
| `BREVO_API_KEY` | Optional transactional email credential. |
| `BREVO_FROM_EMAIL` | Plain sender email address verified in Brevo. Do not include a display name, angle brackets or literal quotes in the Render value. |
| `BREVO_FROM_NAME` | Optional display name; defaults to Meterwise. |
| `APP_URL` | Exact public frontend origin for shared reports and email links. |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins. |
| `TRUST_PROXY_HOPS` | Number of trusted reverse-proxy hops; configure only after verifying the host topology. |

Create `frontend/.env` from [frontend/example.env](frontend/example.env) only when needed.

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Public backend origin, required before the deployed Netlify build. Blank in standard local development. |
| `VITE_SITE_URL` | Optional canonical HTTPS frontend origin for homepage metadata and absolute social preview image URLs. Set to the final custom domain or hosted frontend URL. |
| `BACKEND_URL` | Optional server/edge override for the report API origin. |
| `APP_URL` | Public frontend origin for standalone/edge report metadata. |
| `PORT` | Optional standalone production frontend server port (default 5173). |

Variables prefixed with `VITE_` are public build-time configuration. **Never put database, AI, Redis or Brevo credentials in them.**

### Brevo email setup

1. Create a [Brevo account](https://app.brevo.com/) and add a sender in **Settings → Senders, Domains & Dedicated IPs**.
2. Verify the sender email address. If you do not yet own a domain, Brevo may temporarily replace a public email sender domain with its authenticated transactional sending domain. This is a provider-controlled temporary measure, not a delivery guarantee. A verified custom sending domain is recommended for production deliverability.
3. Enable transactional sending and create an API key from [Brevo settings](https://app.brevo.com/settings/keys/api).
4. Set `BREVO_API_KEY`, `BREVO_FROM_EMAIL` and optionally `BREVO_FROM_NAME` in the backend environment. The sender email must be an address you verified in Brevo, not the recipient form or a display-name string.
5. If Brevo rejects an unrecognized IP, open [Authorized IPs](https://app.brevo.com/security/authorised_ips) and allow the trusted IP used for local testing. For Render, open the backend service's **Connect → Outbound** tab and add the listed outbound CIDR ranges to Brevo. Local and deployed requests have different source IPs. Keep IP restrictions enabled; shared Render IP ranges are not exclusive to this application.
6. Deploy the backend and submit a fresh cost scenario. The application sends both plain text and the same branded HTML report via Brevo's HTTPS API, so no SMTP port is needed. Check Brevo's transactional logs for actual delivery.

For local diagnosis, run this from the project root after setting the credentials in `backend/.env`:

```powershell
node temp.js
```

The temporary script checks authentication using `GET /v3/account`, then sends one email to the configured sender using `POST /v3/smtp/email`. It reports the HTTP status and provider error message without logging the API key. The expected successful responses are HTTP 200 and HTTP 201 with a message ID. A message ID confirms acceptance by Brevo, not inbox delivery. The live website passed a fresh confirmation-email test on 20 December 2026, including actual inbox receipt. See [Brevo IP authorization](https://developers.brevo.com/docs/ip-security) and [Render outbound addresses](https://render.com/docs/outbound-ip-addresses).

Migration from the earlier email provider: remove `RESEND_API_KEY` and `RESEND_FROM_EMAIL` from the backend environment. There is no provider fallback; only Brevo is used by the current application. Existing database records and saved report links are unchanged.

### Neon setup

1. Open the [Neon console](https://console.neon.tech/) and select your project, branch, database and role.
2. Copy the connection string into backend `DATABASE_URL`. A direct connection can optionally be used for `DATABASE_URL_UNPOOLED`.
3. From `backend/`, run `npm run db:migrate`.
4. Confirm the `public_reports` and `leads` tables exist before testing report submissions.

Migration 001 creates the PostgreSQL tables and constraints if they do not exist. It does not delete or import any historical MongoDB data.

## How the optimizer calculates costs

Token prices in the catalogue are in USD per one million tokens.

```text
Monthly input tokens  = requests per month × average input tokens
Monthly output tokens = requests per month × average output tokens

Standard monthly cost =
  (monthly input tokens  / 1,000,000 × input price)
+ (monthly output tokens / 1,000,000 × output price)
```

The optimizer uses provider-specific billing rules where the catalogue supports them. For example, certain models can incur cache-write premiums or receive a documented batch discount on cached input; the engine accounts for these rather than treating every provider identically.

1. **Baseline:** calculate current model cost for each workload.
2. **Model selection:** consider active models from the same provider that meet the selected quality requirement. Show eligible alternatives and rank the recommendation using estimated post-provider-pricing cost.
3. **Prompt caching:** apply cached-input reads and, where supported, cache-write/TTL pricing to estimated shares.
4. **Batch processing:** apply documented batch input and output rates only to eligible traffic. The engine avoids overlapping savings unless the catalogue specifically allows stacking.
5. **Task-aware routing:** estimate the effect of shifting eligible easy requests to a same-provider economy model, using separate traffic assumptions.
6. **Committed capacity:** apply the assignment's hypothetical 20% Meterline scenario after provider-pricing changes. This is not an offered provider discount or a guaranteed saving.
7. **Aggregate:** sum workload costs and report the monthly and annual differences. A negative saving represents an estimated cost increase.

```text
Monthly savings = current monthly spend − optimized monthly spend
Annual savings  = monthly savings × 12
```

The calculations are deterministic and separate from AI extraction. AI suggests input fields; it does not invent token prices or calculate the savings. Catalogue entries, documented rate assumptions and quality heuristics must be reviewed over time. See [pricing sources](PRICING_SOURCES.md) and [model tier rationale](MODEL_TIERS.md).

## API reference

Base URL during development: `http://127.0.0.1:5000`.

Public API base: [https://llm-cost-optimizer-vej3.onrender.com](https://llm-cost-optimizer-vej3.onrender.com/).

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/` | JSON service status |
| GET | `/api/health` | Lightweight API health check |
| POST | `/api/gemini-intake` | Validate a natural-language description and extract workload fields |
| POST | `/api/leads` | Validate contact details and report snapshot, create or return a saved report, optionally send email |
| GET | `/api/reports/:id` | Return the public report snapshot and creation time |
| GET | `/api/reports/:id/og` | Render a report-specific 1200 × 630 PNG |
| GET | `/api/report-og?monthly=100&annual=1200` | Generate a preview image from supplied amounts (not a saved report) |

### Health check and AI intake example

```powershell
Invoke-RestMethod http://127.0.0.1:5000/api/health
$body = @{
  text = "Customer support on OpenAI GPT-4o: 40000 requests/month, 2000 input and 500 output tokens/request, balanced quality, 25% cache hits and 10% batch eligible."
} | ConvertTo-Json
Invoke-RestMethod -Uri http://127.0.0.1:5000/api/gemini-intake -Method Post -ContentType "application/json" -Body $body
```

AI intake requires server credentials and respects a shared $5/day reservation budget, with a maximum of 10 provider attempts per network per UTC day. Gemini and Claude reserve different estimated amounts; these are application guardrails, not exact provider-billing caps. An outage or invalid extraction can be handled by manual entry.

The lead request contains contact fields and a validated `report` object (see [lead-schema.ts](backend/src/lib/lead-schema.ts)). Use the UI to generate a valid scenario before submitting. A new saved lead returns HTTP 201 with `success`, `leadId`, `emailStatus` and `reportUrl`. An identical email/report can return the existing link with `duplicate: true` and no additional email.

Common response codes: **400** invalid input, **404** missing report, **413** request too large, **429** limit reached, **502/504** provider failure, **503** missing configuration or temporarily unavailable integration. Health checks confirm the API process is responding, not that every external dependency is healthy.

## Database and privacy

The migration establishes two related tables:

| Table | Contents |
| --- | --- |
| `public_reports` | Random 32-character URL-safe ID, report JSON snapshot, creation timestamp |
| `leads` | Contact and optional company/role details, email/report deduplication hashes, preference flags, report reference and email status |

The lead and report inserts occur in one transaction. A unique email/report fingerprint constraint prevents duplicate submissions from creating multiple records; a duplicate returns the existing report link. Public report lookups read only the public report table, not the lead table.

Security and privacy measures include Zod request validation, bounded request bodies, parameterized SQL, Helmet headers, configured CORS origins, server-side integration credentials, a lead honeypot, per-network lead rate limits and atomic shared Redis AI reservations. A public link is an unlisted bearer link, **not authentication**: anyone possessing it can view the saved workload and cost data. Report pages carry noindex/nofollow directives and are not cached. Avoid including proprietary customer information or secrets in workload names or descriptions.

The stored report is a schema-validated client snapshot, not a server-attested billing statement. Email delivery status records Brevo acceptance/failure, not guaranteed inbox delivery. The AI description and draft may remain in browser local storage, and the description is sent to the configured AI provider only when extraction is requested.

## Testing

### Verified automated test run

On 20 December 2026, the application test suites passed locally: **129 backend tests (13 files)** and **12 frontend tests**, for **141 passing tests**. Type checks, lint and production builds passed for both packages. The [CI run for revision 9ce670b](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/actions/runs/50581527221) also passed. The workflow badge at the top tracks the current main branch; use the actual run for the final submitted commit as evidence. Local automated tests do not prove external provider delivery or Lighthouse scores.

| Test file | Coverage |
| --- | --- |
| [cost-engine.test.ts](backend/src/lib/cost-engine.test.ts) | Token arithmetic, aggregation, invalid inputs, cache/Batch non-overlap and routing eligibility |
| [optimization-engine.test.ts](backend/src/lib/optimization-engine.test.ts) | Model selection, quality constraints, provider pricing/stacking, capacity and savings |
| [model-catalog.test.ts](backend/src/lib/model-catalog.test.ts) | Catalogue structure, provider coverage, lifecycle and pricing validation |
| [workload-schema.test.ts](backend/src/lib/workload-schema.test.ts) | Validation of workload inputs and numerical constraints |
| [gemini-intake.test.ts](backend/src/lib/gemini-intake.test.ts) | AI request and response schema, inferred fields and model normalization |
| [gemini-budget.test.ts](backend/src/lib/gemini-budget.test.ts) | Budget reservation, rate limits and shared store failure behavior |
| [lead-schema.test.ts](backend/src/lib/lead-schema.test.ts) | Lead and report validation |
| [lead-rate-limit.test.ts](backend/src/lib/lead-rate-limit.test.ts) | Lead rate-limiting behavior |
| [lead-store.test.ts](backend/src/lib/lead-store.test.ts) | Storage, deduplication and email-status updates |
| [brevo-email.test.ts](backend/src/lib/brevo-email.test.ts) | Transactional email configuration, payload and error handling |
| [public-report-id.test.ts](backend/src/lib/public-report-id.test.ts) | Public report ID generation and validation |
| [public-reports.test.ts](backend/src/lib/public-reports.test.ts) | Public snapshot lookup and validation |
| [app.test.ts](backend/src/app.test.ts) | API integration and middleware behavior |
| [live-estimate.test.mjs](frontend/live-estimate.test.mjs) | Live summary, invalid inputs and estimator rendering |
| [server.test.mjs](frontend/server.test.mjs) | Production UI server, report metadata, status codes and Netlify edge preview |

Run the quality checks independently in both applications.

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

GitHub Actions runs these checks for both apps on pushes and pull requests to the supported branches, with an additional check for matching shared calculation/catalogue/schema files.

### Manual verification

| Scenario | Expected behavior |
| --- | --- |
| Change a workload's request count or token counts | Live snapshot recalculates; results stay consistent with reviewed breakdown. |
| Add multiple workloads | Aggregate cost equals the sum of individual scenarios. |
| Select a missing model or invalid cache/batch share | Validation or a paused estimate; no invented pricing. |
| Use AI extraction | Extracted fields are editable; uncertain or unknown inputs require review. |
| Save a report with Neon configured | New public report link and lead record; no contact fields in the public report. |
| Email correctly configured | Brevo accepts a confirmation; open the received link and check provider delivery logs. |
| Email unavailable | The saved report remains accessible and can still be copied/shared. |
| Repeat the same submission | Existing link returned without duplicate email. |
| Navigate directly to a report | Report renders without visiting the homepage first. |
| Open an invalid report ID | A clear not-found or unavailable state with no misleading metadata. |
| Check mobile sizes and browser tabs | Layout adapts; brand icon/title are visible; report and home have the correct previews. |

Use this sample manual workload to start:

| Field | Value |
| --- | --- |
| Workload | Customer support assistant |
| Provider / current model | OpenAI / GPT-4o (deprecated baseline) |
| Requests/month | 40,000 |
| Input / output tokens per request | 2,000 / 500 |
| Task / quality | Chat / Balanced |
| Estimated cache read / batch eligible | 25% / 10% |

The result depends on the catalogue revision and scenario assumptions; do not compare against a hard-coded promised savings amount.

## Deployment

Deploy both applications from branch **main**; root configuration files are included.

The current deployment uses these public origins:

| Service | Public origin |
| --- | --- |
| Netlify frontend | `https://meterwise-optimizer.netlify.app` |
| Render backend | `https://llm-cost-optimizer-vej3.onrender.com` |

Use the matching values below for the deployed environment. They are public URLs, not secrets.

**Render backend:**

```dotenv
APP_URL=https://meterwise-optimizer.netlify.app
CORS_ORIGINS=https://meterwise-optimizer.netlify.app
BREVO_FROM_NAME=Meterwise
```

Set the real Neon, Upstash, AI and Brevo credentials separately in Render's Environment settings. Verify your configured sender and any required IP authorizations. Do not copy secret values into the README or frontend.

**Netlify frontend:**

```dotenv
VITE_API_URL=https://llm-cost-optimizer-vej3.onrender.com
VITE_SITE_URL=https://meterwise-optimizer.netlify.app
```

If using the optional Netlify function-scope overrides, set `BACKEND_URL` to the Render origin and `APP_URL` to the Netlify origin.

| Setting | Render backend | Netlify frontend |
| --- | --- | --- |
| Repository | kabeerul-ali/LLM-Cost-Optimizer | kabeerul-ali/LLM-Cost-Optimizer |
| Branch | `main` | `main` |
| Root/base directory | `backend` | `frontend` |
| Build command | `npm ci --include=dev && npm run build` | `npm ci --include=dev && npm run build` |
| Start/publish | `npm start` | `dist` |
| Health path | `/api/health` | `/` |
| Runtime | Node.js 22.12+ | Node.js 22.12+ at build time |

### Render (backend)

1. Open [Render](https://dashboard.render.com/) and create a web service from the repository, or import [render.yaml](render.yaml) as a Blueprint. Set branch to main and verify the settings above.
2. Configure the backend variables from `backend/example.env`; do not copy placeholder values as real credentials. Let Render provide PORT. Set `APP_URL` and `CORS_ORIGINS` to the exact final Netlify HTTPS frontend origin.
3. Run the Neon migration against the intended database from a trusted local environment.
4. Verify the deployed API's `/api/health`. Set the shared Upstash credentials before testing AI or public report submissions in production.

### Netlify (frontend)

1. Open [Netlify](https://app.netlify.com/) and import the same repository and branch. [netlify.toml](netlify.toml) sets the frontend base, output directory, report rewrite and edge function directory.
2. Add `VITE_API_URL` with your actual public Render backend HTTPS origin in both Builds and Functions scope (or all scopes).
3. Set `VITE_SITE_URL` to the final HTTPS frontend origin for canonical links and homepage social cards. The build can also use the deployment's provided `URL` environment value when a valid origin is available.
4. Optionally set `BACKEND_URL` and `APP_URL` in Functions scope to the same public backend and frontend origins used elsewhere. This ensures report metadata has the right API and page origins.
5. Deploy. Test manual calculation first, then AI extraction, report save, email and public sharing. Keep database and provider credentials only on Render.

**Important:** local report URLs such as `http://127.0.0.1:5173/report/...` work only from the local machine. For public sharing and email click-through use the live frontend HTTPS origin. If the free backend has gone cold, wake it with the health endpoint and retry before judging social previews. Hosting quotas and costs may change.

### Standalone frontend production server (optional)

For testing production HTML and report preview behavior without Netlify, create the frontend .env with the appropriate backend origin, then run:

```powershell
cd frontend
npm run build
npm start
```

Stop the Vite dev server first if it is already using port 5173. Use `npm run dev` for local backend integration tests; the production backend deliberately requires a public HTTPS APP_URL and shared Redis for saving leads and AI requests.

## Branding, SEO and link previews

Meterwise uses a deliberately restrained teal and dark-green visual identity. The same three-bar mark appears in the website navigation, browser favicon, mobile app/home-screen icon and dynamically generated report previews.

| Asset | Role |
| --- | --- |
| `frontend/public/brand.svg` | Scalable brand mark and modern browser favicon |
| `frontend/public/favicon.ico` | Multi-size browser fallback |
| `frontend/public/apple-touch-icon.png` | 180 × 180 Apple home-screen icon |
| `frontend/public/icon-192.png`, `icon-512.png` | Manifest app icons |
| `frontend/public/site.webmanifest` | App name, colors and home-screen configuration; not an offline service worker |
| `frontend/public/social-card.png` | 1200 × 630 branded homepage social image (illustration, not real usage data) |
| `frontend/public/robots.txt` | Crawl policy; individual report pages are explicitly noindexed |

The homepage has descriptive title, description, theme color, Open Graph and Twitter/X card metadata, plus WebApplication structured data. Build-time canonical URLs and absolute image URLs use a validated HTTPS origin. If no public origin is available, the local build does not fabricate a canonical domain.

On saved report routes, the edge function or standalone server replaces homepage SEO/social metadata with the individual report's real saved estimated monthly impact, report URL and API-generated image. Homepage canonical and structured data are removed. Missing or temporarily unavailable reports receive no fake savings preview. Favicons and app branding remain in both homepage and report HTML.

Validate deployment by viewing the **page source** (not only the browser DOM) and checking canonical URL, description, `og:title`, `og:url`, `og:image` and Twitter card tags. Open the OG image URL directly, test a saved report link, and verify that the report has only one set of tags and no contact data. Social platforms can cache previously scraped previews.

## Troubleshooting

| Issue | Action |
| --- | --- |
| Backend URL displays JSON instead of the UI | Expected. Start frontend separately and open port 5173. |
| Port already in use | Stop the old dev server/process before restarting, or adjust the API host/proxy intentionally. |
| AI output has unknown model or incomplete fields | Review extracted values and select an available model manually. |
| AI returns 429 or 503 | Check the budget, per-network attempt limit, provider credentials and Upstash availability. Manual entry still works. |
| Failed report submission | Verify Neon URL, migration, production shared Redis, APP_URL and CORS. |
| Brevo returns HTTP 401 / `Key not found` | Copy the complete API key from Brevo API keys settings, not an SMTP key or truncated value. |
| Brevo returns HTTP 401 / unrecognised IP | Allow the current trusted local IP or Render outbound ranges in Brevo Authorized IPs; the key may already be correct. |
| Invalid control characters in an API header | Check the environment variable for pasted line breaks, spaces or literal quotes; use the local diagnostic without printing the key. |
| Brevo returns HTTP 403 | Check sender verification, transactional sending access and provider restrictions. Read the Brevo logs. |
| Email sent but absent from inbox | Check Brevo logs, spam folder and recipient address. Provider acceptance is not a delivery guarantee. |
| Same report does not send a second email | Deduplication is intentional. Use a changed scenario for a fresh delivery test. |
| Report link opens wrong host | Set backend APP_URL to the frontend origin (not Render), then redeploy. Old email links remain unchanged. |
| Social preview has missing image | Verify HTTPS site/API origins, report edge function, backend availability and direct image URL; social crawlers may cache old metadata. |
| Browser still shows old icon | Hard refresh or open a private window; browser favicon caches can persist. |

## Assignment checklist

The six MVP areas are implemented in code. Completion of the code is distinct from completion of the submission requirements.

| Area | Current evidence / remaining work |
| --- | --- |
| Workload input | Seven providers, multiple workloads and persisted drafts. DeepSeek and Groq do not yet have three distinct quality tiers in the catalogue; Pricing sources are documented; catalogue maintenance is ongoing. |
| AI intake | Schema-validated Gemini / optional Claude extraction, editable fields and manual fallback. A live extraction succeeded through Claude fallback; the final review gate pauses amounts until confirmation. |
| Cost engine | Deterministic, provider-specific caching/Batch, task-aware routing and capacity estimates with regression tests. Quality tiers are general planning heuristics rather than validated per-task benchmark classifications. |
| Results | Numeric and chart breakdowns, up to three eligible alternatives, high-savings follow-up and low-savings alert-interest signup. No automated meeting booking or alert delivery is claimed. |
| Lead capture & abuse controls | Neon persistence and deduplication, Brevo integration, input caps and shared reservation budget. Report save and email receipt verified on 20 December. Validate worst-case real provider costs against the $5/day requirement. |
| Shareable results | A fresh public report was opened successfully; contact fields were absent. Crawler-specific image and metadata verification remains. |
| Engineering | Public repository, independent builds, 141 passing tests, type checks, lint, production builds and a green CI run for the previous revision. |
| Deployment | Live frontend, extraction, report persistence and email receipt verified on 20 December. |
| Mobile Lighthouse | Measured 100/100/100/100 on the deployed homepage before the final patch, exceeding the required thresholds. |

### Required submission evidence

The brief specifies exact root filenames and formats. The individual documents are restored for the current React/Express main branch:

| Document | Contents |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design and trade-offs |
| [TESTS.md](TESTS.md) | All 141 tests and execution instructions |
| [PROMPTS.md](PROMPTS.md) | Runtime intake prompts, schema and evolution |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Per-model rates, official sources, verification gaps |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Model and task quality assumptions |
| [BUILD_LOG.md](BUILD_LOG.md) | Six-day reconstruction and developer-reported hours |
| [RETRO.md](RETRO.md) | Retrospective with suggested ratings to review |
| [GTM.md](GTM.md) | Organic first-100-user acquisition plan |
| [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) | Explicitly hypothetical commercial model |
| [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Three supplied customer conversations and feedback-driven changes |
| [LANDING_COPY.md](LANDING_COPY.md) | Shipped hero, proposed mock social proof, FAQs |
| [METRICS.md](METRICS.md) | North star, input metrics and instrumentation plan |

The assignment period is December 15–20, 2026 (approximately four hours per day, as reported by the developer). The repository records five distinct commit dates within that window. The documentation, demo walkthrough, screenshots, Lighthouse audit and live smoke-test evidence are available here.

**Outstanding validation:** final personal self-assessment review and follow-up customer validation; evaluator acceptance of Brevo; a continuous narrated recording if the evaluator requires that format rather than a captioned walkthrough; and workload-specific quality and actual provider billing verification. See [TESTS.md](TESTS.md) for test details.

## Limitations and assignment evidence

Meterwise is a scenario estimator, not a live provider-billing integration. Model availability and pricing can change; quality tiers and task routing are planning heuristics that need workload-specific validation. Actual cache hits, TTL, batch usage and additional charges can differ from input assumptions. Google explicit-cache storage fees are not included; DeepSeek uses conservative catalogue peak-hour prices; the selected Together AI and DeepSeek models do not assume unlisted batch discounts. The hypothetical committed-capacity scenario is not a real provider offer.

Historical drafts are available on the [original Next.js + Neon assignment branch](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/tree/feat/provider-model-catalogue). The restored documents above describe the current React/Express implementation and explicitly distinguish verified evidence, proposals, and known gaps.

The current transactional email provider is Brevo, selected for a domain-free testing path. The assignment names Resend, Postmark, and SES as email provider options; Brevo delivers the same transactional report-link functionality but is not one of the named providers. Confirm evaluator acceptance if the provider list is interpreted strictly.

Customer discovery notes record three developer-supplied interviews, with paraphrased summaries and supplied direct quotations. Launch targets and unit economics are planning assumptions, not observed business results.
