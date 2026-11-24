# CW-R1 — Career Convergence Contract

## Status

Design document for target architecture. No code changes in this PR. Astronomy/Dasha/Varga/transit calculations unchanged.

## 1. Purpose

This contract defines the migration path from the current dual-product/legacy Career reasoning state to a single canonical Career pipeline (C4–C11). It establishes:

- The current transitional state with two parallel production paths
- The target canonical architecture with clear authority boundaries
- Migration invariants that preserve correctness during transition
- Convergence steps to integrate Product B components into the authoritative production path
- Validation criteria for cutover to the target architecture

## 2. Current Dual-Product / Transitional State

### 2.1 Current Production Authority

The current production Career result is produced by `interpretCareerV2` in `src/domain/career/CareerDomainInterpreterV2.ts`. This interpreter executes a hybrid transitional path that consumes components from both Product A (legacy) and Product B (canonical) at different integration levels.

### 2.2 Product A

Product A is the legacy production Career reasoning path. It provides the foundational Career semantic source that currently drives production results.

```
Legacy Career semantic source
        ↓
ThemeInterpretation
        ↓
CareerEvidenceMapper
        ↓
CW-01 structural/domain hierarchy
        │
        ├───────────────┐
        ▼               ▼
   Career Dasha     Career Timing
        │
        ▼
  Career Manifestation
        │
        ▼
 Legacy CW-05 Final Synthesis
```

Product A components are documented in the C1 freeze document (`CW-R1-C1-CAREER-SEMANTIC-FREEZE.md`).

### 2.3 Product B

Product B is the canonical Career reasoning pipeline comprising modules C4–C11. It produces the canonical Career structural interpretation and evidence used to derive the natal Career promise.

Product B modules:
- C4: `careerStructuralReasoning` — canonical Career structure
- C5: `careerPlanetaryRelevance` — planetary relevance scoring
- C6: `careerPlanetaryCondition` — planetary condition evaluation
- C7: `interpretCareerLordRelationship` — lord relationship interpretation
- C8: `careerExpression` — Career expression modes
- C9: `careerDashaActivation` — Dasha activation synthesis
- C10: `careerD10Qualification` — D10 qualification synthesis
- C11: `careerFinalSynthesis` — final Career synthesis

Note: C9 (Dasha) and C10 (D10) are NOT themselves natal Career promise. They operate as activation and qualification layers on top of the natal Career foundation produced by C4–C8. The layering is: Natal foundation → Career promise → Expression/qualification → Activation → Timing → Final synthesis.

### 2.4 Current Integration Boundary

Product B components exist at different levels of integration. The Career Dasha synthesis, Career timing synthesis, Career manifestation synthesis, and the legacy CW-05 final synthesis are already consumed by `interpretCareerV2`. However, the complete C4–C11 canonical reasoning pipeline does not currently control the production Career result.

Specifically:
- `interpretCareerV2` calls `buildCareerDashaSynthesis(...)` (line ~300)
- `interpretCareerV2` calls `synthesizeCareerTransit(...)` (line ~308)
- `interpretCareerV2` calls `synthesizeCareerTiming(...)` (line ~309)
- `interpretCareerV2` calls manifestation synthesis
- `interpretCareerV2` calls legacy CW-05 final synthesis (`synthesizeCareerFinal`)

The pure C4–C11 canonical semantic modules (`careerStructuralReasoning`, `careerPlanetaryRelevance`/`interpretCareerPlanetaryRelevance`, `careerPlanetaryCondition`, `interpretCareerLordRelationship`, `careerExpression`, C9 `careerDashaActivation`, C10 `careerD10Qualification`, C11 `careerFinalSynthesis`) are NOT imported/called by the interpreter.

### 2.5 Current Migration State

**Authoritative Right Now:**
- C4 `careerStructuralReasoning`: Additively integrated, not yet legacy-replacement authority
- C5–C8: Not fully production integrated
- C9/C10: Partial integration (Dasha/D10 synthesis components consumed by interpreter)
- C11: Not production-authoritative
- Legacy Product A: Retained for comparison and controlled parity during transition

**Canonical Target Authority:**
- C4–C11 pipeline will become the authoritative production source
- Legacy Product A will be demoted to non-authoritative status or removed

## 3. Target Architecture

### 3.1 Canonical Career Pipeline

The target architecture uses a single canonical pipeline from C4 through C11:

```
Canonical Career Structural Evidence
             ↓
        C4 Structure
             ↓
    C5/C6 Planetary Semantics
             ↓
        C8 Expression
             ↓
    ┌────────┴────────┐
    ▼                 ▼
   C10               C9
   D10              Dasha
    │                 │
    └────────┬────────┘
             ▼
          Timing
             ↓
       C11 Final
             ↓
       DomainEvidence
             ↓
     Career Interpretation
```

### 3.2 Authority Boundaries

The canonical pipeline establishes clear authority boundaries:
- C4–C8: Authoritative producer of natal Career structural evidence and promise
- C9: Authoritative producer of Dasha activation insights
- C10: Authoritative producer of D10 qualification insights
- C11: Authoritative producer of final Career synthesis
- DomainEvidence: Canonical evidence envelope for all Career evidence

### 3.3 DomainEvidence Boundary

DomainEvidence remains the canonical Career evidence envelope. All Career evidence from C4–C11 must flow through DomainEvidence with proper identityKey and sourceIds deduplication per the canonical evidence dedup contract.

### 3.4 Dasha Boundary

Dasha (C9) is an activation layer, not a natal Career promise engine. Dasha identifies WHEN and HOW the natal Career promise activates, but does not independently establish Career promise. The target architecture must preserve this boundary to prevent Dasha from being treated as a parallel Career-promise source.

### 3.5 D10 Boundary

D10 (C10) is a qualification/confirmation layer, not a natal Career promise engine. D10 qualifies and confirms Career potential from the natal foundation, but does not independently establish Career promise. The target architecture must preserve this boundary to prevent D10 from being treated as a parallel Career-promise source.

### 3.6 Timing Boundary

Transit timing is a timing layer, not a natal Career promise engine. Transit identifies WHEN Career themes manifest, but does not independently establish Career promise. The target architecture must preserve this boundary to prevent transit from being treated as a parallel Career-promise source.

## 4. Migration Invariants

### 4.1 Preserved C1 Invariants

The following C1 invariants remain in force during migration:
- DomainEvidence remains the canonical Career evidence envelope
- Career evidence mapping remains the boundary between engine evidence and domain reasoning
- Career reasoning must not recalculate natal astrology
- D10 cannot establish Career promise independently
- Dasha cannot establish natal Career promise independently
- Transit cannot establish natal Career promise independently
- Missing evidence is not negative evidence
- Existing Career rule IDs must not silently change
- Existing manifestation modes must not silently change

### 4.2 Superseded C1 Invariant #2

C1 Invariant #2 ("ThemeInterpretation remains the authoritative producer of existing Career evidence") is superseded by this convergence contract for the target architecture. It remains the accurate description of the current legacy production producer, but the canonical C4–C11 pipeline will become the authoritative producer for the target architecture.

### 4.3 No Hybrid Authority

During migration, Product A and Product B may be executed side-by-side for comparison/parity, but their conclusions must not be silently combined into a third undocumented hybrid Career conclusion.

Permitted shape:
```
Product A ────────┐
                  ├──→ Comparison / parity
Product B ────────┘
```

Forbidden shape:
```
Product A ────────┐
                  ├──→ Undocumented hybrid conclusion
Product B ────────┘
```

All authoritative Career conclusions must come from a single, documented source at any point in time.

### 4.4 No Double Counting

Migration must respect the existing canonical evidence dedup contract (identityKey vs sourceIds). The same Career evidence must not be counted multiple times across Product A and Product B components. When C4–C11 become authoritative, legacy Product A evidence must be properly deduplicated or excluded to prevent double-counting.

## 5. Convergence Steps

### 5.1 Structural integration

Integrate C4 `careerStructuralReasoning` additively into the production Career path. C4 becomes the canonical structural reasoning implementation for the migration target, but during the transitional phase does NOT yet replace the legacy CW-01 structural hierarchy authority. The legacy structural reasoning remains available for controlled parity/comparison until the canonical C4–C7 path is production-authoritative.

### 5.2 Planetary integration

Integrate C5 `careerPlanetaryRelevance` and C6 `careerPlanetaryCondition` as the authoritative producers of planetary semantics. This step will establish the flow from C5/C6 to DomainEvidence, replacing legacy planetary relevance sources for the target architecture.

### 5.3 Expression integration

Integrate C8 `careerExpression` as the authoritative producer of Career expression modes. This step will establish the flow from C8 to DomainEvidence, replacing legacy manifestation mappings for the target architecture.

### 5.4 Dasha integration

Elevate C9 `careerDashaActivation` to authoritative status for Dasha activation insights. The Career Dasha synthesis is already consumed by `interpretCareerV2`; this step ensures C9 controls the production result rather than being a secondary input.

### 5.5 D10 integration

Elevate C10 `careerD10Qualification` to authoritative status for D10 qualification insights. Ensure C10 controls the production result rather than being a secondary confirmation layer.

### 5.6 C11 integration

Integrate C11 `careerFinalSynthesis` as the authoritative final Career synthesis. This step will replace the legacy CW-05 final synthesis with C11 as the final decision point for the target architecture.

### 5.7 Legacy demotion

Demote the legacy CW-05 final synthesis to an internal compatibility layer. It may be retained temporarily for parity comparison or fallback, but must not remain as a second authoritative engine. The authoritative production result must come from C11.

Note: The conceptual sequence above (C4→C5→C6→…→C11) is presented for clarity, but the migration contract must not prescribe a false implementation order. The real dependencies form a graph:

```
                 Career Structure
                 /      |       \
                ↓       ↓        ↓
           Relevance  Expression D10
                ↓        ↑        ↑
             Condition ──┘        │
                                  │
               Dasha ─────────────┘
                  │
                  ▼
               Timing
                  │
                  ▼
                 C11
```

Migration must respect these actual dependencies rather than imposing a strict linear chain.

## 6. Validation / Cutover Criteria

Cutover to the target architecture is validated when:
- C4–C11 are all imported and called by `interpretCareerV2`
- The canonical C4–C11 pipeline controls the production Career result
- Legacy Product A components are demoted to non-authoritative status or removed
- DomainEvidence contains only canonical evidence from C4–C11 with proper deduplication
- All migration invariants are satisfied (no hybrid authority, no double-counting)
- Boundary conditions are preserved (Dasha/D10/Timing as layers, not promise engines)
- Test coverage validates parity with legacy results where appropriate
- Production Career behavior matches the target architecture specification

## 7. Explicit Non-Goals

This PR is documentation-only. No code changes are introduced. The following are explicitly out of scope:
- Implementation of the target architecture
- Modification of `interpretCareerV2` or any source code
- Changes to astronomy, Dasha, Varga, or transit calculations
- Changes to test suites or build configuration
- Package dependency changes or `package-lock.json` modifications

The convergence contract is a forward-looking design document. Implementation will occur in subsequent PRs following this contract.

## 8. Final Target State

The final target state is a single canonical Career pipeline (C4–C11) that:
- Produces authoritative Career structural evidence from C4–C8
- Applies Dasha activation insights from C9
- Applies D10 qualification insights from C10
- Synthesizes the final Career result from C11
- Flows all evidence through DomainEvidence with proper deduplication
- Preserves clear boundaries between natal promise, activation, qualification, and timing layers
- Eliminates hybrid authority and double-counting
- Demotes legacy Product A components to non-authoritative status or removes them

This target state provides a clean, maintainable architecture for Career reasoning with single sources of truth for each semantic layer.

## 9. C4 MIXED Evidence Identity Contract

C4 MIXED structural evidence represents one semantic structural fact with multiple directional occurrences.

A MIXED structural fact may be represented as:
- one SUPPORTING occurrence
- one CHALLENGING occurrence

The occurrence IDs MUST remain distinct because they represent distinct occurrences.

The semantic identity MUST remain shared.

Therefore:

```text
occurrenceId(SUPPORTING) != occurrenceId(CHALLENGING)

identityKey(SUPPORTING) == identityKey(CHALLENGING)
```

Both occurrences MUST preserve:
- the same canonical rule identity;
- the same semantic subject/object identity;
- `provenance.effect = MIXED`;
- their individual occurrence IDs.

During canonical reasoning deduplication:
```
SUPPORT + CHALLENGE → MIXED
```

The canonical record MUST:
- contain one semantic identity;
- preserve both occurrence IDs through `sourceIds`;
- report the appropriate occurrence count;
- retain the maximum single-occurrence weight;
- never sum duplicate occurrence weights.

This contract prevents duplicate representations of one underlying structural fact from independently contributing to the Career conclusion.

## W0.2 — Canonical Evidence Identity & Deduplication

### W0.2.1 Three Identity Levels

The canonical evidence identity engine operates at three distinct identity levels:

1. **Occurrence ID (evidenceId)** — Unique identifier for each evidence occurrence. Includes effect/strength in the identifier. Format: `CW-<DOMAIN>-<AXIS>-<SOURCE>-<RULE_ID>-<SUBJECT_KEY>[-<OBJECT_KEY>]-<EFFECT>-<STRENGTH>`

