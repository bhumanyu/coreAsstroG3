# CW-01B — Contract Validation Report

**Document-set version:** CW-01 v0.1.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Contract approval:** BLOCKED — required owner receipts absent
**Validation date:** 2026-12-05
**Exact base SHA:** `d5001562890d32d3b5bd32253f954aeb62de2cb6`
**Candidate SHA:** PENDING — this document set is uncommitted
**Branch at inspection:** `main`

This report verifies document consistency and records source-backed test evidence. It does not approve the proposed rules, authorize production behavior changes, establish predictive validity, or certify release readiness.

## 1. Scope and exclusions

Created the six CW-01 documents:

1. [Per-Planet Dasha Contract](CW-01-PER-PLANET-DASHA-CONTRACT.md)
2. [Domain Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md)
3. [MD/AD/PD Hierarchy Contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md)
4. [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md)
5. [Decision Record](CW-01-DECISION-RECORD.md)
6. [This validation report](CW-01B-VALIDATION-REPORT.md)

No production code, source types, Dasha calculations, C9/Wealth/C11/CW-05 behavior, D2 capability, transit logic, AI conclusions, or selected-period guardrails were changed.

## 2. Contract consistency checks

| Check | Result | Evidence |
|---|---|---|
| Common version, status and base SHA across six documents | PASS | Each document declares `CW-01 v0.1.0`, `IMPLEMENTED — APPROVAL PENDING`, and base `d5001562890d32d3b5bd32253f954aeb62de2cb6`. |
| Career and Wealth separation; C11/CW-05 sole final authorities | PASS as documented proposal | Contract and role matrix preserve domain-owned catalogues and final authorities; no source behavior changed. |
| Wealth evaluator bounded through existing adapter | PASS as documented proposal | Linkage matrix describes current timing/linkage role and rejects treating it as a complete activation model. |
| C5/C6 evidence-ID gap explicitly retained | PASS | Contract, matrix, identity contract, and decision record name the limitation; no IDs are invented. |
| Role catalogue requirements | PASS as documented proposal | Each approved role requires non-empty actual `ruleIds`, required/supporting families, approval reference, and version. No role is currently approved; unresolved roles remain `NOT_ASSESSED`. |
| Six assessment concepts separated | PASS | Linkage, role, condition, direction, activation effect, and completeness are separately defined. |
| Hierarchy invariants and two P1 cases | PASS as documented | Both exact current outputs and non-activation constraints are present; replacement effects remain pending. |
| Four identity classes and optional period IDs | PASS | Period, semantic, occurrence, and rule identities are separated; optional source/parent IDs are pass-through only. |
| Missing/conflict/confidence semantics | PASS as documented proposal | CW-00 states are retained; no numeric confidence; `ConfidenceAssessmentState` is `NOT_ASSESSED | BLOCKED`. |
| Approval honesty | PASS | All seven decisions are PROPOSED; owner identities, receipts, approval dates, and candidate SHA remain explicitly pending. |
| Cross-document relative links | PASS | All links checked after document creation; see final verification below. |

## 3. P1 hierarchy reproduction and test evidence

The exact cases and expected invariant are recorded in [Hierarchy Contract §4](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md). Current implementation returns `ACTIVATES`/PD dominant in both cases:

1. `DOES_NOT_ACTIVATE MD + DOES_NOT_ACTIVATE AD + ACTIVATES PD`.
2. `DOES_NOT_ACTIVATE MD + INSUFFICIENT_DATA AD + ACTIVATES PD`.

The existing regression test expects these current results. Its pass is evidence of current behavior, **not** evidence that the CW-00 invariant passes. The exact replacement effects remain pending; `PARTIALLY_ACTIVATES` has not been approved.

| Command | Result |
|---|---|
| `.\node_modules\.bin\vitest.cmd run src\domain\reasoning\dashaHierarchy.test.ts` | PASS at base SHA `d5001562890d32d3b5bd32253f954aeb62de2cb6`; 1 test file, 10 tests passed. Includes both P1 mismatch cases. |
| `npx tsc --noEmit` | PASS; exit code 0, no diagnostics. |
| Full tests, CI, browser acceptance | NOT_RUN; documentation-only scope. |

## 4. Owner approval state and unresolved decisions

All seven decisions in [CW-01 Decision Record](CW-01-DECISION-RECORD.md) are `PROPOSED`; none is `APPROVED`, `REJECTED`, or `DEFERRED` by an authorized owner. Required individual owner names, approval dates, durable references, and candidate SHA are not recorded.

Pending decisions:

- Career linkage and treatment of C5/C6 source-ID gaps.
- Wealth linkage scope and approval of bounded-adapter use.
- Career and Wealth role catalogue entries, exact rule IDs, required/supporting evidence families, and approval references.
- Exact hierarchy behavior and replacement effect for both P1 reproductions.
- Canonical period/source/parent ID policy and evidence identity handling.
- Completeness, missing, unavailable, blocked, not-assessed, and conflict mapping.
- Confidence disposition and any future Phase-4 confidence work.

Until required domain, architecture, and validation owners sign durable receipts for the exact contract version and candidate SHA, status remains **IMPLEMENTED — APPROVAL PENDING**. Production implementation is not authorized by this report.

## 5. Deferred engineering test plan

These are required for later implementation validation; they are not run or passed by this contract PR:

- MD/AD/PD decision matrix covering all-supportive, MD challenge, AD challenge with supportive PD, PD challenge under supportive MD+AD, non-activating MD with supportive PD, missing each level, all-unavailable, partial evidence, and conflict.
- Both exact P1 reproductions must fail the current `ACTIVATES` result once the owner-approved replacement effect is implemented.
- All nine Grahas in both domains, only where approved fixtures and role rules exist; positive, negative, not-linked-after-assessment, partial, unavailable, missing-condition, and contradictory cases.
- Evidence identity, occurrence preservation, source/rule provenance, period and parent relation, determinism, ordering, immutability, and Career/Wealth isolation.
- Existing C9, Career/Wealth hierarchy, Wealth producer, selected-period, temporal-state, canonical product projection, and final-authority regression suites.
- Type-check and exact-candidate CI/build evidence. Predictive validation remains a separate gate.

## 6. Final verification

- Exact repository base inspected: `d5001562890d32d3b5bd32253f954aeb62de2cb6` (`main`).
- Candidate SHA: **PENDING**; no commit containing the six documents exists at report preparation.
- `npx tsc --noEmit`: **PASS**, exit code 0, no diagnostics; no source files were changed.
- `git diff --check`: **PASS**, exit code 0.
- New-document whitespace check: **PASS**, all six documents checked; no trailing whitespace or tabs.
- Relative-link check: **PASS**, all local relative links in all six documents resolve.
- Browser/CI/full test suites: **NOT_RUN**.
- Owner receipts and predictive validation: **NOT_RUN / PENDING**, not PASS.

An exact candidate attestation must be added after the documents are committed and must distinguish test results from owner approval and predictive validation.
