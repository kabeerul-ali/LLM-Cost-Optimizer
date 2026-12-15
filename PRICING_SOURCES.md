# Pricing sources

Last checked: 15 December 2026. Currency: USD. Unit: price per 1 million tokens (MTok), unless stated otherwise.

## OpenAI API — implemented catalogue

Official source: https://developers.openai.com/api/docs/pricing?latest-pricing-expanded=true

| API model ID | Standard input | Standard output | Cached input | Status |
|---|---:|---:|---:|---|
| `gpt-4o` | $2.50 | $10.00 | $1.25 | Deprecated |
| `gpt-4o-mini` | $0.15 | $0.60 | $0.075 | Deprecated |

Model-specific references:
- GPT-4o: https://developers.openai.com/api/docs/models/gpt-4o
- GPT-4o mini: https://developers.openai.com/api/docs/models/gpt-4o-mini

The standard input/output rates above are used by the baseline cost engine. The official pricing page also lists separate Batch rates; they are not substituted into the baseline catalogue. GPT-4o and GPT-4o mini are explicitly marked deprecated in their model documentation. Keep them visible only for compatibility with the assignment's existing sample workload; select a currently supported model before production use.

## Other providers — research references, not yet enabled

These sources are recorded for the next catalogue expansion. They are intentionally not selectable in the app yet because caching, batch, long-context, modality, and regional pricing differ by model and cannot safely be represented by the current single input/output price plus global discount assumptions.

- Anthropic Claude API pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Google Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing
- Google Cloud Vertex / Model Garden pricing (a different billing surface from the Gemini Developer API): https://cloud.google.com/model-garden/pricing
- Mistral API pricing: https://docs.mistral.ai/inference/pricing
- Mistral Batch processing: https://docs.mistral.ai/inference/batch-processing
- DeepSeek API platform: https://www.deepseek.com/en/platform/

Do not mix Gemini Developer API prices with Vertex AI prices. Do not treat cache-hit pricing as a flat percentage discount when the provider has cache writes, storage, TTL, or model-specific cache eligibility. Do not assume a universal committed-capacity discount.

## Assumptions not included in official model prices

The current UI's caching, batch, and committed-capacity percentages are scenario inputs for demonstrating sequential savings attribution. They are not verified across all providers and are not included in the official standard token prices above. Replace them with provider/model-specific rules before presenting estimates as production-grade.

## Maintenance procedure

1. Open the official provider pricing page and model lifecycle page.
2. Record exact API model ID, modality, standard input/output, cached input, cache-write/storage terms, batch rate, context thresholds, region, and status.
3. Record the checked date and source URL for every model.
4. Add a test for each price and provider/model pairing.
5. Recheck pricing and deprecations before each release; provider prices can change.
