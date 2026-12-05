# CW-01 — Decision Record

**Document-set version:** CW-01 v0.1.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision state:** All seven decisions PROPOSED; zero approved
**Base SHA:** `d5001562890d32d3b5bd32253f954aeb62de2cb6`
**Candidate SHA:** PENDING — documentation changes are not committed
**Proposal date:** 2026-12-05
**Approval date:** None recorded

`IMPLEMENTED — APPROVAL PENDING` records that the documents have been prepared. It is not an approval status. Each decision below is proposed only. Named individuals, approval dates, and durable receipts must be added by the responsible owners; silence, authorship, tests, and merge do not approve a decision.

## 1. Decision summary

| ID | Decision | Status | Required owner(s) | Durable approval reference |
|---|---|---|---|---|
| CW01-DR-01 | Career linkage | PROPOSED | Career Domain Owner | PENDING |
| CW01-DR-02 | Wealth linkage | PROPOSED | Wealth Domain Owner | PENDING |
| CW01-DR-03 | Domain role semantics/catalogues | PROPOSED | Career and Wealth Domain Owners | PENDING |
| CW01-DR-04 | MD/AD/PD hierarchy and P1 ruling | PROPOSED | Career and Wealth Domain Owners; Reasoning Architecture Owner | PENDING |
| CW01-DR-05 | Evidence and period identity | PROPOSED | Domain Owners; Architecture Owner | PENDING |
| CW01-DR-06 | Completeness and missing/conflict semantics | PROPOSED | Domain Owners; Validation Owner | PENDING |
| CW01-DR-07 | Confidence disposition | PROPOSED | Domain Owners; Validation Owner | PENDING |

Each proposal carries the following record fields:

- **Owner:** role listed above; individual owner not recorded.
- **Date:** proposal recorded `2026-12-05`; this is not an approval date.
- **Reference:** this decision ID and relevant CW-00/source-audit sections.
- **Contract version:** `CW-01 v0.1.0`.
- **Candidate SHA:** `PENDING — no commit containing this document set exists yet`.
- **Receipt/status:** `PENDING`; status remains `PROPOSED`.

## 2. Decision details

### CW01-DR-01 — Career linkage

- **Proposal:** Career linkage uses only Career-owned C4–C8 evidence through the existing C9 path. A natural-significator label alone cannot establish linkage. C5/C6 evidence-ID absence remains explicit.
- **Basis:** CW-00 v1.1.0 §§3–4; [CW-01A Source Audit](CW-01-SOURCE-AUDIT.md) §3; [Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md) §2.
- **Rejected alternatives (proposal):** natural-significator-only linkage; parsing generated IDs to infer missing C5/C6 provenance; importing Wealth evidence.
- **Owner/date/reference/version/SHA:** Career Domain Owner (individual pending); proposed 2026-12-05; `CW01-DR-01`; CW-01 v0.1.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-02 — Wealth linkage

- **Proposal:** Reuse `wealthDashaEvaluator` only through the existing domain adapter as bounded timing/linkage evidence. It does not define a complete per-planet Wealth role or activation. No natural-significator-only linkage, Career import, or D2 promotion.
- **Basis:** CW-00 v1.1.0 §§3–6; [CW-01A Source Audit](CW-01-SOURCE-AUDIT.md) §4; [Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md) §3.
- **Rejected alternatives (proposal):** duplicating or reinterpreting the timing evaluator as a full activation model; moving its behavior without an approved Wealth rule contract; borrowing Career rules; activating D2.
- **Owner/date/reference/version/SHA:** Wealth Domain Owner (individual pending); proposed 2026-12-05; `CW01-DR-02`; CW-01 v0.1.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-03 — Role semantics and catalogues

- **Proposal:** Maintain separate versioned Career and Wealth catalogues. Each approved role must specify non-empty actual `ruleIds`, required/supporting evidence families, approval reference, and version. Until those fields and owner approval exist, role status is `NOT_ASSESSED`.
- **Basis:** CW-00 v1.1.0 §§3–4; [Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md) §§1–4; existing Career C5 and C9 source vocabularies inventoried in [CW-01A](CW-01-SOURCE-AUDIT.md).
- **Rejected alternatives (proposal):** a shared Career/Wealth catalogue; generic role labels without a source rule and approval; treating a period-position label as a planet's domain role.
- **Owner/date/reference/version/SHA:** Career and Wealth Domain Owners (individuals pending); proposed 2026-12-05; `CW01-DR-03`; CW-01 v0.1.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-04 — MD/AD/PD hierarchy and P1 ruling

