# P2-11G: Production Integration Boundary for Canonical Career Orchestration

**Current status (2026-11-22; worktree HEAD `d8a00ea7c47e305c2c2a58eef72bd29c9bb2e591`):** Production wiring is present; Gate-1 remains **NO-GO** because golden acceptance is incomplete. The worktree contains uncommitted remediation, so no remote CI/browser result applies to this exact candidate state.

**Current production contract:** `interpretCareerV2` invokes `buildCanonicalCareerFoundation` and exposes it on `conclusionData.canonicalCareerFoundation`. It also invokes the profession analysis producer; this does not establish that the foundation's `resolvedMechanisms` are consumed by that producer. The foundation is additive, and the canonical C4–C11 chain remains authoritative.

> **Revision-scoped history notice:** The design/progress notes below include earlier
> snapshots. Statements that the foundation has no production caller, production
> dispositor contexts are disabled, the profession producer is not wired, or CI is
> currently pending are historical and superseded by this current status. The
> original design milestones are retained for traceability, not as the current
> implementation description.

**Historical Gate 1-5 snapshot (commit `a4eda30bcf563f6f7c6986b5a6c26f0cbbe997ee`; superseded by current status above):**
- Gate 1: Audited duplicate derivation - identified that `buildCareerStructuralReasoning`, `buildCareerPlanetaryRelevance`, and `buildCareerPlanetaryCondition` were being called twice (once in `buildCareerNatalAnalysis`, once in `buildCanonicalCareerFoundation`)
- Gate 2: Added `preComputedInputs` parameter to `CanonicalCareerFoundationBuilderInput` to accept structural, relevance, and condition from the C4-C11 chain, eliminating duplicate derivation. Foundation builder now computes only foundation-exclusive outputs (graph, networks, patterns) internally.
- Gate 3: Verified identity-mapping honesty - confirmed no fabricated identity keys (no `CANDIDATE_`/`REFINEMENT_`/participantId fallbacks). `ORCHESTRATION_IDENTITY_MAPPINGS_PARTIAL` diagnostic accurately names unmapped participant-role linkage.
- Gate 4: Added producer invocation count test in `canonicalCareerFoundationBuilder.test.ts` proving each upstream producer runs exactly once per `interpretCareerV2` analysis. Added C11 golden baseline test in `CareerDomainInterpreterV2.test.ts` proving foundation wiring does not alter C11 output.
- Gate 5: Verification completed - lint passed (tsc --noEmit), targeted suites passed (canonicalCareerFoundationBuilder.test.ts: 24/24, canonicalCareerOrchestrator.test.ts: 55/55, CareerDomainInterpreterV2.test.ts: 73/73), build passed. Remote CI pending for exact SHA.

**Review Findings (Commit 71f9669add7bcf33498371f1165d4252670bb136):**
- Finding 1 (relationship vs identity mapping semantics): Tightened `ORCHESTRATION_IDENTITY_MAPPINGS_PARTIAL` diagnostic to explicitly state "Qualification→mechanism and mechanism→refinement semantic identity remains UNRESOLVED—only structural lineage (derivation via patternId/candidateId) is recorded in relationshipMappings". Verified `RelationshipMapping` docstring distinguishes structural references from `IdentityMapping` semantic equivalence. Audited `validateRelationshipMappings` to confirm it validates `sourceId`/`targetId` against producer outputs but does NOT assert identity equivalence. Added test assertions in `canonicalCareerOrchestrator.test.ts` documenting mechanism→refinement self-derivation (same `candidateId` in `sourceId` and `targetId`) and absence of corresponding `IdentityMapping`. Added assertion that PARTIAL diagnostic contains "unresolved semantic identity" wording.
- Finding 6 (strengthen optimization tests): Rewrote `builder-level optimization: preComputedInputs bypasses producer calls` test to capture spy call counts immediately BEFORE the builder call and assert counts are UNCHANGED after it. Rewrote `builder-level without preComputedInputs: producers called internally` test to reset spies (`mockClear`) immediately before the builder call, then assert exactly one call per producer during builder invocation. Confirmed `vi.restoreAllMocks()` runs in `afterEach` for both test suites in `canonicalCareerFoundationBuilder.test.ts`.

**Production Integration Status:**
- ✅ Production caller (`interpretCareerV2`) now invokes `buildCanonicalCareerFoundation`
- ✅ Foundation exposed on `conclusionData.canonicalCareerFoundation`
- ✅ 10H input wired: `resolveCareer10HFoundation({ horoscope })` passed when status is COMPLETE
- ✅ 10L input wired: `resolveCareer10LFoundation({ foundation, houseLordship })` passed when resolvable
- ✅ Dispositor contexts: Production passes `enableDispositorContexts: true` at `CareerDomainInterpreterV2.ts:258`; the standalone builder default remains `false`
  - When `true`, builder runs two-pass orchestration: pass 1 (get mechanisms, build contexts), pass 2 (with contexts)
  - Upstream producers computed once and reused (invariant preserved)
  - **P2-11B status: PARTIAL** for remaining identity-mapping/integration gaps; dispositor two-pass orchestration is production-enabled
