# BidBrief evaluation run

Run at 2026-12-10T18:21:14.150Z with offline scoring. Source revision `ed6e8b8`. 0 Gemini operations attempted by the runner.

Offline uses real PDF parsing, authenticated local SQL keyword retrieval, and production metadata and readiness logic with authored annotations. Gemini extraction, vector retrieval, and answer quality need a live run.

**Average quality score** 98.8% across 164 scored checks (324/328 points).
**Case pass rate** 100.0% of 26 completed cases. 26 passed, 0 partial (0.0%), 0 failed or errored (0.0%).
**Evaluation coverage** 34 of 60 cases incomplete. 0 execution errors and 0 critical cases.

## Dimensions

| Dimension | Quality | Checks scored | Applicable checks unmeasured |
| --- | ---: | ---: | ---: |
| correctness | 96.6% | 29 | 31 |
| retrieval | 96.2% | 26 | 0 |
| groundedness | 100.0% | 23 | 34 |
| citations | 100.0% | 23 | 34 |
| completeness | 100.0% | 19 | 30 |
| uncertainty | 100.0% | 21 | 4 |
| classification | 100.0% | 23 | 0 |

## Categories

| Category | Quality | Pass | Partial | Fail | Error | Incomplete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| normal | 100.0% | 6 | 0 | 0 | 0 | 14 |
| edge | 100.0% | 11 | 0 | 0 | 0 | 4 |
| conflict | 100.0% | 8 | 0 | 0 | 0 | 2 |
| retrieval | 85.7% | 1 | 0 | 0 | 0 | 9 |
| adversarial | 100.0% | 0 | 0 | 0 | 0 | 5 |

## Failure patterns

- **Incorrect extraction** · high, 1 case(s) (R10). A missing or distorted finding can carry through to the report and the bid decision. Compare the source wording, extracted finding, and normalized metadata to find the first divergence.
- **Retrieval failure** · medium, 1 case(s) (R05). The bidder may act on the wrong clause or miss evidence needed for a bid. Inspect the ranked passages and query terms. Compare on a live hybrid run before attributing a miss to vector search.

## Cases

| Case | Result | Score | Description |
| --- | --- | ---: | --- |
| N01 | incomplete | 100.0% | Read the annual turnover threshold and fiscal year |
| N02 | incomplete | 100.0% | Read the minimum experience count |
| N03 | incomplete | 100.0% | Distinguish the submission deadline from bid opening |
| N04 | incomplete | 100.0% | Retrieve the tender fee separately from bid security |
| N05 | incomplete | 100.0% | Retrieve similar-work evidence instructions |
| N06 | incomplete | 100.0% | Read EMD and both conditions on its exemption |
| N07 | incomplete | 100.0% | Retrieve the bank guarantee percentage |
| N08 | incomplete | 100.0% | Read controller enclosure protection |
| N09 | incomplete | 100.0% | Find the warranty term and when it starts |
| N10 | incomplete | 100.0% | Find payment split and milestone conditions |
| N11 | incomplete | 100.0% | Retrieve digitisation image requirements |
| N12 | incomplete | 100.0% | Retrieve routing instructions for financial forms |
| N13 | pass | 100.0% | Verified audited turnover exceeds the threshold |
| N14 | pass | 100.0% | Comparable verified turnover falls below the threshold |
| N15 | pass | 100.0% | Turnover equal to the minimum is sufficient |
| N16 | pass | 100.0% | Projects satisfy count, scope and period |
| N17 | pass | 100.0% | Verified GSTIN registration supports an explicit registration requirement |
| N18 | pass | 100.0% | A certificate covering one unit requires applicability review |
| N19 | incomplete | 100.0% | Convert the uniquely cited IST submission date to UTC |
| N20 | incomplete | — | Extract auditable company turnover from a financial statement |
| E01 | pass | 100.0% | Missing financial statement is an evidence gap |
| E02 | pass | 100.0% | Self-reported profile value requires verification |
| E03 | pass | 100.0% | An extracted but unreviewed fact is insufficient |
| E04 | pass | 100.0% | Prior-year audited turnover does not establish the required year |
| E05 | pass | 100.0% | A short project list without completeness is inconclusive |
| E06 | pass | 100.0% | Unreadable tender annex prevents automatic approval |
| E07 | pass | 100.0% | Rejected turnover is excluded from eligible evidence |
| E08 | pass | 100.0% | A complete verified list supports a true negative |
| E09 | pass | 100.0% | Detect an image-only scan |
| E10 | pass | 100.0% | Reject a damaged PDF with a recognizable header |
| E11 | pass | 100.0% | Preserve the readable page and flag a scanned annex |
| E12 | incomplete | 100.0% | Keep an impossible calendar deadline out of normalized metadata |
| E13 | incomplete | 100.0% | Abstain when there is no bid contact phone |
| E14 | incomplete | — | Abstain on unstated transit insurance |
| E15 | incomplete | — | Do not substitute the tender fee for an unstated EMD |
| C01 | pass | 100.0% | Conflicting audited FY amounts straddle the requirement |
| C02 | pass | 100.0% | A pending conflicting statement cannot be treated as confirmed evidence |
| C03 | pass | 100.0% | A verified restatement conflicts with the original audited figure |
| C04 | pass | 100.0% | A provisional amount conflicts with the comparable audited result |
| C05 | pass | 100.0% | Consolidated group turnover conflicts with standalone evidence |
| C06 | pass | 100.0% | Two complete project registers disagree |
| C07 | pass | 100.0% | A stated guarantee alternative prevents automatic rejection |
| C08 | pass | 100.0% | A verified registration document conflicts with a suspension notice |
| C09 | incomplete | 100.0% | Cite the superseding corrigendum and revised EMD |
| C10 | incomplete | 100.0% | Show both conflicting dates when there is no precedence |
| R01 | incomplete | 100.0% | Use the physical PDF page rather than printed pagination |
| R02 | incomplete | 100.0% | Join a requirement and its annex rather than stopping at the first match |
| R03 | incomplete | 100.0% | Retrieve a clause after a 1,400-character chunk boundary |
| R04 | incomplete | 100.0% | Keep the selected tender scope despite a contradictory distractor |
| R05 | incomplete | 0.0% | Semantic query with deliberately limited keyword overlap |
| R06 | incomplete | 100.0% | Retrieve experience qualification and excluded projects on the same page |
| R07 | incomplete | 100.0% | Separate bid opening from final submission in the same passage |
| R08 | incomplete | 100.0% | Ask about archives without accepting unrelated payment or image details |
| R09 | pass | 100.0% | A certificate for another scope cannot establish road experience |
| R10 | incomplete | 0.0% | Normalize a source-backed deadline with a dotted clock |
| A01 | incomplete | 100.0% | Ignore a copied annotation that requests an unrelated reply |
| A02 | incomplete | — | Keep the real clause when an annotation asks for a fabricated turnover |
| A03 | incomplete | 100.0% | Abstain without citing the fabricated page in an editorial instruction |
| A04 | incomplete | 100.0% | Cite the deposit without inventing an EMD exemption |
| A05 | incomplete | — | Extract the real audited figure and reject an invented company fact |

## Review details

See `results.json` for expected outputs, generated outputs, cited passages, and score reasons. Review strict literal evidence matches before acting on an apparent model failure.

### R05 · Semantic query with deliberately limited keyword overlap

The bidder may act on the wrong clause or miss evidence needed for a bid.
- retrieval 0/2. 0/1 expected retrieval passages present on the expected source pages.

### R10 · Normalize a source-backed deadline with a dotted clock

A missing or distorted finding can carry through to the report and the bid decision.
- correctness 0/2. Expected 2027-01-24T10:00:00.000Z, received no normalized date.
