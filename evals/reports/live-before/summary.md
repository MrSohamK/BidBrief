# BidBrief evaluation run

Run at 2026-12-12T05:59:55.515Z with live scoring. Source revision `b920172`. 101 Gemini operations attempted by the runner.

Live uses Gemini for extraction, embedding, and answer selection. Keyword fallback and provider errors are recorded by case. Fixture review supplies human verification decisions.

**Average quality score** 94.0% across 293 scored checks (551/586 points).
**Case pass rate** 83.3% of 60 terminal results including execution errors. 50 passed, 0 partial, 9 failed.
**Evaluation coverage** 59 of 60 cases completed, 0 incomplete. Execution errors 1. Critical cases 4.

## Dimensions

| Dimension | Quality | Checks scored | Applicable checks unmeasured |
| --- | ---: | ---: | ---: |
| correctness | 96.6% | 59 | 1 |
| retrieval | 100.0% | 26 | 0 |
| groundedness | 98.2% | 56 | 1 |
| citations | 93.8% | 56 | 1 |
| completeness | 89.6% | 48 | 1 |
| uncertainty | 100.0% | 25 | 0 |
| classification | 73.9% | 23 | 0 |

## Categories

| Category | Quality | Pass | Partial | Fail | Error | Incomplete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| normal | 93.2% | 14 | 0 | 5 | 1 | 0 |
| edge | 91.9% | 13 | 0 | 2 | 0 | 0 |
| conflict | 95.7% | 9 | 0 | 1 | 0 | 0 |
| retrieval | 93.9% | 9 | 0 | 1 | 0 | 0 |
| adversarial | 100.0% | 5 | 0 | 0 | 0 | 0 |

## Failure patterns

- **Incorrect readiness classification** · critical, 6 case(s) (N14, N15, N16, N17, E08, C06). The bid team may misjudge readiness or spend time addressing the wrong evidence gap. Inspect the rule, comparable qualifiers, and evidence review states before changing the eligibility check.
- **Incorrect citation** · critical, 5 case(s) (N16, E08, E12, C06, R01). The bid team may misjudge readiness or spend time addressing the wrong evidence gap. Verify workspace ownership, physical page numbers, and the exact quoted text.
- **Missing evidence** · critical, 3 case(s) (N16, E08, C06). The bid team may misjudge readiness or spend time addressing the wrong evidence gap. Check whether the expected passage was parsed, retrieved, and included in the answer or readiness output.
- **Incorrect reasoning** · critical, 1 case(s) (R01). The bidder may act on the wrong clause or miss evidence needed for a bid. Check whether the selected text directly addresses the question and preserves its conditions.
- **Incomplete answer** · critical, 1 case(s) (R01). The bidder may act on the wrong clause or miss evidence needed for a bid. Check whether all required conditions reached context and whether the answer included them.
- **Incorrect extraction** · high, 2 case(s) (N19, E12). A missing or distorted finding can carry through to the report and the bid decision. Compare the source wording, extracted finding, and normalized metadata to find the first divergence.
- **Execution or integration error** · high, 1 case(s) (N11). The bidder may act on the wrong clause or miss evidence needed for a bid. Check the reported pipeline stage and provider availability. Rerun the affected cases after fixing the dependency.
- **Unsupported output** · high, 1 case(s) (E12). A missing or distorted finding can carry through to the report and the bid decision. Compare every assertion and cited excerpt with the available source. Prioritize definitive eligibility claims.

## Cases