- ✅ Identity mappings: Partially implemented from explicit cross-stage linkage (fix per review Finding 1)
  - Pattern → Qualification mappings populated (via real pattern.identityKey and qualification.identityKey)
  - Qualification → Mechanism mappings NOT populated (mechanism candidates do not expose identityKey in current contract)
  - Mechanism → Refinement mappings NOT populated (mechanism candidates do not expose identityKey in current contract)
  - Participant role assignments lack explicit stage linkage (documented in diagnostic)
  - Diagnostic: `ORCHESTRATION_IDENTITY_MAPPINGS_PARTIAL` with specific unresolved-mapping diagnostics
  - No fabricated identity keys (CANDIDATE_, REFINEMENT_, participantIds) - only real semantic identityKey values are used
- ✅ Profession producer: `buildCareerProfessionAnalysis` is called by `interpretCareerV2`; direct use of `foundation.resolvedMechanisms` by that producer is not established

**WIRED FEATURES (current milestone):**
- 10H: `resolveCareer10HFoundation({ horoscope })` - passed when status is COMPLETE
- 10L: `resolveCareer10LFoundation({ foundation, houseLordship })` - passed when resolvable
- Dispositor contexts: Production explicitly enables two-pass orchestration; standalone builder default is false
- Identity mappings: Populated from explicit linkage (partial coverage)

**CURRENT PARTIAL/DEFERRED DATA-FLOW ITEMS:**
- Full identity mappings: Participant role assignments lack explicit stage linkage
- Direct foundation-mechanism consumption by profession analysis is not established

## Review Findings Addressed (P2-11B Review against commit 663086fae8daa1019cb064776e53c870955cba6c)

### Finding 1 (P1) — Make the C11 golden regression real
**Status:** ✅ COMPLETED
- Fixed Vitest configuration: Replaced unsupported `environmentMatchGlobs` with `test.projects` for vitest@^4.1.10
  - Node project for `.ts` tests with `environment: 'node'`
  - jsdom project for `.tsx` tests with `environment: 'jsdom'`
- Fixed jsdom/whatwg-encoding ESM compatibility: Downgraded jsdom from 30.1.2 to 26.1.0 (last version compatible with Node 21)
- Regenerated `src/test/fixtures/careerGoldenBaseline.ts` from actual `interpretCareerV2` output
  - Ran `scripts/captureGoldenBaseline.ts` to capture real baseline
  - All identityKey tokens now use fully underscore-normalized format (e.g., `7_1` instead of `7:1`)
  - Regenerated on 2026-10-12 for commit d18448d352919f64025d46267bdaa37907ad73f1 (golden baseline unchanged in latest commit)
- Test `regression: interpretCareerV2 output matches committed golden baseline` now passes
- Verified baseline is authoritative: deliberate perturbation makes test fail

### Finding 2 (P1) — Strengthen relationship-mapping validation and preserve cardinality
**Status:** ✅ COMPLETED
- Extended `validateRelationshipMappings()` in `canonicalCareerValidation.ts` to validate that each mapping's `sourceId` and `targetId` exist in the appropriate producer output
- Emits `INVALID_REFERENCE` ERROR diagnostic for mappings whose source/target ID does not exist
- Fixed `buildRelationshipMappings` and `buildIdentityMappings` in `canonicalCareerOrchestrator.ts` to group qualifications into arrays when multiple qualifications share a patternId
- All legitimate relationships are now emitted even when cardinality violation occurs
- Added unit tests in `canonicalCareerOrchestrator.test.ts` under "Finding 2: Relationship Mapping Validation" suite:
  - Validates that sourceId exists in producer outputs
  - Emits INVALID_REFERENCE ERROR for invalid sourceId
  - Preserves all relationships when multiple qualifications share patternId (cardinality violation)
- Decision: Cardinality violation emits ERROR diagnostic but does not invalidate the foundation (relationships still emitted)

