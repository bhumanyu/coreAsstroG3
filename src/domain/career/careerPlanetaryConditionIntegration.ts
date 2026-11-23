import type { Horoscope, PlanetFact, DignityStatus, PlanetMotion, PlanetStateCondition } from '../../types';
import { Planet } from '../../types';

import {
  buildPlanetaryInfluenceTrace,
  type PlanetaryInfluenceTrace
} from '../../engine/planetaryInfluence/planetaryInfluenceTrace';

import type {
  CareerPlanetaryRelevance
} from './careerPlanetaryRelevance';

import {
  CAREER_C6_REQUIRED_EVIDENCE_DIMENSIONS,
  interpretCareerPlanetaryConditionBatch,
  type CareerPlanetaryConditionContext,
  type CareerPlanetaryConditionResult,
  type CareerPlanetaryConditionAssessment,
  type CareerC6RequiredEvidenceDimension,
  type CareerPlanetaryDignity,
  type CareerPlanetaryAffliction,
  type CareerPlanetaryMotion,
  type CareerPlanetaryCombustion,
  type CareerNonConsumedInfluence
} from './careerPlanetaryCondition';
import type {
  PlanetaryAspectConsumerId,
  PlanetaryAspectInfluence
} from '../../engine/planetaryInfluence/aspectInfluence';

export interface CareerPlanetaryConditionIntegrationInput {
  readonly horoscope: Horoscope;
  readonly relevance: readonly CareerPlanetaryRelevance[];
}

const CANONICAL_PLANET_ORDER: readonly Planet[] = Object.freeze([
  Planet.SUN,
  Planet.MOON,
  Planet.MARS,
  Planet.MERCURY,
  Planet.JUPITER,
  Planet.VENUS,
  Planet.SATURN,
  Planet.RAHU,
  Planet.KETU
] as const);

type C6FactorStatus = 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE';

/**
 * Resolves the C6 aspectSources status from validated aspect records and the
 * producer's completeness status. The trace's four aspect arrays contain only
 * records that passed structural validation (valid source planet, valid aspect
 * type, resolvable fields); rejected records surface as diagnostics and never
 * enter the count.
 *
 * CW-05D evidence semantics — resolved-empty is not missing evidence:
 *
 *   producer UNAVAILABLE or absent          -> UNAVAILABLE
 *   producer PARTIAL or UNKNOWN             -> PARTIAL
 *   producer COMPLETE + clean trace factor  -> AVAILABLE
 *     (including zero validated records: a complete producer that emitted no
 *      aspect records for this planet resolved the feed as empty — absence of
 *      aspects is evidence, not missing evidence)
 *   producer COMPLETE + validated records   -> AVAILABLE only when every
 *     validated record was consumed and the trace factor stayed clean;
 *     otherwise PARTIAL (unconsumed MIXED/unassessed/functional-only records)
 *   malformed records / producer diagnostics-> PARTIAL (the trace factor
 *     status degrades to PARTIAL whenever records were rejected)
 *
 * Producer completeness: `producerStatus === 'COMPLETE'` from
 * natalGrahaDrishti genuinely means all planets' aspect records were
 * computed — analyzeNatalGrahaDrishti runs the full all-planets ×
 * all-targets pairwise pass and throws on missing planet facts rather than
 * emitting PARTIAL, so COMPLETE is only produced after every planet's
 * records exist. PARTIAL/UNAVAILABLE statuses arise only from normalized or
 * hand-built reports. Note that record validation in
 * resolvePlanetaryAspectsMatching happens before planet filtering, so a
 * malformed record for an unrelated planet still degrades this planet's
 * aspectSources to PARTIAL — deliberately conservative (a report with any
 * malformed record is not fully trustworthy).
 */
function resolveAspectSourcesStatus(
  trace: PlanetaryInfluenceTrace | undefined,
  validatedRecordCount: number,
  nonConsumedCount: number
): C6FactorStatus {
  const factor = trace?.evidenceAvailability.factors.aspectSources;
  const producerStatus = factor?.producerStatus;
  if (producerStatus === 'UNAVAILABLE' || producerStatus === undefined) {
    return 'UNAVAILABLE';
  }
  if (producerStatus !== 'COMPLETE') {
    return 'PARTIAL';
  }
  // A COMPLETE producer whose trace factor degraded (rejected records,
  // producer diagnostics, or indeterminate classification) is partially
  // resolved evidence — never missing, never negative.
  if (factor?.status !== 'AVAILABLE') {
    return 'PARTIAL';
  }
  if (validatedRecordCount === 0) {
    return 'AVAILABLE';
  }
  return nonConsumedCount === 0 ? 'AVAILABLE' : 'PARTIAL';
}

