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
