# Brokerage AI Website Assistant — Product Spec & QA Study

Date: 2026-12-18

## 1. Baseline checkpoint

The agreed baseline is preserved in Git branch:

`backup/brokerage-ai-onboarding-baseline-2026-12-18`

Base commit: `73e94042e1e751bc869dbfbc1a56ee00b1bf802d`

This branch is a rollback reference. Do not rewrite or delete it while iterating on the product flow.

### Original agreed product direction

- Preserve the two entry choices exactly:
  - **Launch your site**
  - **Help me create my site**
- This is not a generic AI website designer and not an AI that asks the agent to define every design variable.
- It is the brokerage's AI assistant. It helps an agent create a website using the brokerage's existing branding, templates, data, inventory and available integrations.
- The onboarding is a short, guided conversation/interview, with a target of about five minutes for the initial setup when the required data is available. Five minutes is a product goal, not a guarantee.
- The assistant asks the agent's name, searches the brokerage agent directory, retrieves existing information when possible, and only asks for missing or ambiguous details.
- If the agent is found, the assistant can confirm the available profile and ask whether to reuse the existing photo or upload a new one.
- If the agent is not found, the assistant should explain that and collect the minimum required profile details. It must not pretend the lookup succeeded.
- The assistant explains that it will build the website using the brokerage's branding and that the agent can review and edit the result afterward.
- The agent chooses what listing inventory to show:
  - Brokerage/office listings.
  - Their own listings.
  - A custom filter.
- For a custom filter, ask for the market (for example Miami), relevant criteria/areas, and MLS ID as needed. Validate against actual available data. If no matching filter or MLS ID is found, explain the issue and ask for clarification; never fabricate a match.
- The assistant is configuring the agent's website and content sources, not interviewing the agent about colors, typography, layout preferences or visual design.
- The generated site should inherit brokerage branding and use the platform's supported templates/components.
- After generation, the agent reviews and edits the site.
- Technical domain, DNS, hosting, SSL, integrations, preflight checks and actual publishing belong to a later publishing phase, not the initial interview.
- Do not claim a domain is connected, DNS is valid, hosting is provisioned, SSL is active, an MLS filter exists, or a site is live unless the relevant integration has actually verified it.
- Preserve the animated setup experience as a meaningful representation of actual onboarding/generation work, not decorative fake progress.

## 2. Improved product definition

### Product positioning

**Brokerage AI Website Assistant** — a brokerage-aware assistant that configures and launches an agent website from brokerage identity, agent profile data and listing sources.

It is not a free-form website designer. It does not ask the agent to invent the design system. It orchestrates known data, asks targeted questions, configures supported website options, generates the first version and guides the agent through review and publishing.

### Entry choices

Keep the exact labels and make their difference understandable:

1. **Launch your site**
   - Fast path.
   - Reuse brokerage branding, agent directory data, default website structure and available inventory defaults.
   - Ask only essential missing questions.
   - Do not silently assume consequential choices such as listing source when the brokerage has no explicit default.
2. **Help me create my site**
   - Guided interview.
   - Same end result and same underlying configuration model.
   - More explanation, context and confirmation at each decision.
   - Still avoid unnecessary questions and design-variable interviews.

Both paths converge into the same agent/site configuration model, generation, review and publishing lifecycle. The choice changes the amount of guidance, not the capabilities or final product.

### Guided onboarding conversation

Suggested sequence, adaptive rather than a rigid questionnaire:

1. Welcome and explain the brokerage AI assistant's role and the approximate five-minute initial setup goal.
2. Ask for the agent's name.
3. Search the brokerage's agent directory.
4. If found:
   - Show a concise confirmation of the matching profile.
   - Reuse available profile details.
   - Ask whether to use the existing headshot or upload a replacement, if photo choice is supported.
   - Ask only about missing or outdated required fields.
5. If not found:
   - Clearly report that no matching agent record was found.
   - Ask for the minimum profile information required by the website.
   - Offer retry/search alternatives where supported.
6. Explain that brokerage branding will be inherited automatically. Do not ask for colors, fonts or design preferences.
7. Ask which listings the agent wants to display:
   - Brokerage/office inventory.
   - Agent's own listings.
   - Custom listing filter.
