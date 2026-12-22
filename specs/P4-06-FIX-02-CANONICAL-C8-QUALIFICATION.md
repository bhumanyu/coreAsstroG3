# P4-06-FIX-02 — Canonical C8 Qualification Producer Integration

## Status
Implementation ticket for Phase 4 canonical C8 production wiring.

## Problem
The production C8 resolver returns `CareerExpressionAnalysisResult`: expression candidates plus mapping-rule provenance. Phase 4 requires `CareerExpressionCanonicalResult`, whose qualification contract distinguishes `QUALIFIED`, `CANDIDATE`, `UNRESOLVED`, and `NOT_APPLICABLE` and permits directional evidence only for qualified expressions.

The mechanism-to-expression catalogue `CAREER_EXPRESSION_RULES` is not qualification authority. It may create candidates but must never promote them to `QUALIFIED`.

## Frozen rules
1. Qualification authority exists only when the rule ID is present in `CAREER_EXPRESSION_QUALIFICATION_RULES`.
2. Each qualification catalogue entry records `authorityReference`.
3. An empty qualification catalogue is valid production output. In that state resolved expressions remain `CANDIDATE`.
4. `QUALIFIED` requires a registered rule, resolved source mechanism(s), source evidence continuity, non-empty qualification rule IDs, and non-`UNAVAILABLE` direction and strength.
5. `CANDIDATE`, `UNRESOLVED`, and `NOT_APPLICABLE` have empty qualification rule IDs and `UNAVAILABLE` direction/strength.
6. Missing/invalid required source identities produce `UNRESOLVED`, never a negative career conclusion.
7. Validator repair reconstructs a fresh candidate/unresolved value. It must not flip only `qualificationStatus` while retaining stale rule IDs or directional fields.
8. The producer is additive. Existing legacy C8 adapter, C9 calculation, C10 calculation, C11 authority, profession ranking, UI, and AI behavior are not rewritten by this ticket.
9. Producer exceptions fail closed: Phase 4 receives `canonicalC8: null` plus `P4_CANONICAL_SOURCE_INVALID`; C11 remains unchanged.
10. No unsafe cast may relabel `CareerExpressionAnalysisResult` as `CareerExpressionCanonicalResult`.

## Rule audit
Repository audit found no production qualification-rule catalogue and no source that authorizes the existing C8 mapping rules as qualification rules. The canonical C8 contract and `docs/PR-3A-C9-contract-inventory.md` explicitly distinguish mapping provenance from authorizing qualification rules.

Therefore this PR intentionally ships:

```ts
CAREER_EXPRESSION_QUALIFICATION_RULES = Object.freeze({})
```

Candidate-only canonical output is correct until separately approved qualification rules are added with durable source authority.

## Production flow
```
C7 mechanism candidates
  -> existing defaultCareerExpressionResolver
  -> CareerExpressionAnalysisResult (legacy candidate analysis)
  -> buildCareerExpressionCanonicalResult
  -> validateCareerExpressionCanonicalResult
  -> CareerExpressionCanonicalResult
  -> Phase 4 canonicalC8
```

The legacy adapter continues to consume the original resolver output for existing C9/C10/C11 behavior.

## C9 follow-up
`CareerDashaIntegrationInputExtended.mechanismAwareInput.canonicalExpression` / the dormant canonical-expression channel can consume the new canonical C8 result. This PR **defers wiring canonical C8 into C9** to a follow-up so FIX-02 does not alter C9 activation semantics while repairing the Phase 4 producer boundary.

## Interpreter cleanup
- Rename the misleading `canonicalMechanismExpressionResult` alias to `legacyMechanismExpressionResult`.
- Correct the PBA-07 comment so it no longer describes legacy resolver output as canonical C8.
- Build canonical C8 once from the legacy analysis plus C7 candidates.
- Preserve the canonical C8 result in internal canonical-artifact fields.
- Pass it to Phase 4.
- On producer failure, preserve legacy reasoning and C11 and expose a typed Phase 4 source diagnostic.

## Validator downgrade
Invalid `QUALIFIED` records are rebuilt from the base expression identity/provenance as `CANDIDATE` when source continuity is valid, otherwise `UNRESOLVED`. Rebuilt records always contain:
- empty qualification `ruleIds`
- `UNAVAILABLE` direction
- `UNAVAILABLE` strength
- preserved expression identity, mapping evidence, pathway and provenance
- deterministic diagnostic trace

## Acceptance matrix
C8Q-001–025 cover registered-rule qualification, mapping-only candidate output, missing/invalid sources, conflict/unknown-rule handling, frozen matrix validation, provenance, duplicate identity/evidence behavior, composite candidates, determinism and immutability.

C8I-001–012 cover production invocation, single execution, Phase 4 handoff, candidate-vs-unavailable distinction, preservation of legacy C8/C9/C10/C11 behavior, fail-closed producer handling, claim eligibility and unchanged evidence accounting.

## Required validation
```
npx vitest run src/domain/career/careerExpression
npx vitest run src/domain/career/careerInterpretation
npx vitest run src/domain/career
npx tsc --noEmit
npm run lint
```

Report exact test counts and CI status. Do not regenerate unrelated snapshots.
