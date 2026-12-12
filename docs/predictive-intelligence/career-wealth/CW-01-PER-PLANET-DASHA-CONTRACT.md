# CW-01 — Per-Planet Domain Dasha Contract

**Document-set version:** CW-01 v0.2.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision state:** Relationship-aware hierarchy frozen by CW01-DR-08; remaining domain decisions pending
**Base SHA:** `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`
**Candidate SHA:** `39330b28634e36f9b7d0931268ad8d3364d609dc`
**Prepared:** 2026-12-05

This is the governing contract for the CW-01 v0.2.0 document set. `IMPLEMENTED — APPROVAL PENDING` describes engineering status; it does not imply predictive validation or release certification.

## 1. Purpose and scope

Define a deterministic, traceable per-planet assessment for canonical active Mahadasha (MD), Antardasha (AD), and Pratyantardasha (PD) periods, separately for Career and Wealth. For each present period and domain, the contract must preserve what was assessed, the evidence and rule provenance, the assessment-completeness state, and the resolved effect without recalculating the period or creating a second final-synthesis authority.

This contract covers:

- domain ownership, inputs, outputs, and separation;
- bounded reuse of existing Career and Wealth evidence producers;
- linkage, role, condition, direction, activation, and completeness as separate concepts;
- period, semantic, occurrence, and rule identity;
- MD/AD/PD hierarchy invariants and missing/conflict behavior;
- validation and owner decision requirements.

Detailed matrices are in [CW-01 Domain Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md), [CW-01 MD/AD/PD Hierarchy Contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md), [CW-01 Relationship Assessment Contract](CW-01-RELATIONSHIP-ASSESSMENT-CONTRACT.md), [CW-01 Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md), and [CW-01 Decision Record](CW-01-DECISION-RECORD.md).

## 2. Governing authority and boundaries

| Responsibility | Authority |
|---|---|
| Vimshottari calculation, period nodes and intervals | Existing canonical Vimshottari engine. CW-01 consumes its nodes and does not recalculate periods. |
| Active temporal state for an analysis | `resolveAnalysisTemporalState`; domain consumers use its Dasha interpretation. |
| Career per-planet evidence and activation | Career-owned C4–C9 path. C4–C8 provide source evidence; C9 evaluates each canonical level. |
| Final Career conclusion | C11 only. CW-01 can provide activation evidence to C11 but cannot replace or mutate C11. |
| Wealth per-planet evidence and activation | Wealth-owned contract and evidence. Existing `wealthDashaEvaluator` output may be consumed only through the current Wealth domain adapter as bounded timing/linkage evidence. |
| Final Wealth conclusion | CW-05 only. CW-01 cannot replace or mutate CW-05. |
| Product/UI/AI | Downstream projection or explanation only. No recalculation, status mutation, or conclusion authority. |

Career and Wealth MUST use separate role catalogues, domain rules, evidence identities, and final authorities. The shared MD/AD positional relationship service is the explicitly approved CW01-DR-08 exception: it applies only the frozen, domain-neutral positional grouping to supplied house positions and does not calculate chart state, combine domain evidence, or share Career/Wealth interpretations.

## 3. Domain inputs and responsibilities

### Career

- Consume the canonical period's actual lord and interval from temporal state.
- Use existing C4 structural, C5 relevance, C6 condition, C7 lord-relationship, and C8 expression evidence through the existing Career path.
- C9 evaluates MD, AD, and PD independently. It MUST NOT inherit a different level's role, condition, eligibility, or effect.
- The Career adapter supplies a relationship assessment for the actual MD/AD lords; the canonical resolver consumes it without recreating relationship logic.
- Preserve `activationEligibility` as `DIRECT | CONDITIONAL_ASPECT | NONE` where emitted by the existing Career C9 contract. CW-05D is Career-only; its conditional-aspect policy MUST NOT be copied into Wealth.
- The known C5/C6 source evidence-ID gap remains a limitation. Missing IDs MUST remain missing; adapters MUST NOT construct IDs by string parsing or naming convention.

### Wealth

