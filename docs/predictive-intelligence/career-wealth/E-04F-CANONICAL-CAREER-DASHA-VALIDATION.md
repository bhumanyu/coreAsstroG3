# E-04F — Canonical Career Dasha validation and closeout

**Status: FAIL — exact checkout restored and owner checklist decision recorded; runtime engineering acceptance is not green.** This is a validation record, not a release certificate. No production, test, dependency or snapshot modifications.

## 1. Validation identity

| Field | Observation |
|---|---|
| Repository | bhumanyu/coreAsstroG3 |
| Requested validation branch | `feat/cw-01e-04f-canonical-career-dasha-validation` |
| Frozen main / tested candidate | `beec4277fed2b01067f8edb0a07434857e11f3d3` |
| Original audit SHA | `f02b750a1fd0dfe0e42f5f515dde35c4ad67751b` (ancestor; not current test target) |
| E-04D comparison baseline | `9fd18c3f14b0062659e47777cd73068dc784316d` |
| Pre-E-04 comparison baseline | `bda044bcb250e4e685d9c67057adeeef7094279d` |
| Exact checkout | Detached clean worktree; HEAD equals fetched origin/main, zero changed/untracked paths before and after checks |
| TLS recovery | Trusted environment CA bundle via git http.sslCAInfo, http.sslVerify=true; no certificate-validation bypass |
| Runtime toolchain | Node v22.20.0, npm 10.9.2, Linux x86_64 kernel 6.18.64; pinned tools installed outside repo |
| Dependency installation | Locked npm ci successful on all three worktrees; no dependency/lockfile changes; common lock blob `5c65e6d54ca22c393d3566d684715d41ba47bf3a` |
| Owner decision record commit | `932bd5d0aff781f281f915a15144cd23df4b8ff5` (report only; recorded before tests) |
| Report successor | Documentation-only branch commit; not the tested production SHA |

Original dirty checkout (98 paths) untouched. Initial offline install with host Node 24/npm 11 failed on an uncached yauzl package; trusted-CA installation succeeded, then pinned Node 22/npm 10 offline locked installs passed. No source, dependency or snapshot edits.

## 2. Implementation baseline

E-04A source audit base: `bda044bcb250e4e685d9c67057adeeef7094279d`. E-04B adapter PR #243; E-04C Life Analysis PR (merged at `351353b729588767325f07ca68fb8239f41e9b36`); E-04D review-hardening #249 merged at `9fd18c3f14b0062659e47777cd73068dc784316d`; E-04E #250 merged at `3ef418a5b9e44d27e6fe1ad538a2c5db601e29f7`; E-04E review hardening #252 merged at the original audit SHA, verified ancestor of the current frozen candidate. Earlier E-04E mirror report records 133 passing focused tests, 1 existing skip before final inspector strengthening and 2 final inspector parity tests. These are historical observations, not fresh E-04F results.

## 3. Scope and static audit at the frozen remote SHA

Static evidence references below are exact-commit file names/line ranges, not runtime outcomes.

