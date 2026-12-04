# CW-00 — Evidence and Confidence Contract

**Contract:** [CW-00 Programme Contract](CW-00-PROGRAMME-CONTRACT.md), v1.1.0
**Base SHA:** `6cab11600c1809be86f5db8767b762697ed8bb55`

## 1. Evidence state vocabulary

Use these terms consistently. They describe different conditions and are not interchangeable:

| State | Meaning | Required treatment |
|---|---|---|
| **MISSING** | A required evidence item/source was not supplied or is absent from the result. | Identify the expected item/source. Do not interpret absence as a negative or neutral finding. |
| **INSUFFICIENT_DATA** | Some input exists, but it does not meet the approved completeness, identity, quality, or eligibility criteria for the requested conclusion. | Preserve the reason and any usable partial evidence; do not promote it to a complete conclusion. |
| **UNAVAILABLE** | The capability or evidence source cannot currently provide an evaluable result, including intentionally unavailable or unvalidated capability. | State the capability/source and reason. Do not substitute a fallback, zero, neutral, or negative result. |
| **BLOCKED** | Evaluation or activation is prevented by an unmet approval, validation, dependency, or release gate. | Name the blocking dependency. This is a programme/release state, not a chart-level adverse result. |
| **NOT_ASSESSED** | No approved domain contract or evaluation has assessed the question. | Make no conclusion. Do not treat it as `INSUFFICIENT_DATA`, a negative conclusion, or a default score. |

`PARTIAL`, `UNRESOLVED`, `CONFLICTING`, and `NEUTRAL` may be used only where an approved domain contract defines their precise meaning. They do not collapse the five states above. In particular, a syntactically valid result with incomplete evidence does not erase the incomplete status.

## 2. Evidence identity, coverage, and contradiction

1. Every assertion must trace to its deterministic rule, source facts, rule/catalogue version, and applicable source revision.
2. Preserve semantic/root identity separately from occurrence identity. Multiple occurrences of the same root do not count as multiple independent evidence sources.
3. Coverage must declare, before evaluation, the required evidence families for the specific axis/capability, which are present, missing, unavailable, blocked, or excluded, and the basis for the denominator. Do not increase coverage using unrelated-domain evidence, repeated occurrences, or unvalidated sources.
4. Report evidence coverage independently from conclusion direction, strength, and confidence. A strong-looking signal is not evidence that required sources were assessed.
5. Preserve every material contradiction and its provenance. Resolve only under a pre-approved deterministic conflict policy; otherwise emit the appropriate unresolved/insufficient state. Do not average, discard, or arbitrarily rank contradictions.
6. Do not count D2 while unavailable, C04 lifecycle categories while blocked, or adverse-edge relationships before taxonomy approval.
7. A missing optional source may be reported as missing without changing a conclusion only if the approved contract explicitly defines it as optional. Required-source absence must remain visible.

The repository already distinguishes release-gate status (`PASS`, `FAIL`, `BLOCKED`, `NOT_RUN`) from coverage status (`PASSED`, `BLOCKED`, `NOT_TESTED`, `SCOPE_EXCLUDED`) in [CALCULATION_VALIDATION_MATRIX.md](../../release/CALCULATION_VALIDATION_MATRIX.md) and [release-policy.json](../../release/release-policy.json). Do not use coverage labels as release decisions or vice versa. A01 additionally defines `NOT_APPLICABLE` for explicitly excluded, owner-approved scope. None of these terms implies predictive validity.

## 3. Confidence contract

Report four independent confidence dimensions separately:

| Dimension | Meaning |
|---|---|
| **Coverage** | Which required evidence families were evaluated, and which remain missing, unavailable, blocked, or excluded. |
| **Evidence strength** | The support indicated by evidence under the approved domain rules; it is not a synonym for evidence count or promise strength. |
| **Corroboration** | Support from genuinely independent sources after semantic/root-identity deduplication. Repeated occurrences of one root are not independent corroboration. |
| **Contradiction** | Valid opposing facts/evidence retained with their provenance and conflict status. Missing evidence is not contradiction. |

These dimensions must be separately reported and **must not be collapsed into one score**. Phase 4 owns the per-dimension derivation contract: the domain owners and validation owner must approve its evidence inputs, status meaning, conflict treatment, and any aggregation policy before implementation. Until then, each dimension is `NOT_ASSESSED` where its derivation is not approved.

Examples:

- **Strong promise + incomplete Dasha evidence does not equal a low-confidence promise.** Preserve the strong C11 promise if its own evidence supports it; report Dasha coverage/activation as incomplete separately. Do not let a Dasha evidence gap silently downgrade natal promise.
- **High coverage does not equal strong promise.** All required families may have been evaluated while their evidence is neutral, mixed, or adverse; coverage says what was evaluated, not what conclusion the evidence supports.

- The four-measure profile describes evidence coverage and quality under an approved, versioned domain policy; it is not promise strength, astrological effect, risk severity, or an outcome probability.
- Until a validation owner approves the relevant derivation contract, use `NOT_ASSESSED`; do not invent weights, thresholds, numeric confidence values, or percentage estimates.
- No numerical confidence weights or probability percentages may be introduced without an approved validation contract with rationale, calibration/validation method, source coverage, limitations, and owner sign-off.
- Missing or unavailable evidence is never automatically adverse evidence and never silently increases confidence.
- Career sustainability is `NOT_ASSESSED` absent its approved continuity/repeatability evidence family. It must not be inferred from Career promise, D10, expression, a single event, or activation.
- Wealth's four dimensions remain isolated. Confidence/coverage in one dimension cannot be copied to another.

## 4. Timing guarantee

**Timing guarantee: `NONE`.**

Dates and periods may be presented only when copied from validated canonical source intervals and linked to the applicable evidence. Missing, invalid, untimed, or blocked period data must not be interpolated, expanded, merged, or replaced by invented dates. A window is a candidate interval, not a guaranteed event, forecast probability, or financial outcome. Dasha-only evidence does not create Career or Wealth natal promise.

## 5. Financial and AI boundaries

- Astrological placements never infer financial facts. C01 user-reported or calculated financial facts require their own provenance and remain separate from astrological evidence.
- Wealth speculation is an astrological indication only; it is not actual trading exposure/history, financial capacity, risk suitability, investment performance, or a signal.
- No buy/sell/hold, security selection, timing instruction, options, leverage, return forecast, or other investment/trading instruction is permitted.
- AI can explain or cite resolved canonical evidence only. It cannot originate or modify a deterministic conclusion, evidence polarity, status, confidence, time interval, financial fact, suitability decision, or probability. Unknown or ambiguous evidence references remain unresolved.

## 6. Engineering versus predictive validation

**Engineering validation** covers deterministic behavior, types, contract shape, boundary conditions, provenance, regression, reproducibility, product projections, UI/browser behavior, and release-gate execution. Its tests can establish that software follows a specified rule.

**Predictive validation** evaluates whether an explicitly stated astrological claim is supported on independently reviewed chart and life-event cases under a pre-approved protocol. It requires independently established case inputs and event labels, explicit inclusion/exclusion criteria, adjudication and disagreement handling, exact rule/source revisions, and limitations.

Unit tests, golden tests built from implementation outputs, CI, successful builds, determinism, and correct product rendering do **not** establish predictive validity. Never claim prediction is validated from engineering tests alone. Phase-specific evidence is detailed in [CW-00 Phase Dependency Matrix](CW-00-PHASE-DEPENDENCY-MATRIX.md) and [CW-00 Validation and Release Gates](CW-00-VALIDATION-AND-RELEASE-GATES.md).
