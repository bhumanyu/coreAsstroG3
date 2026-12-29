import { assessCareerEvidenceScopes } from './careerEvidenceCoverage';
import { expressionEvidenceIdentities, shouldExpressionEmitEvidence } from './careerExpressionEvidenceEligibility';
import { validateD10Qualification } from '../careerD10/validateD10Qualification';
import type {
  CareerFinalSynthesisIntegrationInput
} from './careerFinalSynthesisCanonicalTypes';

import type {
  CareerFinalSynthesisResult,
  CareerFinalDirection,
  CareerFinalStrength,
  CareerFinalExpression,
  CareerFinalConflict
} from './careerFinalSynthesisTypes';

import type {
  CareerExpressionDirection,
  CareerExpressionStrength,
  CareerExpression,
  CareerExpressionAnalysis
} from '../careerExpression';

import type {
  CareerDashaActivationHierarchy
} from '../careerDasha';

import type {
  CareerD10QualificationStrength
} from '../careerD10';

import type {
  CareerNatalAnalysis
} from '../careerNatalAnalysis';

import type {
  CareerDashaCanonicalAnalysis
} from '../careerDasha';

import {
  checkDashaEvidenceMappable,
  isNatalStrengthMappable,
  isD10StrengthMappable,
  type ContradictoryEvidenceDiagnostic
} from '../canonicalCareerEvidenceMapper';

import type {
  CareerD10CanonicalAnalysis
} from '../careerD10';

import type {
  DomainStrength
} from '../../reasoning/reasoningTypes';

import {
  synthesizeCareerFinal
} from './careerFinalSynthesis';

/**
 * Maps C8 CareerExpressionDirection to C11 CareerFinalDirection.
 * SUPPORTED → SUPPORT, CONDITIONAL → CONDITIONAL, NEUTRAL → NEUTRAL, UNAVAILABLE → UNAVAILABLE.
 */
function mapExpressionDirection(
  direction: CareerExpressionDirection
): CareerFinalDirection {
  switch (direction) {
    case 'SUPPORTED':
      return 'SUPPORT';
    case 'CONDITIONAL':
      return 'CONDITIONAL';
    case 'NEUTRAL':
      return 'NEUTRAL';
    case 'UNAVAILABLE':
      return 'UNAVAILABLE';
    default:
      return 'UNAVAILABLE';
  }
}

/**
 * Maps C8 CareerExpressionStrength to C11 CareerFinalStrength.
 * VERY_STRONG → VERY_STRONG, STRONG → STRONG, MODERATE → MODERATE, WEAK → WEAK, UNAVAILABLE → UNDETERMINED.
 */
function mapExpressionStrength(
  strength: CareerExpressionStrength
): CareerFinalStrength {
  switch (strength) {
    case 'STRONG':
      return 'STRONG';
    case 'MODERATE':
      return 'MODERATE';
    case 'WEAK':
      return 'WEAK';
    case 'UNAVAILABLE':
      return 'UNDETERMINED';
    default:
      return 'UNDETERMINED';
  }
}

/**
 * Determines if an expression is qualified based on its direction.
 * SUPPORTED → true, CONDITIONAL → true, NEUTRAL → false, UNAVAILABLE → false.
 */
function isExpressionQualified(
  direction: CareerExpressionDirection
): boolean {
  return direction === 'SUPPORTED' || direction === 'CONDITIONAL';
}

/**
 * Maps C8 expressions to C11 final expressions.
 * For each C8 CareerExpression, produces a CareerFinalExpression with mapped direction/strength.
 * Expressions are sorted by mode to ensure deterministic output regardless of input order.
 *
 * IMPORTANT: evidenceIds are only collected for expressions that would emit canonical evidence.
 * This matches the exclusion logic in canonicalCareerEvidenceMapper.mapExpressionEvidence:
 * - Structural candidate context remains separate from assessed C11 references.
 * - Exclude unmappable and declaration-only identities.
 * This ensures C11 evidenceIds resolve against DomainEvidence.identityKey (no dangling references).
 */
