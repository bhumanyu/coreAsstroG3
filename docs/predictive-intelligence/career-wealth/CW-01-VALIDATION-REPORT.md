# CW-01E — Wealth Per-Planet Dasha Validation Report

**Status:** IMPLEMENTED — APPROVAL PENDING  
**Base SHA:** `8f926f0524638c723dc9df88f261891a0f353161`  
**Branch at reconnaissance:** `main`  
**CW-01E implementation commit SHA:** `39330b28634e36f9b7d0931268ad8d3364d609dc`
**CW-01F candidate commit SHA:** `da39177e22b3a798895b3332b824c78021e46725`
**Source/test patch SHA-1:** `d7f2d8167bf0ca7bd359656e7c400c7a3ef38d59`  
**CW-01E criterion source:** Not present in the supplied brief or repository at the base revision

This report records the CW-01E implementation and engineering validation. It does not approve Wealth roles or activation rules, establish predictive validity, or change CW-05 authority.

## 1. Reconnaissance and source flow

The base worktree was clean. The following producer-to-consumer path was verified:

1. `evaluateWealthDashaTiming` emits existing `WealthTimingEvidence` observations for the active MD/AD/PD lords. Each row carries period level, planet, reason, recorded Wealth houses, and at most one `relevanceType`; the producer does not provide source-completeness state or a target Wealth house for a lord-aspect-only observation.
2. `produceWealthDomainEvidence` wraps producer observations as Wealth evidence rows with an existing evidence-row ID and `WEALTH_DASHA_TIMING_001` rule identity.
3. `wealthPerPlanetDashaAdapter` validates canonical active-period identity and maps the producer row ID into `sourceEvidenceId`; it does not synthesize period or evidence identities.
4. `wealthDashaEvaluator` scopes rows to the same period level and planet, retains recognized candidates, and filters dimension evidence by recorded house.
5. `WealthDomainInterpreterV2` passes the canonical per-planet assessments and Wealth-owned MD/AD positions to `wealthReasoningHierarchy`, which uses the shared Dasha hierarchy resolver without the legacy compatibility baseline.
6. `selectedWealthDashaActivation.ts` remains a separate selected-period path and was not wired or changed.
7. CW-05 final synthesis remains separate and unchanged. The new assessments do not mutate `WealthNatalPromise`, `WealthInterpretationConclusion`, or CW-05 inputs.

### Producer and source-family matrix

| Producer/source | Output and planet association | Semantic / occurrence / rule identity | Completeness signal | Current consumer | Missing fields or boundary |
|---|---|---|---|---|---|
| Static Wealth rules (`WEALTH_RULES`, theme producer) | `ThemeInterpretationEvidence<WealthEvidenceFamily>` rows; optional planet/house and related evidence | Each evidence row carries its producer `id`, `ruleId`, family, and optional timing/transit/varga detail | `produceWealthEvidence` exposes dataset `COMPLETE` / `PARTIAL` / `INSUFFICIENT` based on input availability and records rule errors | Wealth theme interpretation and Wealth domain evidence producer | Dataset completeness does not certify completeness of each Dasha linkage source |
| Wealth domain producer adapter (`wealthEvidenceProducer.ts`) | `WealthEvidenceProducerRecord[]`; copies evidence rows into the domain-facing contract | Preserves evidence `id`, `ruleId`, family, planet/house references, and timing evidence | Returns reference-dataset availability and completeness metadata from the existing producer | `wealthEvidenceMapper.ts`, V2 hierarchy, and existing CW-05 assembly | No domain-owned per-planet Dasha role/condition rules |
| `evaluateWealthDashaTiming` | `WealthTimingEvidence[]`; one observation for each active MD/AD/PD planet with a matching candidate | Period level, planet, one primary `relevanceType`, reason, and recorded houses; `produceWealthDomainEvidence` assigns row `id` and `WEALTH_DASHA_TIMING_001` | None for the set of linkage sources checked | Wealth domain producer, then the adapter | No linkage completeness signal; only one primary `relevanceType`; lord-aspect-only rows have no target house for dimension attribution |
| Wealth evidence mapping (`wealthEvidenceMapper.ts`) | `DomainEvidence` rows with family, phase, dimension, timing, and relationships | Preserves source occurrence IDs and producer rule IDs; canonical semantic identity is represented separately | Uses existing dataset completeness; does not establish Dasha linkage completeness | `wealthReasoningHierarchy`, legacy timing path, CW-05 | Does not define approved Dasha role/condition/activation semantics |
| Wealth per-planet adapter | Canonical period records plus bounded legacy timing observations | Canonical period and parent IDs pass through validation; actual source evidence-row ID is now retained as `sourceEvidenceId` | Canonical report identity/completeness is validated; linkage-source completeness remains unavailable | Wealth per-planet evaluator in theme and V2 paths | No `NOT_LINKED` conclusion can be derived from an absent candidate |
| Shared Dasha hierarchy | MD/AD/PD timing inputs and a Wealth-owned MD/AD relationship assessment | Uses actual per-planet evidence IDs; relationship has no source evidence IDs because `PlanetFact` does not expose them | Missing positional data remains partial/unavailable | `wealthReasoningHierarchy.ts` | No new hierarchy rules or approved Wealth effects; unapproved combinations remain unresolved |
| Wealth family-to-dimension mapping | Existing source families: 2nd house/lord, 11th house/lord, 9th house/lord, 5th house/lord | Existing Wealth family and rule identities | Existing source family availability only | Wealth evidence mapper and per-planet evaluator | Dasha candidate mapping uses recorded houses: 2→Accumulation, 11→Gains, 9→Fortune, 5→Speculation; no text-derived attribution |
| D2 / CW-05 | D2 remains unavailable; CW-05 remains Wealth final authority | Existing Wealth identities only | D2 `UNAVAILABLE`; CW-05 inputs remain existing | Existing Wealth final synthesis | No D2 promotion and no direct new per-planet activation feed into CW-05 |

