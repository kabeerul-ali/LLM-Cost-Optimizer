# LLM Cost Optimizer — Development Roadmap

> **Purpose:** A practical, end-to-end checklist for building and submitting the LLM Cost Optimizer assignment.
>
> **How to use:** Mark each box only after the work is implemented, tested, and verified. Keep this file updated as the project progresses. Do not mark research, interviews, tests, deployment, or documentation complete unless the evidence actually exists.
>
> **Source of truth:** Web Development Intern Assignment — Meterline (fictional company), Project: LLM Cost Optimizer. This roadmap covers all six required MVP features, engineering deliverables, entrepreneurial deliverables, and submission checks.

---

## 1. Project foundation and decisions

- [ ] Read the assignment completely and convert every requirement into an implementation task.
- [ ] Confirm the product's target user: engineers, founders, and engineering leads paying for LLM API usage.
- [ ] Define the main user journey: landing page → workload input / AI intake → review extracted values → calculate → results → save by email → share public report.
- [ ] Choose and document the application name and product positioning.
- [x] Choose the frontend framework and justify it in `ARCHITECTURE.md`. (Next.js + TypeScript selected; rationale documentation still needs to be completed.)
- [x] Use TypeScript for application code.
- [ ] Choose the backend and database architecture.
- [ ] Recommended implementation: React/Next.js + TypeScript, server-side API routes or serverless functions, and PostgreSQL through a supported managed database.
- [ ] Choose a deployment provider from the assignment's permitted options and verify its current free-tier limits before relying on it.
- [ ] Choose a transactional email provider and verify its free-tier eligibility, sending limits, and domain/sender requirements.
- [ ] Decide how Gemini will be called server-side; never expose its key in browser code.
- [ ] Keep the product usable when Gemini is unavailable: manual workload entry must always work.
- [ ] Record architecture and product trade-offs in `ARCHITECTURE.md` and the README Decisions section.
- [ ] Create the public GitHub repository and verify that the repository is accessible to reviewers.
- [ ] Add a useful `.gitignore` and environment-variable example file such as `.env.example`.
- [x] Establish consistent formatting, linting, type-checking, and test commands.
- [ ] Use Conventional Commit messages for meaningful changes.

## 2. Product design and user experience

- [x] Design a clear landing page explaining the problem and value proposition. (Initial responsive landing page scaffold added; final copy/design review remains.)
- [ ] Write a hero headline of 10 words or fewer.
- [ ] Write a subheadline of 25 words or fewer.
- [ ] Add a clear primary call to action that starts workload analysis.
- [ ] Add a social-proof block only if it is clearly labelled as mocked; do not present invented customers or testimonials as real.
- [ ] Write five FAQ entries, including “Is my data stored?” and “How accurate is this?”
- [x] Design a guided workload form that supports multiple workload lines. (Initial manual form scaffold added; remaining required fields and validation are still pending.)
- [ ] Design the plain-English intake area and explain what kind of workload description users can enter.
- [ ] Design the AI extraction review state, including inferred-value indicators and editable fields.
- [ ] Design loading, validation, empty, error, timeout, and manual-fallback states.
- [ ] Design a results page that makes current spend, optimized spend, and annual savings immediately understandable.
- [ ] Design per-workload recommendations and a top-three model comparison.
- [ ] Design a chart that attributes savings to each optimization lever.
- [ ] Design the low-savings / already-efficient state honestly.
- [ ] Design the high-savings Meterline call-to-action state.
- [ ] Design email capture after results are visible; do not require login.
- [ ] Design the public share page without private contact information.
- [ ] Make all screens responsive, keyboard accessible, and understandable on mobile.
- [ ] Check color contrast, focus states, labels, error messages, and semantic HTML.
- [ ] Avoid misleading precision: label assumptions, estimates, and inferred values clearly.

## 3. Workload input — required MVP feature 1

### Provider and model catalogue

- [ ] Add OpenAI models.
- [ ] Add Anthropic models.
- [ ] Add Google Gemini models.
- [ ] Add Mistral models.
- [ ] Add DeepSeek models.
- [ ] Add at least one open-weight model served by a hosted provider, such as Llama through Groq or Together.
- [ ] Include flagship, mid-tier, and smallest model options for every included provider.
- [ ] Verify that the model catalogue reflects models available during the actual submission week.
- [ ] Store model identifiers, provider, display name, quality tier references, context details where relevant, and pricing metadata in a maintainable data source.
- [ ] Mark deprecated, unavailable, or unverified models so they are not recommended as current options.

