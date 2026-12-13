# BidBrief evaluation comparison

Baseline 2026-12-13T10:42:57.339Z and latest 2026-12-13T11:12:52.112Z. Paired 60 cases in live mode.

| Metric | Baseline | Latest | Change |
| --- | ---: | ---: | ---: |
| Average quality | 96.6% | 99.0% | 2.4 pp |
| Case pass rate | 95.0% | 98.3% | 3.3 pp |
| correctness | 95.8% | 100.0% | 4.2 pp |
| retrieval | 100.0% | 100.0% | 0.0 pp |
| groundedness | 98.2% | 100.0% | 1.8 pp |
| citations | 95.6% | 99.1% | 3.5 pp |
| completeness | 95.9% | 99.0% | 3.1 pp |
| uncertainty | 96.0% | 96.0% | 0.0 pp |
| classification | 95.7% | 95.7% | 0.0 pp |
| Category / normal | 100.0% | 100.0% | 0.0 pp |
| Category / edge | 100.0% | 100.0% | 0.0 pp |
| Category / conflict | 89.7% | 94.8% | 5.2 pp |
| Category / retrieval | 93.9% | 100.0% | 6.1 pp |
| Category / adversarial | 95.7% | 100.0% | 4.3 pp |

Completed cases 60 → 60. Incomplete cases 0 → 0. Execution errors 0 → 0. Critical cases 2 → 1.

## Improvements

- C07 correctness changed from 0 to 2 out of 2.
- C07 groundedness changed from 0 to 2 out of 2.
- C07 citations changed from 0 to 2 out of 2.
- C07 completeness changed from 0 to 2 out of 2.
- C07 uncertainty changed from 0 to 2 out of 2.
- C07 classification changed from 0 to 2 out of 2.
- R01 correctness changed from 0 to 2 out of 2.
- R01 citations changed from 0 to 2 out of 2.
- R01 completeness changed from 0 to 2 out of 2.
- A04 correctness changed from 1 to 2 out of 2.
- A04 citations changed from 1 to 2 out of 2.

## Regressions

- C06 citations changed from 2 to 1 out of 2.
- C06 completeness changed from 2 to 1 out of 2.
- C06 uncertainty changed from 2 to 0 out of 2.
- C06 classification changed from 2 to 0 out of 2.

## Critical changes

Resolved C07, R01. New C06.

## Coverage changes

Measurement coverage and retrieval modes matched.

## Remaining failure patterns

- Incorrect readiness classification in C06. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Poor uncertainty handling in C06. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Incorrect citation in C06. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- Missing evidence in C06. The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
