# BidBrief evaluation comparison

Baseline 2026-12-12T06:19:51.143Z and latest 2026-12-13T10:42:57.339Z. Paired 60 cases in live mode.

| Metric | Baseline | Latest | Change |
| --- | ---: | ---: | ---: |
| Average quality | 96.6% | 96.6% | 0.0 pp |
| Case pass rate | 90.0% | 95.0% | 5.0 pp |
| correctness | 97.5% | 95.8% | -1.7 pp |
| retrieval | 100.0% | 100.0% | 0.0 pp |
| groundedness | 98.2% | 98.2% | 0.0 pp |
| citations | 95.6% | 95.6% | 0.0 pp |
| completeness | 95.9% | 95.9% | 0.0 pp |
| uncertainty | 100.0% | 96.0% | -4.0 pp |
| classification | 87.0% | 95.7% | 8.7 pp |
| Category / normal | 99.0% | 100.0% | 1.0 pp |
| Category / edge | 94.1% | 100.0% | 5.9 pp |
| Category / conflict | 100.0% | 89.7% | -10.3 pp |
| Category / retrieval | 91.8% | 93.9% | 2.0 pp |
| Category / adversarial | 95.7% | 95.7% | 0.0 pp |

Completed cases 60 → 60. Incomplete cases 0 → 0. Execution errors 0 → 0. Critical cases 3 → 2.

## Improvements

- N16 classification changed from 0 to 2 out of 2.
- E08 classification changed from 0 to 2 out of 2.
- E12 groundedness changed from 0 to 2 out of 2.
- E12 citations changed from 0 to 2 out of 2.
- E12 completeness changed from 0 to 2 out of 2.
- R09 classification changed from 0 to 2 out of 2.

## Regressions

- C07 correctness changed from 2 to 0 out of 2.
- C07 groundedness changed from 2 to 0 out of 2.
- C07 citations changed from 2 to 0 out of 2.
- C07 completeness changed from 2 to 0 out of 2.
- C07 uncertainty changed from 2 to 0 out of 2.
- C07 classification changed from 2 to 0 out of 2.

## Critical changes

Resolved E08, R09. New C07.

## Coverage changes

Measurement coverage and retrieval modes matched.

## Remaining failure patterns

- Incorrect citation in C07, R01, A04. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Incorrect reasoning in R01, A04. The bidder may act on the wrong clause or miss evidence needed for a bid.
- Incorrect extraction in C07. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Poor uncertainty handling in C07. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Unsupported output in C07. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Missing evidence in C07. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Incomplete answer in R01. The bidder may act on the wrong clause or miss evidence needed for a bid.
