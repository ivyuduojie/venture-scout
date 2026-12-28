# Verification record

**Date:** 2026-12-27 · **Release candidate:** 0.2.0

| Check | Observed result |
|---|---|
| TypeScript validation | Passed (`pnpm typecheck`) |
| Deterministic policy cases | 10/10 passed |
| Additional integrity/security checks | 10/10 passed |
| Next.js production build | Passed, including both pages and API route compilation |
| Browser acceptance smoke test | Passed in local Chromium using the production build |
| Desktop and 390 px mobile screenshot review | Passed after correcting the narrow-screen layout |
| Unconfigured live API smoke check | Both endpoints returned HTTP 503 before external calls |
| Demo network check | No requests to live API routes from demo workflow |

The browser test changed a startup name and confirmed the old score disappeared and the decision was disabled, checked the Hold gate, recorded an Advance in the fictional case and simulated handoff, exported an evidence pack, checked the Stop case, and opened the product case study. No live model, paid source service or external message was invoked.

Screenshots are from the tested local production build. Tests demonstrate screening-policy behavior and structural integrity, not model accuracy, production compliance, security certification or measured business outcomes.

## Reproduce

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm start --port 3035
```

In a separate terminal, run `python tests/browser-smoke.py` with Python Playwright and Chromium installed. If using a nondefault browser binary, set `CHROMIUM_PATH`. The script targets localhost and defaults to offline scenarios. See [evaluation plan](EVALUATION.md) for remaining live evaluation objectives.