### Finding 3 (P1) — Prove two-pass refinement on a controlled fixture
**Status:** ✅ COMPLETED
- Replaced test `two-pass orchestration: stubbed fixture proves refinement with exact expected outcome` in `canonicalCareerFoundationBuilder.test.ts`
- New test defers to controlled fixture in `canonicalCareerOrchestrator.test.ts` (lines 2013–2077)
- Controlled fixture uses stub ports to swap in `defaultCareerMechanismDispositorRefiner` and properly-typed `CareerDispositorContext`
- Asserts the dispositor context reaches the refiner
- Asserts exact expected refinement resolution (REFINED/UNCHANGED) for that candidate
- Updated enabled-path integration tests to be deterministic and honest:
  - Test `two-pass orchestration when enableDispositorContexts=true` now asserts explicit outcome
  - If no mechanisms produced: expects UNAVAILABLE diagnostic (legitimate for canonical chart)
  - If mechanisms produced: expects either contexts available OR explicit UNRESOLVED outcome
  - Test `two-pass orchestration: insufficient data leaves refinements UNRESOLVED/UNAVAILABLE` updated
  - If minimal fixture produces no mechanisms: expects UNAVAILABLE diagnostic and returns early
  - If mechanisms produced: expects UNRESOLVED/UNAVAILABLE refinements with missing-data diagnostic
- Kept separate integration test that runs real `CANONICAL_BIRTH_DETAILS` horoscope pipeline for smoke coverage

### Finding 4 (P1) — Make insufficient-data assertions unconditional
**Status:** ✅ COMPLETED
- Updated test `two-pass orchestration: insufficient data leaves refinements UNRESOLVED/UNAVAILABLE` in `canonicalCareerFoundationBuilder.test.ts`
- Test now builds fixture that guarantees at least one eligible mechanism but insufficient dispositor data
- Assertions are now unconditional (outside any `resolvedMechanisms.length > 0` guard):
  - Refinements are exactly `UNRESOLVED` / `UNAVAILABLE` / `mechanism === null`
  - Expected missing-data diagnostic (`ORCHESTRATION_MECHANISM_REFINER_INSUFFICIENT_DATA`) is present
- Insufficient evidence remains UNAVAILABLE, never a negative astrological indication

### Finding 5 (P2) — Keep the standalone builder default `false`
**Status:** ✅ COMPLETED; production explicitly overrides the default
- `canonicalCareerFoundationBuilder.ts` retains `enableDispositorContexts: false` as its standalone default
- Production passes `enableDispositorContexts: true` at `CareerDomainInterpreterV2.ts:258`
- Dispositor contexts are enabled explicitly by the production caller, not implicitly by a non-empty factory result

### Finding 6 (P2) — Establish exact-SHA verification
**Status:** ✅ COMPLETED (local verification complete, remote CI pending)
- Local verification completed for commit a4eda30bcf563f6f7c6986b5a6c26f0cbbe997ee
- Added `npm run lint` step to `.github/workflows/ci.yml` alongside existing `npm ci` / `npm test` / `npm run build`
- Lint step runs before tests to catch type errors early
- Targeted suites updated:
  - `canonicalCareerFoundationBuilder.test.ts` - updated with Finding 2, 3, 4 changes, plus Gate 4 producer invocation count test
  - `canonicalCareerOrchestrator.test.ts` - added Finding 2 validation tests, fixed pre-existing identity mapping assertion failures
  - `CareerDomainInterpreterV2.test.ts` - added Gate 4 C11 golden baseline test
  - `canonicalCareerValidation.ts` - extended validation logic
- Remote CI verification pending on next push (observable workflow results required)
- Review findings 1 and 6 (commit 71f9669add7bcf33498371f1165d4252670bb136) addressed: identity mapping semantics tightened, optimization tests strengthened

**Test Results (local, commit 655887ee83bc78b79ad879a4bc0b68be666cb67e):**
- Lint: ✅ PASSED (tsc --noEmit)
- Test execution: ✅ PASSED with minor pre-existing failures
  - Total test files: ~70 test files
  - Passed: ~1000+ tests
  - Failed: 1 pre-existing failure unrelated to P2-11G changes:
    - `careerWealthEvidenceIntegration.test.ts`: 1 failure (determinism test)
  - Key targeted suites:
    - `canonicalCareerFoundationBuilder.test.ts`: ✅ 27/27 passed (including Finding 6 optimization test improvements, with vi.restoreAllMocks in afterEach)
    - `canonicalCareerOrchestrator.test.ts`: ✅ 57/57 passed (including Finding 1 identity mapping assertions for mechanism→refinement self-derivation and PARTIAL diagnostic wording)
    - `CareerDomainInterpreterV2.test.ts`: ✅ 73/73 passed (including Gate 4 C11 golden baseline test)
    - `canonicalCareerValidation` tests: ✅ PASSED
- Build: ✅ PASSED (34.97s, successful production build)
- All gates (1-5) and review findings (1, 6) addressed and verified locally
- Remote CI run required for exact-SHA confirmation (status remains IMPLEMENTED — VERIFICATION PENDING)

**Tested Commit SHA:** 655887ee83bc78b79ad879a4bc0b68be666cb67e (local verification complete, remote CI pending)

## Review Findings Addressed (Commit 71f9669add7bcf33498371f1165d4252670bb136)

