# CW-00 — Validation and Release Gates

**Contract:** [CW-00 Programme Contract](CW-00-PROGRAMME-CONTRACT.md), v1.1.0
**Base SHA:** `6cab11600c1809be86f5db8767b762697ed8bb55`

## 1. Two-track validation model

Every implementation phase reports two distinct validation tracks:

1. **Engineering validation:** exact-revision implementation, type/build, focused and regression tests, determinism, provenance, integration, and product/browser acceptance.
2. **Astrological/predictive validation:** independent calculation references where relevant, owner-approved astrological rule contracts, and independently reviewed chart/life-event cases under an approved protocol.

Both tracks are necessary for capability promotion where relevant. Engineering validation can demonstrate software conformance to a specified contract; it cannot establish predictive validity. Predictive validation cannot excuse a failing test, an untraceable implementation, or an unmet release gate.

## 2. Phase exit review checklist

Use the full dependency graph and phase-specific criteria in [CW-00 Phase Dependency Matrix](CW-00-PHASE-DEPENDENCY-MATRIX.md). These are minimum exit conditions:

| Phase | Engineering exit evidence | Astrological/predictive and approval exit evidence |
|---|---|---|
| **0 — Independent calculation validation** | Exact-SHA reproducible calculation comparison; complete relevant fixtures, boundary cases, provenance, tolerance and toolchain. No calculation changes are authorized by CW-00. | Independent source and convention reviewed; fixture expectations approved independently of production output; exact-revision calculation owners sign off. Reconcile conflicting current report/policy status first. |
| **1 — CW-04 / CW-03** | Career synthesis convergence preserves C11 and legacy isolation; trace and regression tests. CW-03 positive/negative/missing tests prove no natural-malefic-only adverse classification. | Career owner approves convergence semantics. CW-03 requires explicit P2-06 adverse-edge taxonomy and evidence-contract approval before implementation activation; P2-07B role semantics remain authoritative. |
| **2 — CW-01 / CW-02** | Per-planet Career and Wealth Dasha contract and hierarchy tests; rich transit target/strength/role/activation/pressure/obstruction/corroboration contract tests; deterministic provenance and incomplete-data tests. | Domain owners approve the distinct Career/Wealth semantics and transit rule basis. Any calculation-dependent claim relies on the relevant Phase 0 evidence. |
| **3 — CW-05 / CW-06 / CW-08** | Separate exact-path tests and fail-closed regression coverage for D2, Wealth hierarchy, and lifecycle categories; source-period integrity and C01 separation. | D2 requires independent calculation approval, an owner-approved interpretation rulebook and explicit promotion. Each lifecycle category requires its own owner-approved rule and reviewed positive/negative/missing/conflict cases. No category is enabled by test presence alone. |
| **4 — Analytical axes / coverage / confidence** | Contract, implementation, provenance, coverage denominator, deterministic conflict rules, and status projection tests. No unapproved numbers. | Domain owners approve axis definitions and required-source inventory; validation owner approves confidence meaning, inputs and any numeric method. |
| **5 — Independent predictive validation** | Stable implementation and exact revisions, frozen test protocol and traceable output capture. | Independent reviewed chart/life-event cases, predeclared claim and evaluation criteria, adjudication, disagreement/limitation report, and validation-owner approval. Engineering tests do not count as predictive case evidence. |
| **6 — Product integration and acceptance** | Exact-SHA integration, browser/user acceptance, authority and status projection, AI isolation, and required repository release checks. | Domain and validation owners confirm that only approved predictive claims are exposed; release owner approves the exact candidate and all applicable release gates. |

An unrun check is `NOT_RUN`; a missing evidence family is `MISSING` or `INSUFFICIENT_DATA` as defined in the domain contract; an unmet dependency is `BLOCKED`; an unapproved question is `NOT_ASSESSED`. Never substitute PASS.

## 3. Interaction with existing release gates

CW-00 supplements, and does not replace or modify:

- [A01 Career & Wealth Release Gates](../../product/period-based-career-wealth/A01-RELEASE-GATES.md), including exact-SHA evidence, Gate 0 baseline, authority, capability, and product acceptance;
- [Gate-2 Capability Audit](../../product/period-based-career-wealth/GATE-2-CAPABILITY-AUDIT.md) and [Gate 3 Wealth Intelligence](../../product/period-based-career-wealth/GATE-3-WEALTH-INTELLIGENCE.md), whose documented D2, C04, Career/Wealth authority, and validation boundaries remain in force;
- [A08 D2 Unavailability Guardrails](../../product/period-based-career-wealth/A08-D2-UNAVAILABILITY-GUARDRAILS.md), [C02A D2 Calculation Contract](../../product/period-based-career-wealth/C02A-D2-CALCULATION-CONTRACT.md), [C02B D2 Interpretation Gates](../../product/period-based-career-wealth/C02B-D2-INTERPRETATION-INTEGRATION-GATES.md), [C04 Wealth Lifecycle Contract](../../product/period-based-career-wealth/C04-WEALTH-LIFECYCLE-AND-EVENT-TIMING.md), and [C01 Financial Data Contract](../../product/period-based-career-wealth/C01-WEALTH-FINANCIAL-DATA-CONTRACT.md);
- [CALCULATION_VALIDATION_MATRIX.md](../../release/CALCULATION_VALIDATION_MATRIX.md) and read-only [release-policy.json](../../release/release-policy.json), including RG-01–RG-14 and the distinction between gate results and coverage;
- [PRODUCT_COMPLETION_ACCEPTANCE_MATRIX.md](../../product/PRODUCT_COMPLETION_ACCEPTANCE_MATRIX.md), which warns that source presence or a merged PR alone does not establish completion;
- the current D2, C04, confidence/coverage, and AI boundary contracts.

The authoritative release policy and required gates remain unchanged by CW-00. A phase exit is not itself a release-gate PASS. Release certification requires all applicable existing gates, their exact candidate evidence, and designated release approval.

## 4. Fail-closed capability boundaries

Until separate, approved promotion evidence exists:

- D2 interpretation remains `UNAVAILABLE`; D2 mapping/unit tests do not authorize interpretation or CW-05 participation.
- All C04 lifecycle categories remain `UNVALIDATED` and `releaseEnabled: false`; no lifecycle candidates or event-specific financial windows are enabled.
- P2-06 adverse-edge semantics remain blocked until the taxonomy is frozen and approved. Natural maleficence alone never produces `CHALLENGING`.
- P2-07B role assignment does not qualify patterns or calculate mechanisms; P2-07C D10 remains refinement-only.
- Selected-period insufficiency and identity validation remain strict; no current-period or rank fallback may manufacture selected-period support.
- AI remains explanation-only; financial facts, investment suitability, trading recommendations, guarantees, and probabilities are never inferred from placements or generated as deterministic truth.
- Any discrepancy between a status document and the release policy is reported and reconciled; it is not silently resolved by selecting the favorable status.

No CW-00 phase, approval, or document edit changes these runtime/release boundaries.

## 5. Approval meaning and explicit non-claim

Approval of CW-00 means only that the programme's scope, ownership model, status/evidence vocabulary, dependency plan, validation separation, and change-control process are accepted for future work.

**CW-00 approval does not mean prediction is validated, any CW-01 through CW-08 capability is implemented or enabled, any blocked gate has passed, or the product is release-ready.**

Approvals required before merge are listed in the [CW-00 changelog](CW-00-CHANGELOG.md). Capability and release approvals must be separately recorded against the exact implementation and evidence revision.
