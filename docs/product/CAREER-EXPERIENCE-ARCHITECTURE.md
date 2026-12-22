# Career Experience Architecture Audit

Status: P5-00 source audit and implemented P5-01 presentation contract. The implementation adds a product projection and reorganizes existing components; it adds no domain rules or UI components.

## 1. Dependency check and scope

The checked-out `main` contains merge commit `e71e288000a7df779ead2c482e4f40fa5ef6fc9b` (`Merge pull request #117 from bhumanyu/feat/phase4-ui-ai-integration`), and that commit is an ancestor of `main`. Both `src/product/analysis/careerIntegratedInterpretationViewModel.ts` and `src/components/career/CareerIntegratedInterpretationSection.tsx` are tracked on `main`. Therefore P4-07 is merged and `careerIntegratedInterpretationViewModel` exists on `main`. The remote GitHub API lookup returned 404 for the PR and abbreviated commit; the merge conclusion here is verified from the local `main` history and tree, not the API response.

**P5-01 implication:** include the already-merged P4 interpretation in INSIGHTS. It is not `blocked-pending-merge`; P5-01 must consume the existing P4 product projection without recreating its narrative, claims, or validation. Keep P4 explanations subordinate to canonical C11 and its declared limitations.

## 2. Localization source audit

There are no `src/locales` files or `hi*.json` translation bundles. The actual sources are:

| Copy | English | Hindi | Runtime |
|---|---|---|---|
| Static page/UI strings and enum labels | `src/i18n/resources.ts` under `resources.en` | Same file under `resources.hi` | `src/i18n/i18n.ts` registers the `career` and `enums` namespaces; Career components call `useTranslation('career')` and `enumLabel(..., 'enums', ...)`. |
| Shared user-facing classification/explanation copy used by `resolveUserFacingCopy` | `src/product/life-analysis/userFacingInterpretation.ts` (`ENGLISH_USER_FACING_COPY`) | `src/product/life-analysis/userFacingInterpretation.hi.ts` (`HINDI_USER_FACING_COPY`) | `resolveUserFacingCopy(language)` chooses Hindi for `hi`/`hi-*`; all other languages use English. These are typed copy-provider keys/functions, not i18next resource keys. |
| P4 UI labels, availability, section names, and limitation copy | `src/i18n/resources.ts` under `resources.en.career.ui.integratedInterpretation` | Same file under `resources.hi.career.ui.integratedInterpretation` | The component resolves static copy through `t()`. Canonical P4 narrative paragraphs remain source-provided data, not UI literals. |
| Predictive-report UI and outlook prose | `src/i18n/resources.ts` under `resources.en.career.ui.predictiveReport` | Same file under `resources.hi.career.ui.predictiveReport` | Report labels, empty states, disclosures, and six outlook states use `t()`; enums use the bilingual `enums` namespace. Report projection carries canonical values and provenance, not English outlook prose. |

The production pattern for Career-layer static copy is bilingual i18next resources; the Career layer components have no `defaultValue` copy fallback. Project-wide `defaultValue` fallbacks still exist in unrelated routing, profile, and festival UI components, so they remain a pattern elsewhere but are not the Career-layer source of record. The Career localization test checks resource parity, computed key families, and rejects literal JSX copy/defaultValue fallbacks in Career components.

## 3. Three-layer information architecture

Every listed component has one destination. Reuse means the existing component is moved/composed in that layer; no new UI component is proposed. A new **shared product projection** is specified in §4; it is not a UI component.