## 2. Requirement gap analysis

| Requirement | Status | Evidence / limitation |
|---|---|---|
| Reuse canonical period adapter and reject invalid/incomplete identities | IMPLEMENTED | Existing adapter validation remains the only period-identity boundary. |
| Preserve existing Dasha evidence-row identity | IMPLEMENTED | Adapter passes the emitted row ID unchanged; evaluator preserves it in candidates and dimension evidence. |
| Assess the four existing linkage candidate types | PARTIAL | Recognizes only recorded `WEALTH_LORD`, `WEALTH_HOUSE_OCCUPANT`, `WEALTH_HOUSE_ASPECT`, and `WEALTH_LORD_ASPECT` values. It does not parse reason text or infer unreported candidate types. |
| Emit `NOT_LINKED` only after complete sources | BLOCKED BY PRODUCER | No linkage-source completeness signal exists; absence stays `NOT_ASSESSED`. |
| Attribute all candidates to a Wealth dimension | BLOCKED BY PRODUCER | Lord-aspect-only evidence has no target house; it remains unassigned rather than inferred from text. |
| Isolate evidence independently per Wealth dimension | IMPLEMENTED | Dimension evidence is filtered by recorded houses using the existing 2/11/9/5 family mapping. |
| Preserve role, condition, direction, effect, and diagnostic states independently | PARTIAL | Dimensions retain separate fields and diagnostics. Role/condition rules and approved activation effects remain undefined. |
| Integrate per-planet assessments with the shared hierarchy | IMPLEMENTED, BOUNDED | Canonical per-planet assessments and Wealth-owned MD/AD positions are passed through `wealthReasoningHierarchy.ts`; no legacy compatibility fallback is used on this path. |
| Allow unapproved rows or PD to manufacture/erase activation | BLOCKED BY OWNER / NOT IMPLEMENTED | Production catalogue and approval registry remain empty; unresolved assessments cannot create an effect. |
| Preserve selected-period isolation | IMPLEMENTED / UNCHANGED | `selectedWealthDashaActivation.ts` was not modified or connected to the current-period path. |
| Preserve CW-05, D2, and domain separation | IMPLEMENTED / UNCHANGED | No CW-05, D2, Career, C11, or producer semantics were changed. |
| E01–E30 criterion-by-criterion verification | BLOCKED BY MISSING SPECIFICATION | The criterion definitions were not supplied or found at the base revision; the ledger below does not invent them. |

## 3. Changed files

**Production**

- `src/domain/wealth/wealthDasha/wealthDashaTypes.ts`
- `src/domain/wealth/wealthDasha/wealthDashaEvaluator.ts`
- `src/domain/wealth/wealthReasoningHierarchy.ts`
- `src/domain/wealth/WealthDomainInterpreterV2.ts`
- `src/engine/themeInterpretation/wealthPerPlanetDasha/wealthPerPlanetDashaAdapter.ts`
- `src/engine/themeInterpretation/wealthThemeInterpretation.ts`

