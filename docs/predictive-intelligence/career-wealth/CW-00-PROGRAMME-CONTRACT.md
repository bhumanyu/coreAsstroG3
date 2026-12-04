# CW-00 — Career & Wealth Predictive Intelligence Programme Contract

**Contract version:** CW-00 v1.1.0
**Base branch:** `main`
**Exact base SHA:** `6cab11600c1809be86f5db8767b762697ed8bb55`
**Contract status:** Draft for domain, architecture, and validation-owner approval
**Scope:** Governance and evidence contract only; no capability is activated by this document.

## 1. Objectives and scope

CW-00 establishes the sequence, ownership, evidence vocabulary, validation requirements, and release boundaries for future Career and Wealth reasoning work. Its objectives are to:

1. converge Career synthesis on one deterministic, evidence-traceable authority;
2. define domain-specific Dasha and transit evidence without conflating natal promise, activation, timing, or outcome;
3. keep Wealth dimensions independent and preserve unavailable or unvalidated capability boundaries;
4. require reproducible engineering evidence and separate reviewed predictive validation;
5. ensure product and AI layers only project or explain approved domain conclusions.

This contract does not implement CW-01 through CW-08, alter a chart calculation, approve a Jyotish rule, or certify prediction or release. The phases and exit criteria are future work gates, not claims that the work is complete.

## 2. Analytical dimensions

The inventory below describes analytical questions, not separate synthesis authorities. CW-01, CW-02, and Phase 4 must either define each conclusion with an approved evidence contract or explicitly report `NOT_ASSESSED`; they must never fill a gap by inference. `DEFINED` means an existing domain contract/authority is identified, not that predictive validity or release readiness has been established. `PARTIAL` means existing work covers only a bounded part of the dimension. These dimension labels are contract-status descriptions, not release-gate results.

### Career

| Analytical dimension | Scope | Current contract status |
|---|---|---|
| **Promise** | Natal vocational promise and its direction/strength. | **DEFINED** — C11 remains the sole final Career authority. |
| **Professional orientation** | Profession/pathway orientation from approved Career evidence. | **PARTIAL** — existing B04 profession-ranking work is bounded; no broader CW-00 orientation measure is approved. Any unsupported aspect is `NOT_ASSESSED`. |
| **Employment/service** | Employment or service pathway potential, distinct from independent/business potential. | **PARTIAL** — B05 compares explicit pathway candidates; it is not an execution, suitability, or personal-preference verdict. |
| **Independent/business (dual potential)** | Independent/business pathway and its comparison with employment/service, including conditional dual potential. | **PARTIAL** — B05 pathway comparison is bounded; missing mode evidence is not unsuitability. |
| **Leadership/authority** | Leadership or authority indications, if supported by an approved evidence contract. | **NOT_ASSESSED** as a separate CW-00 conclusion pending that contract. |
| **Growth** | Career growth or advancement indications. | **NOT_ASSESSED** pending an approved dimension-specific evidence contract. |
| **Stability** | Career continuity or stability indications, separate from promise. | **NOT_ASSESSED** pending an approved dimension-specific evidence contract; it is not a sustainability proxy. |
| **Change** | Career change or transition indications. | **NOT_ASSESSED** pending an approved dimension-specific evidence contract. |
| **Obstacles** | Evidence of Career obstacles or adverse conditions. | **NOT_ASSESSED** as an independent dimension until evidence scope and conflict rules are approved; missing evidence is not an obstacle. |
| **Timing** | Canonical-period candidate windows and their source evidence. | **DEFINED, BOUNDED** — timing guarantee is `NONE`; event-specific claims require their own validation and release approval. |
| **Sustainability** | Continuity/repeatability over time. | **NOT_ASSESSED** until its domain-owned evidence family and validation contract are approved. Never infer it from promise, one event, expression, activation, or D10. |

C11 remains the sole final Career authority; these dimensions are not new final-synthesis authorities. D1 establishes natal promise. D10 is refinement/qualification of an established D1 Career indication only; D10 never establishes a Career mechanism or unsupported natal promise. Confidence and evidence coverage remain distinct from promise strength.

### Wealth

