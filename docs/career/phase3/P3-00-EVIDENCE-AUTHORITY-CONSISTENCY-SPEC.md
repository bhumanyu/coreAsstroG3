# Phase 3 — Evidence authority and consistency

Base is merged main at `a3ef4fe9f72d93af35dbecaec20acf7139955ace` in bhumanyu/coreAsstroG3. Work on `feat/phase3-evidence-authority-consistency` in the order below. Follow the repository expert skill, knowledge documents and PLAYBOOK.md. Commit this specification before changing application code.

## Frozen rules

Keep one deduplication engine and one synthesis engine. Natal promise retains authority over D10. Missing evidence carries no negative meaning. Distinguish occurrence IDs from identity IDs. Never substitute legacy synthesis for C11. Keep deterministic, frozen outputs and existing canonical production boundaries. Avoid unrelated changes.

## Ordered work and verification

1. **P3-09** addresses the highest-risk authority issue independently. Verify the source of summary.status in buildDomainSummary before changes. In productAnalysisMapper.ts take career status, promise strength and confidence exclusively from canonicalFinalSynthesis.finalStatus, natalStrength and confidence. In lifeAnalysisMapper.ts use canonicalCareerFinalSynthesis for the statement and dashaEffect. Missing C11 means unavailable. Separate diagnostic trace from readable presentation. Cover legacy contradiction and missing C11 in a five-case regression set.
2. **P3-01** defines CanonicalEvidenceAccounting in src/domain/reasoning/evidenceAccountingTypes.ts. Produce it from canonical data in deduplicateEvidence.ts and canonicalCareerEvidenceMapper.ts. Keep accounting out of UI logic.
3. **P3-02** pins deduplicateReasoningEvidence occurrenceCount equality with sourceIds.length, cross-layer occurrences, conflicting direction and strength under one identity, and permutation determinism. Retain source ID rejection and occurrences.
4. **P3-03** exposes EvidenceClassificationConflict records where supported. Audit mergeEvidenceDirection callers and preserve merge semantics.
5. **P3-04** audits careerPlanetaryCondition.ts, astroEngine.ts and yogaModifiers.ts for double counting. Combustion modifies a planetary fact and must not generate independent evidence.
6. **P3-05** traces WEAKENS qualification versus MODIFIES relationship through careerD10Integration.ts, canonicalCareerEvidenceMapper.ts, careerFinalSynthesisIntegration.ts and product consumers. Target eight regression cases.
7. **P3-06** validates qualification data at the typed boundary using authoritative enum contracts. Distinguish VALID, MISSING, MALFORMED and UNAVAILABLE in diagnostics.
8. **P3-07** adds CareerC11EvidenceIntegrity tracking referenced and resolved identities, unresolved, duplicate and malformed IDs. Derive evidence completeness from resolvable references.
9. **P3-08** tests existing canonical synthesis against natal support with D10 challenge, natal challenge with D10 support, missing Dasha, contradictory evidence and incomplete provenance. Preserve natal authority.
10. **P3-10** extends src/domain/career/__tests__/golden/ with supplied scenarios only. Require semantic justification for each snapshot change. Preserve unrelated failures visibly.

## Specification gaps

The original eight D10 cases, full five UI cases, seventeen golden scenarios and PR-1 through PR-10 grouping were not supplied. Additional contract-derived regression examples are proposals only. No proposed test establishes an approved acceptance matrix. Leave unspecified golden scenarios open.

Update (feat/c9-c8-wiring-and-disposition): the 17-scenario acceptance matrix was reconstructed from the P2-11G golden catalogue descriptions in `P3-10-ACCEPTANCE.md`, and the C9-semantic-diagnostic baseline snapshot difference received an explicit disposition entry there. The reconstruction is best-faith and superseded if the owner supplies the original list.

## Validation and delivery

Record a clean baseline before implementation. Run each command after each implementation commit, including when an earlier check fails.

```bash
npx vitest run src/domain/reasoning
npx vitest run src/domain/career
npx vitest run src/product
npx vitest run src/components/lifeAnalysis
npx vitest run src/ai/context
npx tsc --noEmit
npm run lint
```

Run npm test for the full standard suite. Record ticket, problem, changed paths, semantics, preserved invariants, tests, counts, type errors, baseline differences, snapshot reasons and risks per revision. Report the final SHA and GitHub checks on that SHA. Open a PR against main and leave merging to the owner.