| Existing section/component | Destination | Disposition | Contract / reason |
|---|---|---|---|
| `CareerHero` | INSIGHTS | Reuse | Chart context, warning count, and evidence-confidence label; keep chart positions as context, not career conclusions. |
| `CareerJourney` | INSIGHTS | Reuse | Navigation/status overview only. Its status is a presentation projection, not a new domain result. |
| `CareerPromiseSection` | INSIGHTS | Reuse | Short natal-promise summary and its separately labelled strength/confidence. |
| `CareerConclusionSection` | INSIGHTS | Reuse | One concise C11-led outcome summary and reasoning-navigation action. Avoid duplicating the same conclusion as equivalent prose elsewhere in INSIGHTS. |
| `CareerIntegratedInterpretationSection` | INSIGHTS | Reuse | Render P4 explanation and localized limitations beneath C11; suppress the P4 overall headline so C11 is the single verdict-level headline. |
| `CareerPredictiveReport` | TECHNICAL_EVIDENCE | Reuse | Its development, periods, event windows, factors, limitations, IDs, and provenance are technical report detail. Its outlook summary is suppressed on this page. |
| `CareerExpressionSection` | DETAILED_ANALYSIS | Reuse | C8 styles, traits, candidate expressions, qualification, and coverage. |
| `CareerProfessionStatusSection` | TECHNICAL_EVIDENCE | Reuse | B04 candidates, rule IDs, stage counts, ranking, missing inputs, and diagnostics remain technical evidence. |
| `CareerPathwayComparisonSection` | TECHNICAL_EVIDENCE | Reuse | B05/B02 candidates, diagnostics, and source references remain technical evidence. |
| `CareerD10Section` | DETAILED_ANALYSIS | Reuse | C10 qualification of an existing natal expression; preserve the chart action. |
| `CareerDashaSection` | DETAILED_ANALYSIS | Reuse | C9 MD/AD/PD periods and period-specific activation/evidence. |
| `CareerTransitSection` | DETAILED_ANALYSIS | Reuse | Existing transit effect/statement as timing context only. |
| `CareerOutcomeQualificationSection` | TECHNICAL_EVIDENCE | Reuse | B02 candidate references, evidence IDs, execution checks, and separately labelled user-reported outcomes. |
| `CareerEventTimelineSection` | TECHNICAL_EVIDENCE | Reuse | B06 generic windows, evidence/rule IDs, diagnostics, and disabled/unvalidated taxonomy. |
| `CareerAnalyticalAxesSection` | TECHNICAL_EVIDENCE | Reuse | B01 independent axes, coverage, confidence, missing sources, and diagnostics; Sustainability remains not assessed. |
| `CareerQualificationsSection` | TECHNICAL_EVIDENCE | Reuse | Source qualifications/modifiers and their severity; not a second overall verdict. |
| `CareerEvidenceSection` | TECHNICAL_EVIDENCE | Reuse | Evidence identity, role, direction, source, rule/provenance, and the existing Reasoning action. |
| `EvidenceConfidencePanel` (also rendered by `CareerPage`) | TECHNICAL_EVIDENCE | Reuse | D01/D03 confidence-completeness and evidence-coverage diagnostics; coverage is not conclusion strength. |

Layer ownership is mutually exclusive for the UI placement of each component. Components rendering technical IDs, rules, diagnostics, or provenance stay in TECHNICAL_EVIDENCE. Insights contains one C11 verdict block, labelled promise context, and subordinate P4 explanation/limitations; the predictive report cannot add a second verdict headline there.

## 4. Source-to-display mapping and status derivation

### 4.1 Visible-fact inventory

`Owner` identifies the canonical producer/contract owner, not the React component. Product paths are the display boundary; no view should call a domain interpreter or calculate astrology.

