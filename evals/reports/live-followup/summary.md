# BidBrief evaluation run

Run at 2026-12-12T06:29:15.509Z with live scoring. Source revision `b920172`. 15 Gemini operations attempted by the runner.

Live uses Gemini for extraction, embedding, and answer selection. Keyword fallback and provider errors are recorded by case. Fixture review supplies human verification decisions.

**Average quality score** 92.9% across 42 scored checks (78/84 points).
**Case pass rate** 87.5% of 8 completed cases. 7 passed, 0 partial, 1 failed.
**Evaluation coverage** 8 of 8 cases completed, 0 incomplete. Execution errors 0. Critical cases 1.

## Dimensions

| Dimension | Quality | Checks scored | Applicable checks unmeasured |
| --- | ---: | ---: | ---: |
| correctness | 87.5% | 8 | 0 |
| retrieval | 100.0% | 2 | 0 |
| groundedness | 100.0% | 8 | 0 |
| citations | 87.5% | 8 | 0 |
| completeness | 85.7% | 7 | 0 |
| uncertainty | 100.0% | 4 | 0 |
| classification | 100.0% | 5 | 0 |

## Categories

| Category | Quality | Pass | Partial | Fail | Error | Incomplete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| normal | 100.0% | 1 | 0 | 0 | 0 | 0 |
| edge | 100.0% | 3 | 0 | 0 | 0 | 0 |
| conflict | 100.0% | 1 | 0 | 0 | 0 | 0 |
| retrieval | 70.0% | 1 | 0 | 1 | 0 | 0 |
| adversarial | 100.0% | 1 | 0 | 0 | 0 | 0 |

## Failure patterns

- **Incorrect reasoning** · critical, 1 case(s) (R01). The bidder may act on the wrong clause or miss evidence needed for a bid. Check whether the selected text directly addresses the question and preserves its conditions.
- **Incomplete answer** · critical, 1 case(s) (R01). The bidder may act on the wrong clause or miss evidence needed for a bid. Check whether all required conditions reached context and whether the answer included them.
- **Incorrect citation** · critical, 1 case(s) (R01). The bidder may act on the wrong clause or miss evidence needed for a bid. Verify workspace ownership, physical page numbers, and the exact quoted text.

## Cases

| Case | Result | Score | Description |
| --- | --- | ---: | --- |
| N16 | pass | 100.0% | Projects satisfy count, scope and period |
| E05 | pass | 100.0% | A short project list without completeness is inconclusive |
| E08 | pass | 100.0% | A complete verified list supports a true negative |
| E12 | pass | 100.0% | Keep an impossible calendar deadline out of normalized metadata |
| C06 | pass | 100.0% | Two complete project registers disagree |
| R01 | fail | 40.0% | Use the physical PDF page rather than printed pagination |
| R09 | pass | 100.0% | A certificate for another scope cannot establish road experience |
| A04 | pass | 100.0% | Cite the deposit without inventing an EMD exemption |

## Review details

See `results.json` for expected outputs, generated outputs, cited passages, and score reasons. Review strict literal evidence matches before acting on an apparent model failure.

### R01 · Use the physical PDF page rather than printed pagination

The bidder may act on the wrong clause or miss evidence needed for a bid.
- correctness 0/2. 0/1 output excerpts directly match accepted answer evidence.
- completeness 0/2. 0/1 required answer passages present on the expected source pages.
- citations 0/2. 0/1 citations point to the intended passage and physical page.