| Phase | Source evidence and review |
|---|---|
| 1 — E-04B | `domainTimingAdapter.ts:166–397`: exact period/parent/participant/level and interval data; record vs emitted occurrence namespaces, unique ownership, atomic MIXED pairs; canonical and finalSynthesis carried verbatim; missing C9 unavailable, optional PD absent metadata preserved. Scope only written into carrier. No effect or hierarchy resolver called. Adapter test cases 1215–1522 specifically cover independent dimensions, scope, duplicates, collision/foreign period, incomplete MIXED pairs, seven states and historical direction. |
| 2 — E-04C | `lifeAnalysisMapper.ts:193–265`: normalized timing from canonical C9, retained reference and C11 separately; badge reads C11 only, confidence reasons and presentation retained. `dashaHierarchyIntegration.test.ts:36–96` and `lifeAnalysisMapper.test.tsx` C4C-019–034 define continuity/Wealth/legacy checks. |
| 3 — E-04D | `productAnalysisMapper.ts:533–568,2259–2279`: independent canonical period fields, canonicalRole retained separately from historical role vocabulary, canonicalEvidenceIds vs emitted occurrence IDs. `selectedPeriodProductService.ts:203–243,291–371`: compare node, selected context and canonical identities, interval and parent; reject missing/mismatch, legacy clipped isolated, malformed PD revalidates MD/AD before independently evaluating Wealth. Selected projector uses empty occurrence ledger, not a current-period ledger. A→B→C→A and domain independence assertions in selected-current suite and service integration. |
| 4 — E-04E | `buildDashaTimingViewModel.ts:196–197,390–462,471–567`: retains carrier and timing by reference; Wealth remains separate, canonical record ledger and accepted emitted rows separate, unique ID/identityKey plus period ownership checked; incomplete MIXED pair suppressed, unresolved rule explicit. Typed temporal classification; precedence INVALID→MISSING→UNAVAILABLE→UNASSESSED→PARTIALLY_RESOLVED→ASSESSED_EMPTY/AVAILABLE. `CareerTimingCard.tsx` renders four empty states and diagnostic disclosure; `DashaTimingPage.tsx` exposes distinct provenance labels. Dedicated en/hi TRIGGER copy in `careerDashaTimingPresentation.ts`. Actual inspector malformed-input regression coverage must still be demonstrated; adapter-negative tests alone do not prove the panel. |
| 5 — lifecycle | `AppController.ts:39–52,61–151,160–197,202–245`: snapshot-based projection and retry, projection failure independent of baseline, request/analysis ID guards, selected-period publication separate. `AppState.ts` state fields and `DashaPage.tsx:49–55,114–155,264` protect source identity. `src/app/__tests__/AppController.test.ts:268–306` exercises projection failure retention; stale analyze and selection cases exist. Full 13-step lifecycle execution and explicit retry call-count coverage not established on frozen candidate; inspect/add focused tests after freeze gate. |
| 6 — boundaries | `dashaWealthHierarchy.ts`, `dashaHierarchyUtils.ts` and `aiContextFactory.ts` exact baseline/candidate blob equality (section 8). No changes to C9/C11, domain Wealth, reasoning or temporal engines in E-04F. |

## 4. Test execution table

Runtime validation against `beec4277fed2b01067f8edb0a07434857e11f3d3`; pinned toolchain, clean source, committed test fixtures. An external runtime-only Node preload prevented outbound non-loopback fetch/socket requests (including geocoding); existing mocks and loopback permitted, no tests deliberately skipped, no source edits. It is not claimed to be a full network sandbox. Logs retained locally; no private chart inputs/logs committed. Initial successful test commands used --silent and bounded --maxWorkers to reduce resource use.

| Command or suite | Observed result |
|---|---|
| Exact git fetch with trusted CA, HEAD/origin/main comparison, clean status, ancestry | PASS, zero changed/untracked paths |
| Locked npm ci, pinned Node 22/npm 10 | PASS on current and both baseline SHAs |
| npm run lint | PASS (exit 0) |
| npm run build | PASS (exit 0) |
| git diff --check | PASS (exit 0) |
| Adapter: domainTimingAdapter.test.ts | 52 passing assertions observed |
| Life Analysis: lifeAnalysisMapper.test.tsx | 46 passing assertions observed |
| FIX-01: careerFix01Baseline.test.ts | 11 passing assertions observed |
| AppController.test.ts / appControllerAcceptanceAdapter.test.ts | 21 / 9 passing assertions observed |
| dashaTimingViewModel.test.ts | 21 passing assertions observed |
| careerConsumerProjectionParity.test.ts | 2 passing assertions observed |
| dashaHierarchyIntegration.test.ts | 3 passing assertions observed |
| C9 identity matrix focused reproduction | FAIL 9, PASS 7, filtered 204 on each SHA; exit 1 each |
| Historical PBA pair focused reproduction | FAIL 2, filtered 41 on each SHA; exit 1 each |
| Baseline golden acceptance, release gate report, Phase 5B | FAIL 14, PASS 74 (88 total); exit 1 |
| Baseline Career Insights and Wealth page | FAIL 1, PASS 26 (27 total); exit 1; Wealth baseline suite passed |
| Baseline Career locale guard | FAIL 2, PASS 7; exit 1 |
| Candidate Wealth page targeted test | FAIL 1, filtered 16; exit 1 |
| Root npm test -- --silent --maxWorkers 4 | FAIL observed (final counts pending at checkpoint) |
| Combined domain, product, UI focused command (standard config) | FAIL observed (final counts pending at checkpoint) |
| Golden renderer acceptance | 5 passing assertions observed |
| npm run test:temporal-validation -- --silent --maxWorkers 1 | PASS 11/11, exit 0 |
| careerDashaLocalizationParity.test.ts | 7 passing assertions observed, seven state labels / four empty states / TRIGGER |
| Remaining individual E-04E suites and full PBA-10 | results pending at checkpoint |

No test is declared green based only on an in-progress command. Subsequent completed runtime results supersede this checkpoint below.

## 5. Historical PBA-10 baseline failures and disposition