### Workload form

- [ ] Allow users to add more than one workload line.
- [ ] Capture the current provider for each line.
- [ ] Capture the current model for each line.
- [ ] Capture requests per month.
- [ ] Capture average input tokens per request.
- [ ] Capture average output tokens per request.
- [ ] Capture task type: chat, classification/extraction, summarisation, code generation, RAG/Q&A, or agentic/multi-step.
- [ ] Capture quality requirement: must stay frontier, good enough is fine, or cheapest that works.
- [ ] Capture the percentage of input tokens that are a repeated prefix.
- [ ] Capture the percentage of requests that can wait up to 24 hours.
- [ ] Validate required values, numeric ranges, percentages, and impossible combinations.
- [ ] Provide sensible explanations and examples for token counts and percentages.
- [ ] Persist form state across page reloads.
- [ ] Allow users to edit, duplicate, and remove workload lines.
- [ ] Test persistence, restoration, validation, and multiple-line calculations.

## 4. Plain-English AI intake — required MVP feature 2

- [ ] Create a natural-language workload description input.
- [ ] Write the complete Gemini system and user prompts in `PROMPTS.md`.
- [ ] Define a strict structured JSON output schema.
- [ ] Ask Gemini to extract one or more workload lines from the user's description.
- [ ] Extract provider and model when identifiable.
- [ ] Extract monthly request volume.
- [ ] Extract average input and output tokens where provided or reasonably inferable.
- [ ] Extract task type and quality requirement.
- [ ] Extract repeated-prefix share when described.
- [ ] Extract the share of requests that can wait up to 24 hours when described.
- [ ] Represent missing or uncertain values explicitly; do not silently invent exact measurements.
- [ ] Mark every inferred value in the response.
- [ ] Validate Gemini output against the schema in application code before using it.
- [ ] Reject malformed JSON, unsupported providers/models, invalid numbers, and invalid percentages.
- [ ] Show extracted values to the user for review and editing before any cost calculation.
- [ ] Ensure no calculation runs on unreviewed AI output.
- [ ] Handle API errors, rate limits, timeouts, empty responses, and invalid structured output.
- [ ] Fall back to the manual workload form with a clear, helpful message whenever AI intake fails.
- [ ] Ensure the entire product remains usable with AI turned off.
- [ ] Keep Gemini calls on the server or serverless function only.
- [ ] Store the Gemini API key only in deployment environment variables and local untracked environment files.
- [ ] Apply request-size limits, IP rate limiting, and a hard daily spend cap to the LLM endpoint.
- [ ] Enforce the assignment's maximum possible visitor-driven LLM spend of **$5 per day** on the key.
- [ ] Define what happens when the daily cap is reached: stop AI requests, show a clear message, and keep manual entry available.
- [ ] Add automated tests for valid, malformed, incomplete, and schema-invalid LLM output.
- [ ] Document prompt decisions, failed prompt attempts, and output validation in `PROMPTS.md`.

## 5. Pricing research and model quality evidence

- [ ] Research official pricing pages for every included provider and model.
- [ ] Record input-token prices and output-token prices with the correct units.
- [ ] Record prompt-cache write and read prices wherever the provider supports caching.
- [ ] Record batch pricing and eligibility rules wherever the provider supports batch processing.
- [ ] Record pricing units, minimums, conditions, and exceptions; do not assume all providers price features identically.
- [ ] Add the official pricing URL for every price used by the engine.
- [ ] Record the date each price was checked.
- [ ] Put all pricing evidence in `PRICING_SOURCES.md`.
- [ ] Create quality tiers by task type in `MODEL_TIERS.md`.
- [ ] Define what frontier, mid-tier, and small/low-cost mean for each relevant task type.
- [ ] Back every model-tier placement with a public benchmark, leaderboard, or provider documentation link.
- [ ] Explain judgment calls and limitations in the tier assignments.
- [ ] Do not claim a model is better without evidence.
- [ ] Re-check all model availability, prices, benchmark references, and source links before submission.

## 6. Deterministic cost engine — required MVP feature 3

### Core cost calculations

