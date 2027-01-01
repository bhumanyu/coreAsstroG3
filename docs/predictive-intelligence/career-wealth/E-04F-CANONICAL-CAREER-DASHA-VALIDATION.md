# E-04F — Canonical Career Dasha validation and closeout

**Status: BLOCKED — static source audit complete for named paths; exact-checkout engineering acceptance and owner checklist disposition pending.** This is a validation record, not a release certificate. No production, test, dependency or snapshot modifications.

## 1. Validation identity

| Field | Observation |
|---|---|
| Repository | bhumanyu/coreAsstroG3 |
| Requested validation branch | `feat/cw-01e-04f-canonical-career-dasha-validation` |
| Frozen remote main/candidate | `f02b750a1fd0dfe0e42f5f515dde35c4ad67751b` |
| Remote base comparison | GitHub compare reports identical, ahead 0 / behind 0, contains merged PR #252 |
| Local HEAD | `60eeb2d7984fbaabb29a8c7abcc5cbb7e6bd30cd` |
| Local origin/main | `6df29c9ec58ff525deebc461bca704f527e23563` (stale) |
| Working tree | 98 modified/untracked paths; NOT clean |
| Local environment observation | Node v24.24.0, npm 11.21.3, Linux x86_64 kernel 6.18.64 |
| Fetch / exact checkout | BLOCKED: `git fetch origin main` failed with self-signed certificate in certificate chain; `git cat-file -t f02b750a1fd0dfe0e42f5f515dde35c4ad67751b` could not find object |
| Dependency installation | Not attempted on stale/dirty source; no lockfile or dependency changes |
| Report successor | This report-only commit, identifiable by branch history; tested production candidate would remain the SHA above until main changes |

Remote exact SHA frozen through connector; no local exact-SHA execution claimed. Do not reset the dirty worktree or bypass certificate validation. Use a separate clean authenticated checkout. Historical synchronized-mirror verification is not a substitute.

## 2. Implementation baseline

E-04A source audit base: `bda044bcb250e4e685d9c67057adeeef7094279d`. E-04B adapter PR #243; E-04C Life Analysis PR (merged at `351353b729588767325f07ca68fb8239f41e9b36`); E-04D review-hardening #249 merged at `9fd18c3f14b0062659e47777cd73068dc784316d`; E-04E #250 merged at `3ef418a5b9e44d27e6fe1ad538a2c5db601e29f7`; E-04E review hardening #252 merged at the frozen candidate. Earlier E-04E mirror report records 133 passing focused tests, 1 existing skip before final inspector strengthening and 2 final inspector parity tests. These are historical observations, not fresh E-04F results.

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

No fresh local tests executed: Phase 0 failed. The following commands are the remaining exact-candidate execution sequence. Use the existing committed fixture/mock approach; review outbound geocoding/private data tests before running root tests. Record every blocked/failed/skipped test and owner disposition, not silent omissions. The separately observed GitHub CI lint failure is in section 11.

