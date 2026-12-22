import { validateCareerC11EvidenceIntegrity, type CareerC11EvidenceIntegrity } from './careerFinalSynthesis/careerC11EvidenceIntegrity';
import {
  accountEvidence, assertUniqueAccountingSourceIds, classificationConflicts,
  type CanonicalEvidenceAccounting, type EvidenceClassificationConflict
} from '../reasoning/evidenceAccountingTypes';
import type {
  CareerNatalAnalysis
} from './careerNatalAnalysis';

import type {
  CareerExpressionAnalysis,
  CareerExpressionDirection,
  CareerExpressionStrength
} from './careerExpression';

import type {
  CareerDashaCanonicalAnalysis
} from './careerDasha/careerDashaCanonicalTypes';

import type {
  CareerD10CanonicalAnalysis
} from './careerD10/careerD10CanonicalTypes';

import type {
  CareerD10QualificationDirection,
  CareerD10QualificationStrength
} from './careerD10/careerD10QualificationTypes';

import type {
  CareerFinalSynthesisResult
} from './careerFinalSynthesis/careerFinalSynthesisTypes';

import type {
  WeightedReasoningEvidence,
  ReasoningDirection,
  DomainStrength
} from '../reasoning/reasoningTypes';



import type {
  CareerDashaCanonicalEvidence,
  CareerDashaCanonicalEffect
} from './careerDasha/careerDashaCanonicalTypes';

import type {
  CareerD10CanonicalEvidence
} from './careerD10/careerD10CanonicalTypes';

import {
  assertUniqueDomainEvidenceOccurrenceIds,
  createDomainEvidence,
  validateDomainEvidenceRootLinks,
  type DomainEvidence,
  tryResolveSemanticIdentity,
  tryResolveC11SemanticIdentity
} from '../interpretation/DomainEvidence';

import type {
  EvidencePolarity,
  EvidenceStrength,
  EvidenceRole,
  EvidencePhase,
  EvidenceSource
} from '../interpretation/DomainInterpretationTypes';

import type {
  EvidenceProvenance
} from '../careerWealth/provenance/evidenceProvenance';

/**
 * Adapts canonical CAREER_STRUCTURAL_* ruleIds to manifestation-compatible rule patterns.
 *
 * Canonical C4 evidence emits ruleIds like CAREER_STRUCTURAL_<semanticKey> based on specific
 * house relationships (e.g., CAREER_STRUCTURAL_10:11:COMMON_LORD:SUN:SATURN:PRIMARY:SUPPORT:STRONG:false).
 * Manifestation synthesis expects legacy rule patterns like CAREER_10H_STRONG_001, CAREER_SUN_RELEVANCE_001, etc.
 *
 * IMPORTANT: This adapter only emits legacy rule IDs when the canonical evidence actually establishes
 * the full proposition of the legacy rule. The canonical evidence encodes house relationships but
 * does NOT encode:
 * - Lord dignity (required for CAREER_10L_DIGNITY_001)
 * - Specific yoga conditions (required for CAREER_YOGA_CONFIRMATION_001)
 * - Manifestation-specific planet relevance (beyond mere presence as lordA/lordB)
 *
 * Therefore, this adapter returns an empty array for canonical ruleIds - the semantic information
 * needed to establish legacy manifestation rules is not present in the canonical evidence.
 * Manifestation synthesis should be updated to directly interpret canonical ruleIds or canonical
 * analysis should be enhanced to emit the missing semantic information.
 *
 * This conservative approach prevents false positives and maintains correctness.
 */
function adaptCanonicalRuleIdToManifestationRules(
  canonicalRuleId: string
): readonly string[] {
  if (!canonicalRuleId.startsWith('CAREER_STRUCTURAL_')) {
    // Not a canonical ruleId - return as-is for other sources
    return [canonicalRuleId];
  }

  // Canonical evidence does not contain the semantic depth to establish legacy manifestation rules
  // Return empty array to indicate no legacy rule mapping is possible
  return Object.freeze([]);
}

/**
 * Input contract for canonical Career evidence mapper.
 * Binds aliases to the actual repo types from C4–C11.
 */
export interface CanonicalCareerEvidenceInput {
  readonly natal: CareerNatalAnalysis;
  readonly expression: CareerExpressionAnalysis;
  readonly dasha: CareerDashaCanonicalAnalysis;
  readonly d10: CareerD10CanonicalAnalysis;
  readonly finalSynthesis: CareerFinalSynthesisResult;
}

/**
 * Occurrence trace for a single evidence record within a semantic group.
 *
 * Records the provenance of each occurrence before deduplication.
 */
export interface EvidenceOccurrenceTrace {
  readonly id: string;
  readonly relatedEvidenceIds: readonly string[];
  readonly rootEvidenceIds: readonly string[];
  readonly ruleId?: string;
  readonly producerStage: string; // Derived from phase (e.g., 'NATAL_PROMISE', 'DASHA_ACTIVATION')
  readonly polarity: EvidencePolarity;
}

/**
 * Semantic evidence group with occurrence trace.
 *
 * Groups all occurrences of the same semantic identity (identityKey) together,
 * preserving their individual provenance before deduplication.
 */
export interface SemanticEvidenceGroup {
  readonly identityKey: string;
  readonly occurrences: readonly EvidenceOccurrenceTrace[];
  readonly merged: boolean; // True if occurrences were merged (same polarity, non-MIXED)
  readonly classificationConflicts?: readonly EvidenceClassificationConflict[];
  readonly mixed: boolean; // True if group contains both SUPPORTING and CHALLENGING polarities
}

/**
 * Contradictory evidence diagnostic.
 *
 * Represents evidence that the canonical producer emitted but cannot be mapped
 * due to contradictory direction/effect combinations. This must surface as a diagnostic
 * per the C9 contract, distinguishing it from unavailable evidence (which may be omitted).
 */
export interface ContradictoryEvidenceDiagnostic {
  readonly identityKey: string;
  readonly evidenceId: string;
  readonly reason: string;
}

/**
 * Pure mapper that converts canonical Career reasoning outputs (C4–C10)
 * into the existing DomainEvidence model.
 *
 * This mapper:
 * - Reuses established identity/provenance conventions from careerStructuralReasoningIntegration
 * - Preserves identityKey, ruleId, sourceIds as distinct concepts
 * - Maps per-layer evidence with appropriate phase/source/role assignments
 * - Deduplicates by identityKey without weight inflation
 * - Produces deep-frozen, deterministic output
 * - Uses C11 only for reference validation, never as an evidence source
 * - Returns both evidence and C11 validation result for observability
 * - Returns dedup trace (SemanticEvidenceGroup[]) for provenance preservation
 * - Returns contradictory evidence diagnostics for C9 contract enforcement
 *
 * Integration Note:
 * This mapper is wired into interpretCareerV2 on the production path (P2-11C Gate 5).
 * Legacy evidence paths (buildCareerEvidence, toDomainEvidence, dashaFactorsEvidence) are disabled
 * to prevent double-counting.
 */
export interface RootEvidenceLinkDiagnostic {
  readonly sourceOccurrenceId: string;
  readonly rootIdentityKey: string;
  readonly code: 'ROOT_EVIDENCE_REFERENCE_UNRESOLVED' | 'ROOT_EVIDENCE_SELF_REFERENCE' | 'ROOT_EVIDENCE_CYCLE';
}

export interface RootEvidenceValidationResult {
  readonly isValid: boolean;
  readonly unresolved: readonly RootEvidenceLinkDiagnostic[];
}

export interface CanonicalCareerEvidenceOutput {
  readonly accounting: readonly CanonicalEvidenceAccounting[];
  readonly evidence: readonly DomainEvidence[];
  readonly c11Validation: C11ValidationResult;
  readonly dedupTrace: readonly SemanticEvidenceGroup[];
  readonly contradictoryEvidence: readonly ContradictoryEvidenceDiagnostic[];
  readonly rootEvidenceValidation: RootEvidenceValidationResult;
}