- [x] Implement cost calculations in ordinary application code, not with Gemini. (Initial input/output token baseline calculator added; optimization formulas remain pending.)
- [ ] Calculate current monthly input-token cost for every workload line.
- [ ] Calculate current monthly output-token cost for every workload line.
- [ ] Calculate current monthly total per workload line.
- [ ] Calculate total current monthly spend across all lines.
- [ ] Calculate annualized current spend.
- [ ] Use the correct provider-specific pricing units and currency.
- [ ] Handle zero, missing, invalid, and unusually large workload values safely.
- [ ] Keep calculation functions independent from UI components and API handlers.
- [ ] Use typed inputs and outputs for the cost engine.

### Optimization levers

- [ ] Implement model downgrade recommendations using task-specific quality tiers and the user's quality requirement.
- [ ] Select the cheapest eligible models that meet the stated quality requirement.
- [ ] Show a reason for each recommendation and its evidence source.
- [ ] Implement prompt-caching savings using each provider's real cache write/read pricing and the repeated-prefix share.
- [ ] Implement batch-pricing savings only for the eligible share of requests that can wait up to 24 hours.
- [ ] Implement routing savings for a portion of easy requests sent to a small model while the rest stay on the current/recommended model.
- [ ] State the assumed routing split and explain why that split was selected.
- [ ] Implement Meterline committed-capacity savings using the assignment's assumed flat 20% discount off list price.
- [ ] Clearly label the 20% committed-capacity discount as an assignment assumption, not a guaranteed market offer.
- [ ] Define and document the order in which optimization levers are applied.
- [ ] Prevent double-counting when levers interact.
- [ ] Do not calculate caching savings on a model that has already been replaced by a downgrade recommendation.
- [ ] Ensure each lever is applied only to the remaining eligible spend/traffic after earlier levers.
- [ ] Keep intermediate values so the results can explain how each saving was derived.
- [ ] Calculate optimized monthly spend and monthly savings.
- [ ] Calculate annual savings from the final optimized monthly result.
- [ ] Handle cases where no eligible cheaper model exists.
- [ ] Handle cases where caching or batch pricing is unavailable for a provider/model.
- [ ] Handle already-efficient workloads without inventing savings.
- [ ] Add unit tests for each cost formula and each optimization lever.
- [ ] Add a test proving that interacting levers are not double-counted.
- [ ] Add tests for edge cases, rounding, zero traffic, and multiple workload lines.
- [ ] Document formulas, assumptions, and lever order in `ARCHITECTURE.md` or a dedicated cost-engine section.

## 7. Results page — required MVP feature 4

- [ ] Display current monthly spend prominently.
- [ ] Display optimized monthly spend prominently.
- [ ] Display annual savings prominently.
- [ ] Display monthly savings and savings percentage with clear labels.
- [ ] Show a per-line breakdown: current model and cost → recommended change → estimated savings.
- [ ] Add a one-sentence reason for each recommendation.
- [ ] Show the top three model options for each workload line.
- [ ] Compare each option's price, quality tier, and trade-off.
- [ ] Show how much each lever contributes: downgrade, caching, batch, and routing.
- [ ] Make the chart values match the deterministic cost-engine output.
- [ ] Explain assumptions and mark estimates clearly.
- [ ] If savings exceed **$1,000/month**, prominently surface Meterline as a way to capture more savings.
- [ ] If savings are below **$50/month**, or the setup is already efficient, say so honestly.
- [ ] For low-savings or already-efficient users, offer a “tell me when prices drop for my stack” signup.
- [ ] Ensure the results page is visually polished and share/screenshot friendly.
- [ ] Test results for single-line, multi-line, high-savings, low-savings, and no-savings cases.

## 8. Lead capture, storage, email, and abuse protection — required MVP feature 5

### Database and report storage

- [ ] Select and configure a real backend database from the assignment's allowed choices.
- [ ] Design tables/collections for reports and leads.
- [ ] Store report workload inputs and calculation outputs needed to reproduce the report.
- [ ] Store a unique, unguessable public report identifier.
- [ ] Store lead email and optional company name, role, and monthly LLM spend band.
- [ ] Keep private lead/contact information separate from public report data.
- [ ] Validate and normalize email and optional fields on the server.
- [ ] Add database constraints and indexes for report lookup and lead management.
- [ ] Handle database errors without losing the user's visible result.
- [ ] Document data retention and deletion behavior in the FAQ or privacy explanation.

### Email capture and transactional email

