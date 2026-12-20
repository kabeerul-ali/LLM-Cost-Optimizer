# Build log — Meterwise

**Status: retrospective reconstruction from the developer and Git history.** The developer confirmed receiving the assignment on 15 December 2026 and working approximately four hours per day. The six-day window is 15–20 December 2026 (about 24 hours total). Git records commits on 15, 16, 18, 19 and 20 December (IST), meeting the five distinct day requirement. Exact daily activities, personal learning and original plans were not contemporaneously recorded; the notes below distinguish observed evidence from reconstruction.

Git evidence: [main commit history](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commits/main/). Commit IDs in the notes are existing revisions, not simulated commits.

## Day 1 — 2026-12-15
**Hours worked:** Approximately 4 hours (developer estimate).

**Shipped today:** Implemented and documented Gemini intake, improved conservative extraction, provider error diagnostics and timeouts. Evidence: [73bb93b](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/73bb93b), [3dbd2b9](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/3dbd2b9), [bf42ba2](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/bf42ba2).

**Learned:** Code evidence suggests that model output needs schema validation and missing values must be visible rather than silently guessed. Confirm this as a personal learning.

**Stuck on:** Provider timeouts and unreliable extraction are documented in the fixes.

**Tomorrow:** Original plan not recorded; subsequent work addressed report previews and tests.

## Day 2 — 2026-12-16
**Hours worked:** Approximately 4 hours (developer estimate).

**Shipped today:** Hardened report-preview metadata, type handling and percentage validation; configured Vitest path aliases and updated vulnerable dependencies. Evidence: [95112f9](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/95112f9), [6a3f206](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/6a3f206), [7ce21d5](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/7ce21d5), [7a4307e](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/7a4307e).

**Learned:** Report URLs need correctly scoped metadata, and shared types and path aliases affect test reliability; confirm personal takeaway.

**Stuck on:** Percentage input and public metadata validation defects were addressed in commits.

**Tomorrow:** Original plan not recorded.

## Day 3 — 2026-12-17
**Hours worked:** Approximately 4 hours (developer estimate).

**Shipped today:** No commits on this date in the reviewed main history. The developer reports working approximately four hours daily; the specific activities on this day were not recorded.

**Learned:** Not recorded.

**Stuck on:** Not recorded.

**Tomorrow:** Not recorded.

## Day 4 — 2026-12-18
**Hours worked:** Approximately 4 hours (developer estimate).

**Shipped today:** Expanded provider/model catalogue and documented Together AI serverless model pricing and DeepSeek coverage. Evidence: [a7bbca9](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/a7bbca9), [534d8f9](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/534d8f9), [5c12525](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/5c12525).

**Learned:** Provider prices and available optimization levers differ; model-specific billing data is needed rather than applying one generic discount.

**Stuck on:** Source-backed catalogue coverage and provider-specific cache/Batch rules remained a maintenance concern.

**Tomorrow:** Original plan not recorded; next observed work was the React/Express architecture split and deployment.

## Day 5 — 2026-12-19
**Hours worked:** Approximately 4 hours (developer estimate).

**Shipped today:** Ported the application to React + Vite and Express with Neon storage, separated frontend/backend deployment, normalized extracted model names, polished live estimate and branding, corrected report links, and replaced the restricted Resend test sender with Brevo. Evidence: [77b58d7](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/77b58d7), [f6524ac](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/f6524ac), [564d230](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/564d230), [bd85934](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/bd85934), [89d6e1d](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/89d6e1d).

**Learned:** A working local flow does not guarantee deployment or third-party provider delivery; data persistence should be independent of email.

**Stuck on:** Model alias mismatch, canonical public URLs, and the Resend testing domain restriction. Brevo initially returned authentication/authorization errors.

**Tomorrow:** Original plan not recorded; subsequent work isolated Brevo and updated documentation.

## Day 6 — 2026-12-20
**Hours worked:** Approximately 4 hours (developer estimate).

**Shipped today:** Added a temporary local Brevo diagnostic, updated README with live URLs and evidence, restored architecture and assignment documentation; reran local tests (128 backend and 11 frontend passed). Evidence: [9ce670b](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/9ce670b), [1aee6c7](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/1aee6c7), [c5b5ee3](https://github.com/kabeerul-ali/LLM-Cost-Optimizer/commit/c5b5ee3).

**Learned:** HTTP 401 can indicate a key or IP issue; the direct account API diagnostic revealed an unrecognized IP. Real evidence and assignment formats matter as much as a functional UI.

**Stuck on:** The IP allowlist was configured and sender verification reported complete; a fresh deployed report/email and all submission evidence still need verification. Pricing review found three unverified Ministral cached-input rates.

**Tomorrow:** Finish genuine customer interviews and review retrospective ratings, capture screenshots/video/Lighthouse results, resolve pricing and compliance gaps, and verify the final CI and deployment before submission.

## Discipline check

The developer confirmed the 15 December release date. The reviewed Git history has five distinct commit dates within the 15–20 December window. Example PowerShell command:

```powershell
git log --pretty=format:"%ad" --date=short | Sort-Object -Unique
```

Daily hours are the developer’s approximate estimate, not measured time tracking; original plans and undocumented work are not invented.
