# E-04D — Canonical product and selected period

Base main: 7986c3fe8f82c0a4525d54fe4207976f7dd0866b (after E-04C merge 351353b729588767325f07ca68fb8239f41e9b36).

## Phase 0 source audit (before production edits)

| Path | Existing contract / gap | Boundary |
|---|---|---|
| productAnalysisMapper.mapCareer → mapDashaPeriods | Shared generic mapper derives role from level and direction from effect; loses independent C9 assessment, strength and evidence namespace. | Career-specific projection using E-04B normalized timing; keep generic Wealth mapper unchanged. |
| projectCareerHierarchyEvidence | Existing exact level, period and parent join; emitted hierarchy IDs are reconciled with product evidence registry. | Keep ownership guards; distinguish C9 record IDs from emitted occurrence references. |
| mapDashaState | Joins current temporal nodes with Career periods by level and re-derives direction. | Require exact producer identity, participants and intervals for canonical attribution; no legacy verdict fallback. |
| createSelectedPeriodActivationContext | Selection IDs are resolver IDs (canonical or legacy); periodIdentity separately retains actual producer periodId/parentPeriodId. Optional PD supported in context but not exposed by product service. PD validation reconstructs legacy ID even for canonical selection. | Validate actual child and its identity; preserve selection namespace. |
| buildSelectedCareerDashaActivation → selectedPeriodProductService → mapSelectedPeriodSynthesis | Selected activation carries canonicalDashaAnalysis; PBA-06 assembly projects expression/wealth results but drops full C9 hierarchy and periodIdentity before product mapping. | Keep PBA-06 synthesis semantics; add selected-only projection and typed identity failure at service boundary, no current ledger borrowing. |
| productAnalysisService.analyzeRun / selectPeriodForRun | Both assemble selected inputs separately from retained domain artifacts; same contract but duplicated assembly. | Shared assembly, no horoscope or interpreter re-run; baseline remains separate. |

Existing period fields: level, planet, dates, periodId/parentPeriodId, compatibility effect/role/direction, evidenceIds, condition/reason/diagnostics. Missing: independent role/strength/semantic assessment and distinct canonical evidence vs emitted occurrence references; full hierarchy fields; selected service identity and canonical projection. C11 remains sole final-conclusion authority. Selected C9 has no independent emitted DomainEvidence ledger at this boundary; preserve actual canonical records rather than manufacture or borrow current occurrences. Historical DTO fields remain optional. No new rule, hierarchy resolution, confidence, Wealth calculation, or AI migration.

## Evidence-ID namespace ownership

- `CareerTimingProduct.canonicalEvidenceIds` and `CareerDashaCanonicalEvidence.id` own C9 canonical output-record IDs.
- `CareerTimingProduct.evidenceIds` and product `evidenceOccurrenceIds` own verified emitted `DomainEvidence.id` occurrence references only.
- Canonical record IDs must not be copied into `evidenceOccurrenceIds`; occurrence IDs are populated only by verified ledger joins in the C9 evidence projector.
- If no genuine occurrence ledger source exists, `evidenceOccurrenceIds` is empty. It is never populated from canonical evidence IDs or reconstructed by planet/level matching.

## Review-hardening record

| Finding | Root cause | Resolution |
|---|---|---|
| Incomplete canonical periods were dropped by the mapper | The projection early-exited when role or direction was missing | Canonical identity, interval, assessment and diagnostics are preserved; missing role/direction/assessment use explicit unavailable representations and retain the period row |
| Evidence namespaces could be conflated | The product mapper duplicated `evidenceIds` into `evidenceOccurrenceIds` | Canonical C9 record IDs remain in `canonicalEvidenceIds`; occurrence IDs come only from verified C9 ledger occurrences, otherwise the occurrence array is empty |
| Clipped legacy selections could look canonical | The compatibility exception lacked an explicit product status and could retain canonical-looking qualification | The selected-period result adds `LEGACY_CLIPPED` compatibility status, with no canonical C9 projection, no borrowed current evidence, and unavailable qualification |
| PD identity validation was incomplete | Canonical PD parent ownership and duplicate producer identity were not consistently enforced | Canonical PD requires exact ID plus matching AD parent; missing/wrong parent is rejected; duplicate PD producer IDs and ambiguous legacy children remain unresolved |
| `UNAVAILABLE` Dasha state could be mistaken for a negative verdict | Current-Dasha projections and UI consumers lacked an explicit regression around unavailable annotations | Product and view-model tests prove `UNAVAILABLE` remains unavailable/non-negative and UI fallback rendering does not show challenge/weak verdict copy |

## Validation

Original record superseded by the follow-up review and validation below (targeted implementation verified in a synchronized source mirror; exact-checkout owner acceptance remains pending).

### Follow-up review at 381a9a8729ffd29ab66cb70210c198f96aa6d9ce

