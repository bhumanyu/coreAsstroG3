# P2-06E — Validation Report

**Taxonomy version:** `1.0.0`  
**Base SHA:** `36700016c85faf64138aba596d3df7cab73acb00`
**Candidate SHA:** PENDING COMMIT — the candidate tree is uncommitted; the base SHA above is not a candidate SHA.
**Owner approval:** NOT RECORDED; proposal-only validation.

## Test matrix

| Area | Verification |
|---|---|
| A — taxonomy coverage | All five graph edge types are present, structural, versioned, and proposed. |
| B — evidence identity | Component encoding is delimiter-safe; duplicate semantic identities deduplicate; output is deterministic and frozen. |
| C — graph resolution | Evidence resolves by exact edge identity; fabricated edge/evidence IDs and unsupported versions are rejected. |
| D — provenance | Missing and mismatched graph provenance are rejected with structured diagnostics. |
| E — direction/reciprocity | Directed adverse candidate must point participant → CORE; intrinsically bidirectional exchange does not need an invented reverse edge. |
| F — membership | Participant must be a graph planet; relationship targets may be planets or houses. ADVERSE candidates require a matching planet CORE node. Explicit adverse construction rejects house targets; implicit construction falls back to structural. |
| G — availability | `UNAVAILABLE`, `UNRESOLVED`, and `NON_ADVERSE` remain distinct. |
| H — approval and negative cases | Proposed adverse rules remain unresolved; owner reference is mandatory; natural maleficence-only input cannot produce `ADVERSE`. |
| I — conflicts and determinism | Conflicting classifications under one identity are unresolved; batch order is stable. |

## Executed validation

- `npx vitest run src/domain/career/careerAdverseRelationships/adverseRelationship.test.ts src/domain/career/careerPattern/careerPatternPredicates.test.ts src/domain/career/careerPattern/dusthanaRelationshipValidation.test.ts src/domain/career/careerPattern/careerPatternNegativeSuite.test.ts src/domain/career/careerPattern/careerPatternProvenance.test.ts src/domain/career/careerParticipantRoles/careerParticipantRoles.test.ts` — **passed**, 6 test files / 243 tests.
- `npx tsc --noEmit` — **passed**.
- `git diff --check` — **passed**.
- GitHub Actions CI run ID — **not available**; the candidate is uncommitted and has not been pushed.
- Candidate commit SHA and CI run ID must be added after the candidate commit is created and CI completes. No commit was created for this task.

## Regression boundaries and limitations

- `hasChallengingRelationship()` remains unchanged and always returns false.
- No production consumer imports or invokes this validator.
- P2-06A–D and P2-07B are regression-tested separately; this module does not
  change their behavior.
- The proposed adverse composite does not encode approved astrological semantics.
- The checked-in composite rule remains `PROPOSED`; a caller-supplied approval cannot override that taxonomy status. No adverse edge can be enabled from this proposal. Owner approval and a sufficiently specified evidence basis remain prerequisites.
- House endpoints remain available for structural validation but cannot become an adverse CORE participant.
- No Career Domain Owner approval, durable receipt, predictive claim, or CW-03
  phase exit is asserted.
