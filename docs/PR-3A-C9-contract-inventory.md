# PR-3A — C9 Dasha Activation Contract Inventory

**Audit baseline:** `main` at `b1888d6f7d405bb014ba61889c3f289c78c3c0c7` (2026-12-14).  
**Scope:** PR-3A inventory update. Owner policy is approved (Option 1); PR-3B/3C may proceed. Production wiring (3D) remains explicitly deferred until the PR-2 canonical builder is available.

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

## 6. Approved owner policy (Option 1 — candidate flows)

The domain owner explicitly approved Option 1. The C9 consumer contract is:

1. CANDIDATE expressions may contribute to expression-based activation. Candidate status is descriptive qualification metadata; it is not an activation veto.
2. Emit `C9_EXPRESSION_CANDIDATE_ONLY` for an activation context only when expression-based activation ran and every contributing expression for that context has `qualificationStatus === 'CANDIDATE'`.
3. Preserve each contributing expression's qualification status in activation provenance. Never promote a CANDIDATE to QUALIFIED.
4. If at least one contributing expression is QUALIFIED, do not emit the candidate-only diagnostic for that context. Mixed QUALIFIED + CANDIDATE evidence is not candidate-only.
5. Mapping/association rule IDs are provenance for the source mechanism-to-planet mapping. They are never expression qualification rule IDs and must not be copied into qualification.ruleIds.
6. The diagnostic is report-only. It must not alter effect, direction, strength, or activationEligibility.
7. No-expression contexts retain existing behavior and diagnostics.

## 7. Verified production-path finding

In `CareerDomainInterpreterV2.ts`, `mechanismExpressionResult` is the legacy `CareerExpressionAnalysisResult` resolver result shape. It is not a `CareerExpressionCanonicalResult` produced by the canonical C8 qualification builder. The adjacent `canonicalMechanismExpressionResult` assignment does not make it canonical. Do not cast it, relabel it, or pass it to the new `canonicalExpression` input.

## 8. Production wiring decision (3D deferred)

The optional canonical consumer input may be implemented and tested independently, but production must not populate it until the actual PR-2 canonical builder output is available and wired. Keep the current legacy `expression` adapter path for production compatibility. Do not pass `mechanismExpressionResult` to `canonicalExpression`. Selected-period wiring remains owned by PBA-07.


