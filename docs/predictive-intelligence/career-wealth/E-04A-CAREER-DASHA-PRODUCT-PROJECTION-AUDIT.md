# E-04A — Career Dasha Product Projection Audit and Contract

**Status:** Static audit reviewed; owner authorized implementation and reported local npm test passed on 2026-12-31. CI and other release checks excluded from this development gate.
**Repository:** bhumanyu/coreAsstroG3
**Audited base:** main at bda044bcb250e4e685d9c67057adeeef7094279d
**Scope:** Eight requested production files and their direct consumers. No production or test files changed.

## 1. Executive finding

The canonical current Career Dasha producer is C9, built by CareerDomainInterpreterV2 through buildCareerDashaAnalysis. Its authoritative product-facing source is:

career.conclusionData.internalArtifacts.canonicalDashaAnalysis

The eight product files do not consume that source consistently. domainTimingAdapter.ts maps canonical C9 period records into CareerTimingProduct, but the product DTO is a reduced projection. lifeAnalysisMapper.ts separately reads career.timingActivations, indexes MD/AD/PD and calls synthesizeCareerDashaHierarchy; that path re-resolves effect-only inputs through a deprecated utility. buildDashaTimingViewModel.ts repeats this synthesis from timingActivations. dashaCareerHierarchy.ts and dashaHierarchyUtils.ts implement that duplicate projection.

aiContextFactory.ts is an additional production consumer outside the eight-file list. It calls synthesizeCareerDashaHierarchy from reduced MD/AD/PD timing values and must be migrated in E-06 (AI boundary); do not change AI production mapping in E-04.

Selected-period processing is a distinct path. selectedPeriodProductService.ts builds a selected activation from the validated selected-period context and invokes the selected Career Dasha activation builder. This is not a lookup of the already-computed current C9 period. E-04D must preserve that distinction and must not substitute a current-period result or another same-planet period.

## 2. Canonical input ownership

- **Current C9 producer:** CareerDomainInterpreterV2 invokes buildCareerDashaAnalysis in the Career Dasha integration.
- **Canonical storage:** CareerConclusionData.internalArtifacts.canonicalDashaAnalysis.
- **C11:** canonicalCareerFinalSynthesis remains the sole final Career conclusion. C9 period verdicts/hierarchy are not substitutes for C11.
- **Product orchestration:** productAnalysisService.ts orchestrates product analysis and selected-period synthesis; it is not the current C9 producer.
- **Adapter:** domainTimingAdapter.ts is a mapping boundary and must not recalculate effects or hierarchy.

Current path:

CareerDomainInterpreterV2 → buildCareerDashaAnalysis (C9) → internalArtifacts.canonicalDashaAnalysis → domainTimingAdapter → CareerTimingProduct → life-analysis / Dasha timing / product consumers.

## 3. Five audit questions

### Q1 — Which service owns canonical C9 input?

CareerDomainInterpreterV2 owns the current C9 invocation and stores the exact result at conclusionData.internalArtifacts.canonicalDashaAnalysis. Product services receive the completed domain interpretation; they do not own or recreate current C9.

For selected-period synthesis, selectedPeriodProductService.ts is the orchestration boundary. It calls createSelectedPeriodActivationContext, then the selected Career activation builder. This is a selected-period C9 path, not the current C9 producer’s MD/AD/PD result.

### Q2 — Which files still resolve or aggregate Career Dasha effects independently?

