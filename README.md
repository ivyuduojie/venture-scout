# Venture Scout | Startup Research Workspace

**An independent AI-assisted startup diligence and decision-support portfolio prototype.**

[Try the app](https://venture-scout-seven.vercel.app/) · [Product case study](app/case-study/page.tsx) · [Evaluation plan](docs/EVALUATION.md) · [Verification record](docs/VALIDATION.md)

> Public demo mode uses fictional, predetermined data and works without an AI subscription or external research calls. This project is not an official bank product or a production vendor approval system.

## Product problem

Innovation and partnership analysts need a repeatable way to identify promising use cases, assess viability, identify evidence gaps and explain an initial screening decision. The hypothesis: structured evidence and human review can improve consistency while reducing the time spent preparing a preliminary assessment.

**Target users:** partnerships and innovation analysts, decision owners, and downstream procurement, risk and legal reviewers.

## Workflow

1. **Intake:** capture company profile, evidence and optional scouting focus.
2. **Use-case fit:** select a candidate business use case.
3. **Viability:** configure criteria and review rubric-based scores and confidence.
4. **Evidence and gaps:** distinguish source candidates from provided, claimed and inferred statements; review risks and gaps.
5. **Decision:** record Advance, Hold or Stop with a human rationale. A separate simulated review handoff is not real communication or formal approval.

### Offline demo

Select one of three fictional scenarios: **Hold** (fraud detection), **Advance** (operations), or **Stop** (payments). Follow all five stages. An Advance sample allows the simulated review handoff; Hold and Stop retain the case in initial screening. Editing the company, focus, criteria or sources invalidates outputs. Restore the demo or refresh a valid unchanged profile to continue. A new criterion in a sample is Unknown, never fabricated. Export the full current evidence pack as JSON or print the recorded decision. Nothing is automatically persisted.

## Screenshots

![Offline intake and screening readout](docs/screenshots/demo-intake.jpg)

![Evidence ledger](docs/screenshots/evidence-ledger.jpg)

![Human decision and simulated review](docs/screenshots/decision-handoff.jpg)

[Case study screenshot](docs/screenshots/case-study.jpg) · [Try the responsive live demo](https://venture-scout-seven.vercel.app/)

## Product design and ownership

Portfolio owner: **Ivy Uduojie**. The original prototype was scaffolded using v0; subsequent improvements use AI-assisted development and explicit product requirements. This project demonstrates business problem framing, product scoping, workflow design, risk-aware decision rules, validation and AI governance; it is not presented as entirely handwritten code.

**MVP scope:** preliminary assessment and simulated routing. **Out of scope:** formal risk assessment, contract approval, regulatory compliance certification, real notifications, PoC approval, live licensed databases and durable multi-user case storage.

## Screening rules (illustrative, not an institution's policy)

Criterion ratings span 0–5 (0 evidenced failure, 1 substantial deficiencies, 2 weak, 3 adequate with limitations, 4 strong, 5 excellent), or Unknown when evidence is insufficient. Weights are 0–5 (0 disables a criterion). Weighted score is a conservative floor against all included criterion weight; unknowns are excluded from the numerator only and tracked separately. Confidence coverage is the weight of medium/high-confidence, assessed criteria divided by all active weight. It is not independent verification.

* **Hold** if no assessable criteria, >20% unknown weight, <60% confidence coverage, high-severity risk or unresolved high-priority gap.
* Otherwise **Stop** for a score below 40/100.
* Otherwise **Advance** for score ≥70/100 and coverage ≥80%.
* Otherwise **Hold**.

A human records the outcome and rationale. Advance is blocked under the illustrative policy until current assessment conditions are satisfied and a use case is selected. A person may choose a more conservative Hold or Stop. A source candidate is a model-linked independent source, not a human-verified fact.

## Technology and architecture

Next.js/React/TypeScript · Tailwind CSS · Zod schemas · Vercel AI SDK/Gateway (private live mode only).

```mermaid
flowchart TD
 A[Startup intake] --> B[Offline sample or private live assessment]
 B --> C[Structured criteria and evidence checks]
 C --> D[Conservative scoring and screening policy]
 D --> E[Human screening decision]
 E --> F[Simulated downstream handoff]
 E --> G[Evidence pack export]
```

- `components/lens/`: workspace, five steps and decision readout
- `lib/scoring.ts`: deterministic weighted metrics and decision policy
- `lib/evaluation.ts`: structural validation of criterion coverage and source references
- `lib/demo.ts`: explicit fictional fixtures
- `lib/request-guard.ts`: private live key, limited request size, per-process rate limit and signed source references
- `app/api/`: opt-in live source gathering and model assessment

## Local development

Use Node 24 and the package-manager version in `package.json`.

```bash
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
pnpm test
pnpm build
```

Visit localhost:3000 in development. No environment configuration is needed for the offline demo. The public live URL may show the original release until an upgrade is merged and deployment succeeds.

## Private live mode and data handling

Only a private operator should configure `VENTURE_SCOUT_LIVE_KEY` (32+ characters) and the AI Gateway credentials described in `.env.example`. The key is sent over HTTPS in a request header, never persisted or placed in public environment variables. Without the key, live endpoints return an error before model or search calls. Authenticated requests are limited per process. For production use, add distributed rate limits, full authentication, secret management, monitoring and a gateway budget cap. Never submit confidential or personal data; live evidence is sent to the model provider. Arbitrary website fetching is disabled; public-source connectors use SEC and constrained news search. Server-issued source references are signed, startup-bound and expire after 24 hours. Structural validation is not factual verification.

## Evaluation and next iteration

The [evaluation plan](docs/EVALUATION.md) includes ten synthetic screening cases plus additional integrity and validation tests. The release candidate passed 20/20 automated checks, TypeScript validation, production build and the desktop/mobile browser smoke test. See the [verification record](docs/VALIDATION.md). CI is configured to run type checking, automated tests and a production build. Live answer accuracy, reviewer agreement, actual time savings and business outcomes remain unmeasured.

Next: human citation review, repeat-run AI quality measurements, persistent multi-user audit history, accessibility and mobile review, and validated workflow integrations. No claim of production readiness or measured business impact is made.
