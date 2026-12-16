# Environment Variables Setup Guide

This guide explains where to get each environment variable and how to add it locally. Manual workload entry works without credentials. Gemini-first plain-English workload intake with Claude on Amazon Bedrock fallback is implemented; MongoDB lead capture is active, and Resend transactional summary emails are implemented.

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

Gemini powers plain-English workload intake through a server-side API route. The key is never sent to browser code.

1. Open [Google AI Studio](https://aistudio.google.com/).
2. Sign in with your Google account.
3. Open the API key section: [Get API key](https://aistudio.google.com/app/apikey).
4. Create an API key in a Google Cloud project (or select an eligible existing project).
5. Copy the key and set it in `.env.local`:

```env
GEMINI_API_KEY=your_actual_key_here
```

6. Keep `GEMINI_MODEL=gemini-3.8-flash` (the current route uses this approved model).

**Implemented:** Gemini is the primary provider. If it is not configured or fails, the server can fall back to Claude on Amazon Bedrock. Gemini is capped at 25 seconds and Claude at 45 seconds; both outputs are validated by the same Zod schema. Gemini reserves $0.10 and a Claude fallback reserves $0.50 from the shared $5/day application budget. Each network is limited to 10 provider attempts/day. Reservations are estimates, not exact billing caps, and are not refunded after provider errors. Review current [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing), [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/), and model availability before use.

For production, the route fails closed unless both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are configured. This shared Redis counter is atomic across server instances. For local development without Redis, an in-memory guard is used; it resets when the dev server restarts and is not a production spend guarantee. To test the production-grade guard locally, configure an Upstash Redis REST database too.

## 3. Claude fallback — Amazon Bedrock

Claude is used only when Gemini is unavailable or its output fails validation. The app uses the Anthropic Messages API through the Bedrock Runtime endpoint, with a bearer token kept on the server.

1. In the AWS console, enable access to the Claude model/inference profile for your account and Region.
2. Create a Bedrock API key/token supported by the Bedrock Runtime Messages API.
3. Set these values in `.env.local` (do not paste the token into source code or chat):

```env
AWS_BEARER_TOKEN_BEDROCK=your_rotated_bedrock_token
AWS_REGION=ap-southeast-2
AWS_MODEL_ID=au.anthropic.claude-opus-4-6-v1
```

4. Verify the inference profile is available in `ap-southeast-2` for your AWS account. The application uses the model/profile ID exactly as configured.
5. Restart the Next.js dev server after changing environment variables.

The Opus fallback may cost more than Gemini Flash. Set AWS Budgets and billing alerts, and check actual usage. The $0.50 reservation is only an app-side budget estimate—not a guaranteed maximum charge. See the [Bedrock Messages API docs](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-messages-api.html) and [inference profile docs](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-use.html).
## 4. Shared daily budget store — Upstash Redis

The AI intake endpoint uses Upstash Redis in production to enforce one atomic daily budget across all server instances.

1. Create a Redis database at [Upstash Console](https://console.upstash.com/).
2. Open the database's REST API section.
3. Copy the REST URL into `UPSTASH_REDIS_REST_URL`.
4. Copy the REST token into `UPSTASH_REDIS_REST_TOKEN`.
5. Keep both values server-side and never commit them.

The application reserves $0.10 for a Gemini attempt and $0.50 for a Claude fallback attempt, within a shared $5/day total and a 10-provider-attempt/day per-network limit. If Redis is unavailable in production, AI extraction is disabled rather than bypassing the budget guard. Manual entry continues to work.

## 5. Database — MongoDB Atlas

Lead capture stores a contact name, normalized email, optional company, and the submitted optimization report in the `leads` collection. Every saved report receives an unguessable public token. The `/report/[id]` page exposes only the validated report snapshot; contact name, email, and company are never selected or rendered. Anyone with the share URL can view workload names, model choices, cost figures, and recommendation notes. Public pages use `noindex` metadata, but this is not access control: do not include confidential workload details in a report you plan to share.

1. Create a cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write access only to the application database.
3. In Network Access, allow your development IP. For deployment, configure the narrowest network access your host supports.
4. Select **Connect → Drivers → Node.js** and copy the connection string.
5. Set it in `.env.local`:

```env
MONGODB_URI=mongodb+srv://<db-user>:<db-password>@<cluster-host>/?retryWrites=true&w=majority
MONGODB_DATABASE=meterwise
```

6. Replace placeholders locally; URL-encode special characters in the database password.
7. Restart `npm run dev`.

The API validates submissions, applies a five-submission-per-hour per-IP rate limit, uses a honeypot field, and does not store raw IP addresses. Local development can use an in-memory rate limiter; production requires the shared Upstash Redis REST variables. The MongoDB client is reused across warm server instances. Never commit the connection string.

## 6. Transactional email — Resend

After a lead is saved successfully in MongoDB, the server sends a confirmation email containing the current spend, optimized spend, estimated savings, and the public report URL. The API also returns the URL to the browser. If Resend is not configured or the provider fails, the lead and public report remain saved; the API reports the email status separately.

1. Create/sign in to an account at [Resend](https://resend.com/).
2. Open the API Keys page in the Resend dashboard and create a key.
3. Add it to `.env.local`:

```env
RESEND_API_KEY=re_your_actual_key_here
```

4. Verify a sending domain in Resend and use an approved sender address. For initial testing, use Resend's permitted onboarding sender if your account supports it; production sending should use your verified domain:

```env
RESEND_FROM_EMAIL=LLM Cost Optimizer <reports@your-verified-domain.com>
```

Do not use the placeholder domain as a real sender. Keep the API key server-side. Resend accepts the email through `POST https://api.resend.com/emails`; the app uses a bearer API key, a lead-specific idempotency key, and a 10-second timeout. Sending limits and domain requirements can change; verify the current Resend dashboard/docs before relying on a plan.

## 7. App URL — `APP_URL`

For local development, keep:

```env
APP_URL=http://localhost:3000
```

When deployed, set this to the exact public base URL, for example `https://your-deployment-domain.example`. Set this to the exact public deployment origin, without a path, for example `https://meterwise.example`. The app uses it to create share links returned by the lead API and included in Resend emails. If it is not set locally, the request origin is used. Set the real production URL before deploying; do not leave `localhost` in production.

## 8. Security checklist

- Never commit `.env` or `.env.local`.
- Never add secret variables with a `NEXT_PUBLIC_` prefix. That prefix exposes values to browser code.
- Never paste API keys into React components, screenshots, issue comments, or chat messages.
- If a key is accidentally committed or shared, revoke/rotate it in the provider dashboard immediately.
- Use separate development and production keys/projects when practical.
- Keep AI requests on the server, validate inputs, rate-limit requests, and configure the shared Upstash Redis budget guard before production AI intake.
- If a Gemini or Bedrock token is exposed, revoke/rotate it immediately and update only the server-side environment.
- Manual workload entry must continue to work when no Gemini key is configured.

## 9. Current implementation status

| Variable | Purpose | Used by current app? |
|---|---|---|
| `GEMINI_API_KEY` | Gemini workload extraction | Yes — server-side |
| `GEMINI_MODEL` | Gemini model label/configuration | Yes — `gemini-3.8-flash` |
| `AWS_BEARER_TOKEN_BEDROCK` | Claude Bedrock bearer token | Optional — server-side fallback |
| `AWS_REGION` | Bedrock Runtime Region | Optional — default example `ap-southeast-2` |
| `AWS_MODEL_ID` | Claude model/inference profile ID | Optional — default example `au.anthropic.claude-opus-4-6-v1` |
| `UPSTASH_REDIS_REST_URL` | Shared atomic daily AI budget | Required in production |
| `UPSTASH_REDIS_REST_TOKEN` | Shared atomic daily AI budget | Required in production |
| `MONGODB_URI` | MongoDB Atlas lead persistence | Yes — server-side API |
| `MONGODB_DATABASE` | MongoDB database name | Yes — defaults to meterwise |
| `RESEND_API_KEY` | Send lead confirmation summary emails | Yes — server-side, optional until configured |
| `RESEND_FROM_EMAIL` | Verified sender identity | Yes — server-side, optional until configured |
| `APP_URL` | Canonical public report links and social metadata | Yes — recommended for production |

AI intake uses Gemini first when configured and Claude Bedrock as fallback when its three AWS variables are configured. It can also use Claude directly when Gemini is not configured. MongoDB lead capture is active when `MONGODB_URI` is configured. Transactional email is active when both `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are configured. If either is missing, lead capture and public report creation still work and the API reports `emailStatus: not_configured`. Set `APP_URL` to your public deployment origin so emailed links point to the live site.