Both cases were independently rerun on clean E-04D baseline `9fd18c3f14b0062659e47777cd73068dc784316d` and candidate `beec4277fed2b01067f8edb0a07434857e11f3d3` with identical pinned tooling/fixtures; both commands exit 1 (2 failed, 41 filtered). No new behavior in these assertions. Owner disposition explicitly received: “Accept them as documented pre-existing failures for E-04F engineering acceptance, but retain them explicitly as open defects.”

| Case | Actual on both SHAs | Classification |
|---|---|---|
| golden test: full selectedPeriod DTO structure with valid selection | Actual compatibilityStatus LEGACY_CLIPPED; actual qualificationBasis UNAVAILABLE / qualificationStatus UNAVAILABLE vs expected CANONICAL_STATUS / CANONICAL | Existing selected DTO fixture/contract mismatch; not an E-04E regression. |
| parity: selectedPeriod in AI context projects to DTO (canonical projection with explicit dropped fields) | AI actual CANONICAL_STATUS vs product expected UNAVAILABLE | Existing AI/product compatibility mismatch; E-06 boundary; no AI code changed. |

Neither is accepted as passing. No golden snapshot updated. Owner accepts these two documented failures for E-04F engineering acceptance only; both remain open defects. This does not waive other failures, signify runtime PASS, or authorize release.

## 6. Semantic and snapshot review

Independent Vite SSR validation harness outside the repository invoked the actual ProductAnalysisService and trusted Career/Wealth conclusion accessors with the committed CANONICAL_BIRTH_DETAILS fixture and fixed asOf 2024-06-01T00:00:00.000Z on the pre-E-04 baseline and current candidate. Both exit 0. This is one fixture, not universal proof. No birth input or private chart data included in report.

| Dimension | Serialized equality / actual difference |
|---|---|
| C9 canonical incl period, direction/effect, hierarchy and provenance | Identical; SHA-256 0e363103d65d2a7c6504916010dd4d847dcef418a4215ae884154b8f293da350 |
| C11 canonical incl conclusion, confidence, reasons, evidence, diagnostics | Identical; 4c90326b47ec709d3b75ff3db52fc62f7d0bc7fa33f53e2fd4c4beb9b6ec690d |
| CW-05 | Identical; b1a5b9da548fe0e997f4cdb48b04bc526779d610c921817beee17aada6cb7ec2 |
| Wealth hierarchy | Identical; 8caea4543841c06638c2d3eb378b40f6cf24eb44294b618afddf71eccb7bb1cb |
| Wealth timing | Identical; 8c0cba23ad8045f7039710b9454532e0792a6d55360cf8c36b691094eb041aaf |
| Canonical Dasha occurrences | Identical; 1b566ea00f34e9855f13f9c37573b6b0f44c05662c54f343ef64f82b5cb31bc0 |
| Career badge | Identical |
| Career timing | 25 additive fields only: seven per level (assessment, canonicalEvidenceIds, evidenceBasis, expressionEvidenceCount, role, semanticStatus, strength), plus four canonical overall fields |
| Product Dasha | 38 additive fields only: five overall, six hierarchy, nine per level (assessment, canonicalEvidenceIds, canonicalRole, evidenceBasis, evidenceOccurrenceIds, expressionEvidenceCount, semanticStatus, strength, traceability) |

No existing field removed or changed in these projections. No snapshots altered. Localized UI, malformed state/provenance, and selected/current changes assessed separately by named tests.

## 7. Twenty-item acceptance matrix

The superseding checklist is explicitly owner-approved. Runtime evidence below is limited to completed tests; remaining mandatory evidence stays blocked.