| Analytical dimension | Scope | Current contract status |
|---|---|---|
| **Promise** | D1 Wealth promise across the canonical Wealth evidence model. | **DEFINED** — CW-05 remains the sole final Wealth authority. |
| **Income** | Astrological indication only; never an assertion of actual income. | **NOT_ASSESSED** pending an approved dimension-specific evidence contract. Actual income is C01 financial fact data only. |
| **Accumulation** | Astrological accumulation indication. | **DEFINED** in the CW-05 four-dimension model. Any D2-dependent qualifier remains `UNAVAILABLE`; D2 cannot create or upgrade D1 promise. |
| **Gains** | Astrological gains indication. | **DEFINED** in the CW-05 four-dimension model. Any D2-dependent qualifier remains `UNAVAILABLE`; event-specific timing is not implied. |
| **Fortune** | Astrological fortune indication. | **DEFINED** in the CW-05 four-dimension model; it does not establish a real-world financial fact. |
| **Assets** | Astrological indication only; never an assertion of ownership or value. | **NOT_ASSESSED** pending an approved dimension-specific evidence contract. Actual assets/ownership are C01 financial fact data only. |
| **Speculation** | Astrological propensity indication only. | **DEFINED, BOUNDED** — not actual exposure/history, financial capacity, suitability, a signal, probability, or recommendation. |
| **Risk** | Domain-owned risk evidence and its limitations. | **DEFINED, BOUNDED** — it is not a probability, investment suitability, or a personal financial-risk verdict. |
| **Stability** | Wealth stability or preservation indication. | **NOT_ASSESSED** pending an approved dimension-specific evidence contract. |
| **Timing** | Candidate periods for validated Wealth activation or lifecycle evidence. | **UNVALIDATED for C04-dependent lifecycle timing** — C04 categories remain release-disabled; other source-period labels are not event claims. Timing guarantee is `NONE`. |

CW-05 remains the sole final Wealth authority. D2-dependent dimensions or qualifiers remain `UNAVAILABLE` until the calculation and interpretation gates pass; this does not by itself replace or downgrade a valid D1/CW-05 result. C04-dependent lifecycle timing remains `UNVALIDATED`, with all current categories `releaseEnabled: false`. Financial facts remain in the separate C01 namespace. Chart placements cannot establish actual income, savings, assets, ownership, debt, inheritance receipt, liquidity, net worth, cash flow, actual exposure, trading history, realized gain/loss, or financial capacity. CW-00 authorizes no investment or trading advice.

## 3. Canonical domain ownership and synthesis

Within the domain-driven design (DDD) boundary, domain rules and final synthesis remain owned by their respective domains; product integration is an adapter/orchestration layer, not a second reasoning authority.

1. **Career:** C11 owns the final deterministic Career conclusion. Any future convergence must document the canonical producer, consumers, rule versions, evidence identities, and retained compatibility path.
2. **Wealth:** CW-05 owns the final deterministic Wealth conclusion and four independent dimensions.
3. **Temporal state:** the canonical Dasha engine and `resolveAnalysisTemporalState` own periods and active temporal state. Domain activation is domain-specific; a Wealth result cannot populate a Career Dasha conclusion or vice versa.
4. **Product orchestration:** the canonical product pipeline invokes domain reasoning once and passes precomputed results to downstream projections. Product mapping and UI do not re-interpret domain evidence.
5. **AI:** AI is an optional explanation-only consumer of a canonical snapshot. It cannot create, rewrite, upgrade, downgrade, or feed back into deterministic conclusions, status, confidence, timing, evidence polarity, or financial facts.

Use the existing domain contracts and ownership described in [A01 Release Gates](../../product/period-based-career-wealth/A01-RELEASE-GATES.md), [A02 Canonical Career/Wealth Independence](../../product/period-based-career-wealth/A02-CANONICAL-CAREER-WEALTH-INDEPENDENCE.md), and [Gate 4 Product and AI Integration](../../product/GATE-4-PRODUCT-AI-INTEGRATION.md).

## 4. Deterministic synthesis, evidence, and provenance

All domain synthesis must be deterministic for identical canonical inputs, rule versions, and configuration. It must preserve stable rule IDs, source IDs, evidence occurrence IDs, semantic/root identity, source-period identity, and applicable calculation, interpretation, schema, and contract versions. Root facts and occurrences are distinct: repeated representations of one semantic fact do not become independent evidence merely by having multiple occurrence IDs.

Synthesis must retain the actual supporting, conflicting, rejected, missing, and unavailable evidence paths. It must not invent a relationship, source, confidence value, date, participant role, or root link. An unresolved contradiction remains explicit until an approved deterministic conflict policy resolves it. Domain-specific results remain independently owned.