8. For custom filter:
   - Ask target market/area.
   - Ask relevant criteria only if needed.
   - Ask MLS ID or other brokerage-specific identifier when required.
   - Validate against the actual MLS/filter service.
   - If not found, show the failure and let the agent correct the input, select another source or continue only with a clearly disclosed alternative.
9. Summarize the configuration in plain language and ask for confirmation before generation.
10. Generate the website and move to review.

The assistant should use one question at a time when practical. It should not ask for data already retrieved from trusted brokerage sources. It should allow corrections without restarting the interview.

### Website generation

Generation should use:
- Brokerage brand configuration.
- Agent profile and approved contact data.
- Selected listing source/filter.
- Platform-supported page templates and components.
- Brokerage-approved content defaults and available assets.

The AI may compose or adapt copy within supported content fields, but it must not invent credentials, testimonials, awards, listing data, brokerage affiliations, contact details or integrations.

### Review and editing

After generation:
- Show the actual generated site preview.
- Support desktop, tablet and mobile preview.
- Let the agent edit content and supported settings through the assistant and/or existing editor controls.
- Keep the distinction between editing content/configuration and changing the brokerage's design system.
- Show what is inherited/locked by brokerage policy versus what the agent can edit.
- Preserve changes and allow the agent to return later.

### Domain, infrastructure and publishing

Treat this as a separate, later phase, not another onboarding interview step.

Suggested technical areas:
- Domain: connect an existing domain or choose an available platform subdomain.
- DNS: display required records, guide the user and verify propagation.
- Hosting: show the hosting provider/project and provisioning state.
- SSL/security: verify certificate issuance, HTTPS and redirect behavior.
- Integrations: IDX/MLS, CRM, forms/leads, analytics, maps, CAPTCHA and other supported services.
- Preflight: validate required pages, routes, content, forms, listing feed, responsive behavior, SEO basics, domain, DNS and SSL as applicable.
- Publish/deploy: require explicit confirmation, perform a real deployment, then verify the public URL.
- Post-publish: show live URL, deployment timestamp/status, warnings and rollback/version history if supported.

Do not display a green/success state based only on a user clicking a button. Each status must be backed by an actual provider/API check or be explicitly labelled as a demo/mock state.

### Animated setup experience

Restore/use the animated setup view as a functional progress experience:
- Conversation/interview status.
- Agent record lookup.
- Profile data retrieval.
- Listing source/filter validation.
- Site generation.
- Preview readiness.

Each animation/status should correspond to an actual operation and its real state. Provide clear waiting, success, warning, retry and failure states. Avoid fake percentage progress or timers that imply work has completed when it has not. The animation should not block access to collected answers or make the user lose progress.

## 3. Product principles and non-goals

### Principles
- Brokerage-first, not generic design-first.
- Data retrieval before asking questions.
- Ask only for missing, ambiguous or consequential information.
- Short guided interview; not a long form.
- One coherent configuration model behind both entry paths.
- Explicit confirmation for consequential choices and production publishing.
- Transparent handling of missing data and failed integrations.
- Recoverable progress and editable results.
- Separate initial website setup from technical deployment.

### Non-goals
- Asking agents to choose colors, typography, spacing or page layouts during onboarding.
- Making the agent manually configure every page.
- Pretending the AI has access to a brokerage directory, MLS, DNS provider or hosting provider when it does not.
- Treating a generated preview as a published website.
- Treating a fake progress animation as proof of completed backend work.

## 4. QA / CEO / CTO study prompt for Claude

Use the following prompt in Claude Code with the repository open. This is an assessment-only task. Do not modify code, files, branches, dependencies, configuration or deployment settings during this study.

---

You are acting simultaneously as:

1. **Principal QA / Product Quality Lead** — validate the end-to-end experience from a user's perspective and inspect implementation evidence.
2. **CEO / Product Strategist** — evaluate product clarity, user value, onboarding friction, differentiation, trust and business readiness.
3. **CTO / Principal Architect** — evaluate architecture, data contracts, integration boundaries, reliability, security, maintainability and production readiness.

You are reviewing the repository for the product described below. Be critical, evidence-based and non-sycophantic. Do not assume that a feature exists because the UI suggests it exists. Distinguish implemented, partially implemented, simulated/demo, mocked, unavailable and not implemented.

### Product context

This is a **Brokerage AI Website Assistant**, not a generic AI website designer.

The two entry options must remain exactly:

- **Launch your site**
- **Help me create my site**