export function mapCanonicalCareerEvidence(
  input: CanonicalCareerEvidenceInput
): CanonicalCareerEvidenceOutput {
  const natalEvidence = mapNatalEvidence(input.natal);
  const expressionEvidence = mapExpressionEvidence(input.expression);
  const { evidence: dashaEvidence, contradictoryEvidence: dashaContradictory } = mapDashaEvidence(input.dasha);
  const d10Evidence = mapD10Evidence(input.d10);

  // Transit: only map if a real transit evidence producer is present
  // For this PR, there is no canonical transit evidence producer, so emit nothing
  const transitEvidence: DomainEvidence[] = [];

  const allEvidence = [
    ...natalEvidence,
    ...expressionEvidence,
    ...dashaEvidence,
    ...d10Evidence,
    ...transitEvidence
  ];

  // Occurrence IDs are globally unique within one canonical Career evidence graph.
  // Reusing an occurrence ID is not a duplicate fact; it is an invalid graph.
  assertUniqueDomainEvidenceOccurrenceIds(allEvidence);

  const { evidence: deduplicated, dedupTrace } = deduplicateCanonicalEvidence(allEvidence);
  const rootEvidenceValidation = validateRootEvidenceLinks(deduplicated);
  const sorted = sortCanonicalEvidence(deduplicated);

  // C11 validation: check that produced evidence IDs are cross-referenceable
  // Validation result is surfaced in the output for observability
  const c11Validation = validateAgainstFinalSynthesis(sorted, input.finalSynthesis);

  const accounting = Object.freeze(dedupTrace.map(group =>
    accountEvidence(group.identityKey, group.occurrences.map(occurrence => occurrence.id))
  ));
  // Adapter-boundary enforcement of the CanonicalEvidenceAccounting global
  // sourceIds uniqueness precondition: one original occurrence may be
  // accounted to exactly one semantic identity. Overlapping aggregates must
  // throw here, not silently double-count downstream.
  assertUniqueAccountingSourceIds(accounting);

  return Object.freeze({
    accounting,
    evidence: Object.freeze(sorted),
    c11Validation,
    dedupTrace,
    contradictoryEvidence: Object.freeze(dashaContradictory),
    rootEvidenceValidation
  });
}

/**
 * Validates that every declared root link resolves to a semantic identity
 * present in this canonical Career evidence graph. Occurrence IDs and producer
 * source IDs are deliberately not accepted as root identities.
 */
export function validateRootEvidenceLinks(
  evidence: readonly DomainEvidence[]
): RootEvidenceValidationResult {
  return validateDomainEvidenceRootLinks(evidence);
}

/**
 * Exposed validation function for testing C11 reference checking.
 * This allows tests to assert on the validation result without affecting the main mapper output.
 */
export function validateC11References(
  evidence: readonly DomainEvidence[],
  finalSynthesis: CareerFinalSynthesisResult
): C11ValidationResult {
  return validateAgainstFinalSynthesis(evidence, finalSynthesis);
}

/**
 * Normalizes source evidence IDs to canonical underscore delimiter format.
 *
 * PROVENANCE FIX (Gate D):
 * Canonical evidence IDs use underscore delimiters (e.g., CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_...)
 * while source IDs from C4 producers use colon delimiters (e.g., CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:...).
 *
 * CONTRACT: This function performs delimiter normalization only (colon→underscore). It does NOT
 * fabricate identity - the normalized values are the actual upstream source IDs in canonical format.
 * The upstream producers (C4-C10) emit colon-delimited source IDs; these are real provenance references
 * that must be normalized to underscore format to resolve correctly in the evidence continuity validator.
 *
 * @param sourceIds - Raw source IDs from canonical evidence (colon-delimited)
 * @returns Normalized source IDs with colons replaced by underscores
 */
function normalizeSourceIds(sourceIds: readonly string[]): readonly string[] {
  return sourceIds.map(id => id.replace(/:/g, '_'));
}

/**
 * Exposed sort function for testing invalid evidence filtering.
 *
 * This allows tests to directly unit-test the sort helper's behavior with records
 * that have empty id and/or empty identityKey (invalid evidence that should be filtered).
 *
 * NOTE: Invalid evidence (empty id) cannot enter through the public mapper boundary
 * because createDomainEvidence throws on empty id. These unit tests use raw DomainEvidence
 * objects to bypass factory validation and prove the filtering logic works defensively.
 * End-to-end integration tests use valid evidence through the public mapper path.
 */
export { sortCanonicalEvidence, validateAgainstFinalSynthesis };

/**
 * Exposed deduplication function for testing the no-identityKey path.
 *
 * This allows tests to directly unit-test the dedup helper's behavior with records
 * that have identityKey: undefined, which cannot be produced by current canonical producers (C4-C10).
 *
 * Deduplicates evidence by identityKey with deterministic merge behavior:
 * - Merges occurrence sourceIds without loss
 * - Does NOT inflate weight/priority (max single-occurrence, not sum)
 * - Consistent with C4 MIXED contract (W0.2)
 * - MIXED occurrences (SUPPORTING + CHALLENGING with same identityKey) are NOT merged
 * - Records without identityKey are emitted as separate items (non-deduplicable)
 * - Mergeable metadata fields (evidenceFamily, dimension) use lexicographically-smallest selection
 *   to ensure input order does not affect merged output
 * - Builds occurrence trace for provenance preservation
 *
 * Returns both deduplicated evidence and dedup trace.
 */