| Visible fact(s) | Canonical source → ProductAnalysis path | Status meaning kept separate | Owner | Destination |
|---|---|---|---|---|
| Ascendant, Moon/Sun signs, Moon nakshatra | Chart projection → `chart.ascendantSign`, `chart.moonSign`, `chart.sunSign`, `chart.moonNakshatra` | Missing chart value is unavailable context, not negative career evidence. | Chart/product analysis | INSIGHTS (`CareerHero`) |
| Page readiness, career confidence, warning count | Product envelope → `status`, `career.promise.confidence`, `warnings[]` | Product execution/readiness, confidence, and warning count are separate dimensions. | Product analysis / C11 confidence producer | INSIGHTS (`CareerHero`) |
| Journey step names/descriptions and navigation indicator labels | `career.journey.*`, `career.ui.journey.*` in `resources.ts` (`en`/`hi`) | Static navigation copy; indicator is a presentation-only navigation summary, not a source result. | i18n resources + `careerExperienceViewModel` | INSIGHTS (`CareerJourney`) |
| Journey states for expressions, professions, pathways, D10, Dasha, events, axes, evidence | Sources and paths in §4.2 below | Source execution, coverage, and result remain distinct; derived `navigationIndicator` is not a source status. | `selectCareerExperienceViewModel` in `src/product/analysis/careerExperienceViewModel.ts` | INSIGHTS (`CareerJourney`) |
| Promise strength, confidence, headline, statement, dominant manifestations | C4–C8 with C11 where present → `career.promise.{strength,confidence,headline,statement,dominantManifestations}`; C11 → `career.synthesis.{finalStatus,natalDirection,natalStrength,dashaDirection}` | Promise/result, confidence/coverage, and Dasha direction remain separate. | C4–C11 canonical Career pipeline; C11 owns final conclusion | INSIGHTS (`CareerPromiseSection`) |
| C11 final conclusion and evidence tallies | C11 → `career.synthesis.{finalStatus,finalDirection,finalStrength,confidence,headline}`; canonical evidence → `career.evidence[]` | Final status/direction/strength are result fields; confidence is evidence confidence; role and direction are orthogonal. Counts do not constitute a score. | C11 synthesis and canonical evidence mapper | INSIGHTS (`CareerConclusionSection`) |
| P4 headline, summary, section titles/statuses/paragraphs, overall explanation, limitations | P4 projection → `career.integratedInterpretation.{availability,headline,summary,sections,overallExplanation,limitations}`; section facts retain `claimIds` and limitation codes | P4 availability/section status and each source's presence/status are separate from C11 result. Narrative does not create a verdict. | P4 interpretation projection/validator; C11 remains conclusion owner | INSIGHTS (`CareerIntegratedInterpretationSection`) |
| C8 style, leadership, traits, candidate expression/type/qualification, coverage counts | C8 → `career.expression.{analysisStatus,primaryStyle,leadershipPotential,secondaryTraits,candidates,coverageSummary}` | Execution `EXECUTED/ABSENT`; coverage summary/network status; candidate qualification `QUALIFIED/CANDIDATE/UNRESOLVED/NOT_APPLICABLE`; empty candidates are not absence or disqualification. | C8 expression pipeline | DETAILED_ANALYSIS (`CareerExpressionSection`) |
| Profession family, domain, basis, expression/mechanism/pattern refs, D10 qualification, evidence, ranking, stage counts, missing inputs/diagnostics | B04 → `career.profession.{available,status,candidates,ranking,stageCounts,missingInputs,diagnostics}`; C8/C10 inputs remain linked | B04 execution/status, ranking status, candidate counts, D10 qualification, and evidence linkage are not interchangeable. No candidates alone is not a negative conclusion. | B04 profession engine/ranker | TECHNICAL_EVIDENCE (`CareerProfessionStatusSection`) |
| Employment and independent mode status/counts/candidates, timing, qualification, counter-indications, checks, verdict, statement, diagnostics | B05 → `career.pathwayPotential.{status,verdict,employment,independent,otherCareerCandidateCount,confidence,statement,limitations,diagnostics}`; source candidates B02 → `career.outcomeQualification` | B05 status/verdict and each mode's candidate status/count are independent; practical execution, financial readiness, and preference are `NOT_ASSESSED`. | B05 comparison; B02 owns outcome candidates | TECHNICAL_EVIDENCE (`CareerPathwayComparisonSection`) |
| D10 relationship and source statement | C10 → `career.d10.{relationship,statement}` | `UNAVAILABLE` is not conflict or challenge. Relationship values are not a strength scale; D10 only qualifies existing D1 promise. | C10 D10 qualifier | DETAILED_ANALYSIS (`CareerD10Section`) |
| C9 MD/AD/PD planet, dates, role, direction, effect, statement/reason, evidence/tally, assessment/diagnostics | C9 → `career.activation.dasha.{status,currentActivation,currentPressure,periods[]}` | Hierarchy resolution, semantic status/effect, direction, period identity, per-level condition completeness, and evidence tally remain independent. Empty evidence is not `DOES_NOT_ACTIVATE`. | C9 activation/hierarchy | DETAILED_ANALYSIS (`CareerDashaSection`) |
| Transit status, effect, statement | Transit projection → `career.activation.transit.{status,effect,statement}` | Availability is not an effect; transit is timing context, not a rewrite of natal promise or C11 final direction/strength. | Transit producer / C11 timing boundary | DETAILED_ANALYSIS (`CareerTransitSection`) |
| B02 candidate outcome type, candidate qualification, timing, execution conditions, counter-indications; observed type/text/source/date/report ID | B02 → `career.outcomeQualification.{status,candidateOutcomes[],observedOutcomes[],statement}` | Chart-derived candidates and user-reported outcomes are separate records; neither is a success probability or guarantee. | B02 outcome qualification; observed facts are user-reported | TECHNICAL_EVIDENCE (`CareerOutcomeQualificationSection`) |
| B06 generic-window type/status/timing/conditions/limitations/evidence references; observed report IDs; event taxonomy state/gap | B06 → `career.eventTimeline.{status,genericWindows[],eventCandidates[],taxonomy[],observedOutcomeReportIds,diagnostics,statement}` | Generic window is not a specific event prediction; taxonomy `UNVALIDATED`/disabled is not a candidate result. | B06 timeline | TECHNICAL_EVIDENCE (`CareerEventTimelineSection`) |
| Five B01 axes, results, coverage, confidence marker, missing sources, conflicts, rules, method, diagnostics | B01 → `career.analyticalAxes.{promise,activation,sustainability,risk,timing}` | Each axis status/result/coverage/confidence/diagnostics stays independent; Sustainability result is `NOT_ASSESSED` by design. | B01 axes projection | TECHNICAL_EVIDENCE (`CareerAnalyticalAxesSection`) |
| Qualification type, severity, description | Career qualification projection → `career.qualifications[]` | Per-qualification severity is not the conclusion status. | C4–C11 qualification producers | TECHNICAL_EVIDENCE (`CareerQualificationsSection`) |
| Evidence title/explanation, role, direction, source label, rule/source IDs and technical trace | Canonical C4–C11 evidence → `career.evidence[]`; confidence/coverage → `career.confidenceCompleteness` and the evidence-experience projection | Evidence role, direction, source, confidence, coverage, and occurrence/identity IDs are separate. Do not collapse identity and occurrence references. | Canonical evidence mapper; D01/D03 projections | TECHNICAL_EVIDENCE (`CareerEvidenceSection`) |
| Confidence/completeness and coverage summary, missing-source/diagnostic details | D01/D03 projection → `career.confidenceCompleteness` and `selectEvidenceExperience(analysis, 'CAREER', viewModel.confidenceCompleteness)` | Coverage/completeness and confidence are distinct from C11 status/strength; a rendered panel is not proof of complete coverage. | D01 confidence-completeness projection / D03 evidence experience projection | TECHNICAL_EVIDENCE (`EvidenceConfidencePanel`) |
| Predictive report as-of date, C11 outlook status, promise, profession families, periods/current flag, event windows, factors, limitations | Report projection → `asOf`, `career.synthesis`, `career.promise`, `career.profession`, `career.pathwayPotential`, `career.activation.dasha.periods`, `career.eventTimeline`, `career.evidence`, `career.warnings` | Each item carries source layer and canonical product path. `isCurrent` only compares the supplied interval with `asOf`; outlook copy is localized from `finalStatus`, not generated by the projection. | `careerPredictiveReportViewModel` (projection only) | TECHNICAL_EVIDENCE (`CareerPredictiveReport`) |

