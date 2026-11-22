# Post-Gate-0 Career Intelligence Acceptance Audit

## Decision

**Gate-1: NO-GO.** Production orchestration is wired, but the golden-chart suite still has six distinct blocked cases (G01, G03, G06, G07, G08, G11). G07 owner authorization is now recorded; G06 remains independently blocked for lack of non-vacuous refinement acceptance. Exact-candidate full validation and browser acceptance remain pending, so the evidence is insufficient for sign-off.

`FAIL` below means the stated acceptance claim is not demonstrated by the current golden case; it does not, by itself, prove that the production implementation is incorrect. Current remediation changes tests, documentation, and E2E setup only; it does not change calculation logic, canonical C4–C11 conclusions, or Gate-0 data.

## Review basis and evidence provenance

- Current candidate base revision: `d8a00ea7c47e305c2c2a58eef72bd29c9bb2e591`; remediation worktree is uncommitted. No remote result can be attributed to this candidate worktree.
- Current targeted golden/C10 verification: PASS — 2 test files, 129 tests. The golden summary asserts 14 acceptance PASS, 1 unit PASS, 6 BLOCKED, and 0 FAIL.
- Targeted current-candidate Playwright `E08-S06` was attempted after a production build. The first-run/restored-state wait reached chart setup, but chart calculation did not produce `Unified Life Domain Analysis` within the journey timeout; Career-page browser acceptance remains unverified rather than silently marked PASS.
- Full `tsc --noEmit`, root `npm test`, Gate-0 suite, `check:imports`, production build, and browser suite have not yet been rerun on this candidate.
- Earlier local results and remote runs below are historical evidence for earlier revisions only. The exact-SHA [CI run](https://github.com/bhumanyu/coreAsstroG3/actions/runs/44997693262) and [browser acceptance run](https://github.com/bhumanyu/coreAsstroG3/actions/runs/44997693400) predate the first-run E2E helper correction; their failures are not current-candidate results.
- The 67 dasha cases are consistency evidence against the Gate-0 reference model, not independent full MD/AD/PD ground truth. The reference shares convention definitions with the engine, and later-level periods are derived. All 67 post-Swiss cases start in the same nakshatra; the flipped-nakshatra partition has zero cases and establishes no error claim for that partition.

### Commit-message traceability correction

Commit `69657703` is the Gate-1 remediation commit; its subject/message does not
describe its actual cohort-validation change. The cohort-validation implementation
is present in commit `80ad48e` (verified in the current history as a distinct
ancestor commit). This audit record supersedes the misleading commit association;
the repository is not rewritten with a rebase/amend, and no commit hash is
retroactively changed.

## P2-11G documentation reconciliation

| Documentation claim | Current source/test evidence | Audit status |
|---|---|---|
| Earlier P2-11G text said production disables dispositor contexts and G06 is blocked for that reason. | `CareerDomainInterpreterV2` passes `enableDispositorContexts: true`; G06 produces no mechanism candidate/refinement to accept. | **Superseded history.** G06 is blocked for lack of non-vacuous acceptance, not wiring. |
| Earlier text said the foundation has no production caller and G19 is blocked for lack of wiring. | The production interpreter invokes the foundation; G19 exercises its relationship-mapping path. | **Superseded history.** Current G19 status is PASS. |
| Older G06/G07/G19 matrix entries and summaries report “not implemented/no caller” as current state. | Wiring exists; G06 lacks a non-vacuous case; G07 has authorization but no accepted production qualified-mechanism output. | **Superseded rationale; current G06/G07 acceptance gaps remain.** |
| [P2-11G orchestration integration](../phase2/P2-11G-ORCHESTRATION-PRODUCTION-INTEGRATION.md) mixes original design notes with later production wiring. | Current interpreter invokes the foundation with contexts enabled; it separately invokes profession analysis and carries its result or typed failure into conclusion data. | **Reconciled by revision labels.** Direct consumption of `foundation.resolvedMechanisms` by profession analysis is not established. |
| Profession-producer consumption is deferred/not wired. | `buildCareerProfessionAnalysis` is called from the production interpreter; product mapping and the Career page consume the resulting projection. | **Outdated.** Producer integration exists; candidate non-emptiness/semantic quality still requires explicit acceptance. |
| Owner approval for non-dusthana mechanisms is implied by implementation or a passing test. | [P2-07D decision request](../phase2/P2-07D-NON-DUSTHANA-MECHANISM-DECISION-REQUEST.md) contains no durable owner authorization. There is no code-based substitute for that authorization. | **Genuinely blocked.** Do not treat production wiring or tests as owner approval. |
| Remote verification is pending. | The exact-SHA CI and browser runs have completed with failures. | **Outdated status.** Current status is FAIL, not pending. |

> **Superseding reconciliation (2026-11-22; current candidate base `d8a00ea7c47e305c2c2a58eef72bd29c9bb2e591`):** The old statements in this table about owner authorization being absent and remote verification being the current status are revision-scoped history. Non-dusthana qualification is **authorized by owner bhuma** on 2026-11-22; production qualified-mechanism output and G07 acceptance remain absent. The candidate worktree is uncommitted, so its full validation is pending. The revised P2-11G documents above retain earlier statuses only as superseded historical notes.

Historical text may remain for traceability only when scoped to a revision and explicitly marked superseded; it must not be presented as current production state.

## G01–G21 individual verification

Evidence source for the G matrix is [`goldenCareerAcceptance.test.ts`](../../src/domain/career/__tests__/goldenCareerAcceptance.test.ts), its fixture definitions in [`goldenCareerFixtures.ts`](../../src/domain/career/__tests__/golden/goldenCareerFixtures.ts), and the production interpreter where stated below. Scenario birth-detail overrides are empty, so the cases reuse the canonical chart and primarily vary `asOf`; this prevents several labels from creating the unavailable/conflicting inputs they imply.

| Case | Status | What is actually asserted / gap |
|---|---|---|
| G01 | **BLOCKED** | The distinct Vaishali chart produces MIXED/STRONG natal and MIXED/MIXED final output, not the required SUPPORT/STRONG C11 pair. No approved positive strong-natal chart is available. |
| G02 | **PASS** | Bokaro at 2040-01-01 asserts Mercury MD, Saturn AD, Jupiter PD, the challenging role/effect, and C9 source/root evidence through `interpretCareerV2`. |
| G03 | **BLOCKED** | The distinct Bokaro chart yields MIXED/INSUFFICIENT_DATA D10 and MIXED natal direction; it is not an approved conflicting-D10 fixture. |
| G04 | **PASS** | Both supporting and challenging evidence groups are populated and linked to the exact MIXED/MIXED C11 result. |
| G05 | **PASS (narrow)** | The real interpreter receives omitted Dasha input and the test checks unknown/non-negative behavior; no broader Dasha ground truth is implied. |
| G06 | **BLOCKED** | Production enables dispositor contexts, but the canonical chart emits no mechanism candidate or refinement to accept. This is independent of G07 authorization. |
| G07 | **BLOCKED** | Owner bhuma authorized non-dusthana mechanism qualification on 2026-11-22. No production qualified-mechanism output or acceptance fixture exists yet. |
| G08 | **BLOCKED** | The test asserts a specific Moon-linked semantic identity and its related identity, but no Lagna identity or explicit source/root lineage is exposed by production evidence. |
| G09 | **PASS (helper-level)** | The test injects a duplicate occurrence with the same semantic identity and asserts helper-level canonical dedup/merge without priority inflation. Production-orchestration dedup acceptance remains open; this case does not claim `interpretCareerV2` drives duplicate identities through its active evidence pipeline. |
| G10 | **PASS (two layers)** | Narrow namespace PASS: an occurrence ID is rejected as a root semantic reference. Semantic PASS: two distinct valid `identityKey` records form a cyclic/conflicting root arrangement and the root-link validator returns unresolved `ROOT_EVIDENCE_CYCLE` diagnostics. |
| G11 | **BLOCKED** | The Varun 2050 Saturn period does not activate career, but C9 still marks an active level career-relevant; unrelatedness is not established. |
| G12 | **PASS (projection contract)** | The production path exercises profession analysis and ProductAnalysis/Career view-model projection; candidates are checked for provenance while typed failure remains allowed. |
| G13 | **PASS** | The scenario removes D10 before calling `interpretCareerV2` and asserts the specific C10 D10 status is `UNAVAILABLE`. |
| G14 | **PASS (separate integration evidence)** | The golden assertion is limited, but the CAR-013 integration test injects a C11 result and verifies AI/product/view-model projection. This proves projection, not C11 computation. |
| G15 | **PASS (selected C11 projection)** | Repeated production runs compare a normalized subset of C11 fields. This is a bounded determinism check, not equality of the complete result object. |
| G16 | **PASS** | The test reverses actual horoscope record order for a second production call and compares normalized C11 and evidence outputs. |
| G17 | **PASS** | Valid temporal state is created first; malformed `context.asOf` is then passed to `interpretCareerV2`, where `analysisAsOfDate` throws. |
| G18 | **PASS (wiring/shape only)** | Production returns trajectory and event outputs with the expected shape and lineage. The arrays can be empty, so no event-specific taxonomy or non-empty event claim is established. |
| G19 | **PASS (foundation mapping)** | The production foundation and relationship-mapping path are exercised. Semantic identity-mapping gaps remain separate. |
| G20 | **PASS** | The test verifies CW-01 compatibility, including the reasoning version/trace and C11 direction fields it names. |
| G21 | **PASS (unit-level only)** | The career event-engine unit test supplies disjoint evidence IDs and expects no opportunity event. This is not end-to-end production orchestration evidence. |

## G07 owner authorization

**Decision: AUTHORIZED.** Owner **bhuma** authorized non-dusthana mechanism qualification on **2026-11-22**. This resolves the owner-decision prerequisite only. It does not establish a production qualified-mechanism output, alter canonical C4–C11 conclusions, or unblock G07 acceptance by itself. G07 remains **BLOCKED** until production behavior is present and exercised by an approved golden case. G06 remains independently **BLOCKED** for a non-vacuous refinement acceptance case.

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
| C10 | **Contract decision: `natalDirection === 'NEUTRAL'` means no natal promise.** `hasNatalCareerPromise('NEUTRAL', ...)` returns false, and `resolveCareerD10Qualification` exits `INSUFFICIENT_DATA` before `resolveD10Effect` is reached, even with strong D10. The helper's NEUTRAL branches remain unchanged and are unreachable by contract through the production resolver. | Resolved as a helper-vs-production reachability distinction. The C10 tests document helper behavior separately and assert the production resolver's early result; no canonical conclusion was changed. |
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
| Golden-case evidence gaps | `goldenCareerAcceptance.test.ts`, `goldenCareerFixtures.ts` (G01, G03, G06, G07, G08, G11) | Supply approved, discriminating inputs or production evidence; keep each case BLOCKED until its named behavior is actually exercised. Do not weaken expected values. |
| G07 production acceptance | G07 in `goldenCareerAcceptance.test.ts`; owner authorization above | Implement/identify the authorized production qualified-mechanism output and add a real acceptance case; authorization alone does not unblock G07. |
| B03 end-to-end acceptance incomplete | C10/D10 integration suites and golden acceptance suite | Add an approved full-path hierarchy case covering positive, conflicting, and unavailable D10 inputs. |
| Dasha ground truth limited | 67-case dasha artifact/reference comparison | Obtain independent MD/AD/PD known-answer evidence and a flipped-nakshatra case before making claims beyond consistency. |
| Exact-candidate validation incomplete | Current worktree; root/Gate-0/import checks and `e2e/journeys/critical-user-journeys.spec.ts` | Rerun `tsc --noEmit`, root tests, Gate-0, `check:imports`, build, and the complete browser suite after the first-run helper correction; obtain exact-SHA remote results after commit. |
| Dasha ground truth limited | 67-case dasha artifact/reference comparison | Obtain independent MD/AD/PD known-answer evidence and a flipped-nakshatra case before making claims beyond consistency. |

## Gate-1 sign-off

**Not approved.** Current production wiring and most individual cases are evidenced, but six G cases remain blocked and full candidate validation/browser acceptance has not yet been rerun. G01/G03 lack approved discriminating charts; G06 lacks a non-vacuous refinement case; G07 lacks authorized production output; G08 lacks exact source/root lineage; G11 does not prove unrelatedness. Reconsider Gate-1 only after those evidence gaps are closed and all required checks run on one exact candidate SHA.