export function deduplicateCanonicalEvidence(
  evidence: readonly DomainEvidence[]
): { readonly evidence: DomainEvidence[]; readonly dedupTrace: readonly SemanticEvidenceGroup[] } {
  const byIdentityKey = new Map<string, DomainEvidence[]>();
  const noIdentityKey: DomainEvidence[] = [];

  // Separate records with and without identityKey
  for (const e of evidence) {
    if (e.identityKey === undefined) {
      // Records without identityKey are non-deduplicable - emit each as separate
      noIdentityKey.push(e);
    } else {
      // Group by identityKey for semantic dedup
      const existing = byIdentityKey.get(e.identityKey) ?? [];
      byIdentityKey.set(e.identityKey, [...existing, e]);
    }
  }

  const result: DomainEvidence[] = [];
  const dedupTrace: SemanticEvidenceGroup[] = [];

  // Emit non-deduplicable records (no identityKey) as-is
  noIdentityKey.forEach(e => result.push(e));

  // Merge each identityKey group
  for (const [identityKey, group] of byIdentityKey.entries()) {
    if (group.length === 1) {
      result.push(group[0]);
      // Add trace for single-occurrence group
      dedupTrace.push({
        identityKey,
        occurrences: [{
          id: group[0].id,
          relatedEvidenceIds: group[0].relatedEvidenceIds,
          rootEvidenceIds: group[0].rootEvidenceIds ?? Object.freeze([]),
          ruleId: group[0].ruleId,
          producerStage: group[0].phase,
          polarity: group[0].polarity
        }],
        merged: false,
        mixed: false
      });
      continue;
    }

    // Check if this is a MIXED split (SUPPORTING + CHALLENGING with same identityKey)
    const polarities = new Set(group.map(e => e.polarity));
    const isMixedSplit = polarities.has('SUPPORTING') && polarities.has('CHALLENGING');

    // Validate non-polarity field agreement for ALL multi-item groups (including MIXED)
    // This ensures MIXED groups only differ in polarity, not in other semantic fields
    assertNonPolarityFieldsAgree(group, identityKey);

    // Build occurrence trace for this group
    const occurrenceTrace: EvidenceOccurrenceTrace[] = group.map(e => ({
      id: e.id,
      relatedEvidenceIds: e.relatedEvidenceIds,
      rootEvidenceIds: e.rootEvidenceIds ?? Object.freeze([]),
      ruleId: e.ruleId,
      producerStage: e.phase,
      polarity: e.polarity
    }));

    // Classification conflicts are recorded for EVERY multi-occurrence
    // same-identity group regardless of merge path (diagnostic-only; merge
    // results are unchanged). Polarity is the only classification axis allowed
    // to diverge — assertNonPolarityFieldsAgree above throws on strength and
    // all other semantic-field disagreement, so those can never surface here
    // as soft conflicts. Single-occurrence groups cannot conflict and emit
    // no trace field.
    const groupClassificationConflicts = classificationConflicts(
      identityKey, occurrenceTrace, 'polarity', item => item.id, item => item.polarity
    );

    // If MIXED split, keep both occurrences separate (don't merge)
    if (isMixedSplit) {
      group.forEach(e => result.push(e));
      dedupTrace.push({
        identityKey,
        occurrences: Object.freeze(occurrenceTrace),
        merged: false,
        classificationConflicts: groupClassificationConflicts,
        mixed: true
      });
      continue;
    }

    // Merge other duplicates (same polarity)
    const first = group[0];

    // Assert polarity agreement (should not differ after MIXED check)
    for (const e of group) {
      if (e.polarity !== first.polarity) {
        throw new Error(
          `Semantic field disagreement in dedup: polarity differs for identityKey "${identityKey}" (${e.polarity} vs ${first.polarity})`
        );
      }
    }

    const allSourceIds = group.flatMap(e => e.relatedEvidenceIds);
    const maxPriority = Math.max(...group.map(e => e.priority));

    // Deterministic selection for mergeable metadata fields
    // Use lexicographically-smallest value to ensure order-independence
    const allEvidenceFamilies = group.map(e => e.evidenceFamily).filter((f): f is string => f !== undefined);
    const allDimensions = group.map(e => e.dimension).filter((d): d is 'ACCUMULATION' | 'GAINS' | 'FORTUNE' | 'SPECULATION' => d !== undefined);
    const evidenceFamily = allEvidenceFamilies.length > 0 ? allEvidenceFamilies.sort()[0] : undefined;
    const dimension = allDimensions.length > 0 ? allDimensions.sort()[0] : undefined;

    // Merge ruleId: collect all unique ruleIds from occurrences
    // If all occurrences have the same ruleId, use that single value
    // If occurrences have different ruleIds (legitimate multi-provenance), set to undefined
    // The occurrence trace preserves individual ruleIds for provenance tracking
    const allRuleIds = group.map(e => e.ruleId).filter((r): r is string => r !== undefined);
    const uniqueRuleIds = Array.from(new Set(allRuleIds)).sort();
    const mergedRuleId = uniqueRuleIds.length === 1 ? uniqueRuleIds[0] : undefined;

    // Merge provenance: collect all unique provenance.ruleIds from occurrences
    // If all occurrences have the same provenance, use that single provenance
    // If occurrences have different provenances (legitimate multi-provenance), omit provenance entirely
    // The occurrence trace preserves individual provenances for provenance tracking
    const allProvenanceRuleIds = group
      .map(e => e.provenance?.ruleId)
      .filter((r): r is string => r !== undefined);
    const uniqueProvenanceRuleIds = Array.from(new Set(allProvenanceRuleIds)).sort();
    const mergedProvenance = first.provenance && uniqueProvenanceRuleIds.length > 0
      ? (uniqueProvenanceRuleIds.length === 1 ? first.provenance : undefined)
      : first.provenance;
    const sourceStrengths = Array.from(new Set(group.flatMap(e => [
      ...(e.sourceStrength !== undefined ? [e.sourceStrength] : []),
      ...(e.sourceStrengths ?? [])
    ]))).sort();

    const mergedEvidence = createDomainEvidence({
      id: first.id,
      sourceType: first.sourceType,
      domain: first.domain,
      role: first.role,
      phase: first.phase,
      source: first.source,
      statement: first.statement,
      polarity: first.polarity,
      strength: first.strength,
      ...(sourceStrengths.length === 1 ? { sourceStrength: sourceStrengths[0] } : {}),
      ...(sourceStrengths.length > 1 ? { sourceStrengths } : {}),
      priority: maxPriority,
      ruleId: mergedRuleId,
      relatedEvidenceIds: Array.from(new Set(allSourceIds)).sort(),
      rootEvidenceIds: Array.from(new Set(group.flatMap(e => e.rootEvidenceIds ?? []))).sort(),
      notes: `Merged ${group.length} occurrences with identityKey: ${identityKey}${uniqueRuleIds.length > 1 ? ` (multi-provenance: ${uniqueRuleIds.join(', ')})` : ''}`,
      provenance: mergedProvenance,
      timing: first.timing,
      evidenceFamily,
      dimension,
      planet: first.planet,
      house: first.house,
      identityKey
    });

    result.push(mergedEvidence);

    // Add trace for merged group
    dedupTrace.push({
      identityKey,
      occurrences: Object.freeze(occurrenceTrace),
      merged: true,
      classificationConflicts: groupClassificationConflicts,
      mixed: false
    });
  }

  // Sort dedupTrace deterministically by identityKey to ensure input order does not affect output
  const sortedDedupTrace = [...dedupTrace].sort((a, b) => a.identityKey.localeCompare(b.identityKey));

  return {
    evidence: result,
    dedupTrace: Object.freeze(sortedDedupTrace.map(group => Object.freeze({
      ...group,
      occurrences: Object.freeze(group.occurrences.map(occurrence => Object.freeze(occurrence)))
    })))
  };
}

/**
 * Maps natal evidence (C4–C7) to DomainEvidence.
 *
 * Phase: NATAL_PROMISE
 * Source: C4_STRUCTURAL_REASONING (aggregate source for all C4-C7 natal components)
 * SourceType: derived from layer (YOGA→YOGA, others→STRUCTURAL)
 *   - Note: WeightedReasoningEvidence does not distinguish between structural/relevance/condition/lordRelationships producers.
 *   - Conservative mapping: use STRUCTURAL for most layers, YOGA for yoga evidence. Do not assert PLANET for non-planetary factors.
 * Role: from WeightedReasoningEvidence.layer (PRIMARY_PROMISE→PRIMARY, SECONDARY_SUPPORT→SECONDARY, etc.)
 * Polarity: from direction (SUPPORT→SUPPORTING, CHALLENGE→CHALLENGING, NEUTRAL→NEUTRAL)
 * MIXED: via C4 split convention preserving one shared identityKey
 *
 * Preserves: identityKey, ruleId, sourceIds
 */
function mapNatalEvidence(
  natal: CareerNatalAnalysis
): DomainEvidence[] {
  const result: DomainEvidence[] = [];

  for (const evidence of natal.evidence) {
    const sourceType = mapLayerToSourceType(evidence.layer);
    const strength = mapStrength(evidence.strength);

    // Exclude records with unmappable strength
    if (strength === null) {
      continue;
    }

    // Handle MIXED direction by splitting into two occurrences (reusing C4 convention)
    if (evidence.direction === 'MIXED') {
      const role = mapLayerToRole(evidence.layer);
      const polaritySupporting = 'SUPPORTING' as const;
      const polarityChallenging = 'CHALLENGING' as const;

      const notes = `C4-C7 natal direction: MIXED. Split into SUPPORTING and CHALLENGING occurrences of the same semantic fact; canonical dedup merges these into one MIXED record.`;

      // Both occurrences share the same identityKey
      const identityKey = evidence.identityKey;

      // Adapt canonical ruleId to manifestation-compatible patterns
      const adaptedRuleIds = evidence.ruleId ? adaptCanonicalRuleIdToManifestationRules(evidence.ruleId) : [];

      // Create SUPPORTING occurrence
      const supportingEvidence = createDomainEvidence({
        id: `${evidence.evidenceId}:SUPPORTING`,
        sourceType,
        domain: 'CAREER',
        role,
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: evidence.statement,
        polarity: polaritySupporting,
        strength,
        sourceStrength: evidence.strength,
        priority: evidence.priority,
        ruleId: evidence.ruleId, // Keep canonical ruleId authoritative
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        rootEvidenceIds: evidence.rootEvidenceIds,
        notes,
        provenance: evidence.ruleId ? {
          evidenceId: `${evidence.evidenceId}:SUPPORTING`,
          ruleId: evidence.ruleId, // Keep canonical ruleId in provenance
          domain: 'CAREER',
          axis: 'NATAL',
          source: 'C4_STRUCTURAL_REASONING',
          effect: 'MIXED',
          strength: mapLayerToProvenanceStrength(evidence.layer)
        } : undefined,
        identityKey,
        manifestationRuleIds: adaptedRuleIds.length > 0 ? adaptedRuleIds : undefined
      });

      // Create CHALLENGING occurrence
      const challengingEvidence = createDomainEvidence({
        id: `${evidence.evidenceId}:CHALLENGING`,
        sourceType,
        domain: 'CAREER',
        role,
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: evidence.statement,
        polarity: polarityChallenging,
        strength,
        sourceStrength: evidence.strength,
        priority: evidence.priority,
        ruleId: evidence.ruleId, // Keep canonical ruleId authoritative
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        notes,
        provenance: evidence.ruleId ? {
          evidenceId: `${evidence.evidenceId}:CHALLENGING`,
          ruleId: evidence.ruleId, // Keep canonical ruleId in provenance
          domain: 'CAREER',
          axis: 'NATAL',
          source: 'C4_STRUCTURAL_REASONING',
          effect: 'MIXED',
          strength: mapLayerToProvenanceStrength(evidence.layer)
        } : undefined,
        identityKey,
        manifestationRuleIds: adaptedRuleIds.length > 0 ? adaptedRuleIds : undefined
      });

      result.push(supportingEvidence, challengingEvidence);
    } else {
      // Non-MIXED directions: map directly
      const role = mapLayerToRole(evidence.layer);
      const polarity = mapDirectionToPolarity(evidence.direction);

      // Adapt canonical ruleId to manifestation-compatible patterns
      const adaptedRuleIds = evidence.ruleId ? adaptCanonicalRuleIdToManifestationRules(evidence.ruleId) : [];

      const domainEvidence = createDomainEvidence({
        id: evidence.evidenceId,
        sourceType,
        domain: 'CAREER',
        role,
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: evidence.statement,
        polarity,
        strength,
        sourceStrength: evidence.strength,
        priority: evidence.priority,
        ruleId: evidence.ruleId, // Keep canonical ruleId authoritative
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        rootEvidenceIds: evidence.rootEvidenceIds,
        provenance: evidence.ruleId ? {
          evidenceId: evidence.evidenceId,
          ruleId: evidence.ruleId, // Keep canonical ruleId in provenance
          domain: 'CAREER',
          axis: 'NATAL',
          source: 'C4_STRUCTURAL_REASONING',
          effect: mapDirectionToProvenanceEffect(evidence.direction),
          strength: mapLayerToProvenanceStrength(evidence.layer)
        } : undefined,
        identityKey: evidence.identityKey,
        manifestationRuleIds: adaptedRuleIds.length > 0 ? adaptedRuleIds : undefined
      });

      result.push(domainEvidence);
    }
  }

  return result;
}

