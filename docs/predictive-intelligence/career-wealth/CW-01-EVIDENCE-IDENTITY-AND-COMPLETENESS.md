# CW-01 — Evidence Identity and Completeness

**Document-set version:** CW-01 v0.2.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision state:** PROPOSED; identity/completeness decisions remain pending
**Base SHA:** `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`
**Candidate SHA:** PENDING — implementation is uncommitted
**Prepared:** 2026-12-05

This document defines proposed identity boundaries and assessment states for owner review. The names below are contract vocabulary; implementation status and validation evidence are recorded in §4 and the CW-01B report.

## 1. Four distinct identities

| Identity | Meaning | Required handling |
|---|---|---|
| **Canonical period identity** | The actual MD/AD/PD node and interval from the canonical engine/report. | Preserve level, planet, start, end, and parent-child relation where supplied. Never recalculate dates or invent an ID. |
| **Semantic evidence identity** | The identity of one semantic fact within one domain/period assessment. | Carry an `identityKey` whose source and construction are approved; same semantic fact may have multiple occurrences. |
| **Source occurrence identity** | A particular source record occurrence that supports the semantic fact. | Preserve actual `sourceIds`; distinct occurrences remain distinct. A generated semantic key is not a source occurrence ID. |
| **Rule identity/version** | The actual producer rule and rule/source version that supports the assertion. | Preserve actual `ruleIds` and `sourceVersion`; generated strings, labels, or identity keys are not rule IDs. |

Domain identity is an additional namespace boundary: every evidence reference is `CAREER` or `WEALTH`. Cross-domain reuse is prohibited.

## 2. Canonical period reference

The conceptual `CanonicalDashaPeriodReference` carries:

| Field | Contract |
|---|---|
| `level` | Canonical `MD`, `AD`, or `PD`; must match the source node. |
| `planet` | Actual canonical Dasha lord; do not infer it from labels or other periods. |
| `start`, `end` | Exact source interval strings; preserve unchanged. |
| `sourcePeriodId` | Pass through the canonical producer `periodId` (`DASHA:V1`) verbatim when the upstream node supplies it. Never fabricate one. The ID is period-local to a single chart calculation and must be scoped by a stable chart/analysis identity before cross-run correlation. |
| `parentSourcePeriodId` | Pass through the canonical producer `parentPeriodId` when supplied and validated against the canonical parent node. Never synthesize one. |

Canonical Dasha interpretation nodes now expose `periodId` (MD/AD/PD) and `parentPeriodId` (AD/PD) minted by the Vimshottari producer under the `DASHA:V1` contract. `periodId` identifies the canonical (unclipped) period, not the emitted clipped interval, and is period-local — it is not globally unique across charts. The product layer's encoded selected-period identifier (`pba-period:...` / legacy `v2|VIMSHOTTARI|...` resolver IDs) is a selection key, not a source period ID, evidence ID, or rule ID. Sookshma/Prana periods carry no canonical identity and must not be treated as canonical period nodes.

### 2.1 Explicit report identity state and centralized validation

`DashaInterpretationReport` resolves to an explicit `DashaReportIdentityState` (`'CANONICAL' | 'LEGACY' | 'INVALID'`) via the single full-tree validator `validateDashaReportPeriodIdentity` (`src/engine/dashaInterpretation/dashaReportIdentity.ts`), which delegates to `assessDashaPeriodIdentityScopes` (`src/engine/dasha/dashaPeriodIdentity.ts`). The validator walks every MD/AD/PD node in `mahadashas` and each `current`/`activePeriods` projection as separate consistency scopes, re-collects identity diagnostics from emitted nodes, and unions producer-reported `periodIdDiagnostics` verbatim. `CANONICAL` requires every node to carry a valid `periodId` with resolving AD/PD `parentPeriodId` chains; `LEGACY` means no node carries canonical identity (legacy reports remain resolvable through legacy IDs); `INVALID` means identity is present but inconsistent or the hierarchy is unexpectedly incomplete. The state is computed from the nodes — it is never inferred from absent `periodIdDiagnostics`. Identity state is separate from report completeness: the validation result also carries `reportCompleteness` (`'COMPLETE' | 'INCOMPLETE'`), so an empty or structurally incomplete report never resolves as a valid `LEGACY` selection context even though its identity state may be `LEGACY`.