function resolveC6Assessment(
  trace: PlanetaryInfluenceTrace | undefined,
  nonConsumedInfluence: readonly CareerNonConsumedInfluence[]
): {
  readonly status: CareerPlanetaryConditionAssessment;
  readonly missingFactors: readonly CareerC6RequiredEvidenceDimension[];
  readonly partiallyResolvedFactors: readonly CareerC6RequiredEvidenceDimension[];
} {
  // Only structurally validated aspect records reach the trace's four arrays;
  // malformed records are rejected upstream into diagnostics.
  const validatedAspectRecordCount = trace
    ? trace.environmentalInfluence.beneficAspectSources.length +
      trace.environmentalInfluence.maleficAspectSources.length +
      trace.environmentalInfluence.mixedAspectSources.length +
      trace.environmentalInfluence.unassessedAspectSources.length
    : 0;
  const aspectSourcesStatus = resolveAspectSourcesStatus(
    trace,
    validatedAspectRecordCount,
    nonConsumedInfluence.length
  );
  const statuses: Array<readonly [
    CareerC6RequiredEvidenceDimension,
    C6FactorStatus
  ]> = CAREER_C6_REQUIRED_EVIDENCE_DIMENSIONS.map((factor) => {
    const traceStatus = trace?.evidenceAvailability.factors[factor].status ?? 'UNAVAILABLE';
    const c6Status = factor === 'aspectSources'
      ? aspectSourcesStatus
      : traceStatus;
    return [factor, c6Status] as const;
  });
  const missingFactors: CareerC6RequiredEvidenceDimension[] = [];
  const partiallyResolvedFactors: CareerC6RequiredEvidenceDimension[] = [];
  for (const [factor, status] of statuses) {
    if (status === 'AVAILABLE') continue;
    // aspectSources PARTIAL always means partially resolved evidence: validated
    // records exist but classification is indeterminate (MIXED / unassessed /
    // functional-only), records were rejected as malformed, or the producer
    // itself reported PARTIAL/UNKNOWN. None of these are missing evidence and
    // none are negative evidence.
    if (factor === 'aspectSources' && status === 'PARTIAL') {
      partiallyResolvedFactors.push(factor);
    } else {
      missingFactors.push(factor);
    }
  }
  const resolvedCount = statuses.filter(([, status]) => status !== 'UNAVAILABLE').length;
  return Object.freeze({
    status: missingFactors.length === 0 && partiallyResolvedFactors.length === 0
      ? 'FULL'
      : resolvedCount === 0
        ? 'UNAVAILABLE'
        : 'PARTIAL',
    missingFactors: Object.freeze(missingFactors),
    partiallyResolvedFactors: Object.freeze(partiallyResolvedFactors)
  });
}

/**
 * Maps engine DignityStatus to C6 CareerPlanetaryDignity.
 * IMPORTANT: MOOLATRIKONA maps to OWN_SIGN for compatibility — C6 has no MOOLATRIKONA vocabulary.
 * This must not introduce a parallel enum; it's a compatibility mapping only.
 */
function mapCareerDignity(status: DignityStatus | undefined): CareerPlanetaryDignity {
  if (status === undefined) return 'UNAVAILABLE';
  switch (status) {
    case 'EXALTED':
      return 'EXALTED';
    case 'MOOLATRIKONA':
      return 'OWN_SIGN'; // Compatibility mapping — C6 has no MOOLATRIKONA vocabulary
    case 'OWN_SIGN':
      return 'OWN_SIGN';
    case 'GREAT_FRIEND_SIGN':
    case 'FRIEND_SIGN':
      return 'FRIENDLY_SIGN';
    case 'NEUTRAL':
    case 'NEUTRAL_SIGN':
      return 'NEUTRAL_SIGN';
    case 'ENEMY_SIGN':
    case 'GREAT_ENEMY_SIGN':
      return 'ENEMY_SIGN';
    case 'DEBILITATED':
      return 'DEBILITATED';
    default:
      return 'UNAVAILABLE';
  }
}