/**
 * Maps expression evidence (C8) to DomainEvidence.
 *
 * Phase: MODIFIER
 * Source: D1
 * Role: MODIFIER
 * Polarity: derived from parent CareerExpression.direction
 *   - SUPPORTED → SUPPORTING
 *   - CONDITIONAL → SUPPORTING (preserve conditional via notes)
 *   - NEUTRAL → NEUTRAL
 *   - UNAVAILABLE → NEUTRAL structural evidence for an existing CANDIDATE expression
 *     (no direction is asserted; this is not a relaxation of fail-closed negative evidence)
 * Strength: derived from parent CareerExpression.strength via exhaustive mapping
 *   - STRONG → STRONG
 *   - MODERATE → MODERATE
 *   - WEAK → WEAK
 *   - UNAVAILABLE → exclude record (not negative evidence)
 *
 * Maps each expression's actual CareerExpressionEvidence records.
 * Does NOT fabricate a ruleId (expression evidence has none).
 * Does NOT convert the aggregate expression status into a new fact.
 */
function mapExpressionEvidence(
  expression: CareerExpressionAnalysis
): DomainEvidence[] {
  const result: DomainEvidence[] = [];

  for (const expr of expression.expressions) {
    const isUnavailableDirection = expr.direction === 'UNAVAILABLE';
    const polarity = isUnavailableDirection
      ? 'NEUTRAL'
      : mapExpressionDirectionToPolarity(expr.direction);
    const strength = isUnavailableDirection
      ? 'WEAK'
      : mapExpressionStrengthToEvidenceStrength(expr.strength);

    // Exclude available-direction records with unmappable strength (UNAVAILABLE).
    // UNAVAILABLE direction is structural CANDIDATE evidence and remains NEUTRAL.
    if (strength === null) {
      continue;
    }

    const notes = isUnavailableDirection
      ? 'Structural fact: CANDIDATE expression exists. Legacy direction is UNAVAILABLE; no directional claim is asserted.'
      : expr.direction === 'CONDITIONAL'
        ? `Expression direction: CONDITIONAL. Treated as SUPPORTING with conditional flag.`
        : undefined;

    for (const evidence of expr.evidence) {
      const domainEvidence = createDomainEvidence({
        id: evidence.id,
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'MODIFIER',
        phase: 'MODIFIER',
        source: 'D1',
        statement: evidence.statement,
        polarity,
        strength,
        sourceStrength: expr.strength,
        priority: evidence.weight,
        relatedEvidenceIds: [],
        notes,
        // Do NOT fabricate ruleId for expression evidence
        identityKey: evidence.id // Use evidence id as identityKey for dedup
      });

      result.push(domainEvidence);
    }
  }

  return result;
}

/**
 * Maps Dasha evidence (C9) to DomainEvidence.
 *
 * Phase: DASHA_ACTIVATION
 * Source: DASHA
 * Role: TIMING
 * Polarity: from direction
 * Strength: via exhaustive DomainStrength → EvidenceStrength mapping
 * MIXED: via split convention preserving one shared identityKey (consistent with natal)
 *
 * Maps from dasha.evidence (CareerDashaCanonicalEvidence).
 * Preserves: identityKey, id, sourceIds
 * C9 must NOT become natal promise (enforced by phase assignment).
 *
 * Double-counting guard:
 * - Canonical C9 evidence carries source === 'DASHA' and phase === 'DASHA_ACTIVATION'
 * - synthesizeCareerManifestations/resolveManifestation excludes source === 'DASHA' from natal scoring
 * - This ensures Dasha evidence contributes zero to natal manifestation scoring (timing-only contribution)
 *
 * Eligibility filtering:
 * - Uses checkDashaEvidenceMappable to distinguish unavailable vs contradictory evidence
 * - UNAVAILABLE (unmappable strength): silently filtered (producer indicates insufficient data)
 * - CONTRADICTORY (direction/effect disagreement): emits diagnostic (C9 contract violation)
 * - MAPPABLE: emits DomainEvidence
 *
 * Returns both evidence array and contradictory evidence diagnostics.
 */
function mapDashaEvidence(
  dasha: CareerDashaCanonicalAnalysis
): { readonly evidence: DomainEvidence[]; readonly contradictoryEvidence: ContradictoryEvidenceDiagnostic[] } {
  const result: DomainEvidence[] = [];
  const contradictoryEvidence: ContradictoryEvidenceDiagnostic[] = [];

  for (const evidence of dasha.evidence) {
    const mappability = checkDashaEvidenceMappable(evidence);

    if (mappability.kind === 'UNAVAILABLE') {
      // Unavailable evidence (unmappable strength) - silently filter per C9 contract
      continue;
    }

    if (mappability.kind === 'CONTRADICTORY') {
      // Contradictory evidence - emit diagnostic per C9 contract
      contradictoryEvidence.push({
        identityKey: evidence.identityKey,
        evidenceId: evidence.id,
        reason: mappability.reason
      });
      continue;
    }

    // MAPPABLE - proceed with mapping
    const strength = mapDomainStrengthToEvidenceStrength(evidence.strength);
    if (strength === null) {
      continue; // Should not happen if mappability is MAPPABLE, but defensive
    }

    // Handle MIXED direction by splitting into two occurrences (consistent with natal convention)
    if (evidence.direction === 'MIXED') {
      const notes = `C9 Dasha direction: MIXED. Split into SUPPORTING and CHALLENGING occurrences of the same semantic fact; canonical dedup merges these into one MIXED record.`;

      // Both occurrences share the same identityKey
      const identityKey = evidence.identityKey;

      // Create SUPPORTING occurrence
      const supportingEvidence = createDomainEvidence({
        id: `${evidence.id}:SUPPORTING`,
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'TIMING',
        phase: 'DASHA_ACTIVATION',
        source: 'DASHA',
        statement: evidence.statement,
        polarity: 'SUPPORTING' as const,
        strength,
        sourceStrength: evidence.strength,
        priority: 1,
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        rootEvidenceIds: evidence.provenance.natalRootIds,
        notes,
        timing: {
          period: evidence.level,
          level: evidence.level,
          planet: evidence.planet
        },
        identityKey
      });

      // Create CHALLENGING occurrence
      const challengingEvidence = createDomainEvidence({
        id: `${evidence.id}:CHALLENGING`,
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'TIMING',
        phase: 'DASHA_ACTIVATION',
        source: 'DASHA',
        statement: evidence.statement,
        polarity: 'CHALLENGING' as const,
        strength,
        sourceStrength: evidence.strength,
        priority: 1,
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        rootEvidenceIds: evidence.provenance.natalRootIds,
        notes,
        timing: {
          period: evidence.level,
          level: evidence.level,
          planet: evidence.planet
        },
        identityKey
      });

      result.push(supportingEvidence, challengingEvidence);
    } else {
      // Non-MIXED directions: map directly
      const polarity = mapDirectionToPolarity(evidence.direction);

      // Canonical Dasha evidence aggregates multiple activation references and has no single ruleId.
      // Keep those references on the evidence record instead of choosing one arbitrarily.
      const domainEvidence = createDomainEvidence({
        id: evidence.id,
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'TIMING',
        phase: 'DASHA_ACTIVATION',
        source: 'DASHA',
        statement: evidence.statement,
        polarity,
        strength,
        sourceStrength: evidence.strength,
        priority: 1,
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        rootEvidenceIds: evidence.provenance.natalRootIds,
        timing: {
          period: evidence.level,
          level: evidence.level,
          planet: evidence.planet
        },
        identityKey: evidence.identityKey
      });

      result.push(domainEvidence);
    }
  }

  return {
    evidence: result,
    contradictoryEvidence
  };
}

