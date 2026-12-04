# CW-00 — Career & Wealth Predictive Intelligence Programme Contract

**Contract version:** CW-00 v1.0.0
**Base branch:** `main`
**Exact base SHA:** `85f98642ebef44f6f41c6b45c0273fbb5bc818c4`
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

### Career

Career analytical outputs remain distinct:

- **Promise:** natal structural direction and strength; canonical final conclusion remains C11.
- **Activation:** whether validated Dasha evidence activates an already-established Career promise; activation cannot create natal promise.
- **Sustainability:** continuity or repeatability. This is `NOT_ASSESSED` until a domain-owned evidence family and validation contract exist; it must not be inferred from promise, a single event, expression, or D10.
- **Risk:** traceable adverse, mixed, and non-activation evidence. Missing evidence is not adverse evidence.
- **Timing:** candidate windows may preserve canonical source-period dates, but they are not guarantees. Timing guarantee is `NONE`.

D1 establishes natal promise. D10 is refinement/qualification of an established D1 Career indication only; D10 never establishes a Career mechanism or unsupported natal promise. Confidence and evidence coverage are separate from promise strength and are not an additional Career outcome.

### Wealth

Wealth reasoning keeps four distinct astrological dimensions:

- **Accumulation**
- **Gains**
- **Fortune**
- **Speculation**

Evidence and strength in one dimension do not transfer to another. Natal promise, Dasha activation, transit timing, divisional confirmation, confidence, and completeness remain separate. CW-05 is the sole final Wealth synthesis authority. D2 remains `UNAVAILABLE` in canonical Wealth reasoning until its calculation and interpretation gates pass. C04 lifecycle categories remain `UNVALIDATED` and `releaseEnabled: false`; no event-specific lifecycle candidate is authorized.

Financial facts are a separate C01 namespace. Chart placements cannot establish income, savings, assets, ownership, debt, inheritance receipt, liquidity, net worth, cash flow, actual exposure, trading history, realized gain/loss, or financial capacity. Speculative propensity is not exposure, suitability, a probability, or a recommendation. CW-00 authorizes no investment or trading advice.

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
- The [G0-A parity report](../../career/audit/GATE-0-PARITY-REPORT.md) reports an approved fixture set, while the current [calculation validation matrix](../../release/CALCULATION_VALIDATION_MATRIX.md), [product acceptance matrix](../../product/PRODUCT_COMPLETION_ACCEPTANCE_MATRIX.md), and [release policy](../../release/release-policy.json) retain blocked calculation/reference-parity claims. These records are inconsistent. Phase 0 must reconcile exact-revision evidence and policy; CW-00 does not choose, rewrite, or promote either status.
- The [Gate-1 audit](../../career/audit/GATE-1-POST-GATE-0-ACCEPTANCE-AUDIT.md) records G07 owner authorization on 2026-11-22, while the [P2-07D decision request](../../career/phase2/P2-07D-NON-DUSTHANA-MECHANISM-DECISION-REQUEST.md) still says no owner approval is recorded. Reconcile this record before relying on it. It is not approval of the separate P2-06 adverse-edge taxonomy, and G07 production acceptance remains blocked in the audit.
- `careerDashaPlanetarySynthesis.ts` documents that the legacy synthesis path remains in production pending convergence; the CW-09 path documents a stricter Career-linkage gate. Convergence is not assumed complete.
- `careerDashaActivationRules.ts` retains explicit missing/partial-condition and qualified-aspect guards. These guards are not permission to weaken selected-period insufficiency rules.
- Open defects to carry unchanged into implementation planning:
  - `src/domain/reasoning/dashaHierarchy.ts`: rank fallback can surface `ACTIVATES` from a supportive PD under a non-activating MD (P1).
  - `src/product/analysis/productAnalysisMapper.ts`: a reported P1 says Career/Wealth activation-period fallback can manufacture a Dasha view. At this base SHA, `mapDashaState` reads the canonical temporal-state current hierarchy and returns an empty current view when it is absent; the reported fallback is not present in that function. Treat the P1 label as disputed/stale until an exact repro and scope are recorded; do not reintroduce a fallback.
  - `src/core/analysis/selectedPeriodActivationContext.ts`: a reported P2 PD-context validator gap remains a review item. The current validator checks PD interval shape, containment, selected identity, and membership; document the precise residual gap and a failing case before describing it as unresolved or changing the guard.
  - `hasChallengingRelationship` remains a placeholder that returns false; adverse-edge handling is not implemented by that helper.
  - Career and Wealth reasoning hierarchies retain TODOs for true per-planet Dasha domain synthesis and rich transit target/strength/role modeling.

None of these findings authorizes a code change in this documentation PR.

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