**Tests**

- `src/domain/wealth/wealthDasha/wealthPerPlanetDashaEvaluator.test.ts`
- `src/domain/wealth/wealthReasoningHierarchy.test.ts`
- `src/domain/wealth/WealthDomainInterpreterV2.test.ts`
- `src/engine/themeInterpretation/wealthPerPlanetDasha/wealthPerPlanetDashaAdapter.test.ts`
- `src/engine/themeInterpretation/tests/wealthThemeInterpretation.test.ts`

**Documentation**

- `docs/predictive-intelligence/career-wealth/CW-01-PER-PLANET-DASHA-CONTRACT.md`
- `docs/predictive-intelligence/career-wealth/CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md`
- `docs/predictive-intelligence/career-wealth/CW-01-VALIDATION-REPORT.md`

## 4. E01–E30 acceptance ledger

The CW-01E brief did not include E01–E30 criterion text, and no such table was found in the repository at the base revision. Each row is therefore pending specification; no criterion meaning or pass result is inferred.

| Criterion | Status | Reason |
|---|---|---|
| E01 | PENDING | Criterion text not provided |
| E02 | PENDING | Criterion text not provided |
| E03 | PENDING | Criterion text not provided |
| E04 | PENDING | Criterion text not provided |
| E05 | PENDING | Criterion text not provided |
| E06 | PENDING | Criterion text not provided |
| E07 | PENDING | Criterion text not provided |
| E08 | PENDING | Criterion text not provided |
| E09 | PENDING | Criterion text not provided |
| E10 | PENDING | Criterion text not provided |
| E11 | PENDING | Criterion text not provided |
| E12 | PENDING | Criterion text not provided |
| E13 | PENDING | Criterion text not provided |
| E14 | PENDING | Criterion text not provided |
| E15 | PENDING | Criterion text not provided |
| E16 | PENDING | Criterion text not provided |
| E17 | PENDING | Criterion text not provided |
| E18 | PENDING | Criterion text not provided |
| E19 | PENDING | Criterion text not provided |
| E20 | PENDING | Criterion text not provided |
| E21 | PENDING | Criterion text not provided |
| E22 | PENDING | Criterion text not provided |
| E23 | PENDING | Criterion text not provided |
| E24 | PENDING | Criterion text not provided |
| E25 | PENDING | Criterion text not provided |
| E26 | PENDING | Criterion text not provided |
| E27 | PENDING | Criterion text not provided |
| E28 | PENDING | Criterion text not provided |
| E29 | PENDING | Criterion text not provided |
| E30 | PENDING | Criterion text not provided |

## 5. Validation results

The pre-change baseline was recorded at base SHA `8f926f0524638c723dc9df88f261891a0f353161`: 26 files and 394 tests passed for the Wealth/theme suites; `npx tsc --noEmit` passed.

| Command | Result |
|---|---|
| `npx vitest run src/domain/wealth/wealthDasha/wealthPerPlanetDashaEvaluator.test.ts src/domain/wealth/wealthReasoningHierarchy.test.ts src/engine/themeInterpretation/wealthPerPlanetDasha/wealthPerPlanetDashaAdapter.test.ts src/engine/themeInterpretation/tests/wealthThemeInterpretation.test.ts src/domain/wealth/WealthDomainInterpreterV2.test.ts` | PASS — 5 files, 155 tests |
| `npx vitest run src/domain/wealth src/engine/themeInterpretation` | PASS — 26 files, 403 tests |
| `npx tsc --noEmit` | PASS — exit code 0 |
| `git diff --check` | PASS — exit code 0 |

No test failures were observed in the full Wealth/theme run; there were no candidate regressions to classify against the base results.

### Review follow-up for `b675191f`

The follow-up implementation is committed as `39330b28634e36f9b7d0931268ad8d3364d609dc`. It documents `timingHierarchy` as a non-dimensional compatibility summary, validates canonical period IDs and MD→AD→PD parent chains, aggregates assessment and relationship diagnostics, validates relationship house positions, and pins the overall-linkage/per-dimension-linkage distinction. Production linkage, activation, catalogue, and approval semantics are unchanged.