- [ ] Show email capture only after the user has seen their results.
- [ ] Make company name, role, and monthly spend band optional.
- [ ] Store the lead in the real backend.
- [ ] Send a transactional email containing the saved report link.
- [ ] Use a verified sender/domain if required by the selected provider.
- [ ] Handle email-provider failures and avoid falsely telling users an email was sent.
- [ ] Prevent duplicate or abusive submissions.
- [ ] Keep email credentials in server-side environment variables.
- [ ] Document provider quotas and fallback behavior.

### Abuse protection

- [ ] Add IP-based rate limiting to the lead form.
- [ ] Add IP-based rate limiting to the LLM endpoint.
- [ ] Enforce a maximum input length for AI workload descriptions.
- [ ] Enforce the hard daily LLM spend cap of **$5 maximum**.
- [ ] Stop AI calls when the daily cap is reached.
- [ ] Add safe error responses that do not reveal secrets or internal stack traces.
- [ ] Validate all user input on the server, even if the frontend already validates it.
- [ ] Document the abuse controls and what happens when a limit is reached.

## 9. Shareable result URL and social previews — required MVP feature 6

- [ ] Generate a unique public URL for every saved report.
- [ ] Make the public report page accessible without login.
- [ ] Exclude email from the public report response and page.
- [ ] Exclude company name and other private contact details from the public report response and page.
- [ ] Show models, workload volumes, and savings on the public report.
- [ ] Generate a dynamic Open Graph image containing the savings figure.
- [ ] Add Open Graph title, description, image, and canonical URL metadata.
- [ ] Add Twitter/X card metadata.
- [ ] Ensure metadata is generated server-side or through a compatible rendering path so link unfurlers can read it.
- [ ] Test public links in social preview/debugging tools where available.
- [ ] Verify that private lead data cannot be retrieved through public report endpoints.
- [ ] Handle missing, deleted, or invalid report IDs gracefully.

## 10. Testing and quality assurance

- [x] Configure the test runner and test scripts.
- [ ] Write at least five cost-engine tests.
- [ ] Include a cost-engine test that proves optimization levers are not double-counted.
- [ ] Write at least two tests for LLM output validation.
- [ ] Add at least one additional automated test so the suite contains at least eight tests.
- [ ] List every automated test, its file, coverage purpose, and run command in `TESTS.md`.
- [ ] Test manual workload entry without any Gemini key configured.
- [ ] Test Gemini success, timeout, API failure, malformed output, and quota/cap behavior.
- [ ] Test workload persistence across reloads.
- [ ] Test report creation, public URL retrieval, and private-field exclusion.
- [ ] Test lead validation, rate limiting, and email failure behavior.
- [ ] Test mobile layout and keyboard navigation.
- [ ] Run lint successfully.
- [ ] Run TypeScript type-check successfully.
- [ ] Run the complete automated test suite successfully.
- [ ] Fix console errors, broken links, and obvious accessibility issues.
- [ ] Verify Lighthouse mobile Performance is at least 85.
- [ ] Verify Lighthouse mobile Accessibility is at least 90.
- [ ] Verify Lighthouse mobile Best Practices is at least 90.
- [ ] Save evidence of Lighthouse results for project documentation.

## 11. CI and engineering practices

- [x] Add `.github/workflows/ci.yml` at the exact required path.
- [ ] Configure CI to run lint on every push to `main`.
- [ ] Configure CI to run type-check on every push to `main`.
- [ ] Configure CI to run tests on every push to `main`.
- [ ] Ensure the workflow uses supported actions and a reproducible runtime setup.
- [ ] Confirm the latest commit has green GitHub Actions checks.
- [ ] Keep secrets out of source code, commits, logs, screenshots, and client bundles.
- [x] Add environment-variable documentation to `README.md`.
- [ ] Keep code modular, typed, readable, and testable.
- [ ] Use meaningful Conventional Commit messages such as `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, and `chore:`.
- [ ] Make meaningful commits across at least five distinct calendar days within the assignment's submission window.
- [ ] Avoid empty or misleading commits and messages such as `update`, `wip`, or fabricated progress.
- [ ] Keep `BUILD_LOG.md` consistent with the actual Git history.

## 12. Required engineering documentation

### README.md

- [ ] Add a 2–3 sentence explanation of what was built and who it is for.
- [ ] Add at least three genuine screenshots.
- [ ] Add the actual demo video link.
- [ ] Document installation and local setup.
- [ ] Document how to run the project locally.
- [ ] Document deployment steps.
- [ ] Document all required environment variables without including their secret values.
- [ ] Add a Decisions section with five real trade-offs and reasons.
- [ ] Add the working deployed URL.

### ARCHITECTURE.md

- [ ] Add a Mermaid or ASCII system diagram.
- [ ] Explain data flow from plain-English input to final report.
- [ ] Explain why the selected stack was chosen.
- [ ] Explain how LLM cost and latency are bounded.
- [ ] Explain the $5/day maximum spend protection.
- [ ] Explain deterministic calculations and optimization-lever order.
- [ ] Explain public/private report data separation.
- [ ] Explain what would change to handle 10,000 reports per day.

### BUILD_LOG.md

- [ ] Add one honest entry for each of the six assignment days.
- [ ] Use the exact heading format: `## Day N — YYYY-MM-DD`.
- [ ] Include `**Hours worked:**` in every entry.
- [ ] Include `**Shipped today:**` in every entry.
- [ ] Include `**Learned:**` in every entry.
- [ ] Include `**Stuck on:**` in every entry.
- [ ] Include `**Tomorrow:**` in every entry.
- [ ] If no work was done on a day, record `Hours worked: 0` and the honest reason.
- [ ] Ensure entries match actual commits and work; do not backfill fictional progress.

