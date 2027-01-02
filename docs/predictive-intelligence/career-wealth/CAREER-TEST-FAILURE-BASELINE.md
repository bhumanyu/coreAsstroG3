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