A report may declare `periodIdentityScope: 'PARTIAL'` for a deliberately partial hierarchy; this distinguishes an intended subset from a malformed report (e.g. MD/AD present, PD unexpectedly absent) without relaxing identity validation. For `PARTIAL`, completeness walks every emitted node at every depth and requires each present child array to contain only object nodes — it does not check only the top-level MDs. Completeness means "structure present", not "field-valid": it asserts nodes exist, not that their fields pass identity or interval validation. `'PARTIAL'` is a producer trust declaration — only producer code may set it; consumers and hand-built/foreign reports must not use it to bypass validation. The gate is now **enforced** at every canonical boundary — `resolveFutureDasha`, `resolveSelectedMdAdPeriod`/`listSelectableMdAdPeriods`, and the Wealth per-planet Dasha adapter — not merely computed: `INVALID` identity is rejected with the identity diagnostic, `INCOMPLETE` reports are rejected with the distinct incomplete diagnostic (`DASHA_REPORT_INCOMPLETE` at the selection boundary, `DASHA_HIERARCHY_INCOMPLETE` for future-Dasha resolution, `WEALTH_DASHA_REPORT_INCOMPLETE` at the Wealth adapter), `CANONICAL`+`COMPLETE` resolves directly, and `LEGACY`+`COMPLETE` remains resolvable through legacy IDs during migration. A producer-side partial marker remains an open hardening item.

### 2.2 Wealth domain provenance guard

`WealthDashaCanonicalPeriod.periodId`, `WealthDashaRuleExecution.periodId`, and `WealthDashaEvidenceRecord.periodId`/`timing.periodId` are typed as the branded `CanonicalDashaPeriodId` (DASHA:V1 only) and re-checked at runtime by `isCanonicalDashaPeriodId` inside the evaluator. Legacy resolver IDs are never accepted as evidence provenance. The Wealth adapter emits canonical periods only for `CANONICAL` reports (including declared-partial consistent reports) whose `reportCompleteness` is `COMPLETE`; `INCOMPLETE` reports emit nothing and surface `WEALTH_DASHA_REPORT_INCOMPLETE` so no assessments are produced. `INVALID` reports surface `WEALTH_DASHA_INCOMPLETE_HIERARCHY` or `WEALTH_DASHA_PERIOD_IDENTITY_INVALID` via `WealthThemeInterpretationMetadata.dashaPeriodIdentityDiagnostics`, and declared partial emissions are marked `WEALTH_DASHA_PARTIAL_HIERARCHY_DECLARED`.

### 2.3 Career report-verdict propagation

Current-path C9 resolves the Dasha report once and runs `validateDashaReportPeriodIdentity` before attempting to build the activation context. The exact `DashaReportIdentityValidation` result—including identity `state`, independent `reportCompleteness`, and diagnostics—is attached as `CareerDashaCanonicalAnalysis.reportIdentityValidation`, even when the analysis is unavailable because no active timing exists. This report-wide verdict is distinct from the selected-period path's `periodIdentityState`, which validates only the selected nodes (`CANONICAL`, `LEGACY`, or `INVALID`). Selected-period analyses do not fabricate or attach a full-report verdict.

Each current or selected MD/AD/PD period also carries its own `CareerDashaPeriodAssessment`. This per-level evidence-source assessment is independent from report identity state, selected-node identity state, and aggregate hierarchy resolution status; none substitutes for another.

### 2.4 Selected-period identity and assessment boundary

The selected-period path validates only the supplied MD→AD(/PD) nodes and uses the same canonical analysis assembler as the current path. Its behavior is covered by the PR-4 selected-path identity, optional-PD, assessment, and isolation matrices:

