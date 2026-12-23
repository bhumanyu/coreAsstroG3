# Phase 5B — Career experience remediation audit

Status: **PARTIAL / acceptance blocked**. Branch based on main. Read-only domain audit; no production changes. This supplements [the existing Phase 5 architecture audit](CAREER-EXPERIENCE-ARCHITECTURE.md), especially its exhaustive component-level inventory in §4.1 and status vocabulary in §5. The existing inventory is not a substitute for verifying individual component bindings.

Follow-up (same branch series): F-02/F-03/F-04 projection contracts were implemented in `src/product/analysis/careerViewModel.ts` with regression tests under `src/product/analysis/__tests__/`; the C-03/date investigation was reproduced against the canonical chart (see below); the shared fixture scaffold was expanded to twelve typed scenarios. No domain/engine/Dasha implementation or UI date was changed.

## Projection verification

Source paths below are relative to src/product/analysis unless otherwise specified. DTO root is ProductAnalysis; C means canonical producer, B means downstream qualification. Findings are verified against the four selector bodies, not every JSX binding. Display destinations follow the existing architecture inventory and remain pending component-level verification.

| Layer / field group | Source → DTO | Adapter / displayed value | Fallback or loss |
|---|---|---|---|
| Insights chart signs/nakshatra | chart calculation → chart | careerViewModel hero copies ascendantSign, moonSign, sunSign, moonNakshatra | no selector fallback |
| Insights readiness/warnings/confidence | envelope status/warnings; career.promise.confidence | hero copies each | no selector fallback |
| Insights promise strength/confidence/manifestations | C4–C8 → career.promise | direct strength/confidence, dominantManifestations | empty manifestations |
| Insights promise headline/statement | C11 synthesis + promise | buildUserFacingAssessment; outcome, foundation, dasha support, confidence labels | finalStatus falls back to promise.status; natalStrength to promise.strength; legacy token headline becomes notAssessed |
| Insights conclusion | C11 → career.synthesis | assessment summary; headline; integratedSynthesisAvailable; confidenceSource/headlineSource provenance | headline falls back to promise; availability is any of seven synthesis fields, not completeness; confidence prefers synthesis.confidence, falls back to labelled promise.confidence |
| Insights counts | canonical evidence → career.evidence | first record per id, then count PRIMARY, SUPPORT, CHALLENGE independently | empty array; counts are identity-view counts, not guaranteed occurrence counts |
| Insights P4 | integrated interpretation → career.integratedInterpretation | projectCareerIntegratedInterpretation copies availability, narrative headline/summary/overallExplanation, section id/title/status/headline/paragraphs/claimIds/limitationCodes | absent source returns undefined; no invented narrative |
| Insights journey | careerViewModel + evidence experience | careerExperienceViewModel navigationIndicator | overview/promise hard-coded AVAILABLE; navigation is not canonical assessment |
| Detailed expressions | C8 → career.expression | primaryStyle, leadershipPotential, traits, candidate id/type/qualificationStatus, coverageSummary | EXECUTED with zero candidates → EXECUTED_NO_CANDIDATES; otherwise presence of content → AVAILABLE, else ABSENT; empty traits/candidates |
| Detailed D10 | C10 → career.d10 | relationship and statement copied | availability/effect/direction not separately exposed by this adapter |
| Detailed Dasha | C9 → career.activation.dasha | status/currentActivation/currentPressure; sorted MD/AD/PD; planet/role/direction/effect/statement/start/end; conditionAssessment, afflictionAssessed, expressionAnalysisStatus, diagnostics, evidenceTally, reason/reasonText | empty periods/IDs; unresolved evidence IDs omitted from resolved list but raw IDs retained; first matching period for each level |
| Detailed transit | transit → career.activation.transit | status/effect/statement copied | none in selector |
| Detailed professions | B04 → career.profession | available/status/statusCopy, candidates family/domain/basis/expressionTypes/mechanismTypes/D10 status and qualification, ranking | absent → INSUFFICIENT_DATA, ranking UNAVAILABLE, NOT_PROVIDED, diagnostic, empty candidates |
| Detailed B01/B02/B05/B06 | career.analyticalAxes/outcomeQualification/pathwayPotential/eventTimeline | direct passthrough, including per-axis results, observed vs candidate outcomes, pathway modes, generic windows | undefined when absent; timeline diagnostics [] |
| Detailed report outlook (suppressed per architecture) | C11 synthesis | predictive report finalStatus/direction/strength, conclusion text, confidence/provenance | missing finalStatus omitted; confidence falls back to conclusion confidence |
| Detailed report promise | careerViewModel promise | headline/statement/strength/confidence/manifestations; provenance based on synthesis contribution | optional text omitted |
| Detailed report development | B04 candidates/ranking, B05 pathway | one row per candidate, family/basis/D10 status; professionStatus is ranking status; pathway status/verdict/statement | missing pathway omitted; repeated family retained |
| Detailed report periods | C9 projected periods, envelope asOf | raw dates, direction/effect/role, derived activation and isCurrent, evidence IDs | hierarchyStatus defaults UNKNOWN; missing dates not current; synthetic row id uses UNKNOWN/index if missing |
| Detailed report windows | B06 genericWindows | type/status/qualificationBasis/specificEventInference/limitations; dates only for DASHA_PERIOD_WINDOW | missing timeline UNAVAILABLE and [] |
| Detailed report factors/limitations | projected evidence and warnings | SUPPORT/CHALLENGE subsets, explanation, source, role, provenance; buildLimitations | other directions excluded from these subsets; missing source UNAVAILABLE |
| Technical qualifications | career.qualifications | type/severity/description | [] |
| Technical evidence | career.evidence | first record per id, buildUserFacingEvidence; evidence lookup by id | duplicate ids suppressed; verify occurrence/identity contract before using counts |
| Technical confidence | D01/D03 | selectUnifiedConfidenceProjection and evidence experience | downstream selector/component verification pending |
| Technical profession | B04 | candidateId, patternIds, occurrenceIds, semantic/root keys, evidence linkage/source/rule IDs, stageCounts, missingInputs, diagnostics, patternQualifications, ranking | absent fallback as above; diagnostics [] |
| Technical B01/B02/B05/B06 | same DTOs as findings | passthrough; technical IDs/rules/diagnostics retained | component split verification pending |
| Technical report | predictive report | period/window/candidate IDs, rule IDs, provenance paths, evidence IDs | factor source found by first matching id |
| P4 trace | P4 claims/limitations/diagnostics | claim id/kind/status/statementCode, canonical refs, source assessments, identity/occurrence/relationship IDs and counts, limitation codes; sourcePresent and sourceStatus | sourceStatus.c11 is confidence coverage, c8 status, c9 resolutionStatus, c10 availability, transit null; absence null |

