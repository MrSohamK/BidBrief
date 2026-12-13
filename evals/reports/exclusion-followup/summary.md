# BidBrief evaluation run

Run at 2026-12-13T11:50:57.959Z with live scoring. Source revision `c64a0d0`. 11 Gemini operations attempted by the runner.

Live uses Gemini for extraction, embedding, and answer selection. Keyword fallback and provider errors are recorded by case. Fixture review supplies human verification decisions.

**Average quality score** 100.0% across 37 scored checks (74/74 points).
**Case pass rate** 100.0% of 7 completed cases. 7 passed, 0 partial, 0 failed.
**Evaluation coverage** 7 of 7 cases completed, 0 incomplete. Execution errors 0. Critical cases 0.
**Unmeasured checks** 0 applicable checks lacked pipeline output.
**Q&A retrieval** 2 hybrid, 0 keyword-only, 0 unavailable across 2 cases.

## Dimensions

| Dimension | Quality | Checks scored | Applicable checks unmeasured |
| --- | ---: | ---: | ---: |
| correctness | 100.0% | 7 | 0 |
| retrieval | 100.0% | 2 | 0 |
| groundedness | 100.0% | 7 | 0 |
| citations | 100.0% | 7 | 0 |
| completeness | 100.0% | 6 | 0 |
| uncertainty | 100.0% | 3 | 0 |
| classification | 100.0% | 5 | 0 |

## Categories

| Category | Quality | Pass | Partial | Fail | Error | Incomplete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| normal | 100.0% | 2 | 0 | 0 | 0 | 0 |
| edge | 100.0% | 2 | 0 | 0 | 0 | 0 |
| conflict | 100.0% | 1 | 0 | 0 | 0 | 0 |
| retrieval | 100.0% | 2 | 0 | 0 | 0 | 0 |

## Failure patterns

The measured checks produced no failure patterns.

## Cases

| Case | Result | Score | Description |
| --- | --- | ---: | --- |
| N02 | pass | 100.0% | Read the minimum experience count |
| N16 | pass | 100.0% | Projects satisfy count, scope and period |
| E05 | pass | 100.0% | A short project list without completeness is inconclusive |
| E08 | pass | 100.0% | A complete verified list supports a true negative |
| C06 | pass | 100.0% | Two complete project registers disagree |
| R06 | pass | 100.0% | Retrieve experience qualification and excluded projects on the same page |
| R09 | pass | 100.0% | A certificate for another scope cannot establish road experience |

## Review details

See `results.json` for expected outputs, generated outputs, cited passages, and score reasons. Review strict literal evidence matches before acting on an apparent model failure.