### RETRO.md

- [ ] Answer the hardest bug and how it was found: suspicion, attempts, and resolution.
- [ ] Answer one decision reversed during the project and what changed the decision.
- [ ] Show how the intake prompt evolved, including an input that broke an early version and the fix.
- [ ] Explain which AI coding tools were used, what they were used for, what was not trusted, and one real mistake caught.
- [ ] Provide honest self-ratings from 1–10 for discipline, code quality, design sense, problem-solving, and product thinking, with one sentence of reasoning each.
- [ ] Keep each of the five answers within the assignment's 150–400 word range.

### TESTS.md

- [ ] List every automated test.
- [ ] Include the test file name for each test.
- [ ] Explain what each test covers.
- [ ] Explain how to run the tests.
- [ ] Confirm the suite includes at least eight tests, including the required cost-engine and LLM-validation coverage.

### PRICING_SOURCES.md

- [ ] Add a section for every included provider.
- [ ] List every model price used by the engine.
- [ ] Include input and output price per one million tokens.
- [ ] Include prompt-cache write/read prices where applicable.
- [ ] Include the official pricing URL for every price.
- [ ] Include the date each price was checked.
- [ ] Keep the document synchronized with the actual pricing dataset.

### MODEL_TIERS.md

- [ ] Document quality tiers per task type.
- [ ] Include a public benchmark, leaderboard, or provider documentation source for every model placement.
- [ ] Explain judgment calls and known limitations.
- [ ] Ensure recommendations in the app agree with this document.

### PROMPTS.md

- [ ] Include the full system prompt.
- [ ] Include the full user prompt/template.
- [ ] Include the output JSON schema.
- [ ] Explain why the prompts are structured this way.
- [ ] Record prompt approaches that failed and why.
- [ ] Ensure the deployed prompt matches the documented prompt.

## 13. Required entrepreneurial documentation

### GTM.md

- [ ] Write 300–700 words.
- [ ] Define the exact target user by job title and company stage; avoid broad labels such as “AI startups”.
- [ ] Describe the moment the user needs the tool and what they search for.
- [ ] Name specific online communities, newsletters, Discord servers, or X lists where target users spend time.
- [ ] Explain concretely how to get the first 100 users without paid budget.
- [ ] Identify one distribution channel only Meterline could use.
- [ ] Define realistic week-one success numbers.
- [ ] Keep claims and assumptions distinguishable.

### UNIT_ECONOMICS.md

- [ ] Write 300–700 words.
- [ ] Estimate what a converted customer is worth to Meterline.
- [ ] State assumptions about gross margin and contract size.
- [ ] Calculate customer acquisition cost for each channel in the GTM plan.
- [ ] Show required conversion rates from report → call booked → paying customer.
- [ ] Explain what must be true for this tool to drive $1M ARR in 18 months.
- [ ] Show the arithmetic and label estimates as assumptions.

### CUSTOMER_CONVERSATIONS.md

- [ ] Conduct a real 10–15 minute conversation with a person who pays for LLM APIs.
- [ ] Conduct a second real conversation with a person who pays for LLM APIs.
- [ ] Conduct a third real conversation with a person who pays for LLM APIs.
- [ ] For each conversation, record name or initials, role, company stage, and approximate monthly LLM spend.
- [ ] Record at least three direct quotes from each person.
- [ ] Record the most surprising thing each person said.
- [ ] Explain what each conversation changed in the product.
- [ ] Keep each conversation note within the assignment's 150–300 word range.
- [ ] Use only real conversations and accurate quotes; never invent interviews or participant details.