2. **Semantic Identity Key (identityKey)** — Canonical semantic identity. Excludes effect/strength to enable identity-based deduplication. Same fact with different direction/strength shares the same identityKey. Format: `CW-<DOMAIN>-<AXIS>-<SOURCE>-<RULE_ID>-<SUBJECT_KEY>[-<OBJECT_KEY>]`

3. **Source IDs (sourceIds)** — Array of all occurrence IDs that were merged into the canonical fact. Provides provenance traceability to original input evidence items.

Relationship:
```
occurrenceId(SUPPORT) != occurrenceId(CHALLENGE)
identityKey(SUPPORT) == identityKey(CHALLENGE)
sourceIds = [occurrenceId(SUPPORT), occurrenceId(CHALLENGE), ...]
```

### W0.2.2 Two-Stage Canonical Pipeline

The canonical deduplication engine uses a two-stage pipeline:

```
DomainEvidence[]
        ↓
classifyReasoningEvidence
        ↓
WeightedReasoningEvidence[] (with identityKey derived from provenance/ruleId + planet/house)
        ↓
deduplicateReasoningEvidence
        ↓
CanonicalReasoningEvidence[] (grouped by identityKey, with representativeOccurrenceId + sourceIds)
```

Stage 1: `classifyReasoningEvidence` (reasoningHierarchy.ts)
- Derives identityKey from provenance if available, otherwise from ruleId + planet/house
- Converts DomainEvidence → WeightedReasoningEvidence
- Computes layer, direction, strength, and weight

Stage 2: `deduplicateReasoningEvidence` (deduplicateEvidence.ts)
- Groups evidence by identityKey
- Merges conflicting directions and strengths
- Tracks occurrenceCount and sourceIds
- Exposes representativeOccurrenceId as a deterministic real occurrence ID (first sorted source occurrence), never as the semantic identity
- canonicalToWeighted restores WeightedReasoningEvidence.evidenceId from representativeOccurrenceId while retaining identityKey separately
- Rejects duplicate occurrence IDs before grouping; occurrenceCount counts valid unique occurrences
- Returns MAX weight (never sum)
- Sorts deterministically by identityKey

### W0.2.3 Direction Merge Table

The canonical direction merge table (mergeEvidenceDirection):

```
SUPPORT + SUPPORT → SUPPORT
CHALLENGE + CHALLENGE → CHALLENGE
SUPPORT + CHALLENGE → MIXED (either order)
MIXED + anything → MIXED
NEUTRAL + X → X
UNAVAILABLE + X → X (UNAVAILABLE never becomes negative/positive on its own)
```

### W0.2.4 Strength Merge (MAX Rule)

Evidence strength merge (mergeEvidenceStrength) uses MAX on the ordered scale:

```
WEAK < MODERATE < STRONG < VERY_STRONG

WEAK + STRONG → STRONG (not VERY_STRONG)
MODERATE + VERY_STRONG → VERY_STRONG
```

Duplicate occurrences do NOT increase evidentiary weight — the max single-occurrence weight is retained.

### W0.2.5 Determinism Guarantee

The canonical pipeline guarantees deterministic output:

- Evidence is sorted by identityKey in the final result
- Canonical layer selection uses fixed precedence order: PRIMARY_PROMISE > SECONDARY_SUPPORT > MODIFIER > YOGA > VARGA > DASHA > TRANSIT
- sourceIds and relatedEvidenceIds are sorted alphabetically
- Statement selection uses highest weight, tie-break by evidenceId localeCompare
- deduplicateReasoningEvidence(input) twice yields identical deep-equal results
- Input order does not affect output: deduplicateReasoningEvidence([A,B]) === deduplicateReasoningEvidence([B,A])

### W0.2.6 Identity Mechanism Resolution

The codebase contains TWO identity mechanisms that serve different purposes:

1. **`buildEvidenceIdentityKey`** (evidenceIdentity.ts) — The single canonical dedup identity mechanism. Used by `classifyReasoningEvidence` to derive identityKey for canonical deduplication. Based on domain, axis, source, ruleId, subjectKey, and objectKey. Excludes effect/strength to enable semantic identity-based deduplication.

2. **`getEvidenceIndependenceKey`** (ManifestationMode.ts) — A distinct, non-competing manifestation-scoping heuristic. Used to group evidence for manifestation independence analysis (Spec §12). Based on sourceType, base ruleId, source, phase, planet, and house. Answers a different question ("are these evidence items independent factors?") than dedup identity ("are these the same semantic fact?").

These mechanisms are complementary and do not violate the "one canonical dedup mechanism" invariant:
- `buildEvidenceIdentityKey` is the authoritative dedup identity for the canonical pipeline
- `getEvidenceIndependenceKey` is a separate heuristic for manifestation status resolution
- They operate at different layers and answer different questions
- The existence of `getEvidenceIndependenceKey` does not create a competing dedup implementation

### W0.2.7 Contract Test Coverage

The canonical evidence identity and deduplication contract is validated by `src/domain/reasoning/canonicalEvidenceIdentity.contract.test.ts`, which tests spec §16 groups A–J:

- A: same identity + same direction → one canonical record
- B: SUPPORT + CHALLENGE (same identityKey) → direction MIXED, occurrenceCount 2
- C: SUPPORT weight 3 + CHALLENGE weight 2 → MIXED, canonical weight 3 (never 5)
- D: both occurrence ids survive in sourceIds
- E: identityKey(SUPPORT) === identityKey(CHALLENGE) while occurrence ids differ
- F: order independence — dedup([A,B]) deep-equals dedup([B,A])
- G: three occurrences (SUPPORT 3, SUPPORT 2, CHALLENGE 1) → MIXED, weight 3, occurrenceCount 3
- H: false-dedup protection — different ruleId produces different identityKeys

## W0.4 — Canonical Evidence Identity Contract

### W0.4.1 Central Invariant

The canonical evidence identity engine enforces one fundamental invariant:

```
ONE SEMANTIC FACT → ONE identityKey → MANY OCCURRENCES → sourceIds[]
```

A single semantic astrological fact (e.g., "Jupiter aspects the 10th house") is represented by exactly one semantic identity (identityKey). This fact may appear multiple times across different layers, representations, or reasoning passes (many occurrences). All occurrence IDs are preserved in the sourceIds array for provenance traceability.

Example from C4 MIXED evidence:
- One semantic fact: Jupiter's relationship to the 10th house
- One identityKey: `CW-CAREER-NATAL-D1-JUPITER_10TH_ASPECT-JUPITER-HOUSE_10`
- Two occurrences: one SUPPORTING, one CHALLENGING
- sourceIds: `[occurrenceId(SUPPORT), occurrenceId(CHALLENGE)]`
- occurrenceCount: 2

This invariant prevents duplicate representations of the same underlying fact from independently contributing to the Career conclusion.

### W0.4.2 Three Identity Levels

Per W0.2.1, the canonical evidence identity engine operates at three distinct identity levels:

1. **Occurrence ID (evidenceId)** — Unique identifier for each evidence occurrence. Includes effect/strength in the identifier. Format: `CW-<DOMAIN>-<AXIS>-<SOURCE>-<RULE_ID>-<SUBJECT_KEY>[-<OBJECT_KEY>]-<EFFECT>-<STRENGTH>`

2. **Semantic Identity Key (identityKey)** — Canonical semantic identity. Excludes effect/strength to enable identity-based deduplication. Same fact with different direction/strength shares the same identityKey. Format: `CW-<DOMAIN>-<AXIS>-<SOURCE>-<RULE_ID>-<SUBJECT_KEY>[-<OBJECT_KEY>]`

3. **Source IDs (sourceIds)** — Array of all occurrence IDs that were merged into the canonical fact. Provides provenance traceability to original input evidence items.

Relationship:
```
occurrenceId(SUPPORT) != occurrenceId(CHALLENGE)
identityKey(SUPPORT) == identityKey(CHALLENGE)
sourceIds = [occurrenceId(SUPPORT), occurrenceId(CHALLENGE), ...]
```

**Critical distinction:** Semantic identity (identityKey) != occurrence identity (evidenceId). The same semantic fact can have multiple occurrence IDs (different directions, strengths, layers) but must share one identityKey.

### W0.4.3 DomainEvidence Envelope Contract

The canonical evidence envelope is defined in `src/domain/interpretation/DomainEvidence.ts` and `DomainInterpretationTypes.ts`. The field-by-field contract:

- **id / evidenceId** — Occurrence identifier. Includes effect/strength for generated IDs; producer-supplied IDs are preserved. Distinct for each occurrence of the same semantic fact.
- **provenance.evidenceId** — Must equal DomainEvidence.id for provenance-backed Career/Wealth evidence; it is not identityKey.

- **ruleId** — Canonical rule identifier. Preserved from first occurrence during deduplication. Does not vary across occurrences of the same semantic fact.

- **identityKey** — Derived semantic identity key. Computed by `buildEvidenceIdentityKey` (evidenceIdentity.ts) based on domain, axis, source, ruleId, subjectKey, and objectKey. Excludes effect/strength. Same for all occurrences of the same semantic fact.

- **rootEvidenceIds** — Optional canonical semantic identityKey references to root facts this occurrence depends on. Root links are distinct from relatedEvidenceIds/sourceIds and must resolve to identityKey values in the same domain evidence graph.

- **provenance** — EvidenceProvenance object with fields:
  - evidenceId: occurrence ID, equal to DomainEvidence.id
  - domain: EvidenceDomain (CAREER/WEALTH)
  - axis: EvidenceAxis (NATAL/DASHA/TIMING)
  - source: EvidenceSource (D1/D2/D10/DASHA/TRANSIT/C4_STRUCTURAL_REASONING)
  - effect: EvidenceEffect (SUPPORT/CHALLENGE/NEUTRAL/MIXED/UNAVAILABLE)
  - strength: EvidenceStrength (PRIMARY/STRONG/MODERATE/WEAK)

- **polarity** — EvidencePolarity from DomainEvidence. EXACTLY three values:
  - SUPPORTING
  - CHALLENGING
  - NEUTRAL

  Note: MIXED and UNAVAILABLE exist only at the reasoning-direction level (ReasoningDirection in reasoningTypes.ts), not at the DomainEvidence.polarity level. Reference W0.2.3 direction merge table.

- **strength** — EvidenceStrength from DomainEvidence. Ordered scale:
  - VERY_STRONG
  - STRONG
  - MODERATE
  - WEAK

- **weight** — Reasoning-derived composite weight (layerWeight * strengthWeight). MAX-not-SUM: duplicate occurrences do not increase evidentiary weight; the max single-occurrence weight is retained. Explicitly "weight is not identity" — weight varies by layer/strength but does not affect semantic identity.

- **role** — EvidenceRole from DomainEvidence. Five values:
  - PRIMARY
  - SECONDARY
  - MODIFIER
  - CONFIRMATION
  - TIMING

  **CRITICAL DISTINCTION:** EvidenceRole (DomainEvidence.role field, 5 values) is NOT the same as ReasoningLayer (PRIMARY_PROMISE/SECONDARY_SUPPORT/MODIFIER/YOGA/VARGA/DASHA/TRANSIT, 7 values used for layer precedence in deduplicateReasoningEvidence). Do not document the layer set as if it were the role union.

- **phase** — EvidencePhase from DomainEvidence. Examples:
  - NATAL_PROMISE
  - DASHA_ACTIVATION
  - TRANSIT_TRIGGER
  - VARGA_CONFIRMATION
  - MODIFIER

- **source** — EvidenceSource from DomainEvidence. Examples:
  - D1
  - D2
  - D10
  - DASHA
  - TRANSIT
  - C4_STRUCTURAL_REASONING

### W0.4.4 Subject/Object Identity Derivation

Subject and object identity are derived in `classifyReasoningEvidence` (reasoningHierarchy.ts) and feed into `buildEvidenceIdentityKey`:

- **subjectKey** — Derived from planet field (e.g., JUPITER, SATURN) or house alone (e.g., HOUSE_10). Deterministic and normalized. Must not invent new subject vocabulary.

- **objectKey** — Derived from house field when planet is also present (e.g., HOUSE_10). Optional for facts without an object.

Derivation logic (classifyReasoningEvidence):
- planet + house → subjectKey = planet, objectKey = HOUSE_<house>
- planet only → subjectKey = planet, objectKey = undefined
- house only → subjectKey = HOUSE_<house>, objectKey = undefined
- neither → fallback to occurrence ID, subjectKey = UNKNOWN

Subject/object must be deterministic and normalized. The identity key construction uses these subject/object keys to distinguish semantic facts (e.g., JUPITER/HOUSE_10 vs JUPITER/HOUSE_7 are different semantic facts).

### W0.4.5 Root Evidence Link (A03)

A03 implements root-fact dependency links without changing the W0.4 three-level identity contract.

- `identityKey` remains the semantic/root identity of the evidence fact.
- `id` and `provenance.evidenceId` remain occurrence identity and must be equal for provenance-backed Career/Wealth evidence.
- `relatedEvidenceIds` and aggregated `sourceIds` remain producer/source occurrence provenance.
- `rootEvidenceIds` is a separate optional array containing canonical semantic `identityKey` references for the root facts that a derived occurrence depends on.
- Root links must resolve against semantic identity keys in the same domain evidence graph. An occurrence ID or producer source ID is not a valid root reference.
- Root links are normalized, unique, sorted, immutable and may not point to the occurrence's own semantic identity.
- Root-link graphs must be acyclic; multi-node dependency cycles are rejected.
- Missing root links are not fabricated. A root occurrence may legitimately have an empty/absent `rootEvidenceIds` array.
- The canonical Career mapper validates root links and the Career evidence-continuity gate fails on unresolved root references.
- The Wealth evidence mapper applies the same root-link validation when a Wealth producer supplies explicit root references.

