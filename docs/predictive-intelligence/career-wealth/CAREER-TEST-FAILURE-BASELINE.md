# Career test failure recovery — PR-261A

Status: **OPEN — evidence identity audited; full runtime baseline classification pending.** This recovery is independent of PR #261, which is already merged at the frozen head. No change to that PR.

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

At the next serial-run observation, both Dasha timing view-model suites had passed 21 tests each, the current product service integration file passed 43 tests, and the parent golden acceptance file reported 50 passed / 2 failed (the approved canonical-baseline assertion and the combined Career baseline/surface gate). Those parent failures are evidence that some golden differences predate #261; the exact failure payloads and full current/parent intersection remain to be established, and this is not a PBA-10 waiver or a complete baseline classification. See the run output for full context; no golden snapshots were modified.
