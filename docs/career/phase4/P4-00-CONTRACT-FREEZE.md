# Phase 4 — P4-1.0 contract freeze (audit in progress)

Scope: P4-00 through P4-06; P4-07 UI/AI deferred. Follow PLAYBOOK.md and the repository-local coreastrog3-project-expert skill. The supplied P4-1.0 specification governs the implementation.

## Verified dependencies on main
- Phase 3 merge e755823c333c8b0ae51d86bb41b1132a5e317e3b and corrective commit 7aaa90e697fa1c06f07cfcc7e6c777c99c7c9581 are ancestors of main.
- src/domain/reasoning/evidenceAccountingTypes.ts owns CanonicalEvidenceAccounting and EvidenceClassificationConflict. Reuse existing accounting; no regrouping, scoring or deduplication.
- careerFinalSynthesis/careerC11EvidenceIntegrity.ts resolves semantic identities, not occurrence IDs. Preserve both namespaces.
- careerExpression/careerExpressionTypes.ts exports CareerExpressionCanonicalResult. Preserve qualification and coverage independently.
- careerDasha/careerDashaCanonicalTypes.ts exports CareerDashaCanonicalAnalysis. Preserve semanticStatus, resolutionStatus, and MD/AD/PD assessment completeness (FULL/PARTIAL/UNAVAILABLE) independently.
- careerD10/careerD10CanonicalTypes.ts exports CareerD10CanonicalAnalysis. Availability has two states, but d10Effect distinguishes INSUFFICIENT_DATA and UNAVAILABLE; do not collapse these. WEAKENS is an effect, MODIFIES a relationship.
- careerFinalSynthesis/careerFinalSynthesisTypes.ts exports CareerFinalSynthesisResult. Only final canonical C11 is authoritative. currentPressure is the existing transit pressure source, also projected into CareerConclusionData.
- CareerDomainInterpreterV2.ts builds final canonicalC11Result after mapped evidence; the new result must be an additive sibling in CareerConclusionData, never feedback to C11.

## Frozen ownership
Natal promise, final status/direction/strength, confidence and timing are read-only canonical values. D10 qualifies execution only. C8 candidates cannot be promoted. C9 hierarchy is not recomputed. Missing evidence is not negative evidence. Transit is current context only. No legacy synthesis reads, UI/AI changes or changes to existing C4–C11/B01–B06 semantics. Engine stamps P4-INTERPRETATION-V1; caller does not supply a version. Claims must resolve canonical evidence references, except canonical C11 conclusion-level claims explicitly permitted by the specification. Deterministic narrative uses approved claims only.

## Delivery and validation
P4-00 contract and audit; P4-01 context/availability; P4-02 relationships; P4-03 claims; P4-04 limitations; P4-05 narrative; P4-06 validation, integration and eight golden scenarios. P4-00 is not complete until remaining producer/consumer and evidence handoff audit is recorded.
Run npm ci, npm run lint, focused Vitest suites, and npm test. Tests have not been executed in this session; local execution is required. Phase 3 acceptance notes document a pre-existing C9 snapshot discrepancy; do not regenerate unrelated snapshots.
