# Gemini AI Workload Intake

## User flow

1. A visitor describes one or more LLM workloads in plain language.
2. The browser sends the description to `POST /api/gemini-intake`. The browser never receives the Gemini API key.
3. The server validates the request, reserves budget, and calls the Gemini Developer API.
4. Gemini returns structured JSON. The server parses it and validates every field with Zod.
5. The UI replaces the draft workloads with editable form fields and review notes.
6. The visitor must review and correct extracted values before running the deterministic cost engine.

Manual entry remains available if the API key is missing, Gemini is unavailable, the daily limit is reached, or extraction validation fails.

## Extraction rules

- Up to 10 workloads per description.
- Input description: 20–5,000 characters.
- The model must not invent numeric values or model IDs.
- Unknown numeric values become `0` with a review note.
- Unknown model IDs remain blank; a verified model must be selected before calculation.
- Missing cache-hit and batch shares default to `0`; they are not inferred.
- Provider, task type, quality requirement, percentages, and numeric ranges are validated on the server.
- Provider/model combinations without a verified catalogue remain blocked from cost calculation.

The model is an extraction assistant only. It does not calculate costs or determine savings; the deterministic cost engine remains the source of calculations.

## Spend protection

The current approved model is `gemini-3.8-flash`. The route does not enable grounding, tools, or additional model calls.

- Maximum user description: 5,000 characters.
- Maximum generated output: 768 tokens.
- A fixed $0.10 reservation is made before each Gemini call.
- Maximum 50 reservations per UTC day across the whole application: $5.00.
- Maximum 10 requests per IP/network per UTC day.
- Failed provider calls do not refund a reservation.
- The shared budget is reserved atomically in Upstash Redis using a Lua script.
- Production fails closed when the Redis REST URL or token is missing or Redis is unavailable.
- Local development can use an in-memory fallback, but that counter resets when the dev server restarts. It is not a production spend guarantee.

The $0.10 reservation is a conservative application-side estimate based on bounded input/output and the approved model's published pricing. Google's published Gemini 3.8 Flash Standard rates are $0.75 input / $3.75 output per million tokens through December 31, 2026, then $1.50 / $7.50 from January 1, 2027; eligible Free Tier usage is listed as free of charge. With the bounded prompt, 768-token output cap, and no grounding/tools, the fixed reservation is intended to leave headroom. It is not a provider-side billing cap or a substitute for monitoring the Google Cloud bill. Re-check the [official Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) before changing the model, token limits, or request size. Provider pricing, taxes, quotas, and account tier can change.

## Required environment

```env
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.8-flash
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
```

- `GEMINI_API_KEY` is server-only.
- `GEMINI_MODEL` must be blank or exactly `gemini-3.8-flash`.
- Upstash variables are required in production.
- Never use `NEXT_PUBLIC_` for secrets.

See [ENV_SETUP.md](./ENV_SETUP.md) for setup steps.

## Privacy and limitations

The workload description is sent to Google's Gemini API for extraction. The UI warns users not to submit credentials, secrets, or customer-identifiable information. Review Google's [Gemini API terms and data-use terms](https://aistudio.google.com/docs/terms) before sending sensitive or production workload information.

The extracted data is not saved to a database in this milestone. It only populates the current browser form. The user must review all values because natural-language extraction can be incomplete or incorrect.
