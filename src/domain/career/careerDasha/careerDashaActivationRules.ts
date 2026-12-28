import type {
  CareerPlanetRelevance
} from '../careerPlanetaryRelevance';

import type {
  CareerPlanetaryCondition,
  CareerPlanetaryConditionAssessment
} from '../careerPlanetaryCondition';

import type {
  CareerExpression
} from '../careerExpression';

import type {
  CareerStructuralDirection
} from '../careerStructuralReasoning';

import type {
  CareerDashaPlanetContext,
  CareerDashaActivationDirection,
  CareerDashaActivationEffect,
  CareerDashaActivationEligibility,
  CareerDashaActivationStrength,
  CareerDashaActivationLevel,
  CareerDashaActivationRole
} from './careerDashaActivationTypes';

import type {
  CareerHouseAspectDetail
} from '../careerPlanetaryRelevance';

import {
  Planet
} from '../../../types';

export function resolveConditionAssessmentMetadata(
  planetContext: Pick<CareerDashaPlanetContext, 'condition' | 'conditionAssessment' | 'afflictionAssessed'>
): {
  readonly conditionAssessment: CareerPlanetaryConditionAssessment;
  readonly afflictionAssessed: boolean;
} {
  const conditionAssessment = planetContext.conditionAssessment
    ?? (planetContext.condition === 'UNAVAILABLE' ||
        planetContext.condition === 'INSUFFICIENT_DATA'
      ? 'UNAVAILABLE'
      : planetContext.afflictionAssessed === true
        ? 'FULL'
        : planetContext.afflictionAssessed === false
          ? 'PARTIAL'
          : 'UNAVAILABLE');

  return {
    conditionAssessment,
    afflictionAssessed: planetContext.afflictionAssessed ?? false
  };
}

function isMaleficAspectNature(
  aspect: CareerHouseAspectDetail
): boolean {
  return aspect.sourceNature === 'NATURAL_MALEFIC' ||
    aspect.sourceNature === 'FUNCTIONAL_MALEFIC';
}

/**
 * True when the aspect carries a resolved benefic classification.
 *
 * NATURAL_BENEFIC and FUNCTIONAL_BENEFIC are treated as equivalent *for
 * eligibility* — a deliberate asymmetry with the malefic path below.
 * Methodology rationale: eligibility is only a permissive gate for the
 * conditional SUPPORT fallback (the planet still needs adequate condition
 * and a successfully executed empty C8 expression analysis), so any single
 * resolved benefic axis is sufficient positive evidence. The upstream
 * classifier resolves every natural/functional conflict to MIXED, so a
 * benefic sourceNature cannot silently mask a functional malefic; this
 * predicate additionally re-checks the record's own carried provenance
 * defensively — a benefic sourceNature contradicted by functionalNature
 * MALEFIC/MIXED (natural benefic) or by naturalNature MALEFIC / a missing
 * BENEFIC functionalNature (functional benefic) is unresolved
 * classification and never positive.
 *
 * The malefic path is stricter: a malefic classification is presumptively
 * non-supporting, so it counts only when the functional evaluation
 * explicitly resolves BENEFIC and the carried natural provenance does not
 * contradict it.
 */
function hasResolvedBeneficClassification(
  aspect: CareerHouseAspectDetail
): boolean {
  if (aspect.sourceNature === 'NATURAL_BENEFIC') {
    return aspect.naturalNature !== 'MALEFIC' &&
      aspect.functionalNature !== 'MALEFIC' &&
      aspect.functionalNature !== 'MIXED';
  }
  if (aspect.sourceNature === 'FUNCTIONAL_BENEFIC') {
    return aspect.naturalNature !== 'MALEFIC' &&
      aspect.functionalNature === 'BENEFIC';
  }
  return false;
}

function hasEligibleMaleficClassification(
  aspect: CareerHouseAspectDetail
): boolean {
  return isMaleficAspectNature(aspect) &&
    aspect.functionalNature === 'BENEFIC' &&
    aspect.naturalNature !== 'BENEFIC';
}

/**
 * CW-05D C9 qualified career-house aspect eligibility.
 *
 * Approved policy:
 * - benefic aspect on a primary career house with adequate condition → eligible
 * - malefic aspect → evaluated on condition + functional nature, never
 *   auto-eligible: it qualifies only when the planet's functional nature is
 *   BENEFIC (the condition adequacy requirement is enforced by the caller's
 *   strong-condition gate).
 * - MIXED / UNASSESSED source nature is unresolved evidence — never positive.
 *
 * Missing aspect detail (undefined/empty) is missing evidence, not negative:
 * it simply yields no eligibility.
 *
 * The aspect feed assessment must be AVAILABLE before any detail record can
 * count: a PARTIAL/UNAVAILABLE/absent assessment means the feed cannot be
 * trusted to be complete, so records from it are missing evidence — never
 * negative evidence, and never positive eligibility.
 *
 * Condition evidence must be resolved before aspect evidence can count
 * toward eligibility: an UNAVAILABLE/INSUFFICIENT_DATA planet condition is
 * missing evidence and can never be combined into positive eligibility.
 * (Aspect detail records carry no per-record condition/strength fields
 * today; planet-level condition adequacy is enforced by the caller's
 * STRONG/MODERATE gate in isSupportingQualifiedAspectFallback.)
 */