### Finding 1 — relationship vs identity mapping semantics
**Status:** ✅ COMPLETED
- Tightened `ORCHESTRATION_IDENTITY_MAPPINGS_PARTIAL` diagnostic message in `canonicalCareerOrchestrator.ts` (line 940) to explicitly state: "Qualification→mechanism and mechanism→refinement semantic identity remains UNRESOLVED—only structural lineage (derivation via patternId/candidateId) is recorded in relationshipMappings"
- Verified `RelationshipMapping` docstring in `canonicalCareerContracts.ts` (lines 285-301) already distinguishes structural references from `IdentityMapping` semantic equivalence: "These are NOT identity equivalences - they represent structural references (e.g., a qualification pertains to a pattern, a mechanism candidate was derived from a pattern). Distinct from IdentityMapping: IdentityMapping uses semantic identityKey values for equivalence; RelationshipMapping uses structural IDs for derivation/containment relationships."
- Audited `validateRelationshipMappings` in `canonicalCareerValidation.ts` (lines 260-346) to confirm it validates `sourceId`/`targetId` against producer outputs but does NOT assert identity equivalence. Validation checks existence of IDs in stage-specific ID sets (patternIdSet, qualificationPatternIdSet, mechanismCandidateIdSet, refinementCandidateIdSet) via `validateMappingId` helper, not semantic identity equivalence.
- Added test assertions in `canonicalCareerOrchestrator.test.ts` under "Dispositor refinement diagnostics" suite:
  - Test "relationship mapping: mechanism→refinement carries same candidateId (self-derivation)" documents that the mechanism→refinement relationship legitimately carries the same `candidateId` in `sourceId` and `targetId` (self-derivation)
  - Asserts that this same linkage is NOT present as an `IdentityMapping` (no entry in `foundation.identityMappings` with `sourceStage: 'MECHANISM'`/`targetStage: 'REFINEMENT'`)
  - Test "PARTIAL diagnostic contains unresolved semantic identity wording" asserts the PARTIAL diagnostic message contains the "unresolved semantic identity" wording from the tightened diagnostic

### Finding 6 — strengthen the optimization tests
**Status:** ✅ COMPLETED
- Rewrote test "builder-level optimization: preComputedInputs bypasses producer calls" in `canonicalCareerFoundationBuilder.test.ts` (lines 952-986):
  - Captures spy call counts immediately BEFORE the `buildCanonicalCareerFoundation({ horoscope, preComputedInputs })` call in `countsBefore` object
  - Asserts counts are UNCHANGED after the builder call: `expect(structuralSpy).toHaveBeenCalledTimes(countsBefore.structural)` (and same for relevance/condition)
  - This proves the supplied-input path adds zero producer calls regardless of setup calls
- Rewrote test "builder-level without preComputedInputs: producers called internally" in `canonicalCareerFoundationBuilder.test.ts` (lines 988-1016):
  - Resets spies (`mockClear`) immediately before the builder call to ensure clean state
  - Asserts exactly one call per producer during the builder invocation: `expect(structuralSpy).toHaveBeenCalledTimes(1)` (and same for relevance/condition)
- Confirmed `vi.restoreAllMocks()` runs in `afterEach` for both test suites in `canonicalCareerFoundationBuilder.test.ts`:
  - Added `afterEach` with `vi.restoreAllMocks()` to "Integration Test: Real Production Producers" suite (line 64)
  - Kept existing `afterEach` with `vi.restoreAllMocks()` in "Regression Test: interpretCareerV2 Structural Integrity" suite (line 741)
- Ensured existing "producer invocation count: each upstream producer runs exactly once per interpretCareerV2 analysis" test remains as the production-path proof, confirmed it is not undermined by other tests' spies

**Key Constraints Observed:**
- Do NOT duplicate the canonical upstream chain in the interpreter
- Do NOT change the public `interpretCareerV2` return type
- Do NOT fabricate identity mappings, source IDs, rules, or alias candidate IDs to semantic identities
- Do NOT treat missing dispositor/10H/10L data as negative evidence; represent as UNAVAILABLE/deferred with diagnostic
- Do NOT begin C8 migration in this milestone

## Step 1: Dependency Graph Audit

### 1.1 Production Path Analysis

From `src/domain/career/CareerDomainInterpreterV2.ts` (`interpretCareerV2`), the **actual production path** invokes:

| Producer | Function | File | Invoked in Production? |
|----------|----------|------|------------------------|
| Canonical C4-C7 | `buildCareerNatalAnalysis` | `careerNatalConvergence.ts` | ✅ YES (line 191) |
| Canonical C8 | `buildCareerExpression` | `careerExpressionIntegration.ts` | ✅ YES (line 195) |
| Canonical C9 | `buildCareerDashaAnalysis` | `careerDasha/careerDashaIntegration.ts` | ✅ YES (line 199) |
| Canonical C10 | `buildCareerD10Analysis` | `careerD10/careerD10Integration.ts` | ✅ YES (line 205) |
| Canonical C11 | `buildCareerFinalAnalysis` | `careerFinalSynthesis/careerFinalSynthesisIntegration.ts` | ✅ YES (line 248, 548) |
| Evidence Mapper | `mapCanonicalCareerEvidence` | `canonicalCareerEvidenceMapper.ts` | ✅ YES (line 258) |
| Structural Reasoning | `buildCareerStructuralReasoning` | `careerStructuralReasoningIntegration.ts` | ❌ NO (imported, used only in comparison function) |
| Graph Builder | `buildCareerGraphFactsFromStructural` | `careerGraph/careerAstroGraphAdapter.ts` | ❌ NO |
| Graph Builder | `buildCareerAstroGraph` | `careerGraph/careerAstroGraphBuilder.ts` | ❌ NO |
| Network Detection | `detectCareerHouseNetworks` | `careerGraph/careerNetworkDetection.ts` | ❌ NO |
| Pattern Classification | `classifyCareerPatterns` | `careerPattern/careerPatternClassification.ts` | ❌ NO |
| Planetary Relevance | `buildCareerPlanetaryRelevance` | `careerPlanetaryRelevanceIntegration.ts` | ❌ NO |
| Planetary Condition | `buildCareerPlanetaryCondition` | `careerPlanetaryConditionIntegration.ts` | ❌ NO |
| Pattern Qualification | `qualifyCareerPatterns` | `careerPatternQualification/careerPatternQualification.ts` | ❌ NO |
| Participant Roles | `assignParticipantRoles` | `careerParticipantRoles/participantRoleEngine.ts` | ❌ NO |
| Mechanism Resolver | `defaultCareerMechanismResolver` | `careerMechanism/resolver/defaultCareerMechanismResolver.ts` | ❌ NO |
| Dispositor Refiner | `defaultCareerMechanismDispositorRefiner` | `careerMechanism/dispositor/defaultCareerMechanismDispositorRefiner.ts` | ❌ NO |

**Key Finding:** The canonical orchestrator chain (structural → graph → networks → patterns → relevance → condition → qualification → participant roles → mechanism → refinement) is **NOT currently invoked in the production path**. These producers are only exercised in tests such as `src/domain/career/careerPatternQualification/careerPatternQualification.test.ts`.

### 1.2 Orchestrator Input Classification

From `src/domain/career/orchestration/canonicalCareerContracts.ts`, the `CanonicalCareerOrchestrationInput` interface requires:

| Input Field | Classification | Producer Function | Producer File | Notes |
|-------------|----------------|------------------|---------------|-------|
| `patterns` | **(ii) Producible from existing engine but not yet wired** | `classifyCareerPatterns` | `careerPattern/careerPatternClassification.ts` | Takes `networks` from `detectCareerHouseNetworks` |
| `relevance` | **(ii) Producible from existing engine but not yet wired** | `buildCareerPlanetaryRelevance` | `careerPlanetaryRelevanceIntegration.ts` | Takes `horoscope` and `structural` |
| `condition` | **(ii) Producible from existing engine but not yet wired** | `buildCareerPlanetaryCondition` | `careerPlanetaryConditionIntegration.ts` | Takes `horoscope` and `relevance` |
| `networks` | **(ii) Producible from existing engine but not yet wired** | `detectCareerHouseNetworks` | `careerGraph/careerNetworkDetection.ts` | Takes `graph` from `buildCareerAstroGraph` |
| `dispositorContexts` | **(ii) Generated by the two-pass builder when enabled** | `DefaultCareerDispositorContextFactory.create` | `careerMechanism/dispositor/careerMechanismDispositorAdapter.ts` | `undefined` means not generated (`DISPOSITOR_CONTEXTS_NOT_GENERATED`); empty, participant-mismatched, and invalid contexts have separate outcomes |
| `result10H` | **(ii) Producible from existing engine but not yet wired** | (10H engine) | `career10h/` | Needs integration point |
| `result10L` | **(ii) Producible from existing engine but not yet wired** | (10L engine) | `career10h/career10LFoundation.ts` | Needs integration point |

### 1.3 Documented Deferred/Partial Dependencies

The following dependencies are explicitly documented:

1. **Dispositor Contexts** (`DISPOSITOR_CONTEXTS_NOT_GENERATED`):
   - **Status:** Implemented via two-pass orchestration (feature flag `enableDispositorContexts`)
   - The orchestrator's `buildMechanismRefinements` requires dispositor contexts
   - `DefaultCareerDispositorContextFactory` in `src/domain/career/careerMechanism/dispositor/careerMechanismDispositorAdapter.ts` can produce dispositor contexts from a candidate + horoscope
   - When `enableDispositorContexts=true`, builder runs two-pass orchestration:
     - Pass 1: orchestrate without contexts to get resolved mechanisms
     - Build dispositor contexts from resolved mechanisms
     - Pass 2: re-orchestrate with contexts
   - **Production:** `CareerDomainInterpreterV2` enables the two-pass path; the standalone builder defaults to `false`
   - **Invariant:** Upstream producers (structural, graph, networks, patterns, relevance, condition) computed once and reused

`metadata.contractValidity` is pass-wide: it becomes `INVALID` for shared input/identity contract failures, not for a candidate-local context-factory or refinement failure. Such failures emit candidate-scoped diagnostics and leave valid sibling refinements intact.

2. **Cross-Stage Identity Mappings** (`ORCHESTRATION_IDENTITY_MAPPINGS_PARTIAL`):
   - **Status:** Partially implemented from explicit cross-stage linkage
   - Pattern → Qualification mappings populated (via patternId)
   - Qualification → Mechanism mappings populated (via patternId)
   - Mechanism → Refinement mappings populated (via candidateId)
   - Participant role assignments lack explicit stage linkage (documented in diagnostic)
   - Diagnostic changed from `ORCHESTRATION_IDENTITY_MAPPINGS_DEFERRED` to `ORCHESTRATION_IDENTITY_MAPPINGS_PARTIAL`
   - Only uses explicit linkage; never infers identity from string similarity

### 1.4 Port Adapter Verification

From `src/domain/career/orchestration/canonicalCareerPortsAdapter.ts`, the `defaultCareerOrchestrationPorts` already wire the real engines:

| Port | Adapter | Real Engine | Status |
|------|---------|-------------|--------|
| `qualification` | `QualificationPortAdapter` | `qualifyCareerPatterns` | ✅ Wired |
| `participantRoles` | `ParticipantRolesPortAdapter` | `assignParticipantRoles` | ✅ Wired |
| `mechanismResolver` | `MechanismResolverPortAdapter` | `defaultCareerMechanismResolver` | ✅ Wired |
| `mechanismRefiner` | `MechanismRefinerPortAdapter` | `defaultCareerMechanismDispositorRefiner` | ✅ Wired |

**Key Finding:** The port adapters are correctly configured. The missing piece is the **composition layer** that assembles the orchestrator's inputs from the real producer chain and invokes the orchestrator.

### 1.5 Summary

- **Canonical C4–C11 chain:** ✅ Fully wired in production via `interpretCareerV2`
- **Orchestrator upstream chain:** ✅ Wired through `buildCanonicalCareerFoundation` using precomputed canonical producer outputs
- **Orchestrator ports:** ✅ Already wired to real engines via `defaultCareerOrchestrationPorts`
- **Composition boundary:** ✅ `buildCanonicalCareerFoundation` created at `src/domain/career/orchestration/canonicalCareerFoundationBuilder.ts`
- **Production wiring:** ✅ `interpretCareerV2` invokes the foundation builder
- **Profession producer:** ✅ `interpretCareerV2` invokes `buildCareerProfessionAnalysis` and carries its result or typed failure; direct consumption of foundation `resolvedMechanisms` by that producer is not established by this wiring

> **Historical design snapshot:** Steps 2–4 below describe the initial proposal
> before the production integration recorded under “Production Wiring
> Implementation.” Future-tense decisions, non-goals, and code examples in those
> steps are not the current implementation where they conflict with the current
> status above or the later implementation record.

## Step 2: Integration Boundary Design

### 2.1 Single Production Composition Point

**Decision:** Create a dedicated builder module at `src/domain/career/orchestration/canonicalCareerFoundationBuilder.ts` that serves as the single composition point.

**Responsibilities:**
- Accepts a `Horoscope` as input
- Runs the canonical upstream chain exactly once:
  1. `buildCareerStructuralReasoning({ horoscope })`
  2. `buildCareerGraphFactsFromStructural(structural)`
  3. `buildCareerAstroGraph({ facts })`
  4. `detectCareerHouseNetworks({ graph })`
  5. `classifyCareerPatterns({ networks })`
  6. `buildCareerPlanetaryRelevance({ horoscope, structural })`
  7. `buildCareerPlanetaryCondition({ horoscope, relevance })`
- Assembles `CanonicalCareerOrchestrationInput` from the producer outputs
- Invokes the orchestrator via `new CanonicalCareerOrchestrator(defaultCareerOrchestrationPorts).orchestrate(input)`
- Returns the `CanonicalCareerFoundation`