function mapExpressions(
  expressionAnalysis: CareerExpressionAnalysis
): readonly CareerFinalExpression[] {
  return Object.freeze(
    expressionAnalysis.expressions
      .map((expr: CareerExpression) => {
        const shouldEmit = shouldExpressionEmitEvidence(expr).kind === 'ASSESSMENT';
        return Object.freeze({
          mode: expr.mode,
          direction: mapExpressionDirection(expr.direction),
          strength: mapExpressionStrength(expr.strength),
          qualified: isExpressionQualified(expr.direction),
          evidenceIds: shouldEmit
            ? Object.freeze(expressionEvidenceIdentities(expr))
            : Object.freeze([])
        });
      })
      .sort((a, b) => a.mode.localeCompare(b.mode))
  );
}

/**
 * Maps transit effect to final direction.
 * SUPPORTS → SUPPORT, CHALLENGES → CHALLENGE, MIXED → MIXED, NEUTRAL → NEUTRAL, INSUFFICIENT_DATA/default → UNAVAILABLE.
 */
function mapTransitEffectToFinalDirection(
  transitEffect: string | undefined
): CareerFinalDirection {
  if (!transitEffect) {
    return 'UNAVAILABLE';
  }

  switch (transitEffect) {
    case 'SUPPORTS':
      return 'SUPPORT';
    case 'CHALLENGES':
      return 'CHALLENGE';
    case 'MIXED':
      return 'MIXED';
    case 'NEUTRAL':
      return 'NEUTRAL';
    case 'INSUFFICIENT_DATA':
    default:
      return 'UNAVAILABLE';
  }
}

/**
 * Collects evidence IDs from natal analysis.
 * Retain missing identities for integrity diagnostics. Never promote occurrence IDs.
 *
 * P2-09A NAMESPACE CONTRACT: C11 evidenceIds are canonical semantic identity keys.
 * - Natal: identityKey (semantic identity)
 * - Dasha: identityKey (semantic identity)
 * - D10: identityKey (semantic identity)
 * - Expression: supportingEvidenceIds (CareerExpressionEvidence.id, used as semantic identity)
 *
 * All collectors MUST emit the semantic identity field, NOT the occurrence ID.
 * This ensures C11 evidenceIds resolve against DomainEvidence.identityKey in the trajectory engine.
 *
 * GATE D FIX: Filter evidence through isNatalStrengthMappable predicate from the mapper.
 * This ensures C11 only cites identityKeys the mapper actually emits, preventing dangling references.
 */
