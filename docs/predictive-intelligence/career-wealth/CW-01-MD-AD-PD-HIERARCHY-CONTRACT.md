# CW-01 — MD/AD/PD Hierarchy Contract

**Document-set version:** CW-01 v0.1.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision state:** PROPOSED; one exact hierarchy combination approved by the domain owner, remaining hierarchy decisions pending
**Base SHA:** `d5001562890d32d3b5bd32253f954aeb62de2cb6`
**Candidate SHA:** PENDING — documentation changes are not committed
**Prepared:** 2026-12-05

The rules below are the proposed normative contract for owner review, incorporating the explicit decision for `MD=DOES_NOT_ACTIVATE`, `AD=SUPPORTS`, `PD=ACTIVATES`: the final effect is `PARTIALLY_ACTIVATES`. This approval is limited to that exact combination. It does not approve the replacement effects for the separate P1 reproductions using `AD=DOES_NOT_ACTIVATE` or `AD=INSUFFICIENT_DATA`, nor does it freeze every other hierarchy combination.

## 1. Hierarchy model

- **MD is primary:** defines the governing period-level context and activation envelope.
- **AD modifies:** may qualify, support, or constrain the MD result; it cannot be erased by PD and cannot elevate a non-activating MD to full activation.
- **PD refines:** may refine timing only inside the bounds established by MD and AD. PD cannot independently establish full activation or exceed the MD/AD envelope.
- **MD governs; AD modulates; PD refines.** A supportive AD may contribute a bounded partial effect under a non-activating MD, but it cannot create full activation in contradiction to MD.
- A period-position role is not a domain planet role.
- The hierarchy is an explicit decision table, not a numeric rank. A "strongest level" score is not a valid substitute for the decision branches.
- Preserve the existing `TimingActivationEffect` vocabulary. No new effect or implicit alias is introduced.

## 2. Ten invariants

1. **Canonical input:** MD, AD, and PD period/lord identity and interval come from canonical temporal-state nodes; no recalculation, interpolation, synthesized identity, or stale-period fallback.
2. **Fixed level roles:** MD remains primary, AD modifies, and PD refines. A period-position role is not a domain planet role.
3. **MD non-activation cap:** a supportive AD and/or PD MUST NOT produce full `ACTIVATES` when MD is `DOES_NOT_ACTIVATE`. The exact approved combination `DOES_NOT_ACTIVATE / SUPPORTS / ACTIVATES` resolves to `PARTIALLY_ACTIVATES`.
4. **MD challenge cap:** a challenging MD MUST NOT become full `ACTIVATES` solely because AD or PD supports.
5. **AD challenge preservation:** supportive PD MUST NOT erase or reverse a challenging AD.
6. **Bounded refinement:** PD may refine an already supported MD+AD result only within owner-approved bounds; PD cannot independently establish a higher result.
7. **Level independence:** role, linkage, condition, eligibility, evidence, and completeness are assessed per level; none is inherited from another level.
8. **Missing level visibility:** missing MD, AD, or PD remains explicit; no synthetic neutral/zero/empty-evidence record may masquerade as an assessment.
9. **State separation:** effect, direction, level completeness, hierarchy completeness, and current-period activation are distinct. `UNKNOWN`, `INSUFFICIENT_DATA`, `DOES_NOT_ACTIVATE`, `UNAVAILABLE`, `MISSING`, `BLOCKED`, and `NOT_ASSESSED` are not interchangeable.
10. **Deterministic conflict handling:** no numeric ranking, averaging, first-wins conflict resolution, or cross-domain/period evidence merge. Contradiction remains explicit unless an approved deterministic rule resolves it.

## 3. Combination table

The table distinguishes the exact combination approved by the domain owner from combinations whose exact final effect remains pending. The approved result is bounded partial activation, not full activation.

| MD | AD | PD | Required/proposed constraint | Exact final effect |
|---|---|---|---|---|
| `ACTIVATES` | `ACTIVATES` | `ACTIVATES` | Preserve supportive MD+AD; PD cannot raise beyond that result. | Existing shared resolver returns `ACTIVATES`; owner confirmation pending. |
| `ACTIVATES` | `CHALLENGES` | `ACTIVATES` | AD challenge remains visible; PD cannot erase it. | Existing shared resolver returns `PARTIALLY_ACTIVATES`; owner confirmation pending. |
| `ACTIVATES` | `ACTIVATES` | `CHALLENGES` | PD may refine downward within the approved bound, not reverse the established MD+AD result. | Existing shared resolver returns `PARTIALLY_ACTIVATES`; owner confirmation pending. |
| `CHALLENGES` | supportive | supportive | Lower-level support cannot create full activation under challenging MD. | `finalEffect !== ACTIVATES`; exact effect pending. |
| `DOES_NOT_ACTIVATE` | `SUPPORTS` | `ACTIVATES` | AD support is retained as subordinate evidence; PD refines within the non-activating MD envelope. Full activation is prohibited. | **`PARTIALLY_ACTIVATES` — approved for this exact combination.** |
| `DOES_NOT_ACTIVATE` | supportive or neutral (other combinations) | `ACTIVATES` | PD cannot manufacture full activation under non-activating MD. Do not infer the approved `SUPPORTS` case's result for other AD states. | `finalEffect !== ACTIVATES`; exact effect pending unless separately specified below. |
| `DOES_NOT_ACTIVATE` | `CHALLENGES` | `ACTIVATES` or partial support | AD challenge remains visible; PD cannot erase it. | `CHALLENGES` is the current shared resolver result; owner confirmation pending. |
| Any level missing/unavailable | Any | Any | Preserve missing/unavailable state and any usable evidence; do not insert an effect-shaped fallback. | No final effect until approved missing-level policy says otherwise. |
| Contradictory inputs/provenance | Any | Any | Preserve conflict and diagnostics; do not rank or average. | Unresolved; effect mapping pending the approved conflict policy. |

