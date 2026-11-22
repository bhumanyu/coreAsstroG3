# Post-Gate-0 Career Intelligence Acceptance Audit

## Decision

**Gate-1: NO-GO.** Production orchestration is substantially wired, and several isolated B-layer behaviors have direct tests, but the golden-chart suite does not establish a number of behaviors claimed by its G-case names. G06 and G07 remain blocked for different reasons, the exact-SHA CI/browser acceptance is not green, and the available evidence is not sufficient for a Gate-1 sign-off.

`FAIL` below means the stated acceptance claim is not demonstrated by the current golden case; it does not, by itself, prove that the production implementation is incorrect. No career logic, fixtures, canonical C4–C11 conclusions, or Gate-0 data were changed in this audit.

## Review basis and evidence provenance

- Tested production revision: `main` at `4c47d50db172e60139eeb18fe96850f3d6afac89`.
- The worktree adds only presentation-contract tests and these audit documents; local verification therefore covers the same production sources, but the exact-SHA GitHub runs predate the local test corrections.
- Local evidence: Gate-0 suite 9 files / 81 tests passed; Gate-0 import-boundary check scanned 1,244 files and passed; `npm run lint` passed; root `npm test` passed with 389 files, 7,005 passed, 4 skipped.
- The production build passed. A local E08-S17 browser run reproduced the home-page wait failure before reaching the scenario: current Home presents `Enter your birth details to calculate your horoscope` and `Daily Snapshot`, while `openApp` still waits for `Unified Life Domain Analysis`.
- Exact-SHA [CI run](https://github.com/bhumanyu/coreAsstroG3/actions/runs/44997693262): lint passed; root tests failed on stale presentation assertions, so later Gate-0/import/bundle steps were skipped.
- Exact-SHA [browser acceptance run](https://github.com/bhumanyu/coreAsstroG3/actions/runs/44997693400): 26 failed / 1 passed. Failures repeatedly time out waiting for `Unified Life Domain Analysis` and, in the shared-chart journey, `A shared chart is available to load`.
- The browser suite is not valid career-presentation acceptance in its current form: its shared `openApp` helper expects an analysis heading before first-run birth details are entered. E08-S17 fails at this helper on the local production build, before chart export or career UI is reached. The E2E harness was outside this presentation-scoped pass and remains an explicit follow-up.
- The 67 dasha cases are consistency evidence against the Gate-0 reference model, not independent full MD/AD/PD ground truth. The reference shares convention definitions with the engine, and later-level periods are derived. All 67 post-Swiss cases start in the same nakshatra; the flipped-nakshatra partition has zero cases and establishes no error claim for that partition.

## P2-11G documentation reconciliation

| Documentation claim | Current source/test evidence | Audit status |
|---|---|---|
| [P2-11G golden acceptance](../phase2/P2-11G-GOLDEN-CHART-ACCEPTANCE.md) says production disables dispositor contexts, and that G06 is blocked for that reason. | `CareerDomainInterpreterV2` passes `enableDispositorContexts: true` to the foundation. The G06 chart produces zero mechanism candidates, so its permissive assertions can pass without exercising a refined mechanism. | **Outdated rationale.** G06 remains blocked, but because its golden case is vacuous, not because contexts are disabled. |
| The same document says the foundation has no production caller and G19 is blocked for lack of wiring. | The production interpreter invokes the foundation and consumes its mechanism candidates; G19 exercises the foundation and relationship-mapping path. | **Outdated.** Keep as historical only, not current status. |
| Older G06/G07/G19 matrix entries and summaries report “not implemented/no caller” as current state. | Current production wiring is present; G06 still lacks non-vacuous acceptance and G07 lacks durable owner authorization. | **Partly outdated, partly genuinely blocked.** Replace old wiring rationale; retain G06/G07 blockers with current reasons. |
| [P2-11G orchestration integration](../phase2/P2-11G-ORCHESTRATION-PRODUCTION-INTEGRATION.md) combines “not implemented/default false” statements with later corrections and current wiring descriptions. | Current interpreter passes `true`, calls the foundation, and consumes mechanism candidates. It calls the profession producer and passes its result or typed failure into conclusion data. | **Contradictory/outdated sections.** The current code is authoritative; consolidate the document around it. |
| Profession-producer consumption is deferred/not wired. | `buildCareerProfessionAnalysis` is called from the production interpreter; product mapping and the Career page consume the resulting projection. | **Outdated.** Producer integration exists; candidate non-emptiness/semantic quality still requires explicit acceptance. |
| Owner approval for non-dusthana mechanisms is implied by implementation or a passing test. | [P2-07D decision request](../phase2/P2-07D-NON-DUSTHANA-MECHANISM-DECISION-REQUEST.md) contains no durable owner authorization. There is no code-based substitute for that authorization. | **Genuinely blocked.** Do not treat production wiring or tests as owner approval. |
| Remote verification is pending. | The exact-SHA CI and browser runs have completed with failures. | **Outdated status.** Current status is FAIL, not pending. |

Historical text may remain for traceability if it is explicitly labeled with its revision and superseded status; it must not be presented as current production state.

## G01–G21 individual verification

Evidence source for the G matrix is [`goldenCareerAcceptance.test.ts`](../../src/domain/career/__tests__/goldenCareerAcceptance.test.ts), its fixture definitions in [`goldenCareerFixtures.ts`](../../src/domain/career/__tests__/golden/goldenCareerFixtures.ts), and the production interpreter where stated below. Scenario birth-detail overrides are empty, so the cases reuse the canonical chart and primarily vary `asOf`; this prevents several labels from creating the unavailable/conflicting inputs they imply.

| Case | Status | What is actually asserted / gap |
|---|---|---|
| G01 | **FAIL** | The production interpreter is called, but assertions permit broad strengths and the canonical result is `MIXED`; the “strong natal support” claim is not established by that output. Tighten the fixture and assert the intended C11 direction/strength pair. |
| G02 | **FAIL** | The production path is called, but the allowed Dasha outcomes include non-challenge and unknown states. The “challenging Dasha” claim is not discriminated. Assert the intended Dasha role/effect and its source evidence. |
| G03 | **FAIL** | No distinct D10-conflict input is created and the test does not assert D10 conflict. Add an approved conflicting D10 fixture and assert C10 qualification/effect without changing C11 policy. |
| G04 | **FAIL** | Polarity evidence is collected, but the test does not assert that both required polarity groups are populated or linked to the expected C11 result. |
| G05 | **PASS (narrow)** | The real interpreter receives a scenario with Dasha omitted and the test checks unknown/non-negative behavior. It does not establish any broader Dasha-ground-truth claim. |
| G06 | **BLOCKED** | Production enables dispositor contexts, but the canonical chart yields zero mechanism candidates; the assertions can pass vacuously. The non-dusthana authorization question is separate and must not be inferred from this case. |
| G07 | **BLOCKED** | No durable owner authorization for non-dusthana mechanisms is recorded. Keep the case blocked until the owner decision is documented; do not infer authorization from a unit test. |
| G08 | **FAIL** | The test checks generic provenance presence, not the required Lagna/Moon source semantics. Assert the exact source identities and lineage consumed by production. |
| G09 | **FAIL** | The scenario does not inject duplicate semantic evidence, so it does not prove duplicate collapse/deduplication behavior. Add repeated-source evidence and assert the production identity result. |
| G10 | **FAIL** | No identity mismatch is injected; checking that identity keys exist does not establish mismatch handling. Inject a conflicting identity and assert it remains unresolved/blocked as required. |
| G11 | **FAIL** | The scenario does not establish that its Dasha is unrelated to the natal evidence. Add explicit unrelated Dasha inputs and assert exclusion from the production result. |
| G12 | **PASS (projection contract)** | The production path is exercised through profession analysis and ProductAnalysis/Career view-model projection; emitted candidates are checked for provenance, while typed failure is allowed. It does not claim that every chart must produce candidates. |
| G13 | **FAIL** | The case does not actually remove D10 input; it therefore does not prove unavailable-D10 qualification behavior. Supply a missing-D10 scenario and assert the specific C10 status. |
| G14 | **PASS (separate integration evidence)** | The golden assertion is limited, but the CAR-013 integration test injects a C11 result and verifies AI/product/view-model projection. This proves projection, not C11 computation. |
| G15 | **PASS (selected C11 projection)** | Repeated production runs compare a normalized subset of C11 fields. This is a bounded determinism check, not equality of the complete result object. |
| G16 | **FAIL** | The test does not permute its inputs; it cannot establish permutation invariance. Add a real reordered-input run and compare normalized outputs. |
| G17 | **BLOCKED** | The malformed temporal input throws during context/temporal setup before `interpretCareerV2` is entered. This is not a production-interpreter failure-path acceptance test. |
| G18 | **PASS (wiring/shape only)** | Production returns trajectory and event outputs with the expected shape and lineage. The arrays can be empty, so no event-specific taxonomy or non-empty event claim is established. |
| G19 | **PASS (foundation mapping)** | The production foundation and relationship-mapping path are exercised. This does not close the separate semantic identity-mapping gaps. |
| G20 | **PASS** | The test verifies CW-01 compatibility, including the reasoning version/trace and C11 direction fields it names. |
| G21 | **PASS (unit-level only)** | The career event-engine unit test supplies disjoint evidence IDs and expects no opportunity event. The golden harness records a unit-level pass; it is not end-to-end production orchestration evidence. |

## Production call graph and authority boundaries

1. [`ProductAnalysisService.analyzeRun`](../../src/product/analysis/productAnalysisService.ts) awaits `ensureSwissEphemerisAdapter()` before the synchronous chart/analysis path, then calls the life-analysis product runner.
2. The life-analysis runner dispatches through the domain-interpreter registry to [`CareerDomainInterpreterV2`](../../src/domain/career/CareerDomainInterpreterV2.ts), which invokes `interpretCareerV2`.
3. `interpretCareerV2` composes the canonical C4–C8 foundation, refinement/C9, D10/C10 qualification, and the canonical C11 final analysis. C11 remains the final authority; no downstream B-layer projection replaces its conclusion.
4. The interpreter then produces B01 analytical axes, B02 outcome qualification, B04 profession analysis, and B06 timeline/trajectory outputs. Profession analysis is passed into conclusion data as a result or typed failure.
5. Product mapping derives B05 pathway potential from B02 outcome data in [`productAnalysisMapper.ts`](../../src/product/analysis/productAnalysisMapper.ts). [`CareerPage.tsx`](../../src/pages/CareerPage.tsx) renders the profession, pathway, outcome, and timeline sections when supplied by the view model.

The production wiring is real; acceptance evidence is uneven. Tests for a producer or mapper do not establish that a specific golden scenario activates it, and owner authorization is not derivable from this call graph.

## C4–C11 assessment

| Layer | Production integration and authority | Audit assessment |
|---|---|---|
| C4–C8 | Built by the canonical career foundation and passed into refinement and downstream analysis. | Wired. Several individual G-case assertions do not prove their named evidence combinations; see G01/G04/G06/G08–G10. |
| C9 | Canonical relationship/effect evidence feeds Dasha interpretation and career presentation. | Wired; presentation labels now use resolved copy. The Dasha comparison remains consistency evidence, not independent full-period ground truth. |
| C10 | D10 qualification is resolved before final C11 analysis. `hasNatalCareerPromise('NEUTRAL', ...)` returns false, so `resolveCareerD10Qualification` exits `INSUFFICIENT_DATA` before `resolveD10Effect` is reached. The helper unit result `resolveD10Effect('NEUTRAL', 'SUPPORT') === QUALIFIES` is therefore unreachable through that production resolver. | Discrepancy is about reachability, not contradictory helper math. The production resolver is authoritative; tests/documentation should distinguish helper behavior from reachable C10 behavior. |
| C11 | `buildCareerFinalAnalysis` is the canonical final classifier; product/AI/view-model code projects the returned result. | Authority boundary is preserved. CAR-013 establishes projection only; G15 establishes selected-field repeatability only. No C11 conclusion was changed. |

## B01–B06 production integration

| Layer | Production implementation and dependency | Evidence and remaining limit |
|---|---|---|
| B01 — analytical axes | Invoked by `interpretCareerV2`; consumes canonical foundation/C11 and timing evidence. Sustainability remains explicitly unavailable where required evidence is absent. | Axis unit/integration tests and V2 output test exist. Not all golden cases assert each axis or its provenance. |
| B02 — outcome qualification | Invoked by `interpretCareerV2`; consumes axes, C11, trajectory/events, Dasha, optional profession analysis, and observed outcomes. | Outcome tests and V2 integration exist. Observed outcomes are not independently captured for all golden cases; do not interpret as calibrated probability or guarantee. |
| B03 — D1/D10 hierarchy | Implemented through C10 qualification and C11 authority boundaries rather than a standalone B03 producer stage. | C10/D10 integration tests exist. No standalone B03 end-to-end golden case proves the complete hierarchy under positive, conflicting, and unavailable inputs. |
| B04 — profession ranking | `buildCareerProfessionAnalysis` consumes expression/mechanism, C10, evidence, and C11 direction; called by the production interpreter. | Ranking and producer tests exist; G12 exercises production projection. Candidate presence/quality still needs explicit golden assertions. |
| B05 — pathway potential | `productAnalysisMapper` derives pathway analysis from B02; mapped product data is rendered by `CareerPage`. | Mapper and component tests exist. This is a downstream projection, not an independent outcome source; G12 does not establish all pathway semantics. |
| B06 — career timeline | Built by the interpreter from axes/outcomes, trajectory/events, and timing evidence, then mapped and rendered. | Engine, mapper, and component tests exist. Event-specific taxonomy is not validated; unvalidated categories remain unavailable and may yield no specific event candidates. |

## Gap register

| Gap | Exact evidence location | Required remediation before Gate-1 |
|---|---|---|
| P2-11G status contradictions | The two P2-11G documents listed above | Reconcile current status; clearly label superseded historical sections and update the failed remote-verification status. |
| Weak/vacuous golden cases | `goldenCareerAcceptance.test.ts`, `goldenCareerFixtures.ts` (G01–G04, G06, G08–G13, G16) | Add distinct approved inputs and assertions that prove each case’s named behavior through the production caller. Do not loosen expected values to pass. |
| Owner authorization absent | P2-07D decision request and G07 | Obtain and record the owner decision; until then keep G07 blocked and do not infer authorization. |
| Temporal failure misses production caller | G17 in `goldenCareerAcceptance.test.ts` | Exercise an error arising inside or at the production interpreter boundary, or label this case as setup validation only. |
| B03 end-to-end acceptance incomplete | C10/D10 integration suites and golden acceptance suite | Add an approved full-path hierarchy case covering positive, conflicting, and unavailable D10 inputs. |
| Dasha ground truth limited | 67-case dasha artifact/reference comparison | Obtain independent MD/AD/PD known-answer evidence and a flipped-nakshatra case before making claims beyond consistency. |
| C10 neutral reachability discrepancy | C10 resolver, helper test, and `GATE-A-CALL-GRAPH.md` | Keep helper-level and production-resolver expectations distinct; decide whether the current early exit is intended before changing any canonical conclusion. |
| Exact-SHA CI/browser acceptance not green | GitHub Actions runs linked above; `e2e/journeys/critical-user-journeys.spec.ts` | Commit the presentation-test corrections and rerun CI. Reconcile the E2E first-run setup with the current Home/birth-details flow, then rerun browser acceptance on that exact commit; current failures do not reach career presentation. |

## Gate-1 sign-off

**Not approved.** The production call graph and B-layer projections exist, and local lint, root tests, and Gate-0 tests pass, but acceptance evidence does not support the required G01–G21 claims as a set. G06/G07/G17 remain blocked, multiple golden claims are under-asserted or use the canonical chart without the required input variation, and exact-SHA browser acceptance failed before reaching the career UI because its shared first-run setup is stale. Reconsider Gate-1 only after the gaps above are closed and new evidence is generated on one exact candidate SHA.

