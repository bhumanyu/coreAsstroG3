# CW-01E — Career Dasha consumer convergence

## Stage E-01 candidate (manual acceptance pending)

- Fresh main: `7e8efa4b9ffb8914ad76b7c187691febd8cdbae0` (merged PR #228 and subsequent main changes, 16-file delta from earlier local mirror fetched and blob-verified).
- Branch: `feat/cw-01e-career-dasha-consumer-convergence`.
- E-01 implementation/test candidate: `53509fabd8816416d44053686ce788bc66942305`; local mirror commit `9ab0a63930aa8efb4fe1176865970b6cb5cd1b4c`; changed blobs match published records.
- Owner instruction: ignore local/CI execution; owner reports local checks passed and requests PR development. This supersedes the previous development prerequisite for starting this branch, not the release-certification gate. Prior observed exact-merge CI 52731979720 failed Gate-0 parity/certification and Browser Acceptance 52731979721 was in progress. No new remote verification or local test/lint/build execution requested/performed. No receipt ID or domain approval asserted.
- E-01 code authored; acceptance pending owner execution of its tests. E-02 inventory prepared; its production migration and E-03–07 are not implemented. Ordered per-stage gate retained. Do not merge this draft as a completed CW-01E.

## E-01 call-site migration matrix

| Caller | Previous | Candidate |
|---|---|---|
| `CareerDomainInterpreterV2::interpretCareerV2` | Flattened C9 into effect-only MD/AD/PD and passed to a second hierarchy resolver. | Pass same canonical analysis object later stored in internalArtifacts and passed to C11; no effect-only input. |
| `careerReasoningHierarchy::evaluateCareerReasoningHierarchy` | Resolve effect-only levels with or without compatibility flag. | Own-property canonical input chooses read-only `projectCareerDashaTimingHierarchy`; original hierarchy exposed by reference in reasoning result, old shape derived from it, no resolver invocation. Missing hierarchy gives explicit UNAVAILABLE/null and empty level evidence; does not borrow dashaTimings. Legacy direct-call resolver remains, guarded and not the interpreter path. |
| `mapC11Manifestations` production calls | Used CW-01 derived manifestation modes (values already C11-owned). | Use existing CAREER_MANIFESTATION_RULES mode catalogue only, retain C11 values and evidence mapping; removal of CW-01 manifestation projection cannot alter the final list. |

The legacy TimingHierarchyResult requires governingLevel MD even when unavailable; this is a compatibility shape, not an asserted resolved governing period. The initial candidate retained the existing legacy per-level confidence derivation; that decision is superseded by the review-hardening record below. Canonical projections now omit numeric confidence. Compatibility evidence IDs now reference the existing C9 hierarchy's activation evidence IDs (not new IDs or replacements for domain evidence occurrence IDs). No C9 producer, DR-08 matrix, C11 evaluator, Wealth, or activation-methodology edit.

## E-02 pre-migration inventory (A5)

Search: `rg -n 'buildCareerDashaSynthesis|synthesizeCareerDashaPlanetary|calculatePlanetaryScores|careerTransitSynthesis|synthesizeCareerTiming|resolveCombinedCareerDashaEffect' src server --glob '!*.snap' --glob '!*.md'`. Counts below are matching lines, including imports/definitions/comments; classify by actual use, not number of calls.

| File (relative to src/domain) | Matches | Classification |
|---|---:|---|
| career/CareerDomainInterpreterV2.ts | 6 | Authoritative leak: buildCareerDashaSynthesis → synthesizeCareerTransit → synthesizeCareerTiming → finalCanonicalC11Input.timing. Also derived legacy manifestation and final-synthesis artifacts. |
| career/careerDasha/careerDashaSynthesis.ts | 5 | Legacy producer called by interpreter; weighted combined effect, planetary producer and scorer. Currently influences canonical timing indirectly. |
| career/careerDasha/careerDashaPlanetarySynthesis.ts | 2 | Legacy weighted producer (definition/comment); indirect authoritative leak through previous file. |
| career/careerDasha/careerDashaPlanetaryScoring.ts | 1 | Deprecated-compatible standalone scoring definition; no direct production call found. |
| career/careerDasha/careerDashaScoring.ts | 1 | Legacy effect resolver definition; transit/timing leak through synthesis, diagnostic guardrail through legacy final. |
| career/careerDasha/index.ts | 1 | Public legacy export, compatibility. |
| careerWealth/finalSynthesis/dashaActivationGuardrails.ts | 3 | Legacy final-synthesis consistency diagnostic, not canonical C11 authority. Shared module remains untouched. |
| timing/careerWealthTiming/careerTransitSynthesis.ts | 1 | Timing combiner definition. Actual transitive dependency: section 5 matches legacy factors by planet, adds dashaEvidenceIds and amplifies existing supports by 1.25 if legacy weight >=2; mapTransitEffect sees altered factors. Combined legacy effect and synthetic confidence enter timing DTO. |
| timing/careerWealthTiming/index.ts | 1 | Barrel export. |
| career/careerDasha/careerDashaPlanetarySynthesis.test.ts | 30 | Test/legacy regression. |
| career/careerDasha/careerDashaSynthesis.test.ts | 13 | Test/legacy regression. |
| timing/careerWealthTiming/ascendantIntegration.test.ts | 4 | Test/legacy timing regression. |
| timing/careerWealthTiming/careerTimingSynthesis.test.ts | 3 | Test/legacy timing regression. |
| timing/careerWealthTiming/careerTransitSynthesis.test.ts | 1 | Test/legacy transit regression. |

Indirect downstream: `careerFinalSynthesisIntegration.ts` reads timing.transitEffect into C11; `careerManifestationSynthesis.ts` consumes legacy timing/Dasha; `aiContextFactory.ts` projects legacy timing synthesis including confidence/factors and manifestation synthesis. DTO snapshots expose legacy fields. None migrated by E-01. Actual E-02 intervention must compare whole C11 timing input, C9 and C11 under removal, contradictions, reorder/duplicate, weight/confidence and reference perturbations; positive control changes independent transit fact. Do not retire producer until that test passes. Unknown or unapproved weighted fields stay unavailable; no legacy weight translation into C9. E-03 provenance limitations (C5/C6 missing IDs, generated C9 rule keys/parsed roots), E-04–06 migrations remain open.

## Manual validation gate

**No test, lint, build, or CI command executed by assistant per owner instruction.** Tests written, not execution-verified. Owner should verify E-01 on the candidate before E-02:

```powershell
npx.cmd vitest run src/domain/career/careerReasoningHierarchy.test.ts src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/reasoning/dashaHierarchy.test.ts src/domain/career/__tests__/golden/careerBoundaryAcceptance.test.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts
npm.cmd run lint
```

Test counts/skips/failures: NOT RUN (candidate). No golden snapshot updates. E-07 nine-stage acceptance still pending, no CI/browser/server release assertion. DR-05/DR-06 pending; DR-08 unchanged. FIX-11 targeted owner acceptance and Gate-0 release disposition not inferred from local checks. Report-only successor identified by PR description.

## E-01 review hardening (PR #229)

Reviewed branch head `5845f878563fd055da9bd492602dfd20585d5824`; review implementation/test candidate `09a64383334c3b2026ad5657c253797e65dc4912` (local mirror `9c7471cb1edf3c96d352b71d2a5679cd2b22797f`; published changed blobs verified). Same main base `7e8efa4b9ffb8914ad76b7c187691febd8cdbae0`. Report-only successor identified in PR description.

| Finding | Root cause / audit | Resolution and regression |
|---|---|---|
| 1 — Derived numeric confidence | Search for `TimingHierarchyResult`, `DirectionalTimingResult`, `timingHierarchy`, `cw01DashaTimingHierarchy`, per-level confidence accesses and `deriveDashaTimingConfidence` in src and server. Actual Career reads: `careerReasoningHierarchy.ts` uses finalEffect; `reasoningConflictResolver.ts::resolveGradedCurrentPressure` reads finalEffect, dominantLevel and md.effect only; `CareerDomainInterpreterV2.ts` stores old shape in internalArtifacts; `careerTypes.ts` only declares it. Generic `dashaHierarchy.ts::toDirectionalResult` copies caller-provided confidence and no rule reads it. Shared Wealth consumers use effects/dominance; untouched. Explicit Career per-level confidence readers were C-17 and C-34 tests only. No effect, completeness, ranking or conclusion reader found. | Omit confidence own property for MD/AD/PD on canonical projection; remove canonicalNatalEvidence argument and derivation call. Retain exported historical helper as deprecated compatibility API (only historical helper tests exercise it; no production call). Legacy direct-call supplied confidence still passes through, not calculated from C9. C-17 perturbs condition/context/root availability and missing siblings and asserts all three omit numeric confidence. C-34 preserves actual linked/unlinked natal root assertions and C11 evidence integrity, now asserts omission for both. Direct canonical test changes legacy confidence inputs and compares entire reasoning result unchanged. No golden snapshot updates. |
| 2 — Presence contract implicit | Canonical branch selected by own-property test, not truthiness; explicit undefined is a different source state from omission. | JSDoc documents three cases. Omitted: existing legacy direct call only, one resolver call with compatibility option and historical confidence passthrough. Present valid: reference-identical original hierarchy, no resolver call, equal per-level effects/IDs and no numeric confidence. Present undefined: no resolver call, null finalEffect, UNAVAILABLE, no period evidence, even with usable legacy timings. All three use resolver spies. Canonical input with missing hierarchy remains unavailable. |
| 3 — Consumer inventory guard | Existing guard proved resolver count and options but not the identity of both actual C11 handoffs. | AST guard inventories one C9 producer const binding, one reasoning caller, one canonical projection call and precisely two C11 invocations. Both frozen C11 inputs use direct dasha identifier from the same const, with no spreads; reasoning uses shorthand of that same binding. No production call to historical confidence helper. Runtime interpreter spy retains exactly-one resolveDashaHierarchy assertion, checks both C11 call inputs and reasoning input reference-equal to canonical analysis held in internalArtifacts. No E-02–06 consumers added to this test scope. |

Verification per owner manual-execution instruction: **NOT RUN by assistant** (targeted, hierarchy/interpreter/reasoning, golden C-34, FIX-01 baseline, lint, full root test and build). Suggested commands from branch root:

```powershell
npx.cmd vitest run src/domain/career/careerReasoningHierarchy.test.ts src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/reasoning/dashaHierarchy.test.ts src/domain/career/__tests__/golden/careerBoundaryAcceptance.test.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts
npm.cmd run lint
npm.cmd test
npm.cmd run build
git diff --check
```

Engineering status: authored and published for review, owner acceptance pending; no new test results/counts claimed. E-02–E-06 production files untouched; no change to approved hierarchy rows, Wealth, confidence policy, C9 producer or C11 authority. DR-05/DR-06 pending, release not certified. A5 intervention remains next gated stage.

## E-02 — Phase 0 contract audit (before production edits)

- Development base: `e763789288d1418c0d2121c4ec7aca848558304b` (fresh main, after E-01 merge `80ccf50453f9941f9cc90820c11410f407e78b8c`).
- Owner reported lint corrected and explicitly instructed development without local/CI execution. This is development authorization, not exact-merge CI/browser certification. Earlier CI 52738649725 failed and Browser Acceptance 52738647209 was cancelled; no newer status is asserted here.

| Site / reader | Classification and disposition |
|---|---|
| CareerDomainInterpreterV2.ts: synthesizeCareerTransit and synthesizeCareerTiming | Sole production construction path; final C11 input includes timing, but C11 integration reads only transitEffect. Remove CW-09 argument and legacy fallback fields. |
| careerTransitSynthesis.test.ts, careerTimingSynthesis.test.ts, ascendantIntegration.test.ts | Direct test-only callers. Replace obsolete bridge expectations; retain standalone legacy resolver cases. |
| careerFinalSynthesisIntegration.ts | Authoritative consumer of timing.transitEffect only. No overallEffect, dashaEffect, confidence or factor linkage read. |
| careerWealth/finalSynthesis/careerFinalSynthesis.ts (count, timing status, confidence, evidence collection) | CW-05 compatibility result, called after final C11. Historical fields optionally readable; absent overall result must not count as present. |
| careerWealth/finalSynthesis/finalSynthesisEvidence.ts | Compatibility evidence mapper (shared with Wealth); historical linked IDs may be retained in explicitly legacy factor type. |
| CareerDomainInterpreterV2.ts reasoning trace | Compatibility trace fallback reads overallEffect; remove obsolete fallback. |
| ai/context/aiContextFactory.ts career timing fact | AI compatibility projection; stop copying old verdict/score and CW-09 IDs. Separate legacy Dasha and manifestation facts remain E-06 work. |
| product/life-analysis/CareerTimingSection.tsx via SharedTimingSection.tsx (barrel exports, no active production call site found) | Compatibility UI; old combined status/score fields must not appear as canonical. Render natal/transit only. |
| careerFinalSynthesisIntegration.test.ts, careerFinalSynthesisAuthority.test.ts, careerWealth/finalSynthesis/careerFinalSynthesis.test.ts, manifestation/careerManifestationSynthesis.test.ts | Typed historical fixtures and test-only readers. Keep compatibility shape; add tests of absent legacy fields. |
| careerTransitSynthesis.ts section 3, careerTransitSynthesis.test.ts, AI timing factor mapping | dashaPlanet is genuine active-period lord identity from validated ForecastContext and independent transit correlation, not a CW-09 match. Preserve it. |
| careerTransitSynthesis.ts section 5 | Only producer of Career transit dashaEvidenceIds, matches legacy weighted factors by planet and multiplies supportive weight by 1.25. Remove entirely. Wealth equivalents are out of scope. |
| careerDashaSynthesis.ts, careerDashaPlanetarySynthesis.ts / tests | Legacy producers; no direct timing calls; retain calculations and standalone contracts. |

**Resolver contract decision (option 2):** `careerTransitRules.ts::resolveCareerTransitEffect(natalPromise, dashaEffect, transitSynthesis)` requires a Dasha effect for its supported/mixed natal paths. There is no approved general transit-only combined resolver. The historical function and tests remain untouched; overallEffect, dashaEffect and confidence are optional **historical compatibility** fields, not emitted by new timing synthesis, and never read by C11. Do not pass invented INSUFFICIENT_DATA or C9 effects into the legacy resolver. Independent transitEffect and factor calculation retain existing rules, including section 3's actual forecast lords; only section 5's CW-09 amplification is removed.

**Manifestation boundary:** `synthesizeCareerManifestations(evidence, careerDashaSynthesis, careerTimingSynthesis, horoscope)` runs before final C11 construction but its output is not used in finalCanonicalC11Input, canonicalC11Result or careerTimingSynthesis. The final C11 input comprises canonical natal, expression, Dasha, D10, timing and available evidence identities. Legacy manifestation feeds CW-05 and compatibility artifacts/trace; its separate AI projection is deferred to E-06. No changes to those rules.

### E-02 implementation and acceptance record

- Exact implementation/test candidate SHA: `797c7aa6b4fa22f3c3bf9cefb9b3f367954778f1`.
- Phase-0 audit commit: `30542fedfedcc37737808a284a63cc6c388295a9`.
- Transit/timing bridge commit: `111d491d41ec255464ebe158873b7fee653a5898`.
- Compatibility and caller alignment commit: `d9719204b2cabb4d0815bd860c5958c4c0c991b3`.
- Report successor: documentation-only commit following the candidate above; its SHA is the PR head (not a tested SHA).

| Acceptance | Implementation / test evidence | Execution |
|---|---|---|
| E-02.1 | Remove third argument, matching factors, legacy IDs and 1.25 amplification; preserve genuine forecast-lord correlation, independent factors, mapper, no-data branch and transit summary. | Not executed |
| E-02.2 | Timing projection emits natalPromise, transitEffect, factors, summary only. Separate deprecated historical fields remain accepted; no legacy combined resolver call or invented confidence. | Not executed |
| E-02.3 | Interpreter passes original forecast context and C11 natal strength; unavailable forecast retains diagnostic text and empty transit factors, no fallback to CW-09. | Not executed |
| E-02.4 A5 | Interpreter integration test captures both C11 calls. Eight interventions plus unavailable-producer result: absence, contrary effect, altered weights, confidence, order, duplication, evidence IDs and planets. Actual C9 rebuilt and compared, then pinned for reference equality; full timing and C11 result compared. Positive control changes only Saturn's valid position in forecast snapshot; expects 10H occupancy change and unchanged C9. Also tests unavailable forecast. | Authored; all outcomes pending owner execution |
| E-02.5 | Source AST guard checks exact Career-only call arguments and producer boundary; direct C11 test proves historical timing fields ignored; timing/ascendant tests now assert absent fields. AI read-only boundary test excludes historical amplified timing. Existing E-01 C9 identity guard unchanged. | Authored; not executed |
| E-02.6 | Audit, candidate identity, compatibility scope and validation limitations recorded here. | Documentation only |

**Intentional baseline differences:** legacy transit factor matching previously attached CW-09 IDs and boosted an already supportive factor weight by 1.25. New output retains the independently computed direction and weight unmodified. The transit aggregate may therefore differ on charts where amplification changed its direction; this is a producer-level correction, not a new C11 scoring rule. Prior timing overallEffect/dashaEffect and averaged confidence are not emitted, including the unavailable-forecast case. Prior combined summary now describes independent transit alongside natal context. Historical DTO fields are optional/deprecated; actual old serialized fields remain readable, but AI and the legacy timing component withhold historical combined/weighted records rather than relabel them independent. CW-05 compatibility still reads historical fields and can project existing transitEffect where no historical combined field exists. Its combined score remains non-canonical. No golden snapshot changed. Actual reference-chart differences require owner execution.

**Changed files:** careerTransitSynthesis.ts, careerWealthTimingTypes.ts, CareerDomainInterpreterV2.ts, careerFinalSynthesis.ts (legacy CW-05 coverage check only), CareerTimingSection.tsx (historical compatibility component), aiContextFactory.ts, aiContextTypes.ts; tests: careerTransitSynthesis.test.ts, careerTimingSynthesis.test.ts, ascendantIntegration.test.ts, CareerDomainInterpreterV2.test.ts, careerFinalSynthesisIntegration.test.ts, dashaHierarchy.test.ts, aiContextFactory.test.ts; this report. Standalone careerDashaSynthesis.test.ts and careerDashaPlanetarySynthesis.test.ts have no obsolete bridge calls; retained unchanged for legacy regression. No Wealth, C9, DR-08, C11 resolver, Vimshottari, C4–C8 or C10 producer changes.

**Owner execution queue (not performed by coding assistant, per explicit instruction):**

- A5 intervention: `npx.cmd vitest run src/domain/career/CareerDomainInterpreterV2.test.ts -t "E-02 A5"`
- Focused timing and ascendant: `npx.cmd vitest run src/domain/timing/careerWealthTiming`
- Legacy Dasha and C11: `npx.cmd vitest run src/domain/career/careerDasha src/domain/career/careerFinalSynthesis src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/reasoning/dashaHierarchy.test.ts`
- AI boundary: `npx.cmd vitest run src/ai/context/aiContextFactory.test.ts`
- FIX-01 baseline and Career/Wealth regression: `npx.cmd vitest run src/domain/career src/domain/wealth`
- `npm.cmd run lint`, `npx.cmd tsc --noEmit`, `npm.cmd test`, `npm.cmd run build`, `git diff --check`; server verification, exact-SHA CI, Gate-0 and Browser Acceptance per established release process.

**Status separation:** implementation authored, not execution-verified; no new domain approval (DR-05/DR-06 still pending); release certification not granted. FIX-11 targeted owner acceptance and prior Gate-0 disposition remain independent pending obligations. No CI workflow was manually triggered or inspected for this candidate. Manifestation/AI CW-09 compatibility dependencies are deferred to E-06; E-03 through E-06 are not declared complete. The PR remains open for owner verification.

## E-03 — Phase 0 provenance boundary audit

### Base and carry-forward gates

Audited main: `f11fa88547cecf3fb9aa36c203db7dc9eaed75f0`. PR #233's report successor `84dc86ebf47ab9c8bcf2d5791d78eccab0ed6ed6` is an ancestor. Local source mirror `0e17caa` synchronized all 19 changed files against their GitHub blob SHAs; local mirror commit identity is not a GitHub SHA. No production edits made.

Executed against that source, before E-03 changes:

| Command | Actual result |
|---|---|
| `npx --no-install vitest run src/domain/career/CareerDomainInterpreterV2.test.ts -t "E-02 A5"` | 1 file, 1 test passed, 124 skipped by filter; 13.62s. The single test executes all nine intervention variants, the independent Saturn transit position positive control (full timing input and explicit H10 occupancy), and unavailable forecast. |
| `npx --no-install vitest run src/ai/context/aiContextFactory.test.ts src/domain/careerWealth/finalSynthesis/careerFinalSynthesis.test.ts` | 2 files, 108 tests passed; 10.12s. |
| Full root test, lint, build, server, Browser Acceptance, Gate-0 | Not run by this audit; not claimed. |

Historical timing audit: `LegacyCareerTimingFields` is the optional historical field interface extended by CareerTimingSynthesis; `LegacyCareerTransitLink` is the optional historical link on CareerTimingFactor (not CareerTransitFactor). `aiContextFactory.ts:935–963` rejects records with any own historical dashaEffect/overallEffect/confidence property or any dashaEvidenceIds on factors; remaining dashaEvidenceIds reads there belong to manifestation/Wealth projections, not the independent Career transit fact. `CareerTimingSection.tsx:17–20` withholds historical combined records; SharedTimingSection passes the legacy DTO without recomputation. `careerWealth/finalSynthesis/careerFinalSynthesis.ts:86,155,274,345` uses historical combined effect, confidence and links in CW-05 only; when absent, uses transitEffect for existing compatibility fallback. `finalSynthesisEvidence.ts:40` maps historical Career/Wealth factor links. Interpreter stores the new timing DTO, calls legacy CW-05 after C11, and passes timing through the C11 integration; C11 reads transitEffect only. Old field declarations remain optional, so old serialized shapes are not removed; this audit did not execute full snapshot import/browser acceptance. No migration asserted.

### Producer field lineage

| Producer / field | Namespace and origin | E-03 restriction |
|---|---|---|
| C5 CareerPlanetaryRelevance.planet, relatedPlanets, relatedHouses | Participant and house attributes | Never occurrence IDs. |
| C5 relevance, roles, reasons, effect, expressionHints, conditional, statement, careerAspectFeedAvailability | Derived assessment attributes/enum reason categories; no occurrence, rule or source reference | Preserve findings and availability; do not infer rule IDs from enum values. |
| C5 careerHouseAspects[].occurrenceId | Actual outgoing aspect occurrence passed through from planetary influence record by getCareerHouseAspectDetails | Keep only actual, validated matching participant records. aspectType, targetHouse, targetPlanet, sourceNature, naturalNature, functionalNature, qualified, houseCategory are attributes. |
| C5 evidenceOccurrences[].kind, house, identityDiagnostic | Classification/house/diagnostic, not source ID | Preserve diagnostic distinction. |
| C5 evidenceOccurrences[].occurrenceId, LORDSHIP/OCCUPANCY/NATURAL_KARAKA | c5OccurrenceId generates a C5 fact key from planet/house; natural-karaka code explicitly notes rule-derived fact, not source occurrence. No upstream occurrence supplied. | Existing producer-owned generated keys must not be advertised as upstream producer occurrence IDs; do not generate new IDs. |
| C5 evidenceOccurrences[].occurrenceId, YOGA | getCareerYogaOccurrences takes supplied sourceOccurrenceId/occurrenceId/evidenceId when present; otherwise uses generated C5 key, including yoga without evidence. | Flattened C5 record loses supplied-vs-generated distinction. Cannot guarantee genuine origin for arbitrary strings without an explicit producer contract; do not parse IDs or guess on planet. |
| C5 evidenceOccurrences[].occurrenceId, ASPECT | Actual aspect occurrence from careerHouseAspects; missing stays missing. | Preserve actual occurrence only; duplicates/mismatched participants fail closed. Existing dropCollidingGeneratedIds quarantines collisions for non-aspect candidates. |
| C6 CareerPlanetaryConditionResult.planet, relatedPlanets | Participants | Not sources. |
| C6 relevance, condition, dignity, affliction, motion, combustion, conditional, afflictionAssessed, assessment, assessmentDetails.status/missingFactors/partiallyResolvedFactors, statement | Assessment fields/coverage/reason text, not IDs | Keep existing findings, not source or rule names. |
| C6 positiveFactors/negativeFactors (type, effect, statement) | Factor category, direction, explanation only | No occurrence/rule ID fields in CareerPlanetaryConditionFactor. |
| C6 combustionAssessment | planet, separation, category, applied/deep orb, retrograde: fact attributes; ruleVersion and provenance: engine rule version/source text, not standalone occurrence/rule ID | Preserve original canonical record; do not turn ruleVersion/provenance into ID. |
| C6 planetaryInfluenceTrace | trace.planet identifies participant; intrinsicStrength and structuralRelationships carry facts, calculationContext and evidenceAvailability carry metadata, diagnostics are diagnostics. Environmental aspect rows carry optional actual occurrenceId plus sourcePlanet/targetPlanet, geometry, classificationBasis/naturalClassificationProvenance and rule version. | Existing C9 extracts occurrenceId from benefic/malefic/mixed/unassessed incoming rows; validate trace planet, target and duplicates. Missing coverage or condition facts have no fabricated ID. |
| C6 nonConsumedInfluence[].record | Same aspect record carried for non-consumption; reason/notConsumedReason/futurePolicyDimension/candidateConsumer are reason/consumer codes | Retain as context, never duplicate vote or convert to adverse finding. |
| C7 lordRelationships[].sourceOccurrenceId | Actual C4 relationship occurrence passed through unchanged by careerLordRelationshipIntegration → careerLordRelationshipSemantics; C7 occurrenceId is a different producer identity | Existing C7 duplicate quarantine and CONTEXT_ONLY preserved. |

Current `careerDashaIntegration.ts:629–640,1033–1045` builds planet contexts by planet and unions all C5 occurrenceIds and C6 incoming trace occurrenceIds; no source-origin filter at this boundary. `careerDashaActivation.ts:379–400` dedupes/sorts those declared arrays. Both current and selected mechanism-aware routes need the same source validation; C5 producer changes to distinguish supplied and generated keys, or C6 factor-ID exposure beyond existing aspect records, are independent owner-approved producer work. C5/C6 missing source IDs remain missing.

### C9 namespaces (actual emission)

In `careerDashaActivation.ts::buildActivationEvidence` (not Integration; Integration owns aggregation), createCanonicalEvidenceKey in ActivationRules builds level:planet:role:direction:suffix. Each key is a generated C9 output-row identity, **not** a rule identifier.

| Evidence row | sourceIds input | activationRuleIds input |
|---|---|---|
| STRUCTURAL | empty (category arrays nevertheless repeat relevance/condition references) | structuralKey (generated) |
| PLANETARY_RELEVANCE | C5 occurrenceIds described above | relevanceKey (generated) |
| PLANETARY_CONDITION | C6 incoming aspect occurrenceIds | conditionKey (generated) |
| EXPRESSION | C8 evidence.id, actual C8 row identity from the adapter; validate owner/participant | exprKey (generated); legacy CareerExpressionEvidence has no ruleId; sourceMechanismProvenance.evidence has explicit evidenceId/sourceMechanismId/sourceEvidenceIds/ruleId/role, usable only through validated ownership |
| TIMING | empty | timingKey (generated) |
| ACTIVATION | sorted union of C5/C6/C8 and mechanismSourceEvidenceIds | activationKey (generated) + mechanismRuleIds supplied by optional input; caller-supplied strings are not verified approved rules merely by field name |

Integration's buildCanonicalEvidence: sourceIdsByCategory/Role and aggregate sourceIds union preserved and sorted; activationRuleIds union is copied into provenance.ruleIds. mergeCanonicalEvidenceEntries unions source and rule refs, checks conflicting period/participant/effect fields. CareerDashaCanonicalEvidence has no singular ruleId field; mapDashaEvidence deliberately emits no arbitrary representative rule for aggregated evidence (including MIXED split). No need to add a duplicate field. Genuine C7/C4 linkage rows carry real sourceOccurrenceId; existing proposed linkage catalogue v0.1.0 has empty approval registry, so its ruleIds cannot be promoted as approved C9 activation rules. Missing catalogue approval/source rule IDs diagnosed by evidenceFor. Explicit C8 producer rule IDs and mechanism references require validated source ownership; mechanismAwareInput's opaque string arrays are not blanket authority.

### Root relationship and temporal identity

`resolveNatalRootEvidenceIds(natal, planet)` (Integration:1258–1293) parses buildEvidenceIdentityKey format to compare CAREER/NATAL/D1 and subject planet, or uses fixed underscore segments 6/7 on CAREER_STRUCTURAL keys. It accepts PRIMARY_PROMISE with SUPPORT/MIXED/CHALLENGE. The function does not parse CAREER_DASHA strings or match level today; its actual defect is same-planet inference, not explicit source ownership. It can attach unrelated same-planet natal occurrences. buildCanonicalEvidence calls it for each level's planet; therefore repeated lord across periods can inherit unrelated identical roots.

A real join exists for **relationship records**: C4 structural evidence relationship.lordA/lordB + occurrence.id → C7 sourceOccurrenceId passed through the integration/semantics → C9 hierarchy.linkageAssessments evidence with level, planet, source, relatedPlanet, relationshipHouses, sourceOccurrenceId. Match actual C4 record ID and participant roles/houses; do not infer from generated keys. C4 toDomainEvidence in careerStructuralReasoningIntegration preserves relationship evidence.id in provenance.evidenceId; verify exact occurrence-to-weighted source ownership in careerNatalConvergence → classifyReasoningEvidence → deduplicateReasoningEvidence → canonicalToWeighted, not delimiter/substring matching. Natal evidence is C4 only, not C5/C6 records. Genuine explicit unique relationship can establish a root reference as provenance, without elevating context-only C7 into activation authority. For nonrelationship cases no explicit join may be present; leave unresolved using existing provenance diagnostics and document missing producer contract. No arbitrary winner for duplicate/conflicting occurrences. Mapper validateRootEvidenceLinks delegates to validateDomainEvidenceRootLinks; roots must identify canonical DomainEvidence.identityKey, not occurrence or source IDs; unresolved/self/cycle diagnostics feed evidenceContinuity. Mapper normalizeSourceIds currently converts colon→underscore for existing continuity compatibility; no second mapper or new identity scheme proposed.

CareerDashaCanonicalPeriod has optional CanonicalDashaPeriodId and parentPeriodId (canonical types:185–186), level, planet, original start/end. Current and selected temporal integration validates producer IDs (asCanonicalDashaPeriodId, parseDashaPeriodId, parent scope); buildCanonicalPeriod copies them. buildCareerDashaEvidenceIdentity includes validated period identity or UNSCOPED marker in semantic row identity; it does not generate a period ID. Legacy unscoped periods remain absent, not matched by planet+level; never substitute selected PBA IDs or C9 evidence key. No changes to temporal or hierarchy rules.

### Consumer and authority inventory

| Reader | Fields / impact |
|---|---|
| careerDashaActivation.ts extractUpstreamEvidenceIds and diagnostic block | relevance/condition presence contributes C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE, not effect computation. Changes exact serialized activation/diagnostic trace. |
| careerDashaIntegration.ts buildCanonicalEvidence, mergeCanonicalEvidenceEntries, assemble canonical analysis | rule/source/root projections, duplicate and period diagnostics, aggregate rootEvidenceIds. |
| canonicalCareerEvidenceMapper.ts mapDashaEvidence / validateRootEvidenceLinks; careerEvidenceMapper.ts; evidenceContinuity.ts | relatedEvidenceIds, semantic rootIds; exact occurrence/accounting, contradictions and missing references. C9 singular ruleId intentionally not chosen. |
| C11 careerFinalSynthesisIntegration.ts collectDashaSourceIds/collectDashaRuleIds, deriveCareerProducerEvidenceQuality | unions sources/rules into returned C11; per-record completeness reads their presence. |
| C11 careerFinalSynthesis.ts deriveConfidence, buildEvidenceTrace | provenance presence/quality caps confidence; outputs sourceIds, ruleIds, evidenceTrace. |
| careerAnalyticalAxes.ts | provenance ruleIds, activationRuleIds feed axis/counter and period references. |
| careerFactorEligibility.ts; careerSemanticEvidenceGroups.ts | root linkage, rule and resolved identities control presentation eligibility and grouping (C9 mapper currently lacks singular ruleId). |
| careerReasoningHierarchy.ts | root intersection with natal semantic identities for compatibility trace. |
| careerEvents/careerEventEngine.ts; careerEventTimeline/careerEventTimelineEngine.ts; careerOutcomeQualification/careerOutcomeEngine.ts; careerProfession/careerProfessionEngine.ts | actual natal root overlap required for opportunity/events/outcomes/qualification traces; fewer valid links can remove unsupported qualifications. Not safe to preserve inferred links simply to retain legacy output. |
| careerInterpretation/careerInterpretationRelationships.ts | sourceIdsByCategory.expression links to C8 evidence. |
| productAnalysisMapper.ts | period row.activationRuleIds only produces singular ruleId for exactly one; derivedFromIds copies sourceIds, C11 and axes ruleIds and technical sourceIds forwarded. |
| ai/context/careerIntelligenceProjection.ts and downstream serialized products/snapshots | C11 source/rule IDs and evidenceTrace copied; no migration in E-03. |

### Blocking acceptance-contract conflict — owner decision required

The request requires both removal of false provenance/root references **and exact equality of the full C9 and C11 serialized results**. These are mutually exclusive on the audited code:
1. C9 buildActivationEvidence uses generated row keys in activationRuleIds and buildCanonicalEvidence exports those as ruleIds. Removing them necessarily changes C9 JSON.
2. C11 collectDashaRuleIds/collectDashaSourceIds explicitly hands their aggregate to the result and evidenceTrace (Integration:290–316,617–655; finalSynthesis:783,833–834). Removal necessarily changes C11 JSON even if final status/direction remain equal.
3. C11 deriveCareerProducerEvidenceQuality (Integration:535–549) classifies HIGH only when each record has nonblank source and rule IDs, MEDIUM if any provenance and incomplete, LOW if none. Removing last fake rule from a record can change HIGH to MEDIUM; deriveConfidence (finalSynthesis:433–482) consumes this and provenance availability. Cannot guarantee confidence invariance for all input combinations without retaining false provenance or changing the frozen confidence policy.
4. Root overlap is a real downstream precondition for existing event, timeline and outcome qualification. Correcting false roots may legitimately remove unsupported conclusions in those independent scopes; do not retrofit them to preserve golden snapshots.

Proposed acceptance boundary, pending owner approval: exact invariance of C9 effect/direction/strength, role, period identity, date/interval and DR-08 hierarchy; exact C11 natal/final direction, strength, status and timing policy, with explicit expected differences only for corrected source/rule/root references, diagnostics, coverage and their existing-policy consequences. If confidence must remain unchanged, classify any confidence change as a blocker and request an owner ruling rather than modify policy. Full byte equality is achievable only for fields outside corrected provenance/diagnostics, not the entire objects. Do not add dummy IDs, suppress diagnostics, or choose arbitrary roots to satisfy an impossible assertion.

**Phase 0 complete; production E-03A–E blocked pending owner clarification.** No producer, activation, mapper, confidence, C11, Wealth, UI, AI or snapshot code changed. No E-03 implementation tests or exact post-change acceptance results claimed. Engineering: entry suites passed, audit only. Domain approval: DR-05/DR-06 pending; no new owner rule asserted. Release certification: not granted; independent Gate-0/FIX-11 acceptance outstanding. Implementation candidate and report-successor SHAs will be recorded only when such commits exist; audit SHA is the docs-only PR head.

### E-03 owner decision — acceptance boundary (2026-12-30)

Owner explicitly selected: **allow provenance/diagnostic differences, but block any chart whose C11 confidence or conclusion changes; ask for owner ruling on that case.** This replaces the impossible full-object equality requirement only for corrected provenance/diagnostics. No approval of any confidence policy or new methodology, no DR-05/DR-06 approval. Before implementation, captured independent reference-chart baseline at 2010-06-01, 2024-06-01, 2026-06-01 and 2030-06-01 UTC: all C11 MIXED / MEDIUM. Baseline also captures original C9 hierarchy, period identity and verdicts. Comparison against candidate required; no golden fixture changes to hide drift.

### E-03 implementation and validation closeout (candidate, not release certification)

- Audit base (GitHub main): `f11fa88547cecf3fb9aa36c203db7dc9eaed75f0`. Main advanced during this work to `41243e733b4decc5f24999e492f6afa375dae227`; the intervening changes were unrelated Dasha display/i18n files, not the E-03 paths. No claim that the newer main was executed.
- Implementation/test candidate on GitHub: `d980e6b5831a674a7a59f28e802402ea8453db29`; tested local source mirror commit `d8a82e8a3ba06874633989b7714598ef40c73c2b`. Changed-file blob SHAs verified on publication. These are distinct Git commit identities; execution was against the local source mirror, not a GitHub CI checkout.
- Report-only successor: the commit containing this section (parent = implementation/test candidate). No production change in the report successor.

| Work | Implementation / outcome |
|---|---|
| E-03A | `careerDashaEvidenceProvenance.ts` validates actual C5 outgoing aspect and supplied yoga occurrence references, actual C6 incoming aspect target and occurrence ownership, and duplicate/contradictory ownership. Missing producer IDs stay empty; generated lordship/occupancy/karaka/fallback-yoga keys are excluded from the aggregate source namespace. |
| E-03B | `careerDashaActivation.ts` and `careerDashaIntegration.ts` keep generated output keys as row identities; no generated activation rule keys. Actual C8 producer rule IDs are accepted only through candidate/evidence ownership and catalogue applicability; grouped expressions retain their members' references. Opaque mechanism rule declarations are withheld. |
| E-03C | Explicit C4 relationship occurrence → matching C4/C7 participant and house relationship → unique weighted natal owner → canonical natal identity. Missing/duplicate/ambiguous relationship or owner yields existing provenance diagnostic; no delimiter or planet-name root inference. C7 remains context-only. |
| E-03D | Original temporal period and parent IDs unchanged; cross-level output/period identities excluded from source/rule arrays. Root resolution scoped to the actual hierarchy activation object; no cross-period lookup or new generator. |
| E-03E | Existing C11 mapper and continuity contracts unchanged. New pre-change reference projection fixture and per-date invariance checks; production regression tests and diagnostic-only trace snapshots aligned after comparison. |

**Before/after observations (pre-change source mirror vs candidate):** four reference instants (2010/2024/2026/2030 June 1 UTC) retained exact C9 period identity, planet, effect, direction, strength and role and C11 final status/direction/strength, natal direction/strength, timing status, confidence and conclusion statement. C11 remained MIXED / MEDIUM on all four. Provenance totals (source/rule/root) changed as observed: 2010: 32/31/1 → 23/16/1; 2024: 30/31/5 → 22/16/4; 2026: 25/31/4 → 20/16/4; 2030: 30/31/4 → 23/16/4. These counts were captured on the earlier implementation probe, not used as a substitute for final-candidate tests. The three existing FIX-01 charts retained C11 confidence and conclusion; existing policy now adds EVIDENCE_QUALITY_MODERATE after removal of false IDs. Engineering acceptance permits this diagnostic difference under the owner's recorded ruling. Historical golden data remains unchanged.

**Intentional regression expectation changes:** C9 golden source count 9 → 2 (Jupiter MD 4 → 1) because generated C5 fact keys were removed; four validated root identities remain. Golden evidence quality HIGH → MEDIUM under the unchanged confidence policy; MEDIUM confidence unchanged. Trace snapshots changed only for unavailable-provenance diagnostics, removed generated source/rule IDs, and absent rule arrays. Locale guard represents still-valid optional B-series rule ID paths with synthetic shape-only samples because these charts no longer emit false rule references. No production product/UI, C4–C8, C11, hierarchy, Wealth or AI rule/policy changes.

**Remaining limitations:** C5 producer's generated fact keys still exist inside the original linkage/completeness assessment, where they are historical producer-owned fact keys, not accepted aggregate upstream source references. Changing that producer/linkage contract (including the existing `sourceOccurrenceId` naming in linkage metadata and source completeness rules) requires a separate owner-approved contract; it is not represented as repaired. C6 condition-factor occurrences do not exist beyond actual aspect records. C4 MIXED weighted splitting may not supply an explicit original relationship reference. Legacy unscoped periods have no canonical stable ID; no period IDs fabricated. Existing mapper normalization and external-known source registry preserved. DR-05/DR-06 remain pending; legacy AI, manifestation and snapshot migration remains E-06. Scope is aggregate C9 provenance rather than a rewrite of all historical producer fields. Any chart with changed C11 confidence or conclusion remains blocked pending owner ruling.

**Changed files:** three production files listed in the table; Career interpreter test, C9 activation/integration tests, golden acceptance and planetary-influence E2E tests, two C9 trace snapshots, FIX-01 production baseline test, locale guard test, and `src/test/fixtures/cw01e03PreChangeBaseline.json`; this validation report. No private birth data added (the existing repository fixture supplies the chart; the new fixture stores regression assessment/period outputs only).

| Verification | Recorded result |
|---|---|
| E-02 A5 entry (isolated -t "E-02 A5") | 1 passed, 124 skipped; entry source before E-03; full interpreter suite reran on candidate. |
| Historical AI/CW-05 entry | 108 passed; no migration claimed. |
| Final focused Vitest: careerDasha, canonicalCareerEvidenceMapper, careerEvidenceMapper, evidenceContinuity, CareerDomainInterpreterV2, aiContextFactory, goldenCareerAcceptance, careerPlanetaryInfluenceE2E, careerFix01Baseline, careerDashaC9ActivationTrace, careerDashaReconciliationTrace, careerLocaleFieldGuard, dashaHierarchy | 22 files passed, 1,244 passed, 1 skipped (pre-existing skip), 0 failures; 48.22 s. Includes frozen 6,561-combination hierarchy test, four-date invariance, A5, continuity and FIX-01. |
| `npm run lint` | Completed on final local candidate (TypeScript, no errors). |
| `npm run build` | Completed on final local candidate (Vite; existing large-chunk warning). |
| `git diff --check` | Passed before report addition. |
| `npm test` | Attempted on earlier candidate; initial obsolete provenance expectations were identified and addressed in focused runs. Full suite interrupted by execution safety controls due to potential external geocoding of chart/location data. No completed full-suite result claimed; not retried. |
| CI, server verification, Gate-0, Browser Acceptance, exact-new-main merge | Not executed/verified here. No workflow IDs or release status invented. |

**Status:** implementation and the targeted engineering contract verified on the recorded source mirror; full engineering acceptance remains open pending safe owner full-suite execution and exact-merge verification. Domain approval: no new Jyotish rule, DR-05/DR-06 pending; owner approved provenance/diagnostic differences only, not confidence or conclusion changes. Release certification: not granted. Keep PR draft; no deployment or merge approval implied.

### E-03 review hardening (PR #236)

Review base: `d42d61cc43fc4739169608e189560903763e924a` (actual open PR head). Local source mirror: `2f285d2700bf76674c566e2d23abecacab16da40`; changed source blobs fetched at that ref and hash-verified. Review implementation candidate: `c2db208203c5030719137c1162ae1abb545592ca` (published GitHub commit); local implementation mirror: `efa52f916699038ebde8ef098047faa2e1e45af9`. Report-only successor is the child documenting this work; no production change is claimed in that child.

| Finding | Root cause | Resolution / regression |
|---|---|---|
| 1 — C5 global uniqueness | Yoga occurrence counting was limited to the requested planet. | Count all yoga evidence records (count aliases within one record once) and explicit occurrence fields on other horoscope objects. Cross-yoga or non-yoga collisions cannot be accepted as yoga sources; C5 aspect references cannot borrow a yoga ID either. Unique positive source survives actual C5 producer → C9 category and aggregate. Distinct object records count separately; repeated object references outside the yoga collection represent the same record, not a second producer. No arbitrary rule IDs, period IDs or reference arrays treated as occurrence IDs. |
| 2 — C6 category independence | All four arrays were required at extraction; one absent category suppressed all source IDs. | `planetaryInfluenceTrace.ts::buildPlanetaryInfluenceTrace` always emits four arrays from aspect resolver outputs, including empty resolved categories; absent arrays arise in incomplete/malformed historical inputs. Each present array contributes individually subject to duplicate and target/source ownership validation; absent categories, producer coverage and aspect diagnostic reasons are retained in trace-only provenance diagnostics. Empty arrays are assessed-empty, not unavailable. |
| 3 — C4 semantic owner | Unique string match was insufficient to establish weighted owner. | Reuse the existing pure `toDomainEvidence → classifyReasoningEvidence → deduplicateReasoningEvidence → canonicalToWeighted` projection of the supplied C4 occurrence (no new natal calculation). Verify exact semantic identity, rule, layer, direction, explicit source ownership, participant/house relationship and unique semantic owner. Ambiguous or unsupported MIXED split stays unresolved. |
| 4 — confidence blocking | Real chart regression could be masked by retaining inaccurate IDs. | Review-only `classifyCw01e03OwnerAcceptance` compares actual baseline/candidate confidence and conclusions, records before/after field differences and returns OWNER_RULING_REQUIRED. Synthetic complete C11 fixture removes only generated false references via production aggregation; actual C11 confidence changes HIGH→MEDIUM and is reported; no restoration, compensation or policy change. Four historical chart baselines use the same acceptance gate. |
| 5 — mechanism path | Candidate lookup could choose duplicate candidates or reuse a source row across candidates/participants. | Require exactly one candidate, exactly one matching occurrence across all supplied candidates, correct candidate provenance, mechanism/pattern ownership and exactly one applicable planet participant; shared/multi-participant rows are withheld rather than assigned to arbitrary planets. Tests for missing, duplicate, shared, cross-planet, multi-participant and valid inputs. |
| 6 — namespace guard | Aggregation's generated-ID exclusion could be mistaken for proof of provenance. | Explicit collision-guard comment; production callers construct validated contexts upstream and use the same assembly for current/selected. Passing the guard does not establish producer ownership. |
| 7 — scope identity | Exact object equality was undocumented. | Intentional assembly-local invariant: require the actual hierarchy member and matching declared level. Legacy unscoped periods cannot be identified by semantic equality, even if planet/level agree; copies do not establish membership. Test rejects copied member; existing selected-period contracts unchanged. |
| 8 — diagnostic granularity | Generic upstream-ID summary alone did not explain root failure. | Retain existing summary and existing linkage codes, add trace-only canonical provenance diagnostics distinguishing absent linkage, absent relationships, missing/duplicate occurrence, wrong relationship, unsupported C4 owner, ambiguous weighted owner and invalid owner; C6 coverage has explicit category names and source-status/reason details. Merged records union diagnostic details; no change to activation fields or confidence inputs. |
| 9 — positive control | Malformed fixture correctly produced no true references but negative-only coverage could conceal over-filtering. | Existing malformed aspect uses an invalid source planet, all four C6 source arrays empty, C5 yoga has no recorded source occurrence; generated fact keys cannot repair this. Existing real reference chart proves C6 validated incoming occurrence is preserved in MD condition category and the flat canonical source set; synthetic explicit yoga producer proves C5 pass-through end-to-end. |

Scope: no new Jyotish rules or role catalogue, no activation or hierarchy changes, no C11 policy changes, no C5/C6 producer rewrite. Historical C5 linkage fact keys, missing C6 factor occurrence IDs and unresolved C4 MIXED source ownership remain documented limitations; DR-05/DR-06 pending. Detailed diagnostics are trace-only, never adverse findings or confidence votes. Any actual changed C11 confidence/conclusion is blocked by owner acceptance; the deliberately induced HIGH→MEDIUM review test is not an actual changed chart and does not grant a policy approval.

**Review validation record:** final test-only assertion-alignment successor `7df4db1e29271508b287ce28cacee83f9b75fdbb` (local `ac5a8d1d1d17e2f317d25e8862587bf4cbf9b69e`), no production changes after `c2db2082`. Changed blobs verified when publishing.

- `npx vitest run src/domain/career/careerDasha/careerDashaIntegration.test.ts src/domain/career/CareerDomainInterpreterV2.test.ts -t E-03 --silent --maxWorkers 2`: 2 files, **20 passed, 331 skipped**, 66.16s, final production candidate. Includes four real-chart pre-change C9/C11 comparisons, positive C5/C6 controls, root semantics, explicit confidence-blocking case and mechanism inputs. No real-chart confidence/conclusion change observed in these fixtures.
- `npx vitest run src/domain/career/careerDasha/careerDashaIntegration.test.ts -t "keeps other periods and activation evidence unchanged" --silent`: **6 passed, 214 skipped**, 46.79s, test-only successor. Earlier integration run exposed six obsolete exact-evidence assertions (200 other tests passed in that file). Each now permits only the affected level's new trace diagnostics and explicitly preserves all sibling records and verdicts; no golden fixture was replaced. Earlier broad runs were stopped as superseded.
- `npm run lint`: passed on intermediate review source; later lint command succeeded and proceeded to Vite build. Exact final test-only successor lint separately queued.
- `npm run build`: passed (2,825 modules, 58.28s, Vite existing chunk-size/browser-externalization warnings).
- `git diff --check`: passed.
- Full root `npm test`: not retried here because the previous execution safety control blocked a potential external geocoding request involving chart/location data. Owner local execution is still required. No CI, server, Gate-0, browser or release certification claimed.
- Final four-suite baseline on test-only successor: `goldenCareerAcceptance.test.ts`, `careerFix01Baseline.test.ts`, `careerDashaActivation.test.ts`, `careerPlanetaryInfluenceE2E.test.ts`: **167 passed, 1 pre-existing skip, 0 failures**, 76.45s. This confirms the golden and FIX-01 chart acceptance contracts remain intact. Combined with targeted 20 and isolation 6, 193 distinct tests passed across these recorded runs.
- Broader six-file run (C9 integration/activation, full interpreter, golden, FIX-01 and planetary-influence E2E), launched before detail-only C6 successor and test-only assertion alignment: 5 files passed, 1 failed; 512 passed, 6 failed, 1 skipped (336.41s). All six failures were the previously described exact-evidence assertions, subsequently passing on the alignment successor (6/6). No exact-final full integration rerun is claimed; full integration and root acceptance remain open.

**Status:** all nine review changes implemented and targeted checks passed, including the golden/FIX-01 baseline. Full exact-successor engineering acceptance pending; owner approval and release certification remain separate. Keep PR open/draft and do not merge before owner verification.
