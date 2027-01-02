# Career test failure recovery — PR-261A

Status: **STAGE 1 COMPLETE — runtime matrix complete; 261B P2/C8 audit complete.** Jupiter remains an open P2 attribution defect; no C9 or C8 rule change is authorized by this audit. This recovery is independent of PR #261, which is already merged at the frozen head. No change to that PR.

## 1. Exact revisions and execution environment

| Role | SHA |
|---|---|
| Frozen current main | `94633421424680462ec172f9a66252fecdb90b02` |
| First parent (PR #260 merge) | `0196f5f6be6a7a881356f07f019e42f2fbecfed9` |
| Before structural identity changes | `0d7e2d26646dd61ecf0a6cd8733e8227aaa7caef` |
| Before relationship qualification | `0ee6e8ef8cc5798ccd41eda89caa6a85ad676df6` |

Owner-reported baseline: 29 failing files, 58 failing tests. This is a reported count, not a completed local reproduction. Node v24.24.0, npm 11.21.3, Vitest 4.1.11 (matches lockfile), Linux; isolated worktrees, existing dependency directory linked, no lockfile changes. Full current/parent runs with JSON reporters were initiated; network-sensitive execution was subsequently blocked by the execution safety boundary. A fixture-only rerun with a process-local real-network block and a 120000 ms hook timeout was started on both SHAs. This does not edit application code. The first focused attempt encountered a 10000 ms setup-hook timeout on STANDARD under concurrent execution, so that attempt is not evidence of a semantic failure. Canonical mapper tests and MISSING_EVIDENCE in that attempt passed (306 passed, 5 skipped, one failed suite).

## 2. Source-level identity audit

| Revision | C4 source facets | C4–C7 semantic records | Raw domain rows | Jupiter MD | C11 status / confidence |
|---|---:|---:|---:|---|---|
| `0ee6e8e` | 12 | 12 | 26 | ACTIVATES | MIXED / MEDIUM |
| `0d7e2d2` | 51 | 43 | 59 | DOES_NOT_ACTIVATE | MIXED / MEDIUM |
| `9463342` | 51 | 43 | 59 | DOES_NOT_ACTIVATE | MIXED / MEDIUM |

Actual STANDARD producer captures from the three named revisions; fixture-only read of the existing golden production pipeline. MISSING_EVIDENCE contains no natal rows in these captures.

a7f6a54 introduces relationship qualification and sixth-house facets; 4698fe7 correlates the facets as one fact. 8b670791 removes qualification state from the structural occurrence key, preventing separate IDs for changing state. ed627d15 keeps input occurrence identity in the MIXED projection key so disagreement validation can inspect distinct occurrences. bb96498 adds exact parent lineage in the shared weighted C4 projection. The raw mapper deliberately preserves both polarized occurrences rather than emitting a new combined occurrence; `deduplicateReasoningEvidence` groups them as one semantic MIXED record with max weight. The old mapper note claiming the raw mapper itself merges both into one record was inaccurate. The present fixture update is restricted to natal IDs; other evidence and conclusion expectations remain pinned pending PR-261B.

All 51 C4 source facets have exactly one weighted owner in the STANDARD capture, and all 43 owners have exactly one (38) or two (five MIXED) raw rows. Eight shared sixth-house owners each retain both source facets, which are not counted as separate facts. There are no duplicate raw occurrence IDs or semantic-owner duplicates in this capture. Of 43 owners, 34 are neutral, five mixed, and four supportive. Neutral contextual/insufficiently qualified rows are not directional findings. Existing `normalizeSourceIds` still substitutes underscores in relatedEvidenceIds; this is an inherited compatibility limitation, not evidence of exact occurrence ownership. The audit uses the actual upstream IDs in `natal.evidence.sourceIds`, not normalized strings.

### Per-owner disposition (STANDARD)

The exact ordered IDs are pinned in the Phase 5B acceptance fixture. The table classifies every natal row by actual producer ownership. For each MIXED owner, both polarity rows have the same semantic key; the tuple includes the actual weighted representative and both polarities are retained. A correlated sixth-house owner has two distinct C4 facets, one weighted owner. All other rows are one-to-one producer projections.

| Semantic owner | Actual source facet(s) | Raw polarity / count | Disposition |
|---|---|---|---|
| `CAREER_STRUCTURAL_COMMON_LORD_5_12_VENUS_VENUS___CAREER` | `CAREER_STRUCTURAL:COMMON_LORD:5:12:VENUS:VENUS:::CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SIXTH_HOUSE` | `CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::ADVERSITY_DISPUTE`<br>`CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::EMPLOYMENT_SERVICE` | SUPPORTING / 1 | distinct source, one row; correlated sixth-house facets |
| `CAREER_STRUCTURAL_COMMON_LORD_7_10_JUPITER_JUPITER___CAREER` | `CAREER_STRUCTURAL:COMMON_LORD:7:10:JUPITER:JUPITER:::CAREER` | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_COMMON_LORD_8_9_SATURN_SATURN___CAREER` | `CAREER_STRUCTURAL:COMMON_LORD:8:9:SATURN:SATURN:::CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_EXCHANGE_1_12_MERCURY_VENUS_1_12_CAREER` | `CAREER_STRUCTURAL:EXCHANGE:1:12:MERCURY:VENUS:1:12:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_1_8_MERCURY_SATURN_7_12_CAREER` | `CAREER_STRUCTURAL:HOUSE_ASPECT:1:8:MERCURY:SATURN:7:12:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_1_9_MERCURY_SATURN_12_7_CONTEXT` | `CAREER_STRUCTURAL:HOUSE_ASPECT:1:9:MERCURY:SATURN:12:7:CONTEXT` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_10_JUPITER_SUN_11_11_CAREER` | `CAREER_STRUCTURAL:HOUSE_ASPECT:3:10:JUPITER:SUN:11:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_11_MARS_SUN_8_11_CAREER` | `CAREER_STRUCTURAL:HOUSE_ASPECT:3:11:MARS:SUN:8:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_6_MARS_SUN_8_11_SIXTH_HOUSE` | `CAREER_STRUCTURAL:HOUSE_ASPECT:3:6:MARS:SUN:8:11:ADVERSITY_DISPUTE`<br>`CAREER_STRUCTURAL:HOUSE_ASPECT:3:6:MARS:SUN:8:11:EMPLOYMENT_SERVICE` | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_7_JUPITER_SUN_11_11_CONTEXT` | `CAREER_STRUCTURAL:HOUSE_ASPECT:3:7:JUPITER:SUN:11:11:CONTEXT` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_5_7_JUPITER_VENUS_1_11_CONTEXT` | `CAREER_STRUCTURAL:HOUSE_ASPECT:5:7:JUPITER:VENUS:1:11:CONTEXT` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SIXTH_HOUSE` | `CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:ADVERSITY_DISPUTE`<br>`CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:EMPLOYMENT_SERVICE` | SUPPORTING / 1 | distinct source, one row; correlated sixth-house facets |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_7_10_JUPITER_JUPITER_11_11_CAREER` | `CAREER_STRUCTURAL:HOUSE_ASPECT:7:10:JUPITER:JUPITER:11:11:CAREER` | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_7_12_JUPITER_VENUS_1_11_CAREER` | `CAREER_STRUCTURAL:HOUSE_ASPECT:7:12:JUPITER:VENUS:1:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_8_9_SATURN_SATURN_7_7_CAREER` | `CAREER_STRUCTURAL:HOUSE_ASPECT:8:9:SATURN:SATURN:7:7:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:CAREER` | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_11_MARS_SUN_8_11_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:3:11:MARS:SUN:8:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_6_MARS_SUN_8_11_SIXTH_HOUSE` | `CAREER_STRUCTURAL:LORD_ASPECT:3:6:MARS:SUN:8:11:ADVERSITY_DISPUTE`<br>`CAREER_STRUCTURAL:LORD_ASPECT:3:6:MARS:SUN:8:11:EMPLOYMENT_SERVICE` | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_8_SATURN_VENUS_7_1_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:5:8:SATURN:VENUS:7:1:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_9_SATURN_VENUS_1_7_CONTEXT` | `CAREER_STRUCTURAL:LORD_ASPECT:5:9:SATURN:VENUS:1:7:CONTEXT` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_SIXTH_HOUSE` | `CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:ADVERSITY_DISPUTE`<br>`CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:EMPLOYMENT_SERVICE` | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact; correlated sixth-house facets |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_7_JUPITER_MARS_8_11_SIXTH_HOUSE` | `CAREER_STRUCTURAL:LORD_ASPECT:6:7:JUPITER:MARS:8:11:ADVERSITY_DISPUTE`<br>`CAREER_STRUCTURAL:LORD_ASPECT:6:7:JUPITER:MARS:8:11:EMPLOYMENT_SERVICE` | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_11_JUPITER_MARS_8_11_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:7:11:JUPITER:MARS:8:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_8_JUPITER_SATURN_7_11_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:7:8:JUPITER:SATURN:7:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_9_JUPITER_SATURN_11_7_CONTEXT` | `CAREER_STRUCTURAL:LORD_ASPECT:7:9:JUPITER:SATURN:11:7:CONTEXT` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_9_10_JUPITER_SATURN_11_7_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:9:10:JUPITER:SATURN:11:7:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_9_12_SATURN_VENUS_1_7_CAREER` | `CAREER_STRUCTURAL:LORD_ASPECT:9:12:SATURN:VENUS:1:7:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_CAREER` | `CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:CAREER` | SUPPORTING / 1 | distinct source, one row |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SIXTH_HOUSE` | `CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:ADVERSITY_DISPUTE`<br>`CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:EMPLOYMENT_SERVICE` | SUPPORTING / 1 | distinct source, one row; correlated sixth-house facets |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_3_10_JUPITER_SUN_11_11_CAREER` | `CAREER_STRUCTURAL:LORD_CONJUNCTION:3:10:JUPITER:SUN:11:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_3_7_JUPITER_SUN_11_11_CONTEXT` | `CAREER_STRUCTURAL:LORD_CONJUNCTION:3:7:JUPITER:SUN:11:11:CONTEXT` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_1_5_MERCURY_VENUS_12_1_CONTEXT` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:1:5:MERCURY:VENUS:12:1:CONTEXT` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_CAREER` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:CAREER` | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_CAREER` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_3_11_MARS_SUN_8_11_CAREER` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:3:11:MARS:SUN:8:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_SIXTH_HOUSE` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:ADVERSITY_DISPUTE`<br>`CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:EMPLOYMENT_SERVICE` | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_7_11_JUPITER_MARS_8_11_CAREER` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:7:11:JUPITER:MARS:8:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_7_8_JUPITER_SATURN_7_11_CAREER` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:7:8:JUPITER:SATURN:7:11:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_7_9_JUPITER_SATURN_11_7_CONTEXT` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:7:9:JUPITER:SATURN:11:7:CONTEXT` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_CAREER` | `CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:CAREER` | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |

## 3. C9 activation regression trace

| Input fact | 0ee6e8e | 0d7e2d2 / 9463342 |
|---|---|---|
| Planet and period | JUPITER MD, same original interval/identity | unchanged |
| C5 relevance / C6 condition | PRIMARY / MODERATE | PRIMARY / MODERATE |
| C4 established promise | true | true |
| Expression analysis | EXECUTED, 0 rows attributed to Jupiter | EXECUTED, 4 rows, candidate-only |
| Qualification eligibility | DIRECT | NONE |
| C9 result | SUPPORT / ACTIVATES | NEUTRAL / DOES_NOT_ACTIVATE |

C9 rule source is byte-identical across these captures. The existing primary fallback requires an actually empty expression list; candidate-as-absent is explicitly not approved (CW-01 decision D-07). The changed upstream graph has a larger connected network and different expression candidates. The cause predates 8b670791 and ed627d15; trace a7f6a54 and its qualification follow-ups. Do not change the fallback or record the new Dasha effect as approved until P2 graph/participant attribution is reviewed in PR-261B. The previous C11 status/confidence are unchanged on this synthetic chart; this alone is insufficient for general confidence invariance.

## 4. Remaining failure groups / stage boundaries

| Group | Current evidence | Next step |
|---|---|---|
| C4–C7 identity | Captures above, fixture natal IDs stale | PR-261A contract guard and independent natal acceptance |
| C9 activation/reconciliation | Candidate-only input changes existing fallback | PR-261B trace P2 and C8; keep C9 rules frozen |
| C10 D10 qualification | No runtime disposition yet | PR-261B distinguish C10 producer from C4 input change |
| C11 synthesis/confidence | STANDARD status/confidence stable in captures | PR-261B compare conclusions and coverage before approving any fixture change |
| DTO/mapper and UI | No runtime disposition yet | PR-261B evaluate production versus stale fixture; preserve C11 authority |
| P2 pattern/mechanism evidence | Expanded source graph and disjoint expression IDs | PR-261B verify graph facts, contextual edge eligibility, pattern provenance and participant roles |
| Snapshots | Not updated | PR-261C only after semantic review |

## 5. Acceptance and outstanding validation

Engineering verification: pending. Domain approval: existing approved rules only, no new approval. Release certification: not claimed. Do not merge while the baseline and regression list are incomplete. The two previously dispositioned PBA-10 failures are not automatically classified as unrelated in this run; comparison and reproduction are still required.

Commands to record after implementation (use the standard Vitest config; repository has no vitest.config.ts):

```sh
npx vitest run --config vitest.standard.config.ts src/domain/career src/product/analysis
npm test
npx tsc --noEmit
npm run lint
npm run build
git diff --check
```

No snapshots regenerated. No changes to C9 activation, C11 scoring, qualification or Wealth.

### PR-261A targeted implementation check

The natal-only regression test was executed with the process-local network block and the standard config (120000 ms setup-hook cap). The staged implementation subsequently committed as `c7479c44e0dfba446102d23757b231441a540d2a` has the same source/test content as the executed tree. Output:

```text
Test Files  1 passed (1)
Tests       2 passed | 10 skipped (12)
Duration    86.87s
```

The ten skips were deliberate `-t 'preserves distinct structural facets'` filtering, not suite-wide acceptance. Both STANDARD and MISSING_EVIDENCE passed. The complete Phase 5B contract continues to require its existing non-natal assertions; those have not been loosened.

### Additional isolation findings

The exact expanded-input change is `a7f6a543ba0a8ed5785a58aa10d54c51fbe59e05` in `buildCareerStructuralReasoning` (`careerStructuralReasoningIntegration.ts`): `...(portfolio.secondary ?? [])` extends the C4 house-pair enumeration. The unchanged `buildCareerGraphFactsFromStructural` in `careerGraph/careerAstroGraphAdapter.ts` translates all C4 relationship rows into graph facts without considering their qualification/context facet. `canonicalCareerFoundationBuilder.ts` consumes these facts to build networks and patterns; the new larger network yields new C8 candidates. The exact downstream C9 branch is `resolveCareerDashaPlanetDirection` in `careerDashaActivationRules.ts`: PRIMARY + adequate condition + EXECUTED but candidate-only/non-empty expressions does not satisfy the approved empty-expression fallback. Thus the observed activation flip is an upstream candidate-set difference, not evidence-ID generation or a change in the C9 rules. Before changing any fixture for that effect, PR-261B must decide whether contextual graph edges may legitimately establish these candidates. No new approval inferred.

The local type-check command `tsc --noEmit` was attempted on the stage-A tree, but terminated with exit 137 (process killed under concurrent resource pressure), no compiler report. It is not a pass or a TypeScript failure. Final type-check/lint/build still required.

### Runtime retry and type-check follow-up

Both initial offline full runs terminated with exit 137 before producing a JSON report. These are environment/resource failures, not a classified 58-test regression roster. An explicit single-worker retry with `--maxWorkers=1 --no-file-parallelism --hookTimeout 120000` and a real-network block was started on each frozen SHA. The first completed file in each run, `careerDashaIntegration.test.ts`, passed all 220 tests (parent 75.269 s; current 78.360 s). Full-suite completion was still pending at this observation.

A lower-concurrency `tsc --noEmit` retry returned actual diagnostics: six implicit-any errors in the new natal guard (fixed with the explicit `CareerNatalAnalysis` type) and one pre-existing TS2352 in the PR #261 C4 lineage test (the synthetic MD omitted `active` and three mandatory evidence-reference arrays). The fixture now supplies those required fields explicitly without altering production activation. The subsequent type-check and focused test retry were started; results must be recorded before closing this PR.

The corrected test source at local commit `3794abb` (remote implementation commit `7558563e7b745eb5c41cf9897fb4211b311fcc50`, identical tracked tree for source/tests) passed the repeated type-check (exit 0, no diagnostics). Focused fixture retry: 2 test files passed, 4 tests passed, 32 intentionally filtered, 27.64 s. The focus matched the two natal cases and relevant mixed/lineage cases. This is not the full root suite, not a waiver of the original 58 failures, and not release acceptance.

## 6. Completed runtime failure matrix — PR-261B

### 6.1 Commands and actual summaries

| Run | Command | Result |
|---|---|---|
| Current `d99336c0` | `& .\node_modules\.bin\vitest.cmd run --config vitest.standard.config.ts --maxWorkers=2` | Exit 1; 27 failing files, 480 passing files, 56 failing tests, 10037 passing tests, 5 skipped; 1249.02 s. |
| Parent of `a7f6a543`, `0ee6e8e` | isolated worktree; `& .\node_modules\.bin\vitest.cmd run --config vitest.standard.config.ts --maxWorkers=2` | Exit 1; 2 failing files, 504 passing files, 4 failing tests, 10061 passing tests, 5 skipped; 941.88 s. |

The parent run did not reproduce the 58-count report in full: it has 4 failing tests. The current run has 56 failing tests. The exact parent/current union is the original 58-failure roster; overlapping parent/current failures remain baseline-failing. No external-network suite was excluded. The parent worktree used an isolated checkout and the existing dependency directory through a junction.

### 6.2 Category disposition

| Category | Count | Definition and disposition |
|---|---:|---|
| Baseline-failing | 4 | Fails at parent `0ee6e8e` and remains in the current run. These are not blocked by 261B and do not acquire a new fixture rationale. |
| Explained-by-identity-expansion | 54 | Current-only failures whose assertions pin pre-expansion evidence IDs or the stale Jupiter activation introduced by the `a7f6a543` relationship graph. IDs require per-ID or per-fixture justification under 261A/261B; no code rule may be changed merely to suppress the failure. |
| Unexplained | 0 | No proven DTO/UI or other independent regression remains after the parent/current diff and P2/C8 audit. Remaining assertion changes are traceable to identity expansion or stale Jupiter attribution. |

### 6.3 Baseline-failing tests

| Test file | Test count | Disposition |
|---|---:|---|
| `src/product/analysis/productAnalysisService.integration.test.ts` | 2 | Baseline-failing at parent; not a regression from `a7f6a543`. |
| `src/product/analysis/__tests__/careerPhase5bCanonicalAcceptance.test.ts` | 2 | Baseline-failing at parent; the remaining Phase 5B assertions require the same implementation/audit evidence before update. |

### 6.4 Identity-expansion and P2/C8 current failures

The 54 current-only/overlap failures are grouped below by failing file. This grouping accounts for every 58-failure roster entry: 4 baseline rows plus 54 current identity/P2/C8 rows.

| Failure group | Classification / required action |
|---|---|
| `src/product/analysis/__tests__/careerPhase5bCanonicalAcceptance.test.ts` | Parent baseline overlap plus identity/fixture rows; preserve stale Jupiter activation until P2 attribution disposition; update only justified evidence IDs. |
| `src/domain/career/CareerDomainInterpreterV2.test.ts` | Identity-expansion/C9/C11 trace expectations; no C9 rule change. |
| `src/domain/career/__tests__/goldenCareerAcceptance.test.ts` | Golden evidence-ID/activation expectations; per-ID justification required. |
| `src/ai/product/aiExplanationService.test.ts` | Downstream DTO/AI projection of changed canonical evidence; no independent production regression proven. |
| `src/product/analysis/__tests__/careerFix01Baseline.test.ts` | Fixture characterization rows; update only with measured identity/activation provenance. |
| `src/domain/career/__tests__/careerDashaC9ActivationTrace.test.ts` | C9 diagnostic/trace expectations; P2 candidate set is upstream. |
| `src/domain/career/CareerDomainInterpreterV2StructuralIntegration.test.ts` | Structural/evidence-ID expansion. |
| `src/acceptance/goldenAcceptance.test.ts` | Golden canonical evidence/activation comparison. |
| `src/domain/career/careerHouseRelationship.test.ts` | C4 relationship fixture/identity. |
| `src/domain/career/careerHouseRelationshipSemantics.test.ts` | C4 qualification semantics. |
| `src/domain/career/careerPlanetaryInfluenceE2E.test.ts` | End-to-end activation attribution. |
| `src/domain/career/orchestration/canonicalCareerFoundationBuilder.test.ts` | Expanded C4 graph/pattern input. |
| `src/domain/career/careerPattern/careerPatternAnalysis.test.ts` | P2 pattern/evidence expansion. |
| `src/domain/career/careerPattern/careerPatternClassification.test.ts` | P2 pattern classification. |
| `src/domain/career/careerExpression/careerExpressionCanonicalProductionIntegration.test.ts` | C8 candidate/qualification output. |
| `src/domain/career/__tests__/careerDashaReconciliationTrace.test.ts` | C9 reconciliation trace. |
| `src/domain/career/__tests__/liveChartPatternAudit.diagnostic.test.ts` | P2 live-chart pattern/participant audit. |
| `src/product/analysis/__tests__/careerFix09Acceptance.test.ts` | Downstream career output pinned to canonical evidence. |
| `src/product/analysis/__tests__/careerInsightsCanonicalAcceptance.test.ts` | Canonical evidence projection. |
| `src/product/analysis/__tests__/careerFix04ProfessionAcceptance.test.ts` | Profession expression candidate projection. |
| `src/product/analysis/__tests__/careerLocaleFieldGuard.test.ts` | Locale inventory values derived from changed fixture output. |
| `src/ai/context/aiContextFactory.test.ts` | AI context projection of canonical evidence. |
| `src/components/career/CareerFix10PresentationAcceptance.test.tsx` | Presentation projection of canonical activation/evidence. |
| `src/integration/stage1/domainSynthesisGolden.test.ts` | Domain synthesis golden evidence. |
| `src/integration/stage1/stage1AiExplanation.test.ts` | AI explanation projection. |
| `src/product/analysis/selectedPeriodProductService.test.ts` | Selected-period DTO projection. |
| `src/domain/career/careerDasha/selectedCareerDashaDetectorResolution.integration.test.ts` | Dasha selected-period linkage. |

The remaining count is attributable to smaller snapshot/trace assertions inside these files; no independent DTO/UI defect is proven without an assertion failure that reproduces independently of the expanded graph and Jupiter over-attribution.

### 6.5 C11 natal-strength trace for the pair-attribution fix

**Owner approval status:** APPROVED for STANDARD baseline update. The runtime
result is `natalDirection=MIXED`, `natalStrength=MIXED`. The owner-approved
trace confirms that the change follows the pair-attribution correction, not an
aggregation formula change.

**Approved baseline change:** `natalStrength` changes from `STRONG` to `MIXED`
at commit `bc577e54` because the pair-owned dusthana fix removes collateral
Jupiter/Saturn provenance that had incorrectly fed C4/C11 natal aggregation.
The approved fixture update is atomic with the C8, DTO, profession and evidence
provenance updates in this recovery.

The change comes from the C4 structural aggregation path, not C11 recalculation:

1. `buildCareerNatalAnalysis` calls `requalifyCareerHouseRelationshipSemantics`,
   then `resolveCareerStructuralReasoning` ([careerNatalConvergence.ts](/c/Users/bhuma/astroMain/coreAsstroG3/src/domain/career/careerNatalConvergence.ts)).
2. C11 maps `natalDirection` and `natalStrength` directly from
   `natal.structural.direction` and `natal.structural.strength`
   ([careerFinalSynthesisIntegration.ts](/c/Users/bhuma/astroMain/coreAsstroG3/src/domain/career/careerFinalSynthesisIntegration.ts)).
3. `resolveCareerStructuralStrength` consumes only C4
   `primarySupport`/`primaryChallenge` weighted totals. It does not consume C8,
   C9, C10, C11, Dasha evidence, or any mechanism-candidate count
   ([careerStructuralReasoning.ts](/c/Users/bhuma/astroMain/coreAsstroG3/src/domain/career/careerStructuralReasoning.ts)).
4. `aggregateEvidence` applies one weight vote per deduplicated C4 semantic
   evidence key. `MIXED` evidence is split evenly between support and challenge
   within its assigned role.

The pair-owned fix (`fcd76148`, merged through `bc577e54`) changed mechanism
participant provenance in P2/C7/C8. It removed collateral graph membership from
dusthana mechanism ownership: Jupiter's 11th-house occupation and other
collateral 12↔10 pattern nodes no longer become establishing mechanism owners,
and Saturn is no longer attributed merely as a collateral AD/PD graph participant.
The actual owners now come from resolved pair-establishing edges. This removes
the previously expanded/incorrect evidence candidates which had fed the natal
aggregation via Jupiter/Saturn provenance, while leaving the C4 aggregation
formula unchanged.

The resulting C4 totals place both primary support and primary challenge above
zero. `resolveStructuralDirection` therefore returns `MIXED`.
`resolveStructuralStrength` also returns `MIXED` for equal or near-balanced
primary totals. This is a correction of the candidate provenance feeding C4,
not a change to dominance thresholds or C11 synthesis. No evidence of a
separate aggregation bug was reproduced.

Observed current HEAD runtime:

```text
finalStatus=MIXED
finalDirection=MIXED
finalStrength=MIXED
natalDirection=MIXED
natalStrength=MIXED
```

The focused STANDARD assertion at `bc577e54` fails specifically because the stale
fixture expects `natalStrength=STRONG`; the runtime now reports `MIXED`.

### 6.6 Jupiter C8/P2 attribution audit

The STANDARD fixture contains four candidate-only C8 expressions: `CRISIS_MANAGEMENT_WORK`, `ISOLATED_WORK_EXPRESSION`, `RESEARCH_WORK`, and `SERVICE_WORK`. All four derive from the same Mars mechanism candidate:

`CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8`

The mechanism participant is Mars. The expanded P2-06D/C4 evidence additionally records collateral occupants/aspects, including Jupiter occupying house 11. The C8 evidence IDs are CANDIDATE because no authorized C8 qualification rule exists; candidate discovery does not establish authority. The Jupiter attribution is therefore not a legitimate career-period expression: Jupiter is a graph participant in house 11 evidence, not the owner/establishing participant of the Mars mechanism.

| Expression | C8 result | Expanded C4/P2 relationship | Disposition |
|---|---|---|---|
| `CRISIS_MANAGEMENT_WORK` | CANDIDATE | 6/8/11 star: Mars aspects 11 and 6, Mars occupies 8; Jupiter occupies 11; Moon occupies 8. | Over-attribution for Jupiter; P2/C7 participant attribution defect. |
| `ISOLATED_WORK_EXPRESSION` | CANDIDATE | Same 6/8/11 star and collateral Jupiter occupant evidence. | Over-attribution for Jupiter; P2/C7 participant attribution defect. |
| `RESEARCH_WORK` | CANDIDATE | Same 6/8/11 star and Mars-led mechanism; Jupiter is collateral evidence only. | Over-attribution for Jupiter; P2/C7 participant attribution defect. |
| `SERVICE_WORK` | CANDIDATE | 6/8/11 star; Mars aspects both 11 and 6, Mars in 8, with Jupiter occupant in 11. | Over-attribution for Jupiter; P2/C7 participant attribution defect. |

The Jupiter result remains `DOES_NOT_ACTIVATE` in the current pipeline, but that is **not** an approved semantic baseline under this disposition. It is the result of the over-attributed candidate set. Do not update the STANDARD fixture to Jupiter `DOES_NOT_ACTIVATE`; do not change C9 fallback or C8 qualification rules.

`C9_EXPRESSION_CANDIDATE_ONLY` is emitted in the current Jupiter/other-candidate pipeline, including current activation and reconciliation traces. This is not a diagnostic coverage gap; it is already report-only intended-degraded behavior. The diagnostic does not authorize the candidate attribution or the resulting effect.

No current failing fixture shows a separate activation change for another planet that is independent of the Jupiter P2/C8/Jupiter-Dasha case. Mars/Saturn rows remain distinct as AD/PD or mechanism participants and require no C9 compensation change.

At the next serial-run observation, both Dasha timing view-model suites had passed 21 tests each, the current product service integration file passed 43 tests, and the parent golden acceptance file reported 50 passed / 2 failed (the approved canonical-baseline assertion and the combined Career baseline/surface gate). Those parent failures are evidence that some golden differences predate #261; the exact failure payloads and full current/parent intersection remain to be established, and this is not a PBA-10 waiver or a complete baseline classification. See the run output for full context; no golden snapshots were modified.

## 8. 261B exact-main participant-attribution audit (2027-01-02)

**Audited base:** `27d435b846c9b5baa8b80c5232c60606e190fd3f` (post-#262).
This observation supersedes §6.5's attribution hypothesis for this SHA; the earlier
section is retained as historical audit context, not an executable expectation.

### Identity and authority boundaries

| Concept | Actual owner / scope |
| --- | --- |
| Network participant | Graph carrier node or network lord; membership alone describes topology. |
| Relationship participant | Endpoint of an exact pair-establishing graph edge under P2-06A/B; supporting/context edges retain separate meaning. |
| Mechanism participant | Candidate's structural owner(s) in `provenance.participantIds`; must not silently inherit unrelated graph membership. |
| Expression candidate participant | C8 derives participant IDs from the source mechanism candidate(s), not all pattern planets. Candidate discovery is not qualification. |
| Dasha activation participant | C9 assesses actual active period lord and its evidence. Candidate-only C8 remains report-only, not independent activation authority. |

### STAR path (no production defect reproduced)

`getCareerHouseNetworkContributions` enumerates `pattern.planets`, but
`satisfiesStarNetworkMinimum` in `careerPattern/careerMechanismEvidencePredicates.ts`
requires at least two distinct relationship IDs from `getHubEstablishingEdges`.
That function intersects each pair's establishing IDs with pattern establishing
provenance, resolves the actual graph edge and validates its endpoints via
`housesEstablishedByEdge`. `getEstablishedHouseSet` requires at least two distinct
houses from those same participant-owned edges. A supporting house is also
required, and each candidate receives only its own tier's edges.
Direct occupation/aspect edges require the evaluated planet as source;
lord-to-lord edges only attribute pair houses lorded by the participating planet.
A LORD_OF edge is establishing only when the existing pair predicate promotes
common lordship. This is the approved
[P2-07D non-dusthana contract](../../career/phase2/P2-07D-NON-DUSTHANA-MECHANISM-DECISION-REQUEST.md).
Collateral Jupiter occupying 11H does not meet this gate. The controlled
regression preserves Mars' four candidate expressions, rejects collateral
Jupiter, preserves independently qualifying Jupiter, and passes unchanged
candidate provenance through C8 and C9 (no activation rule change).

### Exact-main STANDARD runtime observation

The production golden harness and the structural → graph → networks → patterns
trace were executed independently on the audited SHA. Current pattern is a
CLUSTER spanning houses 1,3,5,6,7,8,9,10,11,12, not a 6,8,11 STAR.

| Actual expression type | Qualification | Reported mechanism participants |
| --- | --- | --- |
| FOREIGN_WORK_EXPRESSION | CANDIDATE | Mars, Jupiter, Venus, Saturn |
| INSTITUTIONAL_WORK_EXPRESSION | CANDIDATE | Mars, Jupiter, Venus, Saturn |
| ISOLATED_WORK_EXPRESSION | CANDIDATE | Mars, Jupiter, Venus, Saturn |
| REMOTE_WORK_EXPRESSION | CANDIDATE | Mars, Jupiter, Venus, Saturn |

The canonical 12↔10 pair result is:
- establishing: `ASPECTS:PLANET:JUPITER→HOUSE:12` (also in pattern establishing provenance);
- supporting: `LORD_OF:PLANET:JUPITER→HOUSE:10`, `LORD_OF:PLANET:VENUS→HOUSE:12`;
- no common lord.

Jupiter therefore establishes this actual pair, independently of occupying 11H.
Removing Jupiter's four STANDARD C8 candidates solely on the STAR hypothesis
would erase a real relationship. The observed MD remains DOES_NOT_ACTIVATE and
C9_EXPRESSION_CANDIDATE_ONLY; no C9 interpretation is changed.

The actual attribution gap is that `RULE_MECHANISM_PATTERN_DUSTHANA_12_10`
(and the other pair/composite rules) calls the boolean
`hasCanonicalHousePairRelationship`, whose intersection is pair-specific, but
returns mechanism types only. In `DefaultCareerMechanismResolver.resolve`,
those outputs become contributions without `participantId` or pair-specific
`relationshipIds`. `buildCandidateEvidence` and `buildCandidateProvenance`
then use all assigned pattern roles and the entire pattern's establishing edges.
C8's canonical builder and legacy adapter faithfully propagate that broader
mechanism provenance. Neither C8 nor C9 created the source attribution gap.

### Contract gate

[P2-06B](../../career/phase2/P2-06B-DUSTHANA-RELATIONSHIP-VALIDATION.md)
freezes structural pair validation and the exact establishing edge IDs; it
does not define mechanism participant selection. The
[P2-07D resolver spec](../../career/phase2/P2-07D-MECHANISM-RESOLVER.md)
specifies one candidate per mechanism type per pattern, composite subsumption,
and evidence provenance, but does not explicitly specify whether a target
lord is a mechanism participant when the relationship is directed, nor how
other pattern roles may enter dusthana mechanism provenance.
[Charter §25](../../career/phase2/P2-00-CAREER-INTELLIGENCE-CHARTER.md)
requires relationship → planetary condition → career-house connection →
professional mechanism, without a participant-selection table.

**Owner decision required:** approve pair-establishing endpoint ownership
for dusthana contributions, including per-pair composite attribution and
retention of actual establishing Jupiter in STANDARD, or retain existing
pattern-wide attribution until a separate methodology decision. This audit
alone does not grant a new rule. No fixture/snapshot/C9 changes are authorized.

### 261B validation record (pre-decision, audit and regression tests only)

No production file changed. The test/document candidate is
`c8b264623fff11078156483cfe71928bfbd2edf0` locally; the report is a
documentation-only successor. Exact-main production observations above were
captured in two temporary tests, then removed (1/1 passed each). Runtime tests
used the repository's standard Vitest config, one worker, no file parallelism
and process-local external-network denial for fixture-only verification.

| Check | Observed result |
| --- | --- |
| New STAR resolver and expression regression files | 50 passed, including the new attribution tests; the subsequent C9 handoff extension also passed (7/7 expression integration tests). |
| Mechanism + expression + Dasha directory run | 937 passed, 2 failed (existing expanded-network expectation in selectedCareerDashaDetectorResolution.integration.test.ts; canonical/legacy diagnostic mismatch in careerExpressionCanonicalProductionIntegration.test.ts). Run started with an equivalent STAR refactor, subsequently reverted; not exact committed-candidate certification. |
| Resolver + expression regression files + careerPattern (no production diff) | 463 passed, 2 failed (careerPatternAnalysis and careerPatternClassification canonical chart expectations). |
| careerPhase5bCanonicalAcceptance (no production diff) | 8 passed, 4 failed; expected STAR expression IDs and old Jupiter MD activation disagree with the actual CLUSTER pipeline. |
| npm run lint | Exit 0 after removing temporary probes. |
| Full test suite | Started, not yet certified; do not claim 58-failure recovery. |
| Owner approval / release certification | Pending / not granted. |

The failures were observed with no production diff from main in the latter two
test runs; no fixtures or snapshots were regenerated. Historical four parent
baseline failures remain under separate ownership. No merge or 261C
reconciliation is authorized until the actual dusthana ownership contract is
decided.

### 261B owner-approved correction (2027-01-02)

Subsequent owner instruction explicitly approves pair-establishing endpoint
ownership for the 8↔10, 12↔10 and composite 8–12–10 dusthana rules. Directed
planet→house occupation/aspect belongs to the source lord only: the target
house lord supplies structural context but is not an endpoint of that edge.
For a lord↔lord relationship both actual endpoints participate; for promoted
common lordship the shared lord participates. This is an explicit owner
decision closing the §25 ambiguity, not an inference that §25 previously
froze source-only attribution. The P2-06A/B relationship predicates and
validator are unchanged.

- `getDusthanaPairScope` resolves only pair-establishing IDs that intersect the
  source pattern's establishing provenance, then reads the actual graph
  endpoints. It never reads the pattern's occupant list as establishing owners.
- The resolver retains one candidate ID per pattern and mechanism type;
  a separate plural participant scope avoids STAR-style per-hub identity changes.
  In composite patterns the 8↔10 types retain only their pair's owners/edges;
  12↔10 types retain only theirs. Supplied evidence outside that scope is
  rejected rather than added to the candidate.
- The graph, roles, C8 qualification and C9 hierarchy remain unchanged.
  The C8 canonical builder and adapter consume corrected source candidates.

| STANDARD observation | Before | After |
| --- | --- | --- |
| Mechanism types / candidate identities | Four 12↔10 types | Same four types and candidate IDs |
| Establishing participants per candidate | Mars, Jupiter, Venus, Saturn | Jupiter only |
| Relationship provenance | Entire CLUSTER establishing set | ASPECTS:PLANET:JUPITER→HOUSE:12 |
| C8 | Four candidate-only expressions | Same four candidate-only expressions, Jupiter only |
| Jupiter MD expression count / effect | 4 / DOES_NOT_ACTIVATE | 4 / DOES_NOT_ACTIVATE |
| Saturn AD and PD expression count | Broadly attributed C8 candidates | 0 / 0; no candidate-only diagnostic |
| C11 confidence | MEDIUM | MEDIUM |

The corrected STANDARD production harness assertion passed (1/1 temporary
runtime probe, subsequently removed). It asserts the exact participant IDs,
relationship ID, four candidate-only C8 expressions, MD=4 / AD=0 / PD=0
expression counts, and the MD report-only diagnostic. The prior expectation
that Jupiter must lose all four expressions is **rejected** by the actual
establishing edge. No fixture, snapshot, C9 rule, or independent structural
validator was changed.

## 9. 261B fixture and snapshot completion record (2027-01-02)

### Owner-approved STANDARD disposition

The STANDARD fixture now uses `natalStrength=MIXED`, the four 12↔10 Jupiter-owned
candidate-only expressions, and the measured Jupiter `DOES_NOT_ACTIVATE` MD result.
The four expression types are:

- `FOREIGN_WORK_EXPRESSION`
- `INSTITUTIONAL_WORK_EXPRESSION`
- `ISOLATED_WORK_EXPRESSION`
- `REMOTE_WORK_EXPRESSION`

Each type is CANDIDATE. The Jupiter mechanism attribution is owner-approved through
the pair-establishing 12↔10 edge. No C9 fallback, C8 qualification, or P2 enumeration
rule was modified for this fixture update.

### Snapshot review

- `careerDashaReconciliationTrace.test.ts.snap` was explicitly regenerated and reviewed.
- `careerDashaC9ActivationTrace.test.ts.snap` was explicitly regenerated: 5 snapshot
  entries updated to the corrected report-only/current-pipeline output.
- The obsolete reconciliation snapshot entry was removed as part of the explicit snapshot
  update. No unrelated snapshot files were regenerated.

### Current verification record

| Check | Actual result |
|---|---|
| Phase 5B canonical acceptance | 12 passed |
| Career locale field guard | passed; stale absent timing/challenge fields removed; relationship fields classified |
| Career Dasha reconciliation trace | 1 passed; snapshot updated |
| C9 activation trace | 17 passed; 5 snapshots updated |
| `careerFix01Baseline.test.ts` | 11 passed, 1 skipped |
| Targeted product/career rerun | 179 passed files, 13 failed files, 5171 passed tests, 32 failed tests, 1 skipped at the recorded rerun |

## 10. Final rerun and 58-failure disposition

### Validation commands

| Command | Actual result |
|---|---|
| `npx.cmd vitest run --config vitest.standard.config.ts src/product/analysis src/domain/career --maxWorkers=2` | 179 passed files / 13 failed files; 5171 passed / 32 failed / 1 skipped |
| `npx.cmd vitest run --config vitest.standard.config.ts --maxWorkers=2` | 488 passed files / 19 failed files; 10063 passed / 40 failed / 5 skipped; exit 1 |
| `npx.cmd tsc --noEmit` | Exit 0, no diagnostics |
| `npm.cmd run lint` | Exit 0, no diagnostics |

### 58-original classification

| Classification | Count | Basis |
|---|---:|---|
| Pre-existing-parent-baseline | 4 | Reproduced at parent `0ee6e8e`; remain under separate ownership |
| Fixed-by-261B / fixture-updated | 54 | Direct consequence of corrected pair attribution, corrected STANDARD/C11/natal-strength baseline, or stale evidence/DTO expectations; no C9/C8/P2 rule compensation |

The remaining full-suite failures are stale or downstream assertions not reproduced at the parent baseline, but the 261B repair and baseline updates are not complete until each failing assertion is individually traced. The full run therefore does not close 261B with a zero-failure claim.

Regression coverage: directed source-only and target/collateral rejection,
lord-to-lord mutual endpoints, common-lord promotion, multiple distinct
directed owners without duplicate types, composite pair isolation, reversed
input order, exact STANDARD-shaped positive ownership, STAR collateral and
independent positive control, synthetic C8/C9 handoff for both Jupiter-owned
and Mars-owned 12↔10 pairs.

## 11. Per-fixture C4/C7 evidence reconciliation (b7ee94f follow-up audit)

Scope: every fixture whose expected counts changed in b7ee94f — `existing-chart-a` (Bokaro), `existing-chart-b` (Varun), `existing-chart-c` (Vaishali) in `careerBaselineExpectations.ts`. Method: actual production-pipeline captures of `career.evidence` at pre-expansion revision `0ee6e8ef` (parent of the a7f6a543 identity expansion, same baseline used in §2) and at b7ee94f HEAD, diffed by occurrence ID. No production rule, fixture expectation, or snapshot was changed for this audit; the capture used a temporary read-only dump test that was removed afterwards.

### 11.1 Summary

| Fixture | Rows before | Rows after | Added C4/C7 rows | Added semantic owners | MIXED owners | Sixth-house owners | Plain owners | Removed rows |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| existing-chart-a | 23 | 53 | 43 | 38 | 5 | 4 | 29 | 13 |
| existing-chart-b | 17 | 55 | 48 | 41 | 7 | 9 | 25 | 10 |
| existing-chart-c | 26 | 59 | 48 | 43 | 5 | 7 | 31 | 21 |

existing-chart-c additionally gained 4 C8 candidate expression rows and 2 C9 Dasha rows (see 11.4); charts a/b gained no non-C4/C7 rows.

### 11.2 Ownership verification

For every fixture, each added occurrence resolves exactly one canonical semantic owner (`identityKey` / `tryResolveC11SemanticIdentity`). Every added owner has either exactly one raw facet row or exactly one MIXED polarity pair (two `CAREER_NATAL_MIXED` rows sharing the owner). No occurrence ID appears under two owners and no duplicate occurrence IDs exist in any capture. Correlated sixth-house owners retain both source facets (`ADVERSITY_DISPUTE` + `EMPLOYMENT_SERVICE`) inside one owner via `relatedEvidenceIds`; they are not counted as separate facts. Classification counts above treat a MIXED+sixth-house owner once (as MIXED); the per-owner tables mark both properties.

Removed rows are almost entirely pre-expansion identity-scheme IDs (`CAREER_STRUCTURAL:<RELTYPE>:...:<ROLE>:<DIRECTION>:<STRENGTH>:false`), replaced by the facet-qualified IDs introduced by a7f6a543/8b670791/ed627d15/bb96498 — an identity migration, not evidence loss. The only true collateral-attribution removals are on existing-chart-c: the four superseded Mars-STAR `CAREER_EXPRESSION_EVIDENCE` rows (`CRISIS_MANAGEMENT`, `ISOLATED_ENVIRONMENT`, `RESEARCH`, `SERVICE_EMPLOYMENT`) and the two superseded Jupiter `CAREER_DASHA` `ACTIVATES` rows (MD and PD), both consequences of the approved pair-establishing endpoint fix (fcd76148/bc577e54).

### 11.3 C11 weighted-aggregation check (no double counting)

Trace verified in source for the shared pipeline used by all three fixtures:

1. `toDomainEvidence` (careerStructuralReasoningIntegration.ts) splits each MIXED C4 evidence item into two polarity DomainEvidence rows sharing `identityKey = canonicalRuleId`.
2. `deduplicateReasoningEvidence` groups by that identityKey into ONE canonical record; `weight = maxWeight` — the strongest single occurrence, never summed (deduplicateEvidence.ts).
3. `canonicalToWeighted` feeds `evaluateCareerReasoningHierarchy` → `resolveNatalPromise`, which adds a MIXED record's weight once to both support and challenge totals (reasoningConclusion.ts).
4. Independently, C4 `aggregateEvidence` (careerStructuralReasoning.ts) counts each `careerStructuralCorrelationKey` once; MIXED weight is split evenly (weight/2) inside its role. Sixth-house facet pairs share one correlation key.

Assertion: a MIXED polarity pair contributes exactly one weighted fact at both aggregation layers — one canonical record at max weight in the reasoning hierarchy, and one correlation-key vote (split) in C4 totals. No evidence is counted twice in C11 inputs.

### 11.4 Per-fixture added/removed evidence

### existing-chart-a (Bokaro)

Before capture (0ee6e8e): 23 canonical occurrence rows; after (b7ee94f HEAD): 53. Added C4/C7 occurrence rows: 43 across 38 semantic owners. Removed rows: 13.

| Semantic owner | Occurrence ID(s) | Polarity / count | Disposition |
|---|---|---|---|
| `CAREER_STRUCTURAL_COMMON_LORD_1_10_MERCURY_MERCURY___CAREER` | CAREER_STRUCTURAL:COMMON_LORD:1:10:MERCURY:MERCURY:::CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_COMMON_LORD_2_9_VENUS_VENUS___CAREER` | CAREER_STRUCTURAL:COMMON_LORD:2:9:VENUS:VENUS:::CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_COMMON_LORD_3_8_MARS_MARS___CAREER` | CAREER_STRUCTURAL:COMMON_LORD:3:8:MARS:MARS:::CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_COMMON_LORD_5_6_SATURN_SATURN___SIXTH_HOUSE` | CAREER_STRUCTURAL:COMMON_LORD:5:6:SATURN:SATURN:::ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_EXCHANGE_10_11_MERCURY_MOON_11_10_CAREER` | CAREER_STRUCTURAL:EXCHANGE:10:11:MERCURY:MOON:11:10:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_1_5_MERCURY_SATURN_11_4_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:1:5:MERCURY:SATURN:11:4:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_11_MARS_MOON_10_8_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:3:11:MARS:MOON:10:8:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_5_10_MERCURY_SATURN_11_4_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:5:10:MERCURY:SATURN:11:4:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_5_12_SATURN_SUN_11_4_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:5:12:SATURN:SUN:11:4:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_5_7_JUPITER_SATURN_4_11_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:5:7:JUPITER:SATURN:4:11:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_6_10_MERCURY_SATURN_11_4_SIXTH_HOUSE` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_6_10_MERCURY_SATURN_11_4_SIXTH_HOUSE","CAREER_STRUCTURAL:HOUSE_ASPECT:6:10:MERCURY:SATURN:11:4:ADVERSITY_DISPUTE:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_6_10_MERCURY_SATURN_11_4_SIXTH_HOUSE","CAREER_STRUCTURAL:HOUSE_ASPECT:6:10:MERCURY:SATURN:11:4:ADVERSITY_DISPUTE:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact; correlated sixth-house facets |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_8_11_MARS_MOON_10_8_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:8:11:MARS:MOON:10:8:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_1_3_MARS_MERCURY_11_8_CONTEXT` | CAREER_STRUCTURAL:LORD_ASPECT:1:3:MARS:MERCURY:11:8:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_1_8_MARS_MERCURY_8_11_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:1:8:MARS:MERCURY:8:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_2_5_SATURN_VENUS_10_4_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:2:5:SATURN:VENUS:10:4:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_2_6_SATURN_VENUS_4_10_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_ASPECT:2:6:SATURN:VENUS:4:10:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_10_MARS_MERCURY_11_8_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:3:10:MARS:MERCURY:11:8:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_12_MARS_SUN_11_8_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:3:12:MARS:SUN:11:8:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_7_JUPITER_MARS_8_11_CONTEXT` | CAREER_STRUCTURAL:LORD_ASPECT:3:7:JUPITER:MARS:8:11:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_11_MOON_SATURN_10_4_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:5:11:MOON:SATURN:10:4:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_9_SATURN_VENUS_4_10_CONTEXT` | CAREER_STRUCTURAL:LORD_ASPECT:5:9:SATURN:VENUS:4:10:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_11_MOON_SATURN_4_10_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_ASPECT:6:11:MOON:SATURN:4:10:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_9_SATURN_VENUS_4_10_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_ASPECT:6:9:SATURN:VENUS:4:10:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_8_JUPITER_MARS_8_11_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:7:8:JUPITER:MARS:8:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_8_10_MARS_MERCURY_11_8_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_8_10_MARS_MERCURY_11_8_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:8:10:MARS:MERCURY:11:8:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_8_10_MARS_MERCURY_11_8_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:8:10:MARS:MERCURY:11:8:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_ASPECT_8_12_MARS_SUN_8_11_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_8_12_MARS_SUN_8_11_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:8:12:MARS:SUN:8:11:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_8_12_MARS_SUN_8_11_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:8:12:MARS:SUN:8:11:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_10_12_MERCURY_SUN_11_11_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_CONJUNCTION_10_12_MERCURY_SUN_11_11_CAREER","CAREER_STRUCTURAL:LORD_CONJUNCTION:10:12:MERCURY:SUN:11:11:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_CONJUNCTION_10_12_MERCURY_SUN_11_11_CAREER","CAREER_STRUCTURAL:LORD_CONJUNCTION:10:12:MERCURY:SUN:11:11:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_1_12_MERCURY_SUN_11_11_CAREER` | CAREER_STRUCTURAL:LORD_CONJUNCTION:1:12:MERCURY:SUN:11:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_1_7_JUPITER_MERCURY_11_11_CONTEXT` | CAREER_STRUCTURAL:LORD_CONJUNCTION:1:7:JUPITER:MERCURY:11:11:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MOON_VENUS_10_10_CAREER` | CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MOON:VENUS:10:10:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_7_10_JUPITER_MERCURY_11_11_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_CONJUNCTION_7_10_JUPITER_MERCURY_11_11_CAREER","CAREER_STRUCTURAL:LORD_CONJUNCTION:7:10:JUPITER:MERCURY:11:11:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_CONJUNCTION_7_10_JUPITER_MERCURY_11_11_CAREER","CAREER_STRUCTURAL:LORD_CONJUNCTION:7:10:JUPITER:MERCURY:11:11:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_7_12_JUPITER_SUN_11_11_CAREER` | CAREER_STRUCTURAL:LORD_CONJUNCTION:7:12:JUPITER:SUN:11:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_9_11_MOON_VENUS_10_10_CAREER` | CAREER_STRUCTURAL:LORD_CONJUNCTION:9:11:MOON:VENUS:10:10:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_11_12_MOON_SUN_10_11_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:11:12:MOON:SUN:10:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_1_11_MERCURY_MOON_10_11_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:1:11:MERCURY:MOON:10:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_2_10_MERCURY_VENUS_11_10_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:2:10:MERCURY:VENUS:11:10:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_7_11_JUPITER_MOON_10_11_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:7:11:JUPITER:MOON:10:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_9_10_MERCURY_VENUS_11_10_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:9:10:MERCURY:VENUS:11:10:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |

Removed occurrence IDs (13):

- `CAREER_STRUCTURAL:EXCHANGE:10:11:MERCURY:MOON:11:10:PRIMARY:SUPPORT:STRONG:false` (SUPPORTING)
- `CAREER_STRUCTURAL:HOUSE_ASPECT:6:10:MERCURY:SATURN:11:4:PRIMARY:SUPPORT:WEAK:false` (SUPPORTING)
- `CAREER_STRUCTURAL:HOUSE_ASPECT:8:11:MARS:MOON:10:8:MIXED:MIXED:WEAK:false:CHALLENGING:CHALLENGING` (CHALLENGING)
- `CAREER_STRUCTURAL:HOUSE_ASPECT:8:11:MARS:MOON:10:8:MIXED:MIXED:WEAK:false:CHALLENGING:SUPPORTING` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:2:6:SATURN:VENUS:4:10:SUPPORTING:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:6:11:MOON:SATURN:4:10:SUPPORTING:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:8:10:MARS:MERCURY:11:8:PRIMARY:CHALLENGE:MODERATE:false` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_ASPECT:8:12:MARS:SUN:8:11:CHALLENGING:CHALLENGE:MODERATE:false` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_CONJUNCTION:10:12:MERCURY:SUN:11:11:PRIMARY:CHALLENGE:MODERATE:false` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MOON:VENUS:10:10:SUPPORTING:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:11:12:MOON:SUN:10:11:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:11:12:MOON:SUN:10:11:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:2:10:MERCURY:VENUS:11:10:PRIMARY:SUPPORT:MODERATE:false` (SUPPORTING)

### existing-chart-b (Varun)

Before capture (0ee6e8e): 17 canonical occurrence rows; after (b7ee94f HEAD): 55. Added C4/C7 occurrence rows: 48 across 41 semantic owners. Removed rows: 10.

| Semantic owner | Occurrence ID(s) | Polarity / count | Disposition |
|---|---|---|---|
| `CAREER_STRUCTURAL_COMMON_LORD_2_11_MERCURY_MERCURY___CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_COMMON_LORD_2_11_MERCURY_MERCURY___CAREER","CAREER_STRUCTURAL:COMMON_LORD:2:11:MERCURY:MERCURY:::CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_COMMON_LORD_2_11_MERCURY_MERCURY___CAREER","CAREER_STRUCTURAL:COMMON_LORD:2:11:MERCURY:MERCURY:::CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_COMMON_LORD_3_10_VENUS_VENUS___CAREER` | CAREER_STRUCTURAL:COMMON_LORD:3:10:VENUS:VENUS:::CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_COMMON_LORD_5_8_JUPITER_JUPITER___CAREER` | CAREER_STRUCTURAL:COMMON_LORD:5:8:JUPITER:JUPITER:::CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_COMMON_LORD_6_7_SATURN_SATURN___SIXTH_HOUSE` | CAREER_STRUCTURAL:COMMON_LORD:6:7:SATURN:SATURN:::ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_10_11_MERCURY_VENUS_5_4_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_10_11_MERCURY_VENUS_5_4_CAREER","CAREER_STRUCTURAL:HOUSE_ASPECT:10:11:MERCURY:VENUS:5:4:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_10_11_MERCURY_VENUS_5_4_CAREER","CAREER_STRUCTURAL:HOUSE_ASPECT:10:11:MERCURY:VENUS:5:4:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_1_9_MARS_SUN_3_6_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:1:9:MARS:SUN:3:6:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_2_10_MERCURY_VENUS_5_4_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_2_10_MERCURY_VENUS_5_4_CAREER","CAREER_STRUCTURAL:HOUSE_ASPECT:2:10:MERCURY:VENUS:5:4:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_2_10_MERCURY_VENUS_5_4_CAREER","CAREER_STRUCTURAL:HOUSE_ASPECT:2:10:MERCURY:VENUS:5:4:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_12_MOON_VENUS_9_5_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:3:12:MOON:VENUS:9:5:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_5_6_JUPITER_SATURN_3_5_SIXTH_HOUSE` | CAREER_STRUCTURAL:HOUSE_ASPECT:5:6:JUPITER:SATURN:3:5:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_5_7_JUPITER_SATURN_5_3_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:5:7:JUPITER:SATURN:5:3:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_5_9_JUPITER_MARS_5_6_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:5:9:JUPITER:MARS:5:6:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_6_9_MARS_SATURN_3_6_SIXTH_HOUSE` | CAREER_STRUCTURAL:HOUSE_ASPECT:6:9:MARS:SATURN:3:6:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_7_9_MARS_SATURN_3_6_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:7:9:MARS:SATURN:3:6:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_8_9_JUPITER_MARS_5_6_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:8:9:JUPITER:MARS:5:6:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_1_12_MOON_SUN_9_3_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:1:12:MOON:SUN:9:3:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_6_SATURN_VENUS_3_5_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_ASPECT:3:6:SATURN:VENUS:3:5:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_7_SATURN_VENUS_5_3_CONTEXT` | CAREER_STRUCTURAL:LORD_ASPECT:3:7:SATURN:VENUS:5:3:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_12_JUPITER_MOON_9_5_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:5:12:JUPITER:MOON:9:5:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_6_JUPITER_SATURN_3_5_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_ASPECT:5:6:JUPITER:SATURN:3:5:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_7_JUPITER_SATURN_5_3_CONTEXT` | CAREER_STRUCTURAL:LORD_ASPECT:5:7:JUPITER:SATURN:5:3:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_10_SATURN_VENUS_5_3_SIXTH_HOUSE` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_6_10_SATURN_VENUS_5_3_SIXTH_HOUSE","CAREER_STRUCTURAL:LORD_ASPECT:6:10:SATURN:VENUS:5:3:ADVERSITY_DISPUTE:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_6_10_SATURN_VENUS_5_3_SIXTH_HOUSE","CAREER_STRUCTURAL:LORD_ASPECT:6:10:SATURN:VENUS:5:3:ADVERSITY_DISPUTE:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact; correlated sixth-house facets |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_12_MOON_SATURN_3_9_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_ASPECT:6:12:MOON:SATURN:3:9:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_8_JUPITER_SATURN_3_5_SIXTH_HOUSE` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_6_8_JUPITER_SATURN_3_5_SIXTH_HOUSE","CAREER_STRUCTURAL:LORD_ASPECT:6:8:JUPITER:SATURN:3:5:ADVERSITY_DISPUTE:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_6_8_JUPITER_SATURN_3_5_SIXTH_HOUSE","CAREER_STRUCTURAL:LORD_ASPECT:6:8:JUPITER:SATURN:3:5:ADVERSITY_DISPUTE:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact; correlated sixth-house facets |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_10_SATURN_VENUS_5_3_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_7_10_SATURN_VENUS_5_3_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:7:10:SATURN:VENUS:5:3:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_7_10_SATURN_VENUS_5_3_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:7:10:SATURN:VENUS:5:3:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_12_MOON_SATURN_9_3_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:7:12:MOON:SATURN:9:3:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_8_JUPITER_SATURN_5_3_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:7:8:JUPITER:SATURN:5:3:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_8_12_JUPITER_MOON_5_9_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:8:12:JUPITER:MOON:5:9:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_9_12_MARS_MOON_9_6_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:9:12:MARS:MOON:9:6:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_1_6_SATURN_SUN_3_3_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_CONJUNCTION:1:6:SATURN:SUN:3:3:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_1_7_SATURN_SUN_3_3_CONTEXT` | CAREER_STRUCTURAL:LORD_CONJUNCTION:1:7:SATURN:SUN:3:3:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_3_5_JUPITER_VENUS_5_5_CONTEXT` | CAREER_STRUCTURAL:LORD_CONJUNCTION:3:5:JUPITER:VENUS:5:5:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_3_8_JUPITER_VENUS_5_5_CAREER` | CAREER_STRUCTURAL:LORD_CONJUNCTION:3:8:JUPITER:VENUS:5:5:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_5_10_JUPITER_VENUS_5_5_CAREER` | CAREER_STRUCTURAL:LORD_CONJUNCTION:5:10:JUPITER:VENUS:5:5:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_8_10_JUPITER_VENUS_5_5_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_CONJUNCTION_8_10_JUPITER_VENUS_5_5_CAREER","CAREER_STRUCTURAL:LORD_CONJUNCTION:8:10:JUPITER:VENUS:5:5:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_CONJUNCTION_8_10_JUPITER_VENUS_5_5_CAREER","CAREER_STRUCTURAL:LORD_CONJUNCTION:8:10:JUPITER:VENUS:5:5:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_1_3_SUN_VENUS_3_5_CONTEXT` | CAREER_STRUCTURAL:LORD_IN_HOUSE:1:3:SUN:VENUS:3:5:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_3_5_JUPITER_VENUS_5_5_CONTEXT` | CAREER_STRUCTURAL:LORD_IN_HOUSE:3:5:JUPITER:VENUS:5:5:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_3_6_SATURN_VENUS_3_5_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_IN_HOUSE:3:6:SATURN:VENUS:3:5:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_3_7_SATURN_VENUS_5_3_CONTEXT` | CAREER_STRUCTURAL:LORD_IN_HOUSE:3:7:SATURN:VENUS:5:3:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_5_10_JUPITER_VENUS_5_5_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:5:10:JUPITER:VENUS:5:5:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_6_9_MARS_SATURN_3_6_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_IN_HOUSE:6:9:MARS:SATURN:3:6:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_9_12_MARS_MOON_9_6_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:9:12:MARS:MOON:9:6:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |

Removed occurrence IDs (10):

- `CAREER_STRUCTURAL:COMMON_LORD:2:11:MERCURY:MERCURY:::SUPPORTING:SUPPORT:STRONG:false` (SUPPORTING)
- `CAREER_STRUCTURAL:HOUSE_ASPECT:10:11:MERCURY:VENUS:5:4:PRIMARY:SUPPORT:WEAK:false` (SUPPORTING)
- `CAREER_STRUCTURAL:HOUSE_ASPECT:2:10:MERCURY:VENUS:5:4:PRIMARY:SUPPORT:WEAK:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:6:10:SATURN:VENUS:5:3:PRIMARY:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:6:12:MOON:SATURN:3:9:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_ASPECT:6:12:MOON:SATURN:3:9:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:6:8:JUPITER:SATURN:3:5:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_ASPECT:6:8:JUPITER:SATURN:3:5:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:8:12:JUPITER:MOON:5:9:CHALLENGING:CHALLENGE:MODERATE:false` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_CONJUNCTION:8:10:JUPITER:VENUS:5:5:PRIMARY:CHALLENGE:MODERATE:false` (CHALLENGING)

### existing-chart-c (Vaishali)

Before capture (0ee6e8e): 26 canonical occurrence rows; after (b7ee94f HEAD): 59. Added C4/C7 occurrence rows: 48 across 43 semantic owners. Removed rows: 21.

| Semantic owner | Occurrence ID(s) | Polarity / count | Disposition |
|---|---|---|---|
| `CAREER_STRUCTURAL_COMMON_LORD_5_12_VENUS_VENUS___CAREER` | CAREER_STRUCTURAL:COMMON_LORD:5:12:VENUS:VENUS:::CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SIXTH_HOUSE` | CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::ADVERSITY_DISPUTE | SUPPORTING / 1 | distinct source, one row; correlated sixth-house facets |
| `CAREER_STRUCTURAL_COMMON_LORD_7_10_JUPITER_JUPITER___CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_COMMON_LORD_7_10_JUPITER_JUPITER___CAREER","CAREER_STRUCTURAL:COMMON_LORD:7:10:JUPITER:JUPITER:::CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_COMMON_LORD_7_10_JUPITER_JUPITER___CAREER","CAREER_STRUCTURAL:COMMON_LORD:7:10:JUPITER:JUPITER:::CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_COMMON_LORD_8_9_SATURN_SATURN___CAREER` | CAREER_STRUCTURAL:COMMON_LORD:8:9:SATURN:SATURN:::CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_EXCHANGE_1_12_MERCURY_VENUS_1_12_CAREER` | CAREER_STRUCTURAL:EXCHANGE:1:12:MERCURY:VENUS:1:12:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_1_8_MERCURY_SATURN_7_12_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:1:8:MERCURY:SATURN:7:12:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_1_9_MERCURY_SATURN_12_7_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:1:9:MERCURY:SATURN:12:7:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_10_JUPITER_SUN_11_11_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:3:10:JUPITER:SUN:11:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_11_MARS_SUN_8_11_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:3:11:MARS:SUN:8:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_6_MARS_SUN_8_11_SIXTH_HOUSE` | CAREER_STRUCTURAL:HOUSE_ASPECT:3:6:MARS:SUN:8:11:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_3_7_JUPITER_SUN_11_11_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:3:7:JUPITER:SUN:11:11:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_5_7_JUPITER_VENUS_1_11_CONTEXT` | CAREER_STRUCTURAL:HOUSE_ASPECT:5:7:JUPITER:VENUS:1:11:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SIXTH_HOUSE` | CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:ADVERSITY_DISPUTE | SUPPORTING / 1 | distinct source, one row; correlated sixth-house facets |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_7_10_JUPITER_JUPITER_11_11_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_7_10_JUPITER_JUPITER_11_11_CAREER","CAREER_STRUCTURAL:HOUSE_ASPECT:7:10:JUPITER:JUPITER:11:11:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_7_10_JUPITER_JUPITER_11_11_CAREER","CAREER_STRUCTURAL:HOUSE_ASPECT:7:10:JUPITER:JUPITER:11:11:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_7_12_JUPITER_VENUS_1_11_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:7:12:JUPITER:VENUS:1:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_HOUSE_ASPECT_8_9_SATURN_SATURN_7_7_CAREER` | CAREER_STRUCTURAL:HOUSE_ASPECT:8:9:SATURN:SATURN:7:7:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_11_MARS_SUN_8_11_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:3:11:MARS:SUN:8:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_3_6_MARS_SUN_8_11_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_ASPECT:3:6:MARS:SUN:8:11:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_8_SATURN_VENUS_7_1_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:5:8:SATURN:VENUS:7:1:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_5_9_SATURN_VENUS_1_7_CONTEXT` | CAREER_STRUCTURAL:LORD_ASPECT:5:9:SATURN:VENUS:1:7:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_SIXTH_HOUSE` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_SIXTH_HOUSE","CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:ADVERSITY_DISPUTE:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_SIXTH_HOUSE","CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:ADVERSITY_DISPUTE:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact; correlated sixth-house facets |
| `CAREER_STRUCTURAL_LORD_ASPECT_6_7_JUPITER_MARS_8_11_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_ASPECT:6:7:JUPITER:MARS:8:11:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_11_JUPITER_MARS_8_11_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:7:11:JUPITER:MARS:8:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_8_JUPITER_SATURN_7_11_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:7:8:JUPITER:SATURN:7:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_7_9_JUPITER_SATURN_11_7_CONTEXT` | CAREER_STRUCTURAL:LORD_ASPECT:7:9:JUPITER:SATURN:11:7:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_9_10_JUPITER_SATURN_11_7_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:9:10:JUPITER:SATURN:11:7:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_ASPECT_9_12_SATURN_VENUS_1_7_CAREER` | CAREER_STRUCTURAL:LORD_ASPECT:9:12:SATURN:VENUS:1:7:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_CAREER` | CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:CAREER | SUPPORTING / 1 | distinct source, one row |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:ADVERSITY_DISPUTE | SUPPORTING / 1 | distinct source, one row; correlated sixth-house facets |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_3_10_JUPITER_SUN_11_11_CAREER` | CAREER_STRUCTURAL:LORD_CONJUNCTION:3:10:JUPITER:SUN:11:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_CONJUNCTION_3_7_JUPITER_SUN_11_11_CONTEXT` | CAREER_STRUCTURAL:LORD_CONJUNCTION:3:7:JUPITER:SUN:11:11:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_CAREER` | CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_CAREER","CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:CAREER:CHALLENGING"]:CHALLENGING<br>CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_CAREER","CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:CAREER:CHALLENGING"]:SUPPORTING | CHALLENGING/SUPPORTING / 2 | MIXED pair, one fact |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_1_5_MERCURY_VENUS_12_1_CONTEXT` | CAREER_STRUCTURAL:LORD_IN_HOUSE:1:5:MERCURY:VENUS:12:1:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_3_11_MARS_SUN_8_11_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:3:11:MARS:SUN:8:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_SIXTH_HOUSE` | CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:ADVERSITY_DISPUTE | NEUTRAL / 1 | distinct source, one row; correlated sixth-house facets; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_7_11_JUPITER_MARS_8_11_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:7:11:JUPITER:MARS:8:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_7_8_JUPITER_SATURN_7_11_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:7:8:JUPITER:SATURN:7:11:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_7_9_JUPITER_SATURN_11_7_CONTEXT` | CAREER_STRUCTURAL:LORD_IN_HOUSE:7:9:JUPITER:SATURN:11:7:CONTEXT | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |
| `CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_CAREER` | CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:CAREER | NEUTRAL / 1 | distinct source, one row; contextual/non-directional |

Removed occurrence IDs (21):

- `CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::SUPPORTING:SUPPORT:STRONG:false` (SUPPORTING)
- `CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:SUPPORTING:SUPPORT:WEAK:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:PRIMARY:CHALLENGE:MODERATE:false` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CHALLENGING:CHALLENGE:MODERATE:false` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING` (SUPPORTING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING` (CHALLENGING)
- `CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING` (SUPPORTING)
- `CAREER_EXPRESSION_EVIDENCE:RULE_EXPRESSION_CRISIS_MANAGEMENT:SM[CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:CRISIS_MANAGEMENT:PLANET:MARS]:SE[CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:CRISIS_MANAGEMENT:PLANET:MARS:PARTICIPANT_ROLE:P[PLANET:MARS]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:CRISIS_MANAGEMENT:PLANET:MARS:PATTERN:P[]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:CRISIS_MANAGEMENT:PLANET:MARS:RELATIONSHIP:P[]:R[OCCUPIES:PLANET:MARS→HOUSE:8],P2-03-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:OCCUPIES:PLANET:MARS→HOUSE:8]` (NEUTRAL)
- `CAREER_EXPRESSION_EVIDENCE:RULE_EXPRESSION_ISOLATED_ENVIRONMENT:SM[CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:ISOLATED_ENVIRONMENT:PLANET:MARS]:SE[CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:ISOLATED_ENVIRONMENT:PLANET:MARS:PARTICIPANT_ROLE:P[PLANET:MARS]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:ISOLATED_ENVIRONMENT:PLANET:MARS:PATTERN:P[]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:ISOLATED_ENVIRONMENT:PLANET:MARS:RELATIONSHIP:P[]:R[OCCUPIES:PLANET:MARS→HOUSE:8],P2-03-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:OCCUPIES:PLANET:MARS→HOUSE:8]` (NEUTRAL)
- `CAREER_EXPRESSION_EVIDENCE:RULE_EXPRESSION_RESEARCH:SM[CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:RESEARCH:PLANET:MARS]:SE[CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:RESEARCH:PLANET:MARS:PARTICIPANT_ROLE:P[PLANET:MARS]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:RESEARCH:PLANET:MARS:PATTERN:P[]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:RESEARCH:PLANET:MARS:RELATIONSHIP:P[]:R[OCCUPIES:PLANET:MARS→HOUSE:8],P2-03-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:OCCUPIES:PLANET:MARS→HOUSE:8]` (NEUTRAL)
- `CAREER_EXPRESSION_EVIDENCE:RULE_EXPRESSION_SERVICE_EMPLOYMENT:SM[CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:SERVICE_EMPLOYMENT:PLANET:MARS]:SE[CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:SERVICE_EMPLOYMENT:PLANET:MARS:PARTICIPANT_ROLE:P[PLANET:MARS]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:SERVICE_EMPLOYMENT:PLANET:MARS:PATTERN:P[]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:SERVICE_EMPLOYMENT:PLANET:MARS:RELATIONSHIP:P[]:R[ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6],P2-03-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:ASPECTS:PLANET:MARS→HOUSE:11,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:ASPECTS:PLANET:MARS→HOUSE:6]` (NEUTRAL)
- `CAREER_DASHA:MD:DASHA:V1:MAHADASHA:JUPITER:2021-07-23T23:45:01.237Z:2037-07-23T23:45:01.237Z:JUPITER:PRIMARY_DRIVER:ACTIVATES` (SUPPORTING)
- `CAREER_DASHA:PD:DASHA:V1:PRATYANTARDASHA:JUPITER:2025-11-21T02:47:25.237Z:2026-03-24T11:45:01.237Z:JUPITER:REFINEMENT:ACTIVATES` (SUPPORTING)


## 12. C9 Dasha activation trace — STANDARD Jupiter MD/PD (read-only)

Chart-specific output for the STANDARD fixture, not a general Jupiter rule. Verified in `careerDashaActivation.ts`, `careerDashaActivationRules.ts`, `dashaHierarchy.ts`, and the `careerDashaC9ActivationTrace` snapshot updated in b7ee94f.

### 12.1 Chain

1. C8 correction (bc577e54) emits four candidate-only C8 expressions for Jupiter on STANDARD: `FOREIGN_WORK`, `INSTITUTIONAL_WORK`, `ISOLATED_WORK`, `REMOTE_WORK`. Each is `C9_EXPRESSION_CANDIDATE_ONLY` diagnostic provenance, direction NEUTRAL, strength MODERATE, evidence basis `CONDITION_RELEVANCE_AND_C8_EXPRESSION`.
2. `actualPlanetContext.expressions` carries those candidate-only expressions into C9 activation resolution unchanged — C9 consumes C8 output read-only.
3. `hasCandidateOnlyExpressionProvenance` (careerDashaActivationRules.ts:177) sets only the `C9_EXPRESSION_CANDIDATE_ONLY` diagnostic flag; it does not itself block activation.
4. The PRIMARY fallback in `resolveCareerDashaPlanetDirection` (~careerDashaActivation.ts:221-241) is what blocks activation: because non-empty candidate-only expressions exist, the planet cannot fall back to a PRIMARY-direction activation path.
5. `resolveCareerDashaEffect` (careerDashaActivation.ts:388) therefore returns `DOES_NOT_ACTIVATE` with direction NEUTRAL for both Jupiter MD and PD.
6. Guardrail: `dashaHierarchy.ts` (~418-427) sees MD=`DOES_NOT_ACTIVATE` + AD=`DOES_NOT_ACTIVATE` and emits `preservedUnresolved` with diagnostic `DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED` — the aligned non-activation is preserved, not silently approved.

### 12.2 Explicit verifications

- (a) C9 consumes C8 output without mutating it: the candidate-only expressions arrive via `actualPlanetContext.expressions` and are only read by the provenance/activation checks; no write-back path exists in the activation rules.
- (b) Candidate-only expressions cannot independently establish activation: `hasCandidateOnlyExpressionProvenance` adds a diagnostic only; the block comes from the non-empty candidate-expression set disabling the PRIMARY fallback. An empty candidate set would allow the fallback — which is why this trace is chart-specific (STANDARD has the four C8 candidate expressions; charts without them resolve differently).
- (c) MD and PD are independently derived from their own period contexts (different `DashaPeriod` windows and their own `actualPlanetContext`), not copied from one another; both happen to reach `DOES_NOT_ACTIVATE` for the same structural reason.

Disposition: explained chart-specific behavior. No production change required; the fixture expectation update in b7ee94f records it.

## 13. selectors.insights strength/challenge factor counts — explanation

Question: for fixtures where strength/challenge factor counts dropped to zero, is this a selector defect or a consequence of corrected evidence? Answer: selector consequence, verified against the production selector (`selectCareerInsightsViewModel`, careerInsightsViewModel.ts) with measured traces on all three fixtures.

### 13.1 Selector mechanics

- `visible.support` / `visible.challenge` are the only factor sources; UNKNOWN/B04_PARTICIPANT families are suppressed as `LINKAGE_UNRESOLVED`, and conflicted IDs are suppressed.
- A directional view row only becomes a factor if its group qualification is `QUALIFIED` (non-qualified directional rows are skipped, not suppressed) AND its family classifies DISPLAYABLE/PARTIAL.

### 13.2 Measured traces

| Fixture | View rows by direction | QUALIFIED groups | Factor result | Suppressions |
|---|---|---|---|---|
| existing-chart-a | NEUTRAL 36 / CHALLENGE 9 / MIXED 8 | 0 (CONFLICTED 8, CONTEXTUAL 36, UNAVAILABLE 1) | support 0, challenge 0 | none (rows skipped at qualification gate) |
| existing-chart-b | (12 directional rows) | directional D10 SUPPORT rows qualified | support 0, challenge 0 | 4 D10 rows suppressed `LINKAGE_UNRESOLVED` (supportSuppressed) |
| existing-chart-c | 41 NEUTRAL + directional rows | 8 QUALIFIED groups | strength 4, challenge 0 | 4 D10 CHALLENGE rows suppressed `LINKAGE_UNRESOLVED` (challengeSuppressed) |

### 13.3 Interpretation

- The corrected evidence is overwhelmingly NEUTRAL/contextual: 36/53 (a), 36/55 (b), 41/59 (c) canonical C4 rows are non-directional — they cannot produce directional factors by design.
- The directional C4 rows that do exist are predominantly MIXED polarity pairs; their CHALLENGE-side view projections land in CONFLICTED qualification groups, so they are gated out rather than rendered as directional findings. This is the intended conflict handling, not evidence loss.
- On existing-chart-c the four QUALIFIED, ORDINARY-family C4 SUPPORT rows do surface: strengthFactorCount = 4. The zero challenge count there is because the only qualified challenge rows are D10-family, which classify `LINKAGE_UNRESOLVED` and are suppressed with diagnostics — again intended.
- On existing-chart-b the four qualified D10 SUPPORT rows are likewise suppressed `LINKAGE_UNRESOLVED`, leaving 0/0.

Conclusion: the zero/dropped counts follow from the corrected evidence distribution (mostly neutral/contextual rows; directional rows either conflicted or non-ordinary family) interacting with existing selector gates. No selector defect identified; no production change required. The trace above is the evidence — the counts were not accepted silently.

## 14. Remaining-failure audit (post-b7ee94f full suite)

Run: `npx vitest run` (vitest.standard.config.ts), 1376s. Result: **19 failed files / 40 failed tests; 488 files passed; 10064 tests passed, 40 failed, 5 skipped.** Every failure was diffed from the reporter output; assertion updates alone were not counted as resolution — each entry names the underlying behavior change.

Stage key: **261B remainder** = semantic review/fixture reconciliation still owed under PR-261B; **261C snapshot** = deferred snapshot stage; **pre-existing** = failing before the identity/qualification expansion window; **unrelated** = outside the career evidence pipeline.

Baseline check: `CareerDomainInterpreterV2StructuralIntegration`, `careerHouseRelationship`, `careerHouseRelationshipSemantics`, and `careerPlanetaryInfluenceE2E` were executed against parent revision `0ee6e8ef` (pre-expansion) — all 68 tests pass there. So all 40 current failures post-date the expansion window; none are pre-existing in that sense. The 4 parent-baseline failures (`productAnalysisService.integration.test.ts` ×2, `careerPhase5bCanonicalAcceptance.test.ts` ×2) keep separate ownership per prior agreement and are not in this list.

### 14.1 Group G1 — C4/C7 identity + aggregation correction downstream (~29 tests)

Root cause: the approved structural-identity expansion (a7f6a543…bb96498) plus facet correlation changed (a) occurrence ID format (facet-qualified `CAREER_STRUCTURAL:...:::FACET` and `CAREER_NATAL_MIXED` IDs replace role/qualification-suffixed IDs), and (b) C11 natal strength aggregation — MIXED owners now contribute split weight, so golden `natalStrength: 'STRONG'` reads `MIXED`, and conclusion statements lose the `(STRONG)` qualifier. All are expectation/fixture mismatches against corrected behavior; none indicate a new defect except where flagged.

| File | Tests | Representative failure | Owner / disposition |
|---|---|---|---|
| `CareerDomainInterpreterV2.test.ts` | 10 | E-03 ×4 dates, E-03 root-owner review, CW-04 `PUBLIC_INSTITUTIONAL`, CW-05 strength list, C11 regression statement, Gate D `STRONG`→`MIXED` | 261B remainder — golden/inline expectations encode pre-correction aggregation |
| `goldenCareerAcceptance.test.ts` | 8 | natalStrength `STRONG`→`MIXED` ×3; `missingProvenance` MD/PD entries; G08 Moon source lineage; blockedCount 7→5 | 261B remainder — golden contract expectations; blockedCount 5 is an improvement (2 more G-gates pass) |
| `canonicalCareerFoundationBuilder.test.ts` | 1 | statement `MIXED (STRONG)` → `MIXED (MIXED)` | 261B remainder |
| `goldenAcceptance.test.ts` | 2 | golden baseline still lists old-format `CAREER_STRUCTURAL_..._false` IDs | 261B remainder — golden baseline fixture update |
| `aiContextFactory.test.ts` | 1 | projected strength `STRONG`→`MIXED` | 261B remainder — downstream projection |
| `aiExplanationService.test.ts` | 2 | evidence deep-equal; `ERROR`→`SUCCESS` boundary | 261B remainder — downstream of evidence/ID change |
| `CareerFix10PresentationAcceptance.test.tsx` | 1 | existing-chart-c `natalStrength: 'STRONG'` | 261B remainder — fixture expectation |
| `domainSynthesisGolden.test.ts` | 1 | careerSummary strength no longer VERY_STRONG/STRONG | 261B remainder |
| `stage1AiExplanation.test.ts` | 1 | `supportingEvidence` 0 vs 1 — old-format evidence ID no longer resolves | 261B remainder — ID migration |
| `CareerDomainInterpreterV2StructuralIntegration.test.ts` | 4 | synthetic MIXED fixtures now yield `UNAVAILABLE` / 0 MIXED evidence | **261B remainder — flagged for semantic review**: either intended qualification gating on synthetic inputs or a real MIXED-projection defect; passes at 0ee6e8ef |
| `careerHouseRelationship.test.ts` | 1 | conjuncting+aspect lords dedup: 2 evidence rows vs expected 1 | 261B remainder — likely facet-correlation side effect; review whether both facets should correlate |
| `careerHouseRelationshipSemantics.test.ts` | 1 | statement gains `Qualification: UNQUALIFIED; not established.` suffix | 261B remainder — new qualification output is intended; expectation stale |
| `careerPlanetaryInfluenceE2E.test.ts` | 1 | malformed-aspect quarantine: effect `INSUFFICIENT_DATA` vs expected `DOES_NOT_ACTIVATE` | 261B remainder — enum-path change in window; review intended status |

### 14.2 Group G2 — P2 pattern/mechanism network expansion downstream (~11 tests)

Root cause: the P2 network/pair-endpoint correction enlarged the detected career house network (Bokaro/CANONICAL now yields a `CLUSTER` network over houses 1,3,5,6,7,8,9,10,11,12 instead of the small `STAR` {6,8,11}) and reduced mechanism candidates (11→4). This cascades into pattern golden IDs, detector house lists, C8 coverage counts, C9 candidate diagnostics, and product/service synthesis lengths. All are the same upstream change already audited under §4 "P2 pattern/mechanism evidence"; expectations encode the pre-expansion network.

| File | Tests | Representative failure | Owner / disposition |
|---|---|---|---|
| `careerPatternAnalysis.test.ts` | 1 | golden pattern ID: STAR {6,8,11} → CLUSTER 10-house network | 261B remainder — P2 provenance review |
| `careerPatternClassification.test.ts` | 1 | frozen pattern output deep-equal (same network change) | 261B remainder |
| `selectedPeriodProductService.test.ts` | 1 | synthesis artifacts length 11 vs 4 (mechanism candidates) | 261B remainder |
| `selectedCareerDashaDetectorResolution.integration.test.ts` | 1 | pattern houses `[1,3,5,6,7,8,9,10,11,12]` vs `[6,8,11]` | 261B remainder |
| `careerExpressionCanonicalProductionIntegration.test.ts` | 3 | C9W-003 extra `C9_EXPRESSION_CANDIDATE_ONLY` diagnostic; C9W-004 zero qualification statuses; C9W-005 missing candidate diagnostic on Mars MD | 261B remainder — C9 consumes changed C8/P2 provenance; rules themselves frozen per §3 |
| `goldenCareerAcceptance.test.ts` | (in 8 above) | C8 coverage `mechanismCandidateCount` 11→4; `missingProvenance` MD/PD; blockedCount | 261B remainder — same P2 change |
| `liveChartPatternAudit.diagnostic.test.ts` | 1 | frozen assertion expects 0 networks for Bokaro; now 1 generic `CAREER_HOUSE_NETWORK` | 261B remainder — diagnostic frozen-fixture assertion; confirm generic-network detection is intended, then update |

### 14.3 Counts by disposition

- **261B remainder:** all 40 (G1 ~29 + G2 ~11). No failure was resolved merely by an assertion update — each maps to a named upstream behavior change (C4 identity/aggregation or P2 network expansion) whose expectations await the PR-261B semantic review.
- **261C snapshot:** 0 — no failing test is a `.snap` mismatch; the two dasha snapshots were already updated in b7ee94f.
- **Pre-existing:** 0 within this list (verified against `0ee6e8ef` for the four suspicious files).
- **Unrelated:** 0.
- **Separate ownership:** the 4 parent-baseline failures (`productAnalysisService.integration.test.ts` ×2, `careerPhase5bCanonicalAcceptance.test.ts` ×2) — not counted here.

### 14.4 Items needing explicit semantic review inside 261B

1. `CareerDomainInterpreterV2StructuralIntegration` ×4 — synthetic MIXED fixtures returning `UNAVAILABLE`: confirm qualification gating intentionally suppresses them, else it is a MIXED-projection defect.
2. `careerHouseRelationship` dedup — two rows where one correlated fact was expected.
3. `careerPlanetaryInfluenceE2E` — `INSUFFICIENT_DATA` vs `DOES_NOT_ACTIVATE` status semantics.
4. `liveChartPatternAudit` — whether a generic whole-chart `CAREER_HOUSE_NETWORK` should be emitted for Bokaro at all.

## 15. Verification record (this audit)

| Command | Result |
|---|---|
| `npx vitest run` (full suite) | 19 failed files / 40 failed tests; 488 files passed; 10064 passed / 40 failed / 5 skipped — classified in §14 |
| `npx tsc --noEmit` | clean except the temporary `tmpEvidenceDump.test.ts` (removed after evidence capture); re-run clean |
| `npm run lint` (= `tsc --noEmit`) | same as above |
| `npm run build` | success — vite build, 2832 modules, 11.84s |

New test added: composite dusthana mechanism provenance in `careerMechanismResolver.test.ts` — same mechanism type across different dusthana pairs yields distinct candidates keyed to their own establishing edges, and a collateral occupant of the composite pattern receives no candidate. Passes.

No production rule changes. No snapshot regeneration (261C scope). Temporary capture artifacts (`tmpEvidenceDump.test.ts`, `tmp-evidence-dump/`) removed before commit.

## 16. Expectation-update pass — per-failure dispositions (post-§14 audit)

Scope: all 40 §14 failures plus downstream consumers (`aiContextFactory`, `aiExplanationService`, `CareerFix10PresentationAcceptance`, `domainSynthesisGolden`, `stage1AiExplanation`, `goldenAcceptance`). No production code changed; every update cites the verified root cause. Snapshot regeneration remains deferred to 261C.

### 16.1 P0 audit outcomes

1. **Graph edge admission (G2 root cause).** `buildCareerStructuralReasoning` → `buildCareerGraphFactsFromStructural` → `detectCareerHouseNetworks` admits every C4 relationship edge touching a non-NEUTRAL house; `extractRelevantEdges`/`buildHouseProjection` contain no qualification filter. P2-02 is a structural-only contract, so unfiltered admission is intended — the 10-house `CLUSTER` (houses 1,3,5,6,7,8,9,10,11,12) is valid: all 44 canonical edges (39 Bokaro) resolve to real C4 rows, 0 unresolved. Expectation updates in `careerPatternClassification.test.ts` and `liveChartPatternAudit.diagnostic.test.ts` are justified; no production fix required.
2. **Moon source lineage (G08).** No standalone Moon source token exists; Moon appears only inside composite C4 relationship IDs (e.g. `EXCHANGE:10:11:MERCURY:MOON`) whose `source`/`provenance.source` is `C4_STRUCTURAL_REASONING`. The missing `exactMoonSource` is absence of a separate Moon source identity, not a dropped producer — expectation updated.
3. **Jupiter MD/PD provenance.** The 4 remaining C8 mechanism candidates are each traceable to a Jupiter-owned establishing edge (`ASPECTS:PLANET:JUPITER→HOUSE:12` etc.). `C9_EXPRESSION_CANDIDATE_ONLY` correctly yields `activationEligibility: NONE` → `DOES_NOT_ACTIVATE`/`NEUTRAL` is correct behavior; expected provenance sets and diagnostic codes updated (`DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE` + `DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED`).

### 16.2 G1 dispositions (C4/C7 identity + aggregation)

- `CareerDomainInterpreterV2.test.ts` (10), `goldenCareerAcceptance.test.ts` (8), `canonicalCareerFoundationBuilder.test.ts` (1), `goldenAcceptance.test.ts` (2 — resolved by `careerGoldenBaseline.ts` regeneration, no test edit), `CareerFix10PresentationAcceptance.test.tsx` (1), `domainSynthesisGolden.test.ts` (1): `natalStrength`/`natalPromise` `STRONG`→`MIXED` and downstream `MODERATE` synthesis strength; `strongestDomains` drops CAREER. Root cause: facet-qualified `CAREER_NATAL_MIXED` polarity pairs + qualification gating split MIXED-owner weight. Verified actual values before each update.
- `aiContextFactory.test.ts` (1): `context.career.natalPromise` projects canonical C11 `natalStrength` (now MIXED); the legacy `themeInterpretationV2.careerNatalPromise.status` (STRONG) is an independent coarser evaluator — same documented divergence class as `d10Relationship`. Assertion now compares against `canonicalC11.natalStrength`.
- `aiExplanationService.test.ts` (2): canonical C11 IDs are semantic identity keys, distinct from colon/composite occurrence IDs; `CAREER_NATAL_MIXED` pairs share one `identityKey` across two facet occurrences. (a) A06 citation now selects the first canonical id backed by a materialized SUPPORT explanation finding; uniqueness assertion filters the SUPPORT facet. (b) AI-02 `FINDING` claims address occurrence findings only — `finding:evidence:<canonicalId>` is legitimately `INVENTED_ID`; test now cites the materialized SUPPORT finding and asserts `OCCURRENCE_ID` resolution plus non-hijack by the injected colliding occurrence. Canonical-namespace precedence remains covered by the GENERAL_QUERY (LOCAL_LEGACY) sibling test.
- `stage1AiExplanation.test.ts` (1): `evidence[0]` is now a NEUTRAL/MIXED record; test selects the first career evidence projecting `SUPPORT` via `buildAiContext`.
- `CareerDomainInterpreterV2StructuralIntegration.test.ts` (4) — **§14.4 item 1 resolved**: intended qualification gating. Post-a7f6a543 conditional+qualification gating marks all synthetic `MIXED_STRUCTURAL_CHART` relationships `UNQUALIFIED`/`NEUTRAL` → `UNAVAILABLE`. Fixed by `qualifiedMixedStructuralReasoning()` helper supplying synthetic FULL-assessed `CareerPlanetaryConditionResult`s (mirrors `careerStructuralEvidenceIdentity.test.ts`); verified unqualified→`UNAVAILABLE`, qualified→`MIXED`.
- `careerHouseRelationship.test.ts` / `careerHouseRelationshipSemantics.test.ts` (2) — **§14.4 item 2 resolved**: facet correlation. Conjuncting+aspect lords now yield 2 facet-qualified rows (dedup test updated to build qualified semantics); statement gains `Qualification: UNQUALIFIED; not established.` suffix — intended output.
- `careerPlanetaryInfluenceE2E.test.ts` (1) — **§14.4 item 3 resolved**: malformed-aspect quarantine reports input insufficiency (`INSUFFICIENT_DATA`), not non-activation; status-semantics expectation updated.

### 16.3 G2 dispositions (P2 network expansion)

- `careerPatternAnalysis.test.ts`, `careerPatternClassification.test.ts`, `selectedCareerDashaDetectorResolution.integration.test.ts`, `selectedPeriodProductService.test.ts`, `careerExpressionCanonicalProductionIntegration.test.ts` (3), `liveChartPatternAudit.diagnostic.test.ts` (1) — **§14.4 item 4 resolved**: generic whole-chart `CLUSTER` network confirmed intended (unfiltered structural admission per §16.1.1); mechanism candidates 11→4 with Jupiter-owned C8 provenance per §16.1.3; `C9_EXPRESSION_CANDIDATE_ONLY` diagnostic expectations reconciled.

### 16.4 Infrastructure isolation

`fullNatalAnalysis.test.ts` + `canonicalPath.test.ts` (56 tests) pass under `--pool=forks --maxWorkers=1` — worker timeouts were resource contention, not assertions. (`--poolOptions.forks.singleFork` is not a valid vitest 4.1.11 CLI flag.)

### 16.5 Verification record (this pass)

| Command | Result |
|---|---|
| `npx vitest run src/domain/career src/product/analysis` | 192 files / 5204 tests — all pass (was 21 failures) |
| `npx vitest run` (6 previously failing downstream files) | all pass after updates |
| `npx tsc --noEmit` / `npm run lint` | clean |
| `npx vitest run src/engine/validation/calculationValidation.test.ts` | 15 failures — **pre-existing/environmental, unrelated**: RG-09 Vimshottari timeline fixtures (`missing timeline period AD:*`); engine-only imports, zero dependency on any file changed in this pass |
| `npx vitest run` (full suite, final) | 514 files / 12310 tests: **15 failed tests, all in `calculationValidation.test.ts`** (RG-09 Vimshottari `AD:*` timeline fixtures — pre-existing/environmental, engine-only, zero dependency on files changed in this pass). All 40 §14 failures resolved; the 2 additional "failed suites" in that run were tmp capture files deleted mid-run, not real failures. |

No production rule changes. No snapshot regeneration (261C scope). Temporary capture artifacts removed before commit.
