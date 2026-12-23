# Phase 5B — Career experience remediation audit

Status: **PARTIAL / acceptance blocked**. Branch based on main. Read-only domain audit; no production changes. This supplements [the existing Phase 5 architecture audit](CAREER-EXPERIENCE-ARCHITECTURE.md), especially its exhaustive component-level inventory in §4.1 and status vocabulary in §5. The existing inventory is not a substitute for verifying individual component bindings.

## Projection verification

Source paths below are relative to src/product/analysis unless otherwise specified. DTO root is ProductAnalysis; C means canonical producer, B means downstream qualification. Findings are verified against the four selector bodies, not every JSX binding. Display destinations follow the existing architecture inventory and remain pending component-level verification.

| Layer / field group | Source → DTO | Adapter / displayed value | Fallback or loss |
|---|---|---|---|
| Insights chart signs/nakshatra | chart calculation → chart | careerViewModel hero copies ascendantSign, moonSign, sunSign, moonNakshatra | no selector fallback |
| Insights readiness/warnings/confidence | envelope status/warnings; career.promise.confidence | hero copies each | no selector fallback |
| Insights promise strength/confidence/manifestations | C4–C8 → career.promise | direct strength/confidence, dominantManifestations | empty manifestations |
| Insights promise headline/statement | C11 synthesis + promise | buildUserFacingAssessment; outcome, foundation, dasha support, confidence labels | finalStatus falls back to promise.status; natalStrength to promise.strength; legacy token headline becomes notAssessed |
| Insights conclusion | C11 → career.synthesis | assessment summary; headline; integratedSynthesisAvailable | headline falls back to promise; availability is any of seven synthesis fields, not completeness; confidence uses promise confidence |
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

## C-03/date — domain-integrity escalation

Existing src/test/fixtures/careerGoldenBaseline.ts records Jupiter MD 2021-07-23T23:45:01.237Z to 2037-07-23T23:45:01.237Z, Saturn AD ending 2026-03-24T11:45:01.237Z, Saturn PD ending 2024-02-04T16:41:25.237Z. The supplied December 2026 report instead has Mercury AD and Venus PD. Different evaluation instants can explain different active periods; the baseline alone does not prove a calculation defect. testHelpers.ts uses a different synthetic New Delhi chart and asOf 2026-01-15, so it cannot validate these dates. Both inspected selectors copy start/end unchanged; report derives current flag from asOf. Birth identity, timezone conversion, Lahiri ayanamsa, sidereal Moon longitude/nakshatra, remaining Vimshottari balance, nested period selection and serialization must be reproduced from the actual report chart and evaluation instant. **BLOCKER: domain approval required before accepting date integrity; calculation vs fixture vs serialization not resolved.** No UI date correction.

## Shared fixture contract

Reuse src/product/analysis/__tests__/testHelpers.ts createProductAnalysis and src/test/fixtures/careerGoldenBaseline.ts GOLDEN_C11_BASELINE. Do not merge synthetic chart identity with golden evidence and call it canonical. Capture one actual production ProductAnalysis with birth/chart/asOf/methodology, C4–C11 and B01–B06 source results, P4 and occurrence/identity records from the same execution. B03 is a boundary, not a fabricated DTO. The fixture adapter below is a scaffold for passing an already captured aggregate; capture and verification remain blocked. Proposed A–E scenarios (pending spec confirmation): A complete, B mixed/partial, C absent vs executed-empty, D D10 unavailable, E unresolved C9 and unlinked timing. Use variants only for projection tests, not astronomical validation.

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
