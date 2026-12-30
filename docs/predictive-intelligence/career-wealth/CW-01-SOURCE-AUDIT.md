# CW-01A — Per-Planet Domain Dasha Source Audit

> **Current Career-only audit:** See the dated post-FIX-11 re-audit appended below (main `58436fad1c035213f0891f627cbb39724a377f9f`). The original section is preserved as historical evidence; its observations about missing period IDs, unapproved hierarchy and absent per-period assessments are not statements about current main. See [the implementation plan](CW-01-CAREER-IMPLEMENTATION-PLAN.md) for the six-PR Career convergence sequence.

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
5. **Historical evidence (13724d66): the shared MD/AD/PD resolver had a reproduced invariant mismatch.** `DOES_NOT_ACTIVATE MD + DOES_NOT_ACTIVATE AD + ACTIVATES PD` resolves to `ACTIVATES`, with PD dominant. CW-00 requires that a supportive PD not manufacture full activation under a non-activating MD. The historical test asserted that behavior. See A4 for the audited-main reproduction; this is not a current defect claim.
6. **Numeric Dasha confidence is an unresolved contract issue.** `DashaTimingEvidence.confidence` is copied into hierarchy output but does not affect hierarchy resolution. Producers supply constants or a 0/0.5/1 heuristic. CW-00 does not authorize unapproved numeric confidence semantics.
7. **Historical evidence (13724d66): multiple hierarchy/projection surfaces.** At that revision the shared domain resolver and the product life-analysis hierarchy had separate combination logic; see A4 for the current shared call path. Wealth also exposes a CW-01 hierarchy result alongside the CW-05 final synthesis. Their authority and compatibility boundaries require explicit CW-01B decisions and regression coverage.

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

## 5. Historical MD/AD/PD hierarchy defect — reproduction on 13724d66

The shared resolver is [dashaHierarchy.ts](../../../src/domain/reasoning/dashaHierarchy.ts); its existing cases are in [dashaHierarchy.test.ts](../../../src/domain/reasoning/dashaHierarchy.test.ts). Historical evidence at `13724d660a481d653792643400f2865f6c2da9ca`: `src/domain/reasoning/dashaHierarchy.ts::resolveDashaHierarchy` directly evaluated the neutral-MD branch (tested by `dashaHierarchy.test.ts`); this is not the post-FIX-11 resolver. For the historical test input:

```ts
md = { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 }
ad = { level: 'AD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['AD_1'], confidence: 1 }
pd = { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
```

| | Result |
|---|---|
| CW-00 / CW-01 invariant | A supportive PD must not manufacture full activation under a non-activating MD; expected `finalEffect !== 'ACTIVATES'`. The exact non-full result should be frozen by the domain owner. |
| Historical resolver | `finalEffect: 'ACTIVATES'`, `dominantLevel: 'PD'`. The neutral-MD branch treats neutral AD as no usable signal and surfaces any non-neutral PD effect. |
| Historical test | Explicitly expected the PD effect to surface as `ACTIVATES`; this expectation conflicts with the CW-00 invariant. |

The same test file also covers `DOES_NOT_ACTIVATE MD + INSUFFICIENT_DATA AD + ACTIVATES PD`, which likewise surfaces PD activation. These are historical results, not a request to revert the newer resolver. See A4 for current behavior and owner gate.

The product-layer [combineTimingHierarchy](../../../src/product/life-analysis/dashaHierarchyUtils.ts) was a second implementation at that SHA (`synthesizeCareerDashaHierarchy` → `combineTimingHierarchy`): for a non-activating MD and supportive PD it capped the result at `PARTIALLY_ACTIVATES`. Its rules and heuristic confidence are not a substitute for an owner decision and did not exactly match the historical shared resolver.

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
- [dashaCareerHierarchy](../../../src/product/life-analysis/dashaCareerHierarchy.ts), [dashaWealthHierarchy](../../../src/product/life-analysis/dashaWealthHierarchy.ts), and [dashaHierarchyUtils](../../../src/product/life-analysis/dashaHierarchyUtils.ts) provide additional display-oriented MD/AD/PD aggregation. At the historical SHA their semantics and confidence were separate from the shared domain resolver and should be tested for projection parity without treating them as domain authorities.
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
| P1 | Historical `resolveDashaHierarchy` at 13724d66 permitted PD activation beneath non-activating MD; historical test encoded it. Current resolver prevents it (A4). | Record the owner hierarchy ruling first; update the resolver only in its approved implementation phase. |
| P1 | Career evidence keys/rule IDs are generated and C5/C6 source evidence IDs are absent; root resolution includes parsed/legacy identity strings. | Do not relabel generated values as upstream provenance. Define explicit source/root identity handoff before extending C9. |
| P1 | Wealth adapter provides timing/linkage evidence, not a complete independent per-planet Wealth model. | Reuse as bounded evidence via the existing adapter; no Career import or interpretation of timing-only strength. |
| P1 | CW-01 hierarchy output and final authorities coexist; Wealth V2 projects both hierarchy-driven top-level fields and CW-05 final synthesis. | Preserve C11/CW-05 as sole final authorities; reconcile projection boundaries and test for no hybrid conclusion. |
| P2 | No canonical period ID exists on engine interpretation nodes; C9 evidence identity omits interval identity. | Contract must specify use of source node identity/interval and parent relation; do not fabricate evidence IDs or treat product selection IDs as source IDs. |
| P2 | Missing MD/AD/PD defaults collapse absence into `INSUFFICIENT_DATA` plus empty IDs and numeric zero. | CW-01B defines completeness/missing vocabulary; CW-01F changes these sites to explicit missing/unavailable assessments. |
| P2 | Numeric timing confidence values and separate product hierarchy confidence heuristics exist without one approved Dasha confidence contract. | Do not port or calibrate them; obtain the Phase-4/CW-01B owner ruling and keep coverage/effect separate. |
| P2 | Historical product `combineTimingHierarchy` aggregation differed from `resolveDashaHierarchy` at 13724d66; current adapter delegates (A4). | Treat product as projection; test against the approved canonical result and do not let it calculate a second conclusion. |
| P2 | No CW-01 source contract, owner receipt, or Wealth per-planet Dasha rulebook was found at this base. | Keep decisions explicitly pending; engineering tests do not imply owner approval or predictive validation. |

### CW-01A validation record

- Exact base SHA inspected: `13724d660a481d653792643400f2865f6c2da9ca`.
- Targeted command: `.\node_modules\.bin\vitest.cmd run src\domain\reasoning\dashaHierarchy.test.ts` — exit code `0`; **1 test file passed, 10 tests passed**. This includes the exact neutral-MD/neutral-AD/supportive-PD reproduction above.
- `npx tsc --noEmit`: **NOT_RUN** (documentation-only audit).
- Full test/build/CI/browser suites: **NOT_RUN**.
- No production calculation or reasoning changes; no owner approval, predictive validation, or release certification is claimed.

---

# CW-01A — Post-FIX-11 Career-only re-audit

**Audit date:** 2026-12-30
**Exact audited main:** `58436fad1c035213f0891f627cbb39724a377f9f`
**Scope:** Career C9 activation evidence and hierarchy convergence. Documentation only. No production, test, rule, API, scoring or Wealth changes.
**Status:** Source inspection complete; engineering release/approval gates remain open.
**Next:** [CW-01 Career implementation plan](CW-01-CAREER-IMPLEMENTATION-PLAN.md).

## A1. Revision, dependency and actual baseline record

GitHub compare confirmed the FIX-11 review-hardening head `1bc15d63d335b988bde22ef075bd327c2275ecbb` is an ancestor of this main (26 commits behind, zero ahead; PR [#214](https://github.com/bhumanyu/coreAsstroG3/pull/214) merged as `d10c44532b3a8fbf204963d189ee40fb6f3c16e8`). The newer main includes a subsequent change to `planetStrengthSourceValidation.ts`; do not audit or implement from the old FIX-11 branch. The repository's prior local mirror was advanced using the GitHub compare manifest and contents at the exact target SHA (81 changed paths, all blob hashes checked). The primary temporal/C9/hierarchy/C11/product/AI files and existing CW-01 documents were independently checked against their exact-SHA GitHub blob hashes. Local transport uses a mirror, not a claim that a native git checkout has the same object SHA. The PR base is the actual GitHub SHA.

| Verification evidence | Revision / run | Observed result |
|---|---|---|
| FIX-11 PR CI | [52544737579](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52544737579), PR head `1bc15d63` | Root lint failed; root tests skipped; server verify step failed. Historical result, not proof current main fails the same way. |
| FIX-11 PR browser/release | [52544737732](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52544737732), [52544737478](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52544737478) | Browser acceptance and release gate failed. |
| Current main CI | [52683560879](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52683560879), exact audited SHA | Root lint **success**, standard root tests **success** (standard config includes Career/FIX-11 acceptance), Gate-0 tests and import-boundary **success**; Gate-0 parity/certification **failure**, browser bundle build/scan skipped; server verify and container/DB/runtime certification steps **success**. Job build-and-test failed overall. |
| Current main browser | [52683560610](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52683560610), audited SHA | In progress at inspection; no pass claimed. |
| Initial CW-01A local commands | Not executed | Original observation preserved; review-hardening verification recorded in A7 below. |

### FIX-11 dependency and release status (at original observation)

| Dependency dimension | Evidence / status | Blocks decision-only CW-01B? | Blocks production implementation/integration or release? |
|---|---|---|---|
| Implementation / merge | Implemented and merged (#214); ancestor of audited main. | No, after A review. | Merge alone does not satisfy verification. |
| Targeted FIX-11 verification | Standard exact-main tests succeeded; targeted standalone FIX-11 owner receipt/count not established here. Prior PR CI failed lint and skipped root tests. | No; record pending, no code authorization. | Yes, owner must confirm targeted FIX-11 acceptance on relevant revision before B code or C–F production changes. |
| Exact-main CI | Run 52683560879: root lint/tests and server verification succeeded; overall build-and-test failed; build/scan skipped. | No, for decision documentation only. | Yes, owner must disposition failed/skipped gates before production; F requires exact-SHA acceptance. |
| Gate-0 parity/certification | **FAILED** at the audited SHA. This audit does not attribute the failure to FIX-11 or Career. | No, for decision documentation only. | Yes; explicit owner disposition required before production, passing required certification before release. |
| Browser acceptance | Run 52683560610 was **IN PROGRESS at original observation**; no pass asserted. | No, for decision documentation only. | Pending release acceptance; resolve before production gate disposition and obtain required pass before release. |

CW-01B may record existing DR-08 rows and owner decisions once A is reviewed; it must not change hierarchy code without an explicit rule receipt and FIX-11 verification/gate disposition. Full FIX-11 release certification is **not established**. No golden results may be refreshed to bypass a failing gate.

## A2. Current call graph and authoritative temporal contract

```mermaid
flowchart TD
  V[Vimshottari timeline: canonical period and parent IDs] --> S[getActiveDasha at AnalysisContext.asOf]
  S --> AI[analyzeActiveDasha / resolveDashaInterpretationForAsOf]
  AI --> T[resolveAnalysisTemporalState]
  T --> I[CareerDomainInterpreterV2]
  N[C4 structural / C5 relevance / C6 condition / C7 relationships] --> C8[C8 expression]
  N --> C9[buildCareerDashaAnalysis]
  C8 --> C9
  I --> C9
  C9 --> L[MD / AD / PD resolveLevel independently]
  L --> H[resolveDashaHierarchy + MD/AD relationship]
  H --> A[Canonical C9 periods / evidence / hierarchy]
  A --> C11[C11 final Career authority]
  C10[D10 supporting refinement] --> C11
  N --> C11
  C8 --> C11
  A --> P[Product and AI projections: target single projection]
  C11 --> P
  I -. legacy parallel .-> W[CW-09 weighted Dasha synthesis]
  W -. legacy timing .-> CT[Career transit / timing compatibility]
  CT --> C11
  A -. repeated resolution today .-> R[CW-01 reasoning / product / AI hierarchy adapters]
  R -. divergent compatibility outputs .-> P
  C11 --> FIX11[FIX-11 read-only planetary projection]
```

| Source at audited revision | Current behavior | Verdict / open boundary |
|---|---|---|
| `src/engine/dasha/vimshottari.ts:530,804` | `calculateVimshottari` is the calendar producer; `getActiveDasha` validates timeline, then finds nested MD/AD/PD at `start <= asOf < end`. Returns original nodes or null; no current path partial node invention. | Preserve unchanged. No new calendar or independent selector. |
| `src/engine/dasha/dashaPeriodIdentity.ts`, `vimshottari.ts:332–739` | Existing **DASHA:V1** identity minted by engine, using canonical (unclipped where applicable) period boundaries; MD has no parent, AD references MD, PD references AD. Display intervals may be clipped; ID must not be reminted using displayed dates. | Prior historical audit's “no ID” gap is closed. Use existing branded `CanonicalDashaPeriodId` and parent validation, not a new convention or PBA selection key. IDs scoped to chart/run. |
| `src/engine/dashaInterpretation/dashaInterpretation.ts:1042–1138` | `analyzeActiveDasha` uses the above selector; separately invokes buildActivation for actual three lords; passes planet/start/end/periodId/parentPeriodId verbatim into active nodes. Generic interpretation/confidence is not C9 activation authority. | Preserve producer. |
| `resolveDashaForAsOf.ts` (engine interpretation) and `src/core/analysis/resolveAnalysisTemporalState.ts` | Valid explicit asOf requests active report once; failed/no active selection returns undefined. A non-explicit/invalid date fallback exists in generic helper; temporal resolver rejects invalid asOf. Report replaces current & activePeriods with the same active result. | Canonical boundary works; **downstream missing-report fallback below does not**. |
| `CareerDomainInterpreterV2.ts:231,426–437`; `careerDashaIntegration.ts:370,706–855,2165–2190` | Passes `options.temporalState.dashaInterpretation`; C9 copies active node fields verbatim and does not recalculate time. However, `input.dashaInterpretation ?? input.horoscope.dashaInterpretation` and `getCurrentDasha` nullish fallback erase distinction between supplied-unavailable and omitted legacy input. | **A-T01 (P1)**: missing canonical report can silently substitute stale embedded periods; no asOf check at C9 handoff. Add explicit temporal handoff/availability discriminator in D, legacy omission supported separately; tests with different embedded active date and undefined temporal report. |
| `dashaReportIdentity.ts:250+`; integration: identityValidation/canonicalIdentity | Validates report tree and active chains; C9 preserves reportIdentityValidation and strips period IDs when validation fails. But context building continues using current values after INVALID/INCOMPLETE report if nodes exist, and direct MD/AD property dereferences precede optional handling. | **A-T02 (P1)**: invalid report can still produce unscoped activation/evidence; malformed missing MD/AD may throw. Distinguish complete LEGACY identity-free inputs from invalid chains. Guard before dereference/eligibility; do not reinterpret invalid source as missing-only. |
| `careerDashaIntegration.ts:2075+`; `selectedCareerDashaActivation.ts:426+`; `src/product/analysis/selectedPeriodProductService.ts:101+,212` | Selected path already production-wired through PBA service; validates selected MD/AD(/PD) nodes and uses shared C9 assembly; no current fallback, optional PD stays absent. Selection key not producer identity. | Reuse; current C11 and selected result are distinct scopes. Do not reselect or mutate current snapshot on selection. Existing comment in interpreter about lack of selected wiring refers to current C11 path, not absence of PBA integration. |

### Four-state temporal fallback contract (A-T01/A-T02; required in CW-01D)

Current-source paths below are static observations on 58436fad; required results are migration acceptance, not claims that the defects are already fixed. `CareerDomainInterpreterV2.ts::interpretCareerV2` requires `options.temporalState` and dereferences it (231, 436); C9 currently receives only its report, not the state's presence or asOf.

| Input state | Current caller and fallback condition | Required behavior / acceptance case |
|---|---|---|
| (a) No canonical temporal state supplied | Direct legacy `careerDashaIntegration.ts::buildCareerDashaAnalysis` (2165–2169) accepts optional report; `input.dashaInterpretation ?? input.horoscope.dashaInterpretation`. Production interpreter is not an omitted-state API. | Compatibility eligible only for genuinely omitted state. Test direct legacy caller without state/report/embedded report: unavailable, no fabricated nodes; with explicitly supplied valid legacy report, validate it and preserve intervals. |
| (b) Canonical state supplied, Dasha unavailable | `interpretCareerV2` passes undefined `options.temporalState.dashaInterpretation`; `buildCareerDashaAnalysis` nullish-coalesces to embedded report; `buildCareerDashaActivationContext` (769–772) and `getCurrentDasha` (374) can repeat fallback. | **Forbidden** fallback. Test a valid state with unavailable report plus otherwise valid embedded report at a different asOf: no borrowed planets, dates, IDs, evidence or effect; retain unavailable diagnostic. |
| (c) Canonical state malformed/invalid | `resolveAnalysisTemporalState` rejects invalid context asOf, but `interpretCareerV2` does not validate a supplied state's asOf/report pairing. Nullish report triggers same fallback; non-null invalid report passes the ?? test but `getCurrentDasha` uses current ?? activePeriods and `buildCareerDashaActivationContext` dereferences MD/AD despite identity-validation failures. | **Forbidden** fallback. Test malformed supplied state/report (both nullish and non-null malformed, wrong-identity or asOf mismatch) with valid embedded report: explicit invalid-source/unresolved diagnostic, no crash, no borrowed data and no activation. Preserve missing vs invalid as approved in B. |
| (d) Legacy caller supplies only embedded report | Direct `buildCareerDashaAnalysis` with no supplied canonical state/report chooses `horoscope.dashaInterpretation`; `getCurrentDasha` reads its current ?? activePeriods. This is the embedded-only subset of (a), not an unavailable canonical report. | Compatibility allowed only for valid legacy input. Test valid embedded-only fixture preserves actual lords/intervals/available producer IDs and explicit legacy provenance, without claiming canonical asOf; malformed embedded report remains invalid. |

Only (a) and (d) may use a compatibility path, subject to validation. State presence must be discriminated explicitly rather than guessed from report truthiness. Neither (b) nor (c) may silently recover from a valid embedded report; fail closed and preserve source reason. No new date selection or period IDs.

**Same-asOf conclusion:** normal current path passes shared report, actual lords and original intervals; overall assurance is conditional on fixing A-T01/A-T02 and verifying current vs selected isolation. Missing temporal evidence must stay missing. An interpretation's display timestamp is not a validation of the source period.

## A3. C4–C8 evidence inventory and missing IDs

| Producer | Actual inputs read by C9 | Real identity / authority | Audit limitation |
|---|---|---|---|
| C4 structural and natal weighted evidence | `natal.structural.direction/strength/primarySupport/primaryChallenge/evidence`; root refs from `natal.evidence` | structural occurrence `id`, actual `ruleId`, relationship participant/lord fields; weighted `identityKey`, `sourceIds`, `ruleId`; only C4 establishes promise | `resolveNatalRootEvidenceIds` integration:1386–1430 uses parsed canonical identity plus legacy underscore positions; replace inference with explicit joined producer relationship/occurrence data. No aggregate-support count as occurrence count. |
| C5 relevance | `natal.relevance` per planet: relevance, roles, related houses/planets, qualified career-house aspects and feed availability; optional `evidenceOccurrences[].occurrenceId` | Real occurrence IDs if provided (C5 source contract now has optional occurrence records). Some relevance families lack occurrence or per-rule provenance. | **Historical correction:** not universally empty. Keep absent IDs missing. No reconstruct from role text. Two context builders (integration:516–693,1014–1183) map with last-wins on duplicate planet. Linkage also calls existing `buildCareerPlanetaryRelevanceContext` again for active planets (integration:923+); prefer reuse existing validated source facts/context where available, not another natal pipeline. Family availability is PARTIAL for lordship/occupancy/yoga/natural karaka, aspect availability per planet. |
| C6 condition | `natal.condition` per planet: condition/assessment, affliction, combustion (including canonical assessment), related planets, trace | Aspect source occurrence IDs from four environmental arrays where actually present. Dignity/motion/combustion condition assessments do not generally expose independent occurrence IDs. Existing C6 producer/trace reference may be retained separately, cannot manufacture an occurrence. | Context builders flatten all aspect IDs into condition refs without full factor-level eligibility or per-row source validation. `convergeCareerDashaEvidence` reports duplicate condition/invalid producer diagnostics but activation reads independently assembled contexts. FIX-11 is post-C11 read-only sibling; never use it as an extra vote or feed it back upstream. |
| C7 lord relationships | `natal.lordRelationships` and structural C4 relationship references, used by linkage convergence | Explicit relationship identities/participants; source IDs only when producer provides them | Context-only proposed catalogue rows; cannot be promoted to role/link without approval. Shared C4/C7 representation must not double count. |
| C8 expression | canonical expression + mechanism candidates adapted to legacy shape, merged with legacy expression channel; expression evidence IDs and source participants; mechanism input optional | Preserve real C8 expression/evidence/qualification/source mechanism refs; never make expression a natal promise | C9 blocks explicitly non-consumable canonical expression IDs across both channels. However legacy fallback and generated expression role keys (mode+direction) can hide distinct source refs, and duplicate expression payloads can be first-wins. Candidate-only is diagnostic pending owner ruling, not proof of manifestation. Validate same semantic identity vs conflicting payload and retain all original occurrences. |

The existing `careerDashaLinkage.ts` is a substantial convergence module, not a new task to duplicate. `convergeCareerDashaEvidence` matches C6 by natal planet uniquely, emits family coverage/C6 producer diagnostics/C8 provenance and separate `CareerDashaLinkageAssessment`. C5/C6 evidence IDs can be absent; an exact source-record path is different from a source occurrence ID. Current `CAREER_DASHA_LINKAGE_RULE_CATALOGUE` v0.1.0 is proposed; `CAREER_DASHA_LINKAGE_APPROVAL_REGISTRY` is empty. Coverage may be partial even if a candidate exists; linkage remains NOT_ASSESSED absent approved evidence. Existing C9 period-position roles are not approved domain roles. Natural-karaka evidence is CONTEXT_ONLY in this proposed catalogue. Do not auto-approve it or use a natural significator alone to create linkage.

### Identity namespaces and provenance gaps

| Namespace | Current example/owner | Rule for convergence |
|---|---|---|
| Period occurrence | Existing DASHA:V1 `periodId` and `parentPeriodId` (engine) | Pass through validated identity; no new period ID. For legacy identity-free snapshots keep fields absent and UNSCOPED; never combine unscoped occurrences across periods without approved migration. |
| C9 semantic/output row | `buildCareerDashaEvidenceIdentity` integration:1440, `CAREER_DASHA:<level>:<periodId or PERIOD:UNSCOPED>:<planet>:<role>`; output `id` appends effect | Output identity and source occurrence are different. Preserve compatibility where legitimate; it is not a source rule. Distinct canonical periods stay distinct. |
| Source occurrence | `sourceIds`, category/role maps from activation source refs | Preserve actual occurrence IDs only, resolve uniquely to eligible source records; duplicate identical representation adds no vote; conflicting payload remains invalid/conflicted, no first/last-wins. |
| Rule | Producer rule IDs; approved hierarchy rule catalogue and version | `buildActivationEvidence` activation:411–600 sets `activationRuleIds` to generated structural/relevance/condition/expression/timing/activation keys. Even though sourceIds now use actual supplied IDs, generated keys still enter C9 provenance.ruleIds. **A-E01 (P1)** remove generated keys from rule namespace after consumers migrate; no fake substitution. |
| Natal semantic root | `provenance.natalRootIds` references natal `identityKey` | **A-E02 (P1)** explicit participant/source joins; no parsing generated strings, no root association inferred from same planet label alone. |
| Selection / presentation | PBA selection key, display rows, hierarchy disclosure and AI claim IDs | Never provenance or rule IDs; use canonical source references and preserve old selection workflow. |

Current `buildCanonicalEvidence` (1658+) builds one period summary per level, deduplicates identities and preserves category/role sources, diagnoses unmapped role IDs and invalid period identity. `mergeCanonicalEvidenceEntries` has compatibility checks; this is useful but does not validate each original source against its producer or ensure semantic facts across levels are not added as independent natal votes. `checkDashaEvidenceMappable` already shared by canonical evidence mapper and C11 identity collection; retain it and extend entry validation as needed, not a second evidence mapper. C11 collects Dasha source/rule arrays separately: audit normalization so unavailable/excluded rows do not present authoritative refs. Existing `C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE` is diagnostic; do not equate an ID in an array with complete provenance.

## A4. Independent assessment, hierarchy and decisions

`resolveCareerDashaActivation` (activation:82–124) already calls resolveLevel independently for MD/AD/PD, then calls resolveCareerDashaHierarchy. `CareerDashaCanonicalPeriod.assessment` already exists; `assessCareerDashaPeriod` covers relevance, condition, expression and linkage with FULL/PARTIAL/UNAVAILABLE. Aggregate semanticStatus distinguishes effect/coverage. `hierarchy.linkageAssessments/linkageConvergence` retains candidates and diagnostics. This is the extension point, not a new engine.

Actual gaps:
- **A-E03 (P1):** both context builders default absent C5 relevance to NEUTRAL and create a timing-planet context even when all source facts absent. `resolveCareerDashaEffect` (rules:388–430) returns DOES_NOT_ACTIVATE for non-relevance with established C4; supported expressions can return ACTIVATES even when condition is unavailable because expression branch precedes the final activation fallback. Distinguish assessed non-linkage from missing/invalid source and require existing approved eligibility; do not turn incomplete into negative or manufacture activation. Define explicit dimension states in B/C; preserve existing legitimate complete-input effects.
- **A-E04 (P1):** C5/C6 maps last-wins, expression map first-wins; linkage convergence separately detects some duplicate inputs but does not govern the activation predicate. Validate actual planet identity, duplicate conflicts, C8 eligibility and completeness before consuming sources; keep benign duplicates traceable but no extra vote.
- **A-E05 (P2):** period completeness currently derives availability, not invalid/conflict/provenance axis; C6 condition coverage status and reported effects may coexist. Per-level assessment has no self-contained linkage/role/source provenance DTO; per-level role is period position. Extend existing assessment instead of copying parallel proposed interface; no score or new role rule.
- **A-H01 (P1):** second hierarchy applications in reasoning, product and AI omit MD/AD planet identities and relationship. Even if the same resolver function is called, inputs differ, so conclusions can diverge. Migrate to canonical C9 hierarchy result, including null effect, rationale and diagnostics.
- **A-H02 (P2):** current C9 hierarchy builder sets constant confidence 1; interpreter derives numeric 0/0.5/1 timing confidence; generic dasha interpreter also has confidence fields. Existing shared resolver does not decide hierarchy by these numeric values. Preserve legacy shape only and mark non-authoritative pending owner-approved API removal; never derive new score.

### Hierarchy reproduction and call-path reconciliation

The following distinguishes the historical reproduction from current exact-main behavior. The current results were reproduced by direct calls to the named resolver/helper on the verified audited-source mirror; upstream caller chains were inspected statically (not an end-to-end chart reproduction).

| Revision / status | Function and caller chain | MD DOES_NOT_ACTIVATE + AD DOES_NOT_ACTIVATE + PD ACTIVATES |
|---|---|---|
| **Historical evidence** — 13724d660a481d653792643400f2865f6c2da9ca | `src/domain/reasoning/dashaHierarchy.ts::resolveDashaHierarchy` (neutral MD/AD branch, lines 122–139); direct historical `dashaHierarchy.test.ts` (81–100). | **ACTIVATES, PD dominant**; historical test recorded in §5. Not reproduced as current behavior. |
| **Historical evidence** — same historical SHA | `src/product/life-analysis/dashaCareerHierarchy.ts::synthesizeCareerDashaHierarchy` → `dashaHierarchyUtils.ts::combineTimingHierarchy` (89–140, then standalone matrix). | Capped at PARTIALLY_ACTIVATES; historical source inspection, not current behavior or authority. |
| **Reproduced on audited SHA** — 58436fad | `CareerDomainInterpreterV2.ts::interpretCareerV2` → `careerDashaIntegration.ts::buildCareerDashaAnalysis` (2165) → `careerDashaActivation.ts::resolveCareerDashaActivation` (82) → `resolveCareerDashaHierarchy` (629) → `src/domain/reasoning/dashaHierarchy.ts::resolveDashaHierarchy` (332+, default, actual lord/relationship input). | **null, NOT_ASSESSED, MD governing, NONE dominant**; DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED. Direct probe of default resolver; C9 call chain static. Prevents PD override without inventing a partial result. |
| **Reproduced on audited SHA** — 58436fad | `careerReasoningHierarchy.ts::evaluateCareerReasoningHierarchy` (253) → `resolveDashaHierarchy(..., undefined, { compatibilityBaseline: true })` → `dashaHierarchy.ts::resolveCompatibilityBaseline` (231). Explicit legacy opt-in; current production Career interpreter passes false. | DOES_NOT_ACTIVATE, RESOLVED, MD dominant. Direct probe with opt-in; not a DR-08-approved verdict. |
| **Reproduced on audited SHA** — 58436fad | `lifeAnalysisMapper.ts::buildLifeAnalysisViewModel`, `buildDashaTimingViewModel.ts::buildDashaTimingViewModel`, `aiContextFactory.ts::buildCareerFact` → `dashaCareerHierarchy.ts::synthesizeCareerDashaHierarchy` → `dashaHierarchyUtils.ts::combineTimingHierarchy` (96) → default `resolveDashaHierarchy` with effect-only inputs. | null, NOT_ASSESSED, NONE dominant. Direct product helper probe; no separate current matrix. Other rows may diverge because relationship input is missing. |
| **Reproduced on audited SHA (analogous legacy input only)** — 58436fad | `CareerDomainInterpreterV2.ts::interpretCareerV2` (762) → `careerDashaSynthesis.ts::buildCareerDashaSynthesis` (219) → `synthesizeCareerDashaPeriods` (124) → `careerDashaScoring.ts::resolveCombinedCareerDashaEffect` (74). | Exact canonical triplet is not expressible: CW-09 `CareerDashaEffect` has SUPPORTS/STRONGLY_SUPPORTS/MIXED/CHALLENGES/STRONGLY_CHALLENGES/DOES_NOT_ACTIVATE/INSUFFICIENT_DATA, not ACTIVATES, and no dominantLevel verdict. Direct scoring-helper probe of DOES_NOT_ACTIVATE/DOES_NOT_ACTIVATE/SUPPORTS yields MIXED. No equivalence or alias is approved. |

Thus **no current resolver on the audited SHA is shown returning ACTIVATES with PD dominant for this row**. That result belongs to the historical default shared resolver, not `buildCareerDashaSynthesis`. The canonical resolver prevents it; shared opt-in compatibility and CW-09 behavior are distinct and non-authoritative. Repeated default resolution in production reasoning (without actual planet/relationship inputs) is a convergence risk, not evidence that the historical PD override persists.

### Current approved matrix (observed, no decision changed)

Source-inspected matrix (only the exact row above was directly probed here; existing resolver suite run in A7). Reference: [CW01-DR-08](CW-01-DECISION-RECORD.md#cw01-dr-08--relationship-aware-hierarchy), `src/domain/reasoning/dashaHierarchy.ts:332+` and `dashaRelationshipAssessment.ts`. Existing owner receipt dated 2026-12-05 approves only enumerated rows. Preserve current approved behavior; PR B must explicitly record any new ruling, not infer it from this audit.

| MD | AD | Relationship / PD | Current canonical outcome |
|---|---|---|---|
| UNKNOWN | any | any PD | UNKNOWN resolution, null effect |
| INSUFFICIENT_DATA | any | any PD | INSUFFICIENT_DATA, null |
| DOES_NOT_ACTIVATE | SUPPORTS | any PD | PARTIALLY_ACTIVATES, MD governs, AD dominant |
| DOES_NOT_ACTIVATE | DOES_NOT_ACTIVATE | **ACTIVATES** or any PD | NOT_ASSESSED, null; diagnostic DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED |
| DOES_NOT_ACTIVATE | CHALLENGES / CONTRADICTS | any | NOT_ASSESSED, null |
| DOES_NOT_ACTIVATE | UNKNOWN / INSUFFICIENT_DATA | any | corresponding unresolved status, null |
| DOES_NOT_ACTIVATE | remaining effects (including ACTIVATES) | any | NOT_ASSESSED, null (do not treat ACTIVATES as SUPPORTS without approval) |
| CHALLENGES / CONTRADICTS | supported effects (ACTIVATES, SUPPORTS, STRONGLY_SUPPORTS) | FAVOURABLE or NEUTRAL; any PD | PARTIALLY_ACTIVATES; concurrent MD challenge, AD dominant, PD bounded |
| same | same | ADVERSE | CHALLENGES, MD dominant; AD suppressed, PD retained |
| same | same | no/unavailable relationship | UNAVAILABLE, null |
| same | same | partial/insufficient or wrong-identity relationship | INSUFFICIENT_DATA, null |
| same | same | complete UNASSESSED relationship | NOT_ASSESSED, null |
| same | UNKNOWN/INSUFFICIENT_DATA | any | corresponding unresolved status, null |
| same | DOES_NOT_ACTIVATE, CHALLENGES, CONTRADICTS or other unapproved | any | NOT_ASSESSED, null |
| ACTIVATES / PARTIALLY_ACTIVATES / other unlisted MD | any | any | NOT_ASSESSED, null (legacy compatibility matrix not approved production methodology) |

Relationship identity mismatch is checked before matrix selection. Existing approved position grouping/reciprocal adverse precedence is DR-08; source position identities must match actual MD/AD. Current assessor obtains `planetFacts[planet]?.house ?? position.house` and empty sourceEvidenceIds, no explicit fact-planet/duplicate-field continuity check in this call site. Validate existing records, do not add friendship or relative-house calculation. **Decision D-01:** explicitly confirm the current unresolved P1 row or record a specific replacement approved by owner. The previous historical P1 bug (PD override to ACTIVATES) is already prevented in canonical resolver; no proposal to default that row to partial. Legacy compatibility resolver still contains other promotions and must not be used by canonical callers. The MD nonactivating + AD SUPPORTS row is approved, but C9's normal effect vocabulary does not emit SUPPORTS; an alias change is a methodology decision, not an adapter trick.

## A5. Consumer inventory, actual authority vs target

The direct symbol search and the indirect call-path inventory below separate current production use from type-only imports and compatibility artifacts. Test consumers remain compatibility/regression fixtures, not production authorities. All paths are relative to repo root.

| Consumer / current input | Current use and risk | CW-01 target / phase | Canonical owner | Migration acceptance test |
|---|---|---|---|---|
| `CareerDomainInterpreterV2.ts` 426+, 705+, 762+, 853+, 865+, 1258+, 1329+, 1363+, 1416+ | C9 current path correct primary input to C11. `cw01Result` separately resolves hierarchy without planets/relationship; supplies legacy conclusion/manifestation mode list/trace; CW-09 weighted `careerDashaSynthesis` feeds transit/timing, manifestation, legacy final and trace. | D: canonical input and validated assessment. E: pass frozen C9 hierarchy to compatibility reasoning; C11 stays final; remove independent legacy verdict after all consumers migrated. | Canonical C9 hierarchy; C11 final | With one canonical C9 result, spy on hierarchy calls: no independent verdict in interpreter/reasoning; downstream effect/status/rationale/refs equal C9 and C11 remains final. |
| `careerDashaPlanetarySynthesis.ts`, `careerDashaSynthesis.ts`, planetary rules/scoring/types, `index.ts` | CW-09 weighted calculation and compatibility facade/export; `calculatePlanetaryScores` legacy helper. Not approved C9 input. | E: isolate/deprecate; retain historical/API shape only if derived without recalculation. Do not invent legacy weights from C9. Retire executable call only with no authoritative callers + tests. | Canonical C9; CW-09 compatibility only | Remove/change legacy scores and effects; no canonical C9/C11 change; no fabricated fallback weights. |
| `careerReasoningHierarchy.ts`, `reasoningConflictResolver.ts` | Re-resolves `timingHierarchy` with dashaTimings; derives conflict/final/manifestation inputs; compatibility branch separately selectable. | E: consume canonical resolution, keep legacy noncanonical calls explicitly isolated. Shared Wealth behavior unchanged. | Canonical C9 hierarchy; C11 conclusion | Inject C9 unresolved and relationship-qualified results; assert exact reuse with no effect-only resolver invocation. |
| `careerFinalSynthesisIntegration.ts`, `canonicalCareerEvidenceMapper.ts`, C11 confidence/evidence/narrative, `careerAnalyticalAxes.ts` | C11 reads C9 hierarchy effects and eligible evidence identities; separate source/rule projection; transit direction from timing.transitEffect. | D/E: validate provenance and availability at established boundaries; no second vote, no scoring/confidence change, C11 sole conclusion. | C11; canonical C9 and transit facts as bounded inputs | Verify canonical ID eligibility, no duplicate vote and compare all timing/transit inputs under legacy intervention (below). |
| `domain/timing/careerWealthTiming/careerTransitSynthesis.ts:78,392,450`, `careerTransitRules.ts`, `careerWealthTimingTypes.ts` | Legacy weighted factors associate timing/transit factors; combinedEffect enters timing summary; C11 consumes timing.transitEffect (not legacy overall Dasha effect directly). Need prove effect of linkage on canonical transit evidence, not assume no influence. | E: separate pure transit producer facts from Dasha context; canonical C9 projection supplies any required legacy context; preserve approved transit rules and C11 timing-only boundary. | Canonical C9 and independent transit producer; CW-09 compatibility only | Intervene on CW-09 outputs; compare every C11 transit/timing input, canonical evidence and final result (test below). |
| `career/manifestation/careerManifestationSynthesis.ts`, `careerWealth/finalSynthesis/{careerFinalSynthesis,careerWealthFinalSynthesisTypes,dashaActivationGuardrails,finalSynthesisEvidence}.ts` | Legacy weighted Dasha/timing factors consumed by CW-04/05 compatibility synthesis. | E: stop independent conclusions influencing canonical/AI; preserve historical types and legacy diagnostic output only where needed. No Wealth change. | C11 final; compatibility manifestation only | Alter legacy manifestation inputs while canonical unchanged: no canonical or authoritative AI changes. |
| `careerTypes.ts` and internalArtifacts | Exposes C9 analysis/evidence, C11, legacy synthesis plus `cw01DashaTimingHierarchy`; snapshots may omit projected optional fields. | E: canonical source + explicit read-only compatibility projection; never require old snapshots to fabricate fields. | Canonical C9/C11; DTOs read-only | Round-trip old snapshot without fields unchanged; no invented verdict or source refs. |
| `domain/interpretation/domainTimingAdapter.ts:160+` | Normalizes C9 period planet, dates, IDs, effect, direction, condition and diagnostics; no fallback to CW-09 when absent; does not project full linkage/completeness/hierarchy. | E: extend same projection with canonical per-level assessment and combined hierarchy. Unavailable period with known lord remains displayable, not assessed. | Canonical C9 assessment | Assert exact projected level/period/effect/completeness/provenance and unavailable behavior. |
| `product/life-analysis/lifeAnalysisMapper.ts:195–258`, `dashaCareerHierarchy.ts`, `dashaHierarchyUtils.ts` | LifeAnalysis timing uses C9 period projection but additionally calls synthesizeCareerDashaHierarchy → combineTimingHierarchy (effect-only resolver inputs); exposes dashaHierarchy and legacy finalSynthesis. | E: copy result from canonical C9; old DTO shape optional, no fresh resolver. Keep Wealth callers unchanged. | Canonical C9 hierarchy | Project supplied C9 hierarchy incl null/status/rationale/relationship/refs without synthesizeCareerDashaHierarchy/combineTimingHierarchy recomputation. |
| `product/dasha-timing/buildDashaTimingViewModel.ts:399+`, `components/dashaTiming/{CareerTimingCard,DashaDomainActivation,DashaTimingPage}.tsx`, `product/life-analysis/SharedTimingSection.tsx` | Dasha timing view independently synthesizes Career hierarchy from timingActivations, shared timing may render old timingSynthesis. | E: same canonical projection; absent C9 = unavailable, no effect-only second decision. | Canonical C9 hierarchy | Dasha timing and Career page verdict/status/rationale/refs identical from the same C9 snapshot; absent C9 unavailable; no new resolver call. |
| `product/analysis/productAnalysisMapper.ts:1057,1141,1204,1402,2217`, `product/life-analysis/dasha/buildDashaInterpretationProduct.ts` | Projects C9 evidence/hierarchy/diagnostics and reconciliation, active-period UI derives canonical verdict when present. Some DTOs omit complete role/linkage/family context; mapper needs domainInterpretations to access C9. | E: single structured projection across DTOs, preserve raw refs and namespaces; no extra evidence authority. | Canonical C9 assessment and C11 conclusion | Assert optional DTOs preserve canonical values, source namespaces and missing fields. |
| `product/analysis/{careerViewModel,careerInsightsViewModel,careerPredictiveReportViewModel}.ts`, `careerPresentation/careerHierarchyPresentation.ts`, `components/career/{CareerDashaSection,CareerInsights,predictive/CareerPeriodPredictions,predictive/CareerPredictiveReport}.tsx`, `components/dasha/{CareerActivationSection,CurrentDashaHierarchy,DashaPeriodCard,DashaEvidenceSection,SelectedPeriodReport}.tsx` | Show current/selected periods, effects, hierarchy status/rationale, evidence via product DTOs. Some display activation or generic period status independently of C9 completeness. | E: common presentation contract, actual lords and intervals, separate six dimensions, supporting/challenging/unresolved influences and limitation notices; no astrology in components. | Canonical C9/C11 via shared presentation projection | All views preserve same semantic conclusions and limitation status; en/hi and current/selected scope parity. |
| `product/analysis/{selectedPeriodProductService,productAnalysisService}.ts`, `selectedCareerDashaActivation.ts`, selected-period projection and evidence resolution | Selected canonical C9 computed from existing selected nodes/natal artifacts, isolated from current C11. Historical snapshots can load without new fields. | D/E: shared C9 evaluator; selected only when validated, original period IDs and optional PD; no current-state replacement; context/identity parity. | Canonical C9 evaluator scoped to validated selected period | Assert current output unchanged after selecting; original IDs and optional PD preserved. |
| `ai/context/aiContextFactory.ts:866–1000`, `ai/types/aiContextTypes.ts` | buildCareerFact rebuilds combined hierarchy from normalized period effects via product helper; exposes legacy timing/factor/manifestation facts including weighted data. The current source does not directly read careerDashaSynthesis in this function (older comment about dashaSynthesisFact is stale). | E: project canonical C9 from trusted snapshot, same exact user-visible assessment; legacy weighted timing/manifestation fields cannot become authoritative claim inputs; version/compatibility review, no provider/governance changes. | Trusted canonical C9 snapshot; C11 final | AI effect/completeness and refs equal snapshot, no hierarchy re-resolution or legacy weighted claim; deep-freeze and assert non-mutation. |
| `ai/context/careerIntelligenceProjection.ts:99,333+`, `domain/interpretation/DomainInterpretationAiProjection.ts:148+`, `ai/selection/explanationSelectionMaterializer.ts`, server claim catalog/real explanation | C11 projection already reads only canonicalCareerFinalSynthesis, no legacy final fallback; explanation consumes trusted evidence/claim context. | E/F: preserve C11-only final, carry canonical C9 structured facts/refs through context and snapshot; AI never reclassifies; guard selected/current context cross-wiring and claims. | Trusted C9/C11 and grounded claim catalogue | Reject unsupported or changed deterministic claims; preserve exact lineage and current/selected identity. |
| `product/life-analysis/lifeAnalysisProductService.ts:77`, `acceptance/goldenAcceptanceProductionHarness.ts:524,1305` | C11 metadata and exact-reference golden acceptance. | F: pin canonical equivalence & coverage, intentional diffs only. | C11 and accepted canonical C9 fixtures | Exact SHA golden checks, resolve references; log intentional diffs only. |
| B01/B02/B06, events/trajectory, profession and FIX-11 projection | downstream C9/C11/natal paths; no authority to change natal. | D/F: test boundary invariants; no unrelated methodology changes. | Existing B-axis/C4–C11/FIX-11 owners | Prove unchanged independent axes and read-only FIX-11; no new Dasha vote. |
| `WealthDomainInterpreterV2.ts`, `wealthReasoningHierarchy.ts`, Wealth product hierarchy, shared reasoning/types | Wealth has separate legacy/compatibility timing pipeline including timingHierarchy. | Outside scope. Shared resolver changes require recorded approval and isolation regression; no Wealth migration in CW-01 Career. | Existing Wealth owners (outside scope) | Compare existing Wealth outputs and compatibility behavior; no Career import or new rules. |

**Mandatory CW-09 isolation test (E/F):** At the real `interpretCareerV2` call path, freeze natal, C9, C10, asOf and valid independent transit facts. Intervene on CW-09 output (absent, contradictory effects, reordered/duplicated factors, changed weights/confidence/refs). Capture every transit/timing field of the actual `buildCareerFinalAnalysis` input (including timing object, availability, evidence/source/rule IDs and provenance wherever present), compare structurally identical across interventions, then compare canonical C11 evidence and final synthesis. Include a positive control varying valid independent transit facts to show the test exercises the actual bridge. The current path `buildCareerDashaSynthesis` → `synthesizeCareerTransit` → `synthesizeCareerTiming` → C11 is a static risk; neither hiding a verdict nor testing only `timing.transitEffect` proves isolation. Preserve approved transit methodology and document any intentional baseline difference.


### A6. Static direct-symbol index (audited SHA)

Reproducible search: `rg -n '(careerDashaPlanetarySynthesis|careerDashaSynthesis|cw01Result|timingHierarchy|canonicalCareerFinalSynthesis|calculatePlanetaryScores|synthesizeCareerDashaPlanetary|canonicalDashaAnalysis|cw01DashaTimingHierarchy|synthesizeCareerDashaHierarchy)' src server/src`. Production and test inventories use these exact strings and are grouped below. The table in A5 covers additional transitive consumers and actual intended use; a text match alone does not prove authority. Type-only references are retained for compatibility.

**Production/type/compatibility direct matches (32 files)**

| Path | Matching symbols and line numbers |
|---|---|
| `src/acceptance/goldenAcceptanceProductionHarness.ts` | `canonicalCareerFinalSynthesis`: 524, 1305 |
| `src/ai/context/aiContextFactory.ts` | `synthesizeCareerDashaHierarchy`: 89, 876 |
| `src/ai/context/careerIntelligenceProjection.ts` | `canonicalCareerFinalSynthesis`: 99, 327, 333 |
| `src/domain/career/CareerDomainInterpreterV2.ts` | `canonicalCareerFinalSynthesis`: 202, 1212, 1217, 1254, 1362, 1420; `canonicalDashaAnalysis`: 426, 449, 488, 715, 716, 717, 719, 727, 728, 729, 731, 739, 740, 741, 743, 759, 867, 890, 910, 954, 1031, 1047, 1109, 1122, 1360, 1364, 1376, 1377, 1378, 1379; `cw01Result`: 705, 795, 820, 841, 842, 843, 845, 846, 847, 848, 900, 1363, 1438; `careerDashaSynthesis`: 762, 772, 775, 781, 853, 1258, 1329, 1416, 1466, 1483; `timingHierarchy`: 1363; `cw01DashaTimingHierarchy`: 1363 |
| `src/domain/career/careerDasha/careerDashaPlanetaryScoring.ts` | `calculatePlanetaryScores`: 6 |
| `src/domain/career/careerDasha/careerDashaPlanetarySynthesis.ts` | `synthesizeCareerDashaPlanetary`: 5, 173; `careerDashaSynthesis`: 9 |
| `src/domain/career/careerDasha/careerDashaPlanetaryTypes.ts` | `careerDashaSynthesis`: 13 |
| `src/domain/career/careerDasha/careerDashaRules.ts` | `careerDashaSynthesis`: 30 |
| `src/domain/career/careerDasha/careerDashaScoring.ts` | `careerDashaSynthesis`: 7 |
| `src/domain/career/careerDasha/careerDashaSynthesis.ts` | `careerDashaSynthesis`: 34; `careerDashaPlanetarySynthesis`: 57; `synthesizeCareerDashaPlanetary`: 57, 62 |
| `src/domain/career/careerDasha/index.ts` | `careerDashaSynthesis`: 1, 4, 6; `calculatePlanetaryScores`: 11; `careerDashaPlanetarySynthesis`: 12 |
| `src/domain/career/careerDasha/selectedCareerDashaActivation.ts` | `canonicalDashaAnalysis`: 201, 207, 356, 360, 375, 462, 467, 472, 473, 479, 995 |
| `src/domain/career/careerReasoningHierarchy.ts` | `timingHierarchy`: 84, 252, 278, 287, 294, 296, 299, 300, 309, 310, 392, 408 |
| `src/domain/career/careerTypes.ts` | `careerDashaSynthesis`: 10, 235; `canonicalDashaAnalysis`: 199, 233; `canonicalCareerFinalSynthesis`: 201, 202, 240; `cw01DashaTimingHierarchy`: 204 |
| `src/domain/career/manifestation/careerManifestationSynthesis.ts` | `careerDashaSynthesis`: 3 |
| `src/domain/careerWealth/finalSynthesis/careerFinalSynthesis.ts` | `careerDashaSynthesis`: 10 |
| `src/domain/careerWealth/finalSynthesis/careerWealthFinalSynthesisTypes.ts` | `careerDashaSynthesis`: 4 |
| `src/domain/careerWealth/finalSynthesis/dashaActivationGuardrails.ts` | `careerDashaSynthesis`: 5 |
| `src/domain/careerWealth/finalSynthesis/finalSynthesisEvidence.ts` | `careerDashaSynthesis`: 3 |
| `src/domain/interpretation/DomainInterpretationAiProjection.ts` | `canonicalCareerFinalSynthesis`: 148, 158 |
| `src/domain/interpretation/domainTimingAdapter.ts` | `canonicalDashaAnalysis`: 160 |
| `src/domain/reasoning/reasoningConflictResolver.ts` | `timingHierarchy`: 242, 249, 250, 264, 265 |
| `src/domain/timing/careerWealthTiming/careerTransitRules.ts` | `careerDashaSynthesis`: 2 |
| `src/domain/timing/careerWealthTiming/careerTransitSynthesis.ts` | `careerDashaSynthesis`: 8 |
| `src/domain/timing/careerWealthTiming/careerWealthTimingTypes.ts` | `careerDashaSynthesis`: 3 |
| `src/domain/wealth/WealthDomainInterpreterV2.ts` | `cw01Result`: 362, 374, 375, 376, 377, 378, 385, 387, 392, 394, 399, 401, 406, 408, 416, 420, 421, 426, 442, 444, 445, 447, 448, 449, 450, 454, 455, 456, 457, 461, 462, 463, 464, 627, 636, 637, 638, 645 |
| `src/domain/wealth/wealthReasoningHierarchy.ts` | `timingHierarchy`: 94, 513, 535, 580, 589, 596, 598, 601, 602, 611, 612, 703, 719 |
| `src/product/analysis/productAnalysisMapper.ts` | `canonicalCareerFinalSynthesis`: 395; `canonicalDashaAnalysis`: 2217 |
| `src/product/dasha-timing/buildDashaTimingViewModel.ts` | `synthesizeCareerDashaHierarchy`: 15, 406 |
| `src/product/life-analysis/dashaCareerHierarchy.ts` | `synthesizeCareerDashaHierarchy`: 32 |
| `src/product/life-analysis/lifeAnalysisMapper.ts` | `synthesizeCareerDashaHierarchy`: 13, 201; `canonicalDashaAnalysis`: 136, 221; `canonicalCareerFinalSynthesis`: 204, 240, 251, 252 |
| `src/product/life-analysis/lifeAnalysisProductService.ts` | `canonicalCareerFinalSynthesis`: 77 |

**Test/fixture direct matches (44 files)** — regression inventory; not a production authority.

- `src/acceptance/goldenAcceptance.test.ts` — `canonicalCareerFinalSynthesis`
- `src/ai/context/aiContextFactory.test.ts` — `canonicalDashaAnalysis`, `canonicalCareerFinalSynthesis`, `careerDashaSynthesis`
- `src/ai/context/careerIntelligenceProjection.test.ts` — `canonicalCareerFinalSynthesis`, `canonicalDashaAnalysis`
- `src/components/ai/AiExplanationPanel.test.tsx` — `canonicalCareerFinalSynthesis`
- `src/domain/career/CareerDomainInterpreterV2.test.ts` — `timingHierarchy`, `canonicalCareerFinalSynthesis`, `canonicalDashaAnalysis`
- `src/domain/career/__tests__/__snapshots__/careerDashaReconciliationTrace.test.ts.snap` — `careerDashaSynthesis`
- `src/domain/career/__tests__/careerDashaC9ActivationTrace.test.ts` — `canonicalDashaAnalysis`
- `src/domain/career/__tests__/careerDashaReconciliationTrace.test.ts` — `canonicalDashaAnalysis`, `careerDashaSynthesis`
- `src/domain/career/__tests__/golden/careerBoundaryAcceptance.test.ts` — `canonicalDashaAnalysis`, `cw01DashaTimingHierarchy`, `canonicalCareerFinalSynthesis`
- `src/domain/career/__tests__/goldenCareerAcceptance.test.ts` — `canonicalCareerFinalSynthesis`, `canonicalDashaAnalysis`
- `src/domain/career/careerDasha/careerDashaPlanetarySynthesis.test.ts` — `careerDashaPlanetarySynthesis`, `synthesizeCareerDashaPlanetary`
- `src/domain/career/careerDasha/selectedCareerDashaActivation.test.ts` — `canonicalDashaAnalysis`
- `src/domain/career/careerExpression/careerExpressionCanonicalProductionIntegration.test.ts` — `canonicalDashaAnalysis`, `canonicalCareerFinalSynthesis`
- `src/domain/career/careerFinalSynthesis/careerFinalSynthesisAuthority.test.ts` — `canonicalCareerFinalSynthesis`
- `src/domain/career/careerReasoningHierarchy.test.ts` — `cw01Result`
- `src/domain/career/manifestation/careerManifestationSynthesis.test.ts` — `careerDashaSynthesis`
- `src/domain/career/orchestration/canonicalCareerFoundationBuilder.test.ts` — `canonicalCareerFinalSynthesis`
- `src/domain/careerWealth/counterReasoning/counterReasoningEngine.test.ts` — `canonicalCareerFinalSynthesis`
- `src/domain/careerWealth/finalSynthesis/careerFinalSynthesis.test.ts` — `careerDashaSynthesis`
- `src/domain/careerWealth/finalSynthesis/dashaActivationGuardrails.test.ts` — `careerDashaSynthesis`
- `src/domain/careerWealth/reasoningTrace/careerWealthReasoningTraceIntegration.test.ts` — `canonicalCareerFinalSynthesis`
- `src/domain/careerWealth/themeOutputIsolation.test.ts` — `canonicalCareerFinalSynthesis`
- `src/domain/interpretation/DomainInterpretationBuilder.test.ts` — `canonicalCareerFinalSynthesis`
- `src/domain/interpretation/domainTimingAdapter.test.ts` — `canonicalDashaAnalysis`, `careerDashaSynthesis`
- `src/domain/synthesis/selectedPeriodSynthesis.test.ts` — `canonicalDashaAnalysis`
- `src/domain/timing/careerWealthTiming/__testUtils__/mockDasha.ts` — `careerDashaSynthesis`
- `src/domain/timing/careerWealthTiming/ascendantIntegration.test.ts` — `careerDashaSynthesis`
- `src/domain/timing/careerWealthTiming/careerTransitSynthesis.test.ts` — `careerDashaSynthesis`
- `src/domain/wealth/wealthReasoningHierarchy.test.ts` — `cw01Result`, `timingHierarchy`
- `src/product/analysis/__tests__/canonicalPath.test.ts` — `careerDashaSynthesis`
- `src/product/analysis/__tests__/careerFix01Baseline.test.ts` — `canonicalCareerFinalSynthesis`, `canonicalDashaAnalysis`
- `src/product/analysis/__tests__/careerFix02NatalFoundationAcceptance.test.ts` — `canonicalCareerFinalSynthesis`
- `src/product/analysis/__tests__/careerFix03bExpressionAcceptance.test.ts` — `canonicalCareerFinalSynthesis`
- `src/product/analysis/__tests__/careerFix04ProfessionAcceptance.test.ts` — `canonicalCareerFinalSynthesis`
- `src/product/analysis/__tests__/careerFix09Acceptance.test.ts` — `canonicalCareerFinalSynthesis`
- `src/product/analysis/__tests__/careerFix11PlanetaryQualificationAcceptance.test.ts` — `canonicalCareerFinalSynthesis`
- `src/product/analysis/__tests__/careerInsightsCanonicalAcceptance.test.ts` — `canonicalCareerFinalSynthesis`
- `src/product/analysis/__tests__/careerInsightsCanonicalProducerIntegration.test.tsx` — `canonicalDashaAnalysis`
- `src/product/analysis/__tests__/careerInsightsProducerAdverseProse.test.ts` — `canonicalDashaAnalysis`
- `src/product/analysis/__tests__/careerPhase5bCanonicalAcceptance.test.ts` — `canonicalCareerFinalSynthesis`, `canonicalDashaAnalysis`
- `src/product/analysis/__tests__/productAnalysisMapper.test.ts` — `canonicalDashaAnalysis`
- `src/product/life-analysis/dashaCareerHierarchy.test.ts` — `synthesizeCareerDashaHierarchy`
- `src/product/life-analysis/dashaHierarchyUtils.test.ts` — `synthesizeCareerDashaHierarchy`
- `src/product/life-analysis/lifeAnalysisMapper.test.tsx` — `canonicalCareerFinalSynthesis`

## A7. Exit and remaining issues

CW-01A documents source behavior and gaps; no production code altered and no owner decisions inferred. A-T01/A-T02 and A-E01–A-E05 are input/provenance/completeness issues; A-H01/A-H02 are convergence/compatibility issues. Those gap findings are static, not newly reproduced runtime failures. The exact hierarchy row is separately reproduced as recorded in A4; no full chart run is claimed. See the implementation plan for PR assignment and negative tests. Current root lint/tests passed in CI; Gate-0 parity/certification failed, so release certification and FIX-11 dependency owner confirmation remain outstanding. Decision-only CW-01B may proceed after A review; no hierarchy-semantic source change or C–F production work before the applicable gates and approvals are resolved.

### A7.1. PR #217 review-hardening verification

- Audited production sources: exact-main verified mirror of `58436fad1c035213f0891f627cbb39724a377f9f`; PR branch changes are documentation-only.
- `node_modules/.bin/vitest run src/domain/reasoning/dashaHierarchy.test.ts src/domain/reasoning/__cw01AuditProbe.test.ts`: exit 0, **2 files / 56 tests passed** (52 existing resolver tests plus four temporary direct probes in A4). The probe tested default resolver, shared compatibility opt-in, product adapter and the analogous CW-09 scoring helper. Temporary test removed; no tracked test changes. This is not end-to-end chart verification.
- `npm run lint` (`tsc --noEmit`): exit 0. Local Node v24.24.0 / npm 11.21.3; npm emitted an unrelated http-proxy configuration warning. This is local review verification, not exact-main release CI certification.
- Read-through: historical claims scoped to historical SHA and functions; current reproductions labeled with tested entry points and statically inspected call paths. The approved matrix and pending decisions remain separate. The four temporal fallback states, consumer ownership acceptance tests and full C11 timing/transit isolation test are requirements for later PRs, not fixes implemented by this audit.
- Full local test/build/browser/Gate-0 reruns not performed in this documentation-only correction; original CI failure and browser observation remain recorded above. No owner approval or full FIX-11 certification claimed.

## CW-01D — fresh-main pre-implementation audit (2026-12-30)

**Exact audited main:** `05c4b86c9b51cb5f134b28b0129376ec594631ec` (PR #222 merged). **Branch:** `feat/cw-01d-canonical-c9-integration`. GitHub compare from CW-01C merge `7e47ad728b73a919a9060135bacc6ee5e158a738` shows only UI-01 chart projection/types/tests and documentation changes; no C9 source changes. Source references below use exact-main GitHub blob hashes independently matched to the previously verified local mirror. The audit is static, not a runtime reproduction; A-T01 and A-T02 remain OPEN.

| Area | Observed current source | Required delta after dependency gate |
|---|---|---|
| A-T01, entry | `careerDashaIntegration.ts:2165–2180`, `buildCareerDashaAnalysis` uses `input.dashaInterpretation ?? input.horoscope.dashaInterpretation` (line 2168). Input :135–160 has only optional report, not source state or asOf. | Explicit canonical/legacy source boundary using existing `AnalysisTemporalState`; distinguish omitted legacy, canonical unavailable, canonical invalid, embedded-only compatibility. Reject ambiguous dual explicit sources. Valid embedded report must never repair supplied unavailable/malformed canonical input. |
| A-T01, downstream | `getCurrentDasha` :370–377 independently falls back to embedded horoscope then chooses `source?.current ?? source?.activePeriods`. `buildCareerDashaActivationContext` :706–711, 769–772 chooses override or `dashaInterpretation ?? horoscope.dashaInterpretation`, then calls the fallback helper. | Resolve once at public boundary, pass only validated timing/report; remove downstream source borrowing; distinguish current alias consistency from legitimate missing state. |
| A-T02 | `validateDashaReportPeriodIdentity` in existing `dashaReportIdentity.ts:256–283` examines tree and active scopes, reports identity and completeness. Integration :778–810 directly dereferences MD/AD before validating presence and only gates retention of canonical IDs, not eligibility of raw periods. | Reuse existing validator, add C9 boundary checks before dereference: report/active shapes, exact canonical asOf vs original active interval, current/active consistency, level/planet/parent identity, interval nesting, duplicates and contradictions. Valid explicitly partial PD omission remains missing, not negative. Invalid identity is not valid legacy-unscoped. |
| Temporal type | `src/core/analysis/AnalysisTemporalState.ts:3–6` already defines asOf + optional DashaInterpretationReport; it is not source-discriminated. `interpretCareerV2` :426–437 passes only the report. | Reuse this state, wrap it in one local C9 source discriminator rather than cloning generic temporal state; propagate asOf and source presence. Do not change generic resolver or engine. |
| Independent activation / hierarchy | `careerDashaActivation.ts:82–125` already resolves MD/AD/PD separately; :664 calls shared `resolveDashaHierarchy` once per evaluator invocation, returning hierarchy fields :695–714. `careerDashaIntegration.ts:1923+` already assembles matching-level traces / linkage / assessment. | Do not add another resolver or assembly; verify one call per valid path using spies, original scoped evidence and unresolved relationship. Preserve DR-08 frozen matrix and nullable final effect. Existing compatibility confidence field is not a new score. |
| C5/C6 source eligibility | Integration `buildPlanetContexts` :527–535 and mechanism-aware path :1077–1085 build Maps using last writes; :597 and mechanism-aware :1105 use missing relevance ?? NEUTRAL. :942–960 rebuilds C5 linkage context per distinct lord from horoscope and natal structural records. Linkage convergence separately validates producer rows. | Share validated producer contexts from already acquired C4–C8; validate before activation, including missing vs assessed neutral, conflicts, wrong identity, C8 participants. Do not rebuild the natal pipeline, inflate coverage or fabricate absent C5/C6 facts. |
| C7 / completeness | `careerDashaLinkage.ts:480–524,836–896,926+` validates C7 source duplicate namespace and participant-local diagnostics; context-only. `careerDashaPeriodAssessment.ts:133–177` aggregates relevance, condition, expression and linkage source coverage into existing FULL/PARTIAL/UNAVAILABLE. | Preserve verified C4→C7→linkage IDs; test independence, six assessment dimensions (distinct from four source-coverage axes), and do not replace completeness engine or create approved roles. |
| A-E provenance | Activation :474,492,521,546,564,587 stores generated structural/relevance/condition/expression/timing/activation keys in activationRuleIds. Integration :1386+ parses natal identityKey to select roots; :1697–1699 collects generated rule keys. | Keep each namespace distinct; validate root/source joins, preserve real rule references only, keep missing absent; document compatibility consequences. No invented producer IDs or arbitrary winner; C7 still cannot establish activation. |
| Selected path | `selectedCareerDashaActivation.ts:426–462` validates selected context and calls `buildSelectedCareerDashaCanonicalAnalysis`; integration :2075–2146 already uses timing override, existing resolver and shared assembler (no embedded current read). `selectedPeriodProductService.ts:85–122,201–212` creates context from temporalState report via existing selected resolver, then invokes the builder. `selectedPeriodActivationContext.ts:161–169,305+` performs report selection and context consistency. Public selected C9 builder only sees context, not canonical report to revalidate membership independently. | Pass/report-check validated selected scope at C9 boundary; original IDs, containment, optional PD, and distinct selected result. Verify product caller uses canonical timeline, not another period calculation. Current C11 must never consume selected projection. |
| C11 continuity | `CareerDomainInterpreterV2.ts:402` comment says selected not in production path; actual production separate selected product service exists, but no selected builder call in current C11 handoff. :446–449 and :483 current preliminary adapter use canonicalDashaAnalysis; :867,910,1047,1109,1122 retain that object. C11 `careerFinalSynthesisIntegration.ts:248–265` calls checkDashaEvidenceMappable. | Preserve existing current C9 object, validate/exclude incompatible refs via shared predicate with diagnostics, no second final synthesis authority or selected feedback. PBA/legacy consumer migration remains CW-01E. |

**Gate:** FIX-11 acceptance report still says owner verification pending for R1–R5, and exact-base CI [52697497147](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52697497147) failed Gate-0 parity/certification despite successful root tests, lint and server. No recorded owner release-gate disposition found; browser [52697497112](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52697497112) in progress at observation. See [CW-01D validation report](CW-01D-VALIDATION-REPORT.md). No production/test edits allowed yet; no approval or A-T closure asserted.

### A-T01/A-T02 isolated development follow-up (2026-12-30)

Historical audit rows above describe the pre-change implementation, not the candidate. Fresh main `9edc7e8507fc690e589629df302541f41ec4dc5f`; owner authorized only A-T01/A-T02 despite independent Gate-0 release block. Candidate `8b08aefb84ba716ed7e5ad309add8078fede3d8c` implements the four-state `resolveCareerTemporalSource` boundary and `validateCareerActiveDashaChain` before evaluation. The C9 path no longer falls back inside per-level context construction. A-T01/A-T02 are resolved in scoped engineering regression (192 files / 5,404 passing / 4 skipped), pending independent review and full-suite owner/CI acceptance. Original IDs/dates and valid sibling assessments are preserved; contradictory report aliases fail closed and optional PD supplies no evidence. See [validation record](CW-01D-VALIDATION-REPORT.md#isolated-a-t01a-t02-authorization-and-implementation--2026-12-30) for exact source, tests, compatibility and remaining limitations. A-E/A-H findings, legacy consumer migration, DR-05/DR-06, FIX-11 owner acceptance and release certification remain open.

### A5 — CW-01E E-01 migration and E-02 inventory checkpoint

Fresh main `7e8efa4b9ffb8914ad76b7c187691febd8cdbae0`; E-01 candidate `53509fabd8816416d44053686ce788bc66942305`. The interpreter now passes the original C9 object to reasoning; `projectCareerDashaTimingHierarchy` derives the old shape without resolution. Missing hierarchy stays unavailable; final manifestation modes come from the stable catalogue, values from C11. E-01 tests authored, owner execution pending. See [E-01 migration and E-02 full symbol inventory](CW-01E-VALIDATION-REPORT.md). A5 legacy timing leak remains: section 5 of careerTransitSynthesis amplifies independent support using CW-09 factors before transitEffect enters C11. No E-02 migration or intervention result claimed.