### 4.2 Existing inline journey-state logic to move

The inline journey predicates were moved from `CareerPage.tsx` into `selectCareerExperienceViewModel` in `src/product/analysis/careerExperienceViewModel.ts`. The projection returns typed `navigationIndicator` values and the three layer definitions; it has no domain side effects. The existing predicates remain unchanged.

| Derived `navigationIndicator` | Existing predicate/source | Preserve as separate inputs |
|---|---|---|
| `professionState` | `career.profession.diagnostics`: `PROFESSION_ANALYSIS_NOT_PROVIDED` → `ABSENT`; `NO_PROFESSION_FAMILY_CANDIDATES_AVAILABLE` → `EXECUTED_NO_CANDIDATES`; `D1_NATAL_PROMISE_NOT_ESTABLISHED` with candidates → `QUALIFICATION_BLOCKED`; ranking `AVAILABLE` plus profession `COMPLETE` → `AVAILABLE`; either ranking/profession `PARTIAL` → `PARTIAL`; otherwise `UNAVAILABLE`. | B04 presence/diagnostics, B04 ranking status, B04 analysis status, candidate count. |
| `pathwayState` | Missing `pathwayPotential` → `ABSENT`; status `AVAILABLE` → `AVAILABLE`; `PARTIAL` or `UNRESOLVED` → `PARTIAL`; otherwise `UNAVAILABLE`. | B05 presence/status/verdict and per-mode candidate results. |
| `eventState` | Missing timeline → `ABSENT`; diagnostic `NO_P2_09B_SOURCE_WINDOWS_AVAILABLE` → `EXECUTED_NO_CANDIDATES`; no generic windows plus `UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED` → `QUALIFICATION_BLOCKED`; `GENERIC_WINDOWS_ONLY` plus windows → `AVAILABLE`; `PARTIAL` → `PARTIAL`; otherwise `UNAVAILABLE`. | B06 presence/status/diagnostics/windows; do not conflate absent, no candidates, and qualification suppression. |
| `axesState` | Missing axes → `ABSENT`; tests only Promise/Activation/Risk/Timing (Sustainability is intentionally excluded); all `AVAILABLE` → `AVAILABLE`; all `BLOCKED` → `QUALIFICATION_BLOCKED`; any `AVAILABLE` or `PARTIAL` → `PARTIAL`; otherwise `UNAVAILABLE`. | Individual B01 axis statuses, each axis result, coverage, confidence and Sustainability's explicit `NOT_ASSESSED`. |
| `expressionState` | `analysisStatus === EXECUTED` and zero candidates → `EXECUTED_NO_CANDIDATES`; no style/leadership/traits/candidates → `ABSENT`; non-empty candidates all `NOT_APPLICABLE` → `NOT_ASSESSED`; candidates with no `QUALIFIED` → `QUALIFICATION_BLOCKED`; any candidate not qualified → `PARTIAL`; otherwise `AVAILABLE`. | C8 execution, C8 coverage, candidate count, and each candidate qualification. |
| D10 and Dasha journey state | D10 `UNAVAILABLE` → `UNAVAILABLE`, `PARTIALLY_CONFIRMS` → `PARTIAL`, otherwise `AVAILABLE`. In particular, `CONFLICTS` currently maps to `AVAILABLE`; this is a known lossy navigation indicator retained unchanged, not a source result. Treat indicator semantics as a follow-up presentation decision. C9 Dasha `AVAILABLE`/`PARTIAL` map directly, all other statuses map `UNAVAILABLE`. | Preserve the underlying C10 relationship and C9 status/effect; the typed `navigationIndicator` is not a replacement for either source value. |
| Overview, Promise, and evidence journey state | Overview and Promise are hard-coded `AVAILABLE`; evidence is `AVAILABLE` when an evidence-experience projection object exists, otherwise `UNAVAILABLE`. | Preserved from the page. Evidence-projection presence is not evidence completeness; the tile does not claim complete evidence coverage. |

