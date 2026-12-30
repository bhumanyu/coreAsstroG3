# CW-01 — Career Dasha convergence tracking

**Tracking scope:** Career engineering milestones, distinct from domain approval and release certification.
**CW-01 document-set version:** v0.2.0.
**Detailed plan:** [CW-01 Career Implementation Plan](../../predictive-intelligence/career-wealth/CW-01-CAREER-IMPLEMENTATION-PLAN.md).
**Authority:** C4 establishes natal promise; C9 supplies activation; C10/D10 refines; C11 alone establishes the final Career conclusion. No change to Wealth, calculation or approval boundaries.

## CW-01C — COMPLETE (scoped engineering closeout)

- PR #221 merged at `7e47ad728b73a919a9060135bacc6ee5e158a738`; historical implementation/test candidate `cbe848b997edca92ef3e246ee53b80b5f6d99a15`.
- Engineering verification: 160 unique focused/regression files, 4,651 passing tests; lint and build passed; exact merged revision root test CI step passed (local root run interrupted by execution safeguard). See [CW-01C validation report, merged-revision closeout](../../predictive-intelligence/career-wealth/CW-01C-VALIDATION-REPORT.md#merged-revision-closeout).
- Domain approval: DR-05 and DR-06 remain PROPOSED with pending receipts; no additional methodology approved; DR-08 remains unchanged.
- Release certification: not achieved. Gate-0 parity/certification failure, incomplete browser acceptance and FIX-11 targeted owner acceptance/release disposition remain open.

### Verified provenance path for CW-01D

| Stage | Owner / identity contract |
|---|---|
| C4 producer | `careerStructuralReasoning.ts::createStructuralEvidence` records `CareerStructuralEvidence.id` (content-derived, producer/run scoped). No C9 reconstruction. |
| C4 → C7 | `careerLordRelationshipIntegration.ts::buildCareerLordRelationships` passes `evidence.id` as `sourceOccurrenceId`; `careerLordRelationshipSemantics.ts::interpretCareerLordRelationships` preserves valid IDs exactly, deterministically orders equal-semantic rows, and retains distinct recorded occurrences. |
| C7 → linkage | `careerDashaLinkage.ts::addC7Candidates` passes the actual source reference to `CareerLinkageEvidence.sourceOccurrenceId`; blank/missing/NOT_RECORDED remain absent; repeated recorded IDs are quarantined in the C7 namespace, not across producers. Existing duplicate/unavailable diagnostics are participant-local and C7 remains CONTEXT_ONLY. |
| MD / AD / PD | Existing `resolveCareerDashaActivation`, `buildCanonicalEvidence` and `assessCareerDashaPeriod` use matching-level context/trace. Isolated missing/duplicate provenance does not change siblings, C5 coverage, canonical activation evidence or hierarchy verdict. The same legitimate natal source may be projected into different periods without extra votes. |

### CW-01D handoff — not implemented by this closeout

- Carry forward the four identity namespaces: period/parent, semantic, actual producer occurrence, actual rule identity. C9-generated output keys, PBA selection keys, and root IDs are not replacements for a missing source occurrence or rule ID.
- Keep the documented remaining general C5/C6 per-fact provenance/coverage limits, legacy C9 generated `activationRuleIds` and parsed natal roots unresolved until a separately reviewed migration. Do not imply that CW-01C repaired those contracts.
- Implement the existing plan's four-state canonical temporal fallback and fail-closed report/active-chain validation in place in CW-01D, subject to its owner/FIX-11 gates. No stale report substitution, no independent period selection or new hierarchy rules. Preserve selected/current scope and independently assessed levels.
- Keep DR-05/DR-06 pending, preserve the frozen DR-08 matrix and existing rule eligibility, and retain C7 context-only classification. No legacy timing consumer cutover in CW-01D; CW-01E remains a separate migration and must prove legacy timing cannot influence any actual C11 timing/transit input.
- CW-01C scoped engineering closeout is not an assertion that the whole CW-01 workstream, release, or predictive acceptance is complete.