export function hasQualifiedCareerAspectEligibility(
  planetContext: CareerDashaPlanetContext
): boolean {
  if (!isCareerDashaConditionUsable(planetContext.condition)) {
    return false;
  }
  if (planetContext.careerAspectFeedAvailability !== 'AVAILABLE') {
    return false;
  }
  const aspects = planetContext.careerHouseAspects ?? [];
  return aspects.some((aspect) => {
    if (!aspect.qualified) {
      return false;
    }
    return hasResolvedBeneficClassification(aspect) ||
      hasEligibleMaleficClassification(aspect);
  });
}

/**
 * True when the empty-expression SUPPORT fallback applies through the
 * qualified career-house aspect path: SUPPORTING relevance, adequate
 * (STRONG/MODERATE) condition, a successfully executed C8 expression
 * analysis that produced zero expressions, and at least one eligible
 * qualified career-house aspect.
 */
export function isSupportingQualifiedAspectFallback(
  planetContext: CareerDashaPlanetContext
): boolean {
  return planetContext.relevance === 'SUPPORTING' &&
    (planetContext.condition === 'STRONG' ||
      planetContext.condition === 'MODERATE') &&
    planetContext.expressions.length === 0 &&
    planetContext.expressionAnalysisStatus === 'EXECUTED' &&
    hasQualifiedCareerAspectEligibility(planetContext);
}

/**
 * Kept available for the pending candidate-as-absent owner decision; currently
 * used only for the report-only C9 candidate diagnostic.
 */
export function hasCandidateOnlyExpressionProvenance(
  planetContext: Pick<CareerDashaPlanetContext, 'expressionQualificationStatuses'>
): boolean {
  const statuses = planetContext.expressionQualificationStatuses ?? [];
  return statuses.length > 0 &&
    statuses.every(item => item.qualificationStatus === 'CANDIDATE');
}

/**
 * Resolves the eligibility marker for an activation result. The marker is
 * derived from the same predicates that drive direction resolution — it
 * never re-derives aspect or drishti evidence.
 */
export function resolveCareerDashaActivationEligibility(
  planetContext: CareerDashaPlanetContext,
  direction: CareerDashaActivationDirection,
  effect: CareerDashaActivationEffect
): CareerDashaActivationEligibility {
  if (
    direction === 'SUPPORT' &&
    isSupportingQualifiedAspectFallback(planetContext) &&
    (effect === 'ACTIVATES' || effect === 'PARTIALLY_ACTIVATES')
  ) {
    // CONDITIONAL_ASPECT marks eligibility through the qualified-aspect
    // fallback — it only applies when the fallback actually produced an
    // activation effect. A SUPPORT direction with INSUFFICIENT_DATA (no
    // established career promise) is missing evidence, not a conditional
    // activation.
    return 'CONDITIONAL_ASPECT';
  }
  if (
    effect === 'ACTIVATES' ||
    effect === 'PARTIALLY_ACTIVATES' ||
    effect === 'CHALLENGES'
  ) {
    // DIRECT means "resolved through the standard relevance/condition/
    // expression path" — it is a provenance marker, not an eligibility
    // claim: a CHALLENGES effect is also DIRECT because it resolved
    // normally through that path.
    return 'DIRECT';
  }
  return 'NONE';
}