The assistant belongs to the agent's brokerage. It helps configure an agent website using the brokerage's existing branding, templates, agent directory, profile data, listing inventory and available integrations.

It must not ask the agent to choose colors, fonts, visual styles or every design variable. The AI should retrieve known information first and ask only for missing, ambiguous or consequential information.

Expected onboarding:
1. Explain that the brokerage AI assistant will help create the agent's website using the brokerage brand and that the agent can edit it afterward. Target approximately five minutes for the initial setup when data is available; do not promise a guaranteed completion time.
2. Ask the agent's name and search the brokerage agent directory.
3. If found, retrieve available profile information and ask whether to reuse the existing photo or upload a new one, if supported.
4. If not found, clearly explain that no match was found and collect the minimum required information. Never fabricate a successful lookup.
5. Inherit brokerage branding automatically.
6. Ask what listings to show: brokerage/office inventory, agent's own listings, or a custom filter.
7. For a custom filter, ask for market/area, relevant criteria and MLS ID as needed; validate against real available data. If not found, explain and recover gracefully.
8. Summarize configuration and confirm before generating.
9. Generate the website using supported brokerage branding, templates, agent data and listing source.
10. Allow review/editing, responsive preview and later return.
11. In a separate publishing phase, handle domain, DNS, hosting, SSL, integrations, preflight and actual publishing.

The two entry paths should converge on the same underlying configuration model:
- Launch your site = fast path using known defaults and asking only essential missing questions.
- Help me create my site = more guided interview and explanations, but no unnecessary questions.
They differ in guidance, not in final capabilities.

The animated setup experience should represent real work (directory lookup, profile retrieval, listing validation, site generation). It must not use fake progress or imply completion from timers alone.

Publishing must be honest:
- No claim of connected domain without verification.
- No claim of valid DNS without a real check.
- No claim of provisioned hosting without provider confirmation.
- No claim of active SSL without certificate verification.
- No claim of MLS/filter success without actual lookup.
- No claim of live/published site without a real deployment and post-deploy verification.
- Explicit user confirmation before production publishing.

### Your assignment

Conduct a repository-wide product and technical assessment. First map the application architecture and identify the real entry points, UI states, state model, persistence, services, adapters, data sources, routes, generation flow, preview/editor and publishing-related code. Follow actual call paths rather than relying on filenames or UI labels.

Do not change code. Do not create commits. Do not deploy. Do not send external requests that mutate production systems. You may run existing tests, linters, type checks and local read-only checks if safe. If browser automation is available, use a local/dev environment and do not submit real publication actions.

### Required review areas

#### A. CEO / Product review
- Is the product positioning obvious within the first screen?
- Are the two entry options clear, distinct and correctly preserved?
- Does each path make sense to its intended user?
- Does the experience feel like a brokerage assistant or a generic AI site builder?
- Does it communicate that brokerage branding is inherited?
- Does it explain what the agent needs to provide and what the platform handles?
- Is the five-minute goal credible based on the actual flow and integrations?
- Are there unnecessary questions, repeated questions or premature decisions?
- Does the agent understand what will be generated and what they can edit?
- Are the boundaries between onboarding, generation, review and publishing clear?
- Identify conversion risks, trust risks, confusing language, unmet expectations and opportunities to simplify.
- Recommend what should be in the MVP versus later releases.

#### B. QA / End-to-end flow review
Test or trace these scenarios:
1. Launch your site; agent exists in directory; profile complete; existing photo reused.
2. Launch your site; agent exists but profile fields are missing.
3. Launch your site; agent does not exist.
4. Help me create my site; agent exists; user wants to upload a new photo.
5. User corrects their name or profile information after lookup.
6. User chooses brokerage inventory.
7. User chooses own listings.
8. User chooses a custom filter with a valid market and MLS ID.
9. Custom filter not found.
10. MLS lookup unavailable, times out or returns malformed data.
11. User changes listing source after initial selection.
12. User navigates backward, refreshes, closes and resumes.
13. Generation fails halfway through.
14. User edits generated content and previews desktop/tablet/mobile.
15. User has no custom domain and chooses a supported subdomain.
16. User connects an existing domain but DNS is not propagated.
17. DNS is misconfigured.
18. SSL is pending or fails.
19. Hosting provider is unavailable or provisioning fails.
20. Preflight finds missing required content or broken routes.
21. User cancels or declines publication.
22. Deployment fails.
23. Deployment reports success but public URL is not reachable.
24. User returns after publication and edits the site.

