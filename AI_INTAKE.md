# AI Workload Intake: Gemini Primary + Claude Fallback

## Request flow

1. The browser posts a plain-English workload description to \`POST /api/gemini-intake\`.
2. The server validates the request with Zod and reserves application AI budget.
3. Gemini is attempted first (25-second timeout).
4. If Gemini is missing, unavailable, rate-limited, times out, returns malformed JSON, or fails schema validation, the server reserves additional budget and calls Claude through Amazon Bedrock.
5. The Claude response is parsed and validated against the exact same Zod schema.
6. The UI receives the extracted workloads and must let the visitor review/edit them before calculations.
7. If both providers fail, manual entry remains available.

The deterministic cost engine—not either AI provider—continues to calculate spend and savings.

## Claude Bedrock integration

The fallback uses the Anthropic Messages API on the Amazon Bedrock Runtime endpoint:

\`https://bedrock-runtime.<AWS_REGION>.amazonaws.com/anthropic/v1/messages\`

It authenticates with the server-side \`AWS_BEARER_TOKEN_BEDROCK\` token and sends the configured \`AWS_MODEL_ID\`. The configured example is the APAC inference profile for Claude Opus 4.6 in \`ap-southeast-2\`. Confirm that the profile is active for your AWS account and that Claude model access is enabled in Bedrock before testing.

Required server-side variables:

\`\`\`env
AWS_BEARER_TOKEN_BEDROCK=
AWS_REGION=ap-southeast-2
AWS_MODEL_ID=au.anthropic.claude-opus-4-6-v1
\`\`\`

Do not prefix credentials with \`NEXT_PUBLIC_\`, return them in API responses, log them, or commit \`.env.local\`. If a token has been pasted into a chat, terminal recording, screenshot, or repository, rotate it in AWS and replace the local value.

## Spend protection

- Shared daily application reservation limit: $5.00 across Gemini and Claude.
- Gemini attempt reservation: $0.10.
- Claude fallback attempt reservation: $0.50.
- Per-network daily provider-attempt limit: 10.
- Gemini output cap: 768 tokens; Claude output cap: 768 tokens.
- Gemini timeout: 25 seconds; Claude timeout: 45 seconds.
- Production requires Upstash Redis; requests fail closed if the shared budget store is missing or unavailable.
- Local development uses an in-memory budget counter that resets when the server restarts.

These reservations are conservative application-side estimates, not exact provider costs or hard billing caps. Actual charges depend on model pricing, input/output token counts, inference profile and account terms. Claude Opus can be materially more expensive than a small Flash model. Configure AWS Budgets and billing alerts, and review current provider pricing before production use. A fallback attempt consumes an additional reservation even if it fails.

## Extraction and validation

- Up to 10 workloads per description.
- Input description: 20–5,000 characters.
- Unknown numeric values become 0 with a review note; the model must not invent values.
- Unknown model IDs remain blank.
- Cache-read, cache-write, and batch shares default to 0 unless explicitly provided; cache-write TTL defaults to 5 minutes.
- Cache-read and cache-write shares must not exceed 100% combined. Anthropic cache writes use the selected 5-minute or 1-hour TTL rate.
- Gemini and Claude outputs use the same strict Zod schema.
- No provider output is trusted directly; all values are validated on the server.
- User review is mandatory before running the deterministic cost engine.

## Failure behavior

- If Gemini credentials are absent, Claude is tried directly.
- If Gemini fails, Claude is tried only when its configuration is complete and a second budget reservation succeeds.
- If Claude is not configured or both providers fail, the API returns a clear error and the manual workload form remains usable.
- No API key or bearer token is sent to the browser.

## References

- [Amazon Bedrock Messages API](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-messages-api.html)
- [Amazon Bedrock inference profiles](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-use.html)
- [Amazon Bedrock supported inference profiles and Regions](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html)
- [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/)


## Inferred-field transparency

The extraction schema now requires an `inferredFields` array containing exact workload field names whose values were defaulted or inferred rather than stated by the user. The UI displays this list separately from review notes before calculation. Both Gemini and Claude Bedrock prompts instruct the model not to invent numeric values or exact model IDs and to mark defaults/inferences. A user must review and edit these fields before calculating. If the response omits the required marker list or fails Zod validation, the extraction is rejected and the manual form remains available.