/**
 * Maps D10 evidence (C10) to DomainEvidence.
 *
 * Phase: VARGA_CONFIRMATION
 * Source: D10
 * Role: CONFIRMATION
 * Polarity: from direction
 * Strength: via exhaustive CareerD10QualificationStrength → EvidenceStrength mapping
 *
 * Maps from d10.evidence (CareerD10CanonicalEvidence).
 * Preserves: identityKey, id, sourceIds, provenance.ruleIds
 * D10 must NOT become natal promise (enforced by phase assignment).
 */
function mapD10Evidence(
  d10: CareerD10CanonicalAnalysis
): DomainEvidence[] {
  const result: DomainEvidence[] = [];

  for (const evidence of d10.evidence) {
    const strength = mapD10StrengthToEvidenceStrength(evidence.d10Strength);

    // Exclude records with unmappable strength
    if (strength === null) {
      continue;
    }

    // Handle MIXED direction by splitting into two occurrences (consistent with natal convention)
    if (evidence.direction === 'MIXED') {
      const notes = `D10 direction: MIXED. Split into SUPPORTING and CHALLENGING occurrences of the same semantic fact; canonical dedup merges these into one MIXED record.`;

      // Both occurrences share the same identityKey
      const identityKey = evidence.identityKey;

      // Create SUPPORTING occurrence
      const supportingEvidence = createDomainEvidence({
        id: `${evidence.id}:SUPPORTING`,
        sourceType: 'VARGA',
        domain: 'CAREER',
        role: 'CONFIRMATION',
        phase: 'VARGA_CONFIRMATION',
        source: 'D10',
        statement: evidence.statement,
        polarity: 'SUPPORTING' as const,
        strength,
        sourceStrength: evidence.d10Strength,
        priority: evidence.weight,
        ruleId: evidence.provenance.ruleIds.length > 0 ? evidence.provenance.ruleIds[0] : undefined,
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        rootEvidenceIds: evidence.provenance.natalRootIds,
        notes,
        provenance: evidence.provenance.ruleIds.length > 0 ? {
          evidenceId: `${evidence.id}:SUPPORTING`,
          ruleId: evidence.provenance.ruleIds[0],
          domain: 'CAREER',
          axis: 'DIVISIONAL',
          source: 'D10',
          effect: 'MIXED',
          strength: 'SECONDARY'
        } : undefined,
        identityKey
      });

      // Create CHALLENGING occurrence
      const challengingEvidence = createDomainEvidence({
        id: `${evidence.id}:CHALLENGING`,
        sourceType: 'VARGA',
        domain: 'CAREER',
        role: 'CONFIRMATION',
        phase: 'VARGA_CONFIRMATION',
        source: 'D10',
        statement: evidence.statement,
        polarity: 'CHALLENGING' as const,
        strength,
        sourceStrength: evidence.d10Strength,
        priority: evidence.weight,
        ruleId: evidence.provenance.ruleIds.length > 0 ? evidence.provenance.ruleIds[0] : undefined,
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        rootEvidenceIds: evidence.provenance.natalRootIds,
        notes,
        provenance: evidence.provenance.ruleIds.length > 0 ? {
          evidenceId: `${evidence.id}:CHALLENGING`,
          ruleId: evidence.provenance.ruleIds[0],
          domain: 'CAREER',
          axis: 'DIVISIONAL',
          source: 'D10',
          effect: 'MIXED',
          strength: 'SECONDARY'
        } : undefined,
        identityKey
      });

      result.push(supportingEvidence, challengingEvidence);
    } else {
      // Non-MIXED directions: map directly
      const polarity = mapD10DirectionToPolarity(evidence.direction);

      const domainEvidence = createDomainEvidence({
        id: evidence.id,
        sourceType: 'VARGA',
        domain: 'CAREER',
        role: 'CONFIRMATION',
        phase: 'VARGA_CONFIRMATION',
        source: 'D10',
        statement: evidence.statement,
        polarity,
        strength,
        sourceStrength: evidence.d10Strength,
        priority: evidence.weight,
        ruleId: evidence.provenance.ruleIds.length > 0 ? evidence.provenance.ruleIds[0] : undefined,
        relatedEvidenceIds: normalizeSourceIds(evidence.sourceIds),
        rootEvidenceIds: evidence.provenance.natalRootIds,
        provenance: evidence.provenance.ruleIds.length > 0 ? {
          evidenceId: evidence.id,
          ruleId: evidence.provenance.ruleIds[0],
          domain: 'CAREER',
          axis: 'DIVISIONAL',
          source: 'D10',
          effect: mapD10DirectionToProvenanceEffect(evidence.direction),
          strength: 'SECONDARY'
        } : undefined,
        identityKey: evidence.identityKey
      });

      result.push(domainEvidence);
    }
  }

  return result;
}

/**
 * Asserts that all non-polarity semantic fields agree within a group.
 *
 * This helper validates that all evidence items in a group share the same semantic identity
 * across all fields except polarity. Used for both MIXED and non-MIXED groups.
 *
 * Fields checked:
 * - Semantically significant (must agree): statement, sourceType, domain, timing, phase, source, role, planet, house, strength
 * - Provenance fields (allowed to differ for multi-rule/multi-provenance groups): ruleId, provenance
 *   - These fields are NOT validated here to allow multi-rule/multi-provenance groups
 *   - Provenance disagreements are reported by the continuity validator (Gate D)
 * - Mergeable under documented rules (deterministic selection): evidenceFamily, dimension
 *   - Selection rule: lexicographically-smallest value among all occurrences
 *   - If all occurrences have undefined, result is undefined
 *   - This ensures input order does not affect merged output
 * - Identity-irrelevant: id, relatedEvidenceIds, priority, notes (allowed to differ)
 *
 * Rationale for field classification:
 * - planet and house: Part of semantic identity upstream per CW-R1, so disagreement is a semantic conflict
 * - evidenceFamily and dimension: Metadata fields that may legitimately differ across occurrences of the same semantic fact.
 *   Merged using deterministic lexicographic selection to ensure order-independence.
 * - ruleId and provenance: May legitimately differ across occurrences of the same semantic fact (multi-rule/multi-provenance).
 *   These are allowed to differ here and are validated by the continuity validator.
 *
 * @param group - The evidence group to validate
 * @param identityKey - The identity key for error messages
 * @throws Error if any non-polarity field disagrees (excluding ruleId and provenance)
 */
function assertNonPolarityFieldsAgree(
  group: readonly DomainEvidence[],
  identityKey: string
): void {
  const first = group[0];

  for (const e of group) {
    if (e.strength !== first.strength) {
      throw new Error(
        `Semantic field disagreement in dedup: strength differs for identityKey "${identityKey}" (${e.strength} vs ${first.strength})`
      );
    }
    if (e.phase !== first.phase) {
      throw new Error(
        `Semantic field disagreement in dedup: phase differs for identityKey "${identityKey}" (${e.phase} vs ${first.phase})`
      );
    }
    if (e.source !== first.source) {
      throw new Error(
        `Semantic field disagreement in dedup: source differs for identityKey "${identityKey}" (${e.source} vs ${first.source})`
      );
    }
    if (e.role !== first.role) {
      throw new Error(
        `Semantic field disagreement in dedup: role differs for identityKey "${identityKey}" (${e.role} vs ${first.role})`
      );
    }
    if (e.statement !== first.statement) {
      throw new Error(
        `Semantic field disagreement in dedup: statement differs for identityKey "${identityKey}"`
      );
    }
    // ruleId and provenance are allowed to differ (multi-rule/multi-provenance groups)
    // These are validated by the continuity validator (Gate D)
    if (e.sourceType !== first.sourceType) {
      throw new Error(
        `Semantic field disagreement in dedup: sourceType differs for identityKey "${identityKey}"`
      );
    }
    if (e.domain !== first.domain) {
      throw new Error(
        `Semantic field disagreement in dedup: domain differs for identityKey "${identityKey}"`
      );
    }
    if (e.planet !== first.planet) {
      throw new Error(
        `Semantic field disagreement in dedup: planet differs for identityKey "${identityKey}" (${e.planet} vs ${first.planet})`
      );
    }
    if (e.house !== first.house) {
      throw new Error(
        `Semantic field disagreement in dedup: house differs for identityKey "${identityKey}" (${e.house} vs ${first.house})`
      );
    }
    // Timing comparison (both undefined or both deeply equal)
    const timingA = e.timing;
    const timingB = first.timing;
    if (timingA === undefined && timingB !== undefined) {
      throw new Error(
        `Semantic field disagreement in dedup: timing undefined vs present for identityKey "${identityKey}"`
      );
    }
    if (timingA !== undefined && timingB === undefined) {
      throw new Error(
        `Semantic field disagreement in dedup: timing present vs undefined for identityKey "${identityKey}"`
      );
    }
    if (timingA && timingB) {
      if (timingA.period !== timingB.period ||
        timingA.level !== timingB.level ||
        timingA.planet !== timingB.planet) {
        throw new Error(
          `Semantic field disagreement in dedup: timing differs for identityKey "${identityKey}"`
        );
      }
    }
    // Provenance comparison is skipped to allow multi-rule/multi-provenance groups
    // Provenance disagreements are validated by the continuity validator (Gate D)
  }
}



