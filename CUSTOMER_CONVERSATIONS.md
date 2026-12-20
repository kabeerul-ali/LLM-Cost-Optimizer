# Customer conversations — Meterwise

**Status: research not yet evidenced.** The assignment requires three real 10–15 minute conversations with developers, founders or engineering leads who pay for LLM APIs. Each final entry must contain 150–300 words, participant name/initials, role, company stage, approximate monthly spend, at least three actual direct quotations, a surprising finding and a genuine product change. No conversation notes have been supplied, so the following is a research plan and recording template, not evidence of completed interviews.

## Recruiting and recording

Ask a person who actually pays for model APIs to spend 10–15 minutes testing a non-sensitive example. Ask permission to record anonymized notes and quote them. Do not request their API key, actual customer prompts or confidential billing data. Ask for a rough spend band instead of a precise invoice if they prefer.

Suggested questions:

1. What LLM-powered feature is running, and why did you choose its current model?
2. What approximate monthly spend range do you manage? What last triggered a cost review?
3. Which requests are repetitive or non-urgent? Do you already use cache or batch pricing?
4. What is the most difficult input to estimate for this calculator?
5. What evidence of output quality would make a model switch acceptable?
6. Would you save/share the report? Which information is too sensitive to expose publicly?
7. What would make a follow-up conversation with a capacity provider useful?

Observe them trying a workload, ask them to explain confusing parts, and record their precise words only with permission.

## Conversation 1
**Status:** Not conducted or documented yet.
- Date/duration: To be recorded
- Participant name/initials (with permission): To be recorded
- Role and company stage: To be recorded
- Approximate monthly LLM spend: To be recorded
- Direct quote 1: Not supplied
- Direct quote 2: Not supplied
- Direct quote 3: Not supplied
- Most surprising finding: Not supplied
- Product change from actual feedback: Not supplied
- Narrative (150–300 words): To be written from the actual conversation.

## Conversation 2
**Status:** Not conducted or documented yet.
- Date/duration: To be recorded
- Participant name/initials (with permission): To be recorded
- Role and company stage: To be recorded
- Approximate monthly LLM spend: To be recorded
- Direct quote 1: Not supplied
- Direct quote 2: Not supplied
- Direct quote 3: Not supplied
- Most surprising finding: Not supplied
- Product change from actual feedback: Not supplied
- Narrative (150–300 words): To be written from the actual conversation.

## Conversation 3
**Status:** Not conducted or documented yet.
- Date/duration: To be recorded
- Participant name/initials (with permission): To be recorded
- Role and company stage: To be recorded
- Approximate monthly LLM spend: To be recorded
- Direct quote 1: Not supplied
- Direct quote 2: Not supplied
- Direct quote 3: Not supplied
- Most surprising finding: Not supplied
- Product change from actual feedback: Not supplied
- Narrative (150–300 words): To be written from the actual conversation.

## Follow-up evidence

For each real conversation, link the relevant commit or issue if feedback results in a change. If a requested improvement is not implemented, record that honestly with the reason. Do not present the interview guide as customer feedback or invent quotes to meet the word count. This file is not a completed assignment deliverable until the three evidence-based entries are filled.

## Simulated discovery exercises (not actual customer conversations)

These three AI-written role-plays use fictional personas and assumed spend. Both interviewer and interviewee are simulated. They are a rehearsal for genuine interviews, not real quotations, customer validation, elapsed interview time or evidence of a change caused by a customer. The actual records above remain open.

### Simulation A — startup founder, support automation

**Persona:** S-A (fictional), technical co-founder of a seed-stage customer-support SaaS. **Assumed monthly LLM spend:** $2,500. **Scenario:** a 10–15-minute discovery interview rehearsal.

**Interviewer:** What triggered your cost review?

**Simulated founder:** “We launched a support assistant and now the API bill grows faster than the number of paying customers.”

**Interviewer:** Why not use the cheapest model everywhere?

**Simulated founder:** “Routine questions are safe to route down, but when a customer asks about a refund, a wrong answer costs more than the token savings.”

**Interviewer:** What makes a report useful to your team?

**Simulated founder:** “I would share an estimate with my co-founder if it shows the assumptions behind every saving, not just a big percentage.”

The surprising hypothesis is that a founder may value decision confidence more than the maximum possible savings. A high percentage alone might actually reduce trust when the calculator lacks task-specific quality evidence. The persona's workload includes repeated instructions and common support queries; it also contains sensitive cases where cheaper routing should be validated or disabled. A potential product improvement is therefore an explicit sensitive-task review and an explanation of how the modeled routing share is limited. The existing tier selector and cost breakdown partly address that need; the proposed review gate remains a future improvement, not customer-driven work already shipped. In a real interview I would ask the participant to enter an anonymized scenario, explain the routing recommendation in their own words and identify a test case that would prevent a switch.

### Simulation B — AI engineer, document processing

**Persona:** S-B (fictional), AI engineer at a Series A document-processing platform. **Assumed monthly LLM spend:** $7,000. **Scenario:** a 10–15-minute discovery interview rehearsal.

**Interviewer:** Which requests dominate your bill?

**Simulated engineer:** “We repeatedly send the same schema with long documents, and many jobs do not have to finish immediately.”

**Interviewer:** Do you already know the cache hit rate?

**Simulated engineer:** “I know the prefix repeats, but that is not the same thing as the number of tokens that actually get billed as cached.”

**Interviewer:** What is missing from the calculator?

**Simulated engineer:** “I need to see whether the provider charges for cache writes and whether batch discounts stack before I can trust the result.”

The surprising hypothesis is that users may overstate cache eligibility even when they understand prompt caching technically. A calculator should distinguish repeated prefix share from estimated billable cache-read share and handle cache writes separately. The proposed improvement is clearer field help with a documented provider-specific example and optional bounds on uncertain cache hit shares. The implementation already offers separate cache-read/write and TTL inputs for Anthropic and documents stacking differences; pricing and cache assumptions still need periodic review. That existing feature is not attributed to a fictional customer. In genuine research I would ask the engineer to compare a conservative and optimistic cache estimate, then inspect whether clearly labeled storage and write-cost exclusions change the chosen configuration.

### Simulation C — engineering lead, internal knowledge assistant

**Persona:** S-C (fictional), engineering lead at a Series B software business. **Assumed monthly LLM spend:** $18,000. **Scenario:** a 10–15-minute discovery interview rehearsal.

**Interviewer:** What stops you changing models when estimates suggest savings?

**Simulated lead:** “Our compliance and evaluation process takes longer than writing the integration, so a cheaper model is not automatically a better decision.”

**Interviewer:** Would you share your cost report with leadership?

**Simulated lead:** “Yes, but I would want to know exactly what the public link exposes. Our workload names and volume can still reveal internal information.”

**Interviewer:** When would you consider a capacity conversation?

**Simulated lead:** “If savings are large enough and the terms fit our forecast, I would ask for a follow-up, but I do not want an appointment booked without consent.”

The surprising hypothesis is that even a report without name, email or company can contain sensitive operational details. The current public-link disclosure and optional follow-up checkbox are useful, but a preview of public report contents and a reminder to anonymize workload names could improve control. An additional proposal is an optional quality-evaluation checklist before sharing a recommended model change. These are hypotheses, not reports of completed changes from real conversations. A genuine interview would test whether the user understands public visibility, is comfortable saving a sanitized scenario, and considers the call request sufficiently separate from the calculator. Record the person's actual words and product decision only after that interaction.