For each scenario state:
- Expected behavior.
- Actual implemented behavior, with file/function/component evidence.
- Result: PASS / PARTIAL / FAIL / NOT IMPLEMENTED / NOT TESTABLE.
- Severity and user/business impact.
- Reproduction steps if applicable.
- Suggested acceptance criterion.

Do not mark a scenario PASS merely because a screen exists. Verify the underlying state transition, persistence and service behavior.

#### C. CTO / Architecture review
Inspect:
- Entry routing and state transitions.
- Shared data model between both onboarding paths.
- Agent identity lookup contract and fallback behavior.
- Brokerage branding source of truth and override permissions.
- Listing source/filter/MLS contracts and validation.
- Image upload/storage behavior.
- Generation orchestration and error handling.
- Preview/editor separation from generated site output.
- Persistence, resume, idempotency and duplicate submissions.
- API boundaries, provider adapters and environment configuration.
- Domain/DNS/hosting/SSL/deployment abstractions.
- Status provenance: how does the UI know a state is actually verified?
- Security: auth, authorization, secrets, user input, uploads, HTML/content injection, tenant isolation and PII exposure.
- Observability: logs, correlation IDs, audit trail and actionable errors.
- Test coverage and maintainability.
- Accessibility, keyboard navigation and responsive behavior.

Identify any coupling that would make changing DNS, hosting, MLS or brokerage providers require rewriting the onboarding UI. Recommend provider-agnostic interfaces where justified, but do not over-engineer abstractions without a real current need.

#### D. UI / interaction review
Evaluate the current interface at desktop and mobile:
- Initial two-card entry screen.
- Guided conversation and question pacing.
- AI message states and loading/error states.
- Profile match and photo choice.
- Listing source choices and custom filter questions.
- Animated progress view.
- Generated website review and editor.
- Navigation between stages.
- Technical setup and publishing surfaces, if present.

Call out visual hierarchy, affordances, feedback, responsive problems, accessibility issues and any interaction that looks functional but is not.

#### E. Evidence and confidence
Every material finding must include:
- Exact file path.
- Function/component/class/API route or relevant line numbers where possible.
- What you observed.
- Why it matters.
- Confidence: high / medium / low.

Separate verified facts from assumptions. If you cannot run a scenario because the required backend credentials, provider integration or test data are absent, mark it NOT TESTABLE and specify exactly what is missing.

### Deliverables

Produce a detailed Markdown study with these sections:

1. Executive summary (one-page equivalent).
2. Product maturity assessment.
3. Current end-to-end flow map (as implemented).
4. Target end-to-end flow map (as recommended).
5. Two-entry-path comparison: Launch vs Help me create my site.
6. QA scenario matrix with statuses, evidence, severity and acceptance criteria.
7. CEO critique: positioning, value, friction, trust and conversion.
8. CTO critique: architecture, integration readiness, data integrity, security and scalability.
9. UX critique: conversation, animation, navigation, responsive and accessibility.
10. Critical defects / blockers (P0/P1/P2/P3).
11. Gaps between UI claims and actual implementation.
12. MVP recommendation and phased roadmap.
13. Proposed acceptance criteria for each lifecycle stage.
14. Test strategy and automation recommendations.
15. Open questions requiring product/business decisions.
16. Final verdict: Is this ready for a real brokerage agent to use? What must be fixed first?

Include:
- A Mermaid flowchart of the current implementation.
- A Mermaid flowchart of the recommended target flow.
- A table separating REAL / PARTIAL / MOCKED / NOT IMPLEMENTED functionality.
- A prioritized remediation backlog with effort estimates (S/M/L) and dependencies.

Be direct. Do not praise the project generically. Do not rewrite the product vision into a generic website builder. Do not recommend asking the agent to choose visual design variables. Do not implement changes during this assessment.

At the end, provide a concise list of the 10 highest-value manual or automated tests that should be run before the next product iteration.

---

## 5. Assessment guardrails

- The study prompt is intended for Claude Code with repository access.
- It asks for analysis and QA only, not implementation.
- The baseline branch above is the rollback reference.
- Any subsequent implementation should happen on a separate feature branch and should not overwrite the baseline.