/**
 * Maps engine PlanetMotion to C6 CareerPlanetaryMotion.
 * PlanetMotion is stored as an object with retrograde/stationary booleans on both
 * planetFact.state.motion and planetFact.position.motion.
 */
function mapCareerMotion(motion: PlanetMotion | undefined): CareerPlanetaryMotion {
  if (!motion) return 'UNKNOWN';
  if (motion.stationary) {
    return 'STATIONARY';
  }
  if (motion.retrograde) {
    return 'RETROGRADE';
  }
  return 'DIRECT';
}

/**
 * Maps the canonical engine CombustionAssessment to C6 CareerPlanetaryCombustion.
 * It does not classify or recompute combustion; state.condition is legacy compatibility only.
 * Deep combustion remains distinct because it carries independent severity.
 */
function mapCareerCombustion(
  assessment: import('../../types').CombustionAssessment | undefined,
  legacyCondition: PlanetStateCondition | undefined
): CareerPlanetaryCombustion {
  if (assessment) {
    switch (assessment.category) {
      case 'COMBUST': return 'COMBUST';
      case 'DEEP_COMBUST': return 'DEEP_COMBUST';
      case 'NOT_COMBUST':
      case 'NOT_APPLICABLE':
        return 'NOT_COMBUST';
    }
  }
  // Compatibility for stored charts/tests predating the canonical assessment.
  if (legacyCondition === undefined) return 'UNAVAILABLE';
  if (legacyCondition === 'COMBUST') return 'COMBUST';
  if (legacyCondition === 'DEEP_COMBUST') return 'DEEP_COMBUST';
  if (legacyCondition === 'NORMAL') return 'NOT_COMBUST';
  return 'UNAVAILABLE';
}

/**
 * Maps planetFact to C6 CareerPlanetaryAffliction.
 * The engine exposes no canonical standalone affliction fact.
 * Missing evidence is not negative evidence — do NOT synthesize affliction from dignity/combustion.
 * Always returns 'UNAVAILABLE' until a canonical affliction fact source exists.
 */
function mapCareerAffliction(_planetFact: PlanetFact | undefined): CareerPlanetaryAffliction {
  return 'UNAVAILABLE';
}

/**
 * Preserves C6's natural-nature boolean inputs while deriving them from generic
 * aspect provenance. Mixed natural/functional classifications are not collapsed
 * into a new C6 classification.
 */
function resolveAspectInfluence(
  trace: PlanetaryInfluenceTrace | undefined
): {
  readonly beneficSupport: boolean;
  readonly maleficPressure: boolean;
  readonly beneficSupportSources: readonly PlanetaryAspectInfluence[];
  readonly maleficPressureSources: readonly PlanetaryAspectInfluence[];
  readonly nonConsumedInfluence: readonly CareerNonConsumedInfluence[];
} {
  const beneficSources = trace?.environmentalInfluence.beneficAspectSources ?? [];
  const maleficSources = trace?.environmentalInfluence.maleficAspectSources ?? [];
  const beneficSupportSources = beneficSources.filter(
    (source) => source.naturalNature === 'BENEFIC'
  );
  const maleficPressureSources = maleficSources.filter(
    (source) => source.naturalNature === 'MALEFIC'
  );
  const nonConsumedInfluence: CareerNonConsumedInfluence[] = [
    ...(trace?.environmentalInfluence.mixedAspectSources ?? []).map((record) => ({
      record,
      reason: 'MIXED_CLASSIFICATION' as const,
      notConsumedReason: 'NATURAL_FUNCTIONAL_CONFLICT' as const,
      futurePolicyDimension: 'NATURAL_FUNCTIONAL_RECONCILIATION' as const
    })),
    ...(trace?.environmentalInfluence.unassessedAspectSources ?? []).map((record) => ({
      record,
      reason: 'UNASSESSED_CLASSIFICATION' as const,
      notConsumedReason: 'CLASSIFICATION_UNAVAILABLE' as const,
      futurePolicyDimension: 'NONE' as const
    })),
    ...[...beneficSources, ...maleficSources]
      .filter((record) => record.naturalNature === undefined)
      .map((record) => ({
        record,
        reason: 'FUNCTIONAL_ONLY' as const,
        notConsumedReason: 'FUNCTIONAL_NATURE_PENDING_C6_POLICY' as const,
        futurePolicyDimension: 'FUNCTIONAL_NATURE' as const,
        candidateConsumer: record.functionalNature === 'BENEFIC'
          ? 'CAREER_C6_BENEFIC_SUPPORT' as const
          : 'CAREER_C6_MALEFIC_PRESSURE' as const
      }))
  ];
  return {
    beneficSupport: beneficSupportSources.length > 0,
    maleficPressure: maleficPressureSources.length > 0,
    beneficSupportSources: Object.freeze(beneficSupportSources),
    maleficPressureSources: Object.freeze(maleficPressureSources),
    nonConsumedInfluence: Object.freeze(nonConsumedInfluence)
  };
}