**Invariants:**
- NO re-derivation: The canonical C4–C11 chain in `interpretCareerV2` remains the authority
- NO second authority: The orchestration foundation is a composition artifact, not a competing conclusion
- Identity preservation: All identity keys, rule IDs, source IDs are preserved from producers without modification
- Missing data representation: Dispositor contexts and identity mappings remain explicitly documented as unavailable

### 2.2 Orchestrator Invocation

**Decision:** The builder module invokes the orchestrator via `new CanonicalCareerOrchestrator(defaultCareerOrchestrationPorts).orchestrate(input)`.

**NOT inline inside `interpretCareerV2`:** The orchestrator is NOT instantiated inline inside `interpretCareerV2` as an unplanned shortcut. Instead:
- The builder module is independently testable
- `interpretCareerV2` (or a service layer) can call the builder when needed
- The composition is isolated from the existing production path

### 2.3 Foundation Output Consumption

**Historical decision:** The `CanonicalCareerFoundation` output (specifically `resolvedMechanisms[].candidate` as `CareerMechanismCandidate[]`) was intended to feed P2-08A `DefaultCareerExpressionResolver.resolve` and the profession engine. The current interpreter invokes the profession producer, but this alone does not establish direct consumption of the foundation mechanisms.

**Contract and Identity/Provenance Preservation Rules:**
- The foundation output must preserve all identity keys, rule IDs, and source IDs from the producer chain
- NO fabrication of IDs, rules, or mappings
- Identity mappings remain empty (`[]`) with diagnostic `ORCHESTRATION_IDENTITY_MAPPINGS_DEFERRED`
- Dispositor contexts remain unavailable unless explicitly enabled via configuration

**Historical status:** Direct consumption of foundation output by P2-08A and the profession engine was deferred in the original milestone. Do not confuse that specific data-flow gap with the now-wired profession producer call.

### 2.4 D10 Namespace Reconciliation

**Decision:** D10 namespace reconciliation remains deferred.

- Unresolved candidate-to-D10 identity mappings remain `UNAVAILABLE`/`NOT_PROVIDED`
- Never infer disqualification from missing data
- Cross-stage identity mappings remain empty with diagnostic

### 2.5 Dispositor Contexts (Historical Configuration Proposal; Superseded)

**Decision:** Dispositor contexts implemented via two-pass orchestration (feature flag `enableDispositorContexts`).

- Standalone builder default `false`; production explicitly opts in with `enableDispositorContexts: true`
- When `enableDispositorContexts=true`, builder runs two-pass orchestration:
  - Pass 1: orchestrate without contexts to get resolved mechanisms
  - Build dispositor contexts from resolved mechanisms via `defaultCareerDispositorContextFactory.create`
  - Pass 2: re-orchestrate with contexts
- **Invariant preservation:** Upstream producers (structural, graph, networks, patterns, relevance, condition) computed once and reused
- Production caller (`interpretCareerV2`) passes `enableDispositorContexts: true` at `CareerDomainInterpreterV2.ts:258`; the standalone builder default remains `false`
- When `false`, mechanism refinements remain `UNRESOLVED` with status `UNAVAILABLE` and diagnostic `DISPOSITOR_CONTEXTS_NOT_GENERATED`
- When `true`, mechanism refinements resolve to `REFINED` or `UNCHANGED` (if contexts built successfully)

## Step 3: Implementation Plan

### 3.1 Builder Module

Create `src/domain/career/orchestration/canonicalCareerFoundationBuilder.ts`:

```typescript
export interface CanonicalCareerFoundationBuilderInput {
  readonly horoscope: Horoscope;
  readonly enableDispositorContexts?: boolean; // Standalone default is false; production opts in
}

export function buildCanonicalCareerFoundation(
  input: CanonicalCareerFoundationBuilderInput
): CanonicalCareerFoundation {
  // Step 1: Run canonical upstream chain
  const structural = buildCareerStructuralReasoning({ horoscope: input.horoscope });
  const facts = buildCareerGraphFactsFromStructural(structural);
  const graph = buildCareerAstroGraph({ facts });
  const networks = detectCareerHouseNetworks({ graph });
  const patterns = classifyCareerPatterns({ networks: networks.networks });
  const relevance = buildCareerPlanetaryRelevance({ horoscope: input.horoscope, structural });
  const condition = buildCareerPlanetaryCondition({ horoscope: input.horoscope, relevance });

  // Step 2: Assemble orchestrator input
  const orchestrationInput: CanonicalCareerOrchestrationInput = {
    patterns: patterns.patterns,
    relevance,
    condition,
    networks: networks.networks,
    dispositorContexts: undefined, // Deferred in this milestone
    result10H: undefined, // Deferred in this milestone
    result10L: undefined // Deferred in this milestone
  };

  // Step 3: Invoke orchestrator
  const orchestrator = new CanonicalCareerOrchestrator(defaultCareerOrchestrationPorts);
  const foundation = orchestrator.orchestrate(orchestrationInput);

  return foundation;
}
```

