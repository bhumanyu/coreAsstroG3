# CW-04 — Migration Plan and Phase Status

**Contract:** CW-00 v1.1.0  
**Inspected base SHA:** `8984f484d5c1ecdfbab055c1a7ac1d64b6d121520`  
**CW-00 declared source baseline:** `6cab11600c1809be86f5db8767b762697ed8bb55`

## Guardrails

- C11 remains the only final Career synthesis authority.
- Do not change the public `DomainInterpretation` return type or the frozen `CareerFinalSynthesisIntegrationInput` contract.
- Reuse existing producers and dependency objects. No new astrological rules, calculations, source/rule/root IDs, or evidence identities.
- Keep Career and Wealth Dasha authorities separate.
- Keep D10 qualification-only, missing evidence non-negative, and transit timing-only.
- Keep CW-03 hard-blocked until its P2-06 prerequisites are approved and recorded.
- Do not perform CW-01, CW-02, CW-05, CW-06, or CW-08 work.

## Sequential PR work items

| Work item | Required outcome | Repository finding / disposition |
|---|---|---|
| **CW-04A — Authority map and migration baseline** | Record exact base SHA; document producer/consumer authority, call graph, baseline fixtures, and add a dependency test without semantic changes. | Authority map and this plan added. Existing golden fixtures are retained as the baseline. Added an identity-based integration test that checks the final C11 call receives the existing C4–C10 objects and timing. |
| **CW-04B — C4–C8 canonical integration** | Carry existing C4–C8 output through its real dependency chain; preserve evidence identity and occurrence rules. | Production integration already exists through `buildCanonicalCareerFoundation`, `CanonicalCareerOrchestrator`, the C8 resolver/adapter, and `CareerNatalAnalysis`. Existing canonical-evidence tests cover MIXED occurrence identity and no deduplication of distinct occurrences. No rules or producers were reimplemented. |
| **CW-04C — C9/C10 and timing handoff** | Pass canonical Career hierarchy and D10 qualification directly; retain canonical timing intervals; verify exact neutral-MD regression. | Existing interpreter passes the canonical C9/C10 analyses and timing object to the final C11 call. The exact dasha hierarchy regression already exists and is being run as-is. No hierarchy or interval recalculation added. |
| **CW-04D — C11 production cutover** | C11 solely controls `interpretCareerV2` conclusion; legacy projection cannot mutate, merge with, or substitute for C11. | The domain conclusion was already adapted from C11. This change removes legacy Career synthesis from the AI conclusion projection and removes the golden acceptance harness's Career fallback, while retaining `conclusionData.careerFinalSynthesis` and the life-analysis compatibility field. |
| **CW-04E — Parity, regression, legacy isolation** | Verify authority, evidence identity, determinism, missing behavior, timing/D10 boundaries, compatibility, and document blocked gates, validation and rollback. | Targeted engineering checks are recorded in the validation report. Full exact-candidate sign-off and required Career Domain Owner approval are not established in this worktree; CW-04 exit therefore remains pending. |

These are work-item boundaries, not claims that five separate pull requests were created. No PRs or commits were requested or created in this session.

## Explicitly out of scope

- CW-03 adverse-relationship semantics. The P2-06 taxonomy/evidence contract and durable approval receipt are not present in the inspected record. No edge semantics or `hasChallengingRelationship` behavior is changed.
- CW-01, CW-02, CW-05, CW-06, CW-08, and any predictive validation claim.
- Chart mathematics, Dasha calculations, C11 semantics, release policy, and Gate-0 fixture expectations.

## Owner and approval status

**CW-04 Career Domain Owner approval:** recorded in [CW-04-OWNER-APPROVAL.md](CW-04-OWNER-APPROVAL.md): Bhumanyu, 2026-12-04, receipt reference `1`. This approval applies only to CW-04 convergence semantics.

The Gate-1 audit records a 2026-11-22 authorization by owner `bhuma` for non-dusthana mechanism qualification, while noting that G07 acceptance remains blocked. That decision is scoped to G07 and is not CW-04 convergence approval or CW-03 P2-06 adverse-edge approval. DREC-02 reconciliation is also separate from P2-06.

## Sequencing / exit

The CW-04 owner decision is now recorded. Engineering evidence can establish implementation conformance but cannot supply predictive validation or exact-candidate evidence. Treat CW-04 as **owner-approved, with engineering evidence present and exact-candidate/remaining acceptance evidence pending**, not as a completed programme or release gate. CW-03 remains **BLOCKED**.