## Contradiction matrix

Numbering follows the eight pairs in the request; date integrity is separately tracked as C-03/date per request.

| ID | Dimensions | Projection finding | Disposition |
|---|---|---|---|
| C-01 | C11 availability vs P4 completeness | P4 keeps availability and sourcePresent separate; sourceStatus.c11 is coverage, not final status. careerViewModel uses any synthesis field for integratedSynthesisAvailable. | Preserve; label coverage accurately; test partial C11 and P4 independently. |
| C-02 | C4 structural strength vs natal completeness | promise strength direct; assessment uses synthesis natal strength separately; no C4 completeness field in this selector. | Gap: verify technical source exposure; do not infer completeness from strength. |
| C-03 | C10 availability vs qualification direction | P4 preserves availability; main D10 VM only relationship/statement; journey maps all available relationships to ASSESSED. | Intentional navigation compression; detailed availability/direction/effect visibility requires verification. |
| C-04 | C8 candidates vs qualification | candidate qualificationStatus retained; journey distinguishes absent, executed-empty, not assessed, blocked, partial, available. | Preserve; VM AVAILABLE means content exists, not qualified. |
| C-05 | B04 candidates vs ranking | separate candidates/ranking in main VM; report professionStatus is ranking.status and rows are candidates. | Preserve data; ensure labels do not imply ranked or unique families. |
| C-06 | per-period vs aggregate C9 | periods and currentActivation separate; report UNKNOWN fallback and derived per-period activation. | Preserve; report hierarchyStatus accepts legacy timing vocabulary, not necessarily canonical resolution; verify labels. |
| C-07 | B01 timing vs B06 windows | axes and eventTimeline independently passed through. | Preserve; no B01 window promotion. |
| C-08 | occurrence vs identity dedup | main VM first-wins Map keyed by id; P4 retains occurrenceIds and identity keys independently; report factors use deduped VM. | Projection risk: conflicting same-id occurrences may be hidden. Verify DTO id semantics; never dedup by description. |