C9 already produces `natalRootIds`; A03 corrects these to reference natal `identityKey` values rather than natal occurrence `evidenceId` values, and projects them into `DomainEvidence.rootEvidenceIds`. C10 root references are projected when present; the current D10 producer does not fabricate natal links.

### W0.4.6 Reference to Existing Identity & Dedup Mechanisms

W0.4 references (does not restate in full) the existing mechanisms documented in W0.2:

- **W0.2.3 Direction Merge Table** — SUPPORT + CHALLENGE → MIXED, with full merge rules for all direction combinations.

- **W0.2.4 MAX-Strength Rule** — Evidence strength merge uses MAX on the ordered scale (WEAK < MODERATE < STRONG < VERY_STRONG). Duplicate occurrences do NOT increase evidentiary weight.

- **W0.2.5 Determinism Guarantee** — Evidence sorted by identityKey, fixed layer precedence, sorted sourceIds/relatedEvidenceIds, input-order independence.

- **W0.2.6 Identity Mechanism Resolution** — Two complementary mechanisms:
  - `buildEvidenceIdentityKey` — Canonical dedup identity (evidenceIdentity.ts)
  - `getEvidenceIndependenceKey` — Separate manifestation-scoping heuristic (ManifestationMode.ts)
  - They serve different purposes and do not violate the "one canonical dedup mechanism" invariant.

### W0.4.7 Source/Phase/Role Preservation Through Dedup

Current behavior from `deduplicateReasoningEvidence` (deduplicateEvidence.ts):

- **Canonical layer selection** — Deterministic based on fixed precedence order: PRIMARY_PROMISE > SECONDARY_SUPPORT > MODIFIER > YOGA > VARGA > DASHA > TRANSIT. The highest-precedence layer present in the occurrence set becomes the canonical layer.

- **Layers set retention** — The `layers` field in CanonicalReasoningEvidence contains the full set of all occurrence layers, sorted by precedence. This preserves which layers contributed to the canonical fact.

- **ruleId preservation** — Taken from the first occurrence with a ruleId. Not merged or changed.

- **representativeOccurrenceId** — The lexicographically first real occurrence ID in the canonical group. It is used when converting the aggregate back to WeightedReasoningEvidence; it is never set to identityKey.
- **sourceIds preservation** — All distinct occurrence IDs are accumulated and sorted alphabetically. Provides complete provenance traceability.
- **rootEvidenceIds preservation** — Canonical root identity references are unioned, sorted, and retained separately from occurrence/source provenance.
- **Duplicate occurrence guard** — Repeated occurrence IDs fail closed before canonical grouping; they cannot inflate occurrenceCount.

- **role/phase/source preservation** — The current implementation does NOT merge role, phase, or source fields. The canonical record's role/phase/source values come from the selected canonical layer (the highest-precedence occurrence). This is the actual current behavior; W0.4 does not introduce a new merge rule for these fields.

### W0.4.8 Invariants Checklist

W0.4 establishes the following invariants:

- [ ] ONE SEMANTIC FACT → ONE identityKey → MANY OCCURRENCES → sourceIds[]
- [ ] Semantic identity (identityKey) != occurrence identity (evidenceId)
- [ ] identityKey excludes effect/strength to enable semantic deduplication
- [ ] occurrenceId includes effect/strength to distinguish occurrences
- [ ] EvidenceRole (5 values) != ReasoningLayer (7 values) — distinct concepts
- [ ] polarity is exactly SUPPORTING/CHALLENGING/NEUTRAL (MIXED/UNAVAILABLE are reasoning-direction only)
- [ ] weight is MAX-not-SUM (duplicate occurrences do not increase weight)
- [ ] subject/object identity is deterministic and normalized
- [x] rootEvidenceIds is a separate, validated link to canonical semantic identityKey values (A03)
- [ ] source/phase/source preservation follows actual deduplicateReasoningEvidence behavior
- [ ] buildEvidenceIdentityKey is the canonical dedup identity mechanism
- [ ] getEvidenceIndependenceKey is a separate heuristic (not a competing dedup implementation)

### W0.4.9 Contract Test Coverage (Extended)

The canonical evidence identity contract is validated by `src/domain/reasoning/canonicalEvidenceIdentity.contract.test.ts`, which tests spec §16 groups A–L:

- A: same identity + same direction → one canonical record
- B: SUPPORT + CHALLENGE (same identityKey) → direction MIXED, occurrenceCount 2
- C: SUPPORT weight 3 + CHALLENGE weight 2 → MIXED, canonical weight 3 (never 5)
- D: both occurrence ids survive in sourceIds
- E: identityKey(SUPPORT) === identityKey(CHALLENGE) while occurrence ids differ
- F: order independence — dedup([A,B]) deep-equals dedup([B,A])
- G: three occurrences (SUPPORT 3, SUPPORT 2, CHALLENGE 1) → MIXED, weight 3, occurrenceCount 3
- H: false-dedup protection — different ruleId produces different identityKeys
- K: false-dedup protection — different object (house) produces different identityKeys (same ruleId + same planet, different house → not merged)
- L: false-dedup protection — different subject (planet) produces different identityKeys (same ruleId + different planet, same house → not merged)

## W0.5 — Test Gates

### W0.5.1 Six Test Gates

The canonical Career pipeline validation uses six test gates:

1. **TypeScript Compilation** — Verify all TypeScript code compiles without errors. This catches type mismatches, missing imports, and syntax errors before runtime.

2. **Changed-Module Unit Tests** — Run unit tests for modules that were changed in the current PR. This validates that changes do not break existing functionality at the module level.

3. **Career Integration Tests** — Run integration tests for the Career domain. This validates that the Career pipeline produces correct results end-to-end, including evidence flow through C4–C11.

4. **Determinism** — Verify that the canonical pipeline produces deterministic output. Run deduplicateReasoningEvidence(input) twice and verify deep-equal results. Verify input-order independence (dedup([A,B]) === dedup([B,A])).

5. **Golden Tests** — Compare current output against golden fixtures for Career and Wealth domains. Existing fixtures:
   - `src/domain/career/career-v2-golden.fixture.ts`
   - `src/domain/wealth/wealth-v2-golden.fixture.ts`

   Golden tests validate that changes do not unexpectedly alter canonical outputs for known inputs.

6. **Legacy-vs-Canonical Comparison** — Compare legacy Product A output with canonical Product B output. This is a semantic-dimension comparison, not JSON===JSON. Parity is allowed (canonical may differ from legacy while still being correct). Hybrid authority is forbidden — cross-reference §4.3. The comparison must explain differences and classify them as:

   - Acceptable parity (canonical correct, legacy outdated/incorrect)
   - Acceptable improvement (canonical fixes legacy bug)
   - Regression (canonical breaks working legacy behavior)
   - Inconclusive (requires manual review)

### W0.5.2 Gate Applicability Matrix

| Gate | W0.1–W0.4 | W1+ |
|------|----------|-----|
| TypeScript Compilation | Required | Required |
| Changed-Module Unit Tests | Required | Required |
| Career Integration Tests | Required | Required |
| Determinism | Required | Required |
| Golden Tests | Optional (if no canonical output changes) | Required |
| Legacy-vs-Canonical Comparison | Optional (if no legacy integration) | Required |

W0.1–W0.4 are foundational contract work without canonical output changes, so golden tests and legacy comparison are optional. W1+ changes canonical outputs, so all six gates are required.

### W0.5.3 Failure Policy

- **TypeScript Compilation** — Hard stop. Must fix compilation errors before proceeding.

- **Changed-Module Unit Tests** — Hard stop. Must fix failing unit tests before proceeding.

- **Career Integration Tests** — Hard stop. Must fix failing integration tests before proceeding.

- **Determinism** — Hard stop. Must fix non-deterministic behavior before proceeding.

- **Golden Tests** — Requires explained approval. If golden tests fail:
  - Explain why the change is correct (golden fixture may be outdated)
  - Update golden fixture if appropriate
  - Document the rationale for the change
  - Obtain approval before proceeding

- **Legacy-vs-Canonical Comparison** — Explain → classify → approve/fix:
  - Explain all semantic differences between legacy and canonical outputs
  - Classify each difference as acceptable parity, improvement, regression, or inconclusive
  - Fix regressions or inconclusive cases
  - Obtain approval for acceptable parity/improvement cases
  - Hybrid authority is forbidden — do not silently combine legacy and canonical

### W0.5.4 "Do Not Claim Green" Discipline

Report per-command PASS/NOT RUN/NOT VERIFIED honestly. Do not claim repository-wide green status without actually running and passing the commands.

- **PASS** — Command executed and all tests passed
- **NOT RUN** — Command was not executed (e.g., dependencies not installed, test not applicable)
- **NOT VERIFIED** — Command executed but results were not verified (e.g., timeout, environment issue)

Example honest reporting:
```
npm run lint: PASS
npm run test: NOT RUN (dependencies not installed)
npm run build: PASS
```

Do not claim "all tests pass" if tests were not actually run. Do not claim "build succeeded" if build was not executed.

### W0.5.5 Dasha/D10/Transit Independence Requirements

As W1 acceptance gates, changes to Dasha, D10, or transit modules must not create natal Career promise. Cross-reference existing boundary documentation:

- **§3.4 Dasha Boundary** — Dasha is an activation layer, not a natal Career promise engine. Dasha identifies WHEN and HOW the natal Career promise activates, but does not independently establish Career promise.

- **§3.5 D10 Boundary** — D10 is a qualification/confirmation layer, not a natal Career promise engine. D10 qualifies and confirms Career potential from the natal foundation, but does not independently establish Career promise.

- **§3.6 Timing Boundary** — Transit timing is a timing layer, not a natal Career promise engine. Transit identifies WHEN Career themes manifest, but does not independently establish Career promise.

Validation: After changes to Dasha/D10/transit, verify that natal Career promise (C4–C8) remains unchanged. The canonical pipeline must preserve the boundary: natal foundation → Career promise → activation/qualification/timing.

### W0.5.6 Definition-of-Done Checklist

W0.5 Definition-of-Done (mirroring spec §43):

- [ ] TypeScript compilation passes
- [ ] Changed-module unit tests pass
- [ ] Career integration tests pass
- [ ] Determinism verified (dedup is deterministic, input-order independent)
- [ ] Golden tests pass OR explained and approved
- [ ] Legacy-vs-Canonical comparison completed and classified
- [ ] Dasha/D10/Transit independence verified (no natal Career promise creation)
- [ ] All W0.4 invariants satisfied
- [ ] All boundary conditions preserved (Dasha/D10/Timing as layers, not promise engines)
- [ ] No hybrid authority (single documented source of truth)
- [ ] No double-counting (identityKey dedup respected)
- [ ] Documentation updated (W0.4/W0.5 sections reflect actual implementation)
- [ ] Honest reporting of test results (PASS/NOT RUN/NOT VERIFIED)
- I: deduplicateReasoningEvidence([]) returns [] (missing evidence is not negative evidence)
- J: merging preserves ruleId, sourceIds, provenance-derived identityKey

## P2-02 — Career House Network Detection

### P2-02.1 Purpose

P2-02 implements the network detection layer that consumes the P2-01 `CareerAstroGraph` and emits `CareerHouseNetwork[]`. This is a structural, deterministic adapter that:
- Detects house networks from graph topology
- Classifies network topology (DIRECT_LINK, CHAIN, TRIANGLE, LOOP, STAR, CLUSTER)
- Resolves network direction (FORWARD, REVERSE, BIDIRECTIONAL)
- Preserves provenance without fabrication
- Does NOT perform pattern classification or semantic interpretation (owned by P2-03)

### P2-02.2 Pipeline Position

```
CareerAstroGraph (P2-01)
        ↓
    House Projection
        ↓
  Topology Detection
        ↓
CareerHouseNetwork[] (P2-02)
        ↓
Pattern Classification (P2-03, future)
```

### P2-02.3 Connection Kinds

**DIRECT Connection**
- Both endpoints are houses
- OR explicit house-linking relationship (e.g., LORD_OF from house to house via planet)

**SHARED_PARTICIPANT Connection**
- Houses connected only via a shared planet node
- Pairwise projection: e.g., Saturn→6 and Saturn→10 yields 6–10 SHARED_PARTICIPANT

### P2-02.4 Topology Precedence Order (Strict)

1. **DIRECT_LINK** (2 nodes) - Simplest case
2. **TRIANGLE** (3 nodes, all degree 2) - Checked before LOOP because a triangle is also a loop
3. **LOOP** (≥3 nodes, all degree 2) - But not a triangle
4. **STAR** (one node of degree n-1, rest degree 1)
5. **CHAIN** (exactly two degree-1, rest degree-2)
6. **CLUSTER** (fallback for any other configuration)

The TRIANGLE → LOOP precedence is semantically required: a triangle is technically a loop (all nodes have degree 2), but we classify it as TRIANGLE for its special significance.

### P2-02.5 Boundary Enforcement

The network detection layer must NOT import from:
- `careerDasha`
- `careerD10`
- `careerFinalSynthesis`
- `careerExpression*`
- `domain/timing`

This is enforced via architectural comments in each module file.