/**
 * Sorts evidence deterministically.
 *
 * Sort order: phase, then identityKey, then id
 * Ensures input order never changes output.
 *
 * Filters out evidence that resolves to null (unresolvable) to prevent
 * invalid evidence from appearing in canonical output. This is a defensive filter;
 * in practice, createDomainEvidence already throws on empty id, so this should
 * never trigger with properly-constructed evidence.
 *
 * Uses tryResolveSemanticIdentity for identity resolution to ensure the sentinel
 * is never treated as a valid identity. Since the list is pre-filtered, all items
 * in validEvidence have non-null identities.
 */
function sortCanonicalEvidence(
  evidence: readonly DomainEvidence[]
): DomainEvidence[] {
  const phaseOrder: Record<EvidencePhase, number> = {
    'NATAL_PROMISE': 1,
    'MODIFIER': 2,
    'DASHA_ACTIVATION': 3,
    'TRANSIT_TRIGGER': 4,
    'VARGA_CONFIRMATION': 5
  };

  // Filter out evidence that resolves to null (unresolvable) before sorting
  const validEvidence = evidence.filter(e => tryResolveSemanticIdentity(e) !== null);

  return [...validEvidence].sort((a, b) => {
    const phaseDiff = phaseOrder[a.phase] - phaseOrder[b.phase];
    if (phaseDiff !== 0) return phaseDiff;

    // Use tryResolveSemanticIdentity - all items in validEvidence have non-null identities
    const identityA = tryResolveSemanticIdentity(a) as string;
    const identityB = tryResolveSemanticIdentity(b) as string;
    const identityDiff = identityA.localeCompare(identityB);
    if (identityDiff !== 0) return identityDiff;

    return a.id.localeCompare(b.id);
  });
}

/**
 * Validation result for C11 reference checking.
 *
 * Per P2-11C Gate 4 Finding 3: Enforce C11 reference integrity with required vs optional boundary.
 *
 * - requiredMissing: Evidence IDs C11 references as required but the mapper did not produce (validation failure)
 * - optionalMissing: Evidence IDs C11 references as optional but the mapper did not produce (non-fatal gap)
 * - unreferenced: Evidence IDs the mapper produced but C11 does not reference (informational)
 */
export interface C11ValidationResult {
  readonly integrity?: CareerC11EvidenceIntegrity;
  /**
   * Evidence IDs referenced in C11 as required that are not produced by the mapper.
   * This is a validation failure - required references must be satisfied.
   */
  readonly requiredMissing: readonly string[];
  /**
   * Evidence IDs referenced in C11 as optional that are not produced by the mapper.
   * This is a non-fatal provenance gap - explicit but does not invalidate the result.
   */
  readonly optionalMissing: readonly string[];
  /**
   * Evidence IDs produced by the mapper that are not referenced in C11.
   * These are valid evidence items that C11 may not have aggregated (informational only).
   */
  readonly unreferenced: readonly string[];
  /**
   * Overall validation status based on required references.
   */
  readonly valid: boolean;
}

/**
 * Per P2-11C Gate 4 Finding 3: Classification for C11 evidence references.
 *
 * REQUIRED: Evidence ID must resolve in the canonical namespace (mapper must produce it).
 * EXTERNAL: Evidence ID has documented provenance outside the mapper scope (e.g., legacy evidence).
 *
 * This allows the mapper to distinguish between validation failures (required but missing)
 * and legitimate external references (optional and documented).
 */
export type C11EvidenceReferenceRequirement = 'REQUIRED' | 'EXTERNAL';

/**
 * Per P2-11C Gate 4 Finding 3: Typed C11 evidence reference with requirement classification.
 */
export interface C11EvidenceReference {
  readonly id: string;
  readonly requirement: C11EvidenceReferenceRequirement;
}

/**
 * Validates that produced evidence IDs are cross-referenceable against finalSynthesis.evidenceIds.
 *
 * Compares canonical identities (identityKey) against C11 evidenceIds.
 * Uses tryResolveC11SemanticIdentity to enforce namespace separation: C11 references must be
 * semantic identities (identityKey), not occurrence IDs (id). Occurrence IDs must not satisfy
 * semantic references.
 *
 * Per P2-11C Gate 4 Finding 3: Enforce C11 reference integrity with required vs optional boundary.
 * Since C11 does not currently distinguish required vs optional evidenceIds in its type contract,
 * this validator treats all C11 evidenceIds as required for validation purposes.
 * This is a conservative approach that ensures all references are satisfied.
 *
 * Handles unknown references explicitly (ignores them, never fabricates).
 * This is a lightweight validation; it does not affect the mapping output.
 *
 * Filters out the reserved sentinel (__UNRESOLVED_IDENTITY__) and empty/whitespace values
 * from both producedIds and finalIds to prevent malformed C11 data from being treated as
 * ordinary missing/unreferenced evidence IDs.
 *
 * evidenceTrace Contract:
 * This function validates against finalSynthesis.evidenceIds (top-level field) only.
 * The nested finalSynthesis.evidenceTrace.evidenceIds field is NOT validated here.
 * Per the C11 contract (careerFinalSynthesis.ts buildEvidenceTrace), evidenceTrace.evidenceIds
 * is required to mirror the top-level evidenceIds - they are built from the same input.
 * If evidenceTrace.evidenceIds differs from evidenceIds, that is a C11 contract violation
 * outside this validator's scope. Consumers that rely on evidenceTrace should validate
 * consistency at the C11 boundary.
 *
 * Returns a structured result with requiredMissing, optionalMissing, unreferenced, and valid status.
 */
function validateAgainstFinalSynthesis(
  evidence: readonly DomainEvidence[],
  finalSynthesis: CareerFinalSynthesisResult
): C11ValidationResult {
  // Exclude unresolved evidence (null from tryResolveC11SemanticIdentity) from producedIds
  // to prevent invalid evidence from appearing in the validation result as a valid reference
  // Uses tryResolveC11SemanticIdentity to enforce namespace separation: only identityKey is valid,
  // not occurrence IDs. This ensures C11 references must be semantic identities.
  const producedIds = new Set(
    evidence
      .map(e => tryResolveC11SemanticIdentity(e))
      .filter((id): id is string => id !== null)
  );

  const integrity = validateCareerC11EvidenceIntegrity(finalSynthesis.evidenceIds, [...producedIds]);
  const cited = new Set(integrity.referencedIdentities);
  return Object.freeze({
    integrity,
    requiredMissing: integrity.unresolvedIds,
    optionalMissing: Object.freeze([]),
    unreferenced: Object.freeze([...producedIds].filter(id => !cited.has(id)).sort()),
    // Empty citations may satisfy required-reference validation without being complete.
    valid: !integrity.unresolvedIds.length && !integrity.malformedIds.length
  });
}

/**
 * Per P2-11C Gate 4 Finding 3: Classifies C11 evidence references as REQUIRED or EXTERNAL.
 *
 * This function can be used to provide a custom classification when C11 evidenceIds
 * need to be distinguished (e.g., some IDs are legacy evidence outside mapper scope).
 *
 * For now, this classifies all IDs as REQUIRED since C11 does not distinguish.
 * Future implementations can add ID pattern matching to identify EXTERNAL references.
 *
 * @param evidenceIds - The evidence IDs from C11 to classify
 * @returns Array of classified references
 */
