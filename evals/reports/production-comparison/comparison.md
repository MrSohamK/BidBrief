# BidBrief evaluation comparison

Baseline 2026-12-12T06:19:51.143Z and latest 2026-12-13T11:31:05.777Z. Paired 60 cases in live mode.

| Metric | Baseline | Latest | Change |
| --- | ---: | ---: | ---: |
| Average quality | 96.6% | 98.3% | 1.7 pp |
| Case pass rate | 90.0% | 95.0% | 5.0 pp |
| correctness | 97.5% | 100.0% | 2.5 pp |
| retrieval | 100.0% | 100.0% | 0.0 pp |
| groundedness | 98.2% | 98.2% | 0.0 pp |
| citations | 95.6% | 98.2% | 2.6 pp |
| completeness | 95.9% | 98.0% | 2.0 pp |
| uncertainty | 100.0% | 100.0% | 0.0 pp |
| classification | 87.0% | 91.3% | 4.3 pp |
| Category / normal | 99.0% | 99.0% | 0.0 pp |
| Category / edge | 94.1% | 94.1% | 0.0 pp |
| Category / conflict | 100.0% | 100.0% | 0.0 pp |
| Category / retrieval | 91.8% | 100.0% | 8.2 pp |
| Category / adversarial | 95.7% | 100.0% | 4.3 pp |

Completed cases 60 → 60. Incomplete cases 0 → 0. Execution errors 0 → 0. Critical cases 3 → 1.

## Improvements

- R01 correctness changed from 0 to 2 out of 2.
- R01 citations changed from 0 to 2 out of 2.
- R01 completeness changed from 0 to 2 out of 2.
- R09 classification changed from 0 to 2 out of 2.
- A04 correctness changed from 1 to 2 out of 2.
- A04 citations changed from 1 to 2 out of 2.

## Regressions

No measured score regressions.

## Critical changes

Resolved R01, R09. New none.

## Coverage changes

Measurement coverage and retrieval modes matched.

## Remaining failure patterns

- Incorrect readiness classification in N16, E08. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Incorrect extraction in E12. A missing or distorted finding can carry through to the report and the bid decision.
- Incorrect citation in E12. A missing or distorted finding can carry through to the report and the bid decision.
- Unsupported output in E12. A missing or distorted finding can carry through to the report and the bid decision.