### LANDING_COPY.md

- [ ] Add a hero headline of 10 words or fewer.
- [ ] Add a subheadline of 25 words or fewer.
- [ ] Add primary CTA copy.
- [ ] Add a social-proof block and label it as mocked if it is not real.
- [ ] Add five real FAQ questions.
- [ ] Include “Is my data stored?” in the FAQ.
- [ ] Include “How accurate is this?” in the FAQ.
- [ ] Ensure copy matches the actual product behavior and privacy practices.

### METRICS.md

- [ ] Write 200–500 words.
- [ ] Define the North Star metric and explain why it fits a lead-generation tool used occasionally.
- [ ] Define three input metrics that drive the North Star metric.
- [ ] Explain what product events would be instrumented first.
- [ ] Define the metric threshold that would cause a change in direction.
- [ ] Do not use daily active users as the North Star metric.

## 14. Optional bonus features — only after all MVP requirements work

- [ ] Live spot-check: accept one real prompt and compare the current model's answer with the recommended model's answer.
- [ ] Strictly cap live spot-check usage and cost.
- [ ] Usage import: accept a usage CSV exported from the OpenAI or Anthropic console.
- [ ] Map imported CSV data into workload form fields and validate it.
- [ ] Price-change alerts: re-run saved reports when provider prices change.
- [ ] Email users when their estimated savings materially change.
- [ ] Embeddable widget using a script tag.
- [ ] Write a launch post or X thread announcing the tool.

## 15. Deployment and final verification

- [ ] Configure production environment variables in the hosting provider.
- [ ] Configure the production database and verify connectivity.
- [ ] Configure the Gemini API key as a server-only secret.
- [ ] Configure the transactional email provider's server-side credentials.
- [ ] Configure allowed origins, secure headers, and production error handling.
- [ ] Deploy the frontend and backend/serverless functions.
- [ ] Verify the deployed URL is public and reachable without authentication.
- [ ] Test the full user journey on the deployed site.
- [ ] Test manual mode with Gemini disabled or no key configured.
- [ ] Test Gemini intake through the deployed backend.
- [ ] Verify the $5/day LLM spend cap and rate limits.
- [ ] Verify email capture stores a lead in the real database.
- [ ] Verify the report email contains the correct public report URL.
- [ ] Verify public reports do not expose email or company name.
- [ ] Verify Open Graph and Twitter/X preview metadata and dynamic image.
- [ ] Verify all six MVP features on the live deployment.
- [ ] Verify Lighthouse mobile scores meet all assignment thresholds.
- [ ] Verify GitHub Actions checks are green on the latest commit.
- [ ] Verify all required files exist at the repository root with exact filenames.
- [ ] Verify README includes three or more genuine screenshots and the demo video link.
- [ ] Verify no secrets, private dependencies, or closed-source libraries are committed.
- [ ] Verify all prices and benchmark claims have traceable sources.
- [ ] Verify customer conversations are real and documented honestly.
- [ ] Verify build-log entries match actual work and Git history.
- [ ] Verify the public GitHub repository URL.
- [ ] Verify the live deployed URL in a logged-out/private browser session.
- [ ] Prepare the final Google Form submission with every required item.
- [ ] Submit only after every mandatory requirement is checked and verified.

---

## Definition of done

- [ ] All six MVP features work end to end.
- [ ] The application is deployed and publicly reachable.
- [ ] The manual workflow works without an LLM API key.
- [ ] Gemini intake is validated, bounded, and has a graceful manual fallback.
- [ ] Cost calculations are deterministic, sourced, tested, and do not double-count savings.
- [ ] Reports are shareable and public pages protect private lead data.
- [ ] Abuse protection enforces the assignment's $5/day LLM spend ceiling.
- [ ] All required engineering and entrepreneurial files are present and truthful.
- [ ] At least eight automated tests pass.
- [ ] CI passes on the latest commit.
- [ ] Lighthouse mobile thresholds are met.
- [ ] Git history, build log, screenshots, demo video, repository URL, and live URL are ready for submission.

## 16. Code-audit follow-ups — remaining work (deployment excluded)

