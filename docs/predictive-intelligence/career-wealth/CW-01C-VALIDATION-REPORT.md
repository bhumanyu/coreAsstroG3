# CW-01C — Career C7 source occurrence / per-level assessment hardening

**Document-set version:** CW-01 v0.2.0
**Exact main base:** `69fad4f22297841940d9192eb9df13582f2dcbaa` (merge of PR #218)
**Pre-change audit commit:** `f6bf3a722da85ebd2b210c3bd630035771f2e095`
**Tested candidate SHA:** `cbe848b997edca92ef3e246ee53b80b5f6d99a15`
**Report-only successor SHA:** `aa8707adf42a8179cdbbc0a421be56284dba35b3` (report creation; next commit only labels this SHA).
**Branch:** `feat/cw-01c-assessment-provenance-contract`
**Final original PR #221 head (SHA-label-only):** `5d22011451d4a5017c949368ba587f1bbb1ba716`
**Merged revision / closeout tested-on SHA:** `7e47ad728b73a919a9060135bacc6ee5e158a738`
**Date:** 2026-12-30
**Engineering:** scoped CW-01C implementation verified and complete; see merged-revision closeout below.
**Release certification:** NOT CERTIFIED — Gate-0 parity/certification failed, browser acceptance incomplete, FIX-11 owner acceptance/release disposition outstanding.
**Domain approval:** DR-05 and DR-06 PROPOSED; DR-08 unchanged. No new methodology or owner receipt asserted.

CW-01B metadata correction is an independent docs-only PR #220 because PR #218 had already merged. CW-01C is based on main, not the unmerged follow-up. The decision-record additions are separate from #220's header correction.

## Audit and scope

The [evidence identity and completeness contract](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md#cw-01c--exact-main-source-occurrence-and-per-level-audit) records the pre-change audit and precise corrected behavior. Verified exact-main blob hashes for all edited base files, C4/C7 integration, C9 activation/integration/period assessment, hierarchy test and relationship assessment. Main was one merge commit ahead of the prior verified PR #218 head with no file differences. Test execution used the verified local mirror; candidate source/test blob hashes were checked against the GitHub commit. The audit and implementation commit are separately identified. The report-only successor records results and contains no source/test changes; the SHA-label-only follow-up, if present, changes only this report.

| Boundary | Finding | Resolution |
|---|---|---|
| Actual C4 producer | `createStructuralEvidence` emits recorded `CAREER_STRUCTURAL:<semanticKey>` ID, scoped to its source records; C4 owns that content-derived ID, not a global engine aspect ID. | No producer change. |
| C7 pass-through | `buildCareerLordRelationships` passes `evidence.id` as `sourceOccurrenceId`; semantic engine preserves valid IDs. Equal semantic keys retained input order; missing/sentinel IDs could persist. | Omit invalid/absent IDs, order by existing semantic key then source ID; retain distinct occurrences. |
| C7 linkage | Producer duplicate marker could spill to non-participant periods; direct duplicate source IDs could bypass quarantine. Generated key collision with distinct valid source IDs was mislabeled as source duplicate. | Whole-C7 namespace collision check, no accepted ambiguous IDs, existing diagnostics, period-local attribution; context-only rows retained. |
| Independent C9 levels | Activation already builds evidence separately per current/selected lord; period assessment takes matching-level trace, condition and linkage. | No activation or hierarchy code changed. Six independent missing/duplicate perturbations at linkage and canonical integration prove sibling isolation and unchanged activation evidence/effect. |

### Intentional baseline differences

1. Prior fixture: same-semantic supporting then challenging C4 occurrences followed input order. Corrected: challenging then supporting by exact source-ID order; both IDs and semantics unchanged. Root cause C7 equal-key tie; producer order only, not an interpretive ranking. Existing expected order updated explicitly and reversed-input test added.
2. Direct C7 duplicate ID previously survived in multiple linkage sourceOccurrenceId fields with only a convergence diagnostic. Now all matching rows retain context but omit the ambiguous ID, existing duplicate/unavailable diagnostics and unavailable C7 family. No first/last winner or replacement.
3. A duplicate C7 diagnostic formerly appeared for unrelated active planets and for generated-key collisions when distinct real source IDs survived. Now only relevant participants receive source-duplicate diagnostics, and legitimate distinct source IDs retain assessed C7 family. A historical generic identityDiagnostic with missing source ID cannot distinguish generated/source collision; retain diagnostic conservatively without fabricating identity.

Namespace tests, existing selected-period identity tests, actual C4 producer/C7 pass-through and linkage refs were preserved. C7 ruleIds remain empty for the unapproved catalogue; C7 cannot establish LINKED. C4/C5 mismatch and C5/C6 completeness rules remain intact. Existing generated C9 keys in legacy activationRuleIds, parsed natal roots and absent general C5/C6 per-fact IDs/coverage remain open, not claimed repaired; no legacy consumer migration or rule-ID fabrication in CW-01C. C4 relationship rules, C9 effect rules, Dasha calculations, hierarchy/DR-08, relationship precedence, C11/CW-05 authority, Wealth, AI and UI source unchanged.

## Files changed

- Production (only two): `src/domain/career/careerLordRelationshipSemantics.ts`, `src/domain/career/careerDasha/careerDashaLinkage.ts`.
- Tests: `careerLordRelationshipSemantics.test.ts`, `careerLordRelationshipIntegration.test.ts`, `careerDasha/careerDashaLinkage.test.ts`, `careerDasha/careerDashaIntegration.test.ts`.
- Docs: `CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md`, `CW-01-DECISION-RECORD.md`, this report.

## Actual verification (historical implementation candidate)

Local Node v24.24.0, npm 11.21.3, Vitest 4.1.11. Commands used installed tools through --no-install; no installation or dependency changes. npm reported an unrelated http-proxy config warning.

| Executed command | Observed result |
|---|---|
| `npx --no-install vitest run src/domain/career/careerLordRelationshipSemantics.test.ts src/domain/career/careerLordRelationshipIntegration.test.ts src/domain/career/careerDasha/careerDashaLinkage.test.ts src/domain/career/careerDasha/careerDashaIntegration.test.ts` (initial candidate) | 323 pass / 2 fail: one stale equal-semantic ordering assertion; one test selected duplicate rows by array index after sorting instead of matching actual planets. Fixed those test expectations/fixtures; no production rule altered. |
| `npx --no-install vitest run src/domain/reasoning/dashaHierarchy.test.ts src/domain/reasoning/dashaRelationshipAssessment.test.ts src/domain/career src/domain/wealth` | PASS 160 files, 4,651 tests, exit 0. |
| `npx --no-install tsc --noEmit` (initial candidate) | Exit 2: two test fixtures inferred required source ID rather than optional. Added explicit existing source-input generic types. |
| `npx --no-install vitest run src/domain/reasoning/dashaHierarchy.test.ts src/domain/reasoning/dashaRelationshipAssessment.test.ts src/domain/career/careerDasha src/domain/career src/domain/wealth` (final candidate source/test content) | **PASS — 160 files / 4,651 tests, exit 0.** Includes Career Dasha, full Career and Wealth directories, shared relationship and 6,561-case hierarchy matrix. Overlapping path filters do not double count. |
| `npx --no-install tsc --noEmit` (final) | PASS, exit 0. |
| `npm run lint` (final) | PASS, exit 0. |
| `git diff df27f99 --check` verified local base and `git diff --check` | PASS, exit 0. |

The final candidate differs from the final executed code/test tree only in documentation; exact remote source/test blob contents verified. Full root test/build, server verification, Gate-0 certification and browser tests not rerun locally. All 6,561 matrix cells are assertions within the existing matrix test, not additional Vitest count.

## CI/release and remaining owner gates (historical observation)

On exact main base, [CI 52692046663](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52692046663) failed overall: root lint/standard tests and Gate-0 tests succeeded; Gate-0 parity/certification failed and browser bundle build/scan skipped. Server verify succeeded on this base; this does not negate the historical server failure reported for CW-01B. [Browser Acceptance 52692046585](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52692046585) was still in progress at observation. Candidate PR CI/Release Gate/Browser Acceptance must be evaluated on the candidate; not asserted passed. No causal attribution of base failure to Career/FIX-11. FIX-11 targeted owner acceptance and release-gate disposition remain open. This specifically authorized provenance hardening does not waive subsequent production-integration gates.

- DR-05/DR-06 remain PROPOSED/pending. DR-01–DR-07 remain pending as previously recorded; DR-08 approval is not changed. No methodology decision inferred.
- Engineering tests are local scoped verification; not complete certification, owner approval or evidence of real predictive accuracy.
- No C7 source ID is fabricated, no new rule IDs are inferred, no period calculation or C11 score changed. Broader CW-01C/CW-01D C5/C6 and legacy rule/source/root issues remain open where not repaired here; CW-01E consumer migration remains outside scope.

## Merged-revision closeout

**Observed:** 2026-12-30. PR [#221](https://github.com/bhumanyu/coreAsstroG3/pull/221) is already merged. The requested `7e47ad72` is its actual merge commit, not the original PR branch head. The GitHub comparison from original final head `5d22011451d4a5017c949368ba587f1bbb1ba716` to merged revision `7e47ad728b73a919a9060135bacc6ee5e158a738` lists only the decision record and CW-01B validation report metadata changes from the independent #220 correction. No production, test, dependency or configuration change. Local verification used the prior verified source mirror plus those two exact GitHub blobs; checked source/test, hierarchy, package/lock/config and report blob hashes against the merged revision. Historical tests above remain scoped to the implementation candidate, not attributed to the report-only successors.

**Closeout publication base (not tested-on SHA):** `79f87f0783b69d89d1d50749a14633008158f355`, current main at publication planning. This later main also contains unrelated UI-01 changes; those are not covered by this exact-revision closeout. The closeout commit is documentation-only and is identified by the follow-up PR head, not by the implementation/test candidate.

### Re-executed validation on the merged revision

Node v24.24.0, npm 11.21.3, Vitest 4.1.11, using the installed dependencies and local mirror above. The repository pins Node 22.20/npm 10.9.2; refer to exact-revision CI for that toolchain.

| Command | Actual result |
|---|---|
| `npx --no-install vitest run src/domain/career/careerLordRelationshipSemantics.test.ts src/domain/career/careerLordRelationshipIntegration.test.ts src/domain/career/careerDasha/careerDashaLinkage.test.ts src/domain/career/careerDasha/careerDashaIntegration.test.ts` | PASS — 4 files, 325 tests, exit 0. |
| `npx --no-install vitest run src/domain/reasoning/dashaHierarchy.test.ts src/domain/reasoning/dashaRelationshipAssessment.test.ts` | PASS — 2 files, 235 tests, exit 0, including the complete 6,561-cell hierarchy matrix. |
| `npx --no-install vitest run src/domain/career src/domain/wealth` | PASS — 158 files, 4,416 tests, exit 0. Includes the focused provenance tests; do not double count them. |
| `npm run lint` | PASS — exit 0 (tsc --noEmit). |
| `npm test` | Local run started but interrupted by execution safeguard (possible external geocoding/fixture-data transfer); no local exit code or final count available, not a demonstrated test/contract/production defect. No safeguard bypass, no test changes. Exact merged-revision CI root test step succeeded, see below. |
| `npm run build` | PASS — exit 0 (Vite 7.61s); existing large-chunk advisory, no build error. |
| `git diff --check` and `git diff df27f99 --check` (verified local original base) | PASS — exit 0. |

Unique focused/regression total: **160 files, 4,651 passing tests**; the 325 provenance tests overlap the Career/Wealth run and the 6,561 matrix cells are assertions, not separately counted Vitest tests. No observed CW-01C test failure on the merged revision. Root local result remains unverified, with exact-revision CI root test success recorded separately.

### Exact-revision workflow observations

- [CI 52695054163](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52695054163) on merged `7e47ad728b73a919a9060135bacc6ee5e158a738`: overall **FAILURE**. Root lint, root standard tests, Gate-0 tests, Gate-0 import-boundary check and server verification passed; Gate-0 parity/certification failed; browser bundle build/scan skipped. Local Vite build is not equivalent to that certification step.
- [Browser Acceptance 52695054103](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52695054103) on the merged revision: **CANCELLED** during production browser acceptance.
- Original PR head `5d22011451d4a5017c949368ba587f1bbb1ba716`: [CI 52694450508](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52694450508) failed at the same Gate-0 step; [Browser Acceptance 52694450516](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52694450516) and [Release Gate 52694450530](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52694450530) remained in progress at observation. No completed release certification claimed on either revision.
- No local server, Gate-0 parity/certification, browser acceptance or predictive validation rerun. Existing Gate-0 failure is an open release issue, also observed on the pre-CW-01C base; no new causal claim or out-of-scope fix.

### Closeout classification and remaining items

| Status dimension | Disposition |
|---|---|
| Implementation verified | **COMPLETE (scoped CW-01C engineering milestone)**: missing/blank/NOT_RECORDED IDs, duplicate quarantine, distinct occurrences/namespace separation, per-level perturbation isolation and hierarchy/Career/Wealth regression confirmed; root CI test and local build passed. No source/test changes in closeout. |
| Domain approval | **PENDING**: DR-05/DR-06 remain PROPOSED with receipts pending; DR-01–DR-07 unchanged; DR-08 approval unchanged. |
| Release certification | **NOT CERTIFIED**: Gate-0 failure, cancelled/incomplete browser acceptance and open FIX-11 owner acceptance/release disposition. |

The four review confirmations are not defects. Remaining limitations are explicit: C5/C6 still lack general per-fact occurrence/source/rule IDs and producer coverage; missing stays missing. Legacy generated C9 `activationRuleIds` keys are not actual rule IDs; parsed natal roots are not validated source-occurrence references. Both require separate migration/compatibility review, not closed by this PR. DR-05/DR-06 decisions are pending. No C7 promotion, C11 authority change, confidence/hierarchy change or consumer convergence is implied. See [Career tracking and CW-01D handoff](../../career/convergence/CW-01-CAREER-IMPLEMENTATION-TRACKING.md).

**Closeout files only:** this report and `docs/career/convergence/CW-01-CAREER-IMPLEMENTATION-TRACKING.md`. Original nine implementation/validation files are itemized above. The documentation-only follow-up does not change the historical test candidate or report-successor SHA.
