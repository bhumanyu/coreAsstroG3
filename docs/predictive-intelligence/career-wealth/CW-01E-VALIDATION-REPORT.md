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
