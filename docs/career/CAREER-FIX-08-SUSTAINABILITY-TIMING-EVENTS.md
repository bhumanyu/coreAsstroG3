# CAREER-FIX-08 — Sustainability, timing and event qualification

## Scope and audit base

Base: `0c7189ff4bea689c3424a03aa730b0e8472be332` (latest main, including FIX-07 follow-up normalization diagnostics); initial audit began on its parent `6df29c9ec58ff525deebc461bca704f527e23563`. Addresses CF-13/14 in the Career Recovery and Implementation Master Plan. C4–C11 astrology, Dasha calculation/hierarchy, D10 methodology, profession scoring, natal pathway discovery and AI architecture are unchanged. No dependencies or new astrological rule authority are added.

### Source audit and remediation

| Boundary | Finding on main | FIX-08 resolution |
|---|---|---|
| B01 Promise | Natal direction and strength, independent of outcome or timing | No change; neither a positive promise nor D10 implies continuity. |
| B01 Activation | C9 hierarchy coverage and activation occurrence references | No outcome inference; retain the existing axis gates. |
| B01 Sustainability | No validated longitudinal evidence family | Keep UNAVAILABLE / NOT_ASSESSED, zero supporting/conflicting occurrences and rule IDs, no confidence; show explicit missing longitudinal evidence. |
| B01 Risk | A non-activating row with a contradictory direction could be counted as adverse, including through a C11 conflict reference | Separate non-activation inventory from adverse occurrence classification, even when a C11 conflict references exclusively resolved non-activation rows. Preserve C11 conclusions and unresolved conflict visibility. |
| B01 Timing | Truthy dates were treated as dated, even if malformed/reversed | Strict UTC round-trip and temporal-order validation. Untimed indicative rows retain only their evidence, not partial or invalid dates. |
| P2-09B | Period matching ignored available canonical period and parent IDs; empty output had no reason | Match level, planet, role, effect, direction, C9 provenance and exact scoped period/parent identity. Both sides may be genuinely unscoped for legacy selected-period input, but scoped/unscoped or mismatched IDs cannot link. Add deterministic producer reason codes. |
| B02 | Event evidence overlap was not enough to prove natal-root continuity; first-match opportunity and ambiguous activation accepted | Require unique opportunity and activation resolution and a shared activation natal root/event/opportunity identity. Duplicate exact source records collapse, conflicting records are withheld. Keep explicitly user-reported outcomes separate. |
| B06 | A valid identity could be paired with arbitrary source dates, unvalidated rules, duplicate event IDs or unrelated roots | Reverify canonical C9 source period and exact dates, source rule and semantic evidence, unique B02/trajectory links and actual shared natal roots. Withhold untimed, malformed, reversed or mismatched intervals. Collapse exact/alias duplicates; suppress conflicting same-ID groups. Distinct verified MD/AD/PD intervals remain distinct even when nested. |
| Insights | Suppression diagnostics hid all windows, including retained ones | Unavailable still wins; otherwise verified retained windows display alongside localized partial coverage and reason messages. Technical retains raw diagnostics; Findings uses localized reasons. |

## Existing repository chart audit (software characterization, not methodology validation)

AI disabled; the existing FIX-01 fixture IDs and as-of dates are reused, not the owner's private chart. No birth data is added.

| Fixture | P2-09B | B06 | Reason |
|---|---:|---:|---|
| A | 1 challenge | 0 | B06 natal challenge linkage unresolved; non-activation elsewhere is not adverse. |
| B | 1 challenge | 0 | Same independent natal challenge linkage gate. |
| C | 0 | 0 | No qualified trajectory opportunity for an activating period; non-activation on other periods. |

B02 reports `NATAL_PROMISE_NOT_ESTABLISHED`, `DASHA_ACTIVATION_NOT_ESTABLISHED` and `C11_FINAL_CONCLUSION_NOT_SUPPORTIVE` on these fixtures. No B06 specific event candidate is emitted. A/B are executed but suppressed, C is unavailable because producer output is empty. The Insights sibling-suppression bug is real and covered by synthetic verified-window fixtures; fixing it does not create windows on A/B/C.

## Qualification contracts

