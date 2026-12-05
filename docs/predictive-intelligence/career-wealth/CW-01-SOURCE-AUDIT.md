# CW-01A — Per-Planet Domain Dasha Source Audit

**Status:** Source audit only; CW-01B decisions are not frozen  
**Audit base branch:** `main`  
**Exact audit base SHA:** `13724d660a481d653792643400f2865f6c2da9ca`  
**Governing contract:** [CW-00 Programme Contract](CW-00-PROGRAMME-CONTRACT.md), v1.1.0  
**Contract-declared base SHA:** `6cab11600c1809be86f5db8767b762697ed8bb55`  
**Scope:** Read-only source inspection, this document, and one existing regression test run. No production code, rules, calculations, or contracts were changed.

The CW-00 documents at this audit base still declare their historical base SHA above; this audit records the actual repository `HEAD` inspected. The CW-00 status remains **Draft for domain, architecture, and validation-owner approval**. No CW-01 owner receipt or standalone CW-01 specification was present under the programme directory at this SHA. The source-audit prompt's reference to “seven questions” is addressed below in seven source/gap sections; no absent specification text or approval has been inferred.

## Executive findings

1. **Canonical time ownership is present.** The Vimshottari engine calculates periods and active MD/AD/PD; `resolveAnalysisTemporalState` resolves the analysis date once. Career, Wealth, selected-period and product paths have existing adapters around this temporal state.
2. **Career C9 is substantially integrated but not a complete CW-01 per-planet contract.** The production Career interpreter builds C4–C10 inputs and passes canonical C9 analysis into C11. C9 assesses MD, AD and PD separately and preserves their source interval strings. Its current evidence contract has explicit upstream C5/C6 ID gaps, generated C9 identities/rule-like IDs, no period ID on evidence, and no separate level-completeness state.
3. **Career legacy paths remain.** The older CW-09 `careerDashaSynthesis` remains in the pipeline for timing, AI explanation, and trace compatibility. C11 is documented and wired as the Career final authority; the legacy final synthesis remains a compatibility artifact. The production `cw01Result` hierarchy is also separate from C11 and must not become a competing final authority.
4. **Wealth timing evidence is not a per-planet activation assessment.** `wealthDashaEvaluator.ts` finds Wealth house linkage and emits neutral timing evidence. The existing domain adapter consumes that output. Wealth V2 separately computes per-period/per-dimension timing effects; this is not yet a complete per-planet assessment with linkage, role, condition, completeness, and provenance for each active lord.
5. **The shared MD/AD/PD resolver has a reproduced invariant mismatch.** `DOES_NOT_ACTIVATE MD + DOES_NOT_ACTIVATE AD + ACTIVATES PD` resolves to `ACTIVATES`, with PD dominant. CW-00 requires that a supportive PD not manufacture full activation under a non-activating MD. An existing test currently asserts the mismatching behavior; the exact replacement outcome still needs an owner ruling.
6. **Numeric Dasha confidence is an unresolved contract issue.** `DashaTimingEvidence.confidence` is copied into hierarchy output but does not affect hierarchy resolution. Producers supply constants or a 0/0.5/1 heuristic. CW-00 does not authorize unapproved numeric confidence semantics.
7. **There are multiple hierarchy/projection surfaces.** The shared domain resolver and the product life-analysis hierarchy have separate combination logic. Wealth also exposes a CW-01 hierarchy result alongside the CW-05 final synthesis. Their authority and compatibility boundaries require explicit CW-01B decisions and regression coverage.

## 1. Programme contract and source inventory

CW-00 assigns CW-01 to Phase 2, after the Phase-1 canonical Career ownership handoff. Its required CW-01 outcomes include declared domain-specific roles/targets, linkage, hierarchy semantics, identity, completeness, and missing/conflict behavior. CW-00 expressly prohibits unsupported numerical confidence and says Dasha does not create natal promise. These are governing constraints, not evidence that CW-01 is approved or complete.

No `CW-01`-named document was found in `docs/predictive-intelligence/career-wealth/` at the audit base. Relevant current governance/source records are:

- [CW-00 Phase Dependency Matrix](CW-00-PHASE-DEPENDENCY-MATRIX.md) — CW-01 Phase-2 dependency and exit criteria.
- [CW-00 Evidence and Confidence Contract](CW-00-EVIDENCE-AND-CONFIDENCE-CONTRACT.md) — distinct missing/insufficient/unavailable states and prohibition on unapproved numeric confidence.
- [A01 Release Gates](../../product/period-based-career-wealth/A01-RELEASE-GATES.md) and [A02 Canonical Career/Wealth Independence](../../product/period-based-career-wealth/A02-CANONICAL-CAREER-WEALTH-INDEPENDENCE.md) — canonical authority boundaries.
- [A08 D2 Unavailability Guardrails](../../product/period-based-career-wealth/A08-D2-UNAVAILABILITY-GUARDRAILS.md) — D2 remains unavailable.
- [CW-05D Career Evidence Completeness & Dasha Activation Policy](../../career/phase2/CW-05D-EVIDENCE-COMPLETENESS-ACTIVATION-POLICY.md) — a Career-only C5/C6/C9 policy; it is not a Wealth Dasha rulebook.

The separate CW-01B decisions listed by the implementation prompt (domain role vocabularies, hierarchy ruling, confidence disposition, completeness/effect vocabulary, and owner receipts) remain open. No owner, date, approval scope, or durable decision receipt for those choices was found.

## 2. Canonical Dasha and selected-period authority

| Responsibility | Existing source and behavior |
|---|---|
| Period calculation and active selection | [Vimshottari engine](../../../src/engine/dasha/vimshottari.ts): `calculateVimshottari` owns timeline generation; `getActiveDasha` selects existing MD/AD/PD nodes and intervals. Engine nodes provide planet and start/end values, not a durable `id` field. |
| Dasha interpretation | [Dasha interpretation engine](../../../src/engine/dashaInterpretation/dashaInterpretation.ts): `analyzeActiveDasha` uses `getActiveDasha` and attaches interpretation/evidence to those periods. `DashaMahadashaInterpretation`, `DashaAntardashaInterpretation`, and `DashaPratyantardashaInterpretation` expose planet and interval, but no stable period ID. |
| As-of resolution | [resolveDashaForAsOf](../../../src/engine/dashaInterpretation/resolveDashaForAsOf.ts): with a valid explicit date, recomputes active Dasha for that date; if recomputation fails or yields no active Dasha, returns `undefined` rather than using an embedded report from another date. Without a valid explicit date it returns the embedded report. |
| Shared production temporal boundary | [resolveAnalysisTemporalState](../../../src/core/analysis/resolveAnalysisTemporalState.ts): validates `AnalysisContext.asOf`, calls `resolveDashaInterpretationForAsOf`, and returns frozen temporal state. Its consumers should use this result rather than independently selecting active periods. |
| Selected-period validation | [selectedPeriodActivationContext](../../../src/core/analysis/selectedPeriodActivationContext.ts): selects existing canonical MD/AD(/PD) interpretation nodes, retains source interval strings, uses `[start,end)` semantics, checks MD/AD/PD containment and membership, and does not recalculate periods. Product IDs are encoded in the selected-period layer; they are not engine evidence or rule IDs. |

**Integration limitation:** `CareerDomainInterpreterV2` explicitly records that `buildSelectedCareerDashaActivation` is not wired into the production C11 path. The current C9 path is for the active period from shared temporal state. Selected-period activation remains a separate integration path and must retain the existing context validator and insufficiency guardrails.

## 3. Career C4–C11 and current C9 path

### Source/call map

1. [buildCareerNatalAnalysis](../../../src/domain/career/careerNatalConvergence.ts) runs the one-way C4 → C5 → C6 → C7 sequence:
   - C4 structural reasoning: `buildCareerStructuralReasoning`.
   - C5 planetary relevance: `buildCareerPlanetaryRelevance`.
   - C6 planetary condition: `buildCareerPlanetaryCondition`.
   - C7 lord relationships: `buildCareerLordRelationships`.
2. [CareerDomainInterpreterV2](../../../src/domain/career/CareerDomainInterpreterV2.ts) builds the canonical foundation, resolves C8 expression through the mechanism-based resolver, then calls `buildCareerDashaAnalysis` with `options.temporalState.dashaInterpretation`.
3. [careerDashaIntegration](../../../src/domain/career/careerDasha/careerDashaIntegration.ts) prefers the supplied canonical temporal-state interpretation over `horoscope.dashaInterpretation`. It extracts MD/AD/PD planet and start/end values from current periods without recalculating intervals.
4. [careerDashaActivation](../../../src/domain/career/careerDasha/careerDashaActivation.ts) resolves each level independently using the Career structural result and its planet context. The context carries C5 relevance, C6 condition, C8 expression, and C5 qualified-aspect detail where present. [CW-05D](../../career/phase2/CW-05D-EVIDENCE-COMPLETENESS-ACTIVATION-POLICY.md) freezes the current Career qualified-aspect and conditional-eligibility guards.
5. The integration assembles `CareerDashaCanonicalAnalysis` and evidence; [C11 integration](../../../src/domain/career/careerFinalSynthesis/careerFinalSynthesisIntegration.ts) consumes canonical C4–C10 analyses and timing. `CareerDomainInterpreterV2` builds a preliminary C11 result for evidence-reference validation, then a final C11 result with timing. `canonicalCareerFinalSynthesis` is projected as authoritative; `careerFinalSynthesis` is retained as a compatibility artifact.

### Current evidence and completeness gaps

- `CareerDashaCanonicalPeriod` retains level, planet, start/end, effect, direction, strength and selected diagnostics. The period nodes do not have a canonical stable ID to pass through.
- `CareerDashaCanonicalEvidence.identityKey` is currently generated from `CAREER_DASHA`, level, planet and role; its `id` adds effect. The identity therefore does not include the canonical period interval/identity. Do not treat these generated C9 strings as upstream semantic identities.
- `buildActivationEvidence` documents that C5 relevance and C6 condition producers do not expose individual evidence IDs; the resulting `relevanceEvidenceIds` and `conditionEvidenceIds` are empty. It also uses generated canonical evidence keys as `sourceIds` and `activationRuleIds`. C8 expression IDs are preserved where present. This is a declared provenance gap, not permission to invent upstream IDs or rule IDs.
- `resolveNatalRootEvidenceIds` associates planets partly by parsing canonical key strings and, for legacy structural keys, by fixed underscore slots. CW-00's no-inferred-links requirement means this existing bridge must not be mistaken for an approved CW-01 root-link contract.
- `buildCanonicalEvidence` deduplicates by level/planet/role identity and merges source, rule and root arrays. It does not have a source period ID in its identity key. This is not sufficient by itself to distinguish the same planet/level across different selected periods.
- C9 resolves MD/AD/PD independently and carries condition assessment/diagnostics, but the output does not separately encode per-level `FULL`/`PARTIAL`/`UNAVAILABLE` assessment completeness. Effect and completeness are therefore not yet separate contract dimensions.

### Existing parallel Career paths

- [careerDashaPlanetarySynthesis](../../../src/domain/career/careerDasha/careerDashaPlanetarySynthesis.ts) is documented as the CW-09 compatibility implementation; [careerDashaSynthesis](../../../src/domain/career/careerDasha/careerDashaSynthesis.ts) delegates to it. This weighted legacy synthesis still feeds Career timing synthesis, AI explanation context, and reconciliation traces. The interpreter comments identify canonical C9—not CW-09 weighted scores—as the Dasha verdict source.
- `evaluateCareerReasoningHierarchy` consumes the C9 per-level effects and creates a separate `cw01Result`; the interpreter uses that for its reasoning/manifestation projection. It is not the C11 result and must not become a second Career final authority.
- Product mapping distinguishes canonical C9 timing from legacy timing. [domainTimingAdapter](../../../src/domain/interpretation/domainTimingAdapter.ts) uses canonical C9 when available and does not fall back to CW-09 when C9 is unavailable.

**CW-01A assessment:** Career has reusable canonical per-level activation and evidence plumbing, but the source does not yet satisfy the full per-planet contract in the master prompt. In particular, evidence identity/provenance and explicit completeness need owner-approved treatment before adapting or extending this path.

## 4. Wealth Dasha producers and CW-05 boundary

### Producer layering

- [wealthDashaEvaluator](../../../src/engine/themeInterpretation/evaluators/wealthDashaEvaluator.ts) inspects active MD/AD/PD lords against Wealth-relevant house lords, occupants, aspects to relevant houses, and aspects to Wealth lords. Natural-significator wording is appended only after actual linkage. It returns linked timing records, not a full activation assessment.
- [wealthDashaRules](../../../src/engine/themeInterpretation/rules/wealth/wealthDashaRules.ts) turns those records into conditional, neutral `TIMING` evidence. The `strength` field means period level (`MAHADASHA`/`ANTARDASHA`), not Wealth strength or activation.
- [wealthEvidenceProducer](../../../src/domain/wealth/wealthEvidenceProducer.ts) is already a domain adapter over the registered engine theme evidence producer; it builds context from the supplied Dasha report and passes the emitted records into Wealth V2. [WealthDomainInterpreterV2](../../../src/domain/wealth/WealthDomainInterpreterV2.ts) maps these to Wealth-owned evidence and evaluates MD/AD/PD by Wealth dimension.

### CW-01A adapter decision

**Recommendation: reuse the existing Wealth producer through the domain adapter; do not migrate or duplicate `wealthDashaEvaluator` rule internals in CW-01.** The current evaluator is a timing/linkage producer and does not establish per-planet roles, condition, level completeness, or activation. The adapter can preserve it as bounded input evidence while a separately approved Wealth-owned contract defines any additional per-planet assessment. This is an audit recommendation only; it does not approve any new Wealth rule or settle CW-01B role vocabulary.

### Current Wealth integration and authority gap

- Wealth V2 computes period timing activation for each level and four dimensions, then passes a coarser one-per-level `DashaTimingEvidence` to `evaluateWealthReasoningHierarchy`. The current mapper reduces the four dimension effects to a single level effect; the effect mapping and missing state need explicit contract coverage before being reused as a per-planet model.
- The Wealth hierarchy result feeds top-level `DomainInterpretation` conclusion/manifestation fields. A separate [CW-05 final synthesis](../../../src/domain/careerWealth/finalSynthesis/wealthFinalSynthesis.ts) is also generated and stored as `conclusionData.wealthFinalSynthesis`; product mapping exposes that CW-05 object separately.
- CW-00 and the [A01 release baseline](../../product/period-based-career-wealth/A01-FUNCTIONAL-ASSURANCE-BASELINE.md) identify CW-05 as sole final Wealth authority. The coexistence of the CW-01 hierarchy-driven top-level result and CW-05 final-synthesis projection is an authority/projection reconciliation item for CW-01B/G, not an authorization to change CW-05 here.
- CW-05 forces D2 to `UNAVAILABLE`; [A08](../../product/period-based-career-wealth/A08-D2-UNAVAILABILITY-GUARDRAILS.md) documents the gate. The Wealth Dasha adapter must not promote D2 or use Career rules/evidence.

No standalone Wealth per-planet Dasha rulebook was found among the CW-05 records inspected. The current implementation and CW-00 authority statements are source evidence; they do not supply the missing CW-01 Wealth owner decision.

## 5. MD/AD/PD hierarchy defect — exact reproduction

The shared resolver is [dashaHierarchy.ts](../../../src/domain/reasoning/dashaHierarchy.ts); its existing cases are in [dashaHierarchy.test.ts](../../../src/domain/reasoning/dashaHierarchy.test.ts). For the exact existing test input:

```ts
md = { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 }
ad = { level: 'AD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['AD_1'], confidence: 1 }
pd = { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
```

| | Result |
|---|---|
| CW-00 / CW-01 invariant | A supportive PD must not manufacture full activation under a non-activating MD; expected `finalEffect !== 'ACTIVATES'`. The exact non-full result should be frozen by the domain owner. |
| Current resolver | `finalEffect: 'ACTIVATES'`, `dominantLevel: 'PD'`. The neutral-MD branch treats neutral AD as no usable signal and surfaces any non-neutral PD effect. |
| Existing test | Explicitly expects the PD effect to surface as `ACTIVATES`; this expectation conflicts with the CW-00 invariant. |

The same test file also covers `DOES_NOT_ACTIVATE MD + INSUFFICIENT_DATA AD + ACTIVATES PD`, which likewise surfaces PD activation. Do not change either behavior until the CW-01B hierarchy ruling is recorded.

The product-layer [combineTimingHierarchy](../../../src/product/life-analysis/dashaHierarchyUtils.ts) is a second implementation: for a non-activating MD and supportive PD it caps the result at `PARTIALLY_ACTIVATES`. Its rules and heuristic confidence are not a substitute for an owner decision and currently do not exactly match the shared resolver.

## 6. Confidence inventory and proposed disposition

The shared [DashaTimingEvidence](../../../src/domain/reasoning/dashaHierarchy.ts) type has a required numeric `confidence`. The shared resolver copies it into `DirectionalTimingResult`; it does not read it when selecting `finalEffect` or `dominantLevel`.

| Producer/consumer | Current behavior |
|---|---|
| Career production | `deriveDashaTimingConfidence` returns `0`, `0.5`, or `1` from context resolution, linked natal roots, effect resolution, and condition assessment. |
| C9 hierarchy adapter | `careerDashaActivation.ts` supplies constant `1` for MD, AD and PD when invoking the shared resolver. |
| Wealth production | `WealthDomainInterpreterV2` supplies constant `1.0` for each MD/AD/PD hierarchy record. |
| Shared output | `resolveDashaHierarchy` copies the value unchanged into `TimingHierarchyResult.md/ad/pd`. No decision arithmetic consumes it. |
| Direct test consumer | The Career boundary golden test checks positive versus zero output. No product projection of this `DashaTimingEvidence.confidence` was found. Other Dasha confidence fields in engine interpretation and product hierarchies are distinct fields/models. |

**Recommendation, not a freeze:** do not carry numeric `confidence` into the CW-01 per-planet assessment or use it to rank/aggregate levels. Replace its meaning with explicit completeness/availability dimensions under the approved CW-01 contract. For compatibility, retain the legacy field only until its output consumers are migrated, mark it non-authoritative/deprecated, and remove it only through the agreed type/API change. CW-00's prohibition on unapproved numeric confidence applies; this report does not retrospectively approve existing values.

## 7. Missing-state defaults, product consumers, tests and fixtures

### Missing-state fabrication points in the reasoning hierarchies

- [careerReasoningHierarchy](../../../src/domain/career/careerReasoningHierarchy.ts) substitutes missing MD, AD and PD inputs with `INSUFFICIENT_DATA`, empty evidence IDs, and confidence `0`.
- [wealthReasoningHierarchy](../../../src/domain/wealth/wealthReasoningHierarchy.ts) has the same three substitutions in `evaluateWealthDimension` and again in `evaluateWealthReasoningHierarchy` (six sites total).

These are synthetic fallback records, not canonical per-level assessments. They collapse absence into an effect plus zero confidence and do not retain the reason, source availability, or completeness status. CW-00 distinguishes `MISSING`, `INSUFFICIENT_DATA`, `UNAVAILABLE`, `BLOCKED`, and `NOT_ASSESSED`; CW-01F must replace or explicitly contain these defaults after CW-01B defines the new shape.

### Product projections and consumers

- [productAnalysisMapper](../../../src/product/analysis/productAnalysisMapper.ts) sources global current MD/AD/PD from `temporalState.dashaInterpretation.current`. It annotates effects only from Career C9 activations; Wealth cannot populate that global Career-scoped view. If canonical current periods are absent, it returns an empty current view rather than promoting domain activation periods.
- [buildDashaTimingViewModel](../../../src/product/dasha-timing/buildDashaTimingViewModel.ts) is a pure projection from canonical temporal state and precomputed domain timing; it does not calculate Vimshottari.
- [activeDashaMapper](../../../src/product/life-analysis/dasha/activeDashaMapper.ts) and [buildDashaInterpretationProduct](../../../src/product/life-analysis/dasha/buildDashaInterpretationProduct.ts) project engine period interpretation and compare it with canonical Career C9 periods.
- [dashaCareerHierarchy](../../../src/product/life-analysis/dashaCareerHierarchy.ts), [dashaWealthHierarchy](../../../src/product/life-analysis/dashaWealthHierarchy.ts), and [dashaHierarchyUtils](../../../src/product/life-analysis/dashaHierarchyUtils.ts) provide additional display-oriented MD/AD/PD aggregation. Their semantics and confidence are separate from the shared domain resolver and should be tested for projection parity without treating them as domain authorities.
- [domainTimingAdapter](../../../src/domain/interpretation/domainTimingAdapter.ts) projects C9 canonical evidence into Career product timing and adapts Wealth period timing evidence; it does not use legacy Career Dasha as a fallback for C9.

### Existing relevant tests and fixtures

These suites are existing engineering coverage, not predictive validation:

- Engine/temporal: [vimshottari.test.ts](../../../src/engine/dasha/vimshottari.test.ts), [intervalSemantics.test.ts](../../../src/engine/dasha/invariants/intervalSemantics.test.ts), [dashaDeterminism.test.ts](../../../src/engine/dasha/invariants/dashaDeterminism.test.ts), [dashaInterpretation.test.ts](../../../src/engine/dashaInterpretation/dashaInterpretation.test.ts), [resolveDashaForAsOf.test.ts](../../../src/engine/dashaInterpretation/resolveDashaForAsOf.test.ts), [resolveAnalysisTemporalState.test.ts](../../../src/core/analysis/resolveAnalysisTemporalState.test.ts), and [selectedPeriodActivationContext.test.ts](../../../src/core/analysis/selectedPeriodActivationContext.test.ts).
- Career: [careerDashaActivation.test.ts](../../../src/domain/career/careerDasha/careerDashaActivation.test.ts), [careerDashaIntegration.test.ts](../../../src/domain/career/careerDasha/careerDashaIntegration.test.ts), [careerDashaPlanetarySynthesis.test.ts](../../../src/domain/career/careerDasha/careerDashaPlanetarySynthesis.test.ts), [careerDashaSynthesis.test.ts](../../../src/domain/career/careerDasha/careerDashaSynthesis.test.ts), [selectedCareerDashaActivation.test.ts](../../../src/domain/career/careerDasha/selectedCareerDashaActivation.test.ts), and [careerBoundaryAcceptance.test.ts](../../../src/domain/career/__tests__/golden/careerBoundaryAcceptance.test.ts).
- Wealth: [wealthDashaRules.test.ts](../../../src/engine/themeInterpretation/tests/wealthDashaRules.test.ts), [WealthDomainInterpreterV2.test.ts](../../../src/domain/wealth/WealthDomainInterpreterV2.test.ts), [wealthReasoningHierarchy.test.ts](../../../src/domain/wealth/wealthReasoningHierarchy.test.ts), and [selectedWealthDashaActivation.test.ts](../../../src/domain/wealth/selectedWealthDashaActivation.test.ts).
- Shared/product: [dashaHierarchy.test.ts](../../../src/domain/reasoning/dashaHierarchy.test.ts), [dashaHierarchyIntegration.test.ts](../../../src/product/life-analysis/dashaHierarchyIntegration.test.ts), [dashaTimingViewModel.test.ts](../../../src/product/dasha-timing/__tests__/dashaTimingViewModel.test.ts), [canonicalPath.test.ts](../../../src/product/analysis/__tests__/canonicalPath.test.ts), and [productAnalysisMapper.test.ts](../../../src/product/analysis/__tests__/productAnalysisMapper.test.ts).
- Fixtures include [canonicalChart.ts](../../../src/test/fixtures/canonicalChart.ts) and [wealth-v2-golden.fixture.ts](../../../src/domain/wealth/wealth-v2-golden.fixture.ts). Engine/golden fixtures establish implementation behavior; they are not independent reference calculations or predictive case validation.

## CW-01A gap report and handoff

| Priority | Gap to resolve before/within implementation | Required containment |
|---|---|---|
| P1 | Owner-approved Career and Wealth role/linkage/condition/effect contracts are absent. | CW-01B must record each domain's approved vocabulary, sources, polarity, and exclusions before production reasoning changes. |
| P1 | Shared resolver permits PD activation beneath non-activating MD, contrary to CW-00; current test encodes that behavior. | Record the owner hierarchy ruling first; update the resolver only in its approved implementation phase. |
| P1 | Career evidence keys/rule IDs are generated and C5/C6 source evidence IDs are absent; root resolution includes parsed/legacy identity strings. | Do not relabel generated values as upstream provenance. Define explicit source/root identity handoff before extending C9. |
| P1 | Wealth adapter provides timing/linkage evidence, not a complete independent per-planet Wealth model. | Reuse as bounded evidence via the existing adapter; no Career import or interpretation of timing-only strength. |
| P1 | CW-01 hierarchy output and final authorities coexist; Wealth V2 projects both hierarchy-driven top-level fields and CW-05 final synthesis. | Preserve C11/CW-05 as sole final authorities; reconcile projection boundaries and test for no hybrid conclusion. |
| P2 | No canonical period ID exists on engine interpretation nodes; C9 evidence identity omits interval identity. | Contract must specify use of source node identity/interval and parent relation; do not fabricate evidence IDs or treat product selection IDs as source IDs. |
| P2 | Missing MD/AD/PD defaults collapse absence into `INSUFFICIENT_DATA` plus empty IDs and numeric zero. | CW-01B defines completeness/missing vocabulary; CW-01F changes these sites to explicit missing/unavailable assessments. |
| P2 | Numeric timing confidence values and separate product hierarchy confidence heuristics exist without one approved Dasha confidence contract. | Do not port or calibrate them; obtain the Phase-4/CW-01B owner ruling and keep coverage/effect separate. |
| P2 | Product hierarchy aggregation differs from the shared domain resolver. | Treat product as projection; test against the approved canonical result and do not let it calculate a second conclusion. |
| P2 | No CW-01 source contract, owner receipt, or Wealth per-planet Dasha rulebook was found at this base. | Keep decisions explicitly pending; engineering tests do not imply owner approval or predictive validation. |

### CW-01A validation record

- Exact base SHA inspected: `13724d660a481d653792643400f2865f6c2da9ca`.
- Targeted command: `.\node_modules\.bin\vitest.cmd run src\domain\reasoning\dashaHierarchy.test.ts` — exit code `0`; **1 test file passed, 10 tests passed**. This includes the exact neutral-MD/neutral-AD/supportive-PD reproduction above.
- `npx tsc --noEmit`: **NOT_RUN** (documentation-only audit).
- Full test/build/CI/browser suites: **NOT_RUN**.
- No production calculation or reasoning changes; no owner approval, predictive validation, or release certification is claimed.