Additional projection defects/risks to test: conclusion confidence is promise.confidence while report outlook prefers synthesis.confidence; promise headline can repeat final outcome; overview/promise journey always AVAILABLE even with missing assessment. These are selector observations, not proof that current rendered output is wrong.

## Evidence identity contract (F-02)

Verified against `src/product/analysis/productAnalysisTypes.ts`, `productAnalysisMapper.ts` (`mapEvidenceItems`), `src/product/life-analysis/lifeAnalysisWhy.ts`, `evidencePresentation.ts`, `careerViewModel.ts`, and the domain contract in `src/domain/reasoning/canonicalEvidenceIdentity.contract.test.ts`.

| Term | Contract at the ProductAnalysis boundary |
|---|---|
| Evidence identity | The canonical semantic identity of a fact, derived in the domain layer as `identityKey` (provenance/ruleId + subject/object keys). It is NOT carried on `ProductEvidence`; it survives only inside P4 `evidenceIdentityKeys` and profession `semanticIdentityKeys`/`rootIdentityKeys`. |
| Occurrence identity | A single emission of an evidence fact by a producer. At the DTO boundary this is `ProductEvidence.id`, projected verbatim from `DomainEvidence.id` via `mapEvidenceItems`. Distinct occurrences have distinct ids. |
| Evidence ID (`ProductEvidence.id`) | Source-record identity = occurrence-level id. It is a projection key, not a semantic identity key: two DTO records sharing `id` are the same source record projected twice. |
| Source record identity | `DomainEvidence.id` upstream; `derivedFromIds` carries upstream/provenance record ids for traceability. |
| Rule ID | `ProductEvidence.ruleId` identifies the producing rule; identical `id`s with different `ruleId`s indicate a producer contract violation. |
| Classification | `direction` (SUPPORT/CHALLENGE/NEUTRAL/MIXED/UNAVAILABLE) and `role` (PRIMARY/SUPPORTING/CHALLENGING/MODIFIER/REFINEMENT/CONFLICTING/NEUTRAL) are orthogonal axes; neither participates in dedup keying. |
| Dedup behavior | `selectCareerViewModel` and `selectAllEvidence` dedup first-wins by `id`. Same-id records are suppressed as duplicate projections of one source record; distinct ids are always preserved. Counts (`primaryEvidenceCount`/`supportingEvidenceCount`/`challengingEvidenceCount`) are computed over the deduplicated projection, not raw input. Producers must emit each source record once; the DTO does not carry occurrence counts. |

Regression coverage: `src/product/analysis/__tests__/evidenceIdentityContract.test.ts` asserts suppression for same-id/different-direction records, preservation for identity-distinct records, first-wins ordering, field pass-through, and cross-domain `selectAllEvidence` dedup.

**F-02A follow-up (producer identity validation):** `selectCareerViewModel` now runs a pre-dedup validation pass (`collectCareerEvidenceIdentityDiagnostics`) over the raw `career.evidence` input, grouped by `id`. Same-id records that disagree on the producer-identity fields `ruleId`/`direction`/`role` emit `CAREER_EVIDENCE_IDENTITY_CONFLICT` on `CareerViewModel.evidenceDiagnostics` (once per conflicting id group) — a producer contract violation — while first-wins suppression still applies unchanged. Diagnostics are structured (`CareerEvidenceDiagnostic`): each carries `code`, the conflicting `evidenceId`, and `conflictingFields`, the exact identity fields on which the non-surviving records disagree with the surviving first record. Same-id records that agree on all identity fields are valid duplicate projections and are suppressed silently; `derivedFromIds` is upstream provenance, not identity, so it does not participate in the conflict check. The diagnostic is scoped to `career.evidence`; cross-domain `selectAllEvidence` dedup parity is unchanged. Coverage: `evidenceIdentityContract.test.ts` (identical-field duplicates, conflicting-ruleId duplicates, same-id different `derivedFromIds`, per-group diagnostic `evidenceId`/`conflictingFields`, cross-domain parity).