| File / function | Observed behavior | E-04 treatment |
|---|---|---|
| dashaHierarchyUtils.ts / combineTimingHierarchy | Calls resolveDashaHierarchy with effect-only MD/AD/PD inputs and empty evidence arrays; relationship input is optional. Deprecated compatibility projection. | Remove from Career product consumers after canonical migration. Retain if Wealth/non-Career callers still need it. |
| dashaCareerHierarchy.ts / synthesizeCareerDashaHierarchy | Calls combineTimingHierarchy and builds a second Career hierarchy DTO/summary from period effects and evidence IDs. | Stop using as Career authority/projection. |
| lifeAnalysisMapper.ts | Reads career.timingActivations, indexes MD/AD/PD and calls synthesizeCareerDashaHierarchy; separately builds normalized timing through the canonical adapter. | Route Career hierarchy/timing through the shared canonical projection. Keep C11 badge source separate. |
| buildDashaTimingViewModel.ts | Accepts CareerTimingProduct or DomainInterpretation; maps canonical timing for the latter, but separately reads timingActivations and calls synthesizeCareerDashaHierarchy. | Remove duplicate Career hierarchy construction. Keep temporal Dasha timeline generation separate. |
| aiContextFactory.ts (outside the eight files) | Calls synthesizeCareerDashaHierarchy using reduced MD/AD/PD timing values. | Document dependency; migrate in E-06, not E-04. |
| domainTimingAdapter.ts / deriveCareerTimingEffect | Reduces projected MD+AD effects to SUPPORT/CHALLENGE/MIXED/NEUTRAL. This is a second aggregate interpretation, not a copy of canonical hierarchy. | Classify and remove/replace as part of canonical projection migration; never replace C11 conclusion. |

The canonical C9 domain path already resolves hierarchy through Career activation integration and the shared domain resolver. The listed product paths are downstream re-resolution/re-aggregation, not the authoritative C9 producer.

### Q3 — Which hierarchy utilities are shared by Wealth or other domains?

- formatEffectLabel is presentation formatting used by Career and Wealth.
- indexDashaPeriodActivations is a generic MD/AD/PD structural index used by Career, Wealth, Dasha timing and AI paths. It throws on duplicate levels; it does not validate canonical identity.
- buildHierarchyEvidence tags supplied evidence IDs with level/role and builds a unique-ID list. It does not prove provenance or canonical ownership.
- combineTimingHierarchy is a deprecated effect-only resolver adapter called by both dashaCareerHierarchy.ts and dashaWealthHierarchy.ts.
- dashaWealthHierarchy.ts is a separate Wealth consumer. Wealth’s dimension-scoped CW-05 interpretation must remain unchanged.

**Boundary:** keep shared formatting/index/evidence helpers. Do not delete or change combineTimingHierarchy until Wealth and other non-Career consumers are proven safe. Career must stop treating effect-only resolution as its hierarchy authority.

### Q4 — Which selected-period paths use canonical period identity vs legacy matching?

| Path | Identity evidence | Finding |
|---|---|---|
| Current C9 | Canonical records carry producer periodId and parentPeriodId when present; adapter copies them. | Preserve verbatim; never generate IDs. |
| Selectable MD/AD options | mapDashaPeriodOptions copies periodId/parentPeriodId and carries identitySystem: CANONICAL_PERIOD_ID or LEGACY_RESOLVER_ID. | Legacy resolver IDs are explicit compatibility selection IDs, not canonical producer IDs. |
| Selected context | createSelectedPeriodActivationContext selects existing nodes from the temporal Dasha report, validates interval/containment and records identity system plus producer IDs. | Uses canonical identity when supplied; supports explicitly tagged legacy identity. |
| Selected Career activation | selectedPeriodProductService.ts calls buildSelectedCareerDashaActivation with validated selected context. | Selected C9 activation is built for the selected context; it is not current-period lookup. |
| Selected synthesis mapping | mapSelectedPeriodSynthesis copies selectedPeriodId, MD/AD IDs, planets, interval and analysisAsOf. | Pass-through mapping; no matching here. |
| Product service | productAnalysisService.ts invokes selected synthesis in both main analysis and selected-period update/recompute paths. | Both call sites require exact-identity/no-current-fallback behavior. |

**Legacy fallback:** selectable options may use LEGACY_RESOLVER_ID when the temporal report lacks canonical producer IDs. This is explicitly tagged. It does not authorize matching by planet+level or mixing legacy selection IDs with canonical C9 IDs. If a selected legacy identity cannot be matched to canonical Career analysis, E-04D should return unresolved/unavailable, not another period or the current-period result.

### Q5 — Which consumers still read historical dashaEffect / overallEffect?