function collectNatalEvidenceIds(
  natal: CareerNatalAnalysis
): readonly string[] {
  const allIds: string[] = [];
  for (const e of natal.evidence) {
    // Filter through the same predicate used by the mapper
    if (!isNatalStrengthMappable(e.strength)) {
      continue;
    }

    allIds.push(e.identityKey?.trim() ?? '');
  }
  return Object.freeze(
    allIds.sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Collects source IDs from natal analysis.
 * From natal.evidence (WeightedReasoningEvidence.sourceIds).
 * These are occurrence-level source IDs (multiple per evidence item, representing provenance).
 * Distinct from evidenceIds - sourceIds trace back to original input evidence items.
 */
function collectNatalSourceIds(
  natal: CareerNatalAnalysis
): readonly string[] {
  const allSourceIds: string[] = [];
  for (const e of natal.evidence) {
    allSourceIds.push(...e.sourceIds);
  }
  return Object.freeze(
    Array.from(new Set(allSourceIds)).sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Collects rule IDs from natal analysis.
 * From natal.evidence (WeightedReasoningEvidence.ruleId).
 */
function collectNatalRuleIds(
  natal: CareerNatalAnalysis
): readonly string[] {
  const allRuleIds = natal.evidence
    .map(e => e.ruleId)
    .filter((ruleId): ruleId is string => ruleId !== undefined);
  return Object.freeze(
    Array.from(new Set(allRuleIds)).sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Collects evidence IDs from Dasha analysis.
 * From dasha.evidence (CareerDashaCanonicalEvidence.identityKey).
 * These are semantic identity IDs (one per evidence item).
 *
 * P2-09A NAMESPACE CONTRACT: C11 evidenceIds are canonical semantic identity keys.
 * - Natal: identityKey (semantic identity)
 * - Dasha: identityKey (semantic identity)
 * - D10: identityKey (semantic identity)
 * - Expression: supportingEvidenceIds (CareerExpressionEvidence.id, used as semantic identity)
 *
 * All collectors MUST emit the semantic identity field, NOT the occurrence ID.
 * This ensures C11 evidenceIds resolve against DomainEvidence.identityKey in the trajectory engine.
 *
 * GATE D FIX: Filter evidence through checkDashaEvidenceMappable predicate before collecting identityKey.
 * This guarantees C11 only cites identityKeys the mapper actually emits, preventing dangling references.
 * The predicate encodes the exact conditions under which mapDashaEvidence emits a record:
 * - Strength must be mappable (not UNDETERMINED or MIXED; VERY_WEAK projects to WEAK)
 * - For MIXED direction: effect must be PARTIALLY_ACTIVATES
 * - For non-MIXED direction: polarity and provenance effect must not contradict
 *
 * Returns both evidence IDs and contradictory evidence diagnostics for C9 contract enforcement.
 * Contradictory evidence diagnostics include identityKey, evidenceId, and reason from checkDashaEvidenceMappable.
 */
function collectDashaEvidenceIds(
  dasha: CareerDashaCanonicalAnalysis
): { readonly evidenceIds: readonly string[]; readonly contradictoryEvidence: readonly ContradictoryEvidenceDiagnostic[] } {
  const allIds: string[] = [];
  const contradictoryEvidence: ContradictoryEvidenceDiagnostic[] = [];

  for (const e of dasha.evidence) {
    const mappability = checkDashaEvidenceMappable(e);

    if (mappability.kind === 'MAPPABLE') {
      allIds.push(e.identityKey);
    } else if (mappability.kind === 'CONTRADICTORY') {
      // Contradictory evidence - record full diagnostic (identityKey, evidenceId, reason)
      contradictoryEvidence.push({
        identityKey: e.identityKey,
        evidenceId: e.id,
        reason: mappability.reason
      });
    }
    // UNAVAILABLE evidence - silently filter (do not add to evidenceIds or diagnostics)
  }

  return {
    evidenceIds: Object.freeze(allIds.sort((a, b) => a.localeCompare(b))),
    contradictoryEvidence: Object.freeze(contradictoryEvidence.sort((a, b) => a.identityKey.localeCompare(b.identityKey)))
  };
}

/**
 * Collects source IDs from Dasha analysis.
 * From dasha.evidence (CareerDashaCanonicalEvidence.sourceIds).
 */
function collectDashaSourceIds(
  dasha: CareerDashaCanonicalAnalysis
): readonly string[] {
  const allSourceIds: string[] = [];
  for (const e of dasha.evidence) {
    allSourceIds.push(...e.sourceIds);
  }
  return Object.freeze(
    Array.from(new Set(allSourceIds)).sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Collects activation rule IDs from Dasha analysis.
 * From dasha.evidence.provenance.ruleIds, preserving producer-declared provenance.
 */
function collectDashaRuleIds(
  dasha: CareerDashaCanonicalAnalysis
): readonly string[] {
  const allRuleIds = dasha.evidence.flatMap(e => e.provenance.ruleIds ?? [])
    .filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  return Object.freeze(
    Array.from(new Set(allRuleIds)).sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Collects evidence IDs from D10 analysis.
 * From d10.evidence (CareerD10CanonicalEvidence.identityKey).
 * These are semantic identity IDs (one per evidence item).
 *
 * P2-09A NAMESPACE CONTRACT: C11 evidenceIds are canonical semantic identity keys.
 * - Natal: identityKey (semantic identity)
 * - Dasha: identityKey (semantic identity)
 * - D10: identityKey (semantic identity)
 * - Expression: supportingEvidenceIds (CareerExpressionEvidence.id, used as semantic identity)
 *
 * All collectors MUST emit the semantic identity field, NOT the occurrence ID.
 * This ensures C11 evidenceIds resolve against DomainEvidence.identityKey in the trajectory engine.
 *
 * GATE D FIX: Filter evidence through isD10StrengthMappable predicate from the mapper.
 * This ensures C11 only cites identityKeys the mapper actually emits, preventing dangling references.
 */
function collectD10EvidenceIds(
  d10: CareerD10CanonicalAnalysis
): readonly string[] {
  const allIds: string[] = [];
  for (const e of d10.evidence) {
    // Filter through the same predicate used by the mapper
    if (!isD10StrengthMappable(e.d10Strength)) {
      continue;
    }

    allIds.push(e.identityKey);
  }
  return Object.freeze(
    allIds.sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Collects source IDs from D10 analysis.
 * From d10.evidence (CareerD10CanonicalEvidence.sourceIds).
 */
function collectD10SourceIds(
  d10: CareerD10CanonicalAnalysis
): readonly string[] {
  const allSourceIds: string[] = [];
  for (const e of d10.evidence) {
    allSourceIds.push(...e.sourceIds);
  }
  return Object.freeze(
    Array.from(new Set(allSourceIds)).sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Collects rule IDs from D10 analysis.
 * From d10.evidence (CareerD10CanonicalEvidence.provenance.ruleIds).
 */
function collectD10RuleIds(
  d10: CareerD10CanonicalAnalysis
): readonly string[] {
  const allRuleIds: string[] = [];
  for (const e of d10.evidence) {
    allRuleIds.push(...e.provenance.ruleIds);
  }
  return Object.freeze(
    Array.from(new Set(allRuleIds)).sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Collects evidence IDs from expression analysis.
 * From actual expression.expressions[].evidence[].id (never declaration-only IDs).
 * These are semantic identity IDs (CareerExpressionEvidence uses id as its semantic identity;
 * there is no separate identityKey field in the C8 contract).
 *
 * IMPORTANT: Only collects evidence IDs for expressions that would emit canonical evidence.
 * This uses the same exclusion predicate as canonicalCareerEvidenceMapper.mapExpressionEvidence:
 * - Structural candidate context remains separate from assessed C11 references.
 * - Exclude unmappable and declaration-only identities.
 * This ensures C11 evidenceIds resolve against DomainEvidence.identityKey (no dangling references).
 *
 * P2-09A NAMESPACE CONTRACT: C11 evidenceIds are canonical semantic identity keys.
 * - Natal: identityKey (semantic identity)
 * - Dasha: identityKey (semantic identity)
 * - D10: identityKey (semantic identity)
 * - Expression: supportingEvidenceIds (CareerExpressionEvidence.id, used as semantic identity)
 *
 * All collectors MUST emit the semantic identity field, NOT the occurrence ID.
 * This ensures C11 evidenceIds resolve against DomainEvidence.identityKey in the trajectory engine.
 */
function collectExpressionEvidenceIds(
  expression: CareerExpressionAnalysis
): readonly string[] {
  const allEvidenceIds: string[] = [];
  for (const e of expression.expressions) {
    if (shouldExpressionEmitEvidence(e).kind === 'ASSESSMENT') {
      allEvidenceIds.push(...expressionEvidenceIdentities(e));
    }
  }
  return Object.freeze(
    Array.from(new Set(allEvidenceIds)).sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Merges evidence IDs from all sources, deduplicated and sorted.
 */
function mergeEvidenceIds(
  ...arrays: (readonly string[])[]
): readonly string[] {
  const allIds: string[] = [];
  for (const arr of arrays) {
    for (const id of arr) {
      allIds.push(id);
    }
  }
  return Object.freeze(
    Array.from(new Set(allIds)).sort((a, b) => a.localeCompare(b))
  );
}

/**
 * Builds final conflicts diagnostically.
 * Emits conflicts when secondary layers challenge natal support or support natal challenge.
 * Conflicts never set finalDirection — that stays with the engine.
 * Missing layers (UNAVAILABLE) do not generate conflicts.
 */
function buildFinalConflicts(
  natalDirection: string,
  d10Direction: string | undefined,
  d10Strength: CareerD10QualificationStrength | undefined,
  dashaDirection: string | undefined,
  d10EvidenceIds: readonly string[],
  dashaEvidenceIds: readonly string[]
): readonly CareerFinalConflict[] {
  const conflicts: CareerFinalConflict[] = [];

  // D10 conflict: natal SUPPORT with D10 CHALLENGE
  if (natalDirection === 'SUPPORT' && d10Direction === 'CHALLENGE') {
    const severity = d10Strength === 'VERY_STRONG' || d10Strength === 'STRONG' ? 'HIGH' :
      d10Strength === 'MODERATE' ? 'MODERATE' : 'LOW';

    conflicts.push(Object.freeze({
      source: 'D10' as const,
      direction: 'CHALLENGE' as const,
      severity,
      evidenceIds: d10EvidenceIds,
      statement: `D10 qualification challenges natal support with ${severity} severity.`
    }));
  }

  // Dasha conflict: natal SUPPORT with Dasha CHALLENGE (timing pressure)
  if (natalDirection === 'SUPPORT' && dashaDirection === 'CHALLENGE') {
    conflicts.push(Object.freeze({
      source: 'DASHA' as const,
      direction: 'CHALLENGE' as const,
      severity: 'MODERATE',
      evidenceIds: dashaEvidenceIds,
      statement: 'Dasha activation challenges natal support, creating timing pressure.'
    }));
  }

  // D10 diagnostic: natal CHALLENGE with D10 SUPPORT (qualifies execution despite natal challenge)
  if (natalDirection === 'CHALLENGE' && d10Direction === 'SUPPORT') {
    const severity = d10Strength === 'VERY_STRONG' || d10Strength === 'STRONG' ? 'HIGH' :
      d10Strength === 'MODERATE' ? 'MODERATE' : 'LOW';

    conflicts.push(Object.freeze({
      source: 'D10' as const,
      direction: 'SUPPORT' as const,
      severity,
      evidenceIds: d10EvidenceIds,
      statement: `D10 qualification supports career execution despite natal challenge with ${severity} severity.`
    }));
  }

  // Dasha diagnostic: natal CHALLENGE with Dasha SUPPORT (timing support despite natal challenge)
  if (natalDirection === 'CHALLENGE' && dashaDirection === 'SUPPORT') {
    conflicts.push(Object.freeze({
      source: 'DASHA' as const,
      direction: 'SUPPORT' as const,
      severity: 'MODERATE',
      evidenceIds: dashaEvidenceIds,
      statement: 'Dasha activation provides timing support despite natal challenge.'
    }));
  }

  return Object.freeze(conflicts);
}

/**
 * Canonical C11 Final Career Synthesis Integration Adapter
 *
 * This adapter:
 * - Consumes canonical C4–C10 outputs plus optional Timing
 * - Maps each layer to the CareerFinalSynthesisInput contract
 * - Collects evidence trace arrays from upstream canonical evidence
 * - Builds conflicts diagnostically (never sets finalDirection)
 * - Calls synthesizeCareerFinal from the canonical engine
 * - Returns the existing CareerFinalSynthesisResult (no new wrapper)
 *
 * The adapter does NOT:
 * - Accept or reference Horoscope
 * - Mutate any input aggregate
 * - Reconstruct MD/AD/PD hierarchy (consumes dasha.hierarchy directly)
 * - Invent new evidence IDs (collects from upstream)
 * - Re-run any dedup engine
 *
 * @param input - Canonical integration input with C4–C10 outputs
 * @returns Frozen CareerFinalSynthesisResult from the canonical engine
 */
export interface CareerProducerEvidenceProvenance {
  readonly sourceIds: readonly string[];
  readonly ruleIds: readonly string[];
}

/** Returns true when an identifier collection contains a non-blank value. */
function hasNonBlankProvenanceIds(ids: readonly string[]): boolean {
  return ids.some(id => typeof id === 'string' && id.trim().length > 0);
}

/** Deterministic per-record provenance quality; never reads natal promise strength. */
export function deriveCareerProducerEvidenceQuality(
  records: readonly CareerProducerEvidenceProvenance[]
): 'HIGH' | 'MEDIUM' | 'LOW' {
  // No producer records means provenance was not supplied, not that supplied records
  // were proven to have invalid provenance. C11 reports this as NOT_PROVIDED.
  if (records.length === 0) return 'MEDIUM';

  const completeCount = records.filter(
    item => hasNonBlankProvenanceIds(item.sourceIds) && hasNonBlankProvenanceIds(item.ruleIds)
  ).length;
  if (completeCount === records.length) return 'HIGH';

  const anyProvenance = records.some(
    item => hasNonBlankProvenanceIds(item.sourceIds) || hasNonBlankProvenanceIds(item.ruleIds)
  );
  return anyProvenance ? 'MEDIUM' : 'LOW';
}

export function buildCareerFinalAnalysis(
  input: CareerFinalSynthesisIntegrationInput
): CareerFinalSynthesisResult {
  const { natal, expression, dasha, d10, timing } = input;

  // Map natal: natalDirection and natalStrength from natal.structural
  const natalDirection = natal.structural.direction;
  const natalStrength = natal.structural.strength;

  // Map expression: derive expressionStrength and expressionDirection from expressions array
  // For minimal inputs without primaryExpression, select the primary/strongest expression deterministically
  const expressions = mapExpressions(expression);
  let expressionStrength: CareerExpressionStrength | undefined;
  let expressionDirection: CareerExpressionDirection | undefined;

  if (expression.primaryExpression) {
    // Use primaryExpression if available (real-engine path)
    expressionStrength = expression.primaryExpression.strength;
    expressionDirection = expression.primaryExpression.direction;
  } else if (expression.expressions.length > 0) {
    // For minimal inputs, derive from expressions array
    // Select the strongest expression by strength (STRONG > MODERATE > WEAK > UNAVAILABLE)
    // If strength ties, prefer SUPPORTED over CONDITIONAL over NEUTRAL
    const sortedExprs = [...expression.expressions].sort((a, b) => {
      const strengthOrder = { 'STRONG': 3, 'MODERATE': 2, 'WEAK': 1, 'UNAVAILABLE': 0 };
      const aStrength = strengthOrder[a.strength] ?? 0;
      const bStrength = strengthOrder[b.strength] ?? 0;
      if (aStrength !== bStrength) return bStrength - aStrength;
      const directionOrder = { 'SUPPORTED': 2, 'CONDITIONAL': 1, 'NEUTRAL': 0, 'UNAVAILABLE': 0 };
      const aDirection = directionOrder[a.direction] ?? 0;
      const bDirection = directionOrder[b.direction] ?? 0;
      return bDirection - aDirection;
    });
    const primary = sortedExprs[0];
    expressionStrength = primary.strength;
    expressionDirection = primary.direction;
  }

  // Map dasha: use top-level overallDirection from CareerDashaCanonicalAnalysis, fall back to hierarchy
  const dashaDirection = dasha.hierarchy
    ? dasha.hierarchy.overallDirection
    : dasha.overallDirection;
  const dashaEffect = dasha.hierarchy
    ? dasha.hierarchy.overallEffect
    : dasha.overallEffect;
  const dashaStrength: DomainStrength | undefined = dasha.hierarchy
    ? dasha.hierarchy.overallStrength
    : dasha.overallStrength;
  const dashaHierarchy: CareerDashaActivationHierarchy | undefined = dasha.hierarchy;

  const d10QualificationValidation = validateD10Qualification(d10);
  const usableD10 = d10QualificationValidation.status === 'VALID' ? d10 : undefined;
  const d10Effect = usableD10?.d10Effect ?? 'UNAVAILABLE';
  const d10Direction = usableD10?.d10Direction ?? 'UNAVAILABLE';
  const d10Strength = usableD10?.d10Strength ?? 'UNDETERMINED';

  // Map timing: transitDirection from timing.transitEffect
  const transitDirection = timing ? mapTransitEffectToFinalDirection(timing.transitEffect) : 'UNAVAILABLE';

  // Collect evidence trace arrays from upstream canonical evidence
  const natalEvidenceIds = collectNatalEvidenceIds(natal);
  const natalSourceIds = collectNatalSourceIds(natal);
  const natalRuleIds = collectNatalRuleIds(natal);

  const { evidenceIds: dashaEvidenceIds, contradictoryEvidence: dashaContradictory } = collectDashaEvidenceIds(dasha);
  const dashaSourceIds = collectDashaSourceIds(dasha);
  const dashaRuleIds = collectDashaRuleIds(dasha);

  const d10EvidenceIds = usableD10 ? collectD10EvidenceIds(usableD10) : [];
  const d10SourceIds = usableD10 ? collectD10SourceIds(usableD10) : [];
  const d10RuleIds = usableD10 ? collectD10RuleIds(usableD10) : [];

  const expressionEvidenceIds = collectExpressionEvidenceIds(expression);

  // Producer contracts expose provenance with different field names. Normalize at this
  // adapter boundary so quality is evaluated per record without widening upstream types.
  const toProducerProvenance = (record: object): CareerProducerEvidenceProvenance => {
    const candidate = record as {
      readonly sourceIds?: readonly string[];
      readonly ruleIds?: readonly string[];
      readonly ruleId?: string;
      readonly provenance?: {
        readonly sourceIds?: readonly string[];
        readonly ruleIds?: readonly string[];
      };
    };
    return {
      sourceIds: candidate.sourceIds ?? candidate.provenance?.sourceIds ?? [],
      ruleIds: candidate.ruleIds ??
        (candidate.ruleId ? [candidate.ruleId] : candidate.provenance?.ruleIds ?? [])
    };
  };
  const producerEvidenceRecords: CareerProducerEvidenceProvenance[] = [
    ...natal.evidence.map(toProducerProvenance),
    ...dasha.evidence.map(toProducerProvenance),
    ...(usableD10 ? usableD10.evidence.map(toProducerProvenance) : [])
  ];
  const evidenceQuality = deriveCareerProducerEvidenceQuality(producerEvidenceRecords);

  // Merge all evidence IDs, source IDs, and rule IDs deterministically
  const evidenceIds = mergeEvidenceIds(natalEvidenceIds, dashaEvidenceIds, d10EvidenceIds, expressionEvidenceIds);
  const sourceIds = mergeEvidenceIds(natalSourceIds, dashaSourceIds, d10SourceIds);
  const ruleIds = mergeEvidenceIds(natalRuleIds, dashaRuleIds, d10RuleIds);

  // Build conflicts diagnostically
  const conflicts = buildFinalConflicts(
    natalDirection,
    d10Direction,
    d10Strength,
    dashaDirection,
    d10EvidenceIds,
    dashaEvidenceIds
  );

  // Assemble frozen CareerFinalSynthesisInput
  const finalInput = Object.freeze({
    natalDirection,
    natalStrength,
    expressionStrength,
    expressionDirection,
    expressionAssessmentAvailable: expressionDirection !== undefined && expressionDirection !== 'UNAVAILABLE' &&
      expressionStrength !== 'UNAVAILABLE' && expression.expressions.some(row =>
        row.direction === expressionDirection && row.strength === expressionStrength &&
        shouldExpressionEmitEvidence(row).kind === 'ASSESSMENT' && expressionEvidenceIdentities(row).some(id =>
          !input.availableEvidenceIdentities || input.availableEvidenceIdentities.includes(id))),
    dashaHierarchy,
    dashaEffect: dashaEffect ?? undefined,
    dashaResolutionStatus: dasha.hierarchy?.resolutionStatus ?? dasha.resolutionStatus,
    dashaDirection,
    dashaStrength,
    d10Effect,
    d10Direction,
    d10Strength,
    transitDirection,
    expressions,
    conflicts,
    evidenceIds,
    sourceIds,
    ruleIds,
    evidenceQuality,
    availableEvidenceIdentities: input.availableEvidenceIdentities
  });

  // C11 remains the only final conclusion authority.
  const result = synthesizeCareerFinal(finalInput);

  // Add contradictory Dasha evidence diagnostics to the canonical C11 result.
  return Object.freeze({
    ...result,
    d10QualificationValidation,
    evidenceScopeCoverage: assessCareerEvidenceScopes(input, d10QualificationValidation, conflicts,
      Object.fromEntries(result.confidenceCoverage.layers.map(layer => [layer.layer, layer.availability]))),
    expressionContextEvidenceIds: Object.freeze(mergeEvidenceIds(...expression.expressions.filter(row => shouldExpressionEmitEvidence(row).kind === 'CONTEXTUAL').map(expressionEvidenceIdentities))),
    ...(d10?.assessmentCoverage ? {
      d10ExpressionAssessmentCoverage: d10.assessmentCoverage,
      d10QualifiedExpressionIds: Object.freeze(usableD10
        ? [...new Set((usableD10.expressionAssessments ?? [])
          .filter(row => row.valid && row.qualified && row.scope === 'EXPRESSION_TYPE' &&
            row.c8Status === 'QUALIFIED' && row.reason === 'ASSESSED' &&
            input.expression.expressions.some(expression => expression.expressionId === row.expressionId &&
              row.sourceMechanismIds.length > 0 &&
              row.sourceMechanismIds.every(id => expression.sourceMechanismCandidateIds?.includes(id))) &&
            row.factors.length > 0 && row.factors.every(factor => row.links.some(link => link.planet === factor.planet)))
          .map(row => row.expressionId))].sort()
        : [])
    } : {}),
    contradictoryDashaEvidence: dashaContradictory
  });
}
