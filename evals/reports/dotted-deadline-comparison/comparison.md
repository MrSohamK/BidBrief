# BidBrief evaluation comparison

Baseline 2026-12-10T18:21:14.150Z and latest 2026-12-10T18:21:27.736Z. Paired 60 cases in offline mode.

| Metric | Baseline | Latest | Change |
| --- | ---: | ---: | ---: |
| Average quality | 98.8% | 99.4% | 0.6 pp |
| Case pass rate | 100.0% | 100.0% | 0.0 pp |
| correctness | 96.6% | 100.0% | 3.4 pp |
| retrieval | 96.2% | 96.2% | 0.0 pp |
| groundedness | 100.0% | 100.0% | 0.0 pp |
| citations | 100.0% | 100.0% | 0.0 pp |
| completeness | 100.0% | 100.0% | 0.0 pp |
| uncertainty | 100.0% | 100.0% | 0.0 pp |
| classification | 100.0% | 100.0% | 0.0 pp |
| Category / normal | 100.0% | 100.0% | 0.0 pp |
| Category / edge | 100.0% | 100.0% | 0.0 pp |
| Category / conflict | 100.0% | 100.0% | 0.0 pp |
| Category / retrieval | 85.7% | 92.9% | 7.1 pp |
| Category / adversarial | 100.0% | 100.0% | 0.0 pp |

Completed cases 26 → 26. Incomplete cases 34 → 34. Critical cases 0 → 0.

## Improvements

- R10 correctness changed from 0 to 2 out of 2.

## Regressions

No measured score regressions.

## Critical changes

Resolved none. New none.

## Coverage changes

Measurement coverage and retrieval modes matched.

## Remaining failure patterns

- Retrieval failure in R05. The bidder may act on the wrong clause or miss evidence needed for a bid.
