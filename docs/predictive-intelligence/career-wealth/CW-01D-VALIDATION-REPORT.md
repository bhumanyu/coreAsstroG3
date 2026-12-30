# CW-01D — Canonical C9 integration: dependency gate and pre-implementation audit

**Status:** BLOCKED BEFORE PRODUCTION IMPLEMENTATION — documentation/branch preparation only.
**Document-set version:** CW-01 v0.2.0.
**Exact main base and inspected source SHA:** `05c4b86c9b51cb5f134b28b0129376ec594631ec` (merge of #222).
**Branch:** `feat/cw-01d-canonical-c9-integration`, created directly from that main SHA, not CW-01C.
**Implementation candidate SHA:** NOT CREATED. **Tested candidate SHA:** NOT RUN. This pre-implementation record's own commit is identified by the draft PR head. No production or test files changed. Date: 2026-12-30.

## Stage 0 — dependency decision (not an owner receipt)

| Gate | Evidence on exact base | Status |
|---|---|---|
| FIX-11 merge | prior merge and actual main ancestry verified in CW-01A; main still includes FIX-11 | IMPLEMENTED / MERGED |
| FIX-11 targeted owner acceptance | [FIX-11 acceptance report](../../career/CAREER-FIX-11-ACCEPTANCE-REPORT.md), blob `8f343243dfe70af76e6fd043b4f92bc4003bd320` at this base; R1–R5 owner-requested no execution, pending owner verification | NOT RECORDED |
| Release-gate disposition | [CW-01C closeout](CW-01C-VALIDATION-REPORT.md) and [tracking](../../career/convergence/CW-01-CAREER-IMPLEMENTATION-TRACKING.md) explicitly open; exact-base CI failure below | NOT RECORDED |
| Engineering on base | CI root lint/test, Gate-0 tests, import-boundary and server checks successful; build/scan skipped | PARTIAL BASELINE EVIDENCE ONLY |
| DR-05/DR-06 | existing decision record remains PROPOSED; DR-08 unchanged | PENDING; no new approval |
| Release certification | Gate-0 parity/certification failed, browser in progress | NOT CERTIFIED |

**Gate decision on `05c4b86c9b51cb5f134b28b0129376ec594631ec`: BLOCK production phases 2–5.** Planning, read-only audit, and draft branch preparation allowed. Search of repository issues for FIX-11 acceptance and Gate-0 disposition returned no matching records; no receipt inferred from merge, user instruction to implement, or green test steps. Owner must record targeted FIX-11 acceptance (exact tested SHA, commands/counts/results or approved evidence reference) and release-gate disposition (exact affected SHA/workflow, owner, date, rationale, decision and remaining release requirements). Recheck the then-current main before production. This gate decision is not itself a release-gate waiver or approval. No Gate-0 golden changes.

### Exact-base workflows (observed 2026-12-30)

- [CI 52697497147](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52697497147): overall FAILURE. Root lint and standard tests PASS, Gate-0 tests and import-boundary PASS, Gate-0 parity/certification FAIL, browser bundle build/scan SKIPPED. Server verify PASS including image, DB/runtime smoke and grants. No attribution of Gate-0 failure to Career/FIX-11.
- [Browser Acceptance 52697497112](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52697497112): IN PROGRESS at observation. No exact-base release-gate push run returned; no result inferred.
- CW-01C scoped closeout tested `7e47ad728b73a919a9060135bacc6ee5e158a738`, not this base or a CW-01D candidate. Its results are historical.

## Phase 1 — exact-main read-only audit

See [fresh-main source audit](CW-01-SOURCE-AUDIT.md#cw-01d--fresh-main-pre-implementation-audit-2026-12-30) for call sites, temporal source contract, existing shared evaluator, C7/C5/C6 gap and selected/product/C11 path. A-T01 and A-T02 remain OPEN, not repaired or runtime-tested.

GitHub source blobs matched the prior local mirror at exact main; the compare manifest confirms no relevant C9 source change since CW-01C. This is not a native checkout or full test run on this SHA.

| Source file | Verified blob |
|---|---|
| `src/domain/career/careerDasha/careerDashaIntegration.ts` | `a90ea28a9407f8753ef4e8299e59017f5a23e1e5` (match) |
| `src/domain/career/careerDasha/careerDashaActivation.ts` | `1e303bbdf112d9ffb81a01432461e90ba6e51660` (match) |
| `src/domain/career/careerDasha/selectedCareerDashaActivation.ts` | `6c072725edb5a6f8a3bdcdfdc565ce3bcd7b39e8` (match) |
| `src/domain/career/careerDasha/careerDashaPeriodAssessment.ts` | `0cb62294e65c184c22cd50f4df1070fc82982906` (match) |
| `src/domain/career/careerDasha/careerDashaLinkage.ts` | `819f9dc20f7ac44edc0eae8a7d8a69d73e33e9d7` (match) |
| `src/domain/career/CareerDomainInterpreterV2.ts` | `e62e1eb90e1fdfd7b7a3d07850adb3abfdac701c` (match) |
| `src/core/analysis/AnalysisTemporalState.ts` | `d8870f555efcdf4ff0229f90f9929ecc9a83dab6` (match) |
| `src/core/analysis/resolveAnalysisTemporalState.ts` | `5d6d7b7056362c1b775dbbefc86f3b048ea7823a` (match) |
| `src/product/analysis/selectedPeriodProductService.ts` | `e3c78a7c7ce653baa498446bdebfb97690058b4d` (match) |
| `src/engine/dashaInterpretation/dashaReportIdentity.ts` | `bc5e5ba403d5440dcf27ac6fb857af0db99c542c` (match) |
| `src/core/analysis/selectedPeriodActivationContext.ts` | `22780f3fbeb064d56c6c7366979b39646a6b8a24` (match) |
| `src/domain/career/careerFinalSynthesis/careerFinalSynthesisIntegration.ts` | `9b3edb64dd3e4c1d470cbffb6346e6c1c3d95b79` (match) |
| `src/domain/reasoning/dashaHierarchy.ts` | `b1389d461186d58e8c0b4064759a1a0c81a2f272` (match) |

## Post-gate implementation and acceptance traceability

The 25 numbered entries below are a **proposed mapping of the requested acceptance scope**, not an approved new oracle or claimed results. No existing D-AC numbered list was found in repository docs; reconcile against any owner-supplied exact §13/acceptance registry before executing. Every entry is NOT RUN / blocked for the CW-01D implementation candidate.

| ID | Required acceptance evidence | Status |
|---|---|---|
| D-AC-01 | Canonical temporal source propagated from interpreter with asOf; no second temporal-state type. | BLOCKED / NOT RUN |
| D-AC-02 | Explicit omitted/embedded-only compatibility permitted; ambiguous dual explicit inputs rejected. | BLOCKED / NOT RUN |
| D-AC-03 | Supplied canonical report unavailable never borrows valid embedded data. | BLOCKED / NOT RUN |
| D-AC-04 | Malformed canonical state/report fails closed with explicit invalid diagnostic; no throw. | BLOCKED / NOT RUN |
| D-AC-05 | AsOf disagreement/outside active interval rejected without independent selection. | BLOCKED / NOT RUN |
| D-AC-06 | Current vs activePeriods consistency; contradictory aliases rejected. | BLOCKED / NOT RUN |
| D-AC-07 | MD node shape, planet, level, interval and identity validated before dereference. | BLOCKED / NOT RUN |
| D-AC-08 | AD parent, level, planet, interval containment and identity validated. | BLOCKED / NOT RUN |
| D-AC-09 | PD optional where declared; present PD validated, wrong parent/level/interval rejected. | BLOCKED / NOT RUN |
| D-AC-10 | Canonical/legacy-unscoped/missing/malformed/conflicting identities distinct; no generated IDs; original dates preserved. | BLOCKED / NOT RUN |
| D-AC-11 | Duplicate/conflicting identity and source records fail closed; exact representation duplicates only collapse per accepted contract. | BLOCKED / NOT RUN |
| D-AC-12 | One validated C4–C8 acquisition; no natal pipeline rerun. | BLOCKED / NOT RUN |
| D-AC-13 | C5 relevance/role/aspect-feed missing vs assessed neutral independent; wrong-planet and duplicate rows excluded. | BLOCKED / NOT RUN |
| D-AC-14 | C6 condition and completeness, conflict/wrong-source exclusions; no C6 fact fabrication. | BLOCKED / NOT RUN |
| D-AC-15 | C7 exact source-occurrence pass-through; duplicate quarantine, context-only, independent of C5. | BLOCKED / NOT RUN |
| D-AC-16 | C8 qualified evidence, participant validation, no ineligible expression activation. | BLOCKED / NOT RUN |
| D-AC-17 | Semantic/source/period/rule/output/selection namespaces distinct; real rule IDs only; roots resolve or excluded diagnostically. | BLOCKED / NOT RUN |
| D-AC-18 | Independent MD/AD/PD assessments, same lord different period scope, no cross-level inheritance. | BLOCKED / NOT RUN |
| D-AC-19 | Existing six dimensions and source coverage FULL/PARTIAL/UNAVAILABLE; no second completeness engine or new confidence. | BLOCKED / NOT RUN |
| D-AC-20 | Exactly one existing hierarchy resolution per valid current/selected evaluation; full result preserved, relationship missing/conflict unresolved. | BLOCKED / NOT RUN |
| D-AC-21 | Frozen DR-08 exhaustive matrix and PD bounds unchanged; no new rule/Wealth change. | BLOCKED / NOT RUN |
| D-AC-22 | Selected membership in canonical timeline, parent and containment, original intervals, optional PD and distinct result. | BLOCKED / NOT RUN |
| D-AC-23 | Current/selected isolation: selected cannot mutate or enter current C11 input; actual product route coverage. | BLOCKED / NOT RUN |
| D-AC-24 | C11 receives same canonical C9; mappability and continuity checks; C4 authority/D10 refinement unchanged; no feedback. | BLOCKED / NOT RUN |
| D-AC-25 | Regression/compatibility across FIX-01/09/11, existing hierarchy, Career/Wealth, product/UI, AI, snapshot, server, Gate-0/browser with actual exact SHA outcomes. | BLOCKED / NOT RUN |

## Verification ledger (candidate)

All commands from the implementation plan §12 sequence remain NOT RUN for a CW-01D implementation candidate because Stage 0 blocks production. Base CI observations above are separate; no baseline test outcome is a candidate result. No test/contract/production defect is inferred from these unexecuted tests.

- `git rev-parse HEAD (candidate)`: NOT RUN.
- `npx vitest run src/engine/dasha src/engine/dashaInterpretation src/core/analysis`: NOT RUN.
- `npx vitest run src/domain/career/careerDasha src/domain/reasoning/dashaHierarchy.test.ts src/domain/reasoning/dashaRelationshipAssessment.test.ts`: NOT RUN.
- `npx vitest run src/domain/career/careerFinalSynthesis src/domain/career/planetaryQualification`: NOT RUN.
- `npx vitest run src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix09Acceptance.test.ts src/product/analysis/__tests__/careerFix11PlanetaryQualificationAcceptance.test.ts`: NOT RUN.
- `npx vitest run src/domain/career src/domain/wealth`: NOT RUN.
- `npx vitest run src/product/life-analysis src/product/dasha-timing src/product/analysis src/components/career src/components/dasha`: NOT RUN.
- `npx vitest run src/ai/context src/ai/selection src/ai/validation`: NOT RUN.
- `npm run lint`: NOT RUN.
- `npm test`: NOT RUN.
- `npm run build`: NOT RUN.
- `git diff --check (implementation candidate)`: NOT RUN.
- `npm --prefix server run verify / configured server workflow`: NOT RUN.
- `Gate-0 parity/certification workflow`: NOT RUN.
- `Browser Acceptance / release gate workflow`: NOT RUN.

## Files changed in preparation

- `CW-01-SOURCE-AUDIT.md` — static audit, no A-T closure.
- `CW-01-CAREER-IMPLEMENTATION-PLAN.md` — blocked execution status and ordered commits.
- `docs/career/convergence/CW-01-CAREER-IMPLEMENTATION-TRACKING.md` — CW-01D planning, blocked.
- This validation report — base and actual status; update after authorized implementation and actual tests.

**Separate dispositions:** engineering audit complete, implementation NOT STARTED; domain approval DR-05/06 pending, DR-08 unchanged; release NOT CERTIFIED. CW-01C engineering completion, C7 context-only, missing C5/C6 IDs, legacy C9 root/rule-key gaps and CW-01E migration remain as recorded.