| Command | Result |
|---|---|
| `npx vitest run src/domain/wealth/wealthReasoningHierarchy.test.ts src/domain/wealth/wealthDasha/wealthPerPlanetDashaEvaluator.test.ts` | PASS — 2 files, 56 tests, exit code 0 |
| `npx vitest run src/domain/wealth src/engine/themeInterpretation` | PASS — 26 files, 414 tests, exit code 0 |
| `npx tsc --noEmit` | PASS — exit code 0 |
| `git diff --check` | PASS — exit code 0 |

The full-suite count is 11 tests above the prior 403-test CW-01E run. No failures were observed. CI was not inspected for this follow-up SHA.

## 6. Remaining limitations and owner decisions

- The Wealth Dasha producer must expose linkage-source completeness before an empty candidate set can mean `NOT_LINKED`.
- The producer must provide target-house attribution for `WEALTH_LORD_ASPECT` before that candidate can be assigned to a specific dimension.
- The Wealth owner must define and approve role, condition, direction, and activation entries with actual rule IDs, source families, and durable approval receipts. The production catalogue and approval registry remain empty.
- `PlanetFact` exposes position but no source occurrence IDs; the MD/AD relationship therefore preserves an empty source-ID list and its existing unavailable-provenance diagnostic.
- Per-planet assessments are additive to the existing Wealth outputs. CW-05 continues to use its existing `WealthTimingSynthesis` inputs; no new role or activation semantics are forwarded to CW-05.
- E01–E30 remain unverifiable until their authoritative criterion text is supplied.
- The review follow-up candidate is committed at `39330b28634e36f9b7d0931268ad8d3364d609dc`; CI status for this SHA has not been checked.

## 7. CW-01F audit and validation addendum

**Baseline:** `0f8373c8da514fa3720129fdd61bcf6ecc135a78`
**Candidate:** `da39177e22b3a798895b3332b824c78021e46725`
**Approval status:** unchanged — IMPLEMENTED / APPROVAL PENDING.

At reconnaissance, `HEAD` was exactly the requested baseline, it was an ancestor of itself, the worktree was clean, and no intervening commits touched `dashaHierarchy.ts`, `dashaRelationshipAssessment.ts`, `wealthReasoningHierarchy.ts`, or `careerReasoningHierarchy.ts`.

### Contract-to-code matrix

| Contract row / invariant | Implementing branch | Verification |
|---|---|---|
| §2.1 `DOES_NOT_ACTIVATE / SUPPORTS / Any PD` | `dashaHierarchy.ts`: non-activating MD + AD `SUPPORTS` branch | Exhaustive 6,561-case matrix; PD invariance across all nine effects |
| §2.1 unapproved activating, partial, strong-support, non-activating, challenge, contradiction, and other AD rows | Non-activating-MD switch and fail-closed fallback | Exhaustive matrix; focused unapproved-row tests |
| §2.1 unknown and insufficient AD states | Non-activating-MD unresolved branches | Exhaustive matrix |
| §2.2 challenging MD + supportive AD with favourable / neutral relationship | Relationship-qualified bounded-AD branch and `concurrentChallenge` construction | Exhaustive matrix; all three supportive AD effects × all PD effects |
| §2.2 challenging MD + supportive AD with adverse relationship | Adverse suppression branch | Exhaustive matrix; all three supportive AD effects × all PD effects |
| §2.2 challenging MD + supportive AD with missing / insufficient / unassessed / unavailable / partial relationship | `relationshipStatus` mapping and unresolved preservation | Exhaustive matrix covering all nine relationship modes |
| §2.2 challenging MD with non-supportive AD | AD-specific unresolved cases and unapproved-effect fallback | Exhaustive matrix; focused challenging-MD cases |
| §2.3 unknown / insufficient MD and other MD effects without a frozen row | Early unresolved branches and generic unapproved fallback | Exhaustive matrix |
| §4 result fields, exact source IDs, diagnostics, and subordinate preservation | `makeResult`, `preservedUnresolved`, `refinements` | Exhaustive field-by-field matrix; empty/multiple/repeated ID and frozen-object tests |
| Relationship assessment identity and completeness mapping | `relationshipStatus` rejects planet mismatch first, then maps unavailable, partial/insufficient, unassessed, and complete positional classes | Exhaustive relationship-state matrix and existing relationship-assessment tests |

The exhaustive resolver test covers all 9 `TimingActivationEffect` values for MD × AD × PD against the 9 specified relationship modes (6,561 combinations). It asserts original level effects and IDs, final effect/status, governing and dominant levels, relationship assessment, concurrent challenge, both refinements, and exact diagnostic codes.

