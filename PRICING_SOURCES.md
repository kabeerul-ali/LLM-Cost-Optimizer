# Pricing sources

Last checked: 18 December 2026. Currency: USD. Unit: price per 1 million tokens (MTok), unless stated otherwise.

## OpenAI API — implemented catalogue

Official pricing source: https://developers.openai.com/api/docs/pricing?latest-pricing-expanded=true

| API model ID | Standard input | Standard output | Cached input | Batch input | Batch output | Status |
|---|---:|---:|---:|---:|---:|---|
| `gpt-5.4-mini` | $0.75 | $4.50 | $0.075 | $0.375 | $2.25 | Active |
| `gpt-5.4` | $2.50 | $15.00 | $0.25 | Not modelled | Not modelled | Active |
| `gpt-4o` | $2.50 | $10.00 | $1.25 | $1.25 | $5.00 | Deprecated — baseline only |
| `gpt-4o-mini` | $0.15 | $0.60 | $0.075 | $0.075 | $0.30 | Deprecated — baseline only |

Model and lifecycle references:
- GPT-5.4 mini: https://developers.openai.com/api/docs/models/gpt-5.4-mini
- GPT-5.4: https://developers.openai.com/api/docs/models/gpt-5.4
- GPT-4o: https://developers.openai.com/api/docs/models/gpt-4o
- GPT-4o mini: https://developers.openai.com/api/docs/models/gpt-4o-mini
- Deprecation schedule: https://developers.openai.com/api/docs/deprecations

The application retains GPT-4o and GPT-4o mini for existing-workload baseline calculations, but the optimizer excludes deprecated models from all new recommendation candidates. GPT-5.4 mini and GPT-5.4 are the active models currently enabled in the executable catalogue. The GPT-5.4 mini Batch rates are listed separately in OpenAI's pricing table. GPT-5.4 Batch rates are not modelled because a corresponding model-specific Batch price is not included in the implemented catalogue.

The standard input/output rates above are used for baseline spend. The catalogue also stores each model's cached-input rate and supported Batch API input/output rates. Batch prices are applied only to the batch-eligible request share. The estimated cache-hit share is applied only to non-batch requests, so the same request share cannot receive both discounts.

## Mistral API — implemented catalogue

Official pricing and model references:
- Pricing: https://docs.mistral.ai/inference/pricing
- Mistral Small 4: https://docs.mistral.ai/models/mistral-small-4-0-26-03
- Mistral Large 4: https://docs.mistral.ai/models/mistral-large-4-0

| API model ID | Standard input | Standard output | Cached input | Batch | Status |
|---|---:|---:|---:|---|---|
| `mistral-small-2603` | $0.15 | $0.60 | Not listed | Not modelled | Active |
| `mistral-large-4-0` | $0.70 | $2.10 | $0.07 | Not modelled | Active |

Rates are USD per 1 million tokens. Mistral Small 4 has no cached-input rate listed in the current USD pricing table, so the application does not estimate cache savings for it. Mistral Large 4's listed cached-input rate is modelled. Batch capability is shown in model feature documentation, but no model-specific discounted Batch rate is included in this catalogue; therefore Batch savings remain zero for these models. Regional inference can add a surcharge and is not currently modelled. Quality tiers are provisional heuristics, not benchmark claims.

## GroqCloud API — implemented catalogue

Official model catalogue and pricing: https://console.groq.com/docs/models

| API model ID | Standard input | Standard output | Cached input | Batch | Status |
|---|---:|---:|---:|---|---|
| `openai/gpt-oss-20b` | $0.17 | $0.36 | $0.09 | Not modelled | Active |
| `openai/gpt-oss-120b` | $0.33 | $0.71 | $0.17 | Not modelled | Active |

Rates are USD per 1 million tokens. Groq documents these two hosted GPT-OSS models as production models and lists cached-input prices. No Batch discount is included in the executable catalogue, so the optimizer does not estimate Batch savings for Groq. The API model IDs are Groq-hosted identifiers; they are not OpenAI API endpoints. Quality tiers are provisional product heuristics. Pricing checked 18 December 2026.

## Anthropic Claude API — implemented catalogue