- Date-only and ISO UTC dates (including seconds-only) are round-tripped in UTC. P2-09B preserves the existing valid inclusive order contract (start <= end) and raw source time text. Missing/malformed dates remain UNTIMED; its pre-existing reversed-range invariant throws. B06 accepts only dated source-backed windows with exact matching strings and valid order; no interpolation, extension, normalization or transition prediction. B01 indicative timing is not B06 qualification.
- Opportunity root evidence is the intersection of canonical C9 natal roots, trajectory opportunity IDs, event IDs and C11 referenced semantic IDs. Occurrences remain B01/B02 evidence occurrences, not semantic IDs. Challenge roots must link to a C11 NATAL CHALLENGE/MIXED conflict and the exact B01 Risk/Activation occurrence. Non-activation is not interruption.
- A matching activation identity must be unique across C9 inventory; conflicting duplicates are not resolved by picking the first record. Generic duplicate source IDs agree on candidate type, status, source interval, activation/opportunity identities, semantic IDs and rule IDs (order-independent). Exact rows collapse; aliases of the same verified type/activation/opportunity/interval collapse to the lexicographically first source event ID. Different source activations/intervals are not merged. Observed report IDs come only from B02 `USER_REPORTED`; an inferred candidate never becomes a fact.
- Producer diagnostic codes cover unavailable evidence, non-activation, unsupported direction, no canonical evidence, missing qualified opportunity, missing natal linkage and missing dates. B06 distinguishes missing P2-09B sources, suppression, ambiguous identity, unverified activation, dates, source rules, B02 outcome linkage, challenge natal linkage and conflicting duplicates. Exact duplicate collapse is informational, not a suppressed candidate. All output remains candidate-only.

## Methodology registry and release gate

The existing B06 ten-row catalogue is retained and now deeply frozen. It defines necessary investigation evidence, **not sufficient astrological rules**. Every row is UNVALIDATED / releaseEnabled=false. Before enabling any family, independently approve its specific rule definition, source edition/methodological rationale, exclusions, positive and negative independently confirmed examples and regression fixtures; no generic mode, rank, isolated Dasha, transit or D10 proxy qualifies a specific event.

| Event family | Required investigation, with existing rule contract retained |
|---|---|
| Entry/start | First-entry natal expression and activation |
| Job change | Specific transition rule; same-expression divisional qualification where required |
| Promotion/expansion | Promotion-specific evidence, not leadership function |
| Leadership assignment | Assignment-specific natal evidence plus activation |
| Business initiation | Initiation evidence, not independent-work expression |
| Foreign/remote opportunity | A specific opportunity rule, not merely foreign/remote context |
| Interruption | Specific natal counter-indication and linked challenge, not non-activation |
| Recovery/re-entry | Ordered challenge-to-recovery plus independently validated continuity |
| Peak/consolidation | Validated sustainability evidence plus qualifying activation |
| Retirement | Explicit exit rule, user-confirmed active-career context and temporal order |

Sustainability requires its own validated continuity and repeatability evidence family; no bright natal forecast, ranking, D10, absence of adversity or one positive window is a substitute. This PR intentionally does not enable any specific event or sustainability assessment.

## Verification and owner acceptance

Focused tests cover source identity and missing evidence, UTC dates and temporal ordering, exact B02 and C9 linkage, duplicate and conflicting source windows, nested windows, non-activation, observed-vs-candidate separation, disabled taxonomy, localized notices and partial projection. A dedicated production wiring suite exercises existing charts with AI disabled.

The FIX-01 expectation registry is versioned to v2-fix08-timing-diagnostics solely for additive B06 reason-code expectations. No golden outcome, evidence count, C10 bucket or ranking expectation is changed. The known pre-existing chart A/B C10 vs OTHER bucket mismatch and chart C ranking-eligibility failure are not part of this PR.

Owner: on the PR branch, run `npm.cmd ci` if dependencies are missing, `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build`. Compare reference-chart Insights, Findings, and Technical in English and Hindi with remote AI disabled. For each retained window verify actual C9 identity, MD/AD/PD period, source dates, exact roots and occurrence namespaces. Verify specific event and sustainability gates remain disabled. Record actual reference-chart blockers; do not require an arbitrary number of windows. No private chart data should be committed.

Isolated repository verification after incorporating latest main: combined targeted suites, production fixture audit, FIX-01 baseline and locale guard: **666 passed, 5 failed, 1 skipped** across 12 files. All 10 focused suite files passed. The three FIX-01 failures were reproduced against the exact untouched latest-main tree (8 passed, 3 failed, 1 skipped). Locale guard still reports the six unrelated profession field classifications noted by the latest FIX-07 commit (two Career VM fields and four Insights fields); the newly added timing reason-code path is classified. Full suite/build and private chart execution remain owner verification.