### Compatibility-baseline call-site audit

| Call site / reference | Classification |
|---|---|
| `careerReasoningHierarchy.ts` compatibility branch | Was a canonical-path violation: `CareerDomainInterpreterV2` supplies canonical C9 per-level effects. The hierarchy now retains the legacy default for old direct callers, while `CareerDomainInterpreterV2` explicitly disables it. |
| `wealthReasoningHierarchy.ts` dimension and top-level fallback branches | Legitimate legacy fallback when canonical per-planet assessments are omitted. `WealthDomainInterpreterV2` always supplies the evaluator's assessment array (including an empty array), so production uses the strict resolver. |
| `dashaHierarchy.ts` option and compatibility implementation | Intentional opt-in legacy baseline; resolver itself remains unchanged. |
| `dashaHierarchy.test.ts` compatibility cases | Explicit tests of the legacy option and strict-vs-compatibility distinction. |
| `dashaHierarchyUtils.ts` and `dashaCareerHierarchy.ts` / `dashaWealthHierarchy.ts` | Deprecated compatibility projection uses the resolver without the baseline option; no opt-in. |
| `careerDashaActivation.ts` and `selectedWealthDashaActivation.ts` | Canonical current and selected paths call the resolver without the baseline option; no opt-in. |
| `aiContextFactory.ts`, `selectedPeriodSynthesis.ts`, `productAnalysisMapper.ts` | Projection/mapping only; no resolver invocation or compatibility-baseline option. |

### Relationship completeness mapping

| Relationship input | Resolver status |
|---|---|
| Assessment missing; completeness or positional class `UNAVAILABLE` | `UNAVAILABLE` (missing assessment also emits its unavailable diagnostic) |
| Completeness `PARTIAL` or positional class `INSUFFICIENT_DATA` | `INSUFFICIENT_DATA` |
| Positional class `UNASSESSED` | `NOT_ASSESSED` |
| Complete positional class `FAVOURABLE`, `NEUTRAL`, or `ADVERSE` | `RESOLVED` |
| Completeness outside the declared enum | `INSUFFICIENT_DATA` with `DASHA_HIERARCHY_RELATIONSHIP_COMPLETENESS_INVALID` |
| MD/AD planet mismatch | `INSUFFICIENT_DATA` with `DASHA_RELATIONSHIP_IDENTITY_MISMATCH`, checked before status mapping |

### Validation results

| Command | Result |
|---|---|
| `npx vitest run src/domain/reasoning/dashaHierarchy.test.ts` | PASS — 1 file, 52 tests, exit code 0 |
| `npx vitest run src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/career/careerReasoningHierarchy.test.ts` | PASS — 2 files, 141 tests, exit code 0 |
| `npx vitest run src/domain/reasoning src/domain/career/careerDasha src/domain/career/careerFinalSynthesis src/domain/wealth src/domain/career/canonicalCareerEvidenceMapper.test.ts` | PASS — 30 files, 1,427 tests, exit code 0 |
| `npx tsc --noEmit` | PASS — exit code 0 |
| `git diff --check` | PASS — exit code 0 |

All requested suites passed against the candidate; no failures required baseline triage. No resolver decision rows, effect vocabulary, C11/CW-05 behavior, IDs, periods, scoring, or D2 semantics changed. The only production correction prevents the canonical Career interpreter from using the legacy baseline; legacy direct callers retain compatibility behavior. CI was not inspected for this candidate SHA.

## 8. CW-01G integration audit addendum

**Requested baseline:** `3e09c3d5575d190d4e61895c55cf8a4aa12fec7b`
**Baseline ancestry:** PASS — baseline is an ancestor of the inspected checkout.
**Baseline worktree:** clean before CW-01G edits.
**Inspected HEAD:** `62d687f59d2dbcadf24700d3e7b9770187c039f9`
**Candidate:** uncommitted worktree based on the inspected HEAD; no commit was created, as required.
**Candidate source/test patch SHA-1 (against inspected HEAD; report excluded):** `422c4b8e4750ba4ab37ca11685a48c37fd1a65a1`
**Semantic-change declaration:** none expected; production hierarchy, C9/C11, Wealth/CW-05, matrices, and selected-period semantics were not changed.

The only CW-relevant difference between the requested baseline and inspected HEAD is the optional `userQuestion` field forwarded into AI context by `src/ai/context/aiContextFactory.ts`. It does not read or alter `TimingHierarchyResult`. No Career/Wealth domain source, resolver, matrix, or CW-01 validation snapshot changed between those commits.

