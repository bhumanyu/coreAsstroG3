# PR-3A — C9 Dasha Activation Contract Inventory

**Audit baseline:** `main` at `b1888d6f7d405bb014ba61889c3f289c78c3c0c7` (2026-12-14).  
**Scope:** contract audit only. No runtime code changes. PR-3B remains blocked pending the domain-owner decision on CANDIDATE activation.

## 1. Current C9 integration input

`CareerDashaIntegrationInput` in `careerDasha/careerDashaIntegration.ts` currently contains:

- `horoscope: Horoscope` — natal horoscope and fallback embedded Dasha interpretation.
- `natal: CareerNatalAnalysis` — C5/C6-derived relevance, condition, structural and provenance inputs consumed by C9.
- `expression?: CareerExpressionAnalysis` — legacy expression projection. Its `expressions[].evidence[].planets` attribution is currently used by `buildPlanetContexts` to associate expressions with planets.
- `dashaInterpretation?: Horoscope['dashaInterpretation']` — optional canonical temporal-state override; takes precedence over `horoscope.dashaInterpretation`.

`CareerDashaIntegrationInputExtended` adds only:

- `mechanismAwareInput?: CareerDashaMechanismAwareInput`.

## 2. What mechanism-aware input carries

`CareerDashaMechanismAwareInput` contains:

- `mechanismId?: string` — optional mechanism identity.
- `participantIds: readonly string[]` — explicit participant identities used by `extractPlanetFromParticipantId` to resolve planets.
- `sourceEvidenceIds: readonly string[]` — mechanism source evidence provenance.
- `ruleIds: readonly string[]` — mechanism rule provenance.

It does **not** carry C8 expression qualification state, expression-level identity, or the C8 qualification union. Its rule IDs are mechanism provenance and must not be reinterpreted as expression-qualification rule IDs.

The mechanism-aware builder currently resolves planet contexts from participant IDs and attaches mechanism source evidence/rule IDs. It intentionally constructs contexts with an empty legacy `expressions` list; replacing the current production legacy expression path with this input alone would therefore discard expression-based activation evidence.

## 3. What canonical C8 provides

`CareerExpressionCanonicalResult` in `careerExpression/careerExpressionTypes.ts` contains:

- `expressions: readonly CareerExpressionCanonicalCandidate[]` (the property is named `expressions`, not `candidates`).
- Overall `status`: `COMPLETE | PARTIAL | INSUFFICIENT_DATA`.
- `sourceMechanismIds`, `missingInputs`, `unmappedMechanismTypes`, and aggregate `provenance`.

Each canonical candidate carries `expressionId`, `expressionType`, `sourceMechanismIds`, `qualificationStatus`, the discriminated `qualification` details, `direction`, `strength`, `trace`, and its expression evidence/provenance. The canonical contract states that only `QUALIFIED` candidates have directional evidence and authorizing qualification rule IDs; `CANDIDATE`, `UNRESOLVED`, and `NOT_APPLICABLE` are not qualified.

The source-mechanism link is the bridge to planet attribution: candidate `sourceMechanismIds` must be resolved against the corresponding mechanism candidate participant IDs (or a validated mechanism-to-planet attribution already present in the C8 result). A mapping rule ID is not a qualification rule ID.

## 4. Production-path finding

`CareerDomainInterpreterV2.ts` currently obtains `mechanismExpressionResult` from `defaultCareerExpressionResolver.resolve(...)`, adapts it to the legacy `canonicalExpressionAnalysis`, and passes only that legacy projection as `expression` to `buildCareerDashaAnalysis`.

The nearby variable `canonicalMechanismExpressionResult` is currently assigned directly from `mechanismExpressionResult`; the resolver result is the legacy `CareerExpressionAnalysisResult` shape, not proof that a populated `CareerExpressionCanonicalResult` qualification contract is being produced on this production path. Therefore the production C8 canonical qualification producer must be identified or implemented before 3D can safely pass a value typed as `CareerExpressionCanonicalResult`. Do not cast the legacy result to the canonical type.

## 5. Minimal C9 contract extension and insertion points

The minimal intended extension is an optional `canonicalExpression?: CareerExpressionCanonicalResult` on `CareerDashaIntegrationInput` (rather than a second activation input path), plus an additive optional per-planet qualification field on `CareerDashaPlanetContext`.

- `buildCareerDashaActivationContext` is the single point that selects the context-building path.
- `buildPlanetContexts` must associate canonical candidate qualification with each planet while retaining its existing legacy expression evidence and attribution.
- `buildPlanetContextsFromMechanismAware` must attach the same qualification metadata when that path is explicitly selected, without treating mechanism provenance as qualification.
- Planet association must be validated through candidate `sourceMechanismIds` → mechanism candidate identity → participant IDs → planet. Missing or invalid links must remain diagnostic/incomplete, not silently inferred.
- The activation authority remains `resolveCareerDashaActivation`; the integration authority remains `buildCareerDashaAnalysis`. No second activation engine is warranted.

## 6. Blocking owner decision

No owner approval for either CANDIDATE policy was found in the available project history.

1. **Option 1 — candidate flows:** permit candidate expression evidence to flow with a dedicated diagnostic (for example `C9_EXPRESSION_CANDIDATE_ONLY`), while never representing it as `QUALIFIED`.
2. **Option 2 — candidate blocks:** exclude candidate expressions from expression-based activation until an authoritative promotion/qualification rule exists.

PR-3B must not implement either policy until the domain owner explicitly selects one. PR-2 currently emits CANDIDATEs only, so option 2 would suppress expression-based activation until promotion rules exist.

## 7. Wiring decision for 3D

Do not populate `mechanismAwareInput` as a second half-wired production input alongside the legacy expression projection. The canonical-C8 path should become the qualification authority, while the existing legacy `expression` remains in the integration input for compatibility with C10/C11. Mechanism participant attribution is needed as a lookup/validation bridge for canonical candidate-to-planet mapping; it should not replace the legacy expression list or be wired as an independent activation source. Selected-period wiring remains owned by PBA-07.