The enum vocabulary includes legacy effect values such as `SUPPORTS`, `STRONGLY_SUPPORTS`, and `CONTRADICTS`; their use in this hierarchy requires explicit mapping rules and owner approval. They MUST NOT be ordered numerically or silently normalized. The approved row above uses the existing `SUPPORTS` effect value exactly; it does not redefine `SUPPORTS` as a synonym for the separate `ReasoningDirection.SUPPORT` value.

## 4. Exact P1 reproductions

Current behavior below is reproduced by existing cases in [dashaHierarchy.test.ts](../../../src/domain/reasoning/dashaHierarchy.test.ts). Passing those tests confirms current implementation behavior only; it does **not** pass the proposed invariant.

### P1-A — non-activating AD

```ts
md = { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 }
ad = { level: 'AD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['AD_1'], confidence: 1 }
pd = { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
```

- **Required invariant:** `finalEffect !== 'ACTIVATES'`; PD cannot manufacture full activation beneath non-activating MD.
- **Current actual:** `finalEffect: 'ACTIVATES'`, `dominantLevel: 'PD'`.
- **Existing test assertion:** expects `ACTIVATES` / `PD`; it is a known contract mismatch, not a passing invariant.
- **Replacement effect:** `PENDING`. The approved `DOES_NOT_ACTIVATE / SUPPORTS / ACTIVATES` result does not determine this distinct `DOES_NOT_ACTIVATE` AD case.

### P1-B — insufficient AD

```ts
md = { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 }
ad = { level: 'AD', effect: 'INSUFFICIENT_DATA', evidenceIds: ['AD_1'], confidence: 1 }
pd = { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
```

- **Required invariant:** `finalEffect !== 'ACTIVATES'`; insufficient AD is not evidence that permits PD to promote MD.
- **Current actual:** `finalEffect: 'ACTIVATES'`, `dominantLevel: 'PD'`.
- **Existing test assertion:** expects `ACTIVATES` / `PD`; it is a known contract mismatch, not a passing invariant.
- **Replacement effect:** `PENDING`. The approved `DOES_NOT_ACTIVATE / SUPPORTS / ACTIVATES` result does not determine this distinct `INSUFFICIENT_DATA` AD case.

The product-layer hierarchy in `product/life-analysis/dashaHierarchyUtils.ts` is a distinct implementation and currently caps supportive PD under a non-activating MD at `PARTIALLY_ACTIVATES`. That does not resolve or approve the shared resolver's behavior; product must project the approved domain result rather than act as a second authority.

## 5. Missing and conflict behavior

Use the CW-00 state vocabulary:

- `MISSING`: required source/period absent. Preserve which level/source is absent.
- `INSUFFICIENT_DATA`: input exists but is inadequate or inconsistent for the requested assessment.
- `UNAVAILABLE`: producer/capability cannot supply an evaluable result.
- `BLOCKED`: required decision, validation, or dependency gate is unmet.
- `NOT_ASSESSED`: no approved rule/role exists for the question.

Do not treat any of these as neutral, negative, `DOES_NOT_ACTIVATE`, zero confidence, or a substitute lower-level result. Conflict may be represented as `UNRESOLVED`/`CONFLICTING` only under an approved domain definition; without a frozen mapping, do not manufacture a `TimingActivationEffect`.

## 6. Decision gate

The hierarchy decision remains `PROPOSED` in the [Decision Record](CW-01-DECISION-RECORD.md), with the exact `DOES_NOT_ACTIVATE / SUPPORTS / ACTIVATES → PARTIALLY_ACTIVATES` combination recorded as an approved domain-owner decision. Other exact combination results, missing-level behavior, legacy effect handling, conflict behavior, and both P1 replacements remain subject to the decision record and required approvals before resolver changes. The validation plan is in [CW-01B Validation Report](CW-01B-VALIDATION-REPORT.md).