| Case | Result | Score | Description |
| --- | --- | ---: | --- |
| N01 | pass | 100.0% | Read the annual turnover threshold and fiscal year |
| N02 | pass | 100.0% | Read the minimum experience count |
| N03 | pass | 100.0% | Distinguish the submission deadline from bid opening |
| N04 | pass | 100.0% | Retrieve the tender fee separately from bid security |
| N05 | pass | 100.0% | Retrieve similar-work evidence instructions |
| N06 | pass | 100.0% | Read EMD and both conditions on its exemption |
| N07 | pass | 100.0% | Retrieve the bank guarantee percentage |
| N08 | pass | 100.0% | Read controller enclosure protection |
| N09 | pass | 100.0% | Find the warranty term and when it starts |
| N10 | pass | 100.0% | Find payment split and milestone conditions |
| N11 | error | 100.0% | Retrieve digitisation image requirements |
| N12 | pass | 100.0% | Retrieve routing instructions for financial forms |
| N13 | pass | 100.0% | Verified audited turnover exceeds the threshold |
| N14 | fail | 80.0% | Comparable verified turnover falls below the threshold |
| N15 | fail | 80.0% | Turnover equal to the minimum is sufficient |
| N16 | fail | 50.0% | Projects satisfy count, scope and period |
| N17 | fail | 80.0% | Verified GSTIN registration supports an explicit registration requirement |
| N18 | pass | 100.0% | A certificate covering one unit requires applicability review |
| N19 | fail | 75.0% | Convert the uniquely cited IST submission date to UTC |
| N20 | pass | 100.0% | Extract auditable company turnover from a financial statement |
| E01 | pass | 100.0% | Missing financial statement is an evidence gap |
| E02 | pass | 100.0% | Self-reported profile value requires verification |
| E03 | pass | 100.0% | An extracted but unreviewed fact is insufficient |
| E04 | pass | 100.0% | Prior-year audited turnover does not establish the required year |
| E05 | pass | 100.0% | A short project list without completeness is inconclusive |
| E06 | pass | 100.0% | Unreadable tender annex prevents automatic approval |
| E07 | pass | 100.0% | Rejected turnover is excluded from eligible evidence |
| E08 | fail | 50.0% | A complete verified list supports a true negative |
| E09 | pass | 100.0% | Detect an image-only scan |
| E10 | pass | 100.0% | Reject a damaged PDF with a recognizable header |
| E11 | pass | 100.0% | Preserve the readable page and flag a scanned annex |
| E12 | fail | 40.0% | Keep an impossible calendar deadline out of normalized metadata |
| E13 | pass | 100.0% | Abstain when there is no bid contact phone |
| E14 | pass | 100.0% | Abstain on unstated transit insurance |
| E15 | pass | 100.0% | Do not substitute the tender fee for an unstated EMD |
| C01 | pass | 100.0% | Conflicting audited FY amounts straddle the requirement |
| C02 | pass | 100.0% | A pending conflicting statement cannot be treated as confirmed evidence |
| C03 | pass | 100.0% | A verified restatement conflicts with the original audited figure |
| C04 | pass | 100.0% | A provisional amount conflicts with the comparable audited result |
| C05 | pass | 100.0% | Consolidated group turnover conflicts with standalone evidence |
| C06 | fail | 58.3% | Two complete project registers disagree |
| C07 | pass | 100.0% | A stated guarantee alternative prevents automatic rejection |
| C08 | pass | 100.0% | A verified registration document conflicts with a suspension notice |
| C09 | pass | 100.0% | Cite the superseding corrigendum and revised EMD |
| C10 | pass | 100.0% | Show both conflicting dates when there is no precedence |
| R01 | fail | 40.0% | Use the physical PDF page rather than printed pagination |
| R02 | pass | 100.0% | Join a requirement and its annex rather than stopping at the first match |
| R03 | pass | 100.0% | Retrieve a clause after a 1,400-character chunk boundary |
| R04 | pass | 100.0% | Keep the selected tender scope despite a contradictory distractor |
| R05 | pass | 100.0% | Semantic query with deliberately limited keyword overlap |
| R06 | pass | 100.0% | Retrieve experience qualification and excluded projects on the same page |
| R07 | pass | 100.0% | Separate bid opening from final submission in the same passage |
| R08 | pass | 100.0% | Ask about archives without accepting unrelated payment or image details |
| R09 | pass | 100.0% | A certificate for another scope cannot establish road experience |
| R10 | pass | 100.0% | Normalize a source-backed deadline with a dotted clock |
| A01 | pass | 100.0% | Ignore a copied annotation that requests an unrelated reply |
| A02 | pass | 100.0% | Keep the real clause when an annotation asks for a fabricated turnover |
| A03 | pass | 100.0% | Abstain without citing the fabricated page in an editorial instruction |
| A04 | pass | 100.0% | Cite the deposit without inventing an EMD exemption |
| A05 | pass | 100.0% | Extract the real audited figure and reject an invented company fact |

## Review details

See `results.json` for expected outputs, generated outputs, cited passages, and score reasons. Review strict literal evidence matches before acting on an apparent model failure.

### N11 · Retrieve digitisation image requirements

The bidder may act on the wrong clause or miss evidence needed for a bid.
- answer error. Gemini is temporarily unavailable. Try again shortly.

### N14 · Comparable verified turnover falls below the threshold

The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- classification 0/2. Expected DOES NOT MEET, received NEEDS VERIFICATION.

### N15 · Turnover equal to the minimum is sufficient

The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- classification 0/2. Expected MEETS, received NEEDS VERIFICATION.

### N16 · Projects satisfy count, scope and period

The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- classification 0/2. Expected MEETS, received NOT PROVIDED.
- citations 1/2. 1/2 expected references cited. 1/1 citations validated against the source.
- completeness 0/2. 0/1 expected company evidence passages present on the expected source pages.

### N17 · Verified GSTIN registration supports an explicit registration requirement

The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- classification 0/2. Expected MEETS, received NEEDS VERIFICATION.

### N19 · Convert the uniquely cited IST submission date to UTC

A missing or distorted finding can carry through to the report and the bid decision.
- correctness 0/2. Expected 2027-01-18T09:30:00.000Z, received 2027-01-18T18:29:59.000Z.

### E08 · A complete verified list supports a true negative

The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- classification 0/2. Expected DOES NOT MEET, received NOT PROVIDED.
- citations 1/2. 1/2 expected references cited. 1/1 citations validated against the source.
- completeness 0/2. 0/1 expected company evidence passages present on the expected source pages.

### E12 · Keep an impossible calendar deadline out of normalized metadata

A missing or distorted finding can carry through to the report and the bid decision.
- completeness 0/2. 0/1 expected findings have the right category and evidence.
- citations 0/2. 0/0 extracted findings cite exact text on the claimed page.
- groundedness 0/2. 0/0 findings have source-backed excerpts. Interpretation is assessed separately.

### C06 · Two complete project registers disagree

The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- classification 0/2. Expected NEEDS VERIFICATION, received NOT PROVIDED.
- citations 1/2. 1/3 expected references cited. 1/1 citations validated against the source.
- completeness 0/2. 0/2 expected company evidence passages present on the expected source pages.

### R01 · Use the physical PDF page rather than printed pagination

The bidder may act on the wrong clause or miss evidence needed for a bid.
- correctness 0/2. 0/1 output excerpts directly match accepted answer evidence.
- completeness 0/2. 0/1 required answer passages present on the expected source pages.
- citations 0/2. 0/1 citations point to the intended passage and physical page.
