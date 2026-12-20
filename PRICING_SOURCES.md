# Pricing sources — Meterwise

Catalogue audit date: **2026-12-20** (IST). Currency: USD; all prices are per **1 million tokens**. This file enumerates every executable rate in the exact current [backend model catalogue](backend/src/lib/model-catalog.ts), which is mirrored in the frontend. Official pages were re-opened on the audit date. The tables show what the application currently uses, not a promise that all prices are current or all service tiers are supported. See the discrepancy and limitation notes before treating estimates as actual invoices.

A dash means a rate is absent and the corresponding discount is not modelled. It does not mean free. Direct-provider prices must not be used for another hosting platform.

## OpenAI

Official pricing: https://developers.openai.com/api/docs/pricing?latest-pricing-expanded=true — accessed 2026-12-20.

| Model ID | Input | Output | Cached input | 5m cache write | 1h cache write | Batch input | Batch output | Catalogue status / source |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `gpt-4o-mini` | $0.15 | $0.6 | $0.075 | — | — | $0.075 | $0.3 | Baseline only · [source](https://developers.openai.com/api/docs/models/gpt-4o-mini) |
| `gpt-4o` | $2.5 | $10 | $1.25 | — | — | $1.25 | $5 | Baseline only · [source](https://developers.openai.com/api/docs/models/gpt-4o) |
| `gpt-5.4-mini` | $0.75 | $4.5 | $0.075 | — | — | $0.375 | $2.25 | Active in catalogue · [source](https://developers.openai.com/api/docs/models/gpt-5.4-mini) |
| `gpt-5.4` | $2.5 | $15 | $0.25 | — | — | — | — | Active in catalogue · [source](https://developers.openai.com/api/docs/models/gpt-5.4) |
| `gpt-6.3-astra` | $8 | $40 | $0.4 | — | — | $4 | $20 | Active in catalogue · [source](https://developers.openai.com/api/docs/pricing?latest-pricing-expanded=true) |
| `gpt-6.2-sol` | $2 | $10 | $0.1 | — | — | $1 | $5 | Active in catalogue · [source](https://developers.openai.com/api/docs/pricing?latest-pricing-expanded=true) |
| `gpt-6-luna` | $0.1 | $0.5 | $0.01 | — | — | $0.05 | $0.25 | Active in catalogue · [source](https://developers.openai.com/api/docs/pricing?latest-pricing-expanded=true) |

The flagship table confirms the short-context Standard and Batch rates for Astra, Sol and Luna. The individual GPT-5.4 and GPT-4o family pages confirm standard input, output and cache-read rates. The [Batch API guide](https://developers.openai.com/api/docs/guides/batch) specifies a 50% discount on synchronous rates. The individual GPT-4o, GPT-4o mini and GPT-5.4 mini model pages list the Batch endpoint; their modelled Batch prices are therefore half the standard rates. Validate service eligibility for the actual workload before using Batch. Deprecated GPT-4o entries are historical baselines only. The engine does not model long-context surcharges above 272,000 input tokens where applicable, cache-write pricing, regional premiums, tools or discounted cached Batch input on models that support it. GPT-5.4 Batch is not enabled in the engine.

## Mistral

Official pricing: https://docs.mistral.ai/inference/pricing — accessed 2026-12-20.

| Model ID | Input | Output | Cached input | 5m cache write | 1h cache write | Batch input | Batch output | Catalogue status / source |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `mistral-small-2603` | $0.15 | $0.6 | — | — | — | — | — | Active in catalogue · [source](https://docs.mistral.ai/inference/pricing) |
| `mistral-large-4-0` | $0.7 | $2.1 | $0.07 | — | — | — | — | Active in catalogue · [source](https://docs.mistral.ai/inference/pricing) |
| `ministral-3b-2512` | $0.1 | $0.1 | — | — | — | — | — | Active in catalogue; cache not modelled · [source](https://docs.mistral.ai/inference/pricing) |
| `ministral-8b-2512` | $0.15 | $0.15 | — | — | — | — | — | Active in catalogue; cache not modelled · [source](https://docs.mistral.ai/inference/pricing) |
| `ministral-14b-2512` | $0.2 | $0.2 | — | — | — | — | — | Active in catalogue; cache not modelled · [source](https://docs.mistral.ai/inference/pricing) |

**Review on 2026-12-20:** the [current USD Standard table](https://docs.mistral.ai/inference/pricing?currency=usd) lists the standard prices above and a $0.07 cached-input rate for Large 4. It lists no cached-input price for the three Ministral models or Small 4. Older indexed versions list discounts for Ministral, so the latest table takes precedence: the three unsupported rates were removed from both catalogues and are covered by a regression test. An absent rate does not imply free input. Batch, priority and regional surcharges are not modelled.

## Groq

Official pricing: https://console.groq.com/docs/models — accessed 2026-12-20.

| Model ID | Input | Output | Cached input | 5m cache write | 1h cache write | Batch input | Batch output | Catalogue status / source |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `openai/gpt-oss-20b` | $0.17 | $0.36 | $0.09 | — | — | — | — | Active in catalogue · [source](https://console.groq.com/docs/model/openai/gpt-oss-20b) |
| `openai/gpt-oss-120b` | $0.33 | $0.71 | $0.17 | — | — | — | — | Active in catalogue · [source](https://console.groq.com/docs/model/openai/gpt-oss-120b) |

The two individual model pricing pages list the standard and cache-read rates above. The engine does not model other service tiers or Batch discounts. These are Groq-hosted model IDs, not OpenAI API prices.

## Anthropic

Official pricing: https://platform.claude.com/docs/en/about-claude/pricing — accessed 2026-12-20.

| Model ID | Input | Output | Cached input | 5m cache write | 1h cache write | Batch input | Batch output | Catalogue status / source |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `claude-sonnet-5-5` | $2 | $10 | $0.1 | $2.5 | $4 | $1 | $5 | Active in catalogue · [source](https://platform.claude.com/docs/en/about-claude/pricing) |
| `claude-haiku-5-5` | $0.5 | $2.5 | $0.05 | $0.625 | $1 | $0.25 | $1.25 | Active in catalogue · [source](https://platform.claude.com/docs/en/about-claude/pricing) |
| `claude-opus-5-5` | $4 | $20 | $0.2 | $5 | $8 | $2 | $10 | Active in catalogue · [source](https://platform.claude.com/docs/en/about-claude/pricing) |

The official pricing table and Batch table confirm the listed rates. Haiku 5.5 uses its conservative >100,000-token tier, while shorter requests are priced at $0.10 input/$0.50 output; the engine therefore may overestimate short Haiku workloads. The engine applies Anthropic's cache read/write pricing before Batch, using the user-supplied cache mix on both shares. See [prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching). Direct Claude API prices are not AWS Bedrock billing rates.

## Google

Official pricing: https://aistudio.google.com/docs/pricing — accessed 2026-12-20.

| Model ID | Input | Output | Cached input | 5m cache write | 1h cache write | Batch input | Batch output | Catalogue status / source |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `gemini-3.5-flash-lite` | $0.3 | $2.5 | $0.03 | — | — | $0.15 | $1.25 | Active in catalogue · [source](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) |
| `gemini-3.8-flash` | $0.75 | $3.75 | $0.075 | — | — | $0.375 | $1.875 | Active in catalogue; introductory · [source](https://aistudio.google.com/docs/pricing#gemini-3.8-flash) |
| `gemini-4-hydrogen` | $1.5 | $7.5 | $0.075 | — | — | $0.75 | $3.75 | Active in catalogue · [source](https://aistudio.google.com/docs/pricing#gemini-4-hydrogen) |
| `gemini-4-neon` | $3 | $15 | $0.15 | — | — | $1.5 | $7.5 | Active in catalogue · [source](https://aistudio.google.com/docs/pricing#gemini-4-neon) |
| `gemini-4-carbon` | $4 | $20 | $0.2 | — | — | $2 | $10 | Active in catalogue · [source](https://aistudio.google.com/docs/pricing#gemini-4-carbon) |

The paid-tier text input, output and cache rates were reviewed against the official model sections; Batch token rates use the documented half-price tier. Gemini 3.8 Flash's introductory rates expire **2026-12-31**; from **2027-01-01** the published rates double (standard input $1.50, output $7.50, cache read $0.15, Batch input $0.75, Batch output $3.75). Refresh the catalogue by that date. The page also announces Gemini 4 cache writes will cost 1.25× base input starting 2027-01-12; those writes are not modelled. Explicit cache storage, tool/grounding fees and separately billed modalities are excluded. The code enables Batch/cache stacking for these Gemini rows; verify actual cached Batch eligibility and rate for the model and service tier before production use. [Caching](https://aistudio.google.com/docs/caching).

## DeepSeek

Official pricing: https://api-docs.deepseek.com/quick_start/pricing/ — accessed 2026-12-20.

| Model ID | Input | Output | Cached input | 5m cache write | 1h cache write | Batch input | Batch output | Catalogue status / source |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `deepseek-flash` | $0.3 | $1.2 | $0.006 | — | — | — | — | Active in catalogue · [source](https://api-docs.deepseek.com/quick_start/pricing/) |
| `deepseek-v4-pro` | $1.32 | $3.96 | $0.044 | — | — | — | — | Active in catalogue · [source](https://api-docs.deepseek.com/quick_start/pricing/) |

Both model IDs and the peak rates match the official table. Off-peak prices are half of peak rates; the app deliberately uses peak prices and does not estimate time-of-day distribution. Flash is served by the newer Flash-1214 version under its stable ID. No Batch rates are modelled.

## Together

Official pricing: https://www.together.ai/pricing — accessed 2026-12-20.

| Model ID | Input | Output | Cached input | 5m cache write | 1h cache write | Batch input | Batch output | Catalogue status / source |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `MiniMaxAI/MiniMax-M3.1-Flash` | $0.15 | $0.6 | $0.015 | — | — | — | — | Active in catalogue · [source](https://www.together.ai/pricing) |
| `zai-org/GLM-5.3-Flash` | $0.15 | $0.5 | $0.03 | — | — | — | — | Active in catalogue · [source](https://www.together.ai/pricing) |
| `moonshotai/Kimi-K3.1-Pro` | $2 | $10 | $0.2 | — | — | — | — | Active in catalogue · [source](https://www.together.ai/pricing) |

The current Serverless Inference pricing table lists the three selected model rates. No Batch discount is modelled in the code for these entries because a model-specific rate is not encoded; do not infer one from generic Batch capability. Dedicated/provisioned throughput is not the same rate card.

## Interaction of levers and audit limitations

The engine applies model-specific cache and Batch rates in the order documented in [ARCHITECTURE.md](ARCHITECTURE.md), uses task-routing assumptions separately and applies the fictional Meterline 20% capacity scenario afterward. The capacity rate is from the assignment brief, not a provider price. Other fees, context length, actual prefix eligibility, billable reasoning tokens, storage, request modality, geographic premiums and service-tier differences may change actual costs.

**Audit status:** every executable price is documented and every provider has an official source and checked date. The Ministral cache discrepancy was resolved conservatively by omitting unlisted rates, and legacy/mini Batch rates are supported by the official guide and model endpoint pages. Provider catalogue completeness is not guaranteed. DeepSeek has two model families in its published direct API table and Groq has two selected models here; the assignment requests three tiers per provider. Do not invent a third model or substitute unrelated hosted pricing. Review newer supported models and verify exact IDs/prices before adding them.

## Maintenance

1. Review official pricing and lifecycle pages regularly and before evaluation.
2. Resolve discrepancies explicitly, update both catalogue copies together, and add regression tests.
3. Record the date, supported service tier and exclusions; never silently turn an unspecified price into zero.
4. Verify actual token usage and representative output quality before migration.
