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

## CW-01D — BLOCKED (preparation and audit complete)

- Fresh main `05c4b86c9b51cb5f134b28b0129376ec594631ec`; branch `feat/cw-01d-canonical-c9-integration`. [Validation/gate report](../../predictive-intelligence/career-wealth/CW-01D-VALIDATION-REPORT.md) records exact base and latest observed CI/browser runs.
- FIX-11 targeted owner acceptance and release-gate disposition are not recorded. No production or test source changed; implementation candidate and candidate verification NOT RUN. Root CI success does not override Gate-0 failure.
- A-T01 and A-T02 remain OPEN: current three nullish fallbacks and pre-dereference/identity validation gap still present. Shared current/selected resolver and assembler already exist; preserve them. Selected product path is separate from current C11.
- Next: owner records the two gate decisions with exact SHA/evidence, then implement four ordered commits and acceptance without changing DR-08, C4/C11 authority, Wealth or unapproved DR-05/06. Release certification remains NOT CERTIFIED.

### CW-01D — A-T01/A-T02 scoped implementation (draft review)

- Owner authorized isolated development only (2026-12-30); fresh main `9edc7e8507fc690e589629df302541f41ec4dc5f`; PR #225 candidate `8b08aefb84ba716ed7e5ad309add8078fede3d8c`.
- A-T01 explicit four-state C9 temporal boundary and A-T02 original active-chain validation implemented; 192 files / 5,404 passing / 4 skipped. Review and full owner/CI verification pending. See [validation report](../../predictive-intelligence/career-wealth/CW-01D-VALIDATION-REPORT.md#isolated-a-t01a-t02-authorization-and-implementation--2026-12-30).
- This does not close broader CW-01D, CW-01E, outstanding provenance/owner decisions, FIX-11 R1–R5 targeted acceptance or Gate-0. Release NOT CERTIFIED; no deployment approval.

## CW-01E — E-01 candidate, owner validation pending

Fresh main `7e8efa4b9ffb8914ad76b7c187691febd8cdbae0`; E-01 candidate `53509fabd8816416d44053686ce788bc66942305`. Owner requested manual execution. Canonical C9 hierarchy handoff / legacy projection authored, E-02 A5 inventory prepared, no subsequent production migration. [Validation report](../../predictive-intelligence/career-wealth/CW-01E-VALIDATION-REPORT.md). No executed acceptance results for this candidate; release remains NOT CERTIFIED.