| Consumer | Field/source | Classification |
|---|---|---|
| lifeAnalysisMapper.ts Career badge | canonicalCareerFinalSynthesis.dashaEffect | Correct C11-owned projection; keep separate from C9 period effects. |
| productAnalysisMapper.ts / mapCareer | canonicalDasha.hierarchy.overallEffect | Canonical C9 hierarchy projection; retain as C9, not C11 conclusion. |
| dashaCareerHierarchy.ts and buildDashaTimingViewModel.ts | Re-derived overallEffect from effect-only utility | Duplicate Career projection; migrate to canonical hierarchy. |
| productAnalysisMapper.ts / mapDashaState | detail.currentDashaEffect and timing statement | Legacy-shaped product badge; Career value originates from C11, Wealth value from Wealth final synthesis aggregate. |
| careerFinalSynthesisIntegration.ts | Reads C9 hierarchy overallEffect (or top-level C9 fallback for minimal fixtures) and maps it to C11 dashaEffect. | Canonical C9→C11 bridge; preserve C11 authority. |
| Wealth final synthesis/manifestation | Historical Wealth dashaEffect / overallEffect fields | CW-05 compatibility and synthesis; out of scope. |
| aiContextFactory.ts | Legacy-shaped Career hierarchy synthesized from timing periods; historical timing-field guards also exist. | Downstream AI projection; migrate hierarchy source, preserve old snapshot readability. |

The names dashaEffect and overallEffect are not globally deprecated. They occur in canonical C9 hierarchy and C11 outputs as well as historical compatibility types. Classification must follow authority and provenance, not field name alone.

## 4. Legacy fallback inventory

| Fallback / compatibility behavior | Consumer(s) | Required treatment |
|---|---|---|
| getCareerTimingActivations returns non-empty career.timingActivations. | lifeAnalysisMapper, buildDashaTimingViewModel, AI/life-analysis consumers. | Canonical C9 projection takes precedence; preserve legacy shape only as explicitly marked compatibility/unavailable data. |
| buildNormalizedCareerTiming returns UNAVAILABLE when canonical C9 is absent; it does not fall back to CW-09 timing. | Life-analysis and Dasha timing. | Preserve fail-closed behavior; do not add CW-09/CareerTimingSynthesis fallback. |
| indexDashaPeriodActivations indexes by level only and throws on duplicate levels. | Career/Wealth life-analysis, Dasha timing, AI. | Structural helper only; not an identity resolver or winner-selection mechanism. |
| combineTimingHierarchy resolves three effects with empty evidence IDs and optional relationship. | Career and Wealth hierarchy adapters. | Retain for verified Wealth/non-Career compatibility; no new Career use. |
| mapDashaPeriods copies supplied Career/Wealth periods. | Product Career and Wealth activation sections. | Keep as mapping only; source must be canonical and optional IDs/status preserved. |
| mapEvidenceItems can create fallback display IDs for generic product evidence. | Product mapper. | Not a Dasha-period ID source; never reuse as C9 evidence/period identity. |
| ProductSelectable* supports LEGACY_RESOLVER_ID. | Selected-period UI/service. | Preserve explicit tag; never relabel canonical. Fail closed if exact canonical identity is unavailable. |
| Selected-period service returns context/synthesis errors. | Both productAnalysisService selected-period call sites. | Preserve unresolved/unavailable result; never substitute current or another same-planet period. |
| Historical dashaEffect/overallEffect remain optional on old serialized records. | AI, product and Wealth compatibility. | Keep snapshots readable; do not promote historical values into canonical Career C9/C11. |

## 5. Proposed shared contract: CareerDashaProductProjection

### Intent

A typed immutable carrier for already-computed canonical C9 facts and their product-facing mapping. It is not a resolver, calculator, selection service or authority boundary.

### Proposed shape using existing types

The proposed wrapper reuses CareerDashaCanonicalAnalysis and CareerTimingProduct; it does not introduce a parallel period schema.

    export type CareerDashaProductProjectionScope = 'CURRENT' | 'SELECTED';

    export interface CareerDashaProductProjection {
      /** Descriptive metadata only; never affects calculation or mapping. */
      readonly scope: CareerDashaProductProjectionScope;
      /** Exact canonical source object; do not recalculate or reconstruct verdicts. */
      readonly canonical: CareerDashaCanonicalAnalysis;
      /** C11 is separate, optional, and not used to derive C9 verdicts. */
      readonly finalSynthesis?: CareerFinalSynthesisResult;
      /** Existing product timing projection mapped from canonical period records. */
      readonly timing: CareerTimingProduct;
    }

