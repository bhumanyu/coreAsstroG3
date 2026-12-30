# CW-01 Career Per-Planet Dasha Convergence — implementation and migration plan

**Workstream B / Career only · priority analytical correctness**
**Baseline:** main `58436fad1c035213f0891f627cbb39724a377f9f` (2026-12-30 source re-audit).
**Status:** CW-01A submitted for review; CW-01B–F pending gates and implementation.
**Dependencies:** FIX-11 merged; owner-targeted acceptance and release-gate disposition pending (see §3); CW-00 architecture contract; existing CW01-DR-08 approved relationship hierarchy; FIX-01–11 regression baseline.
**Related:** [current source audit](CW-01-SOURCE-AUDIT.md#cw-01a--post-fix-11-career-only-re-audit), [decision record](CW-01-DECISION-RECORD.md), [existing identity/completeness contract](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md), [role matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md).

## 1. Objective and non-negotiable authority contract

Deliver a single deterministic, evidence-backed assessment of the actual active Mahadasha (MD), Antardasha (AD), Pratyantardasha (PD) lords and their approved relationship-aware hierarchy. The chart/time producer and canonical C4–C8 evidence remain upstream. C9 activates **existing** Career promise, C10 refines/supports, C11 alone concludes. AI explains the canonical snapshot; UI and exports project it. This is an engineering correctness programme within existing traditional interpretation rules, not empirical predictive validation or a guarantee of a real career outcome.

No new Jyotish rules, numeric weights/confidence, alternate Dasha engine, second MD/AD/PD selector, C4–C8 pipeline, strength calculation, C11 final authority, second combination table or Wealth modifications. Missing evidence ≠ negative; incomplete ≠ DOES_NOT_ACTIVATE; unavailable ≠ neutral; NOT_ASSESSED ≠ no relationship; full ≠ high confidence. Selected-period assessment never mutates current state. Preserve calculated dates/period lords/producer IDs and original source records. Keep actual producer source/occurrence IDs, approved rule IDs/versions, natal root semantic identities, C9 assessment/output IDs and canonical engine period/parent IDs in separate namespaces. Selection/display IDs are separate too. Never manufacture missing producer IDs or parse an output ID as a source reference. No private chart data or new dependencies.

## 2. What already exists vs what is left

| Existing implementation on audited main | Remaining engineering work |
|---|---|
| Canonical DASHA:V1 identity in Vimshottari; interpretation and temporal-state projection | Ensure explicit unavailable canonical temporal input cannot fall back to embedded stale report; validate active chain before extraction. |
| Independent `resolveLevel` for MD/AD/PD; `CareerDashaPeriodAssessment`; `convergeCareerDashaEvidence` | Reuse these, distinguish missing/invalid/partial inputs from assessed non-activation, validate original provenance, expose separate six dimensions. |
| C9 canonical output and period-aware IDs, category/role source arrays, period identity validation | Remove generated row keys in ruleId namespace, remove parsed-string root attribution, reject malformed or conflicting rows before effect selection, keep real C5/C6 IDs and missing refs visible. |
| Existing DR-08 shared resolver and relationship assessment; FIX-06 preserved rationale | No new resolver. Existing aligned nonactivation + supportive PD already unresolved; owner must confirm or explicitly approve different exact row. Other unapproved rows remain unresolved. |
| C11 canonical Dasha path, shared mappability predicate, downstream C9 and C11 projections | Eliminate repeated effect-only resolution (reasoning/product/AI), legacy CW-09 authority leakage through timing or other compatibility surfaces, while preserving approved C11 logic and fields. |
| FIX-10 presentation, FIX-11 read-only planetary projection, PBA selected-period path | Project identical C9 assessment/limitations in all views and AI, use existing source qualification projection without introducing a vote or circular C9→C11→FIX-11→C9 dependence. |

## 3. Phase dependency and merge/verification gates

| PR | Deliverable | Eligible to start | Exit |
|---|---|---|---|
| **CW-01A** | Source audit + implementation plan, docs-only | Read-only audit permitted; prior FIX-11 merge confirmed | Owner review of exact-SHA findings and baseline; no production change. |
| **CW-01B** | Decision record and frozen matrix; hierarchy code/test only if exact decision approves | A reviewed for decision-only documentation; FIX-11 owner acceptance and release-gate disposition required before any hierarchy code change | Decision receipt with owner, date, scope, catalogue version, reference and SHA; unapproved combinations null. No Wealth rule change absent explicit separate approval. |
| **CW-01C** | Extend existing per-level assessment and validation/provenance contract | B receipt; FIX-11 targeted acceptance and release-gate disposition; approved roles/state/identity contracts or explicit fail-closed deferral | Focused tests; unchanged engines, no integration cutover yet. |
| **CW-01D** | In-place C9 integration for current + selected | C merged and verified | Same canonical temporal source, one assessment and one approved hierarchy call, per-level independent validated evidence, no new promise. |
| **CW-01E** | Legacy convergence, C11, view/AI/snapshot compatibility | D merged and verified | All production consumers migrated; no independent legacy conclusions or second resolver affecting UI/AI; evidence references retained. |
| **CW-01F** | Full acceptance and migration report | E verified | Exact-SHA CI/lint/tests/build + documented owner/predictive validation status; no hidden baseline changes. |

Branch each PR from fresh verified main after the previous merge, record full base SHA and review independently. Suggested branches: `docs/cw-01a-career-dasha-source-audit`, `feat/cw-01b-career-dasha-decisions`, `feat/cw-01c-career-dasha-assessment`, `feat/cw-01d-canonical-c9-integration`, `feat/cw-01e-career-dasha-convergence`, `test/cw-01f-career-dasha-acceptance`. Not a stacked production implementation before decision gate. Keep PRs draft until owner verification; do not auto-merge.

**Baseline status:** exact-main root lint/standard tests/server verify passed in CI run [52683560879](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52683560879); Gate-0 parity/certification failed and build/scan skipped. Browser run [52683560610](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52683560610) was in progress at observation. FIX-11 was merged but targeted owner acceptance is not established; full release certification is not established. See the [dependency status table](CW-01-SOURCE-AUDIT.md#fix-11-dependency-and-release-status-at-original-observation) for each gate. Decision-only B can proceed after A review with pending verification recorded; B hierarchy code and C–F production work require owner confirmation and gate disposition. Final release requires passing applicable certification/browser gates. Review-hardening lint and resolver probe results are in audit A7.

## 4. CW-01A — current-state audit (this PR)

Deliver exactly two documents: append the current audit to `CW-01-SOURCE-AUDIT.md` with historical audit preserved, and create this plan. Audit temporal source/order/identity, C4–C8 producers, C9 rules and assessment, actual C11 input, actual legacy consumer graph, tests and existing decision receipts. No tracked tests or production implementation modified. Review-hardening direct resolver probes were temporary and removed; see audit A4/A7. Audit records actual source-backed risks A-T01/A-T02, A-E01–A-E05, A-H01/A-H02; run-specific outcomes are not inferred from static code.

## 5. CW-01B — decision gate

Do not replace existing DR-08 or silently extend it. Keep approved rows explicitly separate from unresolved/unapproved rows; never substitute PARTIALLY_ACTIVATES for an unresolved combination. For the exact D-01 row, see [audited resolver versus historical behavior](CW-01-SOURCE-AUDIT.md#hierarchy-reproduction-and-call-path-reconciliation): current canonical default null/NOT_ASSESSED; historical shared resolver ACTIVATES/PD; current compatibility opt-in DOES_NOT_ACTIVATE/MD; CW-09 has no ACTIVATES effect. Freeze a complete table of existing canonical MD/AD/PD combinations (all six C9 effects plus any existing wider TimingActivationEffect vocabulary used by shared resolver); enumerate approved rows, null/unresolved rows, missing-input statuses, required relationship and valid subordinate dispositions. Compare against `dashaHierarchy.test.ts`. Record exact approvals or explicit deferrals.

| Decision for owner | Existing state | Proposed disposition / no automatic approval |
|---|---|---|
| D-01: MD DOES_NOT_ACTIVATE + AD DOES_NOT_ACTIVATE + PD ACTIVATES | DR-08 excludes aligned nonactivation; canonical resolver returns NOT_ASSESSED/null, no PD override. | Confirm current unresolved behavior or provide exact alternate effect, resolution, governing/dominant levels, reasoning and scope. Do not default to PARTIALLY_ACTIVATES or full activation. |
| D-02: MD supportive or partially activating, AD challenges/supports etc; C9 ACTIVATES vs general SUPPORTS | DR-08 excludes legacy supportive MD table and approves only nonactivating MD + AD SUPPORTS (C9 does not emit SUPPORTS). | Existing null stays null absent approval; do not alias effects to force approved row. Any new shared resolver row requires explicit rule receipt and Wealth compatibility impact review. |
| D-03: linkage and role | proposed v0.1.0 registry empty; C5 role and MD/AD/PD role vocabularies already exist but are not approval of new domain roles. | Approve exact existing rule IDs/evidence requirements/version/owner if desired; otherwise domain role NOT_ASSESSED, expose observed C5 roles as source context only. Natural significator never independently establishes. |
| D-04: completeness and source states | Existing completeness FULL/PARTIAL/UNAVAILABLE; source conflicts reported in diagnostics. | Approve adding NOT_ASSESSED/INVALID_SOURCE only as explicit source/assessment states, not numeric confidence or effect. Distinguish absent source, incomplete valid facts, not attempted/unapproved, malformed/conflicting. |
| D-05: identity/provenance | DASHA:V1 already accepted producer; legacy UNSCOPED; existing C9 output keys. | Reuse engine IDs exactly. No new period-ID scheme. Approve migration for generated rule IDs/root links, cross-period unscoped isolation, semantic dedup and compatibility of existing references. |
| D-06: legacy confidence/strength | constant hierarchy confidence + heuristic timing confidence ignored by approved resolver; weighted CW-09 legacy scores. | Non-authoritative during migration; retain compatible fields only from existing valid data, not fabricated replacements; remove/deprecate only after consumer migration and approved versioned API decision. |
| D-07: C8 candidate and missing C5/C6 effect handling | candidate-only diagnostic, existing conditional-aspect and primary fallback rules; missing relevance currently defaults neutral. | Keep approved CW-05D eligibility; resolve missing/invalid source fail-closed as unresolved, no rule expansion; owner approves any candidate-as-absent/eligibility behavior differing from existing valid data. |

Receipt template in existing decision record: decision ID, authority/owner name, date, exact row/scope, prior vs approved outcome, source/rationale, catalogue/contract version, exact candidate SHA, affected tests, receipt or deferred status. Changing only code/tests is not approval. Use existing `CW-01-DECISION-RECORD.md`, not a competing document. Without approval, document decisions pending and leave resolver untouched. A shared Career/Wealth behavior change requires explicit authorization beyond this Career-only implementation. A decision-only PR may record the existing approved rows without production changes.

## 6. CW-01C — assessment contract (extend existing C9 types)

Primary files: `careerDashaCanonicalTypes.ts`, `careerDashaActivationTypes.ts`, `careerDashaPeriodAssessment.ts`, `careerDashaLinkage{,Types,Rules}.ts`, `careerDashaActivationRules.ts`. New `careerDashaCompleteness.ts`, `careerDashaEvidenceProvenance.ts`, `careerDashaEvidenceValidation.ts` only if validation/provenance responsibility has no existing owner; prefer cohesive additions to existing modules.

### 6.1 Independent dimensions and identity

Reconcile existing `CareerDashaCanonicalPeriod.assessment` rather than create another assessment source. Proposed field contract (final names/types set during C, after B):

| Dimension | Canonical source | Proposed representation and gate |
|---|---|---|
| Period reference | existing `CareerDashaTiming`, `CanonicalDashaPeriodId` | level, optional validated period/parent ID, actual planet, original start/end, report or selected identity verdict; legacy no IDs stays unscoped. Never use display key or invent stable ID. |
| Linkage | existing `CareerDashaLinkageAssessment` | status, family coverage, exact candidates/diagnostics and actual occurrence links. Natural karaka/context not sufficient, complete negative only when actually assessed; rule catalogue gate applies. |
| Domain role | C5 observed roles + approved catalogue | approved domain role only if actual rule/source/receipt match; otherwise NOT_ASSESSED. Preserve period-position role independently. |
| Condition | existing C6 result, source provenance | original condition and assessment/missing data, separate combustion detection from career effect; FIX-11 qualification read-only from existing canonical records, no feedback from C11 projection or second strength calculation. |
| Direction | existing C9 vocabulary | SUPPORT/CHALLENGE/MIXED/NEUTRAL/UNAVAILABLE, with supporting/challenging/contextual provenance and limitations. |
| Effect | existing `CareerDashaCanonicalEffect`/TimingActivationEffect | unchanged vocabulary with explicit unresolved effect; do not invent status mapping aliases. |
| Completeness | `CareerDashaPeriodAssessment` | existing family coverage extended per B semantics, independent of direction/effect/confidence. Distinguish unavailable/not assessed/invalid before rule consumption. |

The six assessment dimensions are linkage, domain role, condition, direction, effect, completeness; period reference is scope, not a seventh score.

### 6.2 Provenance normalization (A-E01/A-E02/A-E04/A-E05)

- Resolve actual C4/C5/C6/C7/C8 producer records by typed source IDs, planet/participant/relationship/chart scope and actual rule IDs, with validated join to natal semantic identity. No string parsing to recover roots or generated IDs as rule/source IDs.
- C5 optional occurrence IDs and C6 aspect occurrences may be present; keep missing absent. Record source-record path/reference separately when producer only supports that (not a canonical occurrence, no pseudo-ID). C6 condition completeness/provenance independent of aspect presence.
- A valid period identity is scoped to one chart/run, same lord at different levels/intervals retains distinct assessments. Same natal fact can be cited by multiple levels as context without generating multiple natal votes. Exact representational duplicates collapse only once with all original distinct occurrence refs preserved. Conflicts/invalid IDs rejected deterministically, not arbitrary winner.
- Before eligibility, detect duplicate/conflicting C5 and C6 planet rows, wrong identity, absent/malformed trace groups, invalid C8/participant mappings, dangling roots and incompatible source roles. No blanket inference from aggregated C4 support count. Reuse FIX-11 source validation where conceptually applicable, not its post-synthesis result as authority.
- Generated C9 period summary id kept only as output occurrence/semantic projection identity according to existing mapper contract; no generated key in ruleIds. Canonical source and root IDs remain separate. Existing `checkDashaEvidenceMappable` is shared gate to C11; preserve continuity and maintain explicit excluded diagnostics.
- Pure immutable, stable sort by existing level/identity, permutation-independent. Tests for exact repeated refs vs conflicting payload, same lord across independently scoped levels and distinct real periods, missing IDs, generated-ID fabrication guard, input unmutated.

**Acceptance C:** test each valid/absent/partial/invalid input dimension; assessed no-link not missing; linkage catalogue closed/unapproved; retain actual interval strings/ID brand; no role inferred from period label; per-planet identity mismatch and conflicting duplicates fail closed. Original public types retained via additive optional fields or explicitly reviewed migration.

## 7. CW-01D — in-place canonical integration

Files: `careerDashaIntegration.ts`, `careerDashaActivation.ts`, `careerDashaActivationRules.ts`, `careerDashaPeriodAssessment.ts`, `selectedCareerDashaActivation.ts`, narrow production handoff `CareerDomainInterpreterV2.ts`. No change to Vimshottari or generic interpretation calendar. No duplicate C4–C8 producer.

1. A-T01: represent canonical temporal-state presence independently of report availability. Production always receives authoritative state and same asOf; unavailable remains unavailable. Implement the [four-state fallback contract](CW-01-SOURCE-AUDIT.md#four-state-temporal-fallback-contract-a-t01a-t02-required-in-cw-01d): (a) omitted canonical state and (d) valid embedded-only legacy caller may use compatibility; (b) supplied state with unavailable report and (c) supplied malformed/invalid state must never fall back, even when embedded report is valid. Test all four states, including nullish and non-null malformed canonical report, stale asOf, exact source/ID retention and no borrowed periods/effects. Check active nodes against existing intervals/asOf/identity validation, not independent period selection; original date strings retained.
2. A-T02: gate report/active-chain validity/completeness before period field dereference; late invalid source cannot enter assessment. Canonical vs legacy vs invalid/intentional partial state distinct. For selected path existing selected validator and original MD/AD(/PD) nodes; absent PD remains absent. Reject wrong parent/level/planet/interval, duplicate or malformed identities, contradictory current/activePeriods where applicable; no stale fallback.
3. Build a single validated evidence context per active planet from C4–C8 acquisition already in the pipeline. When same lord appears in multiple levels, safe immutable natal facts may be reused, but resolve each level independently with its real period scope, no MD result copied. Prefer existing C5 context/evidence rather than rebuilding a second set of findings.
4. A-E03: do not route missing or invalid C5 to NEUTRAL/nonactivation, or let C8 override missing necessary condition or absent C4. Preserve approved CW-05D qualified aspect/primary fallback for valid cases and recorded B decisions. Explicit no active period/no source/no approved rule/invalid source resolution separate.
5. Delegate exactly once to `resolveDashaHierarchy` with original MD/AD/PD evidence and validated MD–AD relationship. Preserve finalEffect nullable, resolutionStatus, governing/dominant levels, subordinate refinements, concurrent challenge, rationale and diagnostics. Relationship producer unavailable/partial/unassessed/wrong identity → approved unresolved state. Validate contradictions; no new relationship rule or friendship override.
6. Assemble existing `CareerDashaCanonicalAnalysis` with complete per-level assessment, diagnostic and provenance projections. C11 receives canonical C9 through existing `CareerFinalSynthesisIntegrationInput`; D10 remains supporting refinement, never erases D1. Current path and selected path use same evaluator/assembler, distinct scopes and result IDs.

**Acceptance D:** targeted tests for A-T01/A-T02 failure paths and canonical/legacy/selected identity; same asOf and real period intervals; explicit missing MD/AD/PD; independent per-level condition/direction/effect; complete approved hierarchy matrix (including bounded PD, adverse, unavailable, unclassified, mismatch and contradictory relationship), unsupported cases fail closed. Verify full C4/natal strength unaffected by C9, missing C4 no activation, D10 weak vs strong D1 independent. No unauthorized hierarchy row change.

## 8. CW-01E — migration/convergence order, not a second final authority

Follow the [source-audit consumer ownership and migration acceptance matrix](CW-01-SOURCE-AUDIT.md#a5-consumer-inventory-actual-authority-vs-target), migrate in sequence and verify each stage before turning off a legacy caller.

1. **Internal canonical handoff:** keep existing `canonicalDashaAnalysis` as sole C9 verdict. For `careerReasoningHierarchy` accept/reuse canonical resolution instead of reconstructing from effect-only dashaTimings; compatibility shape remains derived. C11 natal/activation/final policies unchanged. Map final manifestation values from C11, not old CW-01 strength.
2. **Timing bridge:** inventory all `buildCareerDashaSynthesis`, `synthesizeCareerDashaPlanetary`, `calculatePlanetaryScores` callers. Migrate `careerTransitSynthesis`/timing/legacy manifestation and trace to validated canonical C9 facts + independent transit source facts. Require the audit A5 intervention test: freeze canonical natal/C9/C10/asOf and independent transit facts; vary/remove/contradict legacy CW-09 effects, factors, weights, confidence and refs. Capture and compare every actual C11 transit/timing input field (including availability and evidence/provenance), canonical evidence and final result. Include positive control of changed valid transit facts. Legacy CW-09 must not influence **any** C11 transit/timing input, not merely disappear from display. Prove legitimate baseline stability or record exact approved producer/root-cause baseline correction. Do not silently map null to negative/neutral or change transit methodology. Legacy response shape derived only from canonical data; unknown/unsupported weighted fields stay unavailable or deprecated, not zero-filled. Retire legacy calculation only after all authoritative consumers migrated, including tests/older imports.
3. **Evidence mapper and C11:** keep canonical mappability contract, source/semantic/occurrence separation and C4 promise guard. Validate every emitted C9 reference resolves canonically; provenance-only diagnostic refs stay available for technical/AI trace but never an extra vote. C11 confidence policy unchanged; no independent Dasha or D10 conclusion override. Assess availability vs excluded/conflicted evidence correctly, not scoring change.
4. **Unified product projection:** extend `domainTimingAdapter` and existing DTOs with canonical per-level assessment + combined hierarchy. `lifeAnalysisMapper`, `dashaCareerHierarchy`, `buildDashaTimingViewModel`, `productAnalysisMapper`, current/selected product services all consume same projection. Remove authoritative effect-only `combineTimingHierarchy` calls on Career path once migrated. Old snapshots lacking fields remain readable with explicit unavailable; do not reconstruct hierarchy from historical enum or displayed planet. Preserve existing selection IDs, evidence links, interval strings, legacy API optional shapes. Do not touch Wealth hierarchy.
5. **UI:** Detailed/Insights/Technical, Dasha timing view/Life Analysis and selected-period view must show actual MD/AD/PD planet/interval, individual linkage/role/condition and activation/direction, evidence availability, supporting/challenging/unresolved influences, common combined hierarchy resolution/rationale and limitations. Use FIX-10 term/status/fallback contracts for en/hi; missing data visible, no raw enums, no confidence score or extra reasoning in components. Technical retains raw provenance and IDs. Distinguish absence of period from active planet with unavailable evidence.
6. **AI/snapshots/export:** `aiContextFactory.buildCareerFact` must not call hierarchy resolver or expose legacy weighted result as activation decision; use same canonical C9 snapshot projection plus C11-only final facts. Retain typed evidence refs/rule IDs/diagnostics and active vs selected identity. Migrate trusted snapshot schema/optional fields and claim/evidence consumption as needed with explicit version review; preserve AI-00–05, DES selected evidence, consent/auth/governance, provider routing. Do not let LLM generate missing data, change deterministic effect/role/completeness or treat limits as negative. Export/snapshot JSON remains backwards compatible, no whole Horoscope embedding or import-time recalculation.

**E exit evidence:** before/after consumer matrix with each old use replaced or explicitly non-authoritative/deprecated, search proving no live competing Career calculation, view parity on identical canonical objects, current/selected scope isolation, legacy snapshot roundtrip without new fields, AI context equality and no mutation, C11 reference validation and FIX-01/FIX-11 baseline. Do not delete exported legacy functions/types until owner-approved API migration.

## 9. CW-01F — acceptance hardening

| Area | Required negative/positive regression cases |
|---|---|
| Temporal | Exact [start,end) boundary; correct lords and original dates; same asOf; all four fallback states in A2/D, stale embedded report forbidden for supplied unavailable or malformed/invalid state; legacy-only path validated; invalid/malformed/incomplete vs legacy identity; current/selected isolation, selected PD optional, preserved parent refs. |
| Independent levels | Same lord across levels/different periods, distinct lords/conditions, wrong planet identity, missing C5/C6, absent vs empty C8, no inferred domain roles; permutation determinism. |
| Evidence | Actual C5/C6 optional IDs kept; source reference vs occurrence vs rule vs output ID distinct; no generated rule IDs; explicit canonical root joins; exact duplicate collapse vs conflicting rows; no source loss or duplicate vote; rule/parent/period identities resolve. |
| Hierarchy | Exhaustive approved matrix with missing MD/AD/PD, nonactivating MD/AD with activating PD stays unresolved unless approved else; supportive AD under challenging MD favourable/neutral/adverse, absent/incomplete/wrong/conflicting relationship, unsupported combinations and rationale. |
| C4–C11 | Dasha no new promise; C8 expression not promise; D10 separate; C11 only final authority; C9 evidence mapping and reference integrity, no confidence/scoring policy change; canonical timing/transit input isolation from all CW-09 outputs (A5 intervention test, including absence/contradiction and positive control), not just legacy weights or displayed verdict. |
| FIX-11 | Dignity/combustion/Shadbala unchanged, node applicability and independent coverage axes; read-only planetary projection; no extra C6/C11 evidence, no cycles. |
| Consumers/UI | Canonical period effect, status, relationship/dominance, rationale, evidence and limitations identical across Career/Life/Dasha/selected views where applicable; missing fields explicit; en/hi parity and legacy optional DTOs; no raw enums or synthetic IDs. |
| AI | Trusted current/selected C9, same C11 conclusion, exact source refs, no legacy score as authoritative decision; claim grounding and no mutation/upgrade; existing authorization, consent and provider invariants. |
| Wealth | Existing Wealth domain/Dasha/D2/B-series regression; shared hierarchy compatibility preserved, no Career evidence imports, no Wealth outputs changed by Career-only convergence. |
| Baseline/golden | FIX-01 fixture, targeted FIX-06/09/10/11; compare exact pre/post canonical results. Log original/corrected/producer/root-cause/justification for intentional baseline differences, owner approves; no blind regeneration. |

### Verification commands (owner PowerShell; use .cmd)

At each PR record exact checked-out commit and actual output, including failures/skips. Use existing package scripts and standard config; focused command patterns may be refined to exact new test filenames added per PR.

```powershell
git rev-parse HEAD
npx.cmd vitest run src/engine/dasha src/engine/dashaInterpretation src/core/analysis
npx.cmd vitest run src/domain/career/careerDasha src/domain/reasoning/dashaHierarchy.test.ts src/domain/reasoning/dashaRelationshipAssessment.test.ts
npx.cmd vitest run src/domain/career/careerFinalSynthesis src/domain/career/planetaryQualification
npx.cmd vitest run src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix09Acceptance.test.ts src/product/analysis/__tests__/careerFix11PlanetaryQualificationAcceptance.test.ts
npx.cmd vitest run src/domain/career src/domain/wealth
npx.cmd vitest run src/product/life-analysis src/product/dasha-timing src/product/analysis src/components/career src/components/dasha
npx.cmd vitest run src/ai/context src/ai/selection src/ai/validation
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Also use existing server verify/selected period and Gate-0 certification workflows in the configured disposable environment (do not call actual external AI providers or expose credentials); exact SHA CI, browser/print/export acceptance as applicable. Owner retains manual local execution. Record run IDs, test counts where observed and actual logs; a skipped command is NOT RUN, a failing baseline is not a pass. Current audit CI root tests/linters passed but overall release gate has not. Do not assert successful owner execution unless reported.

### Final docs

Update audit and decision record with exact SHAs and approvals, add final `CW-01-CAREER-ACCEPTANCE-REPORT.md` (per-phase executed tests, intentionally changed baseline rows, remaining unresolved methodological states) and consumer migration checklist. Predictive validation is a separate empirical process and must be reported NOT ESTABLISHED unless real independently governed validation exists. No claims that passing software tests verifies predictions.

## 10. Immediate owner decisions / readiness

- Review the current-main audit, confirm the FIX-11 verification dependency and disposition of Gate-0 failure. Docs-only PR A does not waive this gate.
- For CW-01B, confirm DR-08 remains the authority, specifically DOES_NOT_ACTIVATE / DOES_NOT_ACTIVATE / ACTIVATES remains NOT_ASSESSED/null, or give an exact alternative with receipt. No implicit partial activation.
- Decide whether the proposed Career linkage/domain-role catalogue is approved, or explicitly retain role NOT_ASSESSED. Record source/rule IDs and required family coverage before any new role effects.
- Confirm source-state distinctions and migration of generated rule IDs/legacy numeric confidence (non-authoritative until migration). Existing canonical period IDs are reused; no new scheme needed.
- After A review, prepare decision-only B separately; pending FIX-11 targeted acceptance/release-gate disposition blocks B hierarchy code and C–F production edits. Each predecessor must be reviewed and approved.

The target is one C9 activation assessment and one C11 final Career conclusion authority. Correct unresolved states and limitations are valid outputs, not gaps to be concealed by additional weights or invented evidence.

## CW-01D execution checkpoint — 2026-12-30

Fresh main `05c4b86c9b51cb5f134b28b0129376ec594631ec` (PR #222 merged). Branch `feat/cw-01d-canonical-c9-integration` created directly from main. [Stage 0 gate and validation ledger](CW-01D-VALIDATION-REPORT.md) and [Phase 1 audit](CW-01-SOURCE-AUDIT.md#cw-01d--fresh-main-pre-implementation-audit-2026-12-30) are recorded. FIX-11 targeted owner acceptance and release-gate disposition not recorded; exact-main CI failed Gate-0 parity/certification. **Only preparation/audit allowed.** No A-T01/A-T02 closure, no implementation candidate, no new methodology or domain approval. After recorded owner acceptance/disposition and fresh-main check, execute the four requested commits in order: (1) temporal discriminator + pre-dereference chain validation; (2) validated per-level C9 evidence and hierarchy reuse; (3) selected scope and current C11 isolation; (4) tests, actual exact-SHA results and documentation. Reuse existing AnalysisTemporalState, assessor, resolver and assembler. The D-AC mapping in the report is a proposed traceability checklist, not a second hierarchy oracle. Keep release certification separate from engineering and pending DR-05/DR-06.

### Narrow development authorization — A-T01/A-T02 (2026-12-30)

The prior Stage 0 production block is superseded only for the explicitly authorized two temporal defects, on fresh main `9edc7e8507fc690e589629df302541f41ec4dc5f`. Candidate `8b08aefb84ba716ed7e5ad309add8078fede3d8c` (PR #225) resolves the single temporal input boundary and original active-chain checks; scoped regression passed. No new rule, hierarchy table, authority, evaluation weight or consumer migration. See the validation report for original/corrected behavior and actual checks. Broader CW-01D integration/evidence identity and CW-01E migration remain subject to their own gates; FIX-11 R1–R5 targeted acceptance pending, Gate-0 independent blocker, DR-05/DR-06 not approved, no release/deployment permission.

### CW-01E staged candidate

Owner requested development with manual execution and no assistant CI/test/build runs. Fresh main `7e8efa4b9ffb8914ad76b7c187691febd8cdbae0`, E-01 candidate `53509fabd8816416d44053686ce788bc66942305`. [E-01 validation and A5 inventory](CW-01E-VALIDATION-REPORT.md). E-01 authored, not execution-verified; owner acceptance required before E-02 changes (entire timing input A5 intervention and positive control). E-03–07 remain gated. Remote release certification remains separate.