1. `selectedPeriodId` is the PBA selection key. It is passed through unchanged on the selected activation result and is never used as a canonical `periodId`, `parentPeriodId`, source occurrence ID, or rule ID.
2. A selected MD ID must be a valid `DASHA:V1` MD ID matching the node's planet and interval and must not carry a parent. An AD ID must match its node and reference that exact MD ID; a supplied PD ID must match its node and reference that exact AD ID.
3. Selected identity resolves to `CANONICAL`, `LEGACY`, or `INVALID` from the selected nodes. A wholly identity-free MD/AD chain is `LEGACY` and receives no synthetic IDs. Partial identity (including canonical MD with legacy AD), malformed IDs, wrong embedded level/planet/interval, an MD parent, or a mismatched AD/PD parent is `INVALID`; no canonical IDs are emitted for that invalid chain.
4. PD is optional for MD/AD selection. A fully valid MD/AD chain remains `CANONICAL` without a PD node. When a PD node is supplied, its identity is preserved only when its ID and AD parent validate; partial or inconsistent PD identity makes the selected chain `INVALID`.
5. MD, AD, and PD assessments are each computed from that level's activation, condition assessment, diagnostic trace, and linkage assessment. No level inherits another level's completeness or assessment.
6. Selected analyses expose `periodIdentityState`, not `reportIdentityValidation`. They use selected nodes and do not fall back to `current`/`activePeriods` or attach the current-path report's verdict.
7. Expression rows refer to C9 canonical evidence IDs (`canonicalDashaAnalysis.evidence[].id`) for their level, never period IDs or the PBA selection key. `selectedDashaInterpretation` continues to expose its existing MD/AD node references; no original PD-node field is added because no consumer contract requires it.

## 3. Dasha evidence reference

The conceptual `DashaEvidenceReference` carries:

| Field | Contract |
|---|---|
| `identityKey` | Approved semantic identity only; not an occurrence ID. |
| `sourceIds` | Actual producer/source occurrence IDs; preserve all distinct occurrences. |
| `ruleIds` | Actual source rule IDs; no generated C9 strings or display labels. |
| `sourceVersion` | Actual producer/rule catalogue revision when supplied. Missing version remains visible. |
| `domain` | Exactly one of `CAREER` or `WEALTH`. |

Any necessary missing-field diagnostic must name the missing provenance component. Evidence that lacks rule or source provenance cannot be silently upgraded to complete or assigned a guessed value.

## 4. Career C9 identity implementation and limitations

Career C9 preserves validated producer `periodId` and `parentPeriodId` values on canonical evidence. A canonical evidence `identityKey` contains the exact period ID; evidence without period identity uses the explicit `PERIOD:UNSCOPED` component. Thus evidence from distinct canonical periods cannot deduplicate, while same-period semantic evidence can merge. Canonical IDs are accepted only when they pass the branded ID validator, match the evidence level, and satisfy the MD-parent absence / AD-to-MD / PD-to-AD chain checks. A supplied but invalid identity is emitted as `UNSCOPED` with `CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID`; it is not silently treated as a valid canonical period. The merge boundary rejects entries whose key, level, scope, period/parent IDs, planet, or role differ before provenance unions occur. The output preserves existing provenance projections and role/category merge invariants.

Historically C5 relevance and C6 condition evidence IDs were absent. On CW-01C audited main, optional C5 evidence-occurrence and qualified-aspect IDs and C6 environmental aspect-source trace IDs can be supplied; C9 passes those recorded refs through, with empty arrays where absent. Other C5/C6 families still lack general per-fact source/rule IDs or complete producer coverage. C9 activation evidence still uses generated output keys in legacy `activationRuleIds`; these are not authoritative rules. No missing producer identity may be fabricated. This scoped C7 repair does not fix those remaining gaps. The occurrence `id` is derived from `identityKey` plus effect and is not a source occurrence ID.

The existing natal-root resolver also parses identity-key strings and legacy participant slots. That bridge is a known limitation; CW-01 MUST NOT extend it as a new evidence inference rule. C8 expression occurrence IDs may be preserved where actually supplied. No other absent C5/C6 source identity is to be fabricated.

## 5. Completeness and effect are separate

Proposed assessment-completeness vocabulary:

- `FULL`: all required evidence families for the approved role/level were available and evaluated.
- `PARTIAL`: an assessment ran, but one or more required families were incomplete or degraded; preserve which evidence was usable and which was not.
- `UNAVAILABLE`: the assessment could not be performed because a required producer/capability did not provide evaluable evidence.

These are not effect values. A `FULL` assessment can resolve to any approved `TimingActivationEffect`, including `DOES_NOT_ACTIVATE` or `CHALLENGES`. Missing assessment is not a completed neutral result. The current effect vocabulary remains unchanged. Career's `activationEligibility` remains `DIRECT | CONDITIONAL_ASPECT | NONE`; it does not replace completeness.

Career C9 now records per-level completeness separately for relevance, condition, expression, and linkage. Relevance is `FULL` only when all five C5 families (lordship, occupancy, qualified aspect, yoga, and natural karaka) are explicitly `ASSESSED`; missing/unavailable coverage fails closed, while partial or inconsistent family coverage is `PARTIAL`. Condition maps from that level's `conditionAssessment`; expression maps from that level's diagnostic-trace status (`EXECUTED`→`FULL`, `PARTIAL`→`PARTIAL`, and failed/unavailable/missing→`UNAVAILABLE`); linkage maps from that level's linkage `assessmentState`. The period is `FULL` only when every source is `FULL`, `UNAVAILABLE` only when every source is `UNAVAILABLE`, and otherwise `PARTIAL`. This projection never infers completeness from effect, direction, strength, or evidence count.

Preserve the existing C6 completeness rule: a complete producer that resolves to an empty set is resolved-empty, not missing. Conversely, absent or unavailable producer output is not an empty, fully assessed set. C6's current completeness semantics and CW-05D Career-only qualified-aspect policy remain intact.

## 6. CW-00 state semantics

| State | Use |
|---|---|
| `MISSING` | A required source/period was absent. Identify it; do not infer a negative or neutral finding. |
| `INSUFFICIENT_DATA` | Some input exists but fails approved identity, completeness, quality, or eligibility criteria. Preserve usable evidence and reason. |
| `UNAVAILABLE` | A producer/capability cannot provide an evaluable result, including intentionally unavailable D2. Do not replace with zero or neutral. |
| `BLOCKED` | Evaluation/activation is gated by pending approval, validation, or dependency. This is not a chart-level adverse result. |
| `NOT_ASSESSED` | No approved rule/role assessed the question. Make no conclusion. |

`NOT_LINKED` is not a substitute for any of the states above. It is permissible only after a complete, available, approved linkage assessment has been performed and no qualifying domain link is found. `PARTIAL`, `UNRESOLVED`, `CONFLICTING`, and `NEUTRAL` may be used only as defined by an approved domain contract.

Never collapse:

- missing → not linked;
- unavailable → zero or neutral;
- blocked → adverse;
- not assessed → insufficient data;
- repeated occurrences → independent evidence;
- same semantic identity → same occurrence;
- one domain's evidence → another domain's evidence.

## 7. Conflict, determinism, and confidence

- Preserve all materially contradictory evidence and its source/rule references. Without an approved deterministic conflict rule, report unresolved/conflicting assessment and do not manufacture an activation effect.
- Deduplicate semantic facts only by approved semantic identity. Do not discard distinct source occurrences.
- Results must be deterministic and immutable; period and evidence ordering must be specified by the approved producer contract.
- No numeric confidence is introduced. The proposed `ConfidenceAssessmentState` is exactly `NOT_ASSESSED | BLOCKED` until an approved confidence contract exists. Existing numeric legacy confidence is non-authoritative and must not be copied into this contract.

The seven identity/completeness decisions and approval receipts are tracked in the [Decision Record](CW-01-DECISION-RECORD.md); validation is in the [CW-01B Validation Report](CW-01B-VALIDATION-REPORT.md).

## 8. Relationship, refinement, and resolution provenance

The MD/AD relationship is a distinct source assessment, not an activation effect. Preserve its `positionalClass`, directional and reciprocal house numbers, `reciprocalAdverse` (`null` means not determined; `false` means assessed and not adverse), completeness, `appliedRuleIds`, actual `sourceEvidenceIds`, and diagnostics. Do not infer the relationship from MD/AD effects. See the [Relationship Assessment Contract](CW-01-RELATIONSHIP-ASSESSMENT-CONTRACT.md).

