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

6. Keep `GEMINI_MODEL` blank for now unless the project implementation later documents a supported model ID.

**Important:** Gemini API free-tier availability, model access, rate limits, and quotas depend on Google's current terms, region, account, and project. Check the current [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) and [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) before use. Do not assume unlimited free usage. The assignment requires a hard maximum possible visitor-driven spend of $5/day; that protection must be implemented server-side before exposing the AI endpoint publicly.

## 3. Database — `DATABASE_URL` (future integration)

This will hold the connection string for the database used to save reports and leads. No database provider has been selected or connected in the current implementation, so do not paste a random connection string here.

When the database is selected:
1. Create a database/project with the chosen provider.
2. Create a database user with only the permissions the app needs.
3. Restrict network access to the application/deployment environment where possible.
4. Copy the provider's connection string.
5. Set it as `DATABASE_URL`, following the exact format documented by that provider.

Never commit the connection string. It commonly contains a username and password.

## 4. Transactional email — Resend (future integration)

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

## 5. App URL — `APP_URL`

For local development, keep:

```env
APP_URL=http://localhost:3000
```

When deployed, set this to the exact public base URL, for example `https://your-deployment-domain.example`. The final deployment URL will be configured after a hosting provider is chosen.

## 6. Security checklist

- Never commit `.env` or `.env.local`.
- Never add secret variables with a `NEXT_PUBLIC_` prefix. That prefix exposes values to browser code.
- Never paste API keys into React components, screenshots, issue comments, or chat messages.
- If a key is accidentally committed or shared, revoke/rotate it in the provider dashboard immediately.
- Use separate development and production keys/projects when practical.
- Keep AI requests on the server, validate inputs, rate-limit requests, and enforce the assignment's $5/day hard spend ceiling before enabling public Gemini intake.
- Manual workload entry must continue to work when no Gemini key is configured.

## 7. Current implementation status

| Variable | Purpose | Used by current app? |
|---|---|---|
| `GEMINI_API_KEY` | Gemini workload extraction | No — planned |
| `GEMINI_MODEL` | Gemini model selection | No — planned |
| `DATABASE_URL` | Save reports and leads | No — provider not selected |
| `RESEND_API_KEY` | Send report emails | No — planned |
| `RESEND_FROM_EMAIL` | Verified sender identity | No — planned |
| `APP_URL` | Public report links / metadata | Not yet |

Do not interpret adding these values as proof that the integrations are active. We will wire and test each integration in a later implementation step.
