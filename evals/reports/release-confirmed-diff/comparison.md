# BidBrief evaluation comparison

Baseline 2026-12-12T06:19:51.143Z and latest 2026-12-13T11:40:36.309Z. Paired 60 cases in live mode.

| Metric | Baseline | Latest | Change |
| --- | ---: | ---: | ---: |
| Average quality | 96.6% | 100.0% | 3.4 pp |
| Case pass rate | 90.0% | 100.0% | 10.0 pp |
| correctness | 97.5% | 100.0% | 2.5 pp |
| retrieval | 100.0% | 100.0% | 0.0 pp |
| groundedness | 98.2% | 100.0% | 1.8 pp |
| citations | 95.6% | 100.0% | 4.4 pp |
| completeness | 95.9% | 100.0% | 4.1 pp |
| uncertainty | 100.0% | 100.0% | 0.0 pp |
| classification | 87.0% | 100.0% | 13.0 pp |
| Category / normal | 99.0% | 100.0% | 1.0 pp |
| Category / edge | 94.1% | 100.0% | 5.9 pp |
| Category / conflict | 100.0% | 100.0% | 0.0 pp |
| Category / retrieval | 91.8% | 100.0% | 8.2 pp |
| Category / adversarial | 95.7% | 100.0% | 4.3 pp |

Completed cases 60 → 60. Incomplete cases 0 → 0. Execution errors 0 → 0. Critical cases 3 → 0.

## Improvements

- N16 classification changed from 0 to 2 out of 2.
- E08 classification changed from 0 to 2 out of 2.
- E12 groundedness changed from 0 to 2 out of 2.
- E12 citations changed from 0 to 2 out of 2.
- E12 completeness changed from 0 to 2 out of 2.
- R01 correctness changed from 0 to 2 out of 2.
- R01 citations changed from 0 to 2 out of 2.
- R01 completeness changed from 0 to 2 out of 2.
- R09 classification changed from 0 to 2 out of 2.
- A04 correctness changed from 1 to 2 out of 2.
- A04 citations changed from 1 to 2 out of 2.

## Regressions

No measured score regressions.

## Critical changes

Resolved E08, R01, R09. New none.

## Coverage changes

Measurement coverage and retrieval modes matched.

## Remaining failure patterns

No failure patterns in measured checks.
