# CAREER-FIX-02 — Natal condition and evidence foundation

Status: implementation in progress; keep the pull request open for owner verification.

## Phase 1 — Audit (completed before production edits)

### Base and scope

- Feature branch: `feat/career-fix-02-natal-foundation`
- Base SHA: `be0bc48750e41761d339921bd7fb1126c322989c` (`main` / `origin/main`)
- Worktree was clean when the branch was created.
- Reference materials: [CAREER-FIX-01 source audit](audit/CAREER-FIX-01-SOURCE-AUDIT.md), [CAREER-FIX-01 spec](../../specs/CAREER-FIX-01-SOURCE-AUDIT-AND-BASELINE.md), [baseline test](../../src/product/analysis/__tests__/careerFix01Baseline.test.ts), [baseline expectation registry](../../src/product/analysis/__tests__/careerBaselineExpectations.ts), [capture comparator](../../scripts/career/compare-baseline-captures.ts), and [Career & Wealth Reasoning Reliability master plan](../../CoreAstroG3_Career_Wealth_Reasoning_Reliability.md).
- The requested audit file is under `docs/career/audit/`. The authorized repository fixtures in CAREER-FIX-01 are Bokaro, Varun, and Vaishali (`BOKARO_BIRTH_DETAILS`, `VARUN_BIRTH_DETAILS`, `VAISHALI_BIRTH_DETAILS`); no private report inputs are available in the worktree.

### CF-01 trace and verified root cause

1. **Producer and condition contract.** `careerPlanetaryConditionIntegration.ts::mapCareerCombustion` prioritizes the engine's `state.combustion` assessment and preserves `COMBUST`, `DEEP_COMBUST`, `NOT_COMBUST`, and `NOT_APPLICABLE`; it consults `state.condition` only as the documented legacy fallback. `buildCareerPlanetaryConditionContext` retains combustion assessment/separation, maps dignity and motion from the planetary influence trace, and marks standalone affliction `UNAVAILABLE` rather than deriving it from other facts. `careerPlanetaryCondition.ts::resolveConditionAssessment` reports C6 `FULL`/`PARTIAL`/`UNAVAILABLE`; it is a broad C6 completeness status, not an assessment for every condition dimension. Missing C6 input does not mean a negative condition.
2. **Canonical natal and C11.** `CareerDomainInterpreterV2.ts::interpretCareerV2` builds one `canonicalNatalAnalysis` containing `condition`, and passes that same analysis to `buildCanonicalCareerFoundation`. The canonical C11 inputs at `canonicalC11Input` and `finalCanonicalC11Input` carry `natal`, expression, Dasha, D10 and timing. C11 remains the authoritative synthesis. The C11 evidence mapper's `mapNatalEvidence` maps `natal.evidence`; C6 condition results are not independently converted into C11 evidence occurrences or applied-modifier records. Although `CareerNatalAnalysis` carries the C6 results, there is no C11 input field or rule that reports detected/relevant/eligible/applied condition modifiers.
3. **Foundation and product projection.** The foundation's pattern participants retain a `conditionSource`. `productAnalysisMapper.ts::mapCareer` projects those participants' source condition, C6 assessment, combustion, affliction, dignity and positive/negative factor labels into `ProductCareerPatternQualification.participants`. This is a scoped participant diagnostic path, not a complete natal condition inventory and not evidence that a modifier was applied to C11.
4. **Qualifications projection and views.** `lifeAnalysisMapper.ts::buildLifeAnalysisViewModel` creates `careerDetail` without `qualifications`. `productAnalysisMapper.ts::mapCareer` calls `mapQualifications(detail?.qualifications)`, which returns `[]` when absent. `careerViewModel.ts::selectCareerViewModel` passes that empty list to `CareerQualificationsSection`; the Technical layer renders its empty-state claim. Detailed/Technical profession sections can separately show the scoped pattern-participant combustion from the mapped B04 participants. `careerInsightsViewModel.ts` does not expose those condition records as an Insights modifier inventory.
5. **Interpretation.** The observed zero in the Career qualifications panel is **not** a negative combustion assessment: it counts a legacy qualifications DTO that has no verified modifier linkage. The source path preserves combustion, but only participant-scoped Technical presentation reaches it. CF-01 is therefore a **scope/propagation gap at the canonical evidence and product-projection boundaries, compounded by misleading empty-state presentation**. No source evidence establishes that C11 applied or should apply a combustion modifier; the zero must not be presented as such. A true runtime chart-specific contradiction remains unverified without the owner's private report inputs.

