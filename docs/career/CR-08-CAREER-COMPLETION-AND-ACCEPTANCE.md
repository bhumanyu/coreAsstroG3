# CR-08 — Career Completion and Acceptance

**Target branch:** `feat/career-cr08-completion-acceptance`  
**Base:** `main` at `c698f770d815250aa16e470e2ccb1d5f1f3b9232`  
**Scope:** Close the remaining Career presentation and acceptance gaps from CR-01 through CR-07. CI baseline diagnosis is explicitly excluded by request. This does not waive execution of relevant local tests or type checks where an execution environment is available.

## 1. Goal

CR-08 is a completion and acceptance pass, not a new astrology feature. It must establish that the existing canonical Career contracts are projected and presented consistently, and that the positive and negative paths are covered by deterministic tests.

## 2. Non-negotiable authority boundaries

1. C11 remains the sole final Career synthesis authority.
2. C9 remains the sole Dasha activation and timing authority. Presentation code copies canonical intervals; it never recalculates them.
3. C10/D10 qualifies expression already established from D1; D10 cannot create or strengthen natal promise.
4. B04 profession-family ranking remains distinct from B05 employment/service versus independent/business pathway comparison.
5. B05 compares only explicit B02 candidates.
6. B06 remains downstream of C11/C9/B01/B02 and cannot feed back into C11.
7. B01 Sustainability remains NOT_ASSESSED until its evidence contract is approved.
8. B06 event-specific taxonomy remains disabled until each event contract is validated.
9. Missing/unavailable/unknown/insufficient evidence is never converted to adverse evidence.
10. No probability, guarantee, employability, job suitability, salary, practical readiness, preference, financial readiness, or event-specific prediction is invented.
11. No domain evaluator, canonical enum, rule, or product contract is changed merely to satisfy a presentation test.

## 3. Work packages

### CR08-A — Typed presentation status contract

Introduce a presentation-only descriptor with three independent dimensions:
- execution: NOT_PROVIDED, RAN, FAILED;
- coverage: COMPLETE, PARTIAL, INSUFFICIENT, UNAVAILABLE, NOT_ASSESSED;
- result: an explicit source-owned result label, including empty/no-candidate/qualified/blocked states.

The descriptor must not normalize or replace domain enums. Adapters must receive dimensions explicitly from their owning source and must not infer a conclusion from an empty collection alone. Add exhaustive tests proving dimensions remain independent and that unavailable is not interpreted as negative.

### CR08-B — Cross-section Career Journey consistency

For each journey item, retain its source identity and a typed descriptor. The displayed journey state is a presentation summary only. Add a same-ProductAnalysis fixture test matrix for:
- C8 execution with no candidates;
- B04 absent, no candidates, qualification blocked, partial and available;
- B05 absent, no mode candidate, partial and available;
- C9 unavailable, partial and available;
- B01 assessed axes with Sustainability explicitly not assessed;
- B06 absent, no source windows, suppressed/blocked windows, partial and available.

The UI must not collapse distinct source results merely because their displayed summary state is similar.

### CR08-C — B04 positive ranking acceptance

Add an approved, deterministic positive B04 fixture only if it is produced by the real canonical pipeline and its C11/D1/D10/profession linkage is verified. Do not manufacture candidates or rewrite canonical output to force a positive result.

If no valid positive fixture can be produced from existing approved chart inputs, record the gate BLOCKED with exact missing prerequisites. Keep the existing negative/rejection path tests.

For a valid positive fixture, assert the complete path: canonical C11 gate → D1-derived family candidate → D10 qualification → deterministic rank/order → ProductAnalysis projection → customer-facing profession section. Assert stable candidate identity and full evidence/rule provenance in technical detail.

### CR08-D — CR06 five-axis and outcome consistency

Test all five B01 axes independently. Sustainability must remain NOT_ASSESSED and must not reduce coverage for the four assessed axes or be treated as a failure.

Test that B02 candidates and USER_REPORTED outcomes remain distinct, that practical execution remains NOT_ASSESSED where unsupported, and that B02 timing is copied without recomputation. Validate counter-indications and provenance continuity.

### CR08-E — CR07 event timeline acceptance

Test exact source-window dates and identity pass-through, ambiguity suppression, opportunity/challenge qualification, observed-outcome separation, and taxonomy release guards. All ten event-specific types remain UNVALIDATED/release-disabled with zero event-specific candidates unless their own approved contracts change in a separate decision.

### CR08-F — Dasha provenance closure

Trace the exported Dasha dates to the exact birth input, timezone, ayanamsa, Moon longitude/nakshatra balance, year convention and canonical generation call path. Verify projection pass-through and half-open interval boundaries. Do not change the calculation engine without a demonstrated calculation defect and explicit domain approval. If the PDF input cannot be proven identical to the reference chart, mark the comparison NOT_COMPARABLE.

### CR08-G — Customer-facing and technical-detail acceptance

Add tests asserting:
- default copy explains the conclusion without raw enum/occurrence/rule IDs;
- technical disclosure retains every original ID, rule and source reference;
- B04 and B05 empty states are different;
- generic Dasha windows are not described as job/promotion/business events;
- Sustainability is explicitly not assessed;
- no unsupported suitability, probability, guarantee or recommendation wording appears;
- observed outcomes are explicitly user-reported and never inferred.

### CR08-H — Release evidence

Record exact test commands and outcomes. Do not claim execution when the environment cannot run tests. CI baseline diagnosis is excluded from CR-08 scope by explicit request, but this exclusion must be stated in the PR. A failed or unavailable CI result must not be represented as a pass.

## 4. Completion gates

| Gate | Completion evidence |
|---|---|
| CR08-A | Typed descriptor + unit tests; independent dimensions preserved |
| CR08-B | Cross-section same-fixture matrix + accessible journey tests |
| CR08-C | Positive B04 golden acceptance OR explicit BLOCKED report with missing prerequisites |
| CR08-D | Five-axis, outcome/observed-fact, provenance and timing tests |
| CR08-E | Timeline linkage, suppression, identity, dates and taxonomy tests |
| CR08-F | Exact-input Dasha trace report; NOT_COMPARABLE where inputs cannot be proven identical |
| CR08-G | Customer-copy and technical-detail assertions across empty/partial/available states |
| CR08-H | Exact verification report; no false claims about test execution |

## 5. Explicit exclusions

- Diagnosing or repairing the current GitHub Actions baseline is excluded.
- Changing C4–C11, B01–B06 domain rules or canonical product contracts is excluded unless a separate defect and owner-approved decision is established.
- Enabling B01 Sustainability or any B06 event-specific taxonomy is excluded.
- Changing Vimshottari date arithmetic solely to align with remembered dates or a PDF is excluded.
- Adding AI-generated Career conclusions or section-scoped AI explanation is excluded.

## 6. Definition of done

CR-08 is complete only when all unblocked gates have implementation and regression evidence, blocked gates have a precise reason and owner dependency, authority boundaries are covered by tests, and the PR records the exact verification performed. A merged change or the presence of a component alone is not acceptance evidence.