export function resolveCareerDashaPlanetDirection(
  planetContext: CareerDashaPlanetContext
): CareerDashaActivationDirection {
  const { relevance, condition, expressions } = planetContext;

  if (condition === 'UNAVAILABLE' || condition === 'INSUFFICIENT_DATA') {
    return 'UNAVAILABLE';
  }

  const hasStrongCondition = condition === 'STRONG' || condition === 'MODERATE';
  const hasWeakCondition = condition === 'WEAK' || condition === 'AFFLICTED';

  // Guard: incomplete C6 evidence must not let a lone-combustion result
  // manufacture CHALLENGE for a PRIMARY/SUPPORTING Dasha planet.
  const { conditionAssessment, afflictionAssessed } =
    resolveConditionAssessmentMetadata(planetContext);
  const incompletePlanetaryAssessment =
    (
      conditionAssessment === 'PARTIAL' ||
      conditionAssessment === 'UNAVAILABLE'
    ) &&
    afflictionAssessed !== true &&
    (planetContext.combustion === 'COMBUST' ||
      planetContext.combustion === 'DEEP_COMBUST') &&
    hasWeakCondition;

  const hasSupportedExpressions = expressions.some(
    e => e.direction === 'SUPPORTED'
  );
  const hasConditionalExpressions = expressions.some(
    e => e.direction === 'CONDITIONAL'
  );

  if (relevance === 'PRIMARY' || relevance === 'SUPPORTING') {
    if (incompletePlanetaryAssessment) {
      return hasSupportedExpressions ? 'MIXED' : 'NEUTRAL';
    }
    if (hasStrongCondition && hasSupportedExpressions) {
      return 'SUPPORT';
    }

    if (hasWeakCondition && !hasSupportedExpressions) {
      return 'CHALLENGE';
    }

    if (hasStrongCondition && hasConditionalExpressions) {
      return 'SUPPORT';
    }

    if (hasWeakCondition && hasSupportedExpressions) {
      return 'MIXED';
    }

    if (hasConditionalExpressions && !hasWeakCondition) {
      return 'NEUTRAL';
    }

    // Candidate-as-absent fallback semantics are pending owner decision;
    // only a genuinely empty expression list uses this fallback.
    if (
      relevance === 'PRIMARY' &&
      hasStrongCondition &&
      expressions.length === 0 &&
      planetContext.expressionAnalysisStatus === 'EXECUTED'
    ) {
      return 'SUPPORT';
    }

    // CW-05D C9: extend the empty-expression SUPPORT fallback to SUPPORTING
    // planets carrying a qualified career-house aspect. Benefic qualified
    // aspects on adequate condition are eligible; malefic qualified aspects
    // are eligible only via functional-nature evaluation inside
    // hasQualifiedCareerAspectEligibility. Supporting planets without a
    // qualified aspect keep NEUTRAL — no fallback.
    if (
      isSupportingQualifiedAspectFallback(planetContext)
    ) {
      return 'SUPPORT';
    }

    return 'NEUTRAL';
  }

  // Planet was assessed (usable condition checked above) but carries no
  // career relevance: NEUTRAL direction with a real strength, not
  // UNAVAILABLE — UNAVAILABLE is reserved for unassessed condition evidence.
  return 'NEUTRAL';
}

export function isCareerDashaRelevant(
  relevance: CareerPlanetRelevance
): boolean {
  return relevance === 'PRIMARY' || relevance === 'SUPPORTING';
}

export function isCareerDashaConditionUsable(
  condition: CareerPlanetaryCondition
): boolean {
  return condition !== 'UNAVAILABLE' && condition !== 'INSUFFICIENT_DATA';
}

export function isCareerDashaConditionSupportive(
  condition: CareerPlanetaryCondition
): boolean {
  return condition === 'STRONG' || condition === 'MODERATE';
}

export function hasEstablishedCareerPromise(
  structuralDirection: CareerStructuralDirection,
  structuralPrimarySupport: number
): boolean {
  if (structuralDirection === 'UNAVAILABLE') {
    return false;
  }

  if (structuralDirection === 'CHALLENGE') {
    return false;
  }

  if (structuralDirection === 'SUPPORT' || structuralDirection === 'MIXED') {
    return structuralPrimarySupport > 0;
  }

  return false;
}

export function doesPlanetActivateCareerPromise(
  planetContext: CareerDashaPlanetContext,
  structuralDirection: CareerStructuralDirection
): boolean {
  if (!isCareerDashaRelevant(planetContext.relevance)) {
    return false;
  }

  if (!isCareerDashaConditionUsable(planetContext.condition)) {
    return false;
  }

  const direction = resolveCareerDashaPlanetDirection(planetContext);

  if (direction === 'SUPPORT') {
    return true;
  }

  if (direction === 'MIXED' && structuralDirection === 'SUPPORT') {
    return true;
  }

  return false;
}

export function doesPlanetChallengeCareerPromise(
  planetContext: CareerDashaPlanetContext
): boolean {
  if (!isCareerDashaRelevant(planetContext.relevance)) {
    return false;
  }

  if (!isCareerDashaConditionUsable(planetContext.condition)) {
    return false;
  }

  const direction = resolveCareerDashaPlanetDirection(planetContext);

  return direction === 'CHALLENGE';
}

