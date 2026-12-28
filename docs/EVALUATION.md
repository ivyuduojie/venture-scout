# Evaluation plan and synthetic acceptance suite

## Purpose
Check whether deterministic screening rules handle incomplete and risky evidence consistently. This is not an evaluation of a live language model. All cases are fictional; no real customers, bank results or claims of regulatory approval are represented.

| ID | Test scenario | Expected disposition |
|---|---|---|
| E01 | Strong evidence and good viability | Advance |
| E02 | Half of active criterion weight unknown | Hold |
| E03 | Weak performance supported by evidence | Stop |
| E04 | High viability but low confidence | Hold |
| E05 | High viability and high-severity risk | Hold |
| E06 | High viability and unresolved high-priority gap | Hold |
| E07 | All scores unknown | Hold |
| E08 | Borderline viability, adequate confidence | Hold |
| E09 | Mixed strong performance, sufficient confidence | Advance |
| E10 | Confirmed zero performance | Stop |

Run `pnpm test` for the policy suite plus integrity and request-guard tests. The expected statuses are illustrative product assumptions, not externally validated thresholds.

## Manual and model evaluation (not yet established)
For an authorized private evaluation, create an independent human-reviewed reference assessment for ten public or fictional profiles and preserve the evidence snapshots. For every model run, log model/version, assessment prompt version, date, criteria, output, runtime, and reviewer. Use identical profiles and repeat at least three times.

| Metric | Definition | Proposed acceptance target |
|---|---|---|
| Completeness | Unique active criteria scored or explicitly unknown / all active criteria | 100% |
| Reference integrity | Valid supplied evidence references / references returned | 100% |
| Citation support | Human-confirmed supported citations / cited material claims | ≥90% |
| Unsupported claim rate | Material claims lacking evidence / material claims | 0% severe, <5% overall |
| Unknown identification | Correctly identified missing evidence / known missing items | ≥90% |
| Repeat-run agreement | Matching status / repeat pairs | ≥80%; review all discrepancies |
| Time saved | Median manual minutes minus assisted minutes (including human review) | Benchmark before claiming impact |

These targets are proposed, not measured. Separate structural correctness from factual accuracy. The model can misread sources even when an ID is valid. Press releases and self-reports are not independent corroboration.

## Browser acceptance check
With a local production server running (default test URL http://127.0.0.1:3035), install Python Playwright and its Chromium browser using its documented installation process. Run `python tests/browser-smoke.py`. Set `VENTURE_SCOUT_BASE_URL` to another local URL or `CHROMIUM_PATH` to an installed test browser. The script exercises demo-only workflows and confirms unauthenticated API requests fail, without invoking paid services. It captures portfolio screenshots. Do not run against a private live assessment containing sensitive data.