### P2-02.6 No Classification Boundary

P2-02 is structural only. It does NOT:
- Classify semantic patterns (owned by P2-03)
- Calculate scores or confidence
- Produce predictions or qualifications
- Depend on C5–C11/Dasha/D10/Timing

The detection layer answers "what houses are connected and how" (structural topology), while P2-03 will answer "what does this network mean for Career" (semantic classification).

## W0.3 — Career Semantic Ownership

### W0.3.1 Ownership Table

One canonical owner per Career semantic concept, using the numbering established in §2.3:

| Semantic Concept | Canonical Owner | Module/Component |
|------------------|-----------------|------------------|
| Career house structure and C4 structural evidence | C4 | `careerStructuralReasoning` |
| Planetary relevance semantics | C5 | `careerPlanetaryRelevance` |
| Planetary condition evaluation | C6 | `careerPlanetaryCondition` |
| Lord relationship semantics | C7 | `interpretCareerLordRelationship` |
| Career expression | C8 | `careerExpression` |
| Dasha activation | C9 | `careerDashaActivation` |
| D10 qualification | C10 | `careerD10Qualification` |
| Timing | Timing layer | Transit timing synthesis |
| Final conclusion | C11 | `careerFinalSynthesis` |
| Evidence identity | DomainEvidence | Canonical evidence envelope |
| Evidence normalization/deduplication | deduplicateReasoningEvidence | Canonical evidence deduplication pipeline |
| Reasoning trace | Canonical Career reasoning trace | Trace/provenance assembly layer |
| UI explanation | Presentation layer | Display formatting |
| AI explanation | AI layer | AI-specific interpretation |

### W0.3.2 Central Invariant

ONE SEMANTIC CONCEPT → ONE AUTHORITY → ONE CANONICAL RESULT → MANY CONSUMERS

No module may independently recalculate another module's owned concept. Each semantic concept has exactly one authoritative producer. Other modules may consume the canonical result but must not produce their own version of the same concept.

### W0.3.3 Dependency Direction

Intended semantic dependency flow (not a linear implementation order):

```
C4 → C5 → C6 → C7 → Natal Career → C8 → {C9, C10, Timing} → C11
```

This represents the semantic dependency relationship between concepts. It does NOT prescribe a strict linear build order — actual implementation dependencies form a graph as documented in §5.7 (lines 220–239). Migration must respect the actual dependency graph rather than imposing a false linear chain.

### W0.3.4 Per-Owner Boundary Notes

**C4 `careerStructuralReasoning`**
- Owns: Career house structure and C4 structural evidence
- Must NOT: Recalculate planetary relevance, condition, or lord relationships delegated to C5–C7
- Note: Currently additively integrated (see §2.5 migration state)

**C5 `careerPlanetaryRelevance`**
- Owns: Career planetary relevance semantics, including relevance classification/scoring where applicable
- Must NOT: Independently establish Career structural facts (owned by C4) or bypass C4 relevance gating
- Note: Relevance gates C6 condition evaluation

**C6 `careerPlanetaryCondition`**
- Owns: Planetary condition evaluation
- Must NOT: Operate without C5 relevance gating; must not become a second relevance source
- Note: Condition is relevance-gated by C5

**C7 `interpretCareerLordRelationship`**
- Owns: Lord relationship semantics
- Must NOT: Recalculate structural reasoning (C4) or bypass C5/C6 relevance/condition gates

**C8 `careerExpression`**
- Owns: Career expression modes
- Must NOT: Become a second natal-promise source; must operate on natal Career foundation from C4–C7
- Note: Expression modes qualify the natal Career promise, not replace it

**C9 `careerDashaActivation`**
- Owns: Dasha activation insights
- Must NOT: Create natal Career promise; must operate as activation layer on natal foundation
- Note: See §3.4 Dasha Boundary — Dasha is an activation layer, not a natal Career promise engine

**C10 `careerD10Qualification`**
- Owns: D10 qualification insights
- Must NOT: Create natal Career promise; must operate as qualification layer on natal foundation
- Note: See §3.5 D10 Boundary — D10 is a qualification layer, not a natal Career promise engine

**Timing layer**
- Owns: Transit timing synthesis
- Must NOT: Create natal Career promise; must operate as timing layer on natal foundation
- Note: See §3.6 Timing Boundary — Transit timing is a timing layer, not a natal Career promise engine

**C11 `careerFinalSynthesis`**
- Owns: Final Career synthesis
- Must NOT: Silently recalculate C4–C10 concepts; must synthesize from canonical outputs of upstream modules
- Note: C11 is the final decision point that consumes, not replaces, upstream authority

**DomainEvidence**
- Owns: Canonical evidence identity and deduplication
- Must NOT: Allow duplicate representations of the same semantic fact; must enforce identityKey-based dedup
- Note: See W0.2 for canonical evidence identity contract

**Evidence normalization/deduplication**
- Owns: Canonical evidence deduplication pipeline (deduplicateReasoningEvidence)
- Must NOT: Allow silent double-counting; must preserve sourceIds and occurrenceCount
- Note: See W0.2.2 for two-stage canonical pipeline

**Canonical Career reasoning trace**
- Owns: Trace/provenance assembly layer for complete Career reasoning chain
- Must NOT: Conflate evidence deduplication with full reasoning chain assembly
- Note: Trace assembly spans C4→C5→C6→C7→Natal Career→C8→{C9,C10,Timing}→C11

**Presentation layer (UI)**
- Owns: Display formatting and user-facing explanation
- Must NOT: Independently compute Career semantics; must consume canonical output from C4–C11
- Note: UI is a consumer, not a producer, of Career semantics

**AI layer**
- Owns: AI-specific interpretation formatting
- Must NOT: Independently compute Career semantics; must consume canonical output from C4–C11
- Note: AI is a consumer, not a producer, of Career semantics

## W1.2 — CareerNatalAnalysis.relevance Wiring (Deferred)

### W1.2.1 W1.2 Scope

W1.2 delivers the C5 adapter (`careerPlanetaryRelevanceIntegration.ts`) that builds `CareerPlanetaryRelevanceContext` objects from a `Horoscope` and C4 `CareerStructuralReasoning`, then delegates to the existing C5 `interpretCareerPlanetaryRelevanceBatch`.

### W1.2.2 Wiring Decision

The aggregate population of `CareerNatalAnalysis.relevance` is **deferred to a later wave**. W1.2 delivers only the C5 adapter implementation and does not wire the adapter output into `createCareerNatalAnalysis` at the intended aggregation site.

### W1.2.3 Rationale

The adapter implementation requires validation against real engine-produced Horoscope data before production wiring. Additionally, the aggregation site (likely in `CareerDomainInterpreterV2` or a dedicated career natal analysis builder) requires careful coordination with existing evidence flow to maintain the canonical evidence identity contract (W0.2/W0.4).

### W1.2.4 Future Work

A future wave will:
1. Validate the adapter against production Horoscope data
2. Identify the correct aggregation site for `CareerNatalAnalysis.relevance`
3. Wire `buildCareerPlanetaryRelevance` output into the aggregation flow
4. Update this contract document to reflect the completed wiring

### W1.2.5 Constraints

No changes to `CareerDomainInterpreterV2` production authority are made in W1.2. The C5 adapter remains available for testing and validation but is not yet integrated into the production Career pipeline.

### W1.2.6 Single Source of Truth

C5 uses `natalGrahaDrishti` as the canonical natal aspect source (aligned with C4). The legacy `grahaDrishti` field is not consulted by C5 and must not contribute to planetary relevance. This ensures consistency with the C4 canonical decision and eliminates dual-source ambiguity in aspect calculations.

## W1.3 — C10 D10 Qualification Integration

### W1.3.1 W1.3 Scope

W1.3 delivers the C10 canonical integration adapter (`careerD10Integration.ts`) that wraps the existing C10 semantic engine (`careerD10Qualification.ts`) with proper canonical typing, evidence canonicalization, and conflict detection.

This is an adapter-only wave:
- Adds canonical types (`careerD10CanonicalTypes.ts`) per spec §4
- Adds canonical integration adapter (`careerD10Integration.ts`) following C9 pattern
- Adds comprehensive test coverage (`careerD10Integration.test.ts`) with test groups A–O plus real-engine test
- Does NOT modify `careerD10Qualification.ts`, `careerD10QualificationRules.ts`, or `careerD10QualificationTypes.ts`
- Does NOT delete `src/domain/career/d10/*` (legacy D10 manifestation logic)
- Does NOT change any production reasoning-version label

### W1.3.2 Adapter Implementation

The adapter implements the following components:

**Canonical Types (`careerD10CanonicalTypes.ts`):**
- `CareerD10CanonicalAvailability` - AVAILABLE or UNAVAILABLE
- `CareerD10CanonicalRelationship` - REINFORCES, QUALIFIES, MODIFIES, CONFLICTS, PRESERVES, UNAVAILABLE
- `CareerD10CanonicalProvenance` - Evidence provenance with source tracking (source: 'C10_D10', ruleIds, sourceIds, natalRootIds)
- `CareerD10CanonicalEvidence` - Canonical evidence with identityKey/id separation
- `CareerD10Conflict` - Conflict detection for evidence
- `CareerD10ExpressionQualificationCanonical` - Expression qualification
- `CareerD10CanonicalAnalysis` - Final canonical analysis (no dasha/timing/C11 fields)

**Integration Adapter (`careerD10Integration.ts`):**
- `CareerD10IntegrationInput = { horoscope: Horoscope; natal: CareerNatalAnalysis; expression: CareerExpressionAnalysis }`
- C10 is parallel to C9 (no Dasha dependency)
- `mapD10Condition(dignity: DignityStatus | undefined): CareerPlanetaryCondition` - Maps dignity to condition:
  - EXALTED|OWN_SIGN|MOOLATRIKONA → STRONG
  - DEBILITATED → AFFLICTED
  - GREAT_FRIEND_SIGN|FRIEND_SIGN → MODERATE
  - ENEMY_SIGN|GREAT_ENEMY_SIGN → WEAK
  - Default (incl. NEUTRAL|NEUTRAL_SIGN|undefined) → UNAVAILABLE
- `CANONICAL_D10_PLANETS` - Frozen planet order (SUN…KETU)
- `buildD10PlanetContexts(horoscope)` - Reads D10 planets from divisionalInterpretation, sets natalHouse: 0 (placeholder)
- `buildD10HouseContexts(horoscope)` - Reads D10 houses with real occupants/tenantConditions
- `buildCareerD10Context(input)` - Builds context per spec §10
- `resolveCanonicalRelationship(effect)` - Maps effects to relationships
- `buildD10EvidenceIdentityKey(source, role)` - Evidence identity key generation (excludes direction/effect/strength; format: CAREER_D10:<source>:<role>)
- `canonicalizeEvidence(evidence, result)` - Canonical evidence attachment with result.d10Effect/d10Strength, dedup by identityKey, sort by identityKey.localeCompare
- `buildD10Conflicts(canonicalEvidence)` - Conflict detection (SUPPORT vs CHALLENGE for same identityKey, weights are MAX single-occurrence weight)
- `resolveExpressionRelationship(expression, d10Direction)` - Expression relationship resolution
- `qualifyExpression(expression, result)` - Expression qualification (C10 only qualifies existing C8 expressions)
- `resolveAvailability(result)` - Availability resolution
- `resolveNatalRootEvidenceIds` - Conservative empty array (mirror C9)
- `buildCareerD10Analysis(input)` - Main public function

### W1.3.3 Key Design Decisions

**Canonical Integration Pattern**: C10 is an adapter-only wave that wraps the existing C10 semantic engine without modifying it. This preserves the existing implementation while providing a canonical interface.

**Parallel to C9**: C10 consumes `Horoscope` + `CareerNatalAnalysis` + C8 `CareerExpressionAnalysis`, but does NOT include C9/Dasha input. C10 is parallel to C9 in the layering: Natal foundation → Career promise → Expression → {C9 Dasha, C10 D10} → C11. C10 remains parallel to C9 (no Dasha dependency in the canonical adapter).

**Qualifies but Never Creates**: C10 only qualifies existing C8 expressions; it never invents new expressions from D10 alone. This preserves natal C4–C7 authority.

**Evidence IdentityKey vs ID**: Canonical evidence uses separate identityKey (semantic identity) and id (occurrence identity) for proper deduplication and traceability. Format: identityKey = `CAREER_D10:<source>:<role>` (direction/effect/strength are occurrence/result attributes, not identity), id = `identityKey:<direction>:<d10Effect>:<d10Strength>`.

**Root Evidence Empty**: `resolveNatalRootEvidenceIds` returns an empty array (conservative approach, mirror C9) since WeightedReasoningEvidence does not expose structured planet/subject fields.

**Missing D10 ≠ Negative D10**: When D10 data is unavailable, C10 returns `UNAVAILABLE` for availability/d10Direction/d10Effect but preserves natal direction/strength. Missing evidence is not negative evidence.

**mapD10Condition Decision**: Neutral dignity (NEUTRAL, NEUTRAL_SIGN, undefined) maps to `UNAVAILABLE` condition, not `MODERATE`. This is a conservative decision: neutral dignity does not imply moderate planetary condition.

**NatalHouse Placeholder**: The `natalHouse` field in `CareerD10PlanetContext` is set to 0 as a documented placeholder for future migration. The preferred future type is `natalHouse?: number` / `number | undefined` meaning genuinely unavailable. Real natal house mapping is deferred.

