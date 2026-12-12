# CW-01 — Domain Linkage and Role Matrix

**Document-set version:** CW-01 v0.2.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision state:** PROPOSED; role decisions remain pending
**Base SHA:** `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`
**Candidate SHA:** PENDING — implementation is uncommitted
**Prepared:** 2026-12-05

This is an inventory and proposal, not an approved astrological role catalogue. No role in this document is currently approved for CW-01 production use.

## 1. Catalogue requirements

Career and Wealth MUST maintain separate versioned role catalogues:

| Catalogue | Draft version | Owner | Current status |
|---|---|---|---|
| Career Dasha role catalogue | `CAREER-DASHA-ROLE-CATALOGUE v0.1.0` | Career Domain Owner | PROPOSED; no roles approved |
| Wealth Dasha role catalogue | `WEALTH-DASHA-ROLE-CATALOGUE v0.1.0` | Wealth Domain Owner | PROPOSED; no roles approved |

Every catalogue entry MUST carry:

- `ruleIds`: the actual applicable rule IDs; this list MUST be non-empty before the role can be `APPROVED`;
- `requiredEvidenceFamilies`;
- `supportingEvidenceFamilies`;
- `approvalReference`: a durable owner decision receipt; it cannot be inferred from this document or a test;
- `version`.

An unapproved or unresolved role is `NOT_ASSESSED`. A role name, evidence source, classification, or existing enum value alone does not approve the role. Generic labels such as `PRIMARY`, `SUPPORTING`, `BENEFIC`, `MALEFIC`, `YOGAKARAKA`, and `MARAKA` MUST NOT be admitted as new CW-01 roles without an existing traceable source rule and explicit owner approval.

## 2. Career linkage and source inventory

Career linkage is evaluated only from Career-owned C4–C8 evidence as assembled by the current Career path; C9 consumes that input per canonical MD/AD/PD level. No single natural-significator label establishes linkage. Condition evidence can qualify an already-linked candidate; it cannot create the link.

| Existing source vocabulary or family | Observed applicability | Rule/provenance status for CW-01 | Exclusions / limitations |
|---|---|---|---|
| C4 structural evidence | Structural Career evidence is an input to the Career natal analysis and C9. | Source family exists; no CW-01 catalogue admission yet. | Do not infer a Dasha lord's role from an unlinked structural aggregate. |
| C5 relevance role candidates: `CAREER_LORD`, `SUPPORTING_LORD`, `CHALLENGING_LORD`, `HOUSE_OCCUPANT`, `HOUSE_ASPECTOR`, `RELATIONSHIP_PARTICIPANT`, `YOGA_PARTICIPANT`, `NATURAL_KARAKA` | Values exist in the Career relevance source contract. C5 relevance and its evidence may inform the Career linkage assessment. | The current C5 result does not provide the individual source rule/evidence IDs needed to admit these as approved CW-01 roles. Keep `NOT_ASSESSED`; `ruleIds` and approval receipts are unresolved. | These are source vocabulary candidates, not approvals. `NATURAL_KARAKA` alone MUST NOT establish Career linkage. |
| C5 qualified career-house aspect detail | Existing detail carries aspect type, target, qualification, source nature, and feed availability for the Career C9 conditional-aspect path. | CW-05D has an existing Career-only policy; CW-01 cannot broaden it without approval. | Only the existing Career conditions may use `CONDITIONAL_ASPECT`; no Wealth transfer and no new aspect calculation. |
| C6 planetary condition | Condition and assessment completeness qualify Career activation after linkage. | C6's individual evidence IDs are not exposed in the current C9 handoff. Preserve this declared gap. | Resolved-empty is not missing. C6 missing/partial/unavailable is never a negative linkage or condition. |
| C7 lord relationship | Existing Career lord-relationship result contributes structural context. | CW-01 rule/identity mapping and approval reference remain pending. | Do not invent a relation or import a Wealth interpretation. |
| C8 expression | Existing expression analysis and its evidence may refine Career activation. | Preserve source expression occurrence IDs and actual source rule IDs only. | Expression cannot create natal promise or borrow Wealth evidence. |
| C9 period-position roles: `PRIMARY_DRIVER`, `MODIFIER`, `REFINEMENT`, `TRIGGER` | Existing C9 type vocabulary; current mapping uses MD primary-driver, AD modifier, PD refinement. | These are period-position labels, not approved domain linkage roles. | Do not confuse hierarchy position with the Dasha lord's domain role. |

**C5/C6 limitation:** Current C9 construction explicitly leaves `relevanceEvidenceIds` and `conditionEvidenceIds` empty because upstream contracts do not expose those IDs. This is `MISSING` provenance, not permission to generate identifiers from the role, planet, or text. The exact evidence family denominator and approved role rule IDs require owner decisions.

## 3. Wealth linkage and source inventory