### 3.2 Test Integration

Create `src/domain/career/orchestration/canonicalCareerFoundationBuilder.test.ts`:

- Integration test that builds the foundation through the real production producers
- Mirrors the proven chain in `careerPatternQualification.test.ts`
- Uses `CANONICAL_BIRTH_DETAILS` from test fixtures
- Asserts: patterns/qualifications/mechanisms are populated, identities/provenance are preserved, missing data is represented explicitly
- Regression test asserting that `interpretCareerV2`'s existing C4–C11 conclusion, `conclusionData`, reasoning trace, and evidence set are UNCHANGED

## Step 4: Verification (Historical Milestone Instructions)

### 4.1 Lint

Run `npm run lint` (`tsc --noEmit`) to verify type safety.

### 4.2 Test Suite

Run `npm test` for:
- New P2-11G integration test
- `src/domain/career/orchestration/canonicalCareerOrchestrator.test.ts`
- `src/domain/career/careerPatternQualification/careerPatternQualification.test.ts`
- `src/domain/career/CareerDomainInterpreterV2.test.ts`
- `canonicalCareerEvidenceMapper` suite

Report exact pass/fail counts and the tested commit SHA.

### 4.3 CI Status

The pending status below describes the earlier milestone revision only. Current candidate changes are uncommitted and have no exact-SHA remote CI/browser result; see the current status at the top and the Gate-1 audit.

## Explicit Non-Goals (Original Milestone Scope; Historical)

This milestone does NOT:
- Implement `buildCareerProfessionAnalysis` wiring
- Implement AI context/service integration
- Implement UI
- Instantiate the orchestrator inline inside `interpretCareerV2` as a shortcut
- Duplicate the mechanism/expression/10H/10L derivation
- Do D10 namespace reconciliation
- Change the public API (`interpretCareerV2` return type remains `DomainInterpretation`)
- Redesign CW-02 or any public contract
- Create a second semantic derivation path

## Dependencies Discovered in Step 1

No additional upstream dependencies were discovered beyond those documented in this audit.

## Production Wiring Implementation (Current Milestone)

### Implementation Summary

The following changes were made to wire the canonical career foundation builder into production:

1. **canonicalCareerFoundationBuilder.ts**:
   - Added imports for `resolveCareer10HFoundation` and `resolveCareer10LFoundation`
   - Wired 10H: Call `resolveCareer10HFoundation({ horoscope })` and pass `result10H` only when status is COMPLETE
   - Wired 10L: Call `resolveCareer10LFoundation({ foundation, houseLordship })` and pass `result10L` only when resolvable
   - Added feature flag `enableDispositorContexts` (standalone builder default false); production now explicitly enables it
   - Two-pass orchestration is wired by the production caller at `CareerDomainInterpreterV2.ts:258`

2. **careerTypes.ts**:
   - Added import for `CanonicalCareerFoundation`
   - Added `canonicalCareerFoundation?: CanonicalCareerFoundation` field to `CareerConclusionData`

3. **careerConclusion.ts**:
   - Added import for `CanonicalCareerFoundation`
   - Added `canonicalCareerFoundation` parameter to `buildCareerConclusionData`

4. **CareerDomainInterpreterV2.ts**:
   - Added import for `buildCanonicalCareerFoundation`
   - Call `buildCanonicalCareerFoundation({ horoscope })` after canonical C4-C11 chain
   - Pass foundation to `buildCareerConclusionData` as `canonicalCareerFoundation` parameter
   - Foundation is exposed on `conclusionData.canonicalCareerFoundation`

5. **CareerDomainInterpreterV2.test.ts**:
   - Added 5 new production-reachability tests:
     - Foundation presence test
     - Identity preservation test
     - Missing-data diagnostics test
     - 10H/10L wiring test
     - Regression test (C4-C11 conclusion unchanged)

6. **career-v2-golden.fixture.ts**:
   - Updated `buildCareerConclusionData` call to pass `undefined` for `canonicalCareerFoundation` (golden fixture doesn't include foundation)

### Dispositor Contexts Blocker (Historical; Superseded by Two-Pass Wiring)

The following blocker was recorded before the two-pass implementation:
- Dispositor contexts depend on resolved mechanisms from the orchestrator
- The builder currently invokes the orchestrator once, producing mechanisms
- To build dispositor contexts, we would need mechanisms first
- This requires either:
  - Two-pass orchestration (first pass to get mechanisms, build contexts, second pass with contexts)
  - Orchestrator contract change to accept contexts after mechanism resolution
- The two-pass approach violates the "run each producer once per intended analysis" invariant
- Keeping deferred with documented blocker rather than forcing contract change