The projection exposes navigation-only values, not a cross-domain canonical source status enum. `CareerPage` memoizes product projections on the analysis/language inputs; selecting a layer updates page-local React state and does not recalculate or rerun domain analysis.

## 5. Status and copy contract

No unified status enum is valid across these producers. A presentation state may summarize navigation only; retain the exact source field(s) alongside it.

| Source | Source-owned status/result vocabulary relevant to display |
|---|---|
| C4–C7 natal promise/foundation | Product boundary is `career.promise.status` (`ConclusionStatus | string`: `STRONGLY_SUPPORTED`, `SUPPORTED`, `MIXED`, `CHALLENGED`, `LIMITED`, `UNAVAILABLE`), plus separate strength/confidence/headline/statement/manifestations and canonical evidence. C4 structural direction is `SUPPORT`, `CHALLENGE`, `MIXED`, `NEUTRAL`, or `UNAVAILABLE`; C5–C7 are not separate execution-status fields in `ProductAnalysis`. Preserve each available source record/evidence classification; do not synthesize missing per-layer statuses. These product `ConclusionStatus` values are not the C11 `CareerFinalStatus` enum. |
| C8 expression | Canonical coverage/status: `COMPLETE`, `PARTIAL`, `INSUFFICIENT_DATA`; product execution: `EXECUTED`, `ABSENT`; candidates: `QUALIFIED`, `CANDIDATE`, `UNRESOLVED`, `NOT_APPLICABLE`; coverage network result: `RESOLVED`, `MISSING`, `INCOMPLETE`, `NOT_REQUIRED`. |
| C9 Dasha | Product status is `ProductAvailability`: `AVAILABLE`, `UNAVAILABLE`, `CONDITIONAL`, `PARTIAL`. Semantic status: `SUPPORTIVE`, `CHALLENGING`, `NEUTRAL`, `MIXED`, `PARTIAL`, `UNAVAILABLE`, `INSUFFICIENT`; effect: `ACTIVATES`, `PARTIALLY_ACTIVATES`, `CHALLENGES`, `DOES_NOT_ACTIVATE`, `UNKNOWN`, `INSUFFICIENT_DATA`; hierarchy resolution: `RESOLVED`, `UNKNOWN`, `NOT_ASSESSED`, `INSUFFICIENT_DATA`, `UNAVAILABLE`, `BLOCKED`; per-level condition completeness: `FULL`, `PARTIAL`, `UNAVAILABLE`. These fields cannot substitute for one another. |
| C10 D10 | Canonical availability: `AVAILABLE`, `UNAVAILABLE`; canonical relationship: `REINFORCES`, `QUALIFIES`, `MODIFIES`, `CONFLICTS`, `PRESERVES`, `UNAVAILABLE`; ProductAnalysis display relationship: `CONFIRMS`, `PARTIALLY_CONFIRMS`, `MODIFIES`, `CONFLICTS`, `UNAVAILABLE`. Keep availability/effect/relationship separate. |
| C11 final synthesis | `finalStatus`: `SUPPORTED`, `CONDITIONALLY_SUPPORTED`, `MIXED`, `CHALLENGED`, `INSUFFICIENT_DATA`; direction, strength, confidence (`HIGH`/`MEDIUM`/`LOW`), timing status, and confidence coverage (`COMPLETE`/`PARTIAL`/`INSUFFICIENT`, with separate coverage quality) are distinct. C11's canonical status type has **five** values, not six. The sixth outlook presentation state is **no canonical C11 conclusion supplied** (no `finalStatus`); it is a missing-result fallback, not a new C11 enum. `STRONGLY_SUPPORTED` exists in generic copy/legacy conclusion vocabularies but is not a `CareerFinalStatus`. |
| B01 axes | Per-axis status: `AVAILABLE`, `PARTIAL`, `UNAVAILABLE`, `INSUFFICIENT`, `BLOCKED`, `NOT_APPLICABLE`; coverage: `COMPLETE`, `PARTIAL`, `INSUFFICIENT`; confidence: `NOT_ASSESSED`. Sustainability's result is explicitly `NOT_ASSESSED`. |
| B02 outcome qualification | `CANDIDATES_AVAILABLE`, `CONDITIONAL`, `PARTIAL`, `UNRESOLVED`, `INSUFFICIENT`; each candidate is a `CANDIDATE` with `SUPPORTED_CANDIDATE` or `CONDITIONALLY_SUPPORTED_CANDIDATE`. `observedOutcomes` are user-reported facts, not chart-derived candidates. |
| B03 D1/D10 hierarchy | Acceptance/qualification boundary, not a separate `ProductAnalysis` status enum. Display the owning C8/C10 candidate qualification and D10 relationship; D10 cannot create a D1 promise. |
| B04 professions | Analysis: `COMPLETE`, `PARTIAL`, `INSUFFICIENT_DATA`; ranking: `AVAILABLE`, `PARTIAL`, `UNAVAILABLE`; D10 candidate qualification/status remains its own field. `available`, stage counts, missing inputs, and diagnostics do not collapse into ranking status. |
| B05 pathways | Status: `AVAILABLE`, `PARTIAL`, `UNAVAILABLE`, `UNRESOLVED`, `INSUFFICIENT_DATA`; verdict: `DUAL_POTENTIAL`, `CONDITIONAL_DUAL_POTENTIAL`, `EMPLOYMENT_POTENTIAL_IDENTIFIED`, `INDEPENDENT_POTENTIAL_IDENTIFIED`, `NO_MODE_CANDIDATE`, `UNRESOLVED`, `INSUFFICIENT_DATA`; mode status: `SUPPORTED_CANDIDATE`, `CONDITIONAL_CANDIDATE`, `NOT_IDENTIFIED`. Assessment fields are `NOT_ASSESSED`. |
| B06 timeline | Status: `GENERIC_WINDOWS_ONLY`, `PARTIAL`, `UNAVAILABLE`; generic window result is `GENERIC_CANDIDATE_WINDOW`; event taxonomy validation is `UNVALIDATED` and release-disabled. |
| P4 integrated interpretation | Availability/section status: `AVAILABLE`, `PARTIAL`, `UNAVAILABLE`, `INSUFFICIENT`; claim status: `ESTABLISHED`, `PARTIAL`, `UNAVAILABLE`, `INSUFFICIENT`. Source presence booleans and source-native source status remain separate. `null` source status means absent or not exposed by that source (transit has no separate status in this projection). Claims/limitations explain validated results; they are not new conclusions. |

