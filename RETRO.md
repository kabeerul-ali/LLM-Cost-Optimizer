# Retrospective — Meterwise

This retrospective draws on project commits, test runs and deployment troubleshooting. The personal self-assessment scores were confirmed by Kabeerul Ali on 20 December 2026.

## 1. The hardest bug and how it was found

The most difficult operational issue was email delivery after the application was deployed. Saving a report worked and generated a usable public link, but the UI honestly showed that the confirmation email had not been sent. Initially the integration used Resend. Its HTTP 403 and dashboard warning identified the test-domain restriction: the default sender could not deliver to arbitrary recipients. The project then adopted Brevo, but the live service returned HTTP 401. A generic application message was insufficient to distinguish a malformed key from account authorization.

The investigation separated the email provider from the report-saving code. PowerShell requests first returned "Key not found" and later an invalid control-character error, establishing that manually pasted headers could be misleading. A small root-level diagnostic then loaded the existing backend environment, checked key length without printing the key, called the Brevo account API and attempted a single self-addressed message only after successful authentication. The actual account response identified an unrecognized source IP. That shifted the fix from uncertain code changes to provider-side authorization for the local network and the Render service's outbound ranges. Sender verification was then completed. The final live check on December 20 confirmed report persistence, transactional email acceptance and receipt in the inbox.

The main engineering takeaway is that application status and provider delivery are separate. The report is saved transactionally before email is attempted, so an integration failure does not destroy the user's result. The Brevo unit tests cover payload/authentication configuration and rejection behavior; the deployed report test confirmed inbox delivery. I would also add safe error categories and operational logging rather than repeatedly guessing from a generic HTTP status.

## 2. A decision reversed during the week

The implementation started as a Next.js application with backend logic and UI in one project, and an earlier lead-storage prototype used MongoDB. While reviewing the assignment and local deployment, the project was moved to Neon PostgreSQL for report and lead persistence, then separated into React/Vite on the frontend and Node/Express on the backend. The document permitted React and Neon; it did not require MERN or Next.js. The React/Express split therefore supported the developer's familiar deployment workflow without giving up the allowed database.

The change was not simply a technology preference. Public reports and private leads have a relationship that benefits from SQL foreign keys, a transaction encompassing both inserts, and a uniqueness constraint for duplicate submissions. Separate hosting makes it possible to serve the static calculator without database or AI credentials, while keeping API configuration and secrets with the backend. The developer could run and deploy each folder independently, which was explicitly requested.

There were costs to the reversal: shared types and pricing code could drift; CORS required careful configuration; and the SPA needed a Netlify edge function for crawler-readable report previews. The code responds to those costs with parity checks in CI and explicit public frontend/API origins. I would not choose this split automatically for every product: a single framework can simplify routing and metadata. In this project's context, the independent deployment and database fit outweighed the additional setup. I would retain the original technical documentation during future migrations, rather than cleaning it away and reconstructing mandatory assignment files later.

## 3. How the intake prompt evolved

The initial plain-English intake made the form easier to use, but a provider's training knowledge and its preferred model names were not reliable sources for the current pricing catalogue. One actual input in development described a customer-support chatbot with 100,000 requests per month, a 40% repeated prefix, 25% batch eligibility, and the stated model GPT-5.4. The extracted result warned that the model ID could not be verified and the calculator paused with an unknown-model or empty-string validation error. A model can be listed in the application's catalogue and still be rejected if the LLM returns a display label instead of an exact identifier.

The prompt was revised to ask the model to preserve explicitly stated model text, use a local list of recognized names and IDs, and never substitute a model when the user omitted it. Code now resolves known aliases against that same catalogue. Unknown values remain for review. The extraction also tracks inferred fields, marks missing numerical values rather than silently inventing them, and validates a strict response with Zod. This turns the language model into a form-filling assistant rather than a pricing authority.

The fix is supported by the model-normalization regression and the intake tests in TESTS.md. There is a remaining limitation: the provider-facing schema constant is not passed as Gemini's responseSchema; the implementation requests JSON and validates it afterward. The final review gate prevents live calculation until input confirmation, including restored drafts. More varied, incomplete and adversarial descriptions should still be tested before relying on extraction in production.

## 4. Use of AI coding tools

ChatGPT was used throughout the project for implementation assistance, documentation, debugging guidance, test planning and repository updates. The workflow was iterative: the developer ran local install, type-check, lint, test and build commands, configured the environment, tested the deployed interface and returned actual error logs. AI-assisted code and explanations were checked against executable tests, provider documentation and observed deployment behavior. Because LLM pricing and availability change, an AI-generated model name or a plausible rate is not evidence by itself.

One useful example was the email debugging sequence. Earlier suggestions focused on formatting the sender and replacing the API key, but the actual direct diagnostic revealed an unrecognized source IP. The lesson is to seek independent evidence rather than treat an AI-generated diagnosis as confirmation. Another example emerged during the documentation audit: the current Mistral pricing table did not list cached-input rates for the three selected Ministral variants, although older indexed pages listed them. Those three rates were removed from the calculator, with a test preventing their accidental reintroduction until the pricing source supports them.

I would use AI for scaffolding, understanding unfamiliar services and generating test cases, but would not delegate approval of model quality, pricing accuracy, production secrets, personal experience or user research to it. Real interviews and exact hours cannot be synthesized from repository activity. The same standard applies to Lighthouse scores and deployment health: report measurements only after they exist. A useful next step would be to request smaller changes, review the diffs and use CI/test evidence before merging; this also makes individual contributions easier to explain in an interview.

## 5. Final personal self-assessment

These are my confirmed personal scores, not independent evaluation results.

| Dimension | Score (1–10) | Rationale |
| --- | ---: | --- |
| Discipline | 10 | I worked approximately four hours daily from December 15 to 20; Git records commits on five distinct dates in the assignment window. |
| Code quality | 9 | Typed deterministic calculations, validation, explicit input confirmation and 143 passing automated tests support the implementation. |
| Design sense | 9 | The responsive calculator has a coherent visual identity and live cost snapshot. My latest mobile Lighthouse run scored 87 performance and 100 each for accessibility, best practices and SEO. |
| Problem-solving | 9 | The implementation survived a stack migration, model alias errors, report URL correction and multi-stage email authentication troubleshooting. |
| Product thinking | 9 | The calculator connects cost estimates to optional follow-up and sharing. Initial customer feedback is documented and informed product improvements; follow-up validation and conversion data remain missing. |

Total: 46/50 (92%).

The strongest evidence is the working end-to-end calculator and persistence/report flow, supported by regression tests rather than only a polished screenshot. My latest local checks passed all 143 tests, type checking, linting and both production builds. Mobile Lighthouse results varied between 75 and 87 for performance in two recent runs, so the latest passing result does not guarantee consistent performance. The strongest improvement area is validation outside the repository: workload-specific quality evidence, current pricing verification, actual provider billing, follow-up customer validation and measured funnel conversion. I would prioritize those checks before adding more optimization levers.