`TimingHierarchyResult` retains original MD, AD, and PD evidence IDs and adds:

- nullable `finalEffect`;
- `resolutionStatus`, including distinct `UNKNOWN`, `NOT_ASSESSED`, `INSUFFICIENT_DATA`, `UNAVAILABLE`, and `BLOCKED` states;
- `governingLevel: 'MD'` and evidence-source `dominantLevel`;
- `relationshipAssessment`, when supplied;
- `concurrentChallenge`, when the MD challenge remains alongside bounded AD activation;
- ordered `subordinateRefinements` for both AD and PD, each referencing only its original level's actual evidence IDs.

An unapproved combination has `finalEffect: null`, `resolutionStatus: NOT_ASSESSED`, and still preserves all input evidence. `UNKNOWN` MD maps to `resolutionStatus: UNKNOWN` and null effect; `INSUFFICIENT_DATA` MD maps to `INSUFFICIENT_DATA` and null effect. Do not place resolution states in `TimingActivationEffect`.

No evidence ID is manufactured for relationship positions. Where the upstream position producer provides no occurrence IDs, retain an empty `sourceEvidenceIds` list and the explicit missing-provenance diagnostic. A compatibility baseline is not a rule approval and cannot be emitted as a resolved final effect.

## CW-01C — exact-main source occurrence and per-level audit

