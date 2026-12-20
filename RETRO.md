# Retrospective — Meterwise

Developer review required. The following four draft responses are reconstructed from documented project events, source code, commits and terminal outputs. Confirm that they reflect your actual experience and contribution before submitting. The fifth answer contains explicitly labeled AI-assisted suggested ratings for your review; it is not an independently supplied self-assessment.

## 1. The hardest bug and how it was found

The most difficult operational issue was email delivery after the application was deployed. Saving a report worked and generated a usable public link, but the UI honestly showed that the confirmation email had not been sent. Initially the integration used Resend. Its HTTP 403 and dashboard warning identified the test-domain restriction: the default sender could not deliver to arbitrary recipients. The project then adopted Brevo, but the live service returned HTTP 401. A generic application message was insufficient to distinguish a malformed key from account authorization.

The investigation separated the email provider from the report-saving code. PowerShell requests first returned "Key not found" and later an invalid control-character error, establishing that manually pasted headers could be misleading. A small root-level diagnostic then loaded the existing backend environment, checked key length without printing the key, called the Brevo account API and attempted a single self-addressed message only after successful authentication. The actual account response identified an unrecognized source IP. That shifted the fix from uncertain code changes to provider-side authorization for the local network and the Render service's outbound ranges. The developer reported completing sender verification.

The main engineering takeaway is that application status and provider delivery are separate. The report is saved transactionally before email is attempted, so an integration failure does not destroy the user's result. The Brevo unit tests cover payload/authentication configuration and rejection behavior; live inbox delivery still needs a fresh deployed report test. I would also add safe error categories and operational logging rather than repeatedly guessing from a generic HTTP status.

## 2. A decision reversed during the week

The implementation started as a Next.js application with backend logic and UI in one project, and an earlier lead-storage prototype used MongoDB. While reviewing the assignment and local deployment, the project was moved to Neon PostgreSQL for report and lead persistence, then separated into React/Vite on the frontend and Node/Express on the backend. The document permitted React and Neon; it did not require MERN or Next.js. The React/Express split therefore supported the developer's familiar deployment workflow without giving up the allowed database.

The change was not simply a technology preference. Public reports and private leads have a relationship that benefits from SQL foreign keys, a transaction encompassing both inserts, and a uniqueness constraint for duplicate submissions. Separate hosting makes it possible to serve the static calculator without database or AI credentials, while keeping API configuration and secrets with the backend. The developer could run and deploy each folder independently, which was explicitly requested.

There were costs to the reversal: shared types and pricing code could drift; CORS required careful configuration; and the SPA needed a Netlify edge function for crawler-readable report previews. The code responds to those costs with parity checks in CI and explicit public frontend/API origins. I would not choose this split automatically for every product: a single framework can simplify routing and metadata. In this project's context, the independent deployment and database fit outweighed the additional setup. I would retain the original technical documentation during future migrations, rather than cleaning it away and reconstructing mandatory assignment files later.

## 3. How the intake prompt evolved

The initial plain-English intake made the form easier to use, but a provider's training knowledge and its preferred model names were not reliable sources for the current pricing catalogue. One actual input in development described a customer-support chatbot with 100,000 requests per month, a 40% repeated prefix, 25% batch eligibility, and the stated model GPT-5.4. The extracted result warned that the model ID could not be verified and the calculator paused with an unknown-model or empty-string validation error. A model can be listed in the application's catalogue and still be rejected if the LLM returns a display label instead of an exact identifier.

The prompt was revised to ask the model to preserve explicitly stated model text, use a local list of recognized names and IDs, and never substitute a model when the user omitted it. Code now resolves known aliases against that same catalogue. Unknown values remain for review. The extraction also tracks inferred fields, marks missing numerical values rather than silently inventing them, and validates a strict response with Zod. This turns the language model into a form-filling assistant rather than a pricing authority.

The fix is supported by the model-normalization regression and the intake tests in TESTS.md. There is a remaining limitation: the provider-facing schema constant is not passed as Gemini's responseSchema; the implementation requests JSON and validates it afterward. Also, valid extracted fields can update the live snapshot before the user explicitly reviews them. I would make that review gate explicit and measure extraction success on varied, incomplete and adversarial descriptions before declaring the AI feature fully reliable.

## 4. Use of AI coding tools

ChatGPT was used throughout the project for implementation assistance, documentation, debugging guidance, test planning and repository updates. The workflow was iterative: the developer ran local install, type-check, lint, test and build commands, configured the environment, tested the deployed interface and returned actual error logs. AI-assisted code and explanations were checked against executable tests, provider documentation and observed deployment behavior. Because LLM pricing and availability change, an AI-generated model name or a plausible rate is not evidence by itself.

One useful example was the email debugging sequence. Earlier suggestions focused on formatting the sender and replacing the API key, but the actual direct diagnostic revealed an unrecognized source IP. The lesson is to seek independent evidence rather than treat an AI-generated diagnosis as confirmation. Another example emerged during the documentation audit: the current Mistral pricing table did not list cached-input rates for the three selected Ministral variants, although the code contains such values. The discrepancy is documented instead of inventing a supporting source or claiming the rates were verified.

I would use AI for scaffolding, understanding unfamiliar services and generating test cases, but would not delegate approval of model quality, pricing accuracy, production secrets, personal experience or user research to it. Real interviews and exact hours cannot be synthesized from repository activity. The same standard applies to Lighthouse scores and deployment health: report measurements only after they exist. A useful next step would be to request smaller changes, review the diffs and use CI/test evidence before merging; this also makes individual contributions easier to explain in an interview.

## 5. Suggested self-assessment — review before submission

These ratings are an AI-assisted assessment of the observable project, requested by the developer; they are not independently supplied personal ratings. The developer should review and adopt or change them before representing them as a self-assessment.

| Dimension | Suggested score (1–10) | Rationale |
| --- | ---: | --- |
| Discipline | 8 | The developer reports working approximately four hours daily from December 15 to 20; Git shows work committed on five distinct dates within that window. |
| Code quality | 8 | Strong typed deterministic calculation, validation and 139 passing tests, but provider-specific pricing and review-gate gaps remain. |
| Design sense | 8 | The application has a coherent visual identity, responsive calculator and live cost snapshot; measured mobile accessibility/performance remain outstanding. |
| Problem-solving | 9 | The implementation survived a stack migration, model alias errors, report URL correction and a multi-stage email authentication issue. |
| Product thinking | 7 | The calculator connects useful cost estimates to optional follow-up and sharing, but actual customer validation and conversion data are missing. |

The strongest evidence is the working end-to-end calculator and the persistence/report flow, supported by regression tests rather than only a polished screenshot. The strongest improvement area is validation outside the repository. A more mature product would have reliable current pricing evidence, real customer conversations, measured funnel conversion, accessibility checks, and tested delivery in the deployed environment. The next iteration should prioritize those verifications before adding any more optimization levers. Scores should be updated if the developer's own experience differs from this summary.
