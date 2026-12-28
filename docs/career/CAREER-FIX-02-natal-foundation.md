# CAREER-FIX-02 — Natal condition and evidence foundation

Status: hardening implementation is on a follow-up branch for owner verification. Do not merge before that verification.

## Branch and audit record

- Follow-up branch: `feat/career-fix-02-natal-foundation-hardening`
- Base SHA: `7a06d5f4c33e1485581d2761a638515cb72519e8` (the then-current `main`, already containing the merged CAREER-FIX-02 branch)
- Original branch `feat/career-fix-02-natal-foundation` pointed to `8b8161e5` and its PR (#190) was already merged before this hardening pass. The follow-up branch is local and has not been merged or published as a PR.
- No private chart data was added. Authorized fixture constants are `BOKARO_BIRTH_DETAILS`, `VARUN_BIRTH_DETAILS`, and `VAISHALI_BIRTH_DETAILS` in `src/test/fixtures/canonicalChart.ts`.
- The initial audit references remain [CAREER-FIX-01 source audit](audit/CAREER-FIX-01-SOURCE-AUDIT.md), [CAREER-FIX-01 spec](../../specs/CAREER-FIX-01-SOURCE-AUDIT-AND-BASELINE.md), [baseline test](../../src/product/analysis/__tests__/careerFix01Baseline.test.ts), [baseline expectation registry](../../src/product/analysis/__tests__/careerBaselineExpectations.ts), [capture comparator](../../scripts/career/compare-baseline-captures.ts), and [Career & Wealth Reasoning Reliability master plan](../../CoreAstroG3_Career_Wealth_Reasoning_Reliability.md).

### CF-01 production trace and root cause

1. **C6 producer.** `careerPlanetaryConditionIntegration.ts::mapCareerCombustion` prefers the engine's canonical `CombustionAssessment`; the legacy C6 `combustion` union maps both `NOT_COMBUST` and `NOT_APPLICABLE` to `NOT_COMBUST`, while the canonical assessment retains the distinct category. The legacy `PlanetStateCondition` value is only a compatibility fallback. C6 does not turn absence of a condition into a negative result. C6's `assessment` is broad completeness, not a scoped assessment for every dimension.
2. **Canonical C11.** `CareerDomainInterpreterV2.ts::interpretCareerV2` assembles `canonicalNatalAnalysis` once and passes it to the canonical foundation/C11 pipeline. `canonicalC11Input` and `finalCanonicalC11Input` preserve the C11 input contract. `canonicalCareerEvidenceMapper.ts::mapNatalEvidence` maps existing natal evidence; it does not create C11 evidence or an application record for each C6 condition. C11 remains the authoritative career conclusion.
3. **Product and views.** The pre-hardening product path exposed some condition facts through scoped pattern participants, but did not provide a complete natal condition inventory. The legacy qualifications projection is based on `LifeAnalysisQualification[]`; an empty list does not establish that a natal condition was absent or applied. Insights did not have a condition summary.
4. **Verified classification.** CF-01's zero/contradiction is a propagation and modifier-scope gap, made misleading by presentation—not a combustion calculation defect. A C6 finding can exist without a C11 eligibility/application ledger. No evidence supports inferring C11 application from a detected condition or the qualifications count. A chart-specific interpretation beyond the authorized repository fixtures remains an owner check.

### Producer-to-consumer map

| Boundary | Source and contract |
|---|---|
| Engine facts → C6 | `src/domain/career/careerPlanetaryConditionIntegration.ts` (`mapCareerCombustion`, `buildCareerPlanetaryConditionContext`): consumes canonical combustion, dignity, motion, and existing aspect traces; does not recalculate them. |
| C6 scoped results | `src/domain/career/careerPlanetaryCondition.ts` (`resolveConditionAssessment`, `interpretCareerPlanetaryConditionBatch`): produces condition/factor records and broad completeness. |
| Natal and canonical C11 | `src/domain/career/careerNatalConvergence.ts` (`buildCareerNatalAnalysis`), `src/domain/career/CareerDomainInterpreterV2.ts::interpretCareerV2`, `src/domain/career/orchestration/canonicalCareerFoundationBuilder.ts`, and `src/domain/career/careerFinalSynthesis/careerFinalSynthesisIntegration.ts`: one canonical natal input; C11 stays authoritative. |
| CAREER-FIX-02 normalizer | `src/domain/career/natalFoundation/careerNatalFoundation.ts::normalizeCareerNatalFoundation`: normalizes existing D1 C4/C6/C7 and weighted-evidence results only. |
| Product projections | `src/product/life-analysis/lifeAnalysisMapper.ts`, `src/product/analysis/productAnalysisMapper.ts`, `src/product/analysis/careerViewModel.ts`, and `src/product/analysis/careerInsightsViewModel.ts`: optional foundation pass-through and summary projection. |
| UI | `src/components/career/CareerNatalFoundationSection.tsx`, `src/pages/CareerPage.tsx`, and `src/components/career/CareerInsights.tsx`: present existing values and states; React adds no astrological interpretation. |

## Review-hardening record

### Condition states and coverage

The result is D1-only and declares seven dimensions: dignity, combustion, retrogression, affliction, pressure, relationships, and `beneficSupport`. Each assessment keeps state, value/effect, detection, `requiredForCoverage`, source coverage, source reference, source occurrences, correlation keys, and diagnostics. Invalid values are available as `reportedValue` for diagnosis; an invalid record has effective `detected: INVALID` and `effect: UNAVAILABLE`, never a consumable positive or negative finding.

Coverage is calculated from the four declared required dimensions: dignity, combustion, retrogression, and pressure.

- The denominator contains those required dimensions only for planets independently established as Career-relevant by a validated C4 structural occurrence whose C4 semantic relevance is not `NEUTRAL`.
- Such a planet remains in the denominator when its C6 condition record is absent; its dimensions remain `NOT_ASSESSED`.
- A C6 condition planet without independently established C4 relevance is `relevance: UNKNOWN`, counted separately in `unknownRelevancePlanetCount`, not silently treated as relevant or irrelevant.
- `NOT_APPLICABLE` combustion is preserved from the existing canonical combustion assessment even though the legacy C6 combustion field collapses it to `NOT_COMBUST`. It is excluded from the required denominator and is not counted as assessed.
- Only positive, negative, or neutral assessed states increment `assessedDimensionCount`. A partial aspect source may retain a detected pressure finding while `sourceCoverage: PARTIAL` increments `incompleteSourceAssessmentCount`; overall coverage remains `PARTIAL`. Invalid required assessments make coverage `INVALID`.
- Affliction, relationships, and benefic aspect support are contextual/non-required dimensions. Their unavailable or partial state does not change the required-dimension denominator.

### Normalization and occurrence integrity

The normalizer validates input shapes, existing producer references, C6 factor/source consistency, C4 structural semantics, C7 relationship keys, and weighted-evidence source IDs. It does not calculate astronomy, infer conditions, or invent occurrence IDs.

- Structural occurrences deduplicate only when their identity and serialized values are semantically identical. A repeated identity with conflicting values (including an invalid duplicate alongside a valid record) is excluded and diagnosed.
- Planetary condition records deduplicate identical records by planet. Conflicting or malformed records for the same planet are invalidated instead of selecting whichever appeared first.
- Weighted evidence is unique by `evidenceId`: identical repeats deduplicate, conflicting records are rejected and diagnosed. Different evidence IDs remain separate legitimate rule occurrences. Source IDs are linked only by exact identity; weighted evidence IDs are not treated as C4 occurrence IDs.
- C7 relationship occurrences expose `sourceStatus`: `VALID`, `MISSING`, `DANGLING`, `CONFLICTING`, or `DUPLICATE`. Classification checks source ID, validated C4 membership, unique source count, C4 conflict state, identity diagnostic, relationship key, and semantic match. Only `VALID` occurrences produce detected relationship assessments or carry C4 correlation keys. Invalid occurrences remain visible with invalid effective assessments and diagnostic status; they do not become established findings or themes.
- Unordered evidence IDs, correlation keys, occurrences, and diagnostic codes are sorted deterministically. Reversing condition, relationship, structural-evidence, or weighted-evidence inputs yields the same semantic result and diagnostics. Distinct rule occurrences and correlated evidence are retained; no independent-support count, score, or weight is added.

### Modifier reconciliation, mitigation, and themes

- `conditionRelevance` is a diagnostic classification of the existing C6 relevance (`RELEVANT_CONDITION`, `NOT_RELEVANT`, `UNASSESSED`). It does not claim C11 modifier eligibility.
- Both `eligible` and `applied` remain `NOT_ASSESSED`: no validated C6→C11 eligibility/application ledger exists. Existing modifier rules, weights, and C11 synthesis are unchanged. A known combustion can remain visible while application is unassessed or zero.
- Benefic aspects are labeled `beneficSupport`, not mitigation. There is no certified rule that maps benefic support to mitigation of a specific adverse condition; mitigation therefore remains unassessed.
- `CareerNatalFoundation.themes` is a source-backed typed collection with supporting, challenging, contextual occurrence IDs and correlation keys. It is currently empty. Existing C4/C7 producers do not emit validated semantics that identify `PROFESSION_GAINS_CONNECTION`, `EMPLOYMENT_GAINS_CONNECTION`, `EIGHTH_HOUSE_COUNTER_INDICATION`, or `PLANETARY_CONDITION_CONTEXT`. In particular, house numbers alone are not used to infer those meanings. A future theme producer rule requires methodology approval; this change creates no mappings, interpretations, predictions, scores, or weights.

## Before/after and regression impact

| Evidence | Base result before this hardening | Corrected result | Producer / root cause / justification |
|---|---|---|---|
| Bokaro Jupiter combustion | The base normalizer copied `condition.relevance`, so Jupiter was `RELEVANT`; a detected, directional combustion was classified `eligible: ELIGIBLE` and emitted `C6_CONDITION_APPLICATION_NOT_LINKED_TO_C11`. The Insights summary listed Jupiter. | C4 relevance is `UNKNOWN`; the separate C6 `conditionRelevance` is `RELEVANT_CONDITION`. The known combustion remains visible, while `eligible` and `applied` are both `NOT_ASSESSED` and no unvalidated eligibility claim is emitted. | `careerNatalFoundation.ts` previously derived planet relevance from C6 and inferred eligibility from detected+relevant+directional. That did not establish C4 relevance or a C6→C11 ledger. The corrected summary uses C6 condition relevance only for diagnostic visibility; it does not claim structural relevance or C11 application. |
| Required coverage | The denominator used four required dimensions per C6-relevant condition planet, conflating condition presence with independent Career relevance; `NOT_APPLICABLE` could also arrive through C6 as `NOT_COMBUST`. | Validated, non-neutral C4 structural relevance defines the denominator. Missing C6 conditions stay unassessed; unknown relevance is separately counted; canonical combustion `NOT_APPLICABLE` is excluded and not counted as assessed. | `normalizeCareerNatalFoundation` fixes P1-04/P2-02 without recalculation or new thresholds. |
| C7 relationships / weighted evidence | A nonempty source ID did not establish complete reference integrity; duplicate/conflicting records could be order-sensitive. | Per-occurrence source status, invalid-assessment semantics, conflict rejection, deterministic deduplication, and sorted output. Invalid occurrences remain diagnostic only. | `normalizeCareerNatalFoundation` fixes P1-02/P1-03/P2-03/P2-04. |
| Frozen CAREER-FIX-01 results | Registry `career-fix-01-baseline-v1` pins C8/C9/C10/C11/B-series and selectors; it does not pin the additive natal-foundation fields. | No registry or expected baseline value was changed. The focused baseline suite passes. No intentional difference to a frozen expectation was observed. | `careerBaselineExpectations.ts` remains unchanged. Private chart captures were not available, so no capture-to-capture claim is made. |

No astronomy, Dasha dates, C11, C8/C9/C10, B-series methodology, scoring, ranking, AI/provider/auth/database code, or dependencies were changed. The 12-ascendant matrix resolves house lords dynamically from `SIGN_LORDSHIP`, varies placements and condition states, and does not encode chart-specific production logic.

## Compatibility

- `natalFoundation` remains optional in the canonical/product contracts. The acceptance suite verifies a legacy product analysis without the field projects it as unavailable rather than negative. No global snapshot/product version was changed.
- The CAREER-FIX-02 acceptance test verifies the explicit chart-export projection does not add `natalFoundation`. No AI-context consumer references this field; AI/provider code is unchanged.
- No digest implementation is changed. The in-memory snapshot gains an additive optional field when the producer supplies it; there is no evidence here that an external consumer's whole-object digest excludes additive fields. External digest consumers still require owner verification.
- The full frozen baseline and comparator suites are run below; there are no registry rewrites. Compatibility of external serialized snapshots, deployment exports, digests, and AI consumers remains an owner/integration check beyond the in-repository selector/export assertions.

## Executed validation

Record results from the hardening worktree; the private capture test is intentionally skipped when `CAREER_FIX01_EXPORT` is unset.

- Domain normalizer + production acceptance (Bokaro, Varun, Vaishali): **34 passed**.
- CAREER-FIX-01 baseline: **11 passed, 1 skipped**; registry unchanged.
- CAREER-FIX-01 comparator: **14 passed** using synthetic captures.
- Locale guard and related Career components: **78 passed**.
- `npm.cmd run lint` (`tsc --noEmit`): **passed** after typing the authorized-fixture acceptance test and locale inventory.
- `npm.cmd run build`: **passed**. Vite emitted Node-module browser-externalization and large-chunk warnings; there were no build errors.
- Full `npm.cmd test`: **453 test files passed; 9,157 passed, 5 skipped**. The five skips include the private-capture test, which is conditional on `CAREER_FIX01_EXPORT`.
- `git diff --check`: passed after the final documentation edit.

## Owner verification and remaining blockers

The original CAREER-FIX-02 PR was merged before hardening; this follow-up branch has not yet been published and has no open PR. To keep owner verification separate from the merged PR, publish/open a follow-up PR for `feat/career-fix-02-natal-foundation-hardening` before running the owner sequence:

```powershell
git fetch origin
git switch feat/career-fix-02-natal-foundation-hardening
git pull --ff-only origin feat/career-fix-02-natal-foundation-hardening
npm.cmd test -- --run src/domain/career/natalFoundation/__tests__/careerNatalFoundation.test.ts src/product/analysis/__tests__/careerFix02NatalFoundationAcceptance.test.ts
npm.cmd test -- --run src/product/analysis/__tests__/careerFix01Baseline.test.ts
npm.cmd test -- --run src/product/analysis/__tests__/careerFix01CompareUtility.test.ts
npm.cmd run lint
npm.cmd test
npm.cmd run build
git diff --check
npm.cmd run dev
```

With remote AI disabled, manually verify the owner's reference chart in Career Insights, Detailed, and Technical. No private birth data should be committed or pasted into output. Confirm any external whole-snapshot digest, snapshot reload, export, or AI-evidence integration that is not covered by the current in-repository tests. Do not merge until those checks are complete.