Official pricing and prompt-caching references:
- Pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Claude Sonnet 5.5: https://platform.claude.com/docs/en/models/sonnet-5-5/overview
- Claude Opus 5.5: https://platform.claude.com/docs/en/models/opus-5-5/overview

| API model ID | Standard input | Standard output | 5m cache write | 1h cache write | Cache read | Batch input | Batch output |
|---|---:|---:|---:|---:|---:|---:|---:|
| `claude-sonnet-5-5` | $2.00 | $10.00 | $2.50 | $4.00 | $0.10 | $1.00 | $5.00 |
| `claude-opus-5-5` | $4.00 | $20.00 | $5.00 | $8.00 | $0.20 | $2.00 | $10.00 |

Rates are USD per 1 million tokens for the direct Anthropic Claude API, not Amazon Bedrock. Do not apply these prices to Bedrock-hosted workloads; Bedrock has its own pricing surface. Sonnet 5.5 cache reads are $0.10/MTok (0.05× base input); Opus 5.5 cache reads are $0.20/MTok (0.05× base input). Anthropic documents 5-minute writes at 1.25× and 1-hour writes at 2× base input, and a 50% Batch API discount on input/output. The engine models cache-read, cache-write, and uncached input-token shares separately; cache-read and cache-write shares must sum to no more than 100%. Batch discount is applied after cache pricing because Anthropic documents that these modifiers stack. The estimate assumes the same cache-read/write mix across batch-eligible and non-batch traffic. Cache-write share and TTL are user estimates, not observed provider usage. Pricing checked 18 December 2026.

## Google Gemini Developer API — implemented catalogue

Official pricing and caching/Batch references:
- Pricing: https://ai.google.dev/gemini-api/docs/pricing
- Context caching: https://ai.google.dev/gemini-api/docs/caching
- Batch API: https://ai.google.dev/gemini-api/docs/batch-api
- Model catalogue: https://ai.google.dev/gemini-api/docs/models

| API model ID | Standard input | Standard output | Cached input | Batch input | Batch output | Status |
|---|---:|---:|---:|---:|---:|---|
| `gemini-3.5-flash-lite` | $0.30 | $2.50 | $0.03 | $0.15 | $1.25 | Active |
| `gemini-3.8-flash` | $0.75 through 2026-12-31; $1.50 from 2027-01-01 | $3.75 through 2026-12-31; $7.50 from 2027-01-01 | $0.075 through 2026-12-31; $0.15 from 2027-01-01 | $0.375 through 2026-12-31; $0.75 from 2027-01-01 | $1.875 through 2026-12-31; $3.75 from 2027-01-01 | Active; introductory rate expires 2026-12-31 |
| `gemini-4-hydrogen` | $1.50 | $7.50 | $0.075 | $0.75 | $3.75 | Active |
| `gemini-4-neon` | $3.00 | $15.00 | $0.15 | $1.50 | $7.50 | Active |
| `gemini-4-carbon` | $4.00 | $20.00 | $0.20 | $2.00 | $10.00 | Active |

Rates are USD per 1 million tokens for the paid Standard tier of the Gemini Developer API. Do not substitute Vertex AI / Model Garden prices. Gemini 3.8 Flash has a published introductory price through 31 December 2026; its standard prices double on 1 January 2027. Update the executable catalogue before using it on or after that date.

Google documents that Gemini 3 and later supported models receive stacked cached-input and Batch discounts. The engine applies the cached-input rate to the estimated cache-hit share and then applies the Batch modifier to the batch-eligible share, so both modifiers affect eligible cached input. The workload form's cache-hit share is an estimate; this implementation does not add explicit context-cache storage charges, grounding/search request charges, modality-specific audio pricing, or long-context tier pricing. Prices above are text-token planning rates; audio and image workloads can have different billing dimensions.

Gemini 3.1 Pro Preview is not enabled: its input, output, and cache prices vary for prompts above 200K tokens, a threshold the current workload schema does not yet model. Quality tiers are provisional product heuristics, not provider benchmarks. Pricing checked 18 December 2026.

## DeepSeek API — implemented catalogue

Official references:
- Models and pricing: https://api-docs.deepseek.com/quick_start/pricing/
- Context caching: https://api-docs.deepseek.com/guides/kv_cache/
- 14 December 2026 Flash update: https://api-docs.deepseek.com/updates/