### Is “modifier” an engine field?

There is an existing `CareerEvidenceClassification.modifiers`/`ReasoningTrace.modifiers` collection, but it is a broad evidence-role bucket, not a typed C6 condition assessment or an applied modifier ledger. C11 also has established modifier behavior for C8/C9/C10/transit, but no field that separately records a condition as detected, relevant, eligible, and applied. The Career qualifications count is a UI projection of `LifeAnalysisQualification[]`, not an engine count of natal modifiers. The fix must add an explicit, provenance-preserving condition/reconciliation model and project it to UI; it must not reinterpret the legacy count or change C11 scoring rules.

### Producer-to-consumer source map

| Boundary | Source | CF-01 behavior |
|---|---|---|
| Engine facts → C6 | `src/domain/career/careerPlanetaryConditionIntegration.ts` (`mapCareerCombustion`, `mapCareerAffliction`, `buildCareerPlanetaryConditionContext`) | Combustion uses canonical assessment before legacy fallback; affliction remains unavailable. |
| C6 assessment | `src/domain/career/careerPlanetaryCondition.ts` (`resolveConditionAssessment`, `interpretCareerPlanetaryConditionBatch`) | Produces condition result and broad assessment; no scoped state for every requested dimension. |
| Natal/foundation | `src/domain/career/careerNatalConvergence.ts` (`buildCareerNatalAnalysis`), `src/domain/career/CareerDomainInterpreterV2.ts::interpretCareerV2`, `src/domain/career/orchestration/canonicalCareerFoundationBuilder.ts` | Same C6 results feed natal aggregate and foundation participants. |
| Canonical evidence/C11 | `src/domain/career/canonicalCareerEvidenceMapper.ts::mapNatalEvidence`; `src/domain/career/careerFinalSynthesis/careerFinalSynthesisIntegration.ts::buildCareerFinalAnalysis` | Natal evidence maps to canonical evidence; C6 condition results have no individual C11 evidence or modifier application record. C11 remains authoritative. |
| Product | `src/product/life-analysis/lifeAnalysisMapper.ts::buildLifeAnalysisViewModel`; `src/product/analysis/productAnalysisMapper.ts::mapCareer`, `mapQualifications` | B04 participant diagnostics flow through; legacy qualification list is empty when the optional detail field is missing. |
| Insights/Detailed/Technical | `src/product/analysis/careerInsightsViewModel.ts::selectCareerInsightsViewModel`; `src/product/analysis/careerViewModel.ts::selectCareerViewModel`; `src/pages/CareerPage.tsx`; `CareerProfessionStatusSection`; `CareerQualificationsSection` | Insights has no condition inventory. Profession participant facts are technical-scoped; qualification panel displays the unrelated empty DTO as its empty state. |

### Coverage and compatibility constraints carried into implementation

- Keep condition status separate from dimensional assessment status; only declared required dimensions contribute to coverage. An optional unavailable dimension must not make a required assessment negative or incomplete.
- Preserve positive, negative, unknown, not-assessed, and invalid distinctly; missing values never normalize into negative findings.
- Keep source identity/provenance and every occurrence. Group by existing validated natal relationships and conditions without multiplying independent support, discarding counter-evidence, or merging D1 with D10.
- Treat detected/relevant/eligible/applied as distinct. Preserve existing modifier rules/weights and C11 synthesis authority; do not infer application from a zero-valued qualifications projection.
- CAREER-FIX-01 uses `career-fix-01-baseline-v1`. Do not regenerate it wholesale. Any measured semantic difference must record original and corrected output, source producer, root cause, and justification. No global snapshot version change is planned; old snapshots and absent optional fields must remain valid/unavailable.

