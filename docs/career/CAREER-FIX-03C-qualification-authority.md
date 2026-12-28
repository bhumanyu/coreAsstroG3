# CAREER-FIX-03C — Canonical C8 qualification authority

## Status and scope

- Base: main at `00fd7282210b871e4bfb8003bcf8e22e95bb4165`, following FIX-03B and its review repairs.
- This PR implements the **software authority gate**, not a new astrological methodology. The production registry remains frozen and empty.
- Approval checkpoint: actual natal C7 qualification, positive and negative C8 criteria, resolved identity policy, conflict semantics and direction/strength interpretation are not approved by the 2026-12-23 authority ruling. No real chart is promoted, no rule is added, and no profession, timing or event claims are introduced.
- Source contracts: `specs/P4-06-FIX-02-CANONICAL-C8-QUALIFICATION.md`, `docs/career/phase2/P2-07A-QUALIFICATION.md`, P2-07C, P2-07D, P2-08A and the FIX-03B decision record. P2-07A pattern qualification is not C8 qualification.

## Source audit

| Existing component | Deficiency / boundary | FIX-03C |
| --- | --- | --- |
| C7 mechanism candidate | Has candidate ID and evidence; no resolved qualified ID | Require independent producer-supplied C7 mechanism with QUALIFIED status and exact lineage |
| C7 refinement | Adds context; REFined status is not qualified status | Reject refinement as authority |
| C8 mapping catalogue | Discovery, not approved qualification | Keep mapping rule IDs distinct from qualification rule IDs |
| Canonical builder | Even one registered rule previously had no way to emit QUALIFIED | Explicit evidence-backed qualification resolution after source continuity |
| Canonical validator | Known rule and nonblank mechanism ID could pass without independent proof | Recompute rule, source identity, criteria, direction and strength |
| C8 intelligence | Grouped candidates and diagnostics | Verified success trace is not a blocker; unresolved/failed rows retain diagnostic trace |
| C9, D10, B04, P4, AI and UI | Not sources of C8 qualification | Unchanged; real production remains candidate-only |

## Runtime contract

`CareerExpressionQualificationRuleContract` identifies the approved expression, exact mapped mechanism types, fixed direction and strength, durable authority reference, and a nonempty, unique list of explicitly named support and counter-evidence clearance criteria. The type and structural checks do not assign any astrological meaning to those criteria. No mapping rule ID may double as an authorizing rule.

`CareerExpressionQualificationAuthority` is an optional **internal trusted-producer** parameter to the builder and independent validator. It is not an API payload, persisted user assertion, AI output, or proof that a producer is authorized. A future producer has to be implemented and reviewed under the approved C7/C8 methodology; the current interpreter deliberately does not provide this parameter.

The inventory contains (1) explicit candidate-to-resolved C7 mechanism bindings and (2) a per-expression assessment bound to the registry rule and approval reference. The assessment reports every named criterion as SATISFIED, NOT_SATISFIED or UNRESOLVED, with candidate-scoped upstream evidence references. Missing counter-evidence clearance is never assumed positive. Evidence refs must be present both in the source and in the mapped expression evidence. A passing support assessment must cite established (not refinement-only) evidence. Counter-clearance semantics must be defined by the future approved producer; an absence of challenge is not itself evidence of clearance.

Every declared source must resolve to a QUALIFIED mechanism with distinct nonblank resolved identity, matching pattern/type/pathway, evidence and provenance. The current gate deliberately requires exact evidence/provenance lineage rather than assuming additions or deletions are safe. A resolved ID has one binding in the entire supplied inventory. Duplicate authority rows (including exact duplicates) are rejected; unlike discovery evidence, these are authority assertions, not occurrence counts. No tie-break is authorized. This strict initial contract may need a separately reviewed extension if approved C7 qualification entails different evidence inventories.

If all checks succeed, canonical C8 preserves the existing candidate anchor and uses its producer-supplied resolved mechanism ID; every additional source is independently verified. No composite ID or identityKey is synthesized. Optional identityKey is carried only from the explicit assessment. The rule supplies direction and strength unchanged. Qualification provenance retains authoritative rule IDs, source evidence IDs, participant IDs and source candidate IDs.

