# Model tiers and task-fit policy — Meterwise

Review date: 2026-12-20. The three labels are **planning heuristics**, not universal rankings or measured equivalence. Sources below are official provider documentation/positioning or pricing/product references, not fabricated benchmark scores. This document distinguishes the executable rule from proposed task-specific evaluation. A source supporting a model's advertised use does not prove that a particular user's quality bar is met.

## Executable catalogue and evidence

| Provider / model | Code tier | Eligibility | Rationale and source |
| --- | --- | --- | --- |
| OpenAI / `gpt-4o-mini` | balanced | Baseline only | Historical small focused-task model; current balanced label is retained for baseline compatibility, not a new quality claim. [Source](https://developers.openai.com/api/docs/models/gpt-4o-mini) |
| OpenAI / `gpt-4o` | frontier | Baseline only | Historical general-purpose model; deprecated and excluded from recommendations. [Source](https://developers.openai.com/api/docs/models/gpt-4o) |
| OpenAI / `gpt-5.4-mini` | balanced | Active | Efficient high-volume coding and subagent variant; balanced is our conservative relative tier. [Source](https://developers.openai.com/api/docs/models/gpt-5.4-mini) |
| OpenAI / `gpt-5.4` | frontier | Active | Complex professional-work model; frontier is a historical relative placement. [Source](https://developers.openai.com/api/docs/models/gpt-5.4) |
| OpenAI / `gpt-6.3-astra` | frontier | Active | Provider positions Astra for challenging reasoning and coding. [Source](https://developers.openai.com/api/docs/models) |
| OpenAI / `gpt-6.2-sol` | balanced | Active | Provider positions Sol between cost and capability. [Source](https://developers.openai.com/api/docs/models) |
| OpenAI / `gpt-6-luna` | economy | Active | Provider positions Luna for low-cost, high-volume tasks. [Source](https://developers.openai.com/api/docs/models) |
| Mistral / `mistral-small-2603` | balanced | Active | Generalist Small-family model; balanced relative to Large. [Source](https://docs.mistral.ai/models) |
| Mistral / `mistral-large-4-0` | frontier | Active | Large generalist family; frontier relative to enabled Mistral choices. [Source](https://docs.mistral.ai/models) |
| Mistral / `ministral-3b-2512` | economy | Active | Smallest enabled Ministral parameter class; economy hypothesis. [Source](https://docs.mistral.ai/models) |
| Mistral / `ministral-8b-2512` | balanced | Active | Middle-sized Ministral variant; relative balanced hypothesis. [Source](https://docs.mistral.ai/models) |
| Mistral / `ministral-14b-2512` | balanced | Active | Larger Ministral variant; conservatively balanced, not benchmarked equivalence. [Source](https://docs.mistral.ai/models) |
| Groq / `openai/gpt-oss-20b` | balanced | Active | Smaller of two enabled GPT-OSS models; balanced is a conservative heuristic, no economy tier is selected. [Source](https://console.groq.com/docs/model/openai/gpt-oss-20b) |
| Groq / `openai/gpt-oss-120b` | frontier | Active | Larger GPT-OSS variant; frontier relative to enabled Groq choices. [Source](https://console.groq.com/docs/model/openai/gpt-oss-120b) |
| Anthropic / `claude-sonnet-5-5` | balanced | Active | Provider positions Sonnet as a speed/capability compromise. [Source](https://platform.claude.com/docs/en/models/overview) |
| Anthropic / `claude-haiku-5-5` | economy | Active | Provider positions Haiku for high-throughput, latency-sensitive classification and extraction. [Source](https://platform.claude.com/docs/en/models/overview) |
| Anthropic / `claude-opus-5-5` | frontier | Active | Provider positions Opus for extended agentic coding and knowledge work. [Source](https://platform.claude.com/docs/en/models/overview) |
| Google / `gemini-3.5-flash-lite` | economy | Active | Low-cost high-volume data processing candidate, per provider positioning. [Source](https://aistudio.google.com/docs/models) |
| Google / `gemini-3.8-flash` | balanced | Active | Flash family supports complex workflows; balanced is relative to the higher Gemini tiers. [Source](https://aistudio.google.com/docs/models) |
| Google / `gemini-4-hydrogen` | balanced | Active | Efficient everyday coding and agent workflows; relative balanced label. [Source](https://aistudio.google.com/docs/models) |
| Google / `gemini-4-neon` | frontier | Active | Provider positions Neon for advanced engineering and knowledge workflows. [Source](https://aistudio.google.com/docs/models) |
| Google / `gemini-4-carbon` | frontier | Active | Provider positions Carbon for its most demanding high-reasoning tasks. [Source](https://aistudio.google.com/docs/models) |
| DeepSeek / `deepseek-flash` | economy | Active | Lower-cost Flash product with structured output and tools; economy is price/capability hypothesis. [Source](https://api-docs.deepseek.com/quick_start/pricing/) |
| DeepSeek / `deepseek-v4-pro` | frontier | Active | Higher-cost Pro family; frontier relative to Flash, not a cross-provider benchmark. [Source](https://api-docs.deepseek.com/quick_start/pricing/) |
| Together / `MiniMaxAI/MiniMax-M3.1-Flash` | economy | Active | Hosted low-priced Flash candidate; tier based on price and model family, not measured quality. [Source](https://www.together.ai/pricing) |
| Together / `zai-org/GLM-5.3-Flash` | balanced | Active | Hosted Flash variant; balanced label is an unvalidated product heuristic. [Source](https://www.together.ai/pricing) |
| Together / `moonshotai/Kimi-K3.1-Pro` | frontier | Active | Higher-priced Pro variant; frontier label is a provisional relative heuristic. [Source](https://www.together.ai/pricing) |


## Task-specific tier hypotheses

The following examples are candidate placements for an evaluation plan, not benchmark results or a second hard-coded catalogue. A simple task can still need a stronger model because of language, prompt length, safety or domain requirements.

| Task | Economy candidates | Balanced candidates | Frontier candidates | Evidence and acceptance criteria |
| --- | --- | --- | --- | --- |
| Chat/support | GPT-6 Luna, Haiku 5.5 | GPT-6.2 Sol, Sonnet 5.5 | GPT-6.3 Astra, Opus 5.5 | [OpenAI model guide](https://developers.openai.com/api/docs/models), [Claude model overview](https://platform.claude.com/docs/en/models/overview); measure resolution accuracy, escalation, multi-turn context and harmful mistakes. |
| Classification/extraction | Haiku 5.5, Gemini 3.5 Flash-Lite, DeepSeek Flash | GPT-6.2 Sol, Gemini 3.8 Flash | Astra, Opus 5.5 for complex cases | [Claude](https://platform.claude.com/docs/en/models/overview), [Gemini](https://aistudio.google.com/docs/models), [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/); measure macro-F1, schema validity and missing field rate. |
| Summarization | Luna, Haiku, Flash-Lite | Sonnet, Hydrogen, Mistral Small 4 | Astra, Gemini Carbon | [Gemini](https://aistudio.google.com/docs/models), [Mistral](https://docs.mistral.ai/models); evaluate factual coverage, omissions and fabricated claims separately for short and long documents. |
| Code generation | Luna or 3B for bounded boilerplate | GPT-5.4 mini, Sol, Sonnet | Astra, Opus, Gemini Carbon | [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini), [OpenAI](https://developers.openai.com/api/docs/models), [Claude](https://platform.claude.com/docs/en/models/overview); unit test pass rate, sandboxed repository tasks, regression and security review. |
| RAG/Q&A | Luna, Flash-Lite for simple supported answers | Sonnet, Gemini Hydrogen | Astra, Gemini Neon/Carbon | [Gemini model guide](https://aistudio.google.com/docs/models), [OpenAI](https://developers.openai.com/api/docs/models); evaluate groundedness, citation precision, abstention and retrieval sensitivity. |
| Agentic/multi-step | Flash-Lite or DeepSeek Flash for easy substeps only | Sol, Sonnet, Gemini 3.8 Flash | Astra, Opus, Gemini Carbon | [DeepSeek model docs](https://api-docs.deepseek.com/quick_start/pricing/), [Claude](https://platform.claude.com/docs/en/models/overview), [Gemini](https://aistudio.google.com/docs/models); evaluate end-to-end task success, tool selection, recovery, latency and full trace cost. |

## Executable selection rule

[Cost engine](backend/src/lib/cost-engine.ts) considers only active models from the current provider. Minimum quality eligibility uses the catalogue's general tier, then the engine ranks eligible models by estimated cost after applicable provider caching and Batch. The comparison list displays up to three eligible models by standard token cost. Task type affects the routing fraction, not the general model tier. Consequently, the per-task matrix is a documented hypothesis rather than evidence that the engine currently implements task-specific quality placements.

Deprecated IDs are allowed only for an existing baseline. A user who requires frontier quality will not be automatically recommended an economy model, and a cost increase remains a cost increase. A same-provider economy routing model is selected only when supported by the policy, and its traffic does not overlap eligible cache/Batch shares where required.

## Evaluation protocol

1. Collect representative, non-sensitive task samples and a gold/reference output from a qualified domain reviewer.
2. Compare the existing model with eligible candidates using the criteria above. Freeze prompts, retrieval settings, language, output budgets and model version.
3. Measure actual token invoices, latency percentiles, critical error rate and task success. Define acceptable quality degradation with the owner before testing.
4. Run paired analysis and inspect individual failure cases, especially security-critical support, extraction and agent actions.
5. Promote or downgrade a task-specific tier only after review; record the dataset and date rather than generalizing leaderboard scores to a private workload. No such benchmark was run for this documentation update.

## Gaps

There are seven enabled providers but not three distinct active tiers for DeepSeek and Groq. DeepSeek's official direct API currently lists two model families; the selected Groq catalogue has just two. Do not invent tiers or nonexistent IDs to satisfy a checklist. Together's tiers are particularly tentative because the pricing page establishes cost, not task-specific accuracy. Current provider documentation also lists models beyond the selected catalogue. See [PRICING_SOURCES.md](PRICING_SOURCES.md) for actual rates, discrepancies and exclusions. The quality matrix is a proposal and production equivalence remains unverified.