P2-07B assigns participant roles from structural evidence; it does not calculate mechanisms, process Dasha/D10/transit, or use stereotypes. `CHALLENGING` is a cross-cutting adverse flag, not a primary role. Natural maleficence alone never classifies a participant as `CHALLENGING`; missing evidence never does so either. Adverse-edge semantics remain gated on a frozen P2-06 adverse-edge taxonomy and explicit approval. Do not invent the taxonomy.

P2-07C's mechanism model permits D10 only as refinement evidence, never establishing evidence. A D10 signal cannot independently establish a mechanism or natal Career promise.

## 5. As-of source findings and known open defects

These are source-grounded constraints at the base SHA above, not fixes or approvals:

- [P2-07B](../../career/phase2/P2-07B-PARTICIPANT-ROLES.md) marks participant roles `IMPLEMENTED — VERIFICATION PENDING`; its adverse-edge source is `DEFERRED` pending a frozen P2-06 taxonomy. Its explicit rule is that natural maleficence alone never produces `CHALLENGING`.
- [P2-07C](../../career/phase2/P2-07C-MECHANISM-MODEL.md) marks the mechanism model `IMPLEMENTED — VERIFICATION PENDING` and constrains D10 to refinement.
- `careerDashaPlanetarySynthesis.ts` documents that the legacy synthesis path remains in production pending convergence; the CW-09 path documents a stricter Career-linkage gate. Convergence is not assumed complete.
- `careerDashaActivationRules.ts` retains explicit missing/partial-condition and qualified-aspect guards. These guards are not permission to weaken selected-period insufficiency rules.
- Open defects to carry unchanged into implementation planning:
  - `src/domain/reasoning/dashaHierarchy.ts`: rank fallback can surface `ACTIVATES` from a supportive PD under a non-activating MD (P1).
  - `src/product/analysis/productAnalysisMapper.ts`: a reported P1 says Career/Wealth activation-period fallback can manufacture a Dasha view. At this base SHA, `mapDashaState` reads the canonical temporal-state current hierarchy and returns an empty current view when it is absent; the reported fallback is not present in that function. Treat the P1 label as disputed/stale until an exact repro and scope are recorded; do not reintroduce a fallback.
  - `src/core/analysis/selectedPeriodActivationContext.ts`: a reported P2 PD-context validator gap remains a review item. The current validator checks PD interval shape, containment, selected identity, and membership; document the precise residual gap and a failing case before describing it as unresolved or changing the guard.
  - `hasChallengingRelationship` remains a placeholder that returns false; adverse-edge handling is not implemented by that helper.
  - Career and Wealth reasoning hierarchies retain TODOs for true per-planet Dasha domain synthesis and rich transit target/strength/role modeling.

None of these findings authorizes a code change in this documentation PR.

### Discrepancy-resolution records

These records are unresolved. CW-00 designates the owner and evidence required to resolve them but does not choose which existing status claim is correct. The named responsible owner is an accountable role; the individual assigned to that role must be recorded before the corresponding phase can exit.

#### DREC-01 — Gate-0 fixture approval versus release status

- **Assigned phase / dependency:** Phase 0; prerequisite to treating any calculation capability as release-certified.
- **Responsible owner:** Phase 0 Calculation Validation Owner.
- **Designated source-of-truth document:** [Calculation Validation Matrix](../../release/CALCULATION_VALIDATION_MATRIX.md) for the release-gate decision; [release-policy.json](../../release/release-policy.json) remains the machine-readable policy. The [G0-A parity report](../../career/audit/GATE-0-PARITY-REPORT.md) is evidence to reconcile, not a substituted gate decision.
- **Exact revision to review:** Repository state `6cab11600c1809be86f5db8767b762697ed8bb55`; also review the G0-A report's declared `testedEngineSha` and `reportCommitSha` (`00147443060333a3d2d74acf6e1c95a4e6e6cb63`) and its fixture-set SHA-256 against the exact policy/matrix inventory.
- **Evidence required:** Independently approved fixture manifest and provenance; exact fixture-set hash; source/convention and tolerance approvals; exact-candidate RG-09/RG-10 results and artifacts; a recorded reconciliation explaining the difference between the G0-A report's approval/readiness statements and the matrix/policy blocked claims.
- **Final decision:** `UNRESOLVED` — do not promote calculation or release status based on either record alone.
- **Approval date:** Not recorded.

#### DREC-02 — G07 owner-approval record