function markAspectConsumer(
  source: PlanetaryAspectInfluence,
  consumer: PlanetaryAspectConsumerId
): PlanetaryAspectInfluence {
  return Object.freeze({
    ...source,
    classificationBasis: Object.freeze({
      ...source.classificationBasis,
      consumedBy: Object.freeze([...new Set([
        ...source.classificationBasis.consumedBy,
        consumer
      ])])
    })
  });
}

function traceWithC6Consumption(
  trace: PlanetaryInfluenceTrace | undefined,
  resolved: ReturnType<typeof resolveAspectInfluence>
): PlanetaryInfluenceTrace | undefined {
  if (!trace) return undefined;
  const beneficSupport = new Set(resolved.beneficSupportSources);
  const maleficPressure = new Set(resolved.maleficPressureSources);
  return Object.freeze({
    ...trace,
    environmentalInfluence: Object.freeze({
      ...trace.environmentalInfluence,
      beneficAspectSources: Object.freeze(
        trace.environmentalInfluence.beneficAspectSources.map((source) =>
          beneficSupport.has(source)
            ? markAspectConsumer(source, 'CAREER_C6_BENEFIC_SUPPORT')
            : source
        )
      ),
      maleficAspectSources: Object.freeze(
        trace.environmentalInfluence.maleficAspectSources.map((source) =>
          maleficPressure.has(source)
            ? markAspectConsumer(source, 'CAREER_C6_MALEFIC_PRESSURE')
            : source
        )
      )
    })
  });
}

/**
 * Builds a CareerPlanetaryConditionContext for a single planet.
 * dataAvailable covers engine-sourced dignity, motion, and combustion; affliction is optional.
 * If planetFact is missing, returns a frozen context with all UNAVAILABLE/UNKNOWN and dataAvailable=false.
 */
function buildCareerPlanetaryConditionContext(
  horoscope: Horoscope,
  relevanceItem: CareerPlanetaryRelevance,
  trace: PlanetaryInfluenceTrace | undefined
): CareerPlanetaryConditionContext {
  const planet = relevanceItem.planet;
  const planetFact = horoscope.planetFacts[planet];

  if (!planetFact) {
    const aspectInfluence = resolveAspectInfluence(trace);
    const careerTrace = traceWithC6Consumption(trace, aspectInfluence);
    const c6Assessment = resolveC6Assessment(trace, aspectInfluence.nonConsumedInfluence);
    return Object.freeze({
      planet,
      relevance: relevanceItem.relevance,
      dignity: 'UNAVAILABLE',
      affliction: 'UNAVAILABLE',
      motion: 'UNKNOWN',
      combustion: 'UNAVAILABLE',
      beneficSupport: aspectInfluence.beneficSupport,
      maleficPressure: aspectInfluence.maleficPressure,
      dataAvailable: false,
      ...(careerTrace ? { planetaryInfluenceTrace: careerTrace } : {}),
      nonConsumedInfluence: aspectInfluence.nonConsumedInfluence,
      assessmentStatus: c6Assessment.status,
      assessmentMissingFactors: c6Assessment.missingFactors,
      assessmentPartiallyResolvedFactors: c6Assessment.partiallyResolvedFactors
    });
  }

  const dignity = mapCareerDignity(trace?.intrinsicStrength.dignity);
  const affliction = mapCareerAffliction(planetFact);
  const motion = mapCareerMotion(trace?.intrinsicStrength.motion);
  const combustionAssessment =
    planetFact.state?.combustion ??
    trace?.intrinsicStrength.combustionAssessment;
  const combustion = mapCareerCombustion(
    combustionAssessment,
    trace?.intrinsicStrength.combustion
  );
  const combustionSeparationDegrees =
    combustionAssessment?.separationDegrees ??
    planetFact.state?.separationDegrees ??
    (trace?.intrinsicStrength as { combustionSeparationDegrees?: number } | undefined)
      ?.combustionSeparationDegrees;
  const aspectInfluence = resolveAspectInfluence(trace);
  const c6Assessment = resolveC6Assessment(trace, aspectInfluence.nonConsumedInfluence);

  const dataAvailable =
    dignity !== 'UNAVAILABLE' &&
    motion !== 'UNKNOWN' &&
    combustion !== 'UNAVAILABLE';

  const careerTrace = traceWithC6Consumption(trace, aspectInfluence);
  return Object.freeze({
    planet,
    relevance: relevanceItem.relevance,
    dignity,
    affliction,
    motion,
    combustion,
    ...(combustionAssessment
      ? { combustionAssessment }
      : {}),
    ...(combustionSeparationDegrees !== undefined
      ? { combustionSeparationDegrees }
      : {}),
    beneficSupport: aspectInfluence.beneficSupport,
    maleficPressure: aspectInfluence.maleficPressure,
    dataAvailable,
    ...(careerTrace ? { planetaryInfluenceTrace: careerTrace } : {}),
    nonConsumedInfluence: aspectInfluence.nonConsumedInfluence,
    assessmentStatus: c6Assessment.status,
    assessmentMissingFactors: c6Assessment.missingFactors,
    assessmentPartiallyResolvedFactors: c6Assessment.partiallyResolvedFactors
  });
}