### 5.1 Required neutral wording

The keys below are under the `career` namespace in `resources.ts`, with matching English and Hindi values, unless identified as a proposed missing key. Do not use “no candidates”, “unavailable”, or “inconclusive” interchangeably.

| Case/source condition | English key and current wording | Hindi key and current wording | Contract |
|---|---|---|---|
| C8 executed, zero expression candidates | `career.ui.expression.executedNoCandidatesMessage`: “No canonical career expression candidates are available for this profile.” | Same key: “इस प्रोफ़ाइल के लिए कोई प्रामाणिक करियर अभिव्यक्ति उम्मीदवार उपलब्ध नहीं हैं।” | Pair with `executedNoCandidatesTitle` and `executedNoCandidatesDescription`; do not render the absent-analysis copy. |
| C10 D10 relationship unavailable | `career.ui.d10.unavailable`: “Dasamsa (D10) divisional relationship data is unavailable for this calculation.” | Same key: “इस गणना के लिए दशमांश (D10) विभागीय संबंध डेटा उपलब्ध नहीं है।” | State unavailable neutrally; do not convert it into `CONFLICTS`/challenge or use D10 to infer promise. |
| B05 `NO_MODE_CANDIDATE` | `career.ui.predictiveReport.noPathwayCandidates`: “The current B02 output does not establish an employment/service or independent/business candidate. The comparison is therefore inconclusive; neither pathway is classified as unsuitable.” | Same key: “वर्तमान B02 परिणाम नौकरी/सेवा या स्वतंत्र/व्यवसाय उम्मीदवार स्थापित नहीं करता। तुलना अनिर्णीत है; किसी भी मार्ग को अनुपयुक्त वर्गीकृत नहीं किया गया है।” | The report selects this bilingual neutral sentence for `NO_MODE_CANDIDATE`; it does not infer unsuitability. Per-mode copy remains under `career.ui.pathways.noCandidate`. |