export function resolveCareerDashaEffect(
  hasCareerPromise: boolean,
  planetActivates: boolean,
  planetChallenges: boolean,
  expressions: readonly CareerExpression[],
  isRelevant: boolean
): CareerDashaActivationEffect {
  if (!hasCareerPromise) {
    return 'INSUFFICIENT_DATA';
  }

  if (!isRelevant) {
    return 'DOES_NOT_ACTIVATE';
  }

  if (planetChallenges) {
    return 'CHALLENGES';
  }

  // C6→C7→C8→C9 separation of concerns: C9 determines whether an active Dasha planet
  // ACTIVATES an already-established Career promise. A PRIMARY-relevant planet with STRONG
  // condition and established structural Career promise should be able to activate even without
  // a C8 expression object. Expression presence refines but does not gate activation.
  if (expressions.length > 0) {
    const hasSupported = expressions.some(e => e.direction === 'SUPPORTED');
    const hasConditional = expressions.some(e => e.direction === 'CONDITIONAL');

    if (hasConditional && !hasSupported) {
      return 'PARTIALLY_ACTIVATES';
    }

    if (hasSupported) {
      return 'ACTIVATES';
    }
  }

  if (planetActivates) {
    return 'ACTIVATES';
  }

  return 'DOES_NOT_ACTIVATE';
}

export function resolveCareerDashaStrength(
  condition: CareerPlanetaryCondition,
  direction: CareerDashaActivationDirection
): CareerDashaActivationStrength {
  if (condition === 'UNAVAILABLE' || condition === 'INSUFFICIENT_DATA') {
    return 'UNDETERMINED';
  }

  if (direction === 'UNAVAILABLE') {
    return 'UNDETERMINED';
  }

  if (direction === 'SUPPORT') {
    if (condition === 'STRONG') {
      return 'VERY_STRONG';
    }

    if (condition === 'MODERATE') {
      return 'STRONG';
    }

    if (condition === 'NEUTRAL') {
      return 'MODERATE';
    }

    if (condition === 'WEAK') {
      return 'WEAK';
    }

    if (condition === 'AFFLICTED') {
      return 'VERY_WEAK';
    }
  }

  if (direction === 'CHALLENGE') {
    if (condition === 'STRONG') {
      return 'WEAK';
    }

    if (condition === 'MODERATE') {
      return 'WEAK';
    }

    if (condition === 'NEUTRAL') {
      return 'VERY_WEAK';
    }

    if (condition === 'WEAK') {
      return 'VERY_WEAK';
    }

    if (condition === 'AFFLICTED') {
      return 'VERY_WEAK';
    }
  }

  if (direction === 'MIXED') {
    if (condition === 'STRONG' || condition === 'MODERATE') {
      return 'MODERATE';
    }

    return 'WEAK';
  }

  if (direction === 'NEUTRAL') {
    if (condition === 'STRONG' || condition === 'MODERATE') {
      return 'MODERATE';
    }

    return 'WEAK';
  }

  return 'UNDETERMINED';
}

/**
 * Generates a canonical evidence key for deduplication.
 * Format: level:planet:role:direction:id (positional, no sorting)
 * Freezes the result recursively.
 *
 * @param level - The Dasha activation level (MD/AD/PD)
 * @param planet - The planet (optional for missing context)
 * @param role - The activation role
 * @param direction - The activation direction
 * @param id - The evidence ID
 * @returns A frozen canonical evidence key string
 */
export function createCanonicalEvidenceKey(
  level: CareerDashaActivationLevel,
  planet: Planet | undefined,
  role: CareerDashaActivationRole,
  direction: CareerDashaActivationDirection,
  id: string
): string {
  const key = [
    level,
    planet ?? 'none',
    role,
    direction,
    id
  ].join(':');

  // Freeze the key string (strings are immutable by default, but this documents intent)
  return Object.freeze(key);
}

/**
 * Asserts that an object and all its nested arrays are frozen.
 * Used in tests to verify deep immutability.
 *
 * @param obj - The object to check
 * @param path - Path for error messages (internal recursion)
 */
export function assertDeepFrozen(obj: unknown, path = ''): void {
  if (obj === null || obj === undefined) {
    return;
  }

  if (typeof obj === 'object') {
    if (!Object.isFrozen(obj)) {
      throw new Error(`Object at path "${path}" is not frozen`);
    }

    for (const key of Object.keys(obj)) {
      const value = (obj as Record<string, unknown>)[key];
      assertDeepFrozen(value, path ? `${path}.${key}` : key);
    }
  }

  if (Array.isArray(obj)) {
    if (!Object.isFrozen(obj)) {
      throw new Error(`Array at path "${path}" is not frozen`);
    }

    for (let i = 0; i < obj.length; i++) {
      assertDeepFrozen(obj[i], `${path}[${i}]`);
    }
  }
}