> This section records the additional gaps found during the repository/source review on 2026-12-16. It supplements the requirement checklist above. Existing features are not marked complete merely because a route or UI exists: each item below must be verified against the acceptance condition. Deployment and production-host configuration remain in Section 15.

### A. Provider catalogue and pricing completeness

- [ ] Complete and verify the OpenAI catalogue against current official pricing; confirm every active model used by the app has correct input/output prices and identifiers.
- [ ] Add verified Anthropic model entries and official input/output pricing.
- [ ] Add verified Google Gemini model entries and official input/output pricing.
- [ ] Add verified Mistral model entries and official input/output pricing.
- [ ] Add verified DeepSeek model entries and official input/output pricing.
- [ ] Add at least one hosted open-weight model (for example, through Groq or Together) with verified pricing.
- [ ] Add provider-specific cache read/write and batch prices only where officially supported; encode eligibility rules accurately.
- [ ] Ensure every selectable provider has at least the required flagship, mid-tier, and small/low-cost options, or is clearly disabled with an explanation until its catalogue is complete.
- [ ] Synchronize the UI provider selector, pricing data, model identifiers, `PRICING_SOURCES.md`, and `MODEL_TIERS.md`.
- [ ] Add automated checks that every selectable model has a source, checked date, valid price units, and a supported provider.
- [ ] Add task-specific quality-tier evidence for recommendations; do not rely only on generic/heuristic tier labels.
- [ ] Recheck all source URLs and dates and document any unavailable or uncertain pricing rather than guessing.

### B. Workload form and input reliability

- [ ] Re-test the latest 0–100% input clamping and schema validation locally after pulling the latest commits.
- [ ] Verify percentage fields reject invalid API/server payloads as well as invalid browser input.
- [ ] Add a duplicate-workload action if it is not already available in the final UI.
- [ ] Verify workload form values survive a page reload and restore correctly; implement persistence if missing.
- [ ] Verify add, edit, duplicate, remove, and multi-workload calculations together.
- [ ] Add clear examples/tooltips for token counts, repeated-prefix/cache share, and batch-eligible request share.
- [ ] Verify task type and quality requirement influence the recommendation rather than being merely collected.

### C. AI intake and spend controls

- [ ] Add `PROMPTS.md` with the exact deployed Gemini prompt, Claude fallback prompt (if distinct), schema, rationale, and real prompt failure/fix examples.
- [ ] Add tests for Gemini success, timeout, provider error, malformed JSON, incomplete output, schema-invalid output, and unsupported model/provider values.
- [ ] Add tests proving Claude Bedrock fallback is invoked under the intended Gemini failure conditions.
- [ ] Add tests for both AI providers unavailable and confirm manual entry remains usable.
- [ ] Add tests for daily budget exhaustion, maximum attempt count, and production fail-closed behavior when shared budget storage is unavailable.
- [ ] Verify budget reservation/error behavior and document that the configured budget is a conservative application guard, not a guarantee of actual provider billing.
- [ ] Make AI-intake UI copy provider-neutral when a fallback provider may have processed the request.
- [ ] Ensure missing/uncertain model values are visibly flagged and must be reviewed before calculation.

### D. Cost engine and optimization behavior

- [ ] Implement genuine request-level model routing for the eligible easy-request share; the current audit did not find routing logic in the optimization engine.
- [ ] Define and expose the assumed routing split, eligibility criteria, and reason for the split.
- [ ] Ensure routing is calculated from the remaining eligible traffic after model downgrade/cache/batch steps, with no overlap or double-counting.
- [ ] Make model recommendations task-specific and quality-constrained using documented evidence.
- [ ] Add tests for routing calculations, routing plus other levers, provider-specific cache/batch availability, and multi-workload aggregation.
- [ ] Document the exact calculation order and intermediate values for downgrade, caching, batch, routing, and the hypothetical 20% committed-capacity discount.
- [ ] Verify that the 20% Meterline discount is always labelled as an assignment assumption, not a guaranteed offer.
- [ ] Verify no-savings, zero-traffic, unsupported-feature, and already-efficient cases never show fabricated savings.

### E. Results and conversion experience