| API model ID | Current served model | Peak input (cache miss) | Peak cached input (cache hit) | Peak output | Off-peak rates |
|---|---|---:|---:|---:|---|
| `deepseek-flash` | DeepSeek-V4.1-Flash-1214 | $0.30 | $0.006 | $1.20 | 50% of peak |
| `deepseek-v4-pro` | DeepSeek-V4-Pro-0813 | $1.32 | $0.044 | $3.96 | 50% of peak |

Rates are USD per 1 million tokens. The catalogue deliberately uses peak-hour rates as a conservative estimate because the current cost engine does not allocate requests by time of day. DeepSeek peak hours are 01:00–04:00 and 06:00–10:00 UTC, Monday through Friday, excluding Chinese public holidays; all other hours, including weekends and Chinese public holidays, use rates that are 50% lower. Actual monthly bills may therefore be lower than this estimate.

Use `deepseek-flash` for the currently served DeepSeek-V4.1-Flash-1214 model. The API docs state that legacy `deepseek-v4-flash` names are still accepted but retired model versions route to the current Flash service. The Pro model ID is `deepseek-v4-pro`, served by DeepSeek-V4-Pro-0813.

DeepSeek context caching is enabled by default and is best-effort. The API reports `prompt_cache_hit_tokens` and `prompt_cache_miss_tokens`; the workload's cache-hit percentage is an estimate, not a guaranteed hit rate. No Batch token-price pair is listed in the current pricing table, so the catalogue does not model DeepSeek Batch savings. Search and Fetch API usage fees, if used, are separate and are not included. Pricing checked 18 December 2026.

## Together AI Serverless — implemented selected catalogue

Official references:
- Serverless model catalogue (API IDs, context lengths, and standard/cached token prices): https://docs.together.ai/docs/serverless/models
- Serverless pricing and Batch API price table: https://www.together.ai/pricing
- Batch inference overview and eligible discounted models: https://docs.together.ai/docs/inference/batch/overview

| API model ID | Model | Input / MTok | Cached input / MTok | Output / MTok | Tier |
|---|---|---:|---:|---:|---|
| `MiniMaxAI/MiniMax-M3.1-Flash` | MiniMax M3.1 Flash | $0.15 | $0.015 | $0.60 | Economy |
| `zai-org/GLM-5.3-Flash` | GLM-5.3 Flash | $0.15 | $0.03 | $0.50 | Balanced |
| `moonshotai/Kimi-K3.1-Pro` | Kimi K3.1 Pro | $2.00 | $0.20 | $10.00 | Frontier |

Rates are USD per 1 million tokens for standard serverless inference, not US geo-pinned inference. Cached-input prices are explicitly listed in Together's model catalogue. The current optimizer uses the cached-input rate against the user-estimated cache-hit share; it does not model provider-observed cache-hit tokens or any cache-specific eligibility beyond the estimate. Quality tiers are provisional product heuristics, not benchmark claims.

Together's Batch API supports most serverless models, but its documented 50% discounted list currently names only Whisper large-v3 and NVIDIA Parakeet TDT. Models not listed run at standard rates. Therefore these three selected chat models receive no Batch discount in the catalogue. Pricing and model availability checked 18 December 2026.

## Other providers — research references, not yet enabled

These sources are recorded for future catalogue expansion. The Google Gemini Developer API is implemented separately above; Google Cloud Vertex AI / Model Garden remains a distinct billing surface and is not used for these Gemini Developer API rates.

- Google Cloud Vertex / Model Garden pricing (not used by the Gemini Developer API catalogue): https://cloud.google.com/model-garden/pricing
- Mistral API pricing: https://docs.mistral.ai/inference/pricing
- Mistral Batch processing: https://docs.mistral.ai/inference/batch-processing
- DeepSeek API platform: https://www.deepseek.com/en/platform/

Do not mix Gemini Developer API prices with Vertex AI prices. Do not treat cache-hit pricing as a flat percentage discount when the provider has cache writes, storage, TTL, or model-specific cache eligibility. Do not assume a universal committed-capacity discount.

## Implemented optimization pricing