## Phases 2–7 — implementation record

Status: implemented; complete regression/build results are recorded below after validation.

### Condition and coverage contract

`src/domain/career/natalFoundation/careerNatalFoundationTypes.ts` defines seven D1 dimensions: dignity, combustion, retrogression, affliction, pressure, relationships, and mitigation. Each assessment retains its state, value/effect, detection status, required-for-coverage flag, producer/path reference, source occurrences, correlation identities, and diagnostics.

- `ASSESSED_POSITIVE`, `ASSESSED_NEGATIVE`, and `ASSESSED_NEUTRAL` are separate from `UNKNOWN`, `NOT_ASSESSED`, and `INVALID`. Missing values do not become negative findings.
- Only the declared required dimensions dignity, combustion, retrogression, and pressure contribute to coverage. For each applicable planet, those four dimensions are the denominator. A dimension counts as assessed only in a positive, negative, or neutral state. Any invalid required dimension makes coverage `INVALID`; no applicable planets or no assessed required dimensions is `UNAVAILABLE`; partial assessments are `PARTIAL`; all required assessments are `FULL`.
- Affliction, relationships, and mitigation are reported but do not change the required-coverage denominator.
- Combustion uses the existing C6 combustion result and validates a supplied canonical assessment against it; it does not recalculate combustion. Pressure and mitigation are normalized only from existing C6 aspect-trace sources. Missing/unavailable traces remain not assessed; partial traces remain unknown.
- D10 is not an input to this normalizer. The result is explicitly scoped to D1.

### Normalization, sources, and grouping

`careerNatalFoundation.ts::normalizeCareerNatalFoundation` consumes existing `CareerNatalAnalysis` data. It checks C6 condition/factor shapes and combustion consistency, validates trace source targets/nature/occurrence IDs, and checks C7 relationship references against existing C4 source occurrences and relationship identity. Weighted evidence IDs, source IDs, layers, directions, weights, and statements are validated and preserved as distinct occurrences grouped by their existing identity keys. They are attached to a C4 structural occurrence only when an existing source ID exactly matches that C4 occurrence. This avoids treating the C4-derived weighted evidence ID namespace as interchangeable with C4 relationship occurrence IDs. Invalid/conflicting/missing relationship references produce diagnostic codes; malformed top-level input returns an invalid result rather than fabricated negative evidence.

The result preserves every validated C4 occurrence and every C7 lordship role, including two lordships held by the same planet. Weighted evidence retains every existing record's occurrence/source IDs, identity key, direction, layer, weight, and statement; grouping does not create new evidence, independent-support counts, scores, or weights. C6 aspect occurrence IDs are retained only when supplied by the existing trace producer. No IDs are generated by this feature.

### Modifier reconciliation and canonical/UI integration

Every C6 condition dimension has a separate reconciliation record:

- `detected` comes from the normalized condition assessment.
- `relevant` is based on the C6 planet relevance; `NEUTRAL` is reported as unrelated and cannot become eligible.
- `eligible` requires a relevant, detected support/challenge condition. Neutral, non-detected, and unrelated conditions are ineligible; unknown/not-assessed/invalid remain distinct.
- `applied` remains `NOT_ASSESSED`: no validated C11 application record exists for these C6 rows. The feature does not alter C11 rules, modifiers, weights, or synthesis authority.

`CareerDomainInterpreterV2::interpretCareerV2` attaches this additive foundation beside the canonical C11 result; it is not an input to C11. Optional fields pass through the life-analysis and product mappers. `CareerNatalFoundationSection` presents the precomputed states in Insights, Detailed, and Technical; React does not infer astrology. Insights and Detailed show known combustion independently of the legacy qualifications count, including when applied modifiers are zero. The qualifications empty state now explicitly says that no linked records do not establish absence of natal condition evidence.

### Before/after and intentional baseline difference

