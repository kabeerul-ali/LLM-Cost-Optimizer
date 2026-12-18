# Model tiers and selection policy

Last reviewed: 19 December 2026.

The optimizer uses three quality labels: `economy`, `balanced`, and `frontier`. These are product heuristics, not provider-certified quality rankings or benchmark results.

## Current executable catalogue

| Provider | Model | Tier | API lifecycle | Recommendation eligibility | Official model / benchmark source |
|---|---|---|---|---|---|
| OpenAI | GPT-6 Luna | Economy | Active | Yes | [Official source](https://developers.openai.com/api/docs/models) |
| OpenAI | GPT-6.2 Sol | Balanced | Active | Yes  [Official source](https://developers.openai.com/api/docs/models) |
| OpenAI | GPT-6.3 Astra | Frontier | Active | Yes  [Official source](https://developers.openai.com/api/docs/models) |
| OpenAI | GPT-5.4 mini | Balanced | Active | Yes  [Official source](https://developers.openai.com/api/docs/models/gpt-5.4-mini) |
| OpenAI | GPT-5.4 | Frontier | Active | Yes  [Official source](https://developers.openai.com/api/docs/models/gpt-5.4) |
| OpenAI | GPT-4o mini | Balanced | Deprecated | No — baseline only | [Official source](https://developers.openai.com/api/docs/models/gpt-4o-mini) |
| OpenAI | GPT-4o | Frontier | Deprecated | No — baseline only  [Official source](https://developers.openai.com/api/docs/models/gpt-4o) |
| Mistral | Ministral 3 3B | Economy | Active | Yes  [Official source](https://docs.mistral.ai/models/ministral-3-3b-25-12) |
| Mistral | Ministral 3 8B | Balanced | Active | Yes  [Official source](https://docs.mistral.ai/models/ministral-3-8b-25-12) |
| Mistral | Ministral 3 14B | Balanced | Active | Yes  [Official source](https://docs.mistral.ai/models/ministral-3-14b-25-12) |
| Mistral | Mistral Small 4 | Balanced | Active | Yes  [Official source](https://docs.mistral.ai/models/mistral-small-4-0-26-03) |
| Mistral | Mistral Large 4 | Frontier | Active | Yes  [Official source](https://docs.mistral.ai/models/mistral-large-4-0) |
| Groq | GPT-OSS 20B | Balanced | Active | Yes  [Official source](https://console.groq.com/docs/model/openai/gpt-oss-20b) |
| Groq | GPT-OSS 120B | Frontier | Active | Yes  [Official source](https://console.groq.com/docs/model/openai/gpt-oss-120b) |
| Anthropic | Claude Haiku 5.5 | Economy | Active | Yes  [Official source](https://platform.claude.com/docs/en/models/haiku-5-5/overview) |
| Anthropic | Claude Sonnet 5.5 | Balanced | Active | Yes  [Official source](https://platform.claude.com/docs/en/models/sonnet-5-5/overview) |
| Anthropic | Claude Opus 5.5 | Frontier | Active | Yes  [Official source](https://platform.claude.com/docs/en/models/opus-5-5/overview) |
| Google Gemini API | Gemini 3.5 Flash-Lite | Economy | Active | Yes  [Official source](https://ai.google.dev/gemini-api/docs/models) |
| Google Gemini API | Gemini 3.8 Flash | Balanced | Active | Yes  [Official source](https://ai.google.dev/gemini-api/docs/models) |
| Google Gemini API | Gemini 4 Hydrogen | Balanced | Active | Yes  [Official source](https://ai.google.dev/gemini-api/docs/models) |
| Google Gemini API | Gemini 4 Neon | Frontier | Active | Yes  [Official source](https://ai.google.dev/gemini-api/docs/models) |
| Google Gemini API | Gemini 4 Carbon | Frontier | Active | Yes  [Official source](https://ai.google.dev/gemini-api/docs/models) |
| DeepSeek API | DeepSeek V4.1 Flash | Economy | Active | Yes  [Official source](https://api-docs.deepseek.com/quick_start/pricing/) |
| DeepSeek API | DeepSeek V4 Pro | Frontier | Active | Yes  [Official source](https://api-docs.deepseek.com/quick_start/pricing/) |
| Together AI | MiniMax M3.1 Flash | Economy | Active | Yes  [Official source](https://www.together.ai/pricing) |
| Together AI | GLM-5.3 Flash | Balanced | Active | Yes  [Official source](https://www.together.ai/pricing) |
| Together AI | Kimi K3.1 Pro | Frontier | Active | Yes  [Official source](https://www.together.ai/pricing) |

The engine retains deprecated models in the catalogue so users can calculate the cost of an existing deployment. It excludes every model marked `deprecated` from recommendation candidates. A deprecated current model therefore receives an active-model alternative when one satisfies the selected minimum quality tier; if no active model meets the requirement, the optimizer returns a clear no-eligible-model error rather than recommending a deprecated model.

The current model recommendation is selected from the same provider only. The executable catalogue currently supports OpenAI, Mistral, Groq, Anthropic, Google Gemini Developer API, DeepSeek API, and selected Together AI Serverless models. The engine chooses the lowest estimated standard token cost among active models that meet the selected minimum tier. Cache-read, cache-write TTL, and Batch costs are calculated from the selected model's supported rates. For Anthropic and supported Google Gemini models, Batch discounts stack with cache pricing. The Meterline committed-capacity scenario is applied separately.

## Quality and task-fit limitations

- Tier assignments are provisional product heuristics. They must be supported by task-specific evaluation before production recommendations.
- The current selection rule uses the user's minimum quality tier; it does not claim that one model is objectively equivalent to another.
- Task type now controls a conservative routing scenario, but the split is a transparent assumption rather than a measured benchmark result.
- A model tier does not guarantee that the model meets a workload's quality, latency, tool-use, or reliability requirements. Run representative evaluations before switching production traffic.
- If an active recommendation costs more than the current deprecated baseline, the UI reports a net monthly cost increase rather than presenting it as savings.


## Task-type quality-tier matrix

The assignment asks for tiers by task type. The matrix below is a starting hypothesis based on provider model documentation, model size/capability positioning, and intended use descriptions. It is not a claim of measured equivalence. The optimizer currently uses the user's minimum quality tier to select candidates, then uses the task-specific routing split documented below. Treat the model examples as candidates to benchmark, not automatic production replacements.

| Task type | Economy candidates | Balanced candidates | Frontier candidates | Reasoning and evidence |
|---|---|---|---|---|
| Chat / support | GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, Ministral 3 3B | GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 3.8 Flash, Mistral Small 4 | GPT-6.3 Astra, Claude Opus 5.5, Gemini 4 Neon | Smaller models are candidates for repetitive/simple turns; complex multi-turn context and tool use need evaluation. [OpenAI](https://developers.openai.com/api/docs/models) · [Anthropic](https://platform.claude.com/docs/en/models/haiku-5-5/overview) · [Gemini](https://ai.google.dev/gemini-api/docs/models) · [Mistral](https://docs.mistral.ai/models) |
| Classification / extraction | GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, DeepSeek V4.1 Flash, Ministral 3 3B | GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 3.8 Flash, GLM-5.3 Flash | GPT-6.3 Astra, Claude Opus 5.5, Gemini 4 Neon | Structured output and latency-sensitive positioning make small models good candidates; schema accuracy and recall must be measured on the user's labels. [Haiku](https://platform.claude.com/docs/en/models/haiku-5-5/overview) · [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) |
| Summarisation | GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, Ministral 3 3B | GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 3.8 Flash, Mistral Small 4 | GPT-6.3 Astra, Claude Opus 5.5, Gemini 4 Carbon | Short/simple summaries may fit economy models; long documents, nuanced synthesis, and strict factuality require benchmarked balanced/frontier candidates. [Anthropic](https://platform.claude.com/docs/en/models/haiku-5-5/overview) · [Mistral](https://docs.mistral.ai/models) |
| Code generation | GPT-6 Luna, DeepSeek V4.1 Flash, Ministral 3 3B | GPT-6.2 Sol, Claude Sonnet 5.5, GLM-5.3 Flash | GPT-6.3 Astra, Claude Opus 5.5, Kimi K3.1 Pro | Small models may handle snippets and boilerplate; run unit tests, repository-level tasks, and human review before accepting lower tiers. [DeepSeek changelog](https://api-docs.deepseek.com/updates/) · [Groq GPT-OSS 120B](https://console.groq.com/docs/model/openai/gpt-oss-120b) |
| RAG / Q&A | GPT-6 Luna, DeepSeek V4.1 Flash, MiniMax M3.1 Flash | GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 3.8 Flash, GLM-5.3 Flash | GPT-6.3 Astra, Claude Opus 5.5, Kimi K3.1 Pro | Retrieval quality depends on retrieval/chunking as well as generation; measure groundedness, citation accuracy, and abstention. [Together AI](https://www.together.ai/pricing) · [Gemini](https://ai.google.dev/gemini-api/docs/models) |
| Agentic / multi-step | GPT-6 Luna, DeepSeek V4.1 Flash (simple substeps only) | GPT-6.2 Sol, Claude Sonnet 5.5, Kimi K3.1 Pro | GPT-6.3 Astra, Claude Opus 5.5, Gemini 4 Carbon | Tool selection, recovery, and long-horizon reliability are more important than single-turn scores; route only a small easy-task fraction. [DeepSeek changelog](https://api-docs.deepseek.com/updates/) · [Anthropic](https://platform.claude.com/docs/en/models/opus-5-5/overview) |

The task matrix is intentionally conservative but still heuristic. Before promoting a placement, replay a representative set of the user's prompts on each candidate and measure task success, schema/grounding accuracy, latency, and total token cost. A model can be in a different tier for a different task; this table is a starting point, not a universal ranking.

## Maintenance

- Check the exact API model ID and lifecycle status against the provider's model and deprecation pages.
- Update pricing and lifecycle metadata together.
- Add tests proving deprecated models cannot be recommended.
- Re-evaluate task-specific quality tiers with representative prompts and acceptance criteria before treating them as production guidance.


## Google Gemini Developer API

The catalogue includes Gemini 3.5 Flash-Lite, Gemini 3.8 Flash, Gemini 4 Hydrogen, Gemini 4 Neon, and Gemini 4 Carbon. Gemini 3.1 Pro Preview is intentionally not enabled because its input/output rates change above 200K prompt tokens and the current workload schema does not model that threshold.

Google documents stacked cached-input and Batch discounts for supported Gemini 3 and later models. The optimizer applies the cached-input rate first and then applies the Batch modifier to the Batch-eligible share. Estimates use token prices only; explicit context-cache storage fees and grounding/tool request fees are not included. The Gemini 3.8 Flash catalogue rate is introductory through 31 December 2026; Google's standard rate takes effect on 1 January 2027, so refresh the catalogue on that date.


## Together AI Serverless

The selected catalogue includes MiniMax M3.1 Flash, GLM-5.3 Flash, and Kimi K3.1 Pro. Their standard and cached-input prices are listed by Together AI. The optimizer uses the listed cached-input rate against the user's estimated cache-hit share. The selected models do not receive a Batch discount: Together documents 50% Batch rates only for selected models (currently Whisper large-v3 and NVIDIA Parakeet TDT), while unlisted models run at standard rates.

## DeepSeek API

The catalogue includes `deepseek-flash` (served by DeepSeek-V4.1-Flash-1214) and `deepseek-v4-pro` (DeepSeek-V4-Pro-0813). DeepSeek has peak/off-peak pricing, so the estimator uses peak rates conservatively; off-peak rates are 50% lower. The current workload model does not capture request-time distribution. Context caching is automatic and best-effort; users provide an estimated cache-hit share. No Batch discount is modelled because the current published token-price table does not list Batch rates for these models.


## Additional current-model sources (checked 19 December 2026)

| Provider | Model | Placement rationale | Official source |
|---|---|---|---|
| OpenAI | GPT-6.3 Astra | Provider-designated flagship; frontier planning tier | https://developers.openai.com/api/docs/models |
| OpenAI | GPT-6.2 Sol | Provider-designated everyday balance model; balanced planning tier | https://developers.openai.com/api/docs/models |
| OpenAI | GPT-6 Luna | Provider-designated cost-sensitive high-volume model; economy planning tier | https://developers.openai.com/api/docs/models |
| Anthropic | Claude Haiku 5.5 | Provider describes classification, extraction, and routing use; economy planning tier | https://platform.claude.com/docs/en/models/haiku-5-5/overview |
| Mistral | Ministral 3 3B | Smallest model in the family; economy planning tier | https://docs.mistral.ai/models/ministral-3-3b-25-12 |
| Mistral | Ministral 3 8B | Mid-size model in the family; balanced planning tier | https://docs.mistral.ai/models/ministral-3-8b-25-12 |
| Mistral | Ministral 3 14B | Largest Ministral variant; balanced planning tier, not a claim that it matches Mistral Large | https://docs.mistral.ai/models/ministral-3-14b-25-12 |

## Assignment coverage gaps that must remain visible

- DeepSeek's official API pricing page currently exposes two priced API model IDs: `deepseek-flash` and `deepseek-v4-pro`. Its 14 December 2026 changelog says earlier Flash variants were retired and routed to the current Flash model. The catalogue intentionally does not invent a third model or duplicate thinking modes as separate model IDs. Therefore the strict three-model-per-DeepSeek requirement is not yet met: https://api-docs.deepseek.com/quick_start/pricing/ and https://api-docs.deepseek.com/updates/
- Groq's production catalogue publicly prices GPT-OSS 20B and 120B. Llama 3.1 8B and Llama 3.3 70B are listed as enterprise/contact-sales, so they cannot be included in a transparent per-token cost engine without a public rate. Together AI is the hosted open-weight provider with three selected priced models in this project: https://console.groq.com/docs/models
- Tier labels remain heuristics. Official model pages establish identity, intended use, and pricing; they do not prove equivalent quality on this user's workload. Representative task benchmarks are still required before a production migration recommendation.


## Task-aware routing assumptions

When the selected model is above the economy tier and the user has not required frontier quality, the cost engine estimates that a portion of easy requests can use the cheapest active economy model from the same provider. The assumed easy-request shares are:

| Task type | Assumed share routed to economy | Rationale (hypothesis, not a benchmark) |
|---|---:|---|
| Classification / extraction | 50% | Many short, schema-bound decisions may be suitable for a smaller model. |
| Summarisation | 35% | Routine summaries may be handled by a smaller model after validation. |
| Chat / support | 20% | A subset of simple or repetitive questions may be routed to a smaller model. |
| RAG / Q&A | 15% | Simple retrieval-grounded questions may be routed down; complex synthesis stays on the selected model. |
| Code generation | 10% | Only simple code assistance is assumed routable. |
| Agentic / multi-step | 5% | Multi-step tasks are kept mostly on the selected model due to tool-use and reasoning risk. |

Routing is disabled for a frontier quality requirement and when the selected model is already the provider economy model. It is applied only to the traffic share remaining after cache-read/write and Batch-eligible shares, to avoid counting the same traffic twice. It never crosses provider boundaries. These values must be replaced with evidence from representative prompts, task-specific acceptance criteria, and measured quality/latency before production use.