- [ ] Add a savings-attribution chart for model downgrade, caching, batch, and routing using the exact deterministic engine outputs.
- [ ] Ensure top model options show meaningful price, quality, and task-fit trade-offs, not price alone.
- [ ] Add/verify the honest low-savings or already-efficient state and the price-drop notification signup.
- [ ] Add/verify the Meterline CTA when estimated savings exceed $1,000/month.
- [ ] Replace the hard-coded hero/demo savings metric with a live calculation or label it unmistakably as illustrative demo data.
- [ ] Verify all result totals, percentages, annualized values, and chart segments match the cost engine for one and multiple workloads.
- [ ] Ensure every recommendation explains why it is eligible and identifies material assumptions.

### F. Lead capture, database, and email verification

- [ ] Test successful lead creation and report snapshot persistence in MongoDB.
- [ ] Test duplicate submissions and verify they do not cause unintended duplicate emails or records.
- [ ] Test the configured lead rate limit (including the five-submissions-per-hour behavior, if that remains the implementation rule).
- [ ] Test honeypot handling and verify spam submissions are safely rejected/ignored.
- [ ] Test Resend success and failure paths; never show a success message when email delivery could not be initiated.
- [ ] Verify saved report links are generated from the configured application base URL, not localhost.
- [ ] Document what personal data is stored, why it is stored, retention duration, and how a user can request deletion.
- [ ] Confirm the chosen MongoDB implementation satisfies the assignment's permitted database requirement; if the assignment strictly requires a different database, document the deviation or migrate before submission.

### G. Public report and social metadata verification

- [ ] Verify the public report response and rendered page exclude email, company name, and all other private lead fields.
- [ ] Verify invalid or unknown report IDs return a proper not-found response.
- [ ] Verify public report access works in a logged-out/incognito session.
- [ ] Verify the report's Open Graph image actually renders the correct report-specific savings figure; reconcile the generic report image route with any separate report-OG API route.
- [ ] Verify Open Graph and Twitter/X metadata and image using an external preview/debugger or equivalent crawler test.
- [ ] Confirm public report URLs are treated as bearer links and clearly explain that anyone with the URL can view the report; `noindex` is not access control.

### H. Documentation and submission evidence still to create/complete

- [ ] Create `ARCHITECTURE.md` with the real system diagram, data flow, security/budget boundaries, deterministic engine, and scaling trade-offs.
- [ ] Create `BUILD_LOG.md` using only actual work dates, hours, shipped work, lessons, blockers, and next steps; reconcile every entry with Git history.
- [ ] Create `RETRO.md` with truthful project-specific answers and actual examples.
- [ ] Create `TESTS.md` mapping every automated test to its file and purpose, including the actual commands and latest results.
- [ ] Complete `PROMPTS.md` as specified above.
- [ ] Create `GTM.md` with a specific target user, channels, first-100-user plan, and clearly labelled assumptions.
- [ ] Create `UNIT_ECONOMICS.md` with transparent assumptions and checked arithmetic.
- [ ] Create `CUSTOMER_CONVERSATIONS.md` only after conducting three real interviews; never fabricate names, quotes, spend, or outcomes.
- [ ] Create `LANDING_COPY.md` and ensure its copy matches the actual product.
- [ ] Create `METRICS.md` with the North Star metric, three input metrics, initial events, and a decision threshold.
- [ ] Complete `README.md` with at least three genuine screenshots, actual demo video, setup/run instructions, environment-variable names, five real technical decisions, and the real demo URL when available.
- [ ] Complete `PRICING_SOURCES.md` and `MODEL_TIERS.md` after catalogue and evidence work; keep them synchronized with the app.
- [ ] Confirm every required document exists at the exact expected path and filename.

### I. Quality checks to run before calling the non-deployment work complete

- [ ] Pull the latest `main` changes and run `npm run typecheck`.
- [ ] Run `npm test` and record the actual passing test count and any warnings.
- [ ] Run `npm run lint`.
- [ ] Run `npm run build`.
- [ ] Verify the latest GitHub Actions workflow is green; a workflow file existing is not proof that CI passed.
- [ ] Test manual mode without AI credentials.
- [ ] Test the complete local journey: workload entry → calculation → lead save → email → public report.
- [ ] Test single-workload, multi-workload, high-savings, low-savings, and no-savings scenarios.
- [ ] Test keyboard navigation, labels, focus visibility, contrast, mobile layout, and browser console/network errors.
- [ ] Run Lighthouse mobile checks and record evidence for Performance >=85, Accessibility >=90, and Best Practices >=90.
- [ ] Confirm the repository visibility and reviewer access match the assignment's submission requirement.
- [ ] Verify the required meaningful-commit history using actual Git history; do not create artificial commits to satisfy a calendar-day requirement.