### 5.2 Six outlook display states and bilingual key contract

Use source-owned C11 `finalStatus` to select the five C11 states; a missing conclusion is the sixth UI state. This table defines copy lookup, not new inference. The predictive report resolves these keys with `t()` from `resources.ts`; all six labels and statements have English/Hindi entries.

| State | Resource key | English label | Hindi label |
|---|---|---|---|
| `SUPPORTED` | `career.ui.predictiveReport.outlook.{headline,statement}.SUPPORTED` | “Supportive career outlook” | “करियर के अनुकूल संकेत” |
| `CONDITIONALLY_SUPPORTED` | `career.ui.predictiveReport.outlook.{headline,statement}.CONDITIONALLY_SUPPORTED` | “Conditionally supportive career outlook” | “शर्तों के साथ करियर के अनुकूल संकेत” |
| `MIXED` | `career.ui.predictiveReport.outlook.{headline,statement}.MIXED` | “Mixed career outlook” | “करियर के मिश्रित संकेत” |
| `CHALLENGED` | `career.ui.predictiveReport.outlook.{headline,statement}.CHALLENGED` | “Challenging career indications” | “करियर में चुनौतीपूर्ण संकेत” |
| `INSUFFICIENT_DATA` | `career.ui.predictiveReport.outlook.{headline,statement}.INSUFFICIENT_DATA` | “Career outlook not established” | “करियर दृष्टिकोण स्थापित नहीं” |
| No C11 conclusion (`finalStatus` absent) | `career.ui.predictiveReport.outlook.{headline,statement}.NO_CANONICAL_CONCLUSION` | “Career outlook not established” | “करियर दृष्टिकोण स्थापित नहीं” |

The report selector carries source-owned `finalStatus` and C11 source text/provenance for the technical disclosure; it does not construct English headline/body copy. The report component maps only a missing `finalStatus` to the sixth display-copy key. It does not infer prose from `finalDirection`/`finalStrength`, reinterpret statuses, or emit `STRONGLY_SUPPORTED` as a C11 value. `CareerPage` suppresses this report summary, leaving C11 in `CareerConclusionSection` as the only Insights verdict-level headline.

## 6. Navigation, responsive layout, accessibility