export function classifyC11EvidenceReferences(
  evidenceIds: readonly string[]
): readonly C11EvidenceReference[] {
  // For now, classify all as REQUIRED since C11 doesn't distinguish
  // Future: Add pattern matching to identify EXTERNAL references (e.g., legacy ID shapes)
  return Object.freeze(
    evidenceIds.map(id => Object.freeze({
      id,
      requirement: 'REQUIRED' as const
    }))
  );
}

// ============================================================================
// Mapping Helpers
// ============================================================================

function mapLayerToSourceType(
  layer: string
): 'STRUCTURAL' | 'YOGA' {
  switch (layer) {
    case 'YOGA':
      return 'YOGA';
    case 'PRIMARY_PROMISE':
    case 'SECONDARY_SUPPORT':
    case 'MODIFIER':
    case 'DASHA':
    case 'VARGA':
    case 'TRANSIT':
      return 'STRUCTURAL';
    default:
      throw new Error(`Unexpected layer value: ${layer}`);
  }
}

function mapLayerToRole(
  layer: string
): EvidenceRole {
  switch (layer) {
    case 'PRIMARY_PROMISE':
      return 'PRIMARY';
    case 'SECONDARY_SUPPORT':
      return 'SECONDARY';
    case 'MODIFIER':
    case 'YOGA':
      return 'MODIFIER';
    case 'DASHA':
      return 'TIMING';
    case 'VARGA':
      return 'CONFIRMATION';
    case 'TRANSIT':
      return 'MODIFIER';
    default:
      throw new Error(`Unexpected layer value: ${layer}`);
  }
}

function mapLayerToProvenanceStrength(
  layer: string
): 'PRIMARY' | 'SECONDARY' | 'TERTIARY' {
  switch (layer) {
    case 'PRIMARY_PROMISE':
      return 'PRIMARY';
    case 'SECONDARY_SUPPORT':
      return 'SECONDARY';
    default:
      return 'TERTIARY';
  }
}

function mapDirectionToPolarity(
  direction: ReasoningDirection
): EvidencePolarity {
  switch (direction) {
    case 'SUPPORT':
      return 'SUPPORTING';
    case 'CHALLENGE':
      return 'CHALLENGING';
    case 'NEUTRAL':
    case 'UNAVAILABLE':
      return 'NEUTRAL';
    case 'MIXED':
      // MIXED should be split before calling this (after item 1, all callers split first)
      throw new Error('MIXED direction should be split into two occurrences before calling mapDirectionToPolarity');
    default:
      // Exhaustive check - should never reach here with valid ReasoningDirection
      const _exhaustiveCheck: never = direction;
      throw new Error(`Unexpected ReasoningDirection value: ${_exhaustiveCheck}`);
  }
}

function mapDirectionToProvenanceEffect(
  direction: ReasoningDirection
): 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' | 'MIXED' {
  switch (direction) {
    case 'SUPPORT':
      return 'SUPPORT';
    case 'CHALLENGE':
      return 'CHALLENGE';
    case 'MIXED':
      return 'MIXED';
    case 'NEUTRAL':
    case 'UNAVAILABLE':
      return 'NEUTRAL';
    default:
      // Exhaustive check - should never reach here with valid ReasoningDirection
      const _exhaustiveCheck: never = direction;
      throw new Error(`Unexpected ReasoningDirection value: ${_exhaustiveCheck}`);
  }
}

function mapExpressionDirectionToPolarity(
  direction: CareerExpressionDirection
): EvidencePolarity {
  switch (direction) {
    case 'SUPPORTED':
    case 'CONDITIONAL':
      return 'SUPPORTING';
    case 'NEUTRAL':
      return 'NEUTRAL';
    case 'UNAVAILABLE':
      // Should be filtered before calling this
      return 'NEUTRAL';
    default:
      // Exhaustive check - should never reach here with valid CareerExpressionDirection
      const _exhaustiveCheck: never = direction;
      throw new Error(`Unexpected CareerExpressionDirection value: ${_exhaustiveCheck}`);
  }
}

function mapExpressionStrengthToEvidenceStrength(
  strength: CareerExpressionStrength
): EvidenceStrength | null {
  switch (strength) {
    case 'STRONG':
      return 'STRONG';
    case 'MODERATE':
      return 'MODERATE';
    case 'WEAK':
      return 'WEAK';
    case 'UNAVAILABLE':
      return null; // Exclude record
    default:
      // Exhaustive check - should never reach here with valid CareerExpressionStrength
      const _exhaustiveCheck: never = strength;
      throw new Error(`Unexpected CareerExpressionStrength value: ${_exhaustiveCheck}`);
  }
}

function mapD10DirectionToPolarity(
  direction: CareerD10QualificationDirection
): EvidencePolarity {
  switch (direction) {
    case 'SUPPORT':
      return 'SUPPORTING';
    case 'CHALLENGE':
      return 'CHALLENGING';
    case 'NEUTRAL':
    case 'UNDETERMINED':
    case 'UNAVAILABLE':
      return 'NEUTRAL';
    case 'MIXED':
      // MIXED should be split before calling this (D10 splits MIXED in mapD10Evidence)
      throw new Error('MIXED direction should be split into two occurrences before calling mapD10DirectionToPolarity');
    default:
      // Exhaustive check - should never reach here with valid CareerD10QualificationDirection
      const _exhaustiveCheck: never = direction;
      throw new Error(`Unexpected CareerD10QualificationDirection value: ${_exhaustiveCheck}`);
  }
}

function mapD10DirectionToProvenanceEffect(
  direction: CareerD10QualificationDirection
): 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' | 'MIXED' {
  switch (direction) {
    case 'SUPPORT':
      return 'SUPPORT';
    case 'CHALLENGE':
      return 'CHALLENGE';
    case 'MIXED':
      return 'MIXED';
    case 'NEUTRAL':
    case 'UNDETERMINED':
    case 'UNAVAILABLE':
      return 'NEUTRAL';
    default:
      // Exhaustive check - should never reach here with valid CareerD10QualificationDirection
      const _exhaustiveCheck: never = direction;
      throw new Error(`Unexpected CareerD10QualificationDirection value: ${_exhaustiveCheck}`);
  }
}

function mapDashaEffectToProvenanceEffect(
  effect: CareerDashaCanonicalEffect
): 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' | 'MIXED' {
  switch (effect) {
    case 'ACTIVATES':
    case 'PARTIALLY_ACTIVATES':
      return 'SUPPORT';
    case 'CHALLENGES':
      return 'CHALLENGE';
    case 'DOES_NOT_ACTIVATE':
    case 'UNKNOWN':
    case 'INSUFFICIENT_DATA':
      return 'NEUTRAL';
    default:
      throw new Error(`Unexpected Dasha effect value: ${effect}`);
  }
}

/**
 * Result type for Dasha evidence mappability check.
 *
 * Distinguishes between unavailable evidence (strength unmappable) and contradictory evidence
 * (direction/effect disagreement). Unavailable evidence may be silently omitted; contradictory
 * evidence must surface as a diagnostic issue per the C9 contract.
 */
export type DashaEvidenceMappabilityResult =
  | { readonly kind: 'MAPPABLE' }
  | { readonly kind: 'UNAVAILABLE'; readonly reason: 'UNMAPPABLE_STRENGTH' | 'UNDETERMINED_EFFECT' }
  | { readonly kind: 'CONTRADICTORY'; readonly reason: string };

/**
 * Shared eligibility predicate for Dasha evidence mapping.
 *
 * Encodes the exact conditions under which mapDashaEvidence emits a record.
 * This predicate is used by both the mapper and the C11 collector to ensure
 * they agree on which evidence IDs are mappable, preventing dangling references.
 *
 * Returns a typed result distinguishing:
 * - MAPPABLE: Evidence can be mapped (strength mappable, direction/effect consistent)
 * - UNAVAILABLE: Evidence cannot be mapped due to unmappable strength (may be silently omitted)
 * - CONTRADICTORY: Evidence has contradictory direction/effect (must surface as diagnostic)
 *
 * Conditions:
 * 1. Strength must be mappable (not UNDETERMINED or MIXED; VERY_WEAK maps to WEAK)
 *    → UNAVAILABLE if not
 * 2. For MIXED direction: effect must be PARTIALLY_ACTIVATES (only allowed effect for MIXED)
 *    - Disallowed effects (DOES_NOT_ACTIVATE, UNKNOWN, INSUFFICIENT_DATA) → CONTRADICTORY
 * 3. For non-MIXED direction: INSUFFICIENT_DATA/UNKNOWN effects with a
 *    SUPPORTING/CHALLENGING polarity are UNAVAILABLE (undetermined activation
 *    cannot contradict direction); otherwise polarity and provenance effect
 *    must not contradict
 *    - SUPPORTING polarity with CHALLENGE/NEUTRAL effect → CONTRADICTORY
 *    - CHALLENGING polarity with SUPPORT/NEUTRAL effect → CONTRADICTORY
 *
 * Exported for use by C11 collector (collectDashaEvidenceIds) to filter evidence IDs
 * before pushing to finalIds, ensuring C11 only cites identityKeys the mapper actually emits.
 *
 * C9 Contract:
 * - UNAVAILABLE evidence may be omitted from output (producer indicates insufficient data)
 * - CONTRADICTORY evidence must surface as a diagnostic issue (producer emits inconsistent data)
 */
