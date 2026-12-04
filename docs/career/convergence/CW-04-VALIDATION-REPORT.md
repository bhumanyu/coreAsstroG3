# CW-04 — Engineering Validation Report

**Contract:** CW-00 v1.1.0  
**Exact inspected base SHA:** `8984f484d5c1ecdfbab055c1a7ac1d64b6d121520`  
**CW-00 declared source baseline:** `6cab11600c1809be86f5db8767b762697ed8bb55`  
**Candidate SHA:** `NOT AVAILABLE` — changes are uncommitted; validation below is against the current working tree based on the exact SHA above.  
**Predictive validation:** `NOT RUN / NOT CLAIMED`  
**Career Domain Owner approval:** recorded in [CW-04-OWNER-APPROVAL.md](CW-04-OWNER-APPROVAL.md), dated 2026-12-04, receipt reference `1`.

## Executed checks

| Command | Result |
|---|---|
| `npx vitest run src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/career/careerFinalSynthesis/careerFinalSynthesis.test.ts src/domain/career/canonicalCareerEvidenceMapper.test.ts src/domain/reasoning/dashaHierarchy.test.ts src/ai/context/aiContextFactory.test.ts src/acceptance/goldenAcceptance.test.ts` | **PASS**, exit 0; 6 files, 602 tests. |
| `npx tsc --noEmit` | **PASS**, exit 0. |
| `npx vitest run src/product/analysis/productAnalysisMapper.test.ts src/product/life-analysis/lifeAnalysisMapper.test.tsx src/ai/context/careerIntelligenceProjection.test.ts` | **PASS**, exit 0; 3 files, 69 tests. |
| `git diff --check` | **PASS**, exit 0 at the review checkpoint. |

The first targeted run found one stale assertion that expected a legacy Career AI projection and one missing type import in the new integration test. Both were corrected; the final targeted rerun passed. The first-run failure is not counted as a final pass.

## Acceptance evidence and status

| Requirement | Evidence / result |
|---|---|
| One final authority on `interpretCareerV2` → `DomainInterpretation` | Existing production integration tests assert the public conclusion's strength, confidence, and statement match C11. Added integration test captures both C11 adapter calls and asserts the final call receives the exact existing natal, expression, C9, C10, and timing objects. **Engineering evidence present.** |
| C11-INV-01..12 | All twelve invariant groups are present in `careerFinalSynthesis.test.ts` and ran in the passing targeted suite, covering natal authority, canonical hierarchy, transit/timing boundaries, missing evidence, traceability, determinism, and frozen result. |
| Evidence identity and occurrence preservation | Existing canonical mapper tests ran, including MIXED `SUPPORTING`/`CHALLENGING` occurrences sharing semantic identity while remaining distinct occurrences, and no merge of MIXED occurrences. No identity/rule/root generation was added. |
| C9/C10, D10, timing | Final-call object identity is asserted. Existing C11 tests cover canonical hierarchy, missing evidence and timing/transit boundaries. No recalculation or interpolation was added. |
| Legacy isolation / no hybrid conclusion | Career AI context no longer projects the legacy synthesis as `finalSynthesis`; the golden acceptance AI adapters no longer fall back to it when Career C11 is absent. Domain and life-analysis legacy fields remain compatibility projections. Product/life-analysis and AI C11 projection suites passed. |
| API compatibility | Public `DomainInterpretation` return contract and frozen `CareerFinalSynthesisIntegrationInput` were not changed; `tsc --noEmit` passed. |
| Exact neutral-MD regression | Existing `dashaHierarchy.test.ts` case for `MD DOES_NOT_ACTIVATE + AD CHALLENGES + PD ACTIVATES` asserts final `CHALLENGES`, dominant level `AD`. It ran in the passing suite; no re-fix was applied. |
| Determinism | C11 deterministic-output invariant test ran and passed. This is engineering determinism only, not predictive validation. |
| Career Domain Owner approval | **RECORDED** in the decision record. It approves CW-04 convergence semantics only; it is not release or predictive approval. |

## Gate-1 blocked cases carried forward

The latest recorded Gate-1 audit identifies six cases that remain blocked. Their labels were not weakened and no unsupported fixture was invented:

| Case | Recorded reason it remains blocked |
|---|---|
| **G01** | Existing Vaishali chart is MIXED/STRONG natal and MIXED/MIXED final, not the required SUPPORT/STRONG case; no approved positive strong-natal fixture exists. |
| **G03** | Existing Bokaro chart has MIXED/INSUFFICIENT_DATA D10 and MIXED natal direction; it is not an approved conflicting-D10 fixture. |
| **G06** | Production enables dispositor contexts, but the canonical chart yields no mechanism candidate/refinement; there is no non-vacuous acceptance case. |
| **G07** | Non-dusthana mechanism qualification authorization is recorded separately, but there is no accepted production qualified-mechanism output/fixture. |
| **G08** | Required Moon/Lagna semantic identity and explicit source/root lineage are not fully exposed by production evidence. |
| **G11** | The cited Saturn period does not activate Career, but the test does not establish that the active level is unrelated. |

These are carried forward from the Gate-1 audit; this run did not rerun or close those golden-case acceptance gaps.

## Not run / not established

- Candidate-SHA CI or any exact-candidate remote result: **NOT RUN**; no candidate commit SHA exists.
- Full repository test suite, production build, complete browser/E2E acceptance, release gates: **NOT RUN**.
- Independent predictive review on chart/life-event cases: **NOT RUN**.
- Release approval: **NOT RECORDED**.
- CW-03 P2-06 taxonomy/evidence contract approval: **BLOCKED**.

Therefore this report is engineering evidence for the inspected worktree, not a phase-exit, release, or predictive-validity certification.