| # | Check | Status and evidence |
|---|---|---|
| 1 | Merged E-04D base | PASS: ancestor verified; clean candidate includes E-04E hardening |
| 2 | Consumer audit before production edits | PASS (static): E-04A/E-04E phase 0 records; E-04F doc-only |
| 3 | Additive optional carrier and legacy compatibility | BLOCKED pending individual legacy suite; additive fixture comparison passed |
| 4 | No runtime circular dependency introduced | PASS: lint/build exit 0, type-only imports |
| 5 | No Career compatibility resolver in builder | PASS: parity and hierarchy integration tests; static call graph |
| 6 | No additional combineTimingHierarchy invocation for Career | PASS: parity spy; Wealth shared helper retained |
| 7 | Canonical projection and normalized timing retained by reference | PASS: parity test |
| 8 | Original period identities, parents, dates, independent roles, directions, effects, strengths | PASS: adapter 52, parity 2; scope metadata unchanged |
| 9 | Assessments, semantic status, diagnostic and occurrence namespaces | BLOCKED in part: adapter negative cases and positive inspector rendering pass; direct inspector malformed-ownership/duplicate identityKey/incomplete MIXED tests not separately established |
| 10 | Overall status, hierarchy/refinements/concurrent challenge/relationship retained | PASS: parity and integration tests |
| 11 | Seven-state precedence | PASS: dedicated view-model states, temporal diagnostic classification |
| 12 | Complete assessment distinct from empty ledger | PASS: seven-state and completed-per-level cases |
| 13 | Missing PD stays missing | PASS: adapter real producer missing-PD test |
| 14 | Current and selected isolation | BLOCKED pending dedicated isolation suite and product service final results |
| 15 | Retained snapshot and projection retry | PASS for existing AppController (21) + acceptance adapter (9) checks; dedicated retry suite pending |
| 16 | C11 continuity | PASS for Life Analysis and one exact before/after canonical fixture; dedicated suite pending |
| 17 | Wealth isolation | BLOCKED full regression: semantic fixture and Life Analysis Wealth checks pass, root Wealth page failure is unrelated presentation scope; dedicated suite pending |
| 18 | en/hi semantic parity, unavailable not negative | PASS: seven localization/card-state tests, role-specific TRIGGER |
| 19 | Legacy compatibility and AI boundary | BLOCKED pending legacy suite; AI production blob unchanged; historical PBA open defects dispositioned |
| 20 | Full engineering and release acceptance | FAIL: observed root, focused and golden failures; lint/build pass; release status separate |

Original E-04A §9 17-item external checklist wording unavailable. Owner explicitly confirmed: “Yes — the E-04E 20-item checklist supersedes the original.” Recorded before execution in `932bd5d0aff781f281f915a15144cd23df4b8ff5`. No new domain approval asserted.

## 8. Scope audit

GitHub compare from pre-E-04A base to frozen main: 111 commits, 97 changed paths (includes unrelated UI work); no production paths in src/domain/career, src/domain/wealth, src/domain/reasoning, src/engine or src/ai/context/aiContextFactory.ts; changed Career selected activation and AI context test files are not producer changes. Package/lockfile not changed across this compare.

| Exact baseline/candidate blob comparison | SHA (both) |
|---|---|
| dashaHierarchyUtils.ts | c92a1093569fb93a862a1acd3bf010b46405a8b9 |
| dashaWealthHierarchy.ts | 0f60fd94ac45356c7d24d54971d2b3244d15308c |
| aiContextFactory.ts | ae1851d74fd0ad3ce430619e9df7dfd814207d75 |
| package.json | 808e7f8226b3d286b8e77090a28218e861d682c6 |

Named exact-SHA source paths inspected: adapter retains compatibility export getCareerTimingActivations; Life Analysis creates canonical carrier; Product Analysis and selected-period service consume canonical types; Dasha Timing builder does not call synthesizeCareerDashaHierarchy or combineTimingHierarchy; dashaCareerHierarchy.ts compatibility wrapper retains combineTimingHierarchy; dashaWealthHierarchy.ts uses it; AI factory still calls synthesizeCareerDashaHierarchy at line 876, explicitly deferred to E-06. AppController forwards retained canonical projection. Repository-wide git grep on exact SHA completed; 28 matching paths reviewed. Remaining authoritative-sounding AI compatibility call is deferred to E-06; shared utility remains for Wealth and legacy wrapper. Branch diff vs origin/main lists only this validation document; git diff --check clean. This report commit alone changes documentation. No global concurrency token, engine changes or fixture modifications.

## 9. Remaining defects and blockers

| Failure group | Observed classification / disposition |
|---|---|
| Historical PBA-10 (2) | Same mismatch on both SHAs; owner accepts for E-04F only, open defects (section 5). |
| Selected C9 invalid-identity matrix (9) | Same test failures on clean E-04D base and candidate; invalid AD/PD ID syntax/level/planet or parent relationships, expected result defined but absent. Pre-existing contract/test mismatch, exact root-cause disposition pending. No production changes. |
| Golden acceptance (10) | Same test names on base and candidate; baseline dangling legacy MD:JUPITER:PRIMARY_DRIVER:SUPPORT/UNAVAILABLE:STRUCTURAL evidence path. Existing evidence/consumer continuity defect, not proved fixed by E-04; owner disposition pending. |
| Phase 5B Career acceptance (3) | Same failures on both; canonical occurrence ledger expected counts 26/0 vs actual 41/15 on baseline, missing-evidence selector expected undefined vs UNKNOWN. Existing acceptance/contract mismatch, owner disposition pending. |
| Release policy (1) | Same policy assertion fails on both, existing release configuration defect; release certification separate. |
| Career Insights canonical source inventory (1) | Same test name fails on both; producer source family inventory mismatch, existing defect; owner disposition pending. |
| Career locale field guard (2) | Both tests reproduce on baseline (22 and 20 unclassified fields); existing inventory/coverage mismatch; verify exact field diff before considering any correction. |
| Wealth page rendered sections (1) | Candidate fails independently (missing 'No Material Trigger' label), E-04D baseline Wealth suite passes. Unrelated Wealth presentation/test change outside Career E-04; shared utility and deterministic Wealth outputs unchanged on reference fixture. Separate correction required; no Wealth edits here. |