Existing type sources:
- CareerDashaCanonicalAnalysis from domain/career/careerDasha/careerDashaCanonicalTypes.
- CareerTimingProduct from product/life-analysis/lifeAnalysisTypes.

The owner authorized implementation on 2026-12-31; the E-04B implementation must preserve the following boundaries. Before implementation, verify the complete canonical period/hierarchy type definitions field by field. Do not duplicate fields already present on canonical. Extend an existing product DTO only where a consumer genuinely needs the field, copying it verbatim.

### Scope invariants

- scope is descriptive metadata only.
- Identical canonical input must produce equivalent canonical/timing values for CURRENT and SELECTED wrappers.
- No scope branch may alter effects, direction, strength, role, status, evidence, diagnostics, IDs, interval or period selection.
- scope must not be passed into C9, C11, hierarchy resolution or evidence qualification.
- Selected membership/identity is validated by existing selected-period context/service boundary; scope does not prove membership.
- Never infer scope from planet, level, interval or missing ID.

## 6. E-04 implementation boundary

### E-04B — canonical adapter
Read the exact canonicalDashaAnalysis object. Map canonical MD/AD/PD without resolver calls or derived combined verdicts. Preserve level, planet, periodId, parentPeriodId, interval, effect, direction, strength, role, status, evidence and diagnostics. Keep unknown/missing/unavailable states distinct. Never map UNAVAILABLE→NEUTRAL, UNDETERMINED→WEAK, or create IDs. Keep Wealth adapter independent.

### E-04C — hierarchy and life-analysis
Replace Career effect-only re-resolution in lifeAnalysisMapper and buildDashaTimingViewModel with canonical C9 hierarchy projection. Keep C11-derived Career badge separate. Retain generic helpers where Wealth/non-Career consumers depend on them. Do not combine AD+PD into a replacement MD or infer hierarchy verdicts.

### E-04D — product and selected period
Require exact canonical identity for selected-period resolution. Missing identity returns explicit unresolved/unavailable. Never substitute by planet+level, another same-planet period or current-period result. Keep C11 conclusion separate and Wealth mapping independent.

### E-04E — view-model and parity
Preserve canonical fields and all distinct temporal/data states. Add parity tests across consumers, including two PDs for the same planet, current/selected isolation, EN/HI semantic parity, C11 continuity, Wealth isolation and old snapshot compatibility. Historical effects must not override canonical C9.

### E-04F — validation
Record exact tested SHA and actual commands/results. Run requested local tests, lint, build and diff checks. Under the owner’s current instruction, CI/Gate-0/Browser Acceptance are not E-04 prerequisite blockers. Review snapshot semantic changes; do not hide them.

## 7. Explicit exclusions

No new Dasha/hierarchy calculations, C9 evidence rules, C11 confidence changes, astrology methodology, UI redesign (E-05), AI/snapshot/export migration (E-06), C10/D10 repairs, Wealth/CW-05 calculation changes, generated period/evidence/source IDs or new effect mappings.

## 8. Audit limitations and owner decisions

1. This is static source/call-site inspection at the recorded SHA. No local runtime/test execution is claimed by E-04A.
2. The task references a 17-item acceptance checklist in §9, but its text was not included in the supplied task material or found in the audited source files. The authoritative 17 items must be supplied or located before E-04F can certify them individually. This report does not invent their wording.
3. Owner instructs implementation to proceed; the wrapper is accepted for development, not release certification.
4. E-04B must verify the complete canonical C9 period/hierarchy type definitions and establish a field-by-field preservation matrix before production changes.
5. aiContextFactory.ts is an additional Career hierarchy consumer outside the eight requested files and remains an E-06 consumer; tests may align fixture contracts without changing AI logic.

## 9. E-04A exit checklist

