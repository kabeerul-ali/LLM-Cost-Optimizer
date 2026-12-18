# Product metrics

## North Star metric
**Qualified monthly LLM spend identified in completed reports.**

Definition: sum of the current monthly spend values from reports where the user completes the workload form, passes validation, and views the results page. Track separately the subset with a user-confirmed spend band or a verified follow-up conversation.

Why: Meterwise is a lead-generation asset for a committed-capacity provider. Daily active users would be misleading because a cost audit is an occasional task, not a daily habit. Qualified spend better connects product use to the business opportunity without treating every theoretical saving as revenue.

## Three input metrics
1. **Workload completion rate:** valid results views / optimizer starts. Measures whether users can provide enough workload detail.
2. **Report-save rate:** successful report saves / valid results views. Measures perceived value and willingness to share contact details.
3. **Qualified follow-up rate:** users with high verified spend who request or accept a Meterline conversation / saved reports in the qualifying spend segment.

## First instrumentation
- Anonymous optimizer start and valid result events.
- Number of workload lines and whether AI or manual entry was used.
- AI provider, latency bucket, fallback rate, schema failure rate, and budget-guard rejection count. Do not log raw descriptions.
- Report-save success, duplicate-save response, email status, and public-report view count.
- User-confirmed spend band and explicit call request/consent.
- Catalogue version and timestamp used for each report.

## Direction-change trigger
If fewer than 20% of optimizer starts produce a valid results view after 100 qualified starts, prioritize simplifying workload entry and helping users estimate token volumes before adding new optimization features. If reports are completed but users consistently reject the recommendations because quality evidence is weak, prioritize benchmark-backed task evaluation over acquisition.

## Privacy
Avoid raw IP persistence and raw AI descriptions in analytics. Publish a retention policy and provide a deletion/contact path before treating report data as production customer intelligence.