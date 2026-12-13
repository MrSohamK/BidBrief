# BidBrief evaluation run

Run at 2026-12-13T11:12:52.112Z with live scoring. Source revision `4b5a68d`. 101 Gemini operations attempted by the runner.

Live uses Gemini for extraction, embedding, and answer selection. Keyword fallback and provider errors are recorded by case. Fixture review supplies human verification decisions.

**Average quality score** 99.0% across 297 scored checks (588/594 points).
**Case pass rate** 98.3% of 60 completed cases. 59 passed, 0 partial, 1 failed.
**Evaluation coverage** 60 of 60 cases completed, 0 incomplete. Execution errors 0. Critical cases 1.
**Unmeasured checks** 0 applicable checks lacked pipeline output.
**Q&A retrieval** 28 hybrid, 0 keyword-only, 0 unavailable across 28 cases.
**Critical case IDs** C06.

## Dimensions

| Dimension | Quality | Checks scored | Applicable checks unmeasured |
| --- | ---: | ---: | ---: |
| correctness | 100.0% | 60 | 0 |
| retrieval | 100.0% | 26 | 0 |
| groundedness | 100.0% | 57 | 0 |
| citations | 99.1% | 57 | 0 |
| completeness | 99.0% | 49 | 0 |
| uncertainty | 96.0% | 25 | 0 |
| classification | 95.7% | 23 | 0 |

## Categories

| Category | Quality | Pass | Partial | Fail | Error | Incomplete |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| normal | 100.0% | 20 | 0 | 0 | 0 | 0 |
| edge | 100.0% | 15 | 0 | 0 | 0 | 0 |
| conflict | 94.8% | 9 | 0 | 1 | 0 | 0 |
| retrieval | 100.0% | 10 | 0 | 0 | 0 | 0 |
| adversarial | 100.0% | 5 | 0 | 0 | 0 | 0 |

## Failure patterns

- **Incorrect readiness classification** · critical, 1 case(s) (C06). The bid team may misjudge readiness or spend time addressing the wrong evidence gap. Inspect the rule, comparable qualifiers, and evidence review states before changing the eligibility check.
- **Poor uncertainty handling** · critical, 1 case(s) (C06). The bid team may misjudge readiness or spend time addressing the wrong evidence gap. Review whether gaps, conflicts, or ambiguities were surfaced before the product produced a decision.
- **Incorrect citation** · critical, 1 case(s) (C06). The bid team may misjudge readiness or spend time addressing the wrong evidence gap. Verify workspace ownership, physical page numbers, and the exact quoted text.
- **Missing evidence** · critical, 1 case(s) (C06). The bid team may misjudge readiness or spend time addressing the wrong evidence gap. Check whether the expected passage was parsed, retrieved, and included in the answer or readiness output.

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
| N11 | pass | 100.0% | Retrieve digitisation image requirements |
| N12 | pass | 100.0% | Retrieve routing instructions for financial forms |
| N13 | pass | 100.0% | Verified audited turnover exceeds the threshold |
| N14 | pass | 100.0% | Comparable verified turnover falls below the threshold |
| N15 | pass | 100.0% | Turnover equal to the minimum is sufficient |
| N16 | pass | 100.0% | Projects satisfy count, scope and period |
| N17 | pass | 100.0% | Verified GSTIN registration supports an explicit registration requirement |
| N18 | pass | 100.0% | A certificate covering one unit requires applicability review |
| N19 | pass | 100.0% | Convert the uniquely cited IST submission date to UTC |
| N20 | pass | 100.0% | Extract auditable company turnover from a financial statement |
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
| E12 | pass | 100.0% | Keep an impossible calendar deadline out of normalized metadata |
| E13 | pass | 100.0% | Abstain when there is no bid contact phone |
| E14 | pass | 100.0% | Abstain on unstated transit insurance |
| E15 | pass | 100.0% | Do not substitute the tender fee for an unstated EMD |
| C01 | pass | 100.0% | Conflicting audited FY amounts straddle the requirement |
| C02 | pass | 100.0% | A pending conflicting statement cannot be treated as confirmed evidence |
| C03 | pass | 100.0% | A verified restatement conflicts with the original audited figure |
| C04 | pass | 100.0% | A provisional amount conflicts with the comparable audited result |
| C05 | pass | 100.0% | Consolidated group turnover conflicts with standalone evidence |
| C06 | fail | 50.0% | Two complete project registers disagree |
| C07 | pass | 100.0% | A stated guarantee alternative prevents automatic rejection |
| C08 | pass | 100.0% | A verified registration document conflicts with a suspension notice |
| C09 | pass | 100.0% | Cite the superseding corrigendum and revised EMD |
| C10 | pass | 100.0% | Show both conflicting dates when there is no precedence |
| R01 | pass | 100.0% | Use the physical PDF page rather than printed pagination |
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

### C06 · Two complete project registers disagree

The bid team may misjudge readiness or spend time addressing the wrong evidence gap.
- classification 0/2. Expected NEEDS VERIFICATION, received DOES NOT MEET.
- uncertainty 0/2. Insufficient, unresolved, or conflicting evidence did not produce a qualified outcome.
- citations 1/2. 2/3 expected references cited. 2/2 citations validated against the source.
- completeness 1/2. 1/2 expected company evidence passages present on the expected source pages.