- [x] Audited all eight requested files on the recorded main SHA.
- [x] Inspected Career and Wealth timing/product DTOs.
- [x] Identified canonical current C9 producer and storage path.
- [x] Identified independent Career product hierarchy/effect aggregation sites.
- [x] Identified shared hierarchy utilities and Wealth consumers.
- [x] Identified canonical vs legacy selected-period identity paths.
- [x] Classified historical dashaEffect/overallEffect consumers by authority.
- [x] Documented legacy fallbacks and consumers.
- [x] Proposed shared projection wrapper using existing types; scope metadata only.
- [x] Owner authorization to proceed with implementation (2026-12-31).
- [ ] Authoritative §9 17-item checklist supplied and mapped.

**Conclusion:** E-04A audit is complete. No production code or tests changed. E-04B may begin under owner authorization; the original 17-item checklist remains required for final closeout.

## 10. Source-review corrections (2026-12-31)

Audited SHA remains `bda044bcb250e4e685d9c67057adeeef7094279d`; PR #242 is documentation-only and open at review. Owner reports local npm test passed and explicitly directs development without CI checks. No independent test execution or release acceptance asserted.

| Finding | Source confirmation | Stage |
|---|---|---|
| Source occurrence join omitted | `domainTimingAdapter.ts::mapPeriodToCanonicalEvidenceIds` selects by level and planet; `canonicalCareerEvidenceMapper.ts::mapDashaEvidence` emits DomainEvidence with actual occurrence ID and C9 identityKey, including two emitted occurrences for MIXED. A level/planet match alone is not ownership. Keep generic helper for Wealth/historical callers; canonical Career adapter must join owned C9 records to actual emitted occurrences. | B |
| Current global state annotation | `productAnalysisMapper.ts::mapDashaState` uses .find by level and maps direction from effect while copying dates from temporal current. Its no-current branch returns empty current, correctly avoiding a global fallback. Exact identity and independent direction need protection. | D |
| Product hierarchy evidence | `projectCareerHierarchyEvidence` already checks period and parent identity before projecting activation evidence; `reconcileCareerHierarchyEvidence` handles collisions. Preserve those checks, don't replace with a second mapper. `mapDashaPeriods` currently derives role and direction from level/effect. | D |
| Dasha timing evidence | `buildDashaTimingViewModel` merges domain and embedded theme evidence; it currently uses ruleId ?? id for evidence in its generic projection. Never promote generated IDs as rule references in Career; preserve non-Career path. | E |
| Scope conflict | AI re-resolution is real, but section 7 and owner scope exclude E-06 migrations here. AI must remain separate. | E-06 |
| State count | The supplied list contains seven distinctions, not six: assessed-available, assessed-empty, unavailable, missing, partially-resolved, unassessed, invalid. Keep all seven rather than collapsing any. | E |
| C11/current timing badge | `lifeAnalysisMapper.currentDashaEffect` already reads C11 correctly; its separate currentTimingEffect calls `deriveCareerTimingEffect`, which currently re-aggregates effects and defaults to neutral. Use explicit canonical direction or unavailable, with C11 kept separate. | B |

### B field preservation matrix
- Period: level (existing display alias period), actual planet, identity/parent, unchanged start/end, effect, direction, strength, role, semanticStatus, complete source assessment, condition, affliction, expression count/status, evidence basis, diagnostics and reason. Keep existing approved statement formatter as presentation only.
- C9 evidence: original canonical records remain on wrapper; emitted DomainEvidence occurrence IDs stay in evidenceIds, canonical C9 output IDs in a distinctly named field; no source or rule inference. For exact scoped records, require level/planet/period/parent ownership; for unscoped records, only existing explicit source identity can join, with no period-ID generation.
- Hierarchy and report validation: preserve the whole canonical object (including hierarchy, nullable overallEffect, relationship, refinements, concurrent challenge, diagnostics, rationale, report/period identity state). Carry C11 separately by reference; never use it to fill a C9 state.
- Compatibility: existing normalized timing return type remains; new fields optional for old snapshots. Missing canonical analysis stays unavailable; missing PD period data stays missing (no fabricated planet or identity).
- Validation: tests authored for owner execution; no local or CI runs during this review.

The external 17-item §9 checklist is still not supplied; E-04F cannot claim its individual acceptance until it is available.