- Consume the canonical period's actual lord and interval from temporal state.
- Reuse `wealthDashaEvaluator` only through the existing domain adapter. Its output is bounded timing/linkage evidence, not a complete per-planet Wealth role, condition, direction, or activation finding. The Wealth evaluator retains only the existing producer's four `relevanceType` values and emitted evidence-row ID; it does not parse the reason text or manufacture a source ID.
- Positive candidate observations may produce `LINKED`. An absent candidate remains `NOT_ASSESSED`: the producer does not report whether each linkage source was sufficiently complete, so this path does not emit `NOT_LINKED`.
- Per-level selection diagnostics distinguish `UNAVAILABLE` (no assessment was emitted), `DUPLICATE` (multiple assessments make selection ambiguous), and `IDENTITY_INVALID` (an assessment is present but malformed or its parent chain is broken). Each state is non-activating and resolves to `INSUFFICIENT_DATA`; consumers MUST preserve the distinction rather than collapsing them into generic unavailability. A level's diagnostic list may contain multiple codes, and consumers MUST retain all of them.
- Overall period-level linkage is independent from per-dimension linkage: a period can be `LINKED` while every dimension remains `NOT_ASSESSED` when the candidate has no dimension attribution (for example, `WEALTH_LORD_ASPECT` without a target house). Consumers MUST NOT infer dimensional linkage from the overall status.
- Per-dimension evidence is isolated by the producer-recorded Wealth house: 2nd house to Accumulation, 11th to Gains, 9th to Fortune, and 5th to Speculation. A lord-aspect observation without a recorded target house cannot be assigned to a dimension.
- The existing Wealth evaluator's rule ID `WEALTH_DASHA_TIMING_001` and period-level `strength` do not authorize a per-planet role or activation rule. Do not reinterpret its `strength` as Wealth strength or activation.
- A Wealth-owned contract is required for every additional linkage, role, condition, direction, or effect. Do not import Career rules or evidence.
- The Wealth domain supplies the MD/AD relationship assessment from Wealth-owned planet positions to the shared resolver. The canonical production path consumes per-planet assessments without the legacy compatibility baseline; with the production role catalogue and approval registry empty, unresolved levels remain insufficient and cannot activate. Missing positions remain unavailable or insufficient, never neutral.
- D2 remains `UNAVAILABLE`; this contract does not promote or consume D2.

The evidence-source and role-candidate inventory is in the [linkage and role matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md). Every source gap and non-operative candidate remains explicit until approved.

## 4. Assessment dimensions and outputs

The following six dimensions are independent. None may be inferred from another:

1. **Linkage:** whether approved, domain-owned evidence links this period lord to the domain. `NOT_LINKED` is valid only after the required linkage assessment ran on sufficiently complete, available input.
2. **Role:** the domain role, if a versioned, approved catalogue entry applies and its required evidence is present.
3. **Condition:** the domain-specific planetary condition and its availability/completeness. Condition cannot establish domain linkage.
4. **Direction:** `SUPPORT`, `CHALLENGE`, `MIXED`, `NEUTRAL`, or `UNAVAILABLE` only when the domain contract defines the value and provenance.
5. **Activation effect:** preserve the existing `TimingActivationEffect` vocabulary. No new effect member is authorized.
6. **Assessment completeness:** whether the level's required evidence was fully, partially, or not evaluably assessed. It is not an effect, direction, confidence score, or current-period verdict.

Outputs for an assessed period must preserve its canonical level, lord, source interval, domain, evidence references, actual rule references, completeness, relevant diagnostics, effect, and (for Career only where supplied) `activationEligibility`. Absent source identity remains absent. No output may synthesize a period ID, evidence occurrence ID, rule ID, root ID, or parent ID.

The evidence-reference field requirements and state semantics are specified in [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md).

## 5. Core invariants

The detailed hierarchy invariants are in [MD/AD/PD Hierarchy Contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md). The relationship decision is in [Relationship Assessment Contract](CW-01-RELATIONSHIP-ASSESSMENT-CONTRACT.md). This contract additionally requires:

- no Dasha result creates or upgrades natal promise;
- no natural-significator-only domain linkage;
- no cross-domain source, role, identity, or rule reuse;
- no period calculation, interpolation, or interval alteration;
- no role/condition/eligibility inheritance between MD, AD, and PD;
- no duplicate counting of repeated representations of one semantic fact;
- no numeric confidence or probability;
- no product, AI, or compatibility projection creating or rewriting a domain effect;
- no D2 participation or promotion.

## 6. Status and implementation gate

CW01-DR-08 freezes the relationship-aware matrix and the exact `DOES_NOT_ACTIVATE / SUPPORTS / Any PD` row. Other domain roles and unresolved compatibility combinations remain pending in the [Decision Record](CW-01-DECISION-RECORD.md). Unapproved combinations resolve to `NOT_ASSESSED` with no final effect; they are not silently treated as neutral, absent, or approved.

The [CW-01B Validation Report](CW-01B-VALIDATION-REPORT.md) records the current test results, SHA, and outstanding approvals. CW-01 engineering approval is not predictive validation or release certification.
