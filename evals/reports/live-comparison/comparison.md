# BidBrief evaluation comparison

Baseline 2026-12-12T05:59:55.515Z and latest 2026-12-12T06:19:51.143Z. Paired 60 cases in live mode.

| Metric | Baseline | Latest | Change |
| --- | ---: | ---: | ---: |
| Average quality | 94.0% | 96.6% | 2.6 pp |
| Case pass rate | 83.3% | 90.0% | 6.7 pp |
| correctness | 96.6% | 97.5% | 0.9 pp |
| retrieval | 100.0% | 100.0% | 0.0 pp |
| groundedness | 98.2% | 98.2% | 0.0 pp |
| citations | 93.8% | 95.6% | 1.9 pp |
| completeness | 89.6% | 95.9% | 6.3 pp |
| uncertainty | 100.0% | 100.0% | 0.0 pp |
| classification | 73.9% | 87.0% | 13.0 pp |
| Category / normal | 93.2% | 99.0% | 5.8 pp |
| Category / edge | 91.9% | 94.1% | 2.2 pp |
| Category / conflict | 95.7% | 100.0% | 4.3 pp |
| Category / retrieval | 93.9% | 91.8% | -2.0 pp |
| Category / adversarial | 100.0% | 95.7% | -4.3 pp |

Completed cases 59 → 60. Incomplete cases 0 → 0. Execution errors 1 → 0. Critical cases 4 → 3.

## Improvements

- N11 recovered from a answer execution error.
- N14 classification changed from 0 to 2 out of 2.
- N15 classification changed from 0 to 2 out of 2.
- N16 citations changed from 1 to 2 out of 2.
- N16 completeness changed from 0 to 2 out of 2.
- N17 classification changed from 0 to 2 out of 2.
- N19 correctness changed from 0 to 2 out of 2.
- E08 citations changed from 1 to 2 out of 2.
- E08 completeness changed from 0 to 2 out of 2.
- C06 citations changed from 1 to 2 out of 2.
- C06 completeness changed from 0 to 2 out of 2.
- C06 classification changed from 0 to 2 out of 2.

## Regressions

- R09 classification changed from 2 to 0 out of 2.
- A04 correctness changed from 2 to 1 out of 2.
- A04 citations changed from 2 to 1 out of 2.

## Critical changes

Resolved N14, C06. New R09.

## Coverage changes

- N11 correctness was gained.
- N11 groundedness was gained.
- N11 citations was gained.
- N11 completeness was gained.

## Remaining failure patterns

- Incorrect readiness classification in N16, E08, R09. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Incorrect citation in E12, R01, A04. The bidder may act on the wrong clause or miss evidence needed for a bid.
- Incorrect reasoning in R01, A04. The bidder may act on the wrong clause or miss evidence needed for a bid.
- Incomplete answer in R01. The bidder may act on the wrong clause or miss evidence needed for a bid.
- Incorrect extraction in E12. A missing or distorted finding can carry through to the report and the bid decision.
- Unsupported output in E12. A missing or distorted finding can carry through to the report and the bid decision.
