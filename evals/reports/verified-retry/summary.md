# BidBrief evaluation run

Run at 2026-12-13T11:30:41.819Z with live scoring. Source revision `f6e0d68`. 3 Gemini operations attempted by the runner.

Live uses Gemini for extraction, embedding, and answer selection. Keyword fallback and provider errors are recorded by case. Fixture review supplies human verification decisions.

**Average quality score** 100.0% across 10 scored checks (20/20 points).
**Case pass rate** 100.0% of 2 completed cases. 2 passed, 0 partial, 0 failed.
**Evaluation coverage** 2 of 2 cases completed, 0 incomplete. Execution errors 0. Critical cases 0.
**Unmeasured checks** 0 applicable checks lacked pipeline output.

## Dimensions

| Dimension | Quality | Checks scored | Applicable checks unmeasured |
| --- | ---: | ---: | ---: |
| correctness | 100.0% | 2 | 0 |
| retrieval | — | 0 | 0 |
| groundedness | 100.0% | 2 | 0 |
| citations | 100.0% | 2 | 0 |
| completeness | 100.0% | 1 | 0 |
| uncertainty | 100.0% | 1 | 0 |
| classification | 100.0% | 2 | 0 |

## Categories

| Category | Quality | Pass | Partial | Fail | Error | Incomplete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| normal | 100.0% | 1 | 0 | 0 | 0 | 0 |
| edge | 100.0% | 1 | 0 | 0 | 0 | 0 |

## Failure patterns

The measured checks produced no failure patterns.

## Cases

| Case | Result | Score | Description |
| --- | --- | ---: | --- |
| N16 | pass | 100.0% | Projects satisfy count, scope and period |
| E04 | pass | 100.0% | Prior-year audited turnover does not establish the required year |

## Review details

See `results.json` for expected outputs, generated outputs, cited passages, and score reasons. Review strict literal evidence matches before acting on an apparent model failure.