**Canonical Dedup**: Canonical C10 evidence deduplication operates in two stages:
1. `buildCanonicalOccurrences` - Builds raw canonical occurrences (one per source occurrence) with individual direction, weight, id, and statement preserved.
2. `dedupCanonicalEvidence` - Deduplicates by identityKey, resolving combined semantic state:
   - Direction: SUPPORT+SUPPORT→SUPPORT, CHALLENGE+CHALLENGE→CHALLENGE, SUPPORT+CHALLENGE→MIXED, MIXED+anything→MIXED
   - Weight: Math.max(existing.weight, incoming.weight) (MAX-not-SUM)
   - id: Recomputed to reflect the resolved (possibly MIXED) state
   - sourceIds, ruleIds, natalRootIds: Merged via Set

**Conflict Detection**: Conflicts are detected from raw pre-collapse occurrences (via `buildD10Conflicts` on the output of `buildCanonicalOccurrences`), not from the deduped evidence. This ensures that both SUPPORT and CHALLENGE occurrences for the same identityKey are visible to conflict detection.

**Conflict Weights**: Conflict supportWeight and challengeWeight are computed as MAX single-occurrence weight (Math.max of evidence weights), not occurrence counts. Duplicate occurrences must not inflate weight. Empty arrays default to 0.

**Expression Evidence**: Expression qualifications carry C10 evidence - the canonical C10 evidence that produced the qualification is filtered by direction matching the qualification result and frozen onto the qualification.evidence array. The C8-expression → C10-qualification → C10-evidence chain is traceable. Note: Expression evidence selection is direction-only (not linked to the specific producing rule) — this is explicitly deferred to a future hardening pass.

**ExpressionId**: ExpressionId is order-independent and non-empty: `[expression.mode, ...[...expression.supportingEvidenceIds].sort()].join(':')`. This fixes empty-id collisions and order dependence (e.g., [A,B] vs [B,A] yield the same id).

**Tenant Population**: D10 house contexts populate `tenants` and `tenantConditions` from the real `occupants` array in the D10 house interpretation, not hardcoded empty arrays.

### W1.3.4 Constraints

- C10 does NOT modify the existing C10 semantic engine (`careerD10Qualification.ts`, `careerD10QualificationRules.ts`, `careerD10QualificationTypes.ts`)
- C10 does NOT delete `src/domain/career/d10/*` (legacy D10 manifestation logic)
- C10 does NOT change any production reasoning-version label
- C10 does NOT include dasha/timing/C11 fields in canonical analysis
- C10 does NOT consume C9/Dasha input (parallel architecture)
- C10 does NOT create new expressions from D10 alone (only qualifies existing C8 expressions)

### W1.3.5 Test Coverage

C10 integration is validated by `src/domain/career/careerD10/careerD10Integration.test.ts`:
- Test Group A: Natal direction/strength preservation (§26-30)
- Test Group B: natalPromisePreserved true when natal is NEUTRAL and D10 is strong (§27)
- Test Group C: REINFORCES/MODIFIES relationships (§28-29)
- Test Group D: Expression qualification of existing C8 expression (§31-32)
- Test Group E: NO expression created from D10 alone (§31-32)
- Test Group F: Missing D10 → UNAVAILABLE with natal preserved (§33)
- Test Group G: Determinism and input-order independence (§34-35)
- Test Group H: Evidence identityKey ≠ id and non-empty sourceIds (§36)
- Test Group I: rootEvidenceIds deduped+sorted (§37)
- Test Group J: Deep immutability (§38)
- Test Group K: D10 does not mutate horoscope.dashaInterpretation (§39)
- Test Group L: No timing/transit/finalConclusion properties (§40)
- Test Group M: Real-engine chain test (§41)
- Test Group N: mapD10Condition neutral-dignity→UNAVAILABLE decision
- Test Group O: Various D10 qualification scenarios
- Test Group P: W0.4 identity test (SUPPORT/CHALLENGE same identityKey) - controlled scenario with non-optional assertions
- Test Group Q: Input-order determinism tests (expressionId order-independence, canonical evidence determinism)
- Test Group E: NO expression created from D10 alone (§31-32)
- Test Group F: Missing D10 → UNAVAILABLE with natal preserved (§33)
- Test Group G: Determinism and input-order independence (§34-35)
- Test Group H: Evidence identityKey ≠ id and non-empty sourceIds (§36)
- Test Group I: rootEvidenceIds deduped+sorted (§37)
- Test Group J: Deep immutability (§38)
- Test Group K: D10 does not mutate horoscope.dashaInterpretation (§39)
- Test Group L: No timing/transit/finalConclusion properties (§40)
- Test Group M: Real-engine chain test (§41)
- Test Group N: mapD10Condition neutral-dignity→UNAVAILABLE decision
- Test Group O: Various D10 qualification scenarios

### W1.3.6 Deferred Items

The following items are deferred to future waves:

1. **NatalHouse Migration**: The `natalHouse` field is currently set to 0 as a placeholder. Future migration will map D10 planet positions to their natal house positions.

2. **d10CareerManifestation Integration**: Existing `d10CareerManifestation` logic in `src/domain/career/d10/` will feed into C10's context in a future wave.

3. **VargaRelationship Migration**: Legacy `VargaRelationship` logic will be migrated to use C10's semantic model.

4. **Legacy D10 Removal**: After A/B testing, legacy D10 logic will be removed from `careerConclusion.ts`.

### W1.3.7 Canonical Authority

**Single Canonical Source for D10 Qualification:**
- C10 is the authoritative producer of D10 qualification insights
- C10 canonical types and integration adapter provide the canonical interface
- Existing C10 semantic engine remains unchanged (adapter-only wave)
- Future waves will integrate legacy D10 logic into C10's context

**Natal C4–C7 Authority Preservation:**
- C10 copies natal direction/strength for traceability only
- C10 does NOT mutate natal C4–C7 authority
- C10 qualifies but never creates natal promise or expressions

## W1.5 — C6 Planetary Condition Integration

### W1.5.1 W1.5 Scope

W1.5 delivers the C6 adapter (`careerPlanetaryConditionIntegration.ts`) that builds `CareerPlanetaryConditionContext` objects from a `Horoscope` and C5 `CareerPlanetaryRelevance`, then delegates to the existing C6 `interpretCareerPlanetaryConditionBatch`.

This is an adapter + integration wave only:
- Adds a new canonical producer that consumes C5 relevance and existing engine `PlanetFact` data
- Feeds the EXISTING C6 semantic engine
- Does NOT modify `CareerDomainInterpreterV2.ts`, `careerNatalAnalysis.ts`, or any C7–C11/D10/Dasha/Transit/Timing modules
- Does NOT wire `CareerNatalAnalysis.condition`

### W1.5.2 Adapter Implementation

The adapter implements the following mappers:

**Dignity Mapping (`mapCareerDignity`):**
- Maps engine `DignityStatus` enum → `CareerPlanetaryDignity`
- Switches on actual `DignityStatus` enum members from `src/types.ts`
- Mapping table:
  - EXALTED → 'EXALTED'
  - MOOLATRIKONA → 'OWN_SIGN' (compatibility mapping — C6 has no MOOLATRIKONA vocabulary)
  - OWN_SIGN → 'OWN_SIGN'
  - GREAT_FRIEND_SIGN/FRIEND_SIGN → 'FRIENDLY_SIGN'
  - NEUTRAL/NEUTRAL_SIGN → 'NEUTRAL_SIGN'
  - ENEMY_SIGN/GREAT_ENEMY_SIGN → 'ENEMY_SIGN'
  - DEBILITATED → 'DEBILITATED'
  - default → 'UNAVAILABLE'

**Motion Mapping (`mapCareerMotion`):**
- Maps engine `PlanetMotion` object → `CareerPlanetaryMotion`
- Planet motion is stored as an object with `retrograde`/`stationary` booleans on `planetFact.state.motion` and `planetFact.position.motion`
- Mapping:
  - stationary → 'STATIONARY'
  - retrograde → 'RETROGRADE'
  - otherwise → 'DIRECT'
  - missing → 'UNKNOWN'
- Does not recompute astronomical motion

**Combustion Mapping (`mapCareerCombustion`):**
- There is exactly one physical combustion producer: `astroEngine.calculateCombustion`.
- It emits `CombustionAssessment` with category, separation, applied/deep orbs, retrograde,
  ruleVersion, and provenance.
- C6/C9/CW-09/dashaDirectionalReasoner consume this assessment; they do not recompute it.
- One canonical fact may contribute domain-specific weights in separate synthesis layers,
  but must not be counted twice inside the same synthesis output. Product rendering may display
  one canonical polarity per planet/period rather than summing C9 and CW-09 verdicts.
- Combustion modifies strength/expression and may contribute challenge weight only with
  corroborating assessed condition evidence. Lone combustion never creates CHALLENGE by itself.
- CW-09 resolveEffect directional-evidence invariant: the lone-combustion guard partitions
  factors into directional (SUPPORT/CHALLENGE) and NEUTRAL evidence. If every directional
  CHALLENGE factor is a combustion factor, combustion must not produce a challenging verdict
  (CHALLENGES/STRONGLY_CHALLENGES) — regardless of how many NEUTRAL factors are present,
  because NEUTRAL factors carry no directional weight and can never convert the guard's
  outcome into a challenging verdict. Combustion-only directional evidence on a
  career-linked planet resolves MIXED: CareerDashaPlanetaryEffect has no neutral-polarity
  value, so MIXED is the documented overload for "no directional verdict" — it is never
  DOES_NOT_ACTIVATE, which would contradict the established career linkage. Combustion plus
  independent SUPPORT also resolves MIXED. Independent challenges (enemy dignity, affliction,
  D10 conflicts, etc.) bypass the guard and continue through the normal ratio path.

**Planetary War / DEFEAT Gap**
- Planetary war remains in Shadbala Yuddha Bala only. The repository has no validated winner
  or defeated-planet field; `Yuddha Bala` is NOT_IMPLEMENTED for war cases.
- There is intentionally no `DEFEAT` branch in CW-09 or `PlanetStateCondition`, and no
  combustion/dasha consumer may infer defeat from proximity or combustion.
- Shadbala computes war proximity but does not establish a defeated planet. CW-09 therefore
  cannot emit `CW09_STATE_PLANETARY_WAR_DEFEAT` until a canonical war assessment is produced.

**Strength vs Polarity and Combustion**
- Combustion is a physical capacity modifier and must remain independent from result polarity.
- The present Shadbala/planetary-strength implementation does not consume
  `CombustionAssessment.category/separationDegrees`; this is a tracked gap, not evidence
  of stronger/weaker Shadbala.
- Until Shadbala consumes the canonical assessment, career condition/C9 uses the documented
  MODERATE/lone-combustion policy and CW-09 uses its domain weight; neither may claim
  a Shadbala capacity reduction that the strength engine did not compute.
- CW-09 combustion-only directional evidence resolves MIXED ("no directional verdict"),
  never DOES_NOT_ACTIVATE on a career-linked planet and never a challenging verdict;
  NEUTRAL factors alongside combustion cannot change that outcome.

**D10 CW-09 Evidence**
- `CW09_D10_PLANET_PARTIAL` is emitted only when `d10.available === true` and
  `d10.relationship === 'PARTIALLY_CONFIRMS'`.
- If an upstream reconciliation snapshot has no D10 planet evidence or
  `relationship === 'UNAVAILABLE'`, the factor is correctly absent; it must not be restored
  from a snapshot fallback or inferred from neutral dignity.
- Legacy migration: `PlanetStateCondition` may remain on `PlanetState` for backward compatibility,
  but canonical classification comes only from `state.combustion.category`.
- Mapping: `COMBUST` → `COMBUST`, `DEEP_COMBUST` → `DEEP_COMBUST`, `NOT_COMBUST` or
  `NOT_APPLICABLE` → `NOT_COMBUST`, missing canonical assessment → `UNAVAILABLE`.

**Affliction Mapping (`mapCareerAffliction`):**
- Returns 'UNAVAILABLE' if no planetFact
- Returns 'NONE' if planetFact exists
- The engine exposes no canonical standalone affliction fact
- "Missing evidence is not negative evidence" — does NOT synthesize affliction from dignity/combustion

**Aspect Influence:**
- Defines narrow local type `CareerConditionAspect` for aspect data at engine boundary
- `getNatalAspects(horoscope)` reads only `horoscope.natalGrahaDrishti?.aspects ?? []` cast to `CareerConditionAspect[]` (legacy `grahaDrishti` is intentionally ignored)
- `resolveAspectInfluence(horoscope, planet)`:
  - For each aspect where `targetPlanet ?? target === planet`
  - Takes `sourcePlanet ?? aspectingPlanet`
  - If `isNaturalBenefic(source, horoscope.planetFacts)` → `beneficSupport=true`
  - Else → `maleficPressure=true`
- Uses existing `isNaturalBenefic` from `src/engine/planetaryStrength/drikBala.ts`

**Context Building:**
- `buildCareerPlanetaryConditionContext(horoscope, relevanceItem)`:
  - Looks up `horoscope.planetFacts[planet]`
  - If missing → returns frozen context with all UNAVAILABLE/UNKNOWN and `dataAvailable:false`
  - Otherwise builds dignity/affliction/motion/combustion via mappers
  - Sets `beneficSupport`/`maleficPressure` from aspects
  - Sets `relevance: relevanceItem.relevance` (string union, not object)
  - `dataAvailable = dignity!=='UNAVAILABLE' && affliction!=='UNAVAILABLE' && motion!=='UNKNOWN' && combustion!=='UNAVAILABLE'`
  - Freezes every context

