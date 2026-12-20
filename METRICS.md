# Metrics — Meterwise

## North Star

**Monthly unique qualified report owners who consent to a Meterline call.** A qualified report is a successfully saved report with reviewed inputs, valid calculation, and estimated monthly savings strictly above $1,000. Count each deduplicated report owner at most once per month. This expresses a product outcome that can help both the user and the acquisition channel, without pretending that a call request is a booked meeting or a paid contract. Qualification is an estimate, not confirmed spend or savings.

## Three input metrics

| Metric | Definition | Initial hypothesis |
| --- | --- | --- |
| Reviewed calculation rate | Unique calculator sessions completing explicit review ÷ unique calculator sessions started | 60% |
| Report save rate | Unique reviewed calculation sessions with successful persisted report ÷ reviewed sessions | 25% |
| Qualified call consent rate | Unique qualified saved-report owners consenting to a follow-up ÷ unique qualified saved-report owners | 15% |

These are launch targets for learning, not observed results. Track lead deduplication, AI intake error rate and cost, API availability, invalid inputs, and accepted/delivered email separately as reliability diagnostics. Actual bookings and paid contracts should be measured downstream with explicit linkage and permission. Do not count repeated report saves, raw page views, or email delivery attempts as qualified demand.

## Instrumentation

Current code persists leads, report payloads and follow-up choices in PostgreSQL. It supports a shared AI request budget and logs provider errors. A complete analytics event pipeline and attribution dashboard are not implemented. Proposed events: anonymous calculator_started, calculation_reviewed, report_save_success, qualified_call_consent, and server-side call_booked and contract_signed when such outcomes actually occur. Use random session IDs, timestamps, provider family and broad savings ranges; avoid model prompts, names, raw email addresses or identifiable workload details in analytics. Keep actual lead contact information in the intended server-side store, with access controls and a retention policy. Distinguish provider acceptance of transactional email from inbox delivery.

## Decision trigger

After 100 distinct reviewed calculations, inspect the funnel. If report save rate is below 15%, investigate whether trust, broken report delivery or contact requirements are blocking users; test report UX before pursuing more distribution. If fewer than 5% of qualified report owners request a call, validate the capacity offer and target segment through actual customer interviews. If the north star improves while verified booked-call quality worsens, change the qualification approach rather than optimizing consent alone. Compare weekly cohorts and insist on real evidence before scaling acquisition spend.