The existing Wealth Dasha evaluator is retained through the existing domain adapter as bounded timing/linkage evidence. Its observed linkage candidates are: Dasha lord of a relevant Wealth house; occupancy of a relevant Wealth house; aspect to a relevant Wealth house; or aspect to a relevant Wealth lord. The evaluator's current rule is `WEALTH_DASHA_TIMING_001`. These source observations do not constitute an approved Wealth per-planet role catalogue or a complete activation assessment. The integration preserves the emitted evidence-row ID as provenance, recognizes only the producer's `relevanceType`, and does not infer a candidate from explanation text.

| Existing source vocabulary or family | Observed applicability | Rule/provenance status for CW-01 | Exclusions / limitations |
|---|---|---|---|
| `WEALTH_LORD` | Existing `relevanceType` when a period lord rules a Wealth-relevant house. Recorded houses map to the matching Wealth dimension. | Bounded positive linkage candidate from `WEALTH_DASHA_TIMING_001`; not an approved role. | Do not treat house linkage alone as an activation effect. |
| `WEALTH_HOUSE_OCCUPANT` | Existing `relevanceType` when a period lord occupies a relevant Wealth house. Recorded houses map to the matching Wealth dimension. | Bounded positive linkage candidate from `WEALTH_DASHA_TIMING_001`; not an approved role. | Do not infer condition or role. |
| `WEALTH_HOUSE_ASPECT` | Existing `relevanceType` for aspect to a relevant Wealth house. Recorded target houses map to the matching Wealth dimension. | Bounded positive linkage candidate from `WEALTH_DASHA_TIMING_001`; not an approved role. | Do not recalculate aspects or promote an effect. |
| `WEALTH_LORD_ASPECT` | Existing `relevanceType` for aspect to a Wealth house lord. | Bounded positive linkage candidate from `WEALTH_DASHA_TIMING_001`; not an approved role. | The producer does not record the target Wealth house for this candidate; no per-dimension attribution is made from the reason text. |
| `DASHA` evidence family | Existing conditional, neutral timing evidence. Its `strength` encodes period level (MD versus subperiod), not Wealth strength. | Existing timing rule ID is preserved; no role rule IDs are approved. | Timing-only evidence cannot be treated as complete per-planet activation. |
| `SECOND_HOUSE/SECOND_LORD`, `ELEVENTH_HOUSE/ELEVENTH_LORD`, `NINTH_HOUSE/NINTH_LORD`, `FIFTH_HOUSE/FIFTH_LORD` | Existing Wealth evidence families map to Accumulation, Gains, Fortune, and Speculation dimensions. | Existing families may be listed as evidence-family candidates; role and required-family decisions remain pending. | No cross-dimension promotion. D2 remains unavailable. |

The evaluator may append natural-significator wording only after actual chart linkage. This does not make the natural significator an independent linkage source. No Wealth per-planet role is approved in this draft; the Wealth catalogue currently has zero approved entries.

The current producer does not expose a source-completeness signal. Consequently, an explicit candidate may be `LINKED`, but no candidate or no dimension-attributable house remains `NOT_ASSESSED`, never `NOT_LINKED`. Per-dimension source selection uses the recorded houses: 2 → Accumulation, 11 → Gains, 9 → Fortune, and 5 → Speculation.

## 4. Domain separation and applicability

| Check | Career | Wealth |
|---|---|---|
| Domain source | Career C4–C8 and existing Career C9 adapter | Wealth-owned evidence plus bounded legacy timing/linkage evidence through Wealth adapter |
| Role catalogue | Career-only, versioned separately | Wealth-only, versioned separately; currently no approved entries |
| Natural significator alone | Not sufficient | Not sufficient |
| Career qualified-aspect fallback | Preserve only existing CW-05D C9 semantics and marker | Not applicable; no import |
| D2 | Not applicable | `UNAVAILABLE`; no promotion |
| C01 financial facts | Not applicable | Separate namespace; never inferred from Dasha evidence |
| Shared evidence/roles | Prohibited | Prohibited |

`NOT_LINKED` may be emitted only after the domain linkage assessment ran with the required sources complete and available. Missing source evidence is `MISSING`; unavailable producer is `UNAVAILABLE`; incomplete/invalid input is `INSUFFICIENT_DATA`; an unapproved role/rule is `NOT_ASSESSED`; an approval or validation gate is `BLOCKED`. None maps to `NOT_LINKED`.

## 5. Approval gate

The catalogue tables remain proposals until the respective domain owner approves the exact role list, evidence-family requirements, rule IDs, version, exclusions, and durable approval reference. Architecture and validation owners must review shared identity, completeness, and non-cross-domain constraints. The seven proposals and receipts are tracked in the [Decision Record](CW-01-DECISION-RECORD.md); current approval state is summarized in the [Validation Report](CW-01B-VALIDATION-REPORT.md).