### 8.1 Source-to-consumer inventory

| Domain / source | Identity and data flow | Current consumer(s) | Boundary / classification |
|---|---|---|---|
| Career C9 canonical periods | `buildCareerDashaAnalysis` builds canonical MD/AD/PD and evidence; `CareerDomainInterpreterV2` supplies those per-level effects and IDs to `evaluateCareerReasoningHierarchy` with `useLegacyDashaCompatibility: false`. | `careerReasoningHierarchy.ts` resolves the strict hierarchy; `CareerDomainInterpreterV2` passes canonical C9 analysis into canonical C11 and stores the CW-01 hierarchy only as an internal artifact. | Strict on canonical interpreter path. The CW-01 compatibility result does not replace C9 or become a C11 input. C11 timing continues to derive from the existing C9/CW-09 path. |
| Career C11 | Canonical C4–C10 data, including C9, is assembled into `canonicalC11Input`; C11 is built for evidence validation, and again with existing `careerTimingSynthesis`. | `canonicalCareerFinalSynthesis`, evidence-continuity validation, Career output and its report/AI projections. | C11 remains the authoritative conclusion; no C11 behavior or input semantics changed. |
| Wealth current-period Dasha adapter | `evaluateWealthPerPlanetDashaFromContext` adapts canonical periods and existing producer observations; assessment evidence retains source occurrence IDs. | `WealthDomainInterpreterV2` passes `perPlanetDashaEvaluation.assessments` and the Wealth-owned MD/AD relationship to `evaluateWealthReasoningHierarchy`. | The property is passed even when the array is empty. Empty means canonical strict mode with unavailable rows; omitted means legacy compatibility fallback. No catalogue or registry was populated. |
| Wealth dimensions | Each selected canonical assessment is converted to separate MD/AD/PD inputs for ACCUMULATION, GAINS, FORTUNE, and SPECULATION; each dimension resolves independently. | `dimensionResults`, then existing Wealth dimension output and CW-05 assembly. | Strict per-dimension resolution; no cross-dimension activation rule is introduced. |
| Wealth top-level `timingHierarchy` | When canonical assessments are supplied, this remains a non-dimensional unresolved compatibility summary because no approved aggregation rule exists. | It is read internally by `wealthReasoningHierarchy.ts` for conflict resolution, final strength, current activation/pressure, and the returned summary. | **Tracked blocker:** this stub is still a consumer input to overall Wealth synthesis. It remains unresolved in canonical mode today, but removing or replacing this dependency requires an approved Wealth aggregation contract. |
| Career selected-period activation | `selectedCareerDashaActivation.ts` accepts selected-period context and is implemented as an API/test path; the Career interpreter explicitly documents that production wiring is not active pending PBA-07. | Selected-period synthesis only when supplied by its caller. | Not a current-period path; selected Career production wiring is not claimed. PBA-07 remains out of scope. |
| Wealth selected-period activation | `evaluateSelectedWealthPeriodActivation` derives period identities and evidence from the selected context and calls the strict resolver only when the selected pair is linked. | `buildSelectedPeriodSynthesis`; then product/AI projection and selected-period report rendering. | Isolated from current-period assessments; validates context and activation-period identity and fails closed. |
| Shared compatibility/projection utilities | `dashaHierarchyUtils.ts` is a deprecated typed projection over the resolver. `aiContextFactory`, `selectedPeriodSynthesis`, and `productAnalysisMapper` project selected-period fields without invoking the resolver. | Selected-period AI context, product view-model, and report UI. | No recalculation. Nullable effect/status, hierarchy levels, diagnostic codes, and evidence references are carried through their selected-period shapes. |

### 8.2 Resolver call-site compatibility audit