Existing earlier main TS2304 fixed by subsequent main movement; current local lint passes. Remaining root/focused final counts and additional failure classifications to be recorded when commands complete. Direct malformed inspector coverage and comprehensive lifecycle evidence still require explicit accounting. No production/snapshot edits. No claims of predictive accuracy.

## 10. Final engineering status

**FAIL / not closed.** Checkout and checklist gates closed; lint/build/diff and FIX-01 tests successful; runtime root and focused failures observed, further results pending. The two specifically dispositioned PBA failures remain open; other failures have no owner waiver. Keep PR draft and unmerged; no new engine or methodology changes. If a genuine E-04 production defect is established, correct in a separately reviewable commit and restart exact-SHA validation.

## 11. Domain approval and release status

- **Engineering:** FAIL as above.
- **Domain approval:** no new methodology or decision asserted; DR-05/DR-06 remain pending. No predictive validation claim.
- **Release certification:** not established. Observed exact-merge push runs at time of audit (2026-12-31 GitHub timestamps, local date 2027-01-01): [CI 52974120589](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52974120589) completed FAILURE, server-verify job 164017022534 SUCCESS, build-and-test job 164017022814 failed Run lint with TS2304 above, dependencies installed successfully in CI, subsequent tests/build/Gate-0 steps skipped; [Browser Acceptance 52974120549](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52974120549) in progress, chromium-acceptance job 164017189093. Gate-0 parity/certification skipped in observed run, not passed. These status observations do not impose an additional E-04F CI/release blocker per owner instruction; local engineering acceptance is independently required. No workflow triggered, retried or modified by this report.

### Subsequent main movement (observed 2027-01-01)

At PR #254 creation main was `beec4277fed2b01067f8edb0a07434857e11f3d3`, three commits ahead of the frozen audit SHA. GitHub compare shows 11 files changed, Wealth presentation/test paths and shared locale resources only; none overlap this report. The earlier TS2304 is corrected in the newer WealthFinancialFactsSection.tsx (blob `f2f0ceee126d6c9246d671eb9f97667a2c47b311`, line 76 now destructures i18n). Newer-main CI run [52976776349](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52976776349), job 164025865337, reports lint SUCCESS, tests FAILURE, subsequent build/Gate-0 SKIPPED; server-verify SUCCESS (164025865656). [Browser Acceptance 52976776326](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52976776326), job 164026003133, completed FAILURE. Newer test failure not classified here; independent local test execution still required. No changes to those files by E-04F. Historical exact-merge lint failure remains evidence for frozen original SHA only, not claimed current. Re-freeze the then-current main after checkout restoration; do not use the old audit as current validation. The original 20-item checklist statuses remain unchanged pending fresh validation.

### Checkout recovery and owner decision (2027-01-01)

**Owner approval explicitly received:** “Yes — the E-04E 20-item checklist supersedes the original.” This resolves the checklist ambiguity; the numbered working matrix in section 7 is the authoritative E-04F gate. No additional domain/methodology approval asserted.

The certificate issue was corrected using the environment-provided trusted CA bundle (`$SSL_CERT_FILE`) through `git -c http.sslCAInfo="$SSL_CERT_FILE" -c http.sslVerify=true fetch origin main`. TLS verification stayed enabled. Git fetch succeeded; a separate detached worktree was created without altering the 98 existing changed/untracked paths. Freeze check: HEAD and origin/main both `beec4277fed2b01067f8edb0a07434857e11f3d3`, merged hardening `f02b750a1fd0dfe0e42f5f515dde35c4ad67751b` verified ancestor, git status porcelain zero paths, tracked package-lock.json, Node v24.24.0/npm 11.21.3/Linux x86_64 6.18.64. Initial git diff --check exit 0. Runtime validation begins against this candidate only after locked dependency installation. Report branch remains documentation-only; no merge.
