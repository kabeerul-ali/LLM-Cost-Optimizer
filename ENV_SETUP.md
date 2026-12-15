# Environment Variables Setup Guide

This guide explains where to get each environment variable and how to add it locally. **The current app is still in its manual-calculator phase:** it does not consume Gemini, database, or email credentials yet. Add the keys now if you want to prepare your local environment, but they will not activate those integrations until the corresponding code is implemented.

## 1. Create your local environment file

From the project root:

```bash
# Windows PowerShell
Copy-Item .env.example .env.local

# Windows CMD
copy .env.example .env.local

# macOS / Linux
cp .env.example .env.local
```

Next.js automatically loads `.env.local`. You can use `.env` too, but keep real credentials out of Git. The repository's `.gitignore` should keep local env files untracked.

After changing environment variables, stop and restart the dev server:

```bash
npm run dev
```

## 2. Gemini API key — `GEMINI_API_KEY`

Gemini will be used later for plain-English workload intake. The key must only be read by server-side code.

1. Open [Google AI Studio](https://aistudio.google.com/).
2. Sign in with your Google account.
3. Open the API key section: [Get API key](https://aistudio.google.com/app/apikey).
4. Create an API key in a Google Cloud project (or select an eligible existing project).
5. Copy the key and set it in `.env.local`:

```env
GEMINI_API_KEY=your_actual_key_here
```

6. Keep `GEMINI_MODEL=gemini-3.8-flash`. The current intake route intentionally rejects other model IDs so the per-request budget reservation remains predictable.

**Implemented:** the server-side intake route currently uses only `gemini-3.8-flash`, caps user text at 5,000 characters and generated output at 768 tokens, and reserves $0.10 from a shared $5/day budget before each call (maximum 50 calls/day globally). Each network is limited to 10 requests/day. The budget reservation is conservative and is not refunded after provider errors. Gemini pricing and model availability can change; review the official [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) and [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) before changing the model or token limits.

For production, the route fails closed unless both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are configured. This shared Redis counter is atomic across server instances. For local development without Redis, an in-memory guard is used; it resets when the dev server restarts and is not a production spend guarantee. To test the production-grade guard locally, configure an Upstash Redis REST database too.

## 3. Shared daily budget store — Upstash Redis

The Gemini endpoint uses Upstash Redis in production to enforce one atomic daily budget across all server instances.

1. Create a Redis database at [Upstash Console](https://console.upstash.com/).
2. Open the database's REST API section.
3. Copy the REST URL into `UPSTASH_REDIS_REST_URL`.
4. Copy the REST token into `UPSTASH_REDIS_REST_TOKEN`.
5. Keep both values server-side and never commit them.

The application reserves $0.10 per AI call and allows at most 50 reservations per UTC day ($5 total), plus a 10-request/day per-network limit. If Redis is unavailable in production, AI extraction is disabled rather than bypassing the budget guard. Manual entry continues to work.

## 4. Database — `DATABASE_URL` (future integration)



When the database is selected:
1. Create a database/project with the chosen provider.
2. Create a database user with only the permissions the app needs.
3. Restrict network access to the application/deployment environment where possible.
4. Copy the provider's connection string.
5. Set it as `DATABASE_URL`, following the exact format documented by that provider.

Never commit the connection string. It commonly contains a username and password.

## 5. Transactional email — Resend (future integration)

The future report-email workflow is planned around Resend. No email is sent by the current app yet.

1. Create/sign in to an account at [Resend](https://resend.com/).
2. Open the API Keys page in the Resend dashboard and create a key.
3. Add it to `.env.local`:

```env
RESEND_API_KEY=re_your_actual_key_here
```

4. Verify a sending domain in Resend and use an approved sender address:

```env
RESEND_FROM_EMAIL=LLM Cost Optimizer <reports@your-verified-domain.com>
```

Do not use an example domain as a real sender. Sending limits and domain requirements can change; verify the current Resend dashboard/docs before relying on the free tier.

## 6. App URL — `APP_URL`

For local development, keep:

```env
APP_URL=http://localhost:3000
```

When deployed, set this to the exact public base URL, for example `https://your-deployment-domain.example`. The final deployment URL will be configured after a hosting provider is chosen.

## 7. Security checklist

- Never commit `.env` or `.env.local`.
- Never add secret variables with a `NEXT_PUBLIC_` prefix. That prefix exposes values to browser code.
- Never paste API keys into React components, screenshots, issue comments, or chat messages.
- If a key is accidentally committed or shared, revoke/rotate it in the provider dashboard immediately.
- Use separate development and production keys/projects when practical.
- Keep AI requests on the server, validate inputs, rate-limit requests, and configure the shared Upstash Redis budget guard before production Gemini intake.
- Manual workload entry must continue to work when no Gemini key is configured.

## 8. Current implementation status

| Variable | Purpose | Used by current app? |
|---|---|---|
| `GEMINI_API_KEY` | Gemini workload extraction | Yes — server-side |
| `GEMINI_MODEL` | Approved Gemini model ID | Yes — must be `gemini-3.8-flash` or blank |
| `UPSTASH_REDIS_REST_URL` | Shared atomic daily AI budget | Required in production |
| `UPSTASH_REDIS_REST_TOKEN` | Shared atomic daily AI budget | Required in production |
| `DATABASE_URL` | Save reports and leads | No — provider not selected |
| `RESEND_API_KEY` | Send report emails | No — planned |
| `RESEND_FROM_EMAIL` | Verified sender identity | No — planned |
| `APP_URL` | Public report links / metadata | Not yet |

Do not interpret adding these values as proof that the integrations are active. We will wire and test each integration in a later implementation step.