- `CareerPage` owns selected-layer state with exactly `INSIGHTS`, `DETAILED_ANALYSIS`, and `TECHNICAL_EVIDENCE`; it defaults to `INSIGHTS`. Layer changes only update page-local state and do not call the analysis controller, domain interpreter, engine, or recalculation path.
- Journey section IDs are preserved. A cross-layer Journey link activates its owning layer, then scrolls to and focuses the revealed target. Tests assert the layer selection, scroll call, and focus outside any hidden panel.
- Preserve `CareerD10Section`'s `onNavigate('divisional', { varga: 'D10' })` behavior and both existing Reasoning actions (`onNavigate('reasoning')`).
- Use an accessible tab pattern (named `tablist`, three labelled tabs, `aria-selected`, `aria-controls`, associated `tabpanel`, visible focus, and arrow/Home/End keyboard operation). A Journey-driven layer change moves focus to the revealed section; manual tab selection keeps focus on the selected tab. Keep text labels; do not use icons/color alone to convey selected or status state.
- At narrow widths, controls must wrap or stack without horizontal page overflow; content is one column and tables/trace identifiers must wrap or use bounded overflow. At wider widths, retain the current responsive grids. Preserve adequate spacing and target size for touch.
- Keep stable heading hierarchy and unique IDs; use polite status announcements only for state changes that need announcing. `aria-hidden` decorative icons remain hidden from assistive technology.
- Layer labels and accessible labels are bilingual in `resources.ts`; the projection carries keys, not localized strings or canonical enum changes.

## 7. Shared P5-05 cross-layer acceptance fixtures

Use existing canonical factories as the shared basis; fixtures assert preservation and consistent destination/copy across layers, not astrological validity. Reuse `src/product/analysis/__tests__/testHelpers.ts` (`createProductAnalysis`) for ProductAnalysis scenarios and `src/test/fixtures/careerGoldenBaseline.ts` (`GOLDEN_C11_BASELINE`) for canonical C11 regression data.

| Shared fixture/scenario | Expected cross-layer assertions |
|---|---|
| Complete canonical career (golden C11 baseline + ProductAnalysis) | C11 status/direction/strength/confidence are sourced unchanged; only the INSIGHTS conclusion is primary; detailed/technical views link to the same `career.evidence` identities and source paths. |
| C8 executed-empty vs C8 absent | Distinct execution and result; `EXECUTED_NO_CANDIDATES` is not `ABSENT`, `UNAVAILABLE`, or negative promise; English/Hindi neutral copy keys resolve. |
| C10 D10 unavailable | `career.d10.relationship === UNAVAILABLE` stays unavailable in detail, journey state is only a presentation summary, and no layer changes natal promise/C11. |
| B02 empty candidates + B05 `NO_MODE_CANDIDATE` | B05 is inconclusive, not unsuitable; B04 profession families remain independent; practical execution/financial readiness/preference remain `NOT_ASSESSED`; paired copy is used. |
| C9 unresolved/unknown hierarchy with explicit MD/AD/PD `DOES_NOT_ACTIVATE` periods | Preserve hierarchy-level status and each period effect independently; no absent evidence becomes non-activation; all supplied periods/dates/evidence remain visible. |
| Partial B01 coverage with Sustainability `NOT_ASSESSED` | Axis-level statuses/coverage stay distinct; Journey summary does not mark all axes as complete or assess Sustainability. |
| B02 candidate outcomes plus separate user-reported observed outcomes | Candidate and observed collections never merge; no guarantee, probability, or event claim is introduced. |
| B06 no qualified generic windows / disabled taxonomy | Distinguish absent timeline, executed-with-no-windows, and qualification-suppressed windows; no event-specific claim is inferred. |
| P4 interpretation with partial C8/C9/C10/transit inputs and limitations | P4 explanation/availability/source-presence/claim references remain unchanged; it cannot override C11; limitations point to their owning source. |
| English and Hindi resource pair for each scenario | Same source state and canonical values in both languages; all rendered static copy is localized; identifiers/provenance remain canonical and untranslated. |

The current acceptance coverage is split across `src/product/analysis/__tests__/careerExperienceViewModel.test.ts`, `src/pages/__tests__/CareerPage.test.tsx`, `src/components/career/CareerIntegratedInterpretationSection.test.tsx`, and `src/i18n/translationParity.test.ts`. It covers source-enum navigation projections (including lossy D10 `CONFLICTS`), one C11 verdict headline, P4 subordination/limitations, cross-layer switch/scroll/focus, no projection recalculation on tab changes, keyboard tabs, D10/Reasoning actions, and bilingual static-copy/resource parity. P5-05 should drive shared fixtures through each eligible layer and add narrow-viewport/browser accessibility checks while asserting source path, semantic status dimensions, owner, and exactly one destination for every rendered fact.

## 8. Explicit non-goals

This specification introduces no astrological, status-normalization, scoring, ranking, timing, event, probability, or recommendation rules. It changes no C4–C11/B01–B06/P4 contract and adds no UI components. Existing unavailable, insufficient, partial, absent, unknown, no-candidate, not-assessed, and qualification-blocked meanings remain source-owned and distinct.