| Call site | Classification | Evidence / result |
|---|---|---|
| `src/domain/career/careerReasoningHierarchy.ts:252-256` | Dual-mode API for legacy direct callers and strict canonical callers. | Verified `src/domain/career/CareerDomainInterpreterV2.ts:638` passes `useLegacyDashaCompatibility: false`; integration test now asserts the returned hierarchy has no compatibility-baseline diagnostic. |
| `src/domain/wealth/wealthReasoningHierarchy.ts:367-368` | Strict when canonical dimension inputs exist; compatibility baseline only when those inputs are omitted. | An explicit empty assessment array still creates a selection and uses the strict resolver. |
| `src/domain/wealth/wealthReasoningHierarchy.ts:535-545` | Strict non-dimensional stub when a canonical assessment list is present; baseline fallback when it is omitted. | Canonical interpreter always passes the evaluator's assessment array. Stub is intentionally unresolved; its internal downstream reads are tracked above. |
| `src/domain/career/careerDasha/careerDashaActivation.ts:625` | Strict. | Resolver called without compatibility option; current Career C9 activation path. |
| `src/domain/wealth/selectedWealthDashaActivation.ts:492` | Strict. | Resolver called without compatibility option and with selected-pair relationship identity. |
| `src/product/life-analysis/dashaHierarchyUtils.ts:111` | Strict deprecated compatibility projection. | No opt-in compatibility baseline; projection does not add rules. |
| `src/domain/reasoning/dashaHierarchy.test.ts` resolver calls | Direct strict and explicitly opted-in compatibility test cases. | Frozen matrix, unapproved rows, preservation, and strict/compatibility distinction are covered; approved rows are also checked for PD invariance. |

### 8.3 Test plan and coverage map

| Workstream | Exact source / invariant | Existing or added test target |
|---|---|---|
| A — Career strictness | `CareerDomainInterpreterV2.ts` canonical `false`; `careerReasoningHierarchy.ts` strict branch; resolver must not use a baseline fallback. | `CareerDomainInterpreterV2.test.ts`, `careerReasoningHierarchy.test.ts`, `dashaHierarchy.test.ts`; canonical C11 evidence-continuity assertions remain in `CareerDomainInterpreterV2.test.ts` and golden Career acceptance. Added assertion that the production hierarchy result contains no compatibility-baseline diagnostic. |
| A — Frozen/unapproved rows | `domain/reasoning/dashaHierarchy.ts` frozen matrix and fail-closed paths. | `src/domain/reasoning/dashaHierarchy.test.ts` exhaustive MD×AD×PD/relationship matrix, approved-row PD invariance, and explicit unapproved-row tests. |
| B — Empty-vs-omitted Wealth input | `WealthDomainInterpreterV2.ts:353-364`, `wealthReasoningHierarchy.ts:466-548`. | `WealthDomainInterpreterV2.test.ts` now stubs an empty canonical evaluation and asserts an empty array reaches the hierarchy without the legacy-baseline diagnostic; `wealthReasoningHierarchy.test.ts` covers omitted versus `[]`. |
| B — Four dimensions and source isolation | `wealthReasoningHierarchy.ts:305-380, 453-548`; source evidence IDs are selected per dimension. | `wealthReasoningHierarchy.test.ts` now verifies an approved activation in ACCUMULATION does not transfer effects or source IDs to the other three dimensions. Existing Wealth tests cover evidence family/dimension attribution and Career-marker exclusion. |
| B — CW-05 boundary | `WealthDomainInterpreterV2.ts` CW-05 assembly and final synthesis; no CW-05 production file changed. | `WealthDomainInterpreterV2.test.ts`, `src/domain/career/__tests__/cw05dWealthIsolation.test.ts`, and golden acceptance. |
| D — Selected-period isolation | `selectedCareerDashaActivation.ts`, `selectedWealthDashaActivation.ts`, `selectedPeriodSynthesis.ts`. | `selectedCareerDashaActivation.test.ts`, `selectedWealthDashaActivation.test.ts`, `selectedPeriodSynthesis.test.ts`; tests cover invalid context, period identity, no mutation, and fail-closed selected inputs. Career production wiring remains not active pending PBA-07. |
| E — Projection preservation | `selectedPeriodSynthesis.ts`, `aiContextFactory.ts`, `productAnalysisMapper.ts`, `SelectedPeriodReport.tsx`. | `selectedPeriodProjection.test.ts`, `productAnalysisMapper.dasha.test.ts`, `selectedPeriodSynthesis.test.ts`, and report component contract. No downstream caller of `CareerInternalArtifacts.cw01DashaTimingHierarchy` was found beyond the assignment and tests. |
| F — Cross-domain isolation | Canonical Career evidence mapper and Wealth evidence producer remain distinct; output projection paths are independent. | `themeOutputIsolation.test.ts` now perturbs only Career evidence and then only Wealth evidence, asserting the other domain's conclusion/projection remains identical. `stage1Traceability.test.ts` checks domain-scoped IDs; CW-05D has the complementary Career-only → Wealth unchanged regression. |
| F — Golden acceptance | `src/acceptance/goldenAcceptance.test.ts`, Career golden acceptance, Wealth snapshot. | Executed; one full-Wealth snapshot failed and is classified below. No snapshot was updated. |