- **Assigned phase / dependency:** Phase 1; prerequisite to relying on the claimed G07 owner decision. This does not replace the separate P2-06 adverse-edge taxonomy approval.
- **Responsible owner:** Phase 1 Career Domain Owner.
- **Designated source-of-truth document:** [P2-07D Non-Dusthana Mechanism Decision Request](../../career/phase2/P2-07D-NON-DUSTHANA-MECHANISM-DECISION-REQUEST.md), updated with an auditable decision receipt; the [Gate-1 audit](../../career/audit/GATE-1-POST-GATE-0-ACCEPTANCE-AUDIT.md) is the conflicting status record to reconcile.
- **Exact revision to review:** Repository state `6cab11600c1809be86f5db8767b762697ed8bb55`, including the P2-07D decision register and the Gate-1 audit's 2026-11-22 G07 authorization entry.
- **Evidence required:** Owner identity and authority; signed or otherwise durable approval reference with date and exact scope; the family/evidence-contract decision; confirmation that the decision applies to G07 non-dusthana mechanism qualification and not to P2-06 adverse-edge semantics; separate evidence for G07 production acceptance.
- **Final decision:** `UNRESOLVED` — the audit records authorization, but the decision request still reports none; production G07 acceptance remains separately blocked.
- **Approval date:** Not reconciled. The audit-reported date is 2026-11-22; do not treat it as verified approval until the decision receipt is reconciled.

## 6. Mandatory prohibitions

This CW-00 PR is documentation-only and must not:

- change Gate-0 chart mathematics or Vimshottari calculation;
- change production TypeScript interfaces or runtime logic;
- change release-policy or release-gate behavior.

CW-00 does not authorize future implementation changes. Future implementation PRs may change production code only within their approved phase scope and after its dependencies are met; any calculation or release-policy change requires its separately defined validation and approval. The following behavioral boundaries apply throughout the programme:

- No D2 interpretation activation and no unvalidated Wealth lifecycle category activation.
- No natural-maleficence-only `CHALLENGING` classification and no invented adverse-edge taxonomy.
- No D10-established Career mechanism; no Career sustainability inferred from Career promise.
- No financial facts inferred from placements; no investment or trading instructions.
- No AI-created or AI-altered deterministic conclusion.
- No numerical confidence score or probability percentage without an approved validation contract.
- No weakening of selected-period insufficiency guardrails.
- No predictive-validity claim based on engineering tests alone.

## 7. Mandatory phase sequence

The ordered programme, its explicit dependencies, and exit criteria are defined in [CW-00 Phase Dependency Matrix](CW-00-PHASE-DEPENDENCY-MATRIX.md). Evidence vocabulary and validation/release criteria are defined in [CW-00 Evidence and Confidence Contract](CW-00-EVIDENCE-AND-CONFIDENCE-CONTRACT.md) and [CW-00 Validation and Release Gates](CW-00-VALIDATION-AND-RELEASE-GATES.md).

Phase order governs capability promotion and release certification, not all preparatory work. Independent contract review, test design, and validation setup may proceed in parallel where the matrix permits; no preparation is evidence of an exit criterion.

## 8. Implementation PR evidence requirements

Each implementation PR must:

1. identify its CW work item, contract version, base SHA, candidate SHA, scope, and explicitly excluded scope;
2. name domain, architecture, and validation owners and link recorded decisions;
3. state the canonical producer/consumer and preserve C11, CW-05, temporal, evidence-identity, and AI boundaries;
4. provide typed input/output and missing, insufficient, unavailable, blocked, unassessed, partial, and conflict behavior;
5. add focused tests for positive, negative, missing, insufficient, partial, unavailable, blocked, conflicting, determinism, provenance, and boundary scenarios applicable to the change;
6. report exact commands, exit codes, test counts/skips, build/type-check, exact-SHA CI, and artifact references; clearly separate NOT_RUN from PASS;
7. provide independent reviewed chart/life-event case evidence where predictive validity is claimed, including case selection, expected result and provenance, adjudication, disagreements, limitations, and approval;
8. show no unrelated changes and confirm no blocked capability was enabled;
9. provide rollback/containment behavior and any release-policy changes only through separately authorized release work.

Passing engineering tests does not satisfy item 7.

## 9. Change control and versioning

CW-00 is versioned independently from production schemas and rule catalogues. A documentation change that alters scope, phase dependencies, status semantics, authority, evidence thresholds, or a prohibition requires a new minor contract version and explicit approvals from affected domain owners, architecture, and validation owner. Clarifications that do not alter normative meaning may use a patch version. Every revision records its base SHA, change summary, decision links, approvers, and approval date in the changelog.

No approval is implied by authorship, test results, implementation, a merged PR, or this initial documentation PR. Contract approval does not grant release approval.