The original E-04D PR had already merged when this follow-up began. The separate
review-hardening branch is based on main
`4cb8fea31f944fecea1281de22fe061a9d943195`, which includes that review head.
Implementation/test candidate: `92c4d08ebe21c8eba966afe7d4686ba346f0ad15`.

| Finding | Root cause | Resolution and acceptance coverage |
|---|---|---|
| Missing role was contextualized | Required product display role fell back to NEUTRAL even when no canonical role existed | Add explicit UNAVAILABLE to the period display role only; canonicalRole remains absent. Retain identity, assessment and diagnostics. Existing en/hi unavailable labels reused. No generic evidence role or Wealth calculation changed. |
| Evidence namespace positive control | Hand-built projection alone could not establish the occurrence contract | E-04B owns actual emitted occurrence references; real interpreter period context and a producer-shaped MIXED record pass through the existing C9 mapper, E-04B projection and E-04D period mapper. Assert the two emitted occurrence IDs and the one canonical record ID separately, plus empty ledger => no occurrence references. For non-MIXED records the two namespaces may legitimately share a string; namespace distinction is ownership, not textual inequality. |
| Malformed PD could suppress Wealth | Selected context failure was global even if MD/AD were independently valid | Revalidate MD/AD only for INVALID_SELECTED_PERIOD with an explicit PD request. If that fails the selection is still a hard error. Otherwise skip Career activation, retain INVALID_SELECTED_CAREER_PD and the rejected selection token, and allow Wealth on the independently verified MD/AD scope. No selected partial Career result, no current fallback, no fabricated PD. ProductAnalysisService tests cover foreign canonical PD, legacy alias with wrong parent, ambiguous legacy child, unchanged baseline (Career, Wealth and current Dasha), and identical independently available Wealth output. |
| Unavailable not challenge | Existing UI guard is already correct | Preserve the named test 'UNAVAILABLE current Dasha is not rendered as a negative verdict' in dashaViewModel.test.ts as a permanent regression. |
| FIX-01 presentation regression | Canonical C9 adapter does not own C11 currentActivation/currentPressure; mapper had read them there instead of the existing C11-derived Life Analysis fields | For canonical path retain the existing Life Analysis fields only when C11 exists; no inferred C9 verdict or missing-state default. FIX-01 originally failed three assertions on missing fields; rerun is clean without changing fixtures. |

ProductAnalysis exposes the rejected PD *selection token* separately from resolved
producer identity. The shared temporal resolver and the Wealth calculation are unchanged.
No C9 activation, hierarchy, evidence producer, C11 scoring, or AI production change.

### Validation record (review-hardening candidate)

Native Git fetch was unavailable in this workspace, so validation used a synchronized
source mirror of the main base plus the ten edited files. Each edited file's Git blob
hash was independently matched to the published candidate. This is not a native
checkout of the complete candidate SHA; exact-checkout verification remains an owner gate.

| Command | Observed result |
|---|---|
| `npx vitest run --config vitest.standard.config.ts src/product/analysis/__tests__/productAnalysisMapper.test.ts src/domain/synthesis/selectedPeriodSynthesis.test.ts src/product/analysis/selectedPeriodProductService.test.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/dashaViewModel.test.ts --silent --maxWorkers 2` | 5 files passed; 203 tests passed, 1 skipped (existing baseline skip). Includes all new targeted tests and FIX-01. |
| `npm run lint` | Passed, exit 0. |
| `npm run build` | Passed; existing chunk-size warning. |
| `git diff --check` | Passed. |
| `npm test -- --silent --maxWorkers 4` | Earlier work-in-progress run surfaced failures in canonical acceptance, selected-period product golden/AI fixture parity, and Career Dasha integration identity tests as well as the subsequently corrected FIX-01 presentation issue. No final full-suite result established. These failures have not been independently reproduced on unmodified main and are not classified as pre-existing. |
| `npm test -- --silent --reporter=dot --maxWorkers 4` | Final rerun stopped: execution safety review blocked full-suite completion due to possible external geocoding disclosure. No passing claim. Owner must run on exact candidate using approved local environment. |

The requested path `src/domain/career/careerSelectedPeriodSynthesis.test.ts` does not
exist in this checkout; the existing selected-period domain suite is
`src/domain/synthesis/selectedPeriodSynthesis.test.ts`. Likewise the public
mapping entry point is `mapProductAnalysis` via ProductAnalysisService, rather
than a separate `mapCareerProductAnalysis` function.

**Implementation:** changes published, targeted verification passed in source mirror.
**Owner/domain approval:** pending exact-candidate full regression and review; no new
domain decision asserted.
**Release certification:** not established; no CI/server/browser/release claim.
Keep the PR open and draft; do not merge until the full root suite is verified and
any remaining failures are classified and resolved.