- **Proposal:** MD primary, AD modifies, PD refines. Apply the ten invariants in [Hierarchy Contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md). In both reproduced P1 cases, the final effect must not be `ACTIVATES`; the exact replacement effect remains undecided.
- **Basis:** CW-00 v1.1.0 §5; [CW-01A](CW-01-SOURCE-AUDIT.md) §5; [Hierarchy Contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md) §§2–4.
- **Rejected alternatives (proposal):** supportive PD overriding a non-activating MD; PD erasing challenging AD; resolving any effect by numeric ranking; assuming `PARTIALLY_ACTIVATES` is approved for the P1 cases.
- **Owner/date/reference/version/SHA:** Career and Wealth Domain Owners plus Reasoning Architecture Owner (individuals pending); proposed 2026-12-05; `CW01-DR-04`; CW-01 v0.1.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-05 — Evidence and period identity

- **Proposal:** Separate canonical period reference, semantic identity, source occurrence identity, and actual rule identity/version. Preserve optional source period and parent IDs only when supplied upstream. Generated C9 keys are not source occurrence IDs or rule IDs.
- **Basis:** CW-00 v1.1.0 §4; [CW-01A](CW-01-SOURCE-AUDIT.md) §3; [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md) §§1–4.
- **Rejected alternatives (proposal):** fabricating period/evidence/rule/root IDs; using generated IDs as rule IDs; merging distinct occurrences; deriving links by parsing strings.
- **Owner/date/reference/version/SHA:** Domain Owners and Architecture Owner (individuals pending); proposed 2026-12-05; `CW01-DR-05`; CW-01 v0.1.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-06 — Completeness and missing/conflict semantics

- **Proposal:** Keep assessment completeness separate from effect and adopt CW-00's `MISSING`, `INSUFFICIENT_DATA`, `UNAVAILABLE`, `BLOCKED`, and `NOT_ASSESSED` meanings. `NOT_LINKED` is emitted only after a complete, available, approved linkage assessment. Preserve C6 resolved-empty semantics.
- **Basis:** CW-00 v1.1.0 and Evidence/Confidence Contract §§1–2; [CW-01A](CW-01-SOURCE-AUDIT.md) §§3,7; [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md) §§5–7.
- **Rejected alternatives (proposal):** missing→not-linked; unavailable→zero/neutral; blocked→adverse; not-assessed→insufficient; collapsing completeness into effect.
- **Owner/date/reference/version/SHA:** Domain Owners and Validation Owner (individuals pending); proposed 2026-12-05; `CW01-DR-06`; CW-01 v0.1.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-07 — Confidence disposition

- **Proposal:** Add no numeric confidence. The draft `ConfidenceAssessmentState` is limited to `NOT_ASSESSED | BLOCKED`. Existing numeric legacy fields are non-authoritative and are not copied into the CW-01 contract.
- **Basis:** CW-00 v1.1.0 §§4,6 and Evidence/Confidence Contract §3; [CW-01A](CW-01-SOURCE-AUDIT.md) §6; [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md) §7.
- **Rejected alternatives (proposal):** interpreting legacy 0/0.5/1 or heuristic values as calibrated confidence; using confidence to rank levels; using evidence count as a confidence score.
- **Owner/date/reference/version/SHA:** Domain Owners and Validation Owner (individuals pending); proposed 2026-12-05; `CW01-DR-07`; CW-01 v0.1.0; candidate SHA pending.
- **Approval receipt:** PENDING.

## 3. Approved vocabulary and receipts

No CW-01 vocabulary or semantic decision is recorded as `APPROVED` in this revision. The following are proposed contract-state labels, not approvals:

- decision status: `PROPOSED | APPROVED | REJECTED | DEFERRED`;
- completeness: `FULL | PARTIAL | UNAVAILABLE`;
- CW-00 evidence/program states: `MISSING | INSUFFICIENT_DATA | UNAVAILABLE | BLOCKED | NOT_ASSESSED`;
- confidence assessment state: `NOT_ASSESSED | BLOCKED`;
- Career activation eligibility: existing `DIRECT | CONDITIONAL_ASPECT | NONE`;
- activation effect: existing `TimingActivationEffect` vocabulary only.

An approval requires an individually identified authorized owner, date, exact scope, contract/catalogue version, durable reference, candidate SHA, and recorded receipt. No receipt is present. Required-owner approval status remains `IMPLEMENTED — APPROVAL PENDING` until every applicable owner signs.