| Condition | Builder state / trace |
| --- | --- |
| Failed C8 source continuity | UNRESOLVED; existing continuity diagnostic |
| No registered matching rule | CANDIDATE / C8_QUALIFICATION_RULE_UNAVAILABLE |
| Multiple matching rules | UNRESOLVED / C8_QUALIFICATION_RULE_CONFLICT |
| Invalid matching rule | UNRESOLVED / C8_QUALIFICATION_RULE_INVALID |
| Missing independent source or assessment | UNRESOLVED / C8_QUALIFICATION_AUTHORITY_MISSING |
| Duplicate/conflicting identity or assessment | UNRESOLVED / C8_QUALIFICATION_AUTHORITY_CONFLICT |
| Inconsistent provenance, reference, source or proof | UNRESOLVED / C8_QUALIFICATION_AUTHORITY_INVALID |
| Missing or unresolved criterion | UNRESOLVED / C8_QUALIFICATION_CRITERIA_UNRESOLVED |
| Explicitly unsatisfied criterion(s), none unresolved | CANDIDATE / C8_QUALIFICATION_CRITERIA_NOT_MET |
| All checks pass | QUALIFIED / C8_QUALIFICATION_AUTHORITY_VERIFIED |

Every nonqualified result has UNAVAILABLE direction/strength and empty qualification rule IDs. Direct validation of an unsupported QUALIFIED claim rejects it and reconstructs source-valid CANDIDATE data (or UNRESOLVED on failed continuity) using the existing FIX-03B repair policy. A validator cannot use the row's own trace/provenance as independent authority, and does not promote a submitted candidate. Revalidation of genuinely qualified data requires the same independent authority inventory. A future activation PR must pass that authority through the relevant internal call sites, examine persisted/replayed outputs and downstream semantics; no serialization or public contract expansion is attempted here.

## Methodology approval required before activation

For each proposed expression, document and obtain explicit owner approval of:

1. Exact eligible C7 mechanism type(s), qualification producer, distinct resolved ID provenance and root evidence requirements (including multi-source coverage).
2. Durable source/reference and approved positive criteria; define each criterion in terms of canonical natal facts and explain why it qualifies the expression rather than merely creating a candidate.
3. Explicit negative/counter-evidence criteria, how challenges are adjudicated, and missing/contradictory evidence behavior. Do not infer that missing challenges mean no challenges.
4. Direction (SUPPORTED / CONDITIONAL / NEUTRAL) and strength (STRONG / MODERATE / WEAK) semantics and exact allowed conditions. No arbitrary scores, thresholds, ranking or inferred favorable career outcomes.
5. Conflict policy for multiple applicable rules; until approved, conflicting authorities remain unresolved.
6. Evidence source / stage firewall, identity policy, deterministic implementation, replay/validation path and synthetic positive, negative, composite, counter-evidence and real-chart regression fixtures.

No rule or criterion semantics above are approved merely by merging this infrastructure PR. The synthetic fixture rule and its arbitrary direction/strength are test-only; they must not be copied into the production registry. The producer is intentionally not implemented because the required methodology is not yet authorized. FIX-03C is infrastructure-complete for this contract, **production qualification activation remains open**.

## Owner validation (manual only)

From the repository root, with dependencies installed, run:

```powershell
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/domain/career/careerExpression
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/domain/career/careerTypes.semanticFreeze.test.ts src/domain/career/orchestration
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix02NatalFoundationAcceptance.test.ts src/product/analysis/__tests__/careerFix03bExpressionAcceptance.test.ts
npm.cmd run lint
npm.cmd test
npm.cmd run build
git diff --check origin/main...HEAD
```

Use the existing reference chart locally (no private chart data committed). Compare pre/post candidate IDs, type, source evidence, expression group count, direction/strength and B04/P4 results; expect no new QUALIFIED outputs, no new directional evidence, and no AI or UI behavior change. Verify synthetic qualified rows only exist within the mocked test suite, and that removing independent authority makes the validator reject the row. Owner supplies execution results; implementation author did not execute tests, lint, build or the app.