- Cached input: the engine uses the selected model's listed cached-input rate. The user-entered cache-hit share is an estimate, not a guarantee that the provider will report that many cached tokens. Actual eligibility depends on stable repeated prefixes, minimum prefix length, cache lifetime, and request behavior.
- Batch: the engine uses the selected model's listed Batch API input/output rates only when both are present. Batch eligibility is an estimate and assumes the workload can tolerate asynchronous completion within the Batch API window. For providers marked as stacking cache and Batch discounts (Anthropic and Google Gemini), Batch is applied after cache pricing.
- Discount attribution: for legacy providers without documented stacking, cache savings apply only to the non-batch request share. For Anthropic and supported Google Gemini models, cache pricing is applied first and the Batch modifier is applied afterward to the batch-eligible share; cached input can therefore receive both discounts. Together AI selected models use their listed cached-input rates but no Batch discount. Anthropic cache-read and cache-write shares remain mutually exclusive input-token buckets.
- Model lifecycle: deprecated models may be priced as the current baseline, but are excluded from recommendation candidates. If the active recommendation increases model cost, the UI reports the net cost increase rather than labelling it savings.
- Meterline committed capacity: the 20% figure is retained only as the assignment's hypothetical Meterline contract scenario. It is not an OpenAI discount or provider-published rate, and is applied separately after provider-specific savings.

These are planning estimates. The application does not observe real usage-level cached token counts, cache writes, batch submissions, or service-level eligibility. Prices and lifecycle status can change; recheck the official pages before each release.

## Maintenance procedure

1. Open the official provider pricing page and model lifecycle page.
2. Record exact API model ID, modality, standard input/output, cached input, cache-write/storage terms, batch rate, context thresholds, region, and status.
3. Record the checked date and source URL for every model.
4. Add a test for each price and provider/model pairing, including deprecated-model exclusion, cache/batch overlap, and missing rate dimensions.
5. Recheck pricing and deprecations before each release; provider prices can change.


## Current model catalogue additions — checked 19 December 2026

### OpenAI GPT-6 family
Official model and pricing pages:
- Models: https://developers.openai.com/api/docs/models
- Pricing: https://developers.openai.com/api/docs/pricing

| API model ID | Input / MTok | Output / MTok | Cached input / MTok | Batch input / MTok | Batch output / MTok |
|---|---:|---:|---:|---:|---:|
| `gpt-6.3-astra` | $8.00 | $40.00 | $0.40 | $4.00 | $20.00 |
| `gpt-6.2-sol` | $2.00 | $10.00 | $0.10 | $1.00 | $5.00 |
| `gpt-6-luna` | $0.10 | $0.50 | $0.01 | $0.05 | $0.25 |

The catalogue uses standard short-context rates from the official pricing table. Long-context tier rates, fast/ultrafast processing, and 30-minute/12-hour cache-write rates are not modeled. Do not apply these estimates to long-context requests above the published threshold without extending the workload schema.

### Anthropic Claude Haiku 5.5
Official references:
- Model and price: https://platform.claude.com/docs/en/models/haiku-5-5/overview
- Prompt caching: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Batch processing: https://platform.claude.com/docs/en/build-with-claude/batch-processing

The catalogue uses the conservative over-100,000-token prompt tier so it does not understate cost for long prompts: input $0.50, output $2.50, 5-minute cache write $0.625, 1-hour cache write $1.00, cache read $0.05, Batch input $0.25, Batch output $1.25 per MTok. Shorter prompts cost less. The current form does not model the 100,000-token pricing boundary, so this conservative price is intentionally an upper estimate for shorter prompts.

### Mistral Ministral 3 family
Official references:
- Pricing: https://docs.mistral.ai/inference/pricing
- Ministral 3 3B: https://docs.mistral.ai/models/ministral-3-3b-25-12
- Ministral 3 8B: https://docs.mistral.ai/models/ministral-3-8b-25-12
- Ministral 3 14B: https://docs.mistral.ai/models/ministral-3-14b-25-12

| API model ID | Input / MTok | Output / MTok | Cached input / MTok |
|---|---:|---:|---:|
| `ministral-3b-2512` | $0.10 | $0.10 | $0.01 |
| `ministral-8b-2512` | $0.15 | $0.15 | $0.015 |
| `ministral-14b-2512` | $0.20 | $0.20 | $0.02 |

No Batch discount is included for these entries until an exact discounted token rate is represented in the catalogue.