export function checkDashaEvidenceMappable(
  evidence: CareerDashaCanonicalEvidence
): DashaEvidenceMappabilityResult {
  // Condition 1: Strength must be mappable
  const strength = mapDomainStrengthToEvidenceStrength(evidence.strength);
  if (strength === null) {
    return { kind: 'UNAVAILABLE', reason: 'UNMAPPABLE_STRENGTH' };
  }

  const provenanceEffect = mapDashaEffectToProvenanceEffect(evidence.effect);

  // Condition 2: MIXED direction requires allowed effect
  if (evidence.direction === 'MIXED') {
    const ALLOWED_MIXED_EFFECTS = new Set(['PARTIALLY_ACTIVATES']);
    const DISALLOWED_MIXED_EFFECTS = new Set(['DOES_NOT_ACTIVATE', 'UNKNOWN', 'INSUFFICIENT_DATA']);

    if (DISALLOWED_MIXED_EFFECTS.has(evidence.effect)) {
      return {
        kind: 'CONTRADICTORY',
        reason: `MIXED direction with disallowed effect: ${evidence.effect} (only PARTIALLY_ACTIVATES allowed)`
      };
    }

    if (!ALLOWED_MIXED_EFFECTS.has(evidence.effect)) {
      return {
        kind: 'CONTRADICTORY',
        reason: `MIXED direction with invalid effect: ${evidence.effect}`
      };
    }
  } else {
    // Condition 3: Non-MIXED direction/effect consistency
    const polarity = mapDirectionToPolarity(evidence.direction);

    // An undetermined activation effect (INSUFFICIENT_DATA/UNKNOWN) carries no
    // directional claim, so it cannot contradict the direction polarity. C9
    // legitimately emits e.g. CHALLENGE direction with INSUFFICIENT_DATA effect
    // when planetary condition is weak but expression/promise data is missing.
    // Treat as unavailable (insufficient data, non-fatal) rather than a contract
    // violation. NEUTRAL/UNAVAILABLE polarities remain mappable as before.
    if (
      (evidence.effect === 'INSUFFICIENT_DATA' || evidence.effect === 'UNKNOWN') &&
      (polarity === 'SUPPORTING' || polarity === 'CHALLENGING')
    ) {
      return { kind: 'UNAVAILABLE', reason: 'UNDETERMINED_EFFECT' };
    }

    // SUPPORTING polarity should not have CHALLENGE or NEUTRAL effect
    if (polarity === 'SUPPORTING' && (provenanceEffect === 'CHALLENGE' || provenanceEffect === 'NEUTRAL')) {
      return {
        kind: 'CONTRADICTORY',
        reason: `SUPPORTING polarity with contradictory effect: ${provenanceEffect}`
      };
    }

    // CHALLENGING polarity should not have SUPPORT or NEUTRAL effect
    if (polarity === 'CHALLENGING' && (provenanceEffect === 'SUPPORT' || provenanceEffect === 'NEUTRAL')) {
      return {
        kind: 'CONTRADICTORY',
        reason: `CHALLENGING polarity with contradictory effect: ${provenanceEffect}`
      };
    }
  }

  return { kind: 'MAPPABLE' };
}

/**
 * Shared eligibility predicate for natal evidence strength mapping.
 *
 * Encodes the exact conditions under which mapNatalEvidence emits a record based on strength.
 * This predicate is used by both the mapper and the C11 collector to ensure
 * they agree on which evidence IDs are mappable, preventing dangling references.
 *
 * Conditions:
 * - Strength must be one of: VERY_STRONG, STRONG, MODERATE, WEAK
 * - All other strength values are unmappable (excluded from mapping)
 *
 * Exported for use by C11 collector (collectNatalEvidenceIds) to filter evidence IDs
 * before pushing to finalIds, ensuring C11 only cites identityKeys the mapper actually emits.
 */
export function isNatalStrengthMappable(
  strength: string
): boolean {
  return strength === 'VERY_STRONG' || strength === 'STRONG' ||
    strength === 'MODERATE' || strength === 'WEAK';
}

/**
 * Shared eligibility predicate for D10 evidence strength mapping.
 *
 * Encodes the exact conditions under which mapD10Evidence emits a record based on strength.
 * This predicate is used by both the mapper and the C11 collector to ensure
 * they agree on which evidence IDs are mappable, preventing dangling references.
 *
 * Conditions:
 * - Strength must be one of: VERY_STRONG, STRONG, MODERATE, WEAK, VERY_WEAK
 *   (VERY_WEAK maps to WEAK — weakest citable strength; it is real directional
 *   evidence and remains auditable rather than silently dropped)
 * - UNDETERMINED is unmappable (excluded from mapping)
 *
 * Exported for use by C11 collector (collectD10EvidenceIds) to filter evidence IDs
 * before pushing to finalIds, ensuring C11 only cites identityKeys the mapper actually emits.
 */
export function isD10StrengthMappable(
  strength: CareerD10QualificationStrength
): boolean {
  return strength === 'VERY_STRONG' || strength === 'STRONG' ||
    strength === 'MODERATE' || strength === 'WEAK' || strength === 'VERY_WEAK';
}

/**
 * Exhaustive strength mapping: DomainStrength → EvidenceStrength.
 *
 * VERY_STRONG → VERY_STRONG
 * STRONG → STRONG
 * MODERATE → MODERATE
 * WEAK → WEAK
 * VERY_WEAK → WEAK (weakest citable strength; VERY_WEAK is real directional
 *   evidence and must remain auditable rather than silently dropped)
 * UNAVAILABLE → exclude record (return null)
 * UNDETERMINED → exclude record (return null)
 * MIXED → exclude record (return null)
 *
 * Never infer strength from C11 confidence or another layer.
 */
function mapDomainStrengthToEvidenceStrength(
  strength: DomainStrength
): EvidenceStrength | null {
  switch (strength) {
    case 'VERY_STRONG':
      return 'VERY_STRONG';
    case 'STRONG':
      return 'STRONG';
    case 'MODERATE':
      return 'MODERATE';
    case 'WEAK':
    case 'VERY_WEAK':
      return 'WEAK';
    case 'UNDETERMINED':
    case 'MIXED':
      return null; // Exclude record
    default:
      return null;
  }
}

/**
 * Exhaustive strength mapping: CareerD10QualificationStrength → EvidenceStrength.
 *
 * VERY_STRONG → VERY_STRONG
 * STRONG → STRONG
 * MODERATE → MODERATE
 * WEAK → WEAK
 * VERY_WEAK → WEAK (weakest citable strength; VERY_WEAK is real directional
 *   evidence and must remain auditable rather than silently dropped)
 * UNDETERMINED → exclude record (return null)
 */
function mapD10StrengthToEvidenceStrength(
  strength: CareerD10QualificationStrength
): EvidenceStrength | null {
  switch (strength) {
    case 'VERY_STRONG':
      return 'VERY_STRONG';
    case 'STRONG':
      return 'STRONG';
    case 'MODERATE':
      return 'MODERATE';
    case 'WEAK':
    case 'VERY_WEAK':
      return 'WEAK';
    case 'UNDETERMINED':
      return null; // Exclude record
    default:
      return null;
  }
}

function mapStrength(
  strength: string
): EvidenceStrength | null {
  switch (strength) {
    case 'VERY_STRONG':
      return 'VERY_STRONG';
    case 'STRONG':
      return 'STRONG';
    case 'MODERATE':
      return 'MODERATE';
    case 'WEAK':
      return 'WEAK';
    default:
      return null; // Exclude record with unmappable strength
  }
}