**Batch Building:**
- `buildCareerPlanetaryConditionContexts(input)`:
  - Builds Map from relevance by planet
  - Iterates `CANONICAL_PLANET_ORDER` (SUN, MOON, MARS, MERCURY, JUPITER, VENUS, SATURN, RAHU, KETU)
  - Emits NEUTRAL/UNAVAILABLE frozen context for planets missing from C5 relevance
  - Delegates to `buildCareerPlanetaryConditionContext` for planets in relevance
  - Returns frozen array
  - Guarantees deterministic canonical ordering regardless of input order

**Main Integration:**
- `buildCareerPlanetaryCondition(input)`:
  - Calls `interpretCareerPlanetaryConditionBatch(buildCareerPlanetaryConditionContexts(input))`
  - Delegates condition semantics to existing C6 engine

### W1.5.3 Input Contract

```typescript
export interface CareerPlanetaryConditionIntegrationInput {
  readonly horoscope: Horoscope;
  readonly relevance: readonly CareerPlanetaryRelevance[];
}
```

### W1.5.4 Constraints

- Does NOT read C5 `effect` for condition
- Does NOT read `CareerStructuralReasoning`
- Does NOT add scoring/weights
- Does NOT modify C7–C11/D10/Dasha/Transit/Timing modules
- Does NOT wire `CareerNatalAnalysis.condition`
- Reuses existing C6 semantic engine — does not recreate condition logic

### W1.5.5 Authority

- C6 owns condition semantics
- C5 remains sole owner of relevance
- Missing condition evidence stays UNAVAILABLE and must not become negative evidence
- Adapter is read-only with respect to C5 relevance (no mutation)
- All contexts and results are frozen (immutable)

### W1.5.6 Future Work

A future wave will:
1. Wire `buildCareerPlanetaryCondition` output into `CareerNatalAnalysis.condition`
2. Integrate condition results into the production Career pipeline
3. Update this contract document to reflect the completed wiring

### W1.5.7 Canonical Natal Aspect Source

C6 uses `horoscope.natalGrahaDrishti.aspects` as the canonical natal aspect source for Career C4/C5/C6 reasoning. The legacy `horoscope.grahaDrishti` field is not consulted by the C6 integration adapter.

**Single-Source Semantics:**
- `getNatalAspects(horoscope)` reads only from `horoscope.natalGrahaDrishti?.aspects ?? []`
- The legacy `horoscope.grahaDrishti` fallback is intentionally removed
- If `natalGrahaDrishti` is unavailable, C6 does not fall back to `grahaDrishti`
- The resulting absence of aspect evidence must not be interpreted as negative evidence (missing evidence ≠ negative evidence)

**Alignment with C4/C5:**
- C4, C5, and C6 all read `natalGrahaDrishti` as the canonical natal aspect source
- This ensures consistent aspect interpretation across the Career planetary semantics pipeline
- Legacy `grahaDrishti` may remain on the `Horoscope` type for compatibility but is non-authoritative for Career reasoning

**Implementation:**
- `careerPlanetaryConditionIntegration.ts` (lines 121-132): `getNatalAspects` function uses only `natalGrahaDrishti`
- `resolveAspectInfluence` (lines 134-161) correctly delegates to `isNaturalBenefic` for benefic classification
- No local benefic-classification helper is introduced — the existing `isNaturalBenefic` from `drikBala.ts` is used

**Test Coverage:**
- Test scenarios validate single-source semantics:
  - Both sources conflicting (canonical wins): natalGrahaDrishti Jupiter→Mercury, legacy grahaDrishti Saturn→Mercury ignored
  - Canonical source absent, legacy present (no fallback): legacy grahaDrishti aspects are ignored
  - Both sources absent (missing data ≠ negative): condition does not become CHALLENGE/WEAK from missing aspect data
  - Influence directions: Jupiter→Mercury only ⇒ beneficSupport=true; Saturn→Mercury only ⇒ maleficPressure=true; both in natalGrahaDrishti ⇒ both flags true

### W0.3.5 Prohibition of Duplicate/Hybrid Authority

Legacy + canonical execution is permitted for comparison/parity ONLY during migration. Silent combination into a production conclusion is forbidden.

Permitted shape (from §4.3):
```
Product A ────────┐
                  ├──→ Comparison / parity
Product B ────────┘
```

Forbidden shape (from §4.3):
```
Product A ────────┐
                  ├──→ Undocumented hybrid conclusion
Product B ────────┘
```

All authoritative Career conclusions must come from a single, documented source at any point in time. No module may silently combine its own calculation with another module's canonical output to produce a hybrid result.

### W0.3.6 Migration State Clarification

Current migration state (from §2.5):
- C4 `careerStructuralReasoning`: Additively integrated, not yet legacy-replacement authority
- C5–C8: Not fully production integrated
- C9/C10: Partial integration (Dasha/D10 synthesis components consumed by interpreter)
- C11: Not production-authoritative
- Legacy Product A: Retained for comparison and controlled parity during transition

Canonical target authority:
- C4–C11 pipeline will become the authoritative production source
- Legacy Product A will be demoted to non-authoritative status or removed

This ownership contract establishes the target authority boundaries. During migration, legacy components remain available for controlled parity comparison but must not silently combine with canonical outputs to produce hybrid authoritative conclusions.

## W1.1 — CareerNatalAnalysis Contract

### Purpose

CareerNatalAnalysis is the canonical natal-boundary aggregate type for the Career domain. It serves as the D1/C4-C7 natal boundary, aggregating all natal Career promise components into a single immutable structure. This aggregate represents the natal Career foundation only — it does NOT include activation (C9), qualification (C10), timing layers, or final synthesis (C11).

### Authority

CareerNatalAnalysis aggregates authoritative outputs from canonical C4-C7 producers:

- **C4 → structural**: `CareerStructuralReasoning` from `careerStructuralReasoning.ts`
- **C5 → relevance**: `readonly CareerPlanetaryRelevance[]` from `careerPlanetaryRelevance.ts`
- **C6 → condition**: `readonly CareerPlanetaryConditionResult[]` from `careerPlanetaryCondition.ts`
- **C7 → lordRelationships**: `readonly CareerLordRelationshipSemantic[]` from `careerLordRelationshipSemantics.ts`

The aggregate reuses canonical reasoning vocabulary:
- `direction`: `ReasoningDirection` from `reasoningTypes.ts` (SUPPORT/CHALLENGE/MIXED/NEUTRAL/UNAVAILABLE)
- `strength`: `DomainStrength` from `reasoningTypes.ts` (VERY_STRONG/STRONG/MODERATE/MIXED/WEAK/VERY_WEAK/UNDETERMINED)
- `evidence`: `readonly WeightedReasoningEvidence[]` from `reasoningTypes.ts` (canonical deduplicated evidence)
- `reasoningTrace`: `ReasoningTrace` from `reasoningTypes.ts` (produced by `buildReasoningTrace`)

### Contains

CareerNatalAnalysis contains the following 9 sections:

1. **structural**: `CareerStructuralReasoning` — Full C4 structural reasoning result
2. **relevance**: `readonly CareerPlanetaryRelevance[]` — Per-planet relevance results from C5
3. **condition**: `readonly CareerPlanetaryConditionResult[]` — Per-planet condition results from C6
4. **lordRelationships**: `readonly CareerLordRelationshipSemantic[]` — Per-relationship semantics from C7
5. **direction**: `ReasoningDirection` — Overall natal Career direction
6. **strength**: `DomainStrength` — Overall natal Career strength
7. **evidence**: `readonly WeightedReasoningEvidence[]` — Canonical deduplicated evidence
8. **conflicts**: `readonly CareerNatalConflict[]` — Local conflict interface with identityKey, supportingEvidenceIds, challengingEvidenceIds
9. **reasoningTrace**: `ReasoningTrace` — Evidence trace grouped by layer (produced by `buildReasoningTrace`)

### Does NOT Contain

CareerNatalAnalysis does NOT contain:

- **C8**: `expression`, `manifestation`, `expressionMode` (Career expression modes)
- **C9**: `dasha`, `activation`, `activePlanets` (Dasha activation synthesis)
- **C10**: `d10`, `d10Qualification`, `dasamsa` (D10 qualification synthesis)
- **Timing**: `transit`, `timing`, `transitStrength` (Transit timing layer)
- **C11**: `finalConclusion`, `summary`, `careerOutcome`, `recommendation`, `careerScore` (Final synthesis)

### Invariant

CareerNatalAnalysis describes natal promise only. Missing evidence is not negative evidence:
- Empty condition/relevance arrays do NOT map to CHALLENGE direction
- The `EMPTY_CAREER_NATAL_ANALYSIS` constant uses `direction: 'NEUTRAL'` to represent "no data"
- Downstream C8/C9/C10 layers must NOT mutate the natal result (array fields are copied during construction)

### Factory Contract

The `createCareerNatalAnalysis` factory:
- Returns an `Object.freeze`d object to prevent mutation
- Copies array fields (`[...input.evidence]`, `[...input.conflicts]`) so downstream consumers cannot mutate the natal result
- Does NOT recalculate any C4-C7 semantics (pure aggregation only)
- Preserves all input fields without modification

### Empty State

`EMPTY_CAREER_NATAL_ANALYSIS` constant provides:
- Empty arrays for all array fields (relevance, condition, lordRelationships, evidence, conflicts)
- `direction: 'NEUTRAL'` to represent missing data without negative inference
- `strength: 'UNDETERMINED'` for strength
- Frozen empty `ReasoningTrace` with all layer arrays empty
- Minimal `CareerStructuralReasoning` with NEUTRAL direction and UNDETERMINED strength

## W3 — C9 Dasha Activation

### W3.1 Authority and Ownership

C9 `careerDashaActivation` is the authoritative producer of Dasha activation insights for the Career domain. C9 operates as an activation layer on top of the natal Career foundation produced by C4–C8.

**Authority:**
- C9 owns Dasha activation semantics (WHEN and HOW the natal Career promise activates)
- C9 must NOT independently establish natal Career promise
- C9 must NOT recalculate houses, lords, relevance, condition, or promise (consumes natal.structural from C4)
- C9 must NOT compute D10 or transit data (D10 is C10, transit is timing layer)

**Non-Responsibilities:**
- C9 does NOT compute natal Career promise (owned by C4–C8)
- C9 does NOT recompute planetary relevance or condition (owned by C5/C6)
- C9 does NOT recompute Career expression modes (owned by C8)
- C9 does NOT compute D10 qualification (owned by C10)
- C9 does NOT compute transit timing (owned by timing layer)
- C9 does NOT produce the final Career conclusion (owned by C11)

### W3.2 Input Contract

C9 consumes the following inputs:

1. **CareerNatalAnalysis** — The natal Career foundation aggregate from C4–C7
   - `natal.structural` — Structural direction, strength, primary support/challenge
   - `natal.relevance` — Per-planet relevance results from C5
   - `natal.condition` — Per-planet condition results from C6
   - `natal.evidence` — Canonical deduplicated evidence with sourceIds

2. **CareerExpressionAnalysis** — Career expression modes from C8
   - `expression.expressions[]` — Expression modes with evidence and planets

3. **Horoscope** — Engine-produced horoscope with Dasha timing
   - `horoscope.dashaInterpretation.current` — Current MD/AD/PD timing with planets and dates

C9 does NOT read:
- D10 data (dasamsa chart, D10 qualification)
- Transit data (transit positions, aspects)
- Any natal astrology beyond what CareerNatalAnalysis exposes

### W3.3 Dasha Level Roles

C9 assigns canonical roles to each Dasha level in the activation hierarchy:

- **MD (Mahadasha)** — `PRIMARY_DRIVER` — The primary driver of Career activation during this period
- **AD (Antardasha)** — `MODIFIER` — Modifies the MD effect (can support, challenge, or refine)
- **PD (Pratyantardasha)** — `REFINEMENT` — Refines the combined MD+AD effect at a granular level

The role hierarchy determines the dominant level:
- MD is dominant by default (PRIMARY_DRIVER)
- AD can become dominant if MD is neutral/unavailable and AD is strong
- PD refines but does not become dominant (REFINEMENT role)

### W3.4 Evidence Identity Semantics

C9 canonical evidence uses three identity levels:

1. **identityKey** — Semantic identity (excludes effect)
   - Format: `CAREER_DASHA:{level}:{planet}:{role}`
   - Same semantic fact with different effect shares the same identityKey
   - Example: `CAREER_DASHA:MD:SATURN:PRIMARY_DRIVER`

2. **id** — Occurrence identity (includes effect)
   - Format: `{identityKey}:{effect}`
   - Different effects have different occurrence IDs
   - Example: `CAREER_DASHA:MD:SATURN:PRIMARY_DRIVER:ACTIVATES`