/**
 * Builds CareerPlanetaryConditionContexts for all 9 planets in canonical order.
 * For planets missing from C5 relevance, emits a NEUTRAL/UNAVAILABLE frozen context.
 * This guarantees deterministic canonical ordering regardless of input order.
 */
function buildCareerPlanetaryConditionContexts(
  input: CareerPlanetaryConditionIntegrationInput
): readonly CareerPlanetaryConditionContext[] {
  const { horoscope, relevance } = input;
  const relevanceByPlanet = new Map<Planet, CareerPlanetaryRelevance>();
  const traceByPlanet = new Map(
    buildPlanetaryInfluenceTrace(horoscope).map((trace) => [trace.planet, trace] as const)
  );

  for (const item of relevance) {
    relevanceByPlanet.set(item.planet, item);
  }

  const contexts: CareerPlanetaryConditionContext[] = [];

  for (const planet of CANONICAL_PLANET_ORDER) {
    const relevanceItem = relevanceByPlanet.get(planet);

    if (!relevanceItem) {
      // Planet missing from C5 relevance → emit NEUTRAL/UNAVAILABLE context
      const trace = traceByPlanet.get(planet);
      const aspectInfluence = resolveAspectInfluence(trace);
      const c6Assessment = resolveC6Assessment(
        trace,
        aspectInfluence.nonConsumedInfluence
      );
      contexts.push(
        Object.freeze({
          planet,
          relevance: 'NEUTRAL',
          dignity: 'UNAVAILABLE',
          affliction: 'UNAVAILABLE',
          motion: 'UNKNOWN',
          combustion: 'UNAVAILABLE',
          beneficSupport: false,
          maleficPressure: false,
          dataAvailable: false,
          ...(trace ? { planetaryInfluenceTrace: trace } : {}),
          nonConsumedInfluence: aspectInfluence.nonConsumedInfluence,
          assessmentStatus: c6Assessment.status,
          assessmentMissingFactors: c6Assessment.missingFactors,
          assessmentPartiallyResolvedFactors: c6Assessment.partiallyResolvedFactors
        })
      );
    } else {
      contexts.push(buildCareerPlanetaryConditionContext(
        horoscope,
        relevanceItem,
        traceByPlanet.get(planet)
      ));
    }
  }

  return Object.freeze(contexts);
}

/**
 * Main integration function: builds condition contexts and delegates to C6 semantic engine.
 */
export function buildCareerPlanetaryCondition(
  input: CareerPlanetaryConditionIntegrationInput
): readonly CareerPlanetaryConditionResult[] {
  const contexts = buildCareerPlanetaryConditionContexts(input);
  return interpretCareerPlanetaryConditionBatch(contexts);
}
