# CW-01C — Career C7 source occurrence / per-level assessment hardening

**Document-set version:** CW-01 v0.2.0
**Exact main base:** `69fad4f22297841940d9192eb9df13582f2dcbaa` (merge of PR #218)
**Pre-change audit commit:** `f6bf3a722da85ebd2b210c3bd630035771f2e095`
**Tested candidate SHA:** `cbe848b997edca92ef3e246ee53b80b5f6d99a15`
**Report-only successor SHA:** `aa8707adf42a8179cdbbc0a421be56284dba35b3` (report creation; next commit only labels this SHA).
**Branch:** `feat/cw-01c-assessment-provenance-contract`
**Date:** 2026-12-30
**Engineering:** scoped provenance implementation verified locally; exact-candidate CI/release pending.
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

## Actual verification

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

## CI/release and remaining owner gates

On exact main base, [CI 52692046663](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52692046663) failed overall: root lint/standard tests and Gate-0 tests succeeded; Gate-0 parity/certification failed and browser bundle build/scan skipped. Server verify succeeded on this base; this does not negate the historical server failure reported for CW-01B. [Browser Acceptance 52692046585](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52692046585) was still in progress at observation. Candidate PR CI/Release Gate/Browser Acceptance must be evaluated on the candidate; not asserted passed. No causal attribution of base failure to Career/FIX-11. FIX-11 targeted owner acceptance and release-gate disposition remain open. This specifically authorized provenance hardening does not waive subsequent production-integration gates.

- DR-05/DR-06 remain PROPOSED/pending. DR-01–DR-07 remain pending as previously recorded; DR-08 approval is not changed. No methodology decision inferred.
- Engineering tests are local scoped verification; not complete certification, owner approval or evidence of real predictive accuracy.
- No C7 source ID is fabricated, no new rule IDs are inferred, no period calculation or C11 score changed. Broader CW-01C/CW-01D C5/C6 and legacy rule/source/root issues remain open where not repaired here; CW-01E consumer migration remains outside scope.