The request names G01–G40 but supplies no criterion text or numbered criterion definitions, and the repository contains no CW-01G acceptance list. The master prompt is not available here as a 40-item list. Therefore no criterion-to-source/test association can be responsibly inferred. Each item remains pending:

| Criterion | Status | Source/test mapping |
|---|---|---|
| G01 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G02 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G03 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G04 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G05 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G06 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G07 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G08 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G09 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G10 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G11 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G12 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G13 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G14 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G15 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G16 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G17 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G18 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G19 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G20 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G21 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G22 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G23 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G24 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G25 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G26 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G27 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G28 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G29 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G30 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G31 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G32 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G33 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G34 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G35 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G36 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G37 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G38 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G39 | PENDING | Authoritative criterion text unavailable; mapping pending. |
| G40 | PENDING | Authoritative criterion text unavailable; mapping pending. |

### 8.4 Validation results and triage

| Command / evidence | Result |
|---|---|
| `git merge-base --is-ancestor 3e09c3d5575d190d4e61895c55cf8a4aa12fec7b HEAD` | PASS — exit code 0. |
| Initial `git status --porcelain=v1` | PASS — empty; clean before edits. |
| `npx vitest run src/domain/reasoning/dashaHierarchy.test.ts src/domain/career/careerReasoningHierarchy.test.ts src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/wealth/wealthReasoningHierarchy.test.ts src/domain/wealth/WealthDomainInterpreterV2.test.ts` | PASS — 5 files, 311 tests, exit code 0. |
| `npx vitest run src/domain/career/careerDasha/selectedCareerDashaActivation.test.ts src/domain/wealth/selectedWealthDashaActivation.test.ts src/domain/synthesis/selectedPeriodSynthesis.test.ts src/ai/context/selectedPeriodProjection.test.ts src/product/analysis/productAnalysisMapper.dasha.test.ts` | PASS — 5 files, 250 tests, exit code 0. |
| `npx vitest run src/acceptance/goldenAcceptance.test.ts src/domain/career/__tests__/goldenCareerAcceptance.test.ts src/domain/careerWealth/themeOutputIsolation.test.ts src/domain/career/__tests__/cw05dWealthIsolation.test.ts src/integration/stage1/stage1Traceability.test.ts` | FAIL — 4 files passed; 1 failed; 103 passed / 1 failed; exit code 1. |
| Failing golden: `CW-05D Wealth isolation regression > canonical Wealth V2 interpretation is byte-for-byte identical to the pre-CW-05D baseline` | Snapshot mismatch. The test, expected snapshot, and resolver/Wealth production inputs are unchanged between requested baseline and inspected HEAD; candidate edits only add tests and this report. Classified as baseline-equivalent/pre-existing, not a CW-01G semantic change. The snapshot was not refreshed; exact historical source of this mismatch remains unverified. |
| `npx tsc --noEmit` | PASS — exit code 0 after the final test changes. |
| `git diff --check` | PASS — exit code 0 before final report update; rerun after report update. |
| CI status for commits `da39177e` and `3e09c3d5`; CI run `#1385` / Browser Acceptance `#329` | NOT_RUN — GitHub commit lookups and Actions run/list endpoints returned 404; no run URLs/logs were supplied. No pass/fail status or failure cause is inferred. |

### 8.5 Separated blockers

**Approval / evidence blockers**

- CW-01G sign-off remains blocked until authoritative G01–G40 criterion text is supplied and each item is mapped to the source and test target.
- Remote CI and Browser Acceptance evidence remains unavailable; named runs are NOT_RUN, not classified as pass or fail.
- One existing full-Wealth snapshot comparison fails against its recorded pre-CW-05D snapshot. No snapshot update is accepted without classifying the change against the frozen matrix.

**Tracked architecture / scope blockers**

- Wealth's non-dimensional top-level `timingHierarchy` stub is consumed internally by overall synthesis while canonical per-dimension results remain independent. It is unresolved in canonical mode; no aggregation rule is approved.
- Career selected-period activation is not wired into production pending PBA-07. This work verifies the API/tests only and does not wire scope.
- Catalogue/registry approvals, D2, C11 semantics, CW-05 semantics, and hierarchy-matrix changes are out of scope and unchanged.