| Command (PowerShell use npm.cmd/npx.cmd) | Result |
|---|---|
| `git status --short; git rev-parse HEAD; git rev-parse origin/main` | FAIL freeze: 98 paths dirty, mismatched older SHAs |
| `git fetch origin main` | BLOCKED certificate error |
| `npm ci` | BLOCKED freeze |
| `npx vitest run --config vitest.standard.config.ts src/domain/interpretation/domainTimingAdapter.test.ts` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/life-analysis` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/analysis` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/app src/pages/__tests__/DashaPage.test.tsx src/domain/wealth` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/careerConsumerProjectionParity.test.ts` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/careerSelectedCurrentIsolation.test.ts` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/careerDashaLocalizationParity.test.ts` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/careerC11Continuity.test.ts` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/careerWealthIsolation.test.ts` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/careerLegacyCompatibility.test.ts` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/dashaTimingViewModel.test.ts` | BLOCKED |
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/architecture.test.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts` | BLOCKED |
| `npm run test:temporal-validation` | BLOCKED (script exists) |
| `npm run test:pba10` | BLOCKED (script exists) |
| `npm test` | BLOCKED exact freeze; earlier external-geocoding/privacy limitation requires mocked fixture/owner disposition |
| `npm run lint` | BLOCKED locally; exact-merge CI lint FAIL (section 11) |
| `npm run build` | BLOCKED locally; CI skipped |
| `git diff --check` | BLOCKED exact checkout; report branch remote diff should be doc only |

## 5. Historical PBA-10 baseline failures and disposition

Both documented cases remain present in frozen source (`productAnalysisService.integration.test.ts`, line 470 and 1379). The E-04E report records reproduction on implementation and E-04D base source mirrors, not on native exact checkout. No fresh result can be inferred for candidate or baseline.

| Case | Historical classification / difference | Candidate / baseline re-run / owner disposition |
|---|---|---|
| golden test: full selectedPeriod DTO structure with valid selection | Legacy-clipped selection expected qualificationBasis CANONICAL_STATUS / qualificationStatus CANONICAL; actual UNAVAILABLE. Prior E-04D contract vs stale fixture. Historical base mirror same mismatch. | BLOCKED / BLOCKED / pending owner ruling; no snapshot update |
| parity: selectedPeriod in AI context projects to DTO (canonical projection with explicit dropped fields) | Historical selected-product vs AI compatibility mismatch: AI CANONICAL_STATUS, selected product UNAVAILABLE. E-06 consumer boundary. Historical base mirror same mismatch. | BLOCKED / BLOCKED / pending owner ruling; no AI production edits |

Run both cases individually using the same immutable fixtures/asOf on the frozen candidate and clean E-04E entry base `9fd18c3f14b0062659e47777cd73068dc784316d`. Record exact expected/actual and exit codes; do not infer a change from the old result. Owner must expressly disposition any continuing baseline failure.

## 6. Semantic and snapshot review

No numerical/serialized before-after snapshot run possible until freeze passes. Static change classification below is not runtime parity evidence. Use identical fixture inputs and pinned asOf for pre-E-04 (`bda044bcb250e4e685d9c67057adeeef7094279d`) and frozen candidate; compare trusted producer C9/C11/CW-05 as well as each consumer projection, not mixed old DTOs as if canonical.

| Dimension | Static evidence/expected classification | Actual runtime difference status |
|---|---|---|
| C9 effect/direction, MD/AD/PD effect, strength | Canonical fields copied; producer unchanged | BLOCKED — investigate any change |
| Roles, semantic status, missing/unavailable states | Independent canonical role retained, legacy compatibility role separate; missing state explicit | BLOCKED — accept only producer-backed correction |
| Resolution/governing/dominant, relationship, concurrent challenge, refinements | Exact hierarchy reference, no product recombination | BLOCKED — investigate any change |
| Record/occurrence/rule/source/root IDs and diagnostics | Adapter guards, provenance inspector; no synthesized IDs | BLOCKED — reject fabrication/ownership collision |
| C11 conclusion/confidence/reasons/evidence/diagnostics | C11 separate reference, producer unchanged | BLOCKED — owner ruling for conclusion/confidence change |
| Wealth hierarchy/CW-05 | Producer/helper unchanged, separate domain evaluation | BLOCKED — investigate any changed deterministic result |
| localized UI / formatting | en/hi role labels and state messages | BLOCKED — accept only label/formatting differences |

No snapshots changed. Report all actual differences, including null vs absent, and resolve any unexpected difference before acceptance.

## 7. Twenty-item acceptance matrix

Working list is the exact numbered E-04E checklist under “Acceptance checklist (20 items derived from requested scope)”. PASS below denotes static-only checks where that is the full check; runtime items remain BLOCKED despite source support.

| # | Check | Status and evidence |
|---|---|---|
| 1 | Merged E-04D base | PASS (static): E-04E doc base #249; frozen main includes #252 |
| 2 | Consumer audit before production edits | PASS (static): E-04A and E-04E phase 0 records; no E-04F source edits |
| 3 | Additive optional carrier and legacy hierarchy compatibility | BLOCKED: dashaTimingTypes + careerLegacyCompatibility test present, execution pending |
| 4 | No runtime circular dependency introduced | BLOCKED: type-only projection imports, lint/build required; exact CI lint unrelated failure |
| 5 | No Career compatibility resolver in builder | BLOCKED runtime: static builder no call, parity spy test pending |
| 6 | No additional combineTimingHierarchy invocation for Career | BLOCKED: parity spy, Wealth shared helper retained |
| 7 | Canonical projection and normalized timing retained by reference | BLOCKED: builder lines 196,412–417; parity test |
| 8 | Original period identities, parents, dates, independent roles, directions, effects, strengths | BLOCKED: adapter 293–323, product mapping 533–568; adapter/parity tests |
| 9 | Assessments, semantic status, diagnostic and occurrence namespaces | BLOCKED: adapter 166–264/303–318, inspector 427–462; verify ambiguous and duplicate records, incomplete split directly |
| 10 | Overall status, hierarchy/refinements/concurrent challenge/relationship retained | BLOCKED: exact carrier; parity and integration tests |
| 11 | Seven-state precedence | BLOCKED: classifier and state coverage table, actual producer cases present, run all seven |
| 12 | Completed assessment distinct from empty ledger | BLOCKED: FULL/RESOLVED gate and coverage table, test |
| 13 | Missing PD stays missing | BLOCKED: adapter 334–365 and selected missing PD tests |
| 14 | Current and selected isolation | BLOCKED: careerSelectedCurrentIsolation A→B→C→A and service tests |
| 15 | Retained snapshot and projection retry | BLOCKED: controller 39–52,202–245, failure retention test; full 13-step coverage not demonstrated |
| 16 | C11 continuity | BLOCKED: Life Analysis 225–258 and careerC11Continuity tests |
| 17 | Wealth isolation | BLOCKED: static helper equality, careerWealthIsolation/Wealth domain suites to run |
| 18 | en/hi semantic parity, unavailable not negative | BLOCKED: careerDashaLocalizationParity incl four empty states/TRIGGER |
| 19 | Legacy compatibility and AI boundary | BLOCKED: legacy tests unexecuted; static AI unchanged verified |
| 20 | Full engineering and release acceptance | FAIL engineering gate: freeze failed and exact CI lint failure; local root/build pending; release gates recorded separately and nonblocking per owner |

Original E-04A §9 17-item external checklist: E-04A audit explicitly records it unavailable at lines 166,183,208, also E-04B/C documents. No original wording recovered. Owner confirmation was pending at report creation; supersession is explicitly recorded in the Checkout recovery and owner decision record below. Do not mark the original checklist satisfied, invent requirements or conclude E-04F complete.

## 8. Scope audit

GitHub compare from pre-E-04A base to frozen main: 111 commits, 97 changed paths (includes unrelated UI work); no production paths in src/domain/career, src/domain/wealth, src/domain/reasoning, src/engine or src/ai/context/aiContextFactory.ts; changed Career selected activation and AI context test files are not producer changes. Package/lockfile not changed across this compare.

| Exact baseline/candidate blob comparison | SHA (both) |
|---|---|
| dashaHierarchyUtils.ts | c92a1093569fb93a862a1acd3bf010b46405a8b9 |
| dashaWealthHierarchy.ts | 0f60fd94ac45356c7d24d54971d2b3244d15308c |
| aiContextFactory.ts | ae1851d74fd0ad3ce430619e9df7dfd814207d75 |
| package.json | 808e7f8226b3d286b8e77090a28218e861d682c6 |

Named exact-SHA source paths inspected: adapter retains compatibility export getCareerTimingActivations; Life Analysis creates canonical carrier; Product Analysis and selected-period service consume canonical types; Dasha Timing builder does not call synthesizeCareerDashaHierarchy or combineTimingHierarchy; dashaCareerHierarchy.ts compatibility wrapper retains combineTimingHierarchy; dashaWealthHierarchy.ts uses it; AI factory still calls synthesizeCareerDashaHierarchy at line 876, explicitly deferred to E-06. AppController forwards retained canonical projection. The repository-wide git grep on exact SHA and branch name-status checks are BLOCKED until clean checkout. Local stale grep is not proof for all remote matches. This report commit alone changes documentation. No global concurrency token, engine changes or fixture modifications.

## 9. Remaining defects and blockers

- **Verified unrelated existing root lint defect:** GitHub Actions exact candidate job 164017022814 reports TS2304 at `src/components/wealth/WealthFinancialFactsSection.tsx(130,300): Cannot find name 'i18n'`. The containing component at line 76 destructures only t from useTranslation('wealth'), then reads i18n.language at line 130. This file has identical blob `bab8ff66d1addefa75575274692abcdac5069f2a` on pre-#252 main `42a80dff2d4f46f8936e838ba64a59e2186a2a57` and candidate; therefore not introduced by E-04E hardening. This is a Wealth presentation defect, not an authorized Career fix. Separate reviewable owner correction required, then re-freeze latest main and restart validation. Do not change Wealth here.
- Clean exact checkout and locked dependencies unavailable in current environment; no TLS bypass or dirty-worktree reset.
- Two historical PBA-10 failure re-runs and dispositions pending.
- Direct inspector malformed-ownership/duplicate/MIXED coverage and complete 13-step lifecycle coverage require runtime verification; source review alone does not establish them. Add focused validation tests if needed after exact freeze.
- Original checklist or express supersession pending.
- External geocoding/private-data tests: use approved fixture/mocking; if unavailable, identify affected tests and obtain owner disposition.

No new E-04 production defect reproduced in this turn. No speculative fix.

## 10. Final engineering status

**BLOCKED / not closed.** Remote main candidate identified; local freeze and execution requirements unmet; 20 working items recorded with explicit statuses; no new code/astrology/effect/confidence/evidence changes. After the unrelated lint correction, create a clean checkout at then-current main, record exact SHA/ancestry and tooling, run commands above, review semantic diffs, record actual results, and resolve owner decisions. If an E-04 defect is reproduced, use a separate narrowly scoped correction and restart validation at the new SHA. Keep this PR draft/open.

## 11. Domain approval and release status

- **Engineering:** BLOCKED as above.
- **Domain approval:** no new methodology or decision asserted; DR-05/DR-06 remain pending. No predictive validation claim.
- **Release certification:** not established. Observed exact-merge push runs at time of audit (2026-12-31 GitHub timestamps, local date 2027-01-01): [CI 52974120589](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52974120589) completed FAILURE, server-verify job 164017022534 SUCCESS, build-and-test job 164017022814 failed Run lint with TS2304 above, dependencies installed successfully in CI, subsequent tests/build/Gate-0 steps skipped; [Browser Acceptance 52974120549](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52974120549) in progress, chromium-acceptance job 164017189093. Gate-0 parity/certification skipped in observed run, not passed. These status observations do not impose an additional E-04F CI/release blocker per owner instruction; local engineering acceptance is independently required. No workflow triggered, retried or modified by this report.

### Subsequent main movement (observed 2027-01-01)

At PR #254 creation main was `beec4277fed2b01067f8edb0a07434857e11f3d3`, three commits ahead of the frozen audit SHA. GitHub compare shows 11 files changed, Wealth presentation/test paths and shared locale resources only; none overlap this report. The earlier TS2304 is corrected in the newer WealthFinancialFactsSection.tsx (blob `f2f0ceee126d6c9246d671eb9f97667a2c47b311`, line 76 now destructures i18n). Newer-main CI run [52976776349](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52976776349), job 164025865337, reports lint SUCCESS, tests FAILURE, subsequent build/Gate-0 SKIPPED; server-verify SUCCESS (164025865656). [Browser Acceptance 52976776326](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52976776326), job 164026003133, completed FAILURE. Newer test failure not classified here; independent local test execution still required. No changes to those files by E-04F. Historical exact-merge lint failure remains evidence for frozen original SHA only, not claimed current. Re-freeze the then-current main after checkout restoration; do not use the old audit as current validation. The original 20-item checklist statuses remain unchanged pending fresh validation.

### Checkout recovery and owner decision (2027-01-01)

**Owner approval explicitly received:** “Yes — the E-04E 20-item checklist supersedes the original.” This resolves the checklist ambiguity; the numbered working matrix in section 7 is the authoritative E-04F gate. No additional domain/methodology approval asserted.

The certificate issue was corrected using the environment-provided trusted CA bundle (`$SSL_CERT_FILE`) through `git -c http.sslCAInfo="$SSL_CERT_FILE" -c http.sslVerify=true fetch origin main`. TLS verification stayed enabled. Git fetch succeeded; a separate detached worktree was created without altering the 98 existing changed/untracked paths. Freeze check: HEAD and origin/main both `beec4277fed2b01067f8edb0a07434857e11f3d3`, merged hardening `f02b750a1fd0dfe0e42f5f515dde35c4ad67751b` verified ancestor, git status porcelain zero paths, tracked package-lock.json, Node v24.24.0/npm 11.21.3/Linux x86_64 6.18.64. Initial git diff --check exit 0. Runtime validation begins against this candidate only after locked dependency installation. Report branch remains documentation-only; no merge.
