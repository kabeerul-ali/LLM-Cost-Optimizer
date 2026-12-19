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

## Deploy independently: Netlify + Render

Use branch `feat/react-express-neon`. The frontend and backend have independent dependencies and build commands, and the backend remains API-only.

| Setting | Render backend | Netlify frontend |
|---|---|---|
| Root/base directory | `backend` | `frontend` (configured in root `netlify.toml`) |
| Build command | `npm ci --include=dev && npm run build` | `npm ci --include=dev && npm run build` |
| Start/publish | `npm start` | `dist` |
| Health path | `/api/health` | `/` |

1. Create a free Render web service, or import the root `render.yaml` Blueprint. Choose the React/Express branch. Enter server-side values from `backend/example.env` in Render's environment settings. Keep AWS fallback variables server-side; configure `TRUST_PROXY_HOPS` only after confirming the actual ingress proxy count. Let Render supply `PORT`. Apply `npm run db:migrate` locally from the backend directory against the target Neon database before testing leads.
2. Create a Netlify site from the same Git branch. The root `netlify.toml` sets the frontend base and static output, report deep-link rewrite, and report-only edge middleware. Set `VITE_API_URL=https://your-backend.onrender.com` in Netlify's environment (both Builds and Functions scopes, or all scopes). Optional `BACKEND_URL` overrides the edge runtime API origin; use the same backend URL. Optional Netlify `APP_URL` in Functions scope specifies the canonical frontend origin. No database or AI/email secrets belong in Netlify.
3. Set Render `APP_URL=https://your-frontend.netlify.app` and `CORS_ORIGINS=https://your-frontend.netlify.app` (use your actual site/custom domain). Redeploy Render. The API will reject report saves in production when `APP_URL` is missing or invalid, rather than email a broken backend or localhost URL. Shared links and email point to the same Netlify `/report/{token}` route; the browser calls the Render API directly. A Netlify Edge Function renders crawler-readable Open Graph metadata from the public snapshot; the preview PNG comes from Render.
4. Use a verified sending domain and authorized Resend API key in Render `RESEND_FROM_EMAIL` and `RESEND_API_KEY`. If using `onboarding@resend.dev`, Resend restricts testing recipients; use your own verified domain for real recipient delivery. Resend acceptance is not proof of inbox delivery: check its email logs. Disable click tracking in Resend Domains > selected domain > Configure if you want links not rewritten through a tracking redirect. The email includes a visible copyable link and the UI offers Copy link/Open report/native Share when supported. Re-submitting identical email/report data returns the existing URL without sending another email; use a new report for a fresh delivery test.
5. Test the live API health, manual calculator, AI, lead save, received email, copy link, private/incognito report, and social preview. To see metadata, view the page HTML source for `og:title`, `og:url`, `og:image`; open the image URL directly. The free Render service can be cold after inactivity, so the first request/preview may be delayed or temporarily unavailable. Wake the service and retry before validating previews.

For local testing use `npm run dev` in both folders and backend `APP_URL=http://127.0.0.1:5173` (or `http://localhost:5173`). Local links are only accessible on your own computer. The local standalone frontend `npm run build && npm start` remains available for testing metadata; use deployed HTTPS APP_URL for production-mode lead submission, and configure Upstash. Never expose credentials in frontend environment variables.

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
