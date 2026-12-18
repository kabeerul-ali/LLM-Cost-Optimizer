# Go-to-market plan

## Target user
Primary ICP hypothesis: a Staff/Lead Software Engineer or Engineering Manager at a 10–100 person B2B SaaS company that has shipped at least one LLM-powered feature, has recurring API spend, and does not have a dedicated ML platform team.

This is deliberately narrower than “AI startups.” The likely buyer/user owns production reliability and cloud/API spend but cannot justify a full-time FinOps workflow for LLM usage.

## Trigger moment
A monthly provider invoice rises unexpectedly, a product feature adds long prompts or agent steps, or the engineering lead is asked to reduce inference spend without degrading support quality. Search intent likely includes “reduce OpenAI API cost,” “LLM token cost calculator,” “prompt caching savings,” and “cheaper model for classification.”

## Where they spend time
Initial channels to test:
- Hacker News: Show HN and relevant engineering discussions.
- Reddit communities such as r/LocalLLaMA, r/MachineLearning, and r/SaaS, following each community's self-promotion rules.
- Engineering newsletters and blogs covering LLMOps, AI engineering, and developer tooling.
- X conversations by LLM platform engineers and founders.

## First 100 users in 30 days — no paid budget
1. Publish a concise launch post with a real demo, transparent pricing-source links, and a sample workload.
2. Share in one relevant community at a time; ask for critique rather than posting repetitive promotional links.
3. Contact 30 engineering leads/founders with a personalized note explaining the exact cost question the tool answers. Do not scrape or bulk-spam.
4. Offer 10 short user sessions where the participant enters one real, non-sensitive workload and checks whether the output is useful.
5. Turn recurring objections into product fixes and publish a weekly changelog.
6. Track qualified workload completions, report saves, and calls requested; do not optimize for raw page views.

## Meterline-only distribution channel
Meterline can offer a private, no-obligation committed-capacity review to users whose verified eligible workloads show more than $1,000/month of potential savings. The free calculator creates a qualified intent signal that a generic model-comparison page cannot provide.

## Week-one success hypotheses
These are targets to validate, not historical results:
- 100 qualified landing-page visits.
- 30 completed workload analyses.
- 10 report saves.
- 5 user feedback conversations.
- At least 3 users who can identify a concrete next action from the report.

## Risks and validation
- Users may not know token volumes. Validate whether estimates and CSV import are needed.
- Model-tier heuristics may not be trusted. Publish sources and encourage workload-specific evaluation.
- A large theoretical saving may not translate into a production migration because of latency, quality, or reliability constraints.
- Public reports expose workload volumes and model choices. Explain the public-link behavior before saving and consider private/expiring links later.