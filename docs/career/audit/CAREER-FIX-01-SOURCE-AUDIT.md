# Career recovery — latest-main source audit and baseline contract

**Audit base:** `7802f79df4b309d3d918737642c32dee0821c6aa`, tree `bf6c3db6f9fdba822dc557584cd294dd8dab0a35` (main, merge of #188; no open PRs at discovery).
**Scope:** CAREER-FIX-01 only. Static audit of reachable Career production paths, rule/contract documents, source types, tests, reporting and AI boundaries. The owner-provided Insights (5 pp.), Detailed (8 pp.) and Technical (24 pp.) reports are observations, not a run of this SHA. No birth inputs, chart exports, chart-specific raw IDs or generated results are published here. Runtime reproduction and local validation are pending.

Precedence: source and reachable call path > current tests > current methodology contracts > historical docs. See `PLAYBOOK.md`, `.agents/skills/coreastrog3-project-expert/{SKILL.md,references/career.md,references/invariants.md,references/workflows.md}`. The rule implementations are traditional interpretive policies; software consistency does not demonstrate predictive validity.

## 1. Current source map (not a proposed rewrite)

Paths are relative to repository root. D = `src/domain/career/`; P = `src/product/analysis/`; L = `src/product/life-analysis/`; U = `src/components/career/`. The following symbols are present at the audited SHA.

| Layer | Reachable source / contract | Responsibility and boundary |
|---|---|---|
| Chart orchestration | `src/app/AppController.ts`; P `productAnalysisService.ts` `ProductAnalysisService.analyzeRun`; `src/engine/astroEngine.ts` `calculateHoroscope` | Await ephemeris readiness, generate horoscope once for run, retain context and run snapshot. Analysis date/config versions are not display dates. |
| Temporal | `src/core/analysis/analysisContextFactory.ts` `createAnalysisContext`; `resolveAnalysisTemporalState.ts`; L `lifeAnalysisProductService.ts` `runLifeAnalysisProduct` | Single temporal state; call Career V2 and Wealth V2 once; domain results, life synthesis and evidence projection prior to optional explanation. No AI feedback. |
| Career authority | D `CareerDomainInterpreterV2.ts` `interpretCareerV2`, `careerTypes.ts` `CareerConclusionData`, `CareerInternalArtifacts` | Production composition root. The alternate canonical orchestrator class is not the active end-to-end entry point; don't rewire it. |
| C4–C7 natal | D `careerNatalConvergence.ts` `buildCareerNatalAnalysis`; `careerStructuralReasoningIntegration.ts` `buildCareerStructuralReasoning`; `careerPlanetaryRelevanceIntegration.ts` `buildCareerPlanetaryRelevance`; `careerPlanetaryConditionIntegration.ts` `buildCareerPlanetaryCondition`; `careerNatalAnalysis.ts` | Relevance, condition, structural direction/strength, lord relationships and conflict trace. C6 uses source dignity, motion, combustion and aspect assessment; affliction policy separate. |
| Pattern/mechanism | D `orchestration/canonicalCareerFoundationBuilder.ts` `buildCanonicalCareerFoundation`; `orchestration/canonicalCareerContracts.ts`; `careerPatternQualification/policies/careerHouseNetworkPolicy.ts` `CareerHouseNetworkPolicy.evaluate`; `careerMechanism/resolver/careerMechanismResolverRules.ts` | Reuse C4/C5/C6; graph → pattern taxonomy → qualification → participant roles → mechanism resolver/refinement and 10H/10L context. Quarantine retained. Generic carrier is not automatically qualified. |
| C8 | D `careerExpression/defaultCareerExpressionResolver.ts` `defaultCareerExpressionResolver.resolve`; `careerExpression/careerExpressionRules.ts` `CAREER_EXPRESSION_RULES`; `careerExpression/careerExpressionCanonicalBuilder.ts` `buildCareerExpressionCanonicalResult`; `careerExpression/careerExpressionQualificationRules.ts` | Candidate discovery is separate from qualification. Current production first bridges legacy representation, then builds validated C8. C8 failure isolated; C9/B04 receive canonical C8 when present. C11/C10 still receive legacy expression representation. |
| C9 | D `careerDasha/careerDashaIntegration.ts` `buildCareerDashaAnalysis`, `assembleCareerDashaCanonicalAnalysis`, `buildCanonicalEvidence`; `careerDashaActivation.ts` `resolveCareerDashaActivation`, `resolveCareerDashaHierarchy`; `src/domain/reasoning/dashaHierarchy.ts` `resolveDashaHierarchy` | Current MD/AD/PD natal-linked activation, relevance, condition, hierarchy resolution, diagnostic codes, per-period evidence. C9 semantic effect before direction per `careerDashaSemanticStatus.ts`. Selected-period analysis is separate; not the reference workflow. |
| C10 | D `careerD10/careerD10Integration.ts` `buildCareerD10Analysis`, `resolveCanonicalRelationship`; `careerD10/careerD10Qualification.ts`; `careerD10/careerD10QualificationRules.ts`; `careerD10/validateD10Qualification.ts` | D10 aggregate assessment and existing-expression qualification, parallel to C9; no D1 promise invention. |
| Evidence | D `canonicalCareerEvidenceMapper.ts` `mapCanonicalCareerEvidence`, `deduplicateCanonicalEvidence`, `validateRootEvidenceLinks`, `validateC11References`; `evidenceContinuity.ts`; `src/domain/interpretation/DomainEvidence.ts` | C4–C10 occurrences, identity keys, roles and root/producer links. C11 references semantic identities, not necessarily row IDs. Gate D hard failure on invalid continuity. |
| C11 | D `careerFinalSynthesis/careerFinalSynthesisIntegration.ts` `buildCareerFinalAnalysis`; `careerFinalSynthesis/careerFinalSynthesis.ts` `synthesizeCareerFinal`, `deriveConfidence`; `careerFinalSynthesis/careerFinalSynthesisCanonicalTypes.ts` | Preliminary synthesis before evidence mapping for reference validation; final synthesis after timing and available identity input. Final C11 owns result; legacy compatibility object is not an alternate authority. |
| P4 | D `careerInterpretation/careerIntegratedInterpretation.ts` `buildCareerIntegratedInterpretation`; `careerInterpretationAvailability.ts` `assessCareerInterpretationAvailability`; `careerInterpretationClaims.ts`, `careerInterpretationNarrative.ts`, `careerInterpretationValidator.ts` | Deterministic, fail-closed interpretation over canonical sources; no astrology/AI calculation. Scope-completeness is not a verdict. |
| B01 | D `careerFinalSynthesis/careerAnalyticalAxes.ts` `buildCareerAnalyticalAxes`, `makePromiseAxis`, `makeActivationAxis`, `makeSustainabilityAxis`, `makeRiskAxis`, `makeTimingAxis` | Natal, activation, sustainability, risk, timing separately; no independent overall score or copied C11 confidence. |
| P2-09A/B | D `careerTrajectory/careerTrajectoryEngine.ts` `buildCareerTrajectory`; `careerEvents/careerEventEngine.ts` `buildCareerEvents` | Trajectory from C11 + evidence; candidate events from trajectory + C9; no new specific outcome prediction. |
| B04 | D `careerProfession/careerProfessionEngine.ts` `buildCareerProfessionAnalysis`, `applyD10Qualification`; `careerProfessionRules.ts` `CAREER_PROFESSION_RULES`; `careerProfessionRanking.ts` `buildCareerProfessionRanking` | Pattern-scoped mappings over C8 and mechanisms, candidate D10 processing, global C11 D1 gate then family ranking. Nonfatal typed failure in interpreter. |
| B02/B06 | D `careerOutcomeQualification/careerOutcomeEngine.ts` `buildCareerOutcomeAnalysis`; `careerEventTimeline/careerEventTimelineEngine.ts` `buildCareerEventTimeline`, `buildGenericWindow` | B02 needs supported promise and linked activation/event; B06 checks generic linked candidate windows and separate observed facts. Taxonomy remains disabled. |
| B05 | D `careerPathway/careerPathwayEngine.ts` `analyzeCareerPathways`; P `productAnalysisMapper.ts` `mapCareer`, `mapCareerPathwayAnalysis` | B05 is computed at product mapping from B02; not a separate natal classifier. |
| Product mapping | L `lifeAnalysisMapper.ts` `buildLifeAnalysisViewModel`; P `productAnalysisMapper.ts` `mapProductAnalysis`, `mapCareer`, `projectCareerHierarchyEvidence`, `reconcileCareerHierarchyEvidence`; `productAnalysisTypes.ts` `ProductAnalysis`, `CareerProductAnalysis`, `ProductEvidence` | C11 fields, natal promise, P4, axes/outcome/profession, chart, Dasha and evidence projection. C9 level rows reconcile into product evidence with exact period/parent/occurrence IDs. |
| Insights | `src/pages/CareerPage.tsx`; P `careerViewModel.ts` `selectCareerViewModel`; `careerInsightsViewModel.ts` `selectCareerInsightsViewModel`; U `CareerInsights.tsx` | Uses one product aggregate; C11 outlook, natal separate, gated P4 and support/challenge, candidates, timing and pathways. |
| Detailed | Same page/view; U `CareerExpressionSection.tsx`, `CareerD10Section.tsx`, `CareerDashaSection.tsx`, `CareerProfessionStatusSection.tsx`, `CareerAnalyticalAxesSection.tsx`, `CareerPathwayComparisonSection.tsx`, `CareerOutcomeQualificationSection.tsx`, `CareerEventTimelineSection.tsx`; P `careerPredictiveReportViewModel.ts` `selectCareerPredictiveReportViewModel` | FINDINGS mode and deterministic report; no extra prediction engine. |
| Technical | Same page/view; U `CareerQualificationsSection.tsx`, `CareerEvidenceSection.tsx`, `CareerTechnicalEvidenceExplorer.tsx`, `careerEvidenceExplorer.ts` `deriveEvidenceStage`; P `confidenceCompletenessProjection.ts`, `careerExperienceViewModel.ts` | TECHNICAL mode; occurrence explorer, diagnostics, raw provenance, source-based stage buckets. |
| Copy | L `evidencePresentation.ts` `buildUserFacingEvidence`, `cleanStatement`; L `userFacingInterpretation.ts`; P `careerInterpretationPresentation.ts` | Structured labels, narrative projection and localization; cannot upgrade evidence. |

### Runtime dependency graph for sequential fixes

```mermaid
flowchart TD
 A[ProductAnalysisService / Horoscope] --> T[Single temporal state]
 A --> N[C4-C7 natal]
 N --> F[Foundation / patterns / mechanisms]
 F --> E[C8 resolver + canonical qualification]
 E --> L[Legacy expression adapter]
 N --> D[C9 activation]
 E --> D
 L --> D
 T --> D
 N --> V[C10 D10]
 L --> V
 N --> PRE[Preliminary C11]
 L --> PRE
 D --> PRE
 V --> PRE
 PRE --> EV[Canonical evidence mapper / reference checks]
 EV --> TIME[Timing synthesis + identity availability]
 TIME --> C[C11 final]
 N --> C
 L --> C
 D --> C
 V --> C
 C --> P4[P4 narrative]
 E --> P4
 D --> P4
 V --> P4
 C --> B1[B01 axes]
 C --> TR[Trajectory]
 EV --> TR
 TR --> EVT[P2-09B events]
 D --> EVT
 C --> B4[B04 profession]
 E --> B4
 V --> B4
 EV --> B4
 B1 --> B2[B02 outcome qualification]
 C --> B2
 EVT --> B2
 D --> B2
 B4 --> B2
 B2 --> B6[B06 timeline]
 EVT --> B6
 B2 --> B5[B05 product pathway projection]
 C --> M[Life / product mapping]
 EV --> M
 P4 --> M
 B1 --> M
 B2 --> M
 B4 --> M
 B5 --> M
 B6 --> M
 M --> VIEW[Insights / Detailed / Technical]
 C --> AI[Grounded AI context / snapshot consumers]
 EV --> AI
```

`PRE → EV → TIME → C` is an intentional two-pass dependency, not a feedback loop. C11 and raw domain data remain unchanged here. B-series outputs do not create domain evidence rows just to populate UI stage counts. For exact trace, follow `interpretCareerV2` (~232–452, ~535–650, ~855–1068, ~1300–1380).

## 2. Findings and concrete source explanations

The source mechanism in each row is inspected; a private run from the captured timestamp and exact coordinates is still required to establish which branches actually fired for the reports. B = implementation/presentation defect, P = intentional policy or scope, M = methodology/design gap, R = reproduction needed.

| Finding (report scope) | Classification / actual source cause | Next action and gate |
|---|---|---|
| CF-01 (Technical pp.2,6) | **B/P:** C6 `careerPlanetaryConditionIntegration.ts::buildCareerPlanetaryConditionContext` maps source combustion, dignity, motion, aspects and optional affliction; `careerPlanetaryCondition.ts::resolveConditionAssessment` distinguishes required dimensions. B04 participant projection in `productAnalysisMapper.ts::mapCareer` reads `conditionSource` directly. L `lifeAnalysisMapper.ts` careerDetail does not populate qualifications; P `mapQualifications(detail?.qualifications)` returns [] when absent; U qualifications renders empty state. A zero count is not a negative combustion result. | 02: wire/source-scope modifier presentation or accurately label unavailable modifier projection. Do not alter C6 combustion algorithm. Verify FULL + optional affliction unavailable is accurately scoped. |
| CF-02 (Insights p.5, Detailed p.2, Technical pp.5,23) | **M/P:** C9 delegates to shared `resolveDashaHierarchy`. Its non-compatibility path has explicit approved rows, then `preservedUnresolved` with finalEffect null, NOT_ASSESSED and `DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED` for unsupported combinations, including activating MD + non-activating AD. C9 maps that result to unavailable direction; B01 `makeActivationAxis` records `C9_DASHA_OVERALL_CLASSIFICATION` when classification missing. Report hierarchy label derives from product current activation; this loses the precise reason, not the MD/AD/PD rows. | 06: transport resolution status, diagnostic and rationale; seek approval for new combination rules. Shared resolver also used by Wealth: no broad edits without isolation tests. |
| CF-03 (Technical p.2) | **P/B:** B04 `buildCareerProfessionAnalysis` filters for FULL linkage and RESOLVED evidence before ranking. `buildCareerProfessionRanking` allows only C11 natalDirection SUPPORT/CONDITIONAL; MIXED returns `D1_NATAL_PROMISE_MIXED_CONTESTED` and zero ranks. Candidate-level linkage is not global promotion. UI cannot infer individual eligibility from aggregate count and currently shows unknown when not ranked (`selectCareerInsightsViewModel`). | 04: document separate gate and per-candidate eligibility; retain zero ranks unless owner approves different mixed policy. |
| CF-04 (Detailed p.3, Technical pp.2–3) | **M:** `careerProfessionRules.ts` literally maps `RULE_PROFESSION_ISOLATED` to GOVERNMENT_ADMINISTRATION and `RULE_PROFESSION_CRISIS_MANAGEMENT` / `RULE_PROFESSION_SERVICE` to PUBLIC_SERVICE; `resolveRulesInPattern` matches types and provenance, not sector evidence. These are existing registry policies, not proven career sectors. | 03/04: establish taxonomy of function, environment, sector, employment and profession. Review all sector-specific mappings before changing certified semantics. |
| CF-05 (Insights p.1, Detailed p.4, Technical pp.5,17) | **P/B:** B01 `makePromiseAxis` COMPLETE refers to eligible natal evidence, valid classification and linked source IDs. C11 `deriveConfidence` coverage assesses multiple layers. P4 `assessCareerInterpretationAvailability` sets foundation PARTIAL based on C11 *overall* confidence coverage; that is a scope leak when narrative says natal evidence incomplete. P `selectCareerViewModel` tracks verdictExists, coverageComplete, p4SourcesSufficient, p4Explainable separately. D10 existence and same-expression coverage different. | 09: reconcile P4 foundation's scope with C4–C7 availability and C11 coverage, then align views; do not promote confidence. |
| CF-06 (Technical pp.2–3) | **B/P:** B04 `applyD10Qualification` is a map over existing candidates, producing NOT_PROVIDED/UNAVAILABLE/QUALIFIED/PARTIAL/CONFLICTED, requiring mapped mode and *all* source mechanism IDs. `d10QualifiedCandidates` counts the returned array, not status QUALIFIED; removed count is arithmetic, but this function never filters. `careerD10Integration.ts::resolveCanonicalRelationship` maps WEAKENS → MODIFIES; this is an aggregate relationship, not candidate-level D10 confirmation. | 04/05: clarify count and per-candidate status; investigate actual mapping/linkage with C10 evidence, not aggregate D10. |
| CF-07 (Technical p.17) | **P/M + adapter seam:** `CAREER_EXPRESSION_QUALIFICATION_RULES` is intentionally empty (23 Dec ruling, P4-06-FIX-02). `buildCareerExpressionCanonicalResult` checks mechanism/evidence continuity before qualification; continuity failures → UNRESOLVED, no rule → CANDIDATE. Production C11 gets `adaptMechanismExpressionToLegacy` *before* the qualification builder; `createLegacyExpression` emits UNAVAILABLE direction/strength, while `mapExpressionEvidence` retains actual candidate existence as NEUTRAL structural evidence (weak storage sentinel, no directional claim). `deriveExpressionStatus` gives UNAVAILABLE; `deriveConfidence` caps missing supporting EXPRESSION at MEDIUM. Not absence of candidates. Comments in C11 `shouldExpressionEmitEvidence` claim unavailable direction is skipped, whereas mapper retains neutral rows: reconcile contract in 03/09, not by inventing links. | 03 then 09: approve qualification methodology, adopt explicit C8 authority where appropriate with versions, preserve candidate-only and neutral evidence semantics. |
| CF-08 (Insights p.4, Detailed pp.3,5,8) | **B/P:** raw B04 IDs are pattern + rule + expression scoped; multiple rules can yield same family. B04 ranking groups domain/family (only after gate). Both `selectCareerInsightsViewModel` and `selectCareerPredictiveReportViewModel` map every raw candidate. C11 `mapExpressions` emits one mapped mode per expression; interpreter `mapC11Manifestations` groups duplicate modes, merges evidence IDs, fails closed and emits `C11_DUPLICATE_EXPRESSION_MODE`. Do not equate mapping duplicates with repeated independent evidence. | 03/04/09: retain occurrence-level candidates, group semantic display by family, mode aggregation with explicit conflicts and stable identity. |
| CF-09 (Technical p.12) | **B/P:** `mapCanonicalCareerEvidence` natal records source C4_STRUCTURAL_REASONING, C8 source D1, aggregate C9 source DASHA, C10 source D10. Product mapper reconciles additional hierarchy records as C9_DASHA. `deriveEvidenceStage` only recognizes stage tokens in technical.source; D1/D10/DASHA do not match, go OTHER. The explorer counts unique view rows, not stage execution; B01/B02/B04/B05/B06 and C11 mostly produce projections, not DomainEvidence. | 09: stage/source taxonomy without changing canonical source identity; partition actual occurrences; separately show producer execution/projection diagnostics. Do not invent B-stage records. |
| CF-10 (Detailed p.3, Technical p.3) | **P/M:** `analyzeCareerPathways` consumes B02 outcomes only, no B04/C8 score proxy. Empty employment/service and independent/business sets → NO_MODE_CANDIDATE, NOT_IDENTIFIED. Current contract explicitly not suitability. B02 `isSupportivePromise`, `isActiveActivation`, `isEligibleEvent` gate promotions from natal and activation/event evidence. | 07: separately approve scoped natal arrangement method independent of B02; preserve B05 event comparison or version it. |
| CF-11 (Insights pp.2–3) | **B/P:** `buildUserFacingEvidence` builds title from structured source/house/planet; otherwise repeats generic source label. `selectCareerInsightsViewModel` selects support/challenge by direction and exact-source allowlist, gates C9 condition prose/naming by linked period and verified assessment; does not semantically group structural relations or distinguish conditional/supporting condition context from career advantage. Fail-closed fallback is intentional, weak interpretation is not. | 09/10: preserve adverse gating and trace; group by justified natal theme/relevance/role, retain opposing findings. |
| CF-12 (Insights p.2, Technical pp.9–11) | **B/R:** L `evidencePresentation.ts::cleanStatement` strips enum clauses using a global regex, collapses punctuation but accepts nonempty comma-only remnants; fallback only runs on empty string. P `isPresentationSafeText` checks nonempty/no UPPER_SNAKE, not meaningful prose. Report projects that explanation directly. Giant IDs embedded in statement and PDF truncation need per-row source comparison, not guessed CSS fixes. | 09/10: typed reason-driven templates with meaningful fallback, punctuation-only and long-ID regressions; live/export verification. |
| CF-13 (Detailed p.4, Technical p.5) | **M/P:** B01 `makeSustainabilityAxis` returns NOT_ASSESSED, required CAREER_SUSTAINABILITY, missing `CAREER_SUSTAINABILITY_EVIDENCE`; no approved continuity rule. | 08: approve dedicated continuity/risk/recovery policy, never proxy using strength/one event. |
| CF-14 (Detailed pp.4,6, Technical p.4) | **M/P/R:** B06 `CAREER_EVENT_SPECIFIC_RULE_CATALOGUE` is UNVALIDATED; `buildCareerEventTimeline` always returns empty specific candidates. Generic windows depend on P2-09B results then `buildGenericWindow` validates timing/root linkage and B02 or risk support. Distinguish `NO_P2_09B_SOURCE_WINDOWS_AVAILABLE` vs `UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED`. Captures alone cannot establish which source failed; inspect actual event rows, B02/axes, C9 root link and B06 diagnostics. | 08 after 06/07; only repair proven linkage defects; approve one event family at a time. |
| CF-15 (Insights p.5, Detailed pp.5,7) | **B/P:** `selectCareerPredictiveReportViewModel` carries supplied start/end verbatim (isCurrent uses asOf, no calculation), raw family/type and occurrence references for report. UI formats some enums via localized labels but normal report also renders raw identifiers and ISO dates. Verified `predictive/CareerPredictiveReport.tsx` FINDINGS renders `candidate.family` directly and interpolates raw report.asOf; `predictive/CareerPeriodPredictions.tsx` prints period.start/end verbatim, keeps evidenceIds in technical details and filters a five-year horizon in UTC. Other component/date callsites must be audited in 10. | 10: format timezone at view boundary, preserve raw IDs in expandable technical detail, localization + boundary tests. |
| CF-16 (all tabs) | **B/R:** CareerPage mounts repeated shared sections in FINDINGS vs TECHNICAL; same disclaimer/limitations also projected in report. Multiple views are deliberate, redundant in a single print and long technical rows may not be. Header overlap in PDFs is not live UI proof. | 10: owner checks screen widths and print; consolidate copy without dropping evidence, limitations or export/import controls. |

### Additional count/semantics questions

- C9 period activation statement uses `buildActivationStatement(... evidence.length)` (hierarchy rule rows). The separate `src/domain/interpretation/domainTimingAdapter.ts::buildNormalizedCareerTiming` calls `formatCanonicalDashaPeriodStatement(period, levelEvidence.length)`, counting aggregate level evidence; the product mapper then reconciles exact references with hierarchy rows. Thus one aggregate occurrence + five distinct hierarchy rows may yield six linked product references. The report's "Evidence count" must identify which collection supplied it. The baseline captures all three collections alongside the statements, without asserting a fixed number.
- `makeRiskAxis` tracks non-activation separately from adverse evidence; absence of activation must not become risk. Preserve separate counter-evidence role/classification for mixed structural occurrences.
- C6 intrinsic combustion, optional affliction, partial aspect coverage and participant relevance are independent dimensions. FULL condition assessment is not full assessment of every possible traditional factor.
- Transit DomainEvidence is deliberately not emitted by `mapCanonicalCareerEvidence` yet; C11 derives transit direction from supplied timing synthesis. A status for context is not proof of a validated event trigger.
- Potential B01 null overall-effect case: `makeActivationAxis` validEffect excludes UNKNOWN/INSUFFICIENT_DATA but inspect null alongside validDirection. Current unresolved mapping still marks classification partial. Do not change shared semantics without runtime fixture.

## 3. Count and status contract (documentation, not DTO changes)

| Name | Meaning / owner |
|---|---|
| Availability | Source/result exists and usable in *named scope*. A chart may exist while a qualification is unavailable. |
| Coverage / completeness | Required dimensions assessed for the named contract, e.g. B01 Promise vs C11 overall vs P4 prerequisites. FULL C6 required dimensions do not imply optional affliction assessed. |
| Qualification | Rule-specific accepted evidence, with provenance; C8 candidate != qualified; D10 generic relationship != same-expression confirmation. |
| Direction | Scoped SUPPORT / CHALLENGE / MIXED / CONDITIONAL / NEUTRAL / UNAVAILABLE according to owning type. |
| Strength | Magnitude of assessed indication, not confidence. |
| Confidence | C11 evidence quality, coverage and conflict caps. B01 axes may not have independent confidence. |
| Activation | Linked temporal effect; DOES_NOT_ACTIVATE != CHALLENGES, missing or NOT_ASSESSED. Hierarchy result distinct from level result. |
| Risk | Verified counter-evidence scoped to risk; never inferred from missing evidence. |
| Methodology status | Approved/current, deferred, unvalidated; do not translate methodology gaps to chart lacks. |
| Occurrence row count | Number of actual records in specified collection; canonical DomainEvidence and product rows differ. Unique occurrence IDs are not unique underlying facts. |
| Semantic/root identity counts | Unique resolved semantic identities (see `tryResolveSemanticIdentity`), root links per their contract; no count-based score. |
| Explorer stage rows | Count of deduplicated view rows classified by current `technical.source` token; OTHER != unexecuted. |
| B04 inputExpressions / matchedRules / generatedCandidates | Discovery rows examined, rule matches within pattern scope, pre-D10 raw candidates. |
| B04 d10QualifiedCandidates (legacy name) / d10RemovedCandidates | Rows returned by D10 processing before candidate dedup / difference from generated; not actually qualified. Count status QUALIFIED separately in diagnostic. |
| B04 rankingEligibleCandidates | Retained rows with FULL linkage + RESOLVED evidence, before global D1 gate and ranking dedup. |
| B04 rankedCandidates | Ranked *unique domain/family* groups emitted by ranking; separate from raw candidate count. |
| B01 evidence coverage occurrenceCount | Count of the axis's identified source references, not all canonical/explorer rows. |
| C9 counts | Aggregate canonical period occurrences, hierarchy rule rows, and reconciled product reference IDs are separate. |
| B06 counts | Input P2-09B windows, suppressed vs retained linked windows, specific event candidates and explicitly observed facts separate. |

Use existing types; do not add parallel confidence scores or reinterpret old stored fields. Future renames require additive projections or explicit versioning plus compatibility tests.

## 4. Rule methodology and decisions

Existing documents: `docs/career/phase2/P2-07A-QUALIFICATION.md`, `P2-07D-MECHANISM-RESOLVER.md`, `P2-08A-MECHANISM-EXPRESSION.md`, `P2-08B-DASHA-ACTIVATION.md`, `P2-08D-CANONICAL-C11.md`, `P2-09B-CAREER-EVENTS-TIMING.md`, `P2-11C-GATE-5-EVIDENCE-ASSEMBLY.md`; `docs/career/phase3/P3-04-COMBUSTION.md`, `P3-05-D10.md`; `docs/career/phase4/P4-00-CONTRACT-FREEZE.md`; B01–B06 docs; `specs/P4-06-FIX-02-CANONICAL-C8-QUALIFICATION.md`; `docs/predictive-intelligence/career-wealth/CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md`. Read latest applicable rules again per PR.

| Decision | Current rule/implementation boundary | Owner decision / next PR |
|---|---|---|
| Condition propagation | Source combustion mapping exists; empty presentation qualifications disconnected. No new condition scoring. | 02: confirm intended scope; no approval needed for truthful scope correction, policy changes need approval. |
| Correlated multiple-lordship facts | C4 structural relationship occurrences retain distinct role/direction; identity and dedup contracts separate logical facts. | 02/03: approve independence/weighting methodology if altered. |
| Pattern and C8 qualification | Generic carrier `CareerHouseNetworkPolicy` cannot auto-qualify until structural strength freeze; C8 qualification registry empty (explicit ruling). | 03: approve positive/negative qualification rules, applicability and exclusions before enabling; do not promote candidate by source count. |
| B04 sector and mixed ranking | Existing type mappings; global SUPPORT/CONDITIONAL gate, policy `B04-PROFESSION-RANKING-v1`. | 04: approve revised taxonomy, mixed gate, ties/weights if needed. |
| D10 | C10 aggregate and expression-specific mapping distinct; B04 requires same mechanism ownership, not general D10 alone. | 05: approve any new indicators/mappings; no D10-only promise. |
| MD/AD/PD | Shared resolver approved rows only; unapproved combinations preserved NOT_ASSESSED. | 06: determine approved composition matrix, relationship applicability, non-activation distinctions and temporal boundary fixtures; test Wealth isolation. |
| Employment/business | B05 dual-potential comparison only of explicitly qualified B02 modes. | 07: approve new independent natal-arrangement model, separate event qualifier. |
| Continuity and event taxonomy | B01 no sustainability method; B06 taxonomy gated. | 08: approve event-specific rules and independently justified counterexamples; no guaranteed outcomes. |
| Integrated interpretation | C11 coverage caps, P4 availability source checks; current scope leak suspected; no new score. | 09: align scopes, credential-free deterministic presentation; consider C8 adapter correction only after qualification. |
| UX | Three views and evidence trace, existing language workflow. | 10: owner reviews actual screen/PDF; no CSS assumption. |

**Decision status:** all new interpretive policy changes NOT APPROVED. The PR sets no new certification status. Owner can approve decisions individually as follow-up PRs proceed.

## 5. Compatibility and consumers

- `src/product/analysis/productAnalysisTypes.ts` ProductAnalysis / CareerProductAnalysis has C11 summary + evidence rows + optional analytical axes, expression, profession, pathway, outcome/timeline and P4. `analysisVersioning.ts` supplies reproducibility metadata. Do not modify persistence or enum meaning during audit.
- `src/features/chart-export/chartExportMapper.ts::projectCareer` exports summary/evidence, not all internal canonical artifacts. `chartExportSchema.ts` validates, `chartExportService.ts::parseChartExport` restores only validated birth details, not interpretations. A report export is not a trusted immutable snapshot.
- `src/ai/context/careerIntelligenceProjection.ts`, `aiContextFactory.ts::buildAiContext`, `buildProductAiContext` project precomputed Career C11, B04, P4 and evidence. `buildExplanationContext.ts` creates task-scoped canonical/findings/rules. AI-02 `src/ai/validation/validateAi02Claims.ts` enforces target ownership and claim references. `server/src/ai/claimCatalog.ts::buildClaimCatalog` uses validated aliases with size bounds and mandatory canonical claim. Changing occurrence IDs, direction, rule provenance, canonical conclusion or deterministic wording can impact catalog admission/validation.
- `server/src/analysis/trustedSnapshot.ts::calculateTrustedSnapshot` invokes ProductAnalysisService with AI disabled, stores horoscope, domainInterpretations, lifeAnalysis, temporalState, versions and configuration in schema AI-05D-v1; canonical JSON digest SHA-256 + configuration/input fingerprints. `verifySnapshot` checks shape/digest. `snapshotStorage.ts` and `trustedAnalysisService.ts` manage persistence. Do not modify old snapshots, hashes, tenants, authentication, governance, provider routing or LA retention. Any change to canonical or stored fields needs explicit version/schema and old snapshot replay/claim-validation tests. Test-only report schema here is not a change to those contracts.
- PBA selected-period service consumes retained run identity, C8/C9/C10/C11 artifacts and temporal state. No change to selection/timing dates.
- Wealth shares timing hierarchy and evidence/core contracts. Remove no guards and do not generalize career rules to Wealth.
- Existing relevant tests: D `CareerDomainInterpreterV2.test.ts`, `__tests__/goldenCareerAcceptance.test.ts`, `canonicalCareerEvidenceMapper.test.ts`, `careerExpression/careerExpressionCanonicalBuilder.test.ts`, `careerDasha/careerDashaIntegration.test.ts`, `careerD10/careerD10Integration.test.ts`, `careerFinalSynthesis/careerFinalSynthesisAuthority.test.ts`, `careerProfession/careerProfessionRanking.test.ts`, `careerPathway/careerPathwayEngine.test.ts`, `careerEventTimeline/careerEventTimelineEngine.test.ts`; P `__tests__/careerInsightsCanonicalProducerIntegration.test.tsx`, `careerInsightsViewModel.test.ts`, `__tests__/careerConfidenceAndStates.test.ts`; U `CareerEvidenceExplorer.test.tsx`; `src/domain/reasoning/dashaHierarchy.test.ts`; `src/pages/__tests__/CareerPage.test.tsx`; `src/ai/context/careerIntelligenceProjection.test.ts`, `src/ai/context/careerIntegratedInterpretationProjection.test.ts`; `src/features/chart-export/chartExportMapper.test.ts`; `server/tests/trustedSnapshot.test.ts`. These are inspected validation targets, not evidence of execution. Golden C11 repo fixtures are not independent ephemeris or astrological standards.

## 6. Reproduction / private baseline and manual owner checks

Use a clean working tree. `src/product/analysis/__tests__/careerFix01Baseline.test.ts` invokes actual service, existing fixture inputs and as-of dates, no AI provider, and tests C11 propagation, row-scoped counts, repeated determinism and unresolved hierarchy policy. It intentionally does not assert captured bad labels, suspicious sector mappings or particular profession counts as future correct goldens. Review hardening (see §8) added a third existing fixture (`VAISHALI_BIRTH_DETAILS`, same instant as `CANONICAL_BIRTH_DETAILS` — identical Career output, retained because it exercises the C8-candidate/B04-candidate path that the first two fixtures do not), a versioned expectation registry, selector-level parity assertions, Dasha availability/parity preconditions, semantic-identity/C11 reference integrity checks and a local-only capture differ.

Second-round review hardening (same scope, test/tooling only):

- **P1-01 runtime capture validation** — `compare-baseline-captures.ts` now structurally validates every capture before diffing: non-null object, supported `captureSchema` (`CAREER-FIX-01-diagnostic-v2`), well-formed `registryVersion`, 40-char `sourceCommitSha`, canonical UTC `asOf`, and required sections (`domain`, `productCareer`, `view`, `insights`, `report`, `counts`). Malformed JSON, empty objects, unsupported schemas or missing sections exit 2 and never reach the semantic-diff path; two `{}` files cannot report equivalence.
- **P1-02 B04 typed-failure coverage** — a dedicated test induces the existing typed-failure boundary through the same `vi.spyOn` module seam already used by `CareerDomainInterpreterV2.test.ts` (no production seam added). It asserts the XOR contract, retained `error`/`message`, zero fabricated candidates at conclusion/product/view/insights/report layers, preserved unavailable selector states, and full authority/invariant parity via `assertAuthority`. This exercise exposed and corrected a latent test defect: `assertProducerAvailability` previously asserted `analysis.career.profession` is *defined* on the failure path, which contradicts the mapper contract (`profession` is absent when `careerProfessionAnalysis` is absent); it now asserts no fabricated candidates instead.
- **P2-01 output-path hardening** — `assertSafeOutputPath` resolves real filesystem paths (`realpathSync` on the deepest existing ancestor) to defeat symlinks/junctions/case aliases, refuses to overwrite existing files, writes with mode `0o600` where supported, and confines repository-local output to the gitignored `artifacts/` directory.
- **P2-02 working-tree provenance** — the private capture now records `sourceCommitSha` plus `workingTreeClean`, `workingTreeDirtyEntries` and `captureAuthority` (`AUTHORITATIVE` / `NON_AUTHORITATIVE_DIRTY_WORKING_TREE` / `NON_AUTHORITATIVE_UNKNOWN`) from `git status --porcelain`. Dirty trees are marked explicitly non-authoritative rather than rejected, preserving the opt-in diagnostic use; the differ surfaces non-authoritative captures as a comparability note.
- **P2-03 difference classification** — differences are split into PROVENANCE (`captureSchema`, `registryVersion`, `sourceCommitSha`, working-tree fields), COMPATIBILITY (`asOf`, `engineVersion`, `rulesVersion`, `versionManifest`) and SEMANTIC (everything else). A differing `asOf` is a comparability limitation, not a semantic regression; only semantic differences drive exit 1.
- **P2-04 committed utility tests** — `src/product/analysis/__tests__/careerFix01CompareUtility.test.ts` exercises the real CLI against synthetic non-private fixtures: identical captures (exit 0), malformed/empty/unsupported-schema/missing-section/invalid-provenance inputs (exit 2), metadata-only differences, nested and array semantic differences (exit 1), output-path restrictions, and all three exit codes.

Windows PowerShell, from the repository root:

```powershell
git status --short
git fetch origin
git switch --create career-fix-01-review --track origin/feat/career-fix-01-source-audit
git rev-parse HEAD
node --version
npm.cmd --version
# Optional if dependencies not installed / out of sync; no dependency changes in this PR.
# npm.cmd ci
npm.cmd run lint
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts
# The registry file is imported by the test; tsc covers it via npm run lint.
# Baseline registry regeneration (only when an approved change requires new verified values):
# run the focused test above, record actual outputs into careerBaselineExpectations.ts under a NEW registryVersion, never invent values.
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/domain/career src/domain/reasoning/dashaHierarchy.test.ts src/product/analysis/__tests__/careerInsightsCanonicalProducerIntegration.test.tsx src/product/analysis/__tests__/careerConfidenceAndStates.test.ts src/product/analysis/careerInsightsViewModel.test.ts src/components/career src/pages/__tests__/CareerPage.test.tsx src/ai/context/careerIntelligenceProjection.test.ts src/ai/context/careerIntegratedInterpretationProjection.test.ts src/features/chart-export/chartExportMapper.test.ts
npm.cmd test
npm.cmd run build
```

Current package pins Node ^22.20.0 / npm 10.9.2, `test` uses `vitest.standard.config.ts`, `lint` = tsc --noEmit, `build` = vite build, `dev` = Vite :3000. Standard test excludes release-only calculation suites; no production/engine changes here. For existing branch use `git switch career-fix-01-review` rather than re-create. Stop on a dirty tree or failing check; do not overwrite local work. No server schema changes or DB execution required.

### Reference capture (opt-in only, private)

In the app select the same original chart and export chart/report JSON using existing control. It contains personal inputs; save outside the repository. The export's analysis date does not control the audit date. Set explicit original report date UTC; use exact original coordinates and calculation settings. The local test imports only valid birth details, recomputes using current supported default configuration, and writes a new file under OS temp (printed location). It does not restore saved conclusions. If the original report used a nondefault configuration, comparison is blocked until that configuration is reproduced. It may print existing application debug traces; keep terminal output and generated report private. Do not upload/commit the full report, do not run with remote explanation enabled, and remove temporary files when done.

```powershell
$env:CAREER_FIX01_EXPORT = 'C:\path\outside-repository\reference-chart-export.json'
$env:CAREER_FIX01_AS_OF = '2026-12-28T09:43:43.432Z'
try {
    npx.cmd --no-install vitest run --config vitest.standard.config.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts -t 'captures an owner-supplied local Career reference'
} finally {
    Remove-Item Env:CAREER_FIX01_EXPORT, Env:CAREER_FIX01_AS_OF -ErrorAction SilentlyContinue
}
```

Report structure (schema `CAREER-FIX-01-diagnostic-v2`): `registryVersion` and `sourceCommitSha` record the actual `git rev-parse HEAD` of the producing checkout; `workingTreeClean`, `workingTreeDirtyEntries` and `captureAuthority` record `git status --porcelain` cleanliness — a dirty tree marks the capture `NON_AUTHORITATIVE_DIRTY_WORKING_TREE` rather than blocking the diagnostic export; `domain` is actual DomainInterpretation (including conclusionData, evidence, C11, internalArtifacts, B-series, continuity, P4, natal and Dasha); `productCareer`, `confidenceMetadata`, `view`, `insights`, `report` reflect actual selectors; `counts` is observational. Data is JSON-serializable diagnostic material, not restoration of in-memory Sets or Maps, not an export format and not a trusted snapshot. Failure to produce canonical C11 is a blocker, not a passing empty result. If an authority assertion fails after capture, retained report is for diagnosis only.

### Local-only capture comparison (dev utility, no dependencies)

`scripts/career/compare-baseline-captures.ts` diffs two private captures field-by-field across C8, C9, C10, C11, B01/B02/B04/B05/B06, evidence and the Insights/Detailed/Technical projections, grouping semantic differences by producer section. Inputs are structurally validated against the capture contract before any diff (unsupported `captureSchema`/`registryVersion`, invalid `sourceCommitSha`/`asOf` or missing required sections are exit-2 errors). Differences are classified three ways — PROVENANCE, COMPATIBILITY and SEMANTIC — with category→exit-code mapping: exit 0 = valid captures with zero semantic differences (provenance/compatibility differences are reported as comparability limitations only, e.g. a differing `asOf` or source commit), exit 1 = at least one semantic difference, exit 2 = usage/IO/invalid-capture error. Reports flag non-authoritative (dirty-tree) captures. It writes only under `artifacts/` (gitignored) or outside the repository, never overwrites existing files, uses restrictive `0o600` permissions where supported, and resolves real paths to defeat symlink/junction/case-alias escapes. Reports to stdout by default. Node >= 22.6 type stripping is used — no new dependencies, no production code path touched. Automated coverage lives in `src/product/analysis/__tests__/careerFix01CompareUtility.test.ts` (synthetic fixtures only).

```powershell
node --experimental-strip-types scripts/career/compare-baseline-captures.ts <captureA.json> <captureB.json> --out artifacts/career-baseline/compare-report.json
# exit 0 = no semantic differences (comparability limits may be noted);
# exit 1 = semantic differences; exit 2 = usage/IO/invalid-capture error
```

### Baseline comparison worksheet (fill locally, do not commit personal data)

| Captured report observation | Compare in actual local output | Expected status of comparison |
|---|---|---|
| Natal vs final outlook, independent confidence/strength | domain.conclusionData.canonicalCareerFinalSynthesis, productCareer.synthesis, view.conclusion, insights.outlook, report.outlook | Pending; compare fields with PDF, not new hardcoded golden. |
| Condition vs zero modifiers | domain.conclusionData.internalArtifacts.natal.condition, productCareer.profession.patternQualifications, productCareer.qualifications | Pending CF-01. |
| Candidate discovery vs qualification vs missing confidence layer | internalArtifacts.expression / canonicalExpressionAnalysis / careerAvailabilityDiagnosticTrace; C11 confidenceCoverage and reasons | Pending CF-07; inspect continuity vs unavailable rule. |
| Candidate counts, duplicate families, ranking gate, same-expression D10 | domain.conclusionData.careerProfessionAnalysis; counts.profession; internalArtifacts.canonicalD10Analysis | Pending CF-03/04/06/08; record exact gates and D10 per-candidate statuses. |
| MD/AD/PD hierarchy, effects, counts | internalArtifacts.canonicalDashaAnalysis incl hierarchy, diagnosticCodes, periods; productCareer.activation.dasha; counts.dasha | Pending CF-02; compare per-level IDs/timestamps and unresolved status. |
| Scope and stage rows | domain evidence + productCareer.evidence + counts.technicalStages; P4 availability and B01 coverage | Pending CF-05/09. |
| Pathways and events | careerAnalyticalAxes, careerTrajectory, careerEvents, careerOutcomeAnalysis, careerEventTimeline, productCareer.pathwayPotential | Pending CF-10/13/14; inspect source window counts and actual diagnostic codes. |
| Support/challenge and malformed prose | view.evidence, insights.strengths/challenges, report and counts.punctuationOnlyEvidenceIds | Pending CF-11/12/15/16; live visual verify separately. |

Then `npm.cmd run dev`, open Career in browser. Use original fixture locally and a different chart, inspect all tabs / export print. Dev app uses current clock for default as-of, so don't claim exact reproduction of the dated reports from today's screen; the opt-in fixture fixes timestamp. Retain UTC timestamps for comparison. Check accessibility, no remote AI sign-in dependency, and that no new errors appear. Record only sanitized differences, tests status, owner decisions and blocker IDs in PR review. For precise date replay use the test capture rather than changing application time or the engine.

## 7. Implementation sequence and merge criteria

Recommended dependency order stays 01 → 02 → 03 → 04 → 05 → 06 → 07 → 08 → 09 → 10 → 11. B04 counter clarification can precede D10 methodology but do not claim actual D10 fixes until 05. CF-05 and CF-09 contract work should inform 02–08 so new DTOs distinguish scope/counts, then consolidate in 09. C8 must settle qualification authority before C11 confidence or B04 gate changes. Hierarchy 06 precedes outcome/event 08; B05 natal method must remain separate from B02 outcome. First safe fixes are projection/seam corrections, not loosening constraints. Each future PR starts from latest merged main, includes source-specific fixtures and an explicit compatibility review.

Merge gate: source audit documented; test-only code and no runtime changes; owner run focused and full suite + lint/build and private baseline comparison; resolve failures or record blockers accurately. Confirm branch diff and no private artifacts. No new methodology accepted and no findings marked fixed except audit/diagnostic delivery. All test execution, build, UI/PDF re-render, exact reference output reconciliation and owner approvals remain pending. Rollback: revert this PR; no runtime schema/hash/DB migration involved.

## 8. Review hardening delivered in this PR (CAREER-FIX-01 baseline contract)

The characterization baseline was strengthened after review so it can anchor CAREER-FIX-02..11. All changes are test/audit infrastructure only; no production engine, VM, DTO, dependency or private-data change.

| Item | Delivered |
|---|---|
| P1-01 versioned registry | `src/product/analysis/__tests__/careerBaselineExpectations.ts` — keyed by fixture ID + `CAREER_BASELINE_REGISTRY_VERSION` (`career-fix-01-baseline-v1`). Separates `producers` (architectural availability: which canonical artifacts each fixture must emit, including the B04 typed-failure XOR channel) from `baseline` (intentionally changeable C8/C9/C10/C11/B-series semantic projections, occurrence counts and selector spot values). Every recorded value was produced by executing the real `ProductAnalysisService.analyzeRun` locally on this machine (Node v22.20.0, vitest 4.1.11) — no invented numbers. Intentional semantic changes require a new registry version with an audit note. |
| P1-02 vacuous coverage removed | `if (result.c8)`/`if (profession)` guards replaced by fixture-declared producer expectations asserted for every run. B04 result-vs-`professionAnalysisFailure` is asserted as a strict XOR on every fixture, plus a dedicated typed-failure case test. Producer-absent behavior is covered by the fail-closed `characterize` guard test (missing C11/artifacts throws `CAREER-FIX-01 baseline blocked`) and a registry-miss rejection test. No repository fixture currently produces a missing C8/C9/C10 artifact or a B04 engine failure through `analyzeRun`; that gap is documented here rather than simulated with mocks. |
| P1-03 local-only differ | `scripts/career/compare-baseline-captures.ts` — zero-dependency Node script (`node --experimental-strip-types`, Node >= 22.6) diffing two private captures field-by-field across C8/C9/C10/C11/B-series/evidence/presentation with per-section summaries and metadata comparison (source commit SHA, as-of, registry version). `--out` refuses paths inside the repo unless under gitignored `artifacts/`; default output is stdout. Private captures remain outside Git (test writes to OS temp only). |
| P2-01 semantic identity + C11 integrity | Asserts every canonical occurrence resolves a non-null semantic identity (sentinel never leaks), `validateDomainEvidenceRootLinks` is valid, every `c11.evidenceIds` entry resolves in the `identityKey` namespace via `tryResolveC11SemanticIdentity` (occurrence IDs cannot satisfy C11 references), `validateC11References` reports valid with empty `requiredMissing`, and stored `c11ValidationStatus`/`evidenceContinuityReport` agree. |
| P2-02 selector parity | Insights/Detailed/Technical assertions mapped to actual VM fields: outlook provenance and natal-vs-C11 separation, factor gating (every rendered factor traces to a view evidence occurrence, eligibility/neutralCopy contracts, suppression diagnostic reasons), narrowed expression/d10/profession/pathways/dasha/transit/axes/eventTimeline projections, report outlook/promise/development/periods/factors/events/limitations parity including `professionStatus === ranking.status` and deterministic `messageKey` lists, and Technical conclusion counts recomputed over explorer rows plus qualifications passthrough. |
| P2-03 Dasha preconditions | Before any evidence-reference check: exactly one C9 result per MD/AD/PD with unique levels, exactly three unique product periods, bidirectional parity of planet/effect/direction/periodId (with the documented `PRIMARY_DRIVER -> PRIMARY` role mapping), C11-embedded hierarchy parity per level, and exact period-evidence set equality (C9 aggregate occurrence + that level's hierarchy rule rows, both directions). |
| P2-04 determinism | Repeatability now compares the full stable projection: `analysis` (minus nothing volatile — `analysisId` is deterministic from birth+asOf), canonical evidence, C11, C8/C9/C10 artifacts, all B-series domain results, product `career`, `view`, `insights`, `report` and `counts`. No volatile fields were found; documented exclusions remain limited to service envelopes, wall-clock/request IDs and disabled AI payloads. |
| Fixtures | Three existing repository fixtures: `existing-chart-a` (Bokaro), `existing-chart-b` (Varun), `existing-chart-c` (Vaishali — added because it is the only fixture exercising C8 candidates (4× CANDIDATE), B04 candidates (4, all D10 UNAVAILABLE), `productStatus: PARTIAL` and the `C11_DUPLICATE_EXPRESSION_MODE` warning). `CANONICAL_BIRTH_DETAILS` produces byte-identical Career output to Vaishali and was not duplicated. |

### Contracts intentionally NOT asserted (unrepresentable in current VMs — documented, not extended)

- **CF-02 hierarchy reason transport:** C9 `resolutionStatus`/`diagnosticCodes` (e.g., `DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED`) are not carried into product `activation.dasha.periods` or `view.dasha`; the report exposes only `hierarchyStatus` = legacy `currentActivation` vocabulary. The baseline pins the canonical values and the product/view parity that does exist; transporting the precise reason is CAREER-FIX-06 scope.
- **CF-01 modifier/condition presentation:** `view.qualifications` is a pure passthrough of `career.qualifications`, which the current DTO leaves empty because no verified participant/modifier linkage exists. Parity is asserted; emptiness is not treated as correctness.
- **CF-12 punctuation-only explanations:** `counts.punctuationOnlyEvidenceIds` remains diagnostic-only inside `characterize`/capture output — deliberately not pinned as a golden.
- **B04 candidate IDs / C8 expression IDs:** registry stores semantic fields (domain/family/d10Status/basis/ruleId; expressionType/qualificationStatus); the giant occurrence-scoped IDs are still asserted via product↔domain↔view equality invariants, not frozen as goldens.

### Verification status of this hardening

Executed locally by the implementer on this branch: `npx vitest run --config vitest.standard.config.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts` → 10 passed, 1 skipped (private capture), ~10s; `tsc --noEmit` clean; capture-differ smoke-tested against synthetic local captures (exit 1 on injected semantic diffs, correct section grouping). Full `npm test`, `npm run build` and owner UI/PDF verification remain pending per the merge gate. PR stays in draft until owner validation completes.