| Surface | CAREER-FIX-01 behavior | CAREER-FIX-02 result | Producer / root cause / justification |
|---|---|---|---|
| Canonical domain and product career | No scoped natal-foundation field; the legacy qualifications projection may be empty and cannot establish combustion absence. | Additive optional `natalFoundation` with D1 assessments, coverage, source references, relationships, correlations, and reconciliation. The real Bokaro pipeline acceptance test confirms existing known combustion survives to the selector/UI while applied modifiers remain unassessed. | `CareerDomainInterpreterV2::interpretCareerV2` → `lifeAnalysisMapper.ts` → `productAnalysisMapper.ts`; CF-01 established that C6 condition rows were not individually mapped into C11 evidence or an applied-modifier ledger. This adds traceable presentation without changing C11. |
| Insights / Detailed / Technical | Insights had no scoped C6 inventory; Technical participant facts were narrower than the natal condition inventory; the empty qualifications message could be read as evidence of absence. | Add a scoped summary in Insights and Detailed, full source/state/reconciliation details in Technical, and an explicit qualifications empty-state boundary. | `careerViewModel.ts`, `careerInsightsViewModel.ts`, `CareerNatalFoundationSection.tsx`, `CareerPage.tsx`, and career translations. Corrects the verified propagation/presentation gap; adds no React-side interpretation. |

No CAREER-FIX-01 registry expectation was regenerated. The frozen baseline suite passes. No C11 verdict, C8/C9/C10 result, B-series methodology, scoring, ranking, astronomy, threshold, or Dasha-date change is intended. Private before/after capture files were not available and were not created; the comparator's synthetic CLI suite was run instead.

### Compatibility assessment

- `CareerConclusionData.natalFoundation`, `LifeAnalysisCareerDetailViewModel.natalFoundation`, and `CareerProductAnalysis.natalFoundation` are optional. The mapper omits the property when an older input lacks it; selectors then omit the summary rather than treating absence as negative. A legacy-analysis selector acceptance case covers this behavior.
- No global product, snapshot, export, or AI schema version was changed. Chart export uses a fixed explicit career projection and does not add natal-foundation fields. The AI context code has no `natalFoundation` consumer or payload field; the deterministic AI input path was not changed.
- No digest/hash implementation was changed. There is no digest-specific compatibility test in this change; any external consumer hashing the complete serialized in-memory snapshot may naturally observe the additive nested field and should be verified by the owner.
- CAREER-FIX-01 compatibility, export, digest, and AI assertions outside the recorded suites are not represented as verified by this report.

## Phase 8 — regression and compatibility record

### Executed

- `npm.cmd test -- src/domain/career/natalFoundation/__tests__/careerNatalFoundation.test.ts src/product/analysis/__tests__/careerFix02NatalFoundationAcceptance.test.ts src/product/analysis/__tests__/careerLocaleFieldGuard.test.ts src/components/career/__tests__/CareerComponents.test.tsx` — **92 passed**. Includes synthetic state/source/coverage, multiple-lordship, correlation, D1/D10 isolation, determinism, mitigation, modifier relevance, real Bokaro product-pipeline/selector/UI checks, locale parity, and Career component tests.
- `npm.cmd test -- src/product/analysis/__tests__/careerFix01Baseline.test.ts` — **11 passed, 1 skipped**; the frozen registry was not changed.
- `npm.cmd test -- src/product/analysis/__tests__/careerFix01CompareUtility.test.ts` — **14 passed** using synthetic captures.
- `npm.cmd run lint` (`tsc --noEmit`) — passed after the final TypeScript test-fixture typing correction.
- `npm.cmd run build` — passed; Vite reported the existing Node-module browser externalization and large-chunk warnings.
- `git diff --check` — passed on the final worktree.
- `npm.cmd test` — **453 test files passed; 9,137 passed, 5 skipped**.

### Pending owner verification / limitations

- Production build, TypeScript check, full standard test suite, and final whitespace check completed successfully.
- Manual `npm run dev` verification on the owner's reference chart across Insights, Detailed, and Technical with remote AI disabled remains pending. No private chart data was added to the repository.
- Private capture-to-capture comparison, any external whole-snapshot digest consumer, and production export/AI deployment checks remain pending; no claim of those validations is made.
- Do not merge this branch. Keep the PR open for owner verification.