**Audited main:** `69fad4f22297841940d9192eb9df13582f2dcbaa` (PR #218 merged). **Methodology/approval:** DR-08 unchanged; DR-05 and DR-06 remain PROPOSED. This is a bounded provenance hardening, not approval of a new linkage rule, effect or identity convention.

### Pre-change audit

| Boundary | Actual source and finding |
|---|---|
| C4 producer | `careerStructuralReasoning.ts::resolveCareerStructuralReasoning` deduplicates relationship semantics using the existing structural policy, then calls `createStructuralEvidence`. The producer assigns `CareerStructuralEvidence.id = CAREER_STRUCTURAL:<semanticKey>`. This is a real recorded C4 output occurrence identifier (content-derived and scoped to that producer/run), not a globally unique chart ID nor an original engine aspect ID. C4 owns its generation; no new C4 rules or dedup changes. |
| C4 → C7 | `careerNatalConvergence.ts::buildCareerNatalAnalysis` invokes `careerLordRelationshipIntegration.ts::buildCareerLordRelationships`, mapping each structural record to {relationship, sourceOccurrenceId: evidence.id}. `careerLordRelationshipSemantics.ts::interpretCareerLordRelationships` passes that field to `interpretCareerLordRelationship`; no reconstruction. C7's separate `occurrenceId` is a generated content key, not the C4 occurrence. Duplicate source IDs are stripped from every colliding row; the existing identityDiagnostic remains. Distinct source IDs with identical content survive even if generated content keys collide. Gaps: equal semantic sort keys retained input order; blank/NOT_RECORDED was copied as a source field before validation. |
| C7 → linkage | `careerDashaLinkage.ts::addC7Candidates` passes `relationship.sourceOccurrenceId` directly to `evidenceFor`; missing IDs are omitted and family unavailable. Existing C7 source field is genuine upstream occurrence provenance, no second field required. Gaps: direct C7 inputs with repeated recorded IDs bypassed producer quarantine (convergence diagnostic only); producer identityDiagnostic was added before matching the active planet, leaking to unrelated periods. Generated C7 content-key collision with distinct valid source IDs could falsely emit a *source* duplicate diagnostic. |
| Producer namespaces | Convergence checks C4/C5/C6/C7/C8 separately; shared C4 ID reappearing in C7 is a legitimate projection, not a duplicate within either namespace. Duplicate C7 source references must be checked within the whole C7 collection before selecting a period's matching rows (including conflicts spanning different planets), not across other producers or across period projections. |
| Per-level activation | `careerDashaActivation.ts::resolveCareerDashaActivation` finds each lord context and invokes resolveLevel separately; evidence arrays and upstream C5/C6/C8 refs built from that context only. C7 linkage is metadata, not activation evidence. `careerDashaIntegration.ts::buildCanonicalEvidence` and period projection match level; `assessCareerDashaPeriod` reads that level's trace, condition and linkage evidence coverage. C5/C6 missing IDs stay missing where not supplied; generated activation keys still appear in legacy activationRuleIds and natal root parsing remains a known migration gap from CW-01A. No new generated IDs, no claim of repaired C5/C6 or approved rule provenance; broader legacy rule-key/root migration is outside this C7 hardening and requires compatibility review. |

Four namespaces remain distinct: validated engine DASHA:V1 period/parent IDs; semantic identities (including generated C7/C9 content keys); actual producer-scoped source occurrence IDs; actual rule IDs/version. C9 output IDs and PBA selection keys are neither source-occurrence nor rule IDs. A consumer must not reconstruct a source from these fields. Explicit C7 source references are read from the producer field only; no string parsing or cross-producer ID substitution. C7 is CONTEXT_ONLY, has no approved rule IDs and never independently establishes LINKED. A shared lord legitimately projects the same natal occurrence into multiple level assessments without multiple independent natal votes.

### Required bounded corrections identified by the audit

1. Normalize absent/sentinel C7 source identity to absence; preserve valid supplied source IDs verbatim. Deterministic C7 source ordering uses existing semantic key then source occurrence identity (tie-break only), not new interpretation logic.
2. Quarantine every repeated recorded C7 source ID at the linkage boundary, with existing duplicate and unavailable diagnostics, retain all diagnostic rows with no accepted duplicate ID. A generated key collision does not invalidate distinct recorded source IDs. Emit period diagnostics only for relevant participants; a producer collision across participants affects those participants, not unrelated periods. No C5 family coverage or approved linkage rule changes.
3. Prove distinct period assessments and C7 identity namespaces with producer, linkage and canonical integration regression fixtures; unchanged C9 effect, C11/CW-05 authority, DR-08 matrix and Wealth behavior. The current C9 rule-key limitation remains disclosed; this work does not migrate consumers or claim release certification.

### CW-01C implementation record (bounded hardening)

- `interpretCareerLordRelationship` now omits missing, blank or NOT_RECORDED source IDs; valid source strings are copied unchanged (not trimmed or re-keyed). Existing semantic-key order is primary; equal-key records order by exact source-ID codepoint order and then the relationship's original fields solely for deterministic presentation of retained diagnostic rows. For the existing MIXED supporting/challenging fixture, CHALLENGING sorts before SUPPORTING rather than following input order. Both original IDs and semantic findings remain unchanged.
- `addC7Candidates` and `convergenceDiagnosticsForPeriod` validate repeated recorded IDs in the entire C7 namespace, then attribute diagnostics only to matching participants. Raw duplicate C7 input produces the existing duplicate and unavailable linkage diagnostics, no usable source ID on any colliding row, unavailable C7 family coverage, and retained context rows. No first/last winner. A generated C7 content-key collision is not a duplicate source occurrence when its distinct source IDs remain present. The legacy producer marker conflates generated/source collisions when no source ID survives; retain its diagnostic conservatively with unavailable identity rather than guessing which source existed.
- Per-level tests change missing or duplicate source provenance in MD, AD or PD alone while asserting unchanged sibling assessments, C5 coverage, canonical activation evidence and hierarchy verdict. Shared natal IDs may legitimately repeat in different period projections. Exact source IDs are not inferred from semantic/period/output/selection keys; actual C7 rule IDs remain empty in the unapproved catalogue. Existing selected-period guards and C4/C5 mismatch and C6 completeness semantics remain intact.
- C7 remains context-only, not a source of new activation, scoring or natal promise. No source ID is invented. C4's existing content-derived source record IDs, source-relative identity limitations, legacy `activationRuleIds` generated keys, parsed natal roots and incomplete C5/C6 provenance remain explicitly outside this scoped repair. `dashaRelationshipAssessment.ts`, hierarchy resolver, C11 and Wealth production are unchanged.