**Producer-side contract note (F-02A):** `CAREER_EVIDENCE_IDENTITY_CONFLICT` means the surviving first record is itself a projection of invalid producer data — the producer emitted conflicting identity fields for one source record, so even the dedup survivor is not validated evidence and must not be treated as authoritative. Technical Evidence surfaces must render the diagnostic alongside the affected record (keyed by `evidenceId`) so the conflict is visible where the record is inspected; Insights surfaces may rely on the diagnostic existing without displaying it. Producers must fix the upstream emission; consumers must not repair or reinterpret the conflicting fields.

## Confidence semantics (F-03)

Four distinct confidence signals exist and are never interchangeable:

1. **Natal promise confidence** — `career.promise.confidence` (C4–C8 natal promise layer). Surfaced only in natal-promise contexts: `CareerViewModel.promise.confidence`, `hero.confidence`.
2. **C11 integrated confidence** — `career.synthesis.confidence` (final synthesis verdict confidence, `CareerFinalConfidence`: HIGH/MEDIUM/LOW). `CareerConclusionViewModel.confidence` now uses it whenever present, and records provenance in `confidenceSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE'`. `promise.confidence` is used only when no C11 confidence exists, and is then explicitly labelled `'NATAL_PROMISE'` — the two are never silently substituted. `CareerPromiseProduct.confidence` is a **required** DTO field, so conclusion confidence is always derivable and there is no `'NONE'`/unavailable state; the labelled natal-promise fallback is the only non-C11 path (asserted in `careerConfidenceAndStates.test.ts`).

**F-03B follow-up (headline provenance):** `CareerConclusionViewModel.headlineSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE'` records which source supplied `conclusion.headline` (`career.synthesis.headline` vs the `career.promise.headline` fallback), independently of `confidenceSource` — a synthesis can supply confidence while the headline still falls back to the natal promise. Contract note: a `'NATAL_PROMISE'`-sourced headline is a natal indication, not the integrated C11 verdict; the five-section Insights UI must not render it as the integrated verdict and must gate on `integratedSynthesisAvailable`/`headlineSource` before treating `headline` as the C11 outcome. Coverage: `careerConfidenceAndStates.test.ts` "F-03B headline provenance".
3. **Evidence coverage** — `CareerViewModel.confidenceCompleteness` (D01 `ProductUnifiedConfidenceProjection`): layer availability coverage (`COMPLETE`/`PARTIAL`/`INSUFFICIENT`/`UNAVAILABLE`/`BLOCKED`/`NOT_APPLICABLE`), not a confidence verdict.
4. **P4 completeness** — `CareerViewModel.integratedInterpretation` (`availability`, `sourceStatus`, `sourcePresent`): whether the P4 narrative can explain and which canonical sources it saw. Not a confidence score.

Regression coverage: `src/product/analysis/__tests__/careerConfidenceAndStates.test.ts` asserts C11-vs-promise separation, the labelled natal fallback, and that natal-promise surfaces never report synthesis confidence.

## C11/P4 four-state projection (F-04)

`CareerViewModel.interpretationStates` exposes four independent booleans derived only from canonical DTO fields — no new inference:

| State | Derivation |
|---|---|
| `verdictExists` | `career.synthesis.finalStatus` present (C11 verdict). |
| `coverageComplete` | C11 confidence coverage `COMPLETE`: `confidenceMetadata.career.coverage` when `metadataSource === 'DOMAIN_CANONICAL'`, else P4 `sourceStatus.c11 === 'COMPLETE'` (P4's c11 status is coverage, not a verdict). |
| `p4Explainable` | `integratedInterpretation.availability === 'AVAILABLE'`. |
| `p4SourcesSufficient` | P4 `sourcePresent` true for all five canonical sources (C11, C8, C9, C10, transit). |

All 2^4 meaningful combinations are exercised in `careerConfidenceAndStates.test.ts`; a missing P4 projection yields `p4Explainable=false`, `p4SourcesSufficient=false` and never fabricates states.

## D10 DTO gap (F-05)

`D10ProductResult` (`productAnalysisTypes.ts`) carries only `relationship` (`CONFIRMS`/`PARTIALLY_CONFIRMS`/`MODIFIES`/`CONFLICTS`/`UNAVAILABLE`) and an optional `statement`. It has **no** `direction`, `effect`, or `strength` fields, so the `C10_CHALLENGING` fixture cannot populate them and the view model cannot expose them — this is a DTO gap, not a projection loss. Per contract, the fields are not manufactured in fixtures or the view model; exposing C10 direction/effect/strength requires a domain/DTO change owned by the C10 producer. `CareerD10ViewModel` continues to surface `relationship`/`statement` verbatim.

## Patch DSL contract note

`Phase5bPatch.EMPTY` applies to **array fields only**: it produces `[]` ("the stage executed and produced an empty collection"). On a non-array field — or a missing target — it behaves as `ABSENT` (the field is removed), because "empty" is meaningless for scalars/objects; use `SET` with an explicit value when a non-array field must be present. Documented on `Phase5bPatch`/`empty()` in `careerPhase5bFixture.ts` and asserted in `careerPhase5bScenarios.test.ts`.

## C-03/date — domain-integrity escalation

Existing src/test/fixtures/careerGoldenBaseline.ts records Jupiter MD 2021-07-23T23:45:01.237Z to 2037-07-23T23:45:01.237Z, Saturn AD ending 2026-03-24T11:45:01.237Z, Saturn PD ending 2024-02-04T16:41:25.237Z. The supplied December 2026 report instead has Mercury AD and Venus PD. Different evaluation instants can explain different active periods; the baseline alone does not prove a calculation defect. testHelpers.ts uses a different synthetic New Delhi chart and asOf 2026-01-15, so it cannot validate these dates. Both inspected selectors copy start/end unchanged; report derives current flag from asOf.

**Investigation outcome (2026-12-23): reproduced, no defect found.** The report chart is consistent with the repository canonical chart (`CANONICAL_BIRTH_DETAILS`: 1988-05-08 09:30 Asia/Kolkata, 25.75°N 85.4167°E, Lahiri, Vimshottari; UTC instant 1988-05-08T04:00:00Z). Captured via `calculateHoroscope` + `ProductAnalysisService.analyzeRun` at `asOf=2026-12-23T00:00:00.000Z`:

- Chart: ascendant longitude 87.340178° (Gemini, 27.34°), sidereal Moon longitude 282.387140° (Capricorn), Moon nakshatra Shravana (nakshatra lord Moon, progress 0.1790, remaining fraction 0.8210).
- Vimshottari anchor: Shravana / Moon; MD sequence begins Moon MD at birth 1988-05-08, Rahu MD 2003-07-24→2021-07-23, Jupiter MD 2021-07-23→2037-07-23.
- AD durations are proportional to each sub-lord's Vimshottari years (not equal MD/9): within Jupiter MD, Jupiter AD 2021-07-23→2023-09-11, Saturn AD 2023-09-11→2026-03-24, **Mercury AD 2026-03-24→2028-06-29**, Ketu 2028-06-29→2029-06-05, Venus 2029-06-05→2032-02-04, etc.
- At asOf 2026-12-23 the engine selects MD=JUPITER, **AD=MERCURY**, **PD=VENUS** (PD window 2026-09-06→2027-01-22 nested inside Mercury AD). `ProductAnalysis.dasha.current` and `career.activation.dasha.periods` both carry these planets and ISO dates verbatim; selectors copy start/end unchanged.

**Conclusion:** the December report's Mercury AD / Venus PD is the correct Vimshottari selection for the canonical chart evaluated at ~2026-12-23. The golden baseline's Saturn AD/Saturn PD reflects its pinned asOf=2024-01-01, not a different chart or a calculation defect. No UI date correction is required. Caveat: the actual report's birth details were not independently supplied; the match is established by reproducing the canonical chart, whose MD boundary (Jupiter 2021→2037) and post-Saturn AD sequence are uniquely consistent with the report. Domain owner sign-off is still recommended before closing C-03 formally.

## Shared fixture contract

Reuse src/product/analysis/__tests__/testHelpers.ts createProductAnalysis and src/test/fixtures/careerGoldenBaseline.ts GOLDEN_C11_BASELINE. Do not merge synthetic chart identity with golden evidence and call it canonical. Capture one actual production ProductAnalysis with birth/chart/asOf/methodology, C4–C11 and B01–B06 source results, P4 and occurrence/identity records from the same execution. B03 is a boundary, not a fabricated DTO. The fixture adapter below is a scaffold for passing an already captured aggregate; capture and verification remain blocked. Proposed A–E scenarios (pending spec confirmation): A complete, B mixed/partial, C absent vs executed-empty, D D10 unavailable, E unresolved C9 and unlinked timing. Use variants only for projection tests, not astronomical validation.

**Expanded (follow-up):** `src/product/analysis/__tests__/careerPhase5bFixture.ts` now provides a typed patch DSL (`Phase5bPatch`: KEEP/ABSENT/EMPTY/SET applied via `applyPhase5bPatch`) that preserves the missing-vs-absent-vs-executed-empty distinction instead of `Partial<ProductAnalysis>` overrides, plus object factories (`makePhase5bConfidenceMetadata`, `makePhase5bP4Interpretation`, `makePhase5bAnalyticalAxes`, `makePhase5bEmptyPathway`, `makePhase5bUnavailableEventTimeline`, `makePhase5bProfession`). `buildPhase5bScenario(base, id)` / `buildPhase5bScenarios(base)` cover the twelve review scenarios: `C11_VERDICT_ABSENT`, `C11_PARTIAL_COVERAGE`, `CONFIDENCE_MISMATCH`, `C8_CANDIDATE_VS_QUALIFIED`, `B04_DUPLICATE_FAMILIES`, `B05_EMPTY`, `C9_KNOWN_PERIODS_UNKNOWN_AGGREGATE`, `C10_CHALLENGING`, `B01_AVAILABLE_B06_UNAVAILABLE`, `DUPLICATE_EVIDENCE_IDENTITIES`, `P4_UNRESOLVED_REFS`, `MISSING_TECHNICAL_STAGES`. Coverage: `careerPhase5bScenarios.test.ts`. The earlier A–E `buildPhase5bScenarios` signature was replaced; `createPhase5bProjectionScenario`, `createPhase5bCanonicalFixture`, `phase5bGoldenReference` and `buildPhase5bProductionFixture` are unchanged.

## PR-1–PR-7 gap list (provisional sequencing)

| PR | Existing | Remaining |
|---|---|---|
| 1 | Three layer definitions, journey selector; architecture documents tabs and navigation | finish field-level component verification, canonical capture, date escalation |
| 2 | Existing Insights components and P4 projection | five-section Insights and CareerInsightsViewModel |
| 3 | Existing findings/technical modes documented | verify actual bindings, preserve source-native statuses |
| 4 | Existing evidence/trace components documented | Technical explorer/search/copy |
| 5 | Existing testHelpers and golden baseline | shared fixtures A–E and cross-layer consistency matrix |
| 6 | Existing localization/navigation tests documented | verify bilingual copy, accessibility and responsive behavior |
| 7 | Existing release scripts | full regression and acceptance evidence |

## Validation and exit criteria

Required commands: `npx tsc --noEmit`, `npm run lint`, `npm test`. Not run: connector provides file access but no checkout/runner; local git access failed DNS resolution. No pass claim. Acceptance remains blocked until every displayed field is verified against its JSX binding and fallback, canonical fixture is captured and tested, date escalation is resolved or accepted by domain owner, and all commands pass. No domain changes.
