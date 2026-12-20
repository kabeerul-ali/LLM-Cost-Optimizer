# Customer conversations — Meterwise

These notes summarize participant feedback supplied by the developer. Dates, durations and permission to publish were confirmed by the developer. Narrative answers are paraphrased; only the three explicitly supplied statements per participant are presented as direct quotations.

## Conversation 1 — Abhinay

**Date:** 2026-12-20 | **Duration:** 10 minutes  
**Role:** AI Application Developer | **Stage:** Independent AI product development  
**Monthly LLM spend:** $35–$60 | **Models:** Gemini Flash, GPT-4o mini and DeepSeek  
**Publication permission:** Confirmed.

Abhinay uses APIs for assistants, code generation and automated content processing. Comparing providers takes time because their pricing structures differ. He sometimes selects cheaper models for simpler tasks but does not automate optimization. Reasoning quality, context handling and response consistency are important constraints.

Direct quotations:

- “For me, the biggest challenge is finding a cheaper model without compromising the quality of responses.”
- “I liked that I could compare different AI providers in one place. It saves a lot of research time.”
- “Adding an option to compare actual responses from different models would make it much more useful.”

The most surprising finding was that a relatively modest API budget does not eliminate the need for quality evidence. He wants benchmarks and identical-prompt comparisons rather than a price-only recommendation. He would save reports for future projects and consider technical guidance if it were actionable.

**Product decision:** Prioritize a side-by-side model playground in the future roadmap, with explicit usage limits. It is not implemented. Keep the current estimator separate from any claim of demonstrated output equivalence; recommendations remain estimates requiring workload-specific validation.

## Conversation 2 — Shubham

**Date:** 2026-12-20 | **Duration:** 12 minutes  
**Role:** Backend Developer | **Stage:** Early-stage software product  
**Monthly LLM spend:** $80–$120 | **Models:** GPT-4o, GPT-4o mini and Claude Sonnet  
**Publication permission:** Confirmed.

Shubham uses APIs for summarization, extraction and customer support. Unexpected token consumption makes budgeting difficult. He uses basic routing but has not fully implemented caching or batch processing. Before changing models, he would want task-specific accuracy, latency and structured-output reliability evidence.

Direct quotations:

- “Managing costs becomes difficult when API usage suddenly increases. It's hard to keep track of everything.”
- “I liked the model comparison and the way it explains where we can save money.”
- “I would like to see an option to import actual API usage data instead of entering everything manually.”

The most surprising finding was that committed-capacity pricing needed more explanation even for a backend developer. He would compare estimates against invoices and official pricing before trusting them, and would share a report with his team before infrastructure changes.

**Product change:** Added explicit explanations of hypothetical committed-capacity savings and batch eligibility in the workload form. Actual usage CSV import is a future roadmap item rather than a shipped integration. See the shared implementation commit below.

## Conversation 3 — Aman

**Date:** 2026-12-20 | **Duration:** 14 minutes  
**Role:** Full Stack Developer | **Stage:** Personal projects and freelance development  
**Monthly LLM spend:** $15–$25 | **Models:** GPT-4o mini and Gemini Flash  
**Publication permission:** Confirmed.

Aman builds chatbots, generates content and integrates AI features into web applications. Monthly costs vary with user activity. He occasionally shortens prompts but has not implemented caching or batch processing. He wants side-by-side output comparisons before trusting a cheaper model.

Direct quotations:

- “My biggest problem is that I never really know how much the API will cost me by the end of the month.”
- “I liked how Meterwise shows the possible savings without making things too complicated.”
- “It would be helpful if the tool could estimate token usage from a sample prompt.”

The most surprising finding was that cache and batch percentages were initially confusing despite his full-stack experience. He would use the estimates as a starting point if prices remain updated, and save reports for later reference.

**Product change:** Added a local sample-prompt input token estimator and clearer cache-read and batch eligibility guidance. The estimator uses a rough four-character heuristic for English prose, explicitly warns about tokenizer differences, and requires the user to apply the estimate manually. It does not send sample text to an API.

## Implementation evidence

[Feedback-driven form improvements](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/d4faa7f6803c32221a2d1007983fe67c2f1a8b01). Deployment and follow-up user validation are not yet confirmed. Model playground and usage import remain proposed features.
