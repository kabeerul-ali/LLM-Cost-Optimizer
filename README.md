# Meterwise — LLM Cost Optimizer

React + Vite frontend, Express + Node.js backend, and Neon PostgreSQL. Meterwise estimates model API costs, compares quality-compatible models, and offers caching, batching and routing scenarios. Gemini-first workload extraction has a Claude/Bedrock fallback; manual entry works without AI credentials. Saved reports use opaque links, generated previews, and optional Resend confirmation emails.

## Project structure

```text
LLM-Cost-Optimizer/
├── frontend/       # React UI, standalone Vite build and production server
├── backend/        # Express API, validation, tests, database migrations
├── .github/        # CI checks for both apps independently
├── .gitignore
└── README.md
```

Each application has its own `package.json`, `package-lock.json`, `example.env`, TypeScript and lint configuration. There is intentionally no root npm workspace. Node.js 22.12+ is required. The frontend includes browser-safe copies of the calculation/catalogue/schema modules; CI checks these files against the backend to prevent drift. No UI files are served by the backend.

## Local development (PowerShell)

Clone the branch or pull its latest changes:

```powershell
git clone -b feat/react-express-neon https://github.com/kabeerul-ali/LLM-Cost-Optimizer.git
cd LLM-Cost-Optimizer
```

For an existing clone on this branch, run `git pull origin feat/react-express-neon` instead.

**Terminal 1 — backend**

```powershell
cd backend
npm ci
# Only if you do not already have .env:
Copy-Item example.env .env
# Fill backend/.env with credentials before running migrations.
npm run db:migrate
npm run dev
```

Backend URL: http://127.0.0.1:5000 — JSON service status; health: `/api/health`. Do not overwrite your existing `.env`.

**Terminal 2 — frontend** (from repository root)

```powershell
cd frontend
npm ci
npm run dev
```

Frontend URL: http://127.0.0.1:5173. Vite proxies `/api` to port 5000 in development. No frontend `.env` is required for local development unless you change the API host.

## Environment variables

Use `backend/example.env` for server settings: `DATABASE_URL` (Neon), optionally `DATABASE_URL_UNPOOLED` for migrations, `GEMINI_API_KEY`, `AWS_BEARER_TOKEN_BEDROCK`, `AWS_REGION`, `AWS_MODEL_ID`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `APP_URL`, `CORS_ORIGINS`, `TRUST_PROXY_HOPS` and `PORT`. The shared Redis guard is required for production budget/rate limiting. Never put server credentials in frontend variables. The database migration creates `public_reports` and `leads`; it does not delete or import the older MongoDB database.

Use `frontend/example.env` for public frontend settings. `VITE_API_URL` is the backend origin and must be set before the production build. `BACKEND_URL` optionally overrides the backend origin for server-side report metadata. `APP_URL` is the public frontend origin, and `PORT` controls the standalone production frontend server.

## Deploy independently

Deploy two separate Node-compatible web services (for example on Render) using branch `feat/react-express-neon`. Neither build needs files outside its root directory.

| Setting | Backend service | Frontend service |
|---|---|---|
| Root directory | `backend` | `frontend` |
| Build command | `npm ci && npm run build` | `npm ci && npm run build` |
| Start command | `npm start` | `npm start` |
| Health path | `/api/health` | `/` |

1. Deploy backend with its environment variables. Use the host-provided `PORT`; configure `TRUST_PROXY_HOPS` to the actual trusted ingress proxy count, not a guessed number. Apply `npm run db:migrate` from the backend directory using the target Neon database.
2. Deploy frontend with `VITE_API_URL=https://your-backend-host`, `APP_URL=https://your-frontend-host` (and `BACKEND_URL` if different). The frontend server serves its own Vite assets and injects crawler-readable report metadata fetched from the backend. Node hosting preserves share previews; a static-only host needs separate SPA rewrites and metadata handling.
3. Set backend `APP_URL=https://your-frontend-host` and `CORS_ORIGINS=https://your-frontend-host` (no trailing slash). Redeploy backend. The shared report links and confirmation emails then point at the frontend. The frontend calls the backend directly across origins in production.
4. Test the actual deployed URL, AI extraction, manual cost calculator, lead insert, Resend email, opened report link and its social preview image. Do not consider a deploy complete until those live checks pass.

For local production testing, run `npm run build` then `npm start` in each folder. Configure the backend production environment, including Upstash, before exercising live persistence or AI. Run migrations only against the intended database.

## Quality checks

Run these commands in **each** folder:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

CI independently installs, lints, typechecks, tests and builds both apps. Cost estimates are not guarantees: model quality tiers, routing and capacity assumptions are scenario inputs, not measured performance.

## Assignment documents and evidence

This branch is intentionally restricted to the application and this README. The original [Next.js + Neon assignment branch](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/tree/feat/provider-model-catalogue) retains the detailed assignment documents, pricing sources, model tier rationale and submission templates. The previous React/Express revision `9749397d01367e29275b563699b5e8eff148b0f1` also retains its documentation. The assignment separately calls for named Markdown deliverables; restore/update these for the React/Express architecture before final submission if submitting this branch. Genuine customer interviews, deployed URL, screenshots, demo video, measured Lighthouse results and green CI still need verification/completion.