3. **sourceIds** — Actual upstream occurrence IDs
   - Contains the `CareerDashaActivationEvidence.id` values from the activation level
   - These are the real source occurrence IDs from the engine's evidence rows
   - NOT the C9-generated occurrence id (which is the evidence's own identity)
   - Preserves provenance traceability to the actual activation evidence

**Critical distinction:**
- `id` is the C9-generated occurrence identity (this evidence's identity)
- `sourceIds` are the upstream activation evidence ids (provenance)
- This prevents circular provenance (C9 evidence pointing at itself)

### W3.5 Root Evidence Linkage

C9 links canonical Dasha evidence to natal root evidence via the `natalRootIds` field in provenance.

**Implementation:**
- `resolveNatalRootEvidenceIds` extracts natal evidence IDs for a given planet by parsing the `identityKey` field of `WeightedReasoningEvidence` items
- The identityKey format (from `buildEvidenceIdentityKey`) is: `CW-<DOMAIN>-<AXIS>-<SOURCE>-<RULE_ID>-<SUBJECT_KEY>[-<OBJECT_KEY>]`
- The `SUBJECT_KEY` segment (6th dash-delimited segment) contains the planet name (e.g., 'JUPITER', 'SATURN')
- The function parses the identityKey to extract the subjectKey and matches it against the requested planet
- **Parser guards:** The parser only trusts canonical `CW-...` format identityKeys
  - `parts[0]` must be `'CW'` (canonical format check)
  - `parts.length` must be `>= 6` (minimum segments for valid format)
  - Non-canonical keys (e.g., raw occurrence-ID fallbacks from `classifyReasoningEvidence` when neither planet nor house is present) are safely ignored rather than mis-parsed
- Returns the `identityKey` (semantic identity) of matching natal evidence items; occurrence `evidenceId` values are not valid root references
- If no planet is specified or no matching evidence is found, returns an empty array

**Linkage Rule (11E-C):**
- The opportunity's `evidenceIds` must overlap with the canonical C9 activation's `natalRootIds`
- This ensures the opportunity is substantively connected to the natal evidence that the Dasha period activates
- If relevance cannot be established (no overlap), no event is emitted

**Example:**
- Natal evidence with identityKey `CW-CAREER-NATAL-D1-JUPITER_10TH_LORD-JUPITER` has subjectKey `JUPITER`
- For a Dasha activation of planet JUPITER, this evidence would be included in `natalRootIds`
- An opportunity referencing this evidence ID would be linked to the JUPITER Dasha activation

### W3.6 Missing Data Representation

C9 represents missing/unavailable data explicitly:

**Unavailable Periods:**
- When no current Dasha is available (`horoscope.dashaInterpretation.current` is missing)
- `createUnavailableCareerDashaAnalysis` returns:
  - `overallEffect: 'INSUFFICIENT_DATA'`
  - `overallDirection: 'UNAVAILABLE'`
  - `md.planet: undefined` (explicit absence, not misread as real Sun Dasha)
  - `ad.planet: undefined`
  - `pd.planet: undefined`
  - Empty evidence and rootEvidenceIds arrays

**C6 UNAVAILABLE Preservation:**
- C9 preserves `condition: 'UNAVAILABLE'` from C6 without coercion
- Missing condition evidence is NOT defaulted to WEAK/MODERATE
- Missing evidence is not negative evidence (core invariant)

**INSUFFICIENT_DATA → UNAVAILABLE Mapping:**
- At the adapter level (`buildCareerDashaAnalysis`), `overallDirection` is derived from `hierarchy.overallEffect`:
  - `INSUFFICIENT_DATA` → `'UNAVAILABLE'` (missing evidence ≠ negative evidence)
  - `UNKNOWN` → `'UNAVAILABLE'`
  - `DOES_NOT_ACTIVATE` → `'NEUTRAL'`
  - `ACTIVATES` → `'SUPPORT'`
  - `CHALLENGES` → `'CHALLENGE'`
  - `PARTIALLY_ACTIVATES` → `'MIXED'`
- This mapping is done at the adapter to avoid changing the shared `CareerDashaActivationHierarchy.overallDirection` that C11 consumes

### W3.7 MIXED Direction Preservation

C9 preserves MIXED structural direction from the natal foundation:

**Implementation:**
- In `buildActivationEvidence` (line 169 of `careerDashaActivation.ts`), the structural evidence direction is explicitly mapped
- The old ternary `SUPPORT ? 'SUPPORT' : CHALLENGE ? 'CHALLENGE' : 'NEUTRAL'` is replaced with an explicit switch
- This preserves `MIXED`, `NEUTRAL`, and `UNAVAILABLE` from `context.structuralDirection`
- The evidence `direction` type already allows MIXED

**Rationale:**
- The natal structural direction can be MIXED (conflicting structural evidence)
- C9 must preserve this MIXED state in the activation evidence
- Coercing MIXED to NEUTRAL would lose information about conflicting structural factors

### W3.8 Expression Deduplication

C9 deduplicates expressions per planet to prevent double-counting:

**Implementation:**
- In `buildPlanetContexts`, expressions are accumulated using `Map<Planet, Map<string, CareerExpression>>`
- The inner map key is `${expr.mode}:${expr.direction}` (semantic dedup)
- This ensures the same expression (same mode+direction) appears once per planet
- The engine uses `expressions.length`, so deduplication matters for correct weight

**Before (incorrect):**
```typescript
const expressionsByPlanet = new Map<Planet, CareerExpression[]>();
for (const expr of expression.expressions) {
  for (const evidence of expr.evidence) {
    for (const planet of evidence.planets) {
      const existing = expressionsByPlanet.get(planet) ?? [];
      expressionsByPlanet.set(planet, [...existing, expr]); // Pushes same expr once per evidence row
    }
  }
}
```

**After (correct):**
```typescript
const expressionsByPlanet = new Map<Planet, Map<string, CareerExpression>>();
for (const expr of expression.expressions) {
  for (const evidence of expr.evidence) {
    for (const planet of evidence.planets) {
      const planetMap = expressionsByPlanet.get(planet) ?? new Map<string, CareerExpression>();
      const exprKey = `${expr.mode}:${expr.direction}`;
      if (!planetMap.has(exprKey)) {
        planetMap.set(exprKey, expr); // Deduplicated by mode:direction
      }
      expressionsByPlanet.set(planet, planetMap);
    }
  }
}
```

### W3.9 Type Safety

C9 removes `any` types from canonical conversion functions:

**Before:**
```typescript
function buildCanonicalPeriod(activation: any, level: CareerDashaCanonicalLevel)
function buildCanonicalEvidence(hierarchy: any, natal: CareerNatalAnalysis)
const levels: Array<{ level: CareerDashaCanonicalLevel; activation: any }>
```

**After:**
```typescript
import type {
  CareerDashaActivation,
  CareerDashaActivationHierarchy
} from './careerDashaActivationTypes';

function buildCanonicalPeriod(activation: CareerDashaActivation, level: CareerDashaCanonicalLevel)
function buildCanonicalEvidence(hierarchy: CareerDashaActivationHierarchy, natal: CareerNatalAnalysis)
const levels: Array<{ level: CareerDashaCanonicalLevel; activation: CareerDashaActivation }>
```

### W3.10 Test Coverage

C9 integration is validated by `careerDashaIntegration.test.ts` with the following test scenarios:

1. **MD primary / AD modifier / PD refinement roles** — Correct role assignment
2. **MD activation + AD challenge** — PARTIALLY_ACTIVATES with MIXED direction
3. **MD challenge + AD activation** — PARTIALLY_ACTIVATES with MIXED direction
4. **PD refinement** — PD refines when AD is dominant
5. **Natural-karaka-only guardrail** — Does NOT activate with only NATURAL_KARAKA role
6. **C6 UNAVAILABLE preserved** — Not coerced to WEAK/MODERATE
7. **C8 conditional** — CONDITIONAL expression produces PARTIALLY_ACTIVATES
8. **C8 expression absent** — No expression evidence when C8 expressions are absent
9. **Determinism** — Two runs produce identical results (toEqual)
10. **Input-order independence** — Planet contexts produce same result regardless of relevance order
11. **Canonical evidence identity** — Distinguishes identityKey vs occurrence id vs sourceIds
12. **Provenance correctness** — No unrelated-planet root ids (conservative empty array)
13. **Immutability** — Frozen result + arrays, horoscope not mutated
14. **No D10/transit fields** — Does not include D10 or transit-specific fields
15. **Unavailable case** — Returns planet: undefined and overallDirection: UNAVAILABLE
16. **Real-engine integration** — Produces coherent hierarchy with real horoscope calculation

### W3.11 API Export

C9 exports its canonical types and integration function via `src/domain/career/careerDasha/index.ts`:

```typescript
export * from './careerDashaCanonicalTypes';
export * from './careerDashaIntegration';
```

This makes the following available to consumers:
- `CareerDashaCanonicalAnalysis` — Canonical analysis result type
- `CareerDashaCanonicalEvidence` — Canonical evidence type
- `CareerDashaCanonicalPeriod` — Canonical period type
- `CareerDashaCanonicalEffect` — Canonical effect union
- `CareerDashaCanonicalLevel` — Canonical level union (MD/AD/PD)
- `CareerDashaCanonicalRole` — Canonical role union
- `CareerDashaCanonicalProvenance` — Canonical provenance type
- `buildCareerDashaAnalysis` — Main integration function
- `CareerDashaIntegrationInput` — Input interface

### W3.12 Reasoning Version

C9 uses `reasoningVersion: 'CW-02'` for canonical evidence. This version label is NOT changed by the W3 hardening work — the hardening is adapter + type + test + provenance improvements, not a semantic engine redesign.

## C4 — IMPLEMENTATION COMPLETE / Hardening

C4 structural reasoning is implementation-complete and test-hardened. This section records the hardening decisions and invariants that close the C4 wave.

### C4 Scope and Authority

C4 is D1-structural only:
- C4 reads exclusively from D1 natal chart data
- C4 produces structural evidence (house relationships, lord aspects, occupancies)
- C4 does NOT incorporate D10, Dasha, or transit data
- C4 structural evidence is the foundation for natal Career promise, not the final conclusion

### Canonical Natal Aspect Source

C4 relationship detection reads aspects exclusively from `horoscope.natalGrahaDrishti`:
- Aspect relationships (LORD_ASPECT, HOUSE_ASPECT) are derived only from `natalGrahaDrishti.aspects`
- The legacy `grahaDrishti` field is ignored when `natalGrahaDrishti` is present
- This locks the canonical natal aspect source and prevents dual-aspect-path ambiguity

### Legacy-Source Decision (planetAnalysis Fallback)

C4's `getHouseOccupants` and `getPlanetHouse` functions retain a `planetAnalysis` fallback for backward compatibility:
- Primary source: `horoscope.planetFacts` (canonical engine state)
- Fallback source: `horoscope.planetAnalysis.planets` (legacy compatibility)
- Rationale: Modern engine output (canonical chart) fully populates `planetFacts` with house data for all 9 planets, making the fallback unnecessary for current production data. The fallback is retained to support older horoscope data formats that may have incomplete `planetFacts` but complete `planetAnalysis`.
- Decision: Keep the fallback with explicit documentation. Test coverage validates that `planetFacts` fully populates house/occupant data for the canonical chart, and that the fallback path works for legacy data compatibility.

### C4 Invariants (Closure Gates)

C4 must preserve the following invariants:

1. **D1-only**: C4 reads only D1 natal chart data. D10/Dasha/transit cannot create C4 structural promise.
2. **No C5/C6 interference**: C5 relevance and C6 condition cannot modify C4 structural direction or strength. C4's structural evidence is produced independently; C5/C6 operate as separate semantic layers.
3. **No final conclusion**: C4 produces structural evidence, not a final Career conclusion. The final conclusion is produced by C11 after integrating all layers.
4. **Missing evidence ≠ negative evidence**: Empty or missing C4 evidence does NOT imply CHALLENGE direction. Absence of structural relationships is represented as NEUTRAL/UNAVAILABLE, not negative inference.
5. **MIXED = one canonical identity**: MIXED-direction structural evidence splits into two DomainEvidence occurrences (SUPPORTING + CHALLENGING) with the same identityKey and ruleId. Canonical dedup merges these into one MIXED semantic fact with MAX weight (no weight inflation) and both occurrence IDs preserved in sourceIds.
6. **Input ordering independence**: C4 output is deterministic regardless of input ordering. Map insertion order cannot leak into `getHouseOccupants` output. Evidence arrays, evidence IDs, and conflicts are sorted deterministically.
7. **Structural-only output**: C4 `CareerStructuralReasoning` output and its `toDomainEvidence` result contain ONLY structural fields (direction, strength, evidence, roles, conflicts). They do NOT leak C5 relevance, C6 condition, C7 lord-semantics, C8 expression, C9 Dasha, C10 D10, timing, or C11 conclusion properties.
8. **Immutability**: All C4 output arrays and objects are frozen. The input horoscope is not mutated during C4 processing.

### Test Coverage

C4 hardening is validated by `src/domain/career/careerStructuralReasoningIntegration.test.ts`:
- Integration determinism: identical inputs produce identical outputs; canonical ordering is stable
- Real-engine integration: actual engine produces expected structural evidence for the canonical chart
- MIXED identity regression: MIXED occurrences share identityKey/ruleId, collapse to one semantic fact through dedup with MAX weight
- Boundary/immutability: C4 output contains only structural fields; all arrays/objects are frozen; input is not mutated
- Aspect single-source verification: C4 reads aspects exclusively from `natalGrahaDrishti`

## W1.6 — C7 Lord Relationship Semantics

### W1.6.1 C7 Semantic Ownership

C7 is the canonical semantic owner for career-relevant lord-relationship interpretation. C7 consumes C4 relationships and does not rediscover them. C4 owns portfolio/detection/identity; C7 owns semantic interpretation (relevance, effect/direction, strength, statements).

### W1.6.2 Authority Boundaries

**C4 Authority (Portfolio/Detection/Identity):**
- C4 `detectCareerHouseRelationships` is the sole relationship detector/identity authority
- C4 `careerHouseRelationshipKey` is the canonical relationship identity mechanism
- C4 produces the canonical `CareerHouseRelationship[]` portfolio

**C7 Authority (Semantic Interpretation):**
- C7 `interpretCareerLordRelationship` and `interpretCareerLordRelationships` are the canonical semantic interpreters
- C7 owns lord-role classification (PRIMARY_LORD, SUPPORTING_LORD, CHALLENGING_LORD, NEUTRAL_LORD, SHARED_LORD)
- C7 owns relevance classification (PRIMARY, SUPPORTING, CHALLENGING, MIXED, NEUTRAL)
- C7 owns effect/direction classification (SUPPORT, CHALLENGE, MIXED, NEUTRAL)
- C7 owns strength classification (STRONG, MODERATE, WEAK)
- C7 produces canonical `CareerLordRelationshipSemantic[]` results

### W1.6.3 Integration Contract

**C7 Adapter (`careerLordRelationshipIntegration.ts`):**
- Export `interface CareerLordRelationshipIntegrationInput { readonly structural: CareerStructuralReasoning; }`
- Export `function buildCareerLordRelationships(input: CareerLordRelationshipIntegrationInput): readonly CareerLordRelationshipSemantic[]`
- Extract canonical `CareerHouseRelationship[]` from `input.structural.evidence` (each `CareerStructuralEvidence` has a `.relationship` field)
- Delegate to `interpretCareerLordRelationships(...)` for semantic interpretation
- Do NOT read the Horoscope directly
- Do NOT re-detect relationships — C7 must only interpret what C4 already produced
- Freeze the returned array
- Must not mutate `input.structural`

### W1.6.4 Constraints

- C7 does NOT modify C5 relevance or C6 condition
- C7 does NOT do Dasha/D10/timing
- C7 does NOT produce final conclusion or scoring
- C7 does NOT wire `CareerNatalAnalysis.lordRelationships` (deferred to C4–C7 aggregation wave)
- C7 must NOT create a competing `CareerLordRelationship` structural type
- C7 must NOT create a second relationship-detection or identity mechanism

### W1.6.5 Direction Field Mapping

The spec's `direction` naming maps to the existing `effect` field in `CareerLordRelationshipSemantic`. This mapping was intentional to avoid duplication:

- Spec direction values: SUPPORT, CHALLENGE, MIXED, NEUTRAL
- Existing `effect` field values: SUPPORT, CHALLENGE, MIXED, NEUTRAL
- Mapping: direct 1:1 correspondence (no transformation needed)

The `effect` field is the C7 direction field. No separate `direction` field was added to avoid vocabulary duplication.

### W1.6.6 Test Coverage

C7 integration is validated by `src/domain/career/careerLordRelationshipIntegration.test.ts`:
- Real-engine integration: uses canonical chart and C4 structural reasoning; asserts deterministic mechanics only (results defined, canonical ordering stable, relationship identity preserved)
- C4-authoritative test: empty structural evidence produces empty result (C7 must not rediscover relationships)
- No-mutation test: input structural object is not mutated
- Input-order determinism: identical canonical output regardless of input evidence order
- Boundary/leakage: result objects contain no later-wave properties (dasha, md, ad, pd, d10, transit, timing, c8, c9, c10, c11, conclusion)
- Immutability: returned array and all semantic objects are frozen
- MIXED-dedup: when a MIXED C4 structural fact produces two `CareerStructuralEvidence` occurrences sharing one relationship, `buildCareerLordRelationships` yields exactly one C7 semantic for that relationship (verifying `deduplicateRelationships` collapses by key)

C7 semantic unit tests are in `src/domain/career/careerLordRelationshipSemantics.test.ts`:
- Explicit rule assertions: 10+6 → PRIMARY/SUPPORT, 10+8 → PRIMARY/CHALLENGE, 6+2 → SUPPORTING/SUPPORT, 8+12 → CHALLENGING/CHALLENGE, 6+8 → MIXED/MIXED
- Strength-by-type assertions: EXCHANGE → STRONG, COMMON_LORD → STRONG, LORD_IN_HOUSE → MODERATE, LORD_CONJUNCTION → MODERATE, LORD_ASPECT → MODERATE, HOUSE_ASPECT → WEAK

### W1.6.7 Canonical Rule Authority

**Single Canonical Source for Relationship Rules:**
- The relationship relevance/effect/strength rules now have a single canonical source in `src/domain/career/careerRelationshipRules.ts`
- Both C4 (`careerHouseRelationshipSemantics.ts`) and C7 (`careerLordRelationshipSemantics.ts`) delegate to this shared module
- `careerHouseRelationshipSemantics.ts` no longer contains its own independent copies of `resolveRelevance`/`resolveEffect`/`resolveStrength`/statement rule logic
- If a rule changes (e.g., "10 + 11 → SUPPORT"), it changes in exactly one place and both C4 structural evidence and C7 output reflect the change
- The shared module exports `resolveRelationshipRelevance`, `resolveRelationshipEffect`, and `resolveRelationshipStrength` functions

**Canonical Deduplication Sorting:**
- C7 deduplication output is canonically sorted by `careerHouseRelationshipKey` in the `deduplicateRelationships` function
- This makes the existing "Input-Order Determinism" test in `careerLordRelationshipIntegration.test.ts` meaningful and passing
- The sort ensures deterministic output regardless of input evidence order

## W1.6 — C8 Career Expression

### Purpose

C8 Career Expression integration provides the adapter layer that bridges the C4-C7 natal boundary aggregate (`CareerNatalAnalysis`) with the C8 expression semantic engine (`careerExpression.ts`). This wave is an adapter-only implementation: it does NOT modify the existing C8 semantic rules in `careerExpression.ts`, `careerNatalAnalysis.ts`, `careerStructuralReasoning.ts`, `careerPlanetaryRelevance.ts`, `careerPlanetaryCondition.ts`, or `careerLordRelationshipSemantics.ts`, unless a test exposes a genuine defect in an existing C8 semantic rule.

### Input

C8 integration consumes the C4-C7 natal boundary aggregate:

```typescript
export interface CareerExpressionIntegrationInput {
  readonly natal: CareerNatalAnalysis;
}
```

The input contains:
- `natal.structural`: C4 structural reasoning (direction, strength, primarySupport, primaryChallenge)
- `natal.relevance`: C5 planetary relevance results (per-planet relevance, roles, effect, relatedHouses, relatedPlanets)
- `natal.condition`: C6 planetary condition results (per-planet condition, relatedPlanets)
- `natal.lordRelationships`: C7 lord relationship semantics (not directly consumed by C8 adapter)

### Authority Table

C8 owns Career expression/manifestation semantics only:

|| Semantic Concept | Canonical Owner | Module/Component |
||------------------|-----------------|------------------|
|| Career expression modes | C8 | `careerExpression` |
|| C4 structural reasoning | C4 | `careerStructuralReasoning` |
|| Planetary relevance semantics | C5 | `careerPlanetaryRelevance` |
|| Planetary condition evaluation | C6 | `careerPlanetaryCondition` |
|| Lord relationship semantics | C7 | `interpretCareerLordRelationship` |

C8 must NOT:
- Recalculate C4 structural direction, strength, primarySupport, or primaryChallenge
- Recalculate C5 planetary relevance
- Recalculate C6 planetary condition
- Rediscover C7 lord relationships
- Incorporate D10, Dasha, transit, final-synthesis, score, or natal-promise data

### Flow

```
CareerNatalAnalysis (C4-C7 aggregate)
        ↓
buildCareerExpressionContext
        ↓
CareerExpressionContext
        ↓
resolveCareerExpression (existing C8 engine)
        ↓
CareerExpressionAnalysis
```

The adapter:
1. Builds `relevanceByPlanet` and `conditionByPlanet` maps from `natal.relevance` / `natal.condition`
2. Iterates `CANONICAL_PLANET_ORDER` (SUN, MOON, MARS, MERCURY, JUPITER, VENUS, SATURN, RAHU, KETU)
3. Skips planets with no C5 relevance (missing evidence is not negative evidence)
4. Maps `condition?.condition ?? 'UNAVAILABLE'` (preserves C6 UNAVAILABLE — does NOT default to WEAK/MODERATE)
5. Merges `relevance.relatedPlanets` with `condition?.relatedPlanets` deduped and sorted by canonical order
6. Sorts `relatedHouses` numerically
7. Returns a frozen `CareerExpressionContext` mapping `natal.structural.direction/strength/primarySupport/primaryChallenge` to the four structural fields
8. Freezes all nested arrays and each planet context
9. Delegates to `resolveCareerExpression` for expression semantics

### Constraints

- No C4/C5/C6 recalculation: C8 adapter must read the pre-computed values from `CareerNatalAnalysis` and must not recompute structural reasoning, planetary relevance, or planetary condition
- No C7 rediscovery: C8 adapter must not independently detect or interpret lord relationships
- No D10/Dasha/transit/final-synthesis/score/natal-promise: C8 adapter must not incorporate these later-wave data sources
- Missing-evidence rule: C6 UNAVAILABLE stays UNAVAILABLE — the adapter must not default missing conditions to WEAK or MODERATE
- Taxonomy reuse: C8 reuses `CareerManifestationMode` from `careerTypes.ts` for expression mode vocabulary
- Entrepreneurship multi-factor guardrail: C8 expression rules enforce multi-factor evidence for entrepreneurship modes (business house + supporting condition) — the adapter must not weaken this guardrail
- Output shape: C8 adapter returns `CareerExpressionAnalysis` with expressions array, primaryExpression, and statement — the adapter must not add or remove fields from this shape
- Determinism: C8 adapter must produce deterministic output regardless of input ordering — canonical planet order and sorted relatedPlanets/relatedHouses ensure this
- Immutability: All output arrays and objects from C8 adapter must be frozen

### Missing-Evidence Rule

C6 condition may be UNAVAILABLE for planets with insufficient dignity/affliction data. The adapter must preserve this UNAVAILABLE state and must not default to WEAK or MODERATE. Missing condition evidence is not negative evidence.

### Taxonomy Reuse

C8 reuses the `CareerManifestationMode` type from `careerTypes.ts` for expression mode vocabulary. The adapter must not introduce a separate expression mode taxonomy.

### Entrepreneurship Multi-Factor Guardrail

C8 expression rules enforce multi-factor evidence for entrepreneurship modes:
- `ENTREPRENEURSHIP`: Requires Mars/Jupiter in 11H + business house (2H/7H) + supporting condition
- `BUSINESS_ENTREPRENEURSHIP`: Requires Mars/Jupiter in 7H + 11H + wealth house (2H) or strong condition

The adapter must not weaken these guardrails by providing incomplete or insufficient context to the C8 engine.

### Output Shape

C8 adapter returns `CareerExpressionAnalysis` with the following shape:

```typescript
{
  expressions: readonly CareerExpression[];
  primaryExpression?: CareerExpression;
  statement: string;
}
```

The adapter must not add or remove fields from this shape.

### Determinism

C8 adapter must produce deterministic output regardless of input ordering:
- Canonical planet order (SUN, MOON, MARS, MERCURY, JUPITER, VENUS, SATURN, RAHU, KETU) ensures consistent planet iteration
- Related planets are sorted by canonical order after deduplication
- Related houses are sorted numerically
- Input ordering of `natal.relevance` and `natal.condition` arrays does not affect output

### Immutability

All output from C8 adapter must be frozen:
- `CareerExpressionContext` object is frozen
- `relevantPlanets` array is frozen
- Each `CareerExpressionPlanetContext` object is frozen
- Nested arrays (`roles`, `relatedHouses`, `relatedPlanets`) are frozen
- `CareerExpressionAnalysis` result from `resolveCareerExpression` is frozen (by existing C8 engine)

### Semantic Hardening Candidates (Deferred)

The following C8 semantic hardening candidates are noted for future waves but are NOT implemented in this adapter-only wave:

1. **`deduplicateEvidenceByMode` is "first-occurrence-by-planet" not true semantic dedup**: The current implementation in `careerExpression.ts` deduplicates evidence by planet within each mode, but this is a first-occurrence heuristic rather than true semantic deduplication. A future wave may implement semantic identity-based deduplication aligned with the canonical evidence identity contract (W0.2/W0.4).

2. **`resolvePrimaryExpression` uses a fixed semantic hierarchy, not weight/count**: The current implementation in `careerExpression.ts` selects the primary expression using a fixed semantic hierarchy (LEADERSHIP > MANAGEMENT > AUTHORITY > BUSINESS_ENTREPRENEURSHIP > ENTREPRENEURSHIP > TECHNICAL_SPECIALIZATION > SPECIALIZATION > PUBLIC_INSTITUTIONAL > SERVICE_EMPLOYMENT > INDEPENDENT_WORK > EMPLOYMENT). A future wave may implement weight-based or count-based primary expression selection.

These candidates are deferred to avoid scope creep in this adapter-only wave. The adapter must not implement these hardening changes.
