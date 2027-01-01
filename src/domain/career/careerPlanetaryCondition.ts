import { Planet, type CombustionAssessment } from '../../types';

import type {
  CareerPlanetRelevance
} from './careerPlanetaryRelevance';
import type { PlanetaryInfluenceTrace } from '../../engine/planetaryInfluence/planetaryInfluenceTrace';
import type {
  PlanetaryAspectConsumerId,
  PlanetaryAspectInfluence
} from '../../engine/planetaryInfluence/aspectInfluence';

export type CareerPlanetaryCondition =
  | 'STRONG'
  | 'MODERATE'
  | 'NEUTRAL'
  | 'WEAK'
  | 'AFFLICTED'
  | 'INSUFFICIENT_DATA'
  | 'UNAVAILABLE';

export const CAREER_C6_REQUIRED_EVIDENCE_DIMENSIONS = Object.freeze([
  'dignity',
  'combustion',
  'motion',
  'aspectSources'
] as const);

export type CareerC6RequiredEvidenceDimension =
  typeof CAREER_C6_REQUIRED_EVIDENCE_DIMENSIONS[number];

/** Shadbala and affliction remain optional until their producers are authoritative. */
export const CAREER_C6_OPTIONAL_EVIDENCE_DIMENSIONS = Object.freeze([
  'shadbala',
  'career.affliction'
] as const);

export type CareerPlanetaryConditionAssessment =
  | 'FULL'
  | 'PARTIAL'
  | 'UNAVAILABLE';

export type CareerPlanetaryDignity =
  | 'EXALTED'
  | 'OWN_SIGN'
  | 'FRIENDLY_SIGN'
  | 'NEUTRAL_SIGN'
  | 'ENEMY_SIGN'
  | 'DEBILITATED'
  | 'UNAVAILABLE';

export type CareerPlanetaryAffliction =
  | 'NONE'
  | 'MILD'
  | 'MODERATE'
  | 'SEVERE'
  | 'UNAVAILABLE';

export type CareerPlanetaryMotion =
  | 'DIRECT'
  | 'RETROGRADE'
  | 'STATIONARY'
  | 'UNKNOWN';

export type CareerPlanetaryCombustion =
  | 'NOT_COMBUST'
  | 'COMBUST'
  | 'DEEP_COMBUST'
  | 'UNAVAILABLE';

export type CareerPlanetaryConditionFactorType =
  | 'DIGNITY'
  | 'AFFLICTION'
  | 'MOTION'
  | 'COMBUSTION'
  | 'BENEFIC_SUPPORT'
  | 'MALEFIC_PRESSURE';

export interface CareerPlanetaryConditionFactor {
  readonly type: CareerPlanetaryConditionFactorType;
  readonly effect: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly statement: string;
}

export interface CareerPlanetaryConditionFactors {
  readonly positive: readonly CareerPlanetaryConditionFactor[];
  readonly negative: readonly CareerPlanetaryConditionFactor[];
  readonly neutral: readonly CareerPlanetaryConditionFactor[];
}

/** Functional nature remains provenance only until a C6 policy explicitly consumes it. */
export interface CareerNonConsumedInfluence {
  readonly record: PlanetaryAspectInfluence;
  readonly reason: 'MIXED_CLASSIFICATION' | 'UNASSESSED_CLASSIFICATION' | 'FUNCTIONAL_ONLY';
  readonly notConsumedReason:
    | 'FUNCTIONAL_NATURE_PENDING_C6_POLICY'
    | 'NATURAL_FUNCTIONAL_CONFLICT'
    | 'CLASSIFICATION_UNAVAILABLE';
  readonly futurePolicyDimension:
    | 'FUNCTIONAL_NATURE'
    | 'NATURAL_FUNCTIONAL_RECONCILIATION'
    | 'NONE';
  readonly candidateConsumer?: PlanetaryAspectConsumerId;
}

export interface CareerPlanetaryConditionContext {
  readonly planet: Planet;

  readonly relevance: CareerPlanetRelevance;

  readonly dignity: CareerPlanetaryDignity;

  readonly affliction: CareerPlanetaryAffliction;

  readonly motion: CareerPlanetaryMotion;

  readonly combustion: CareerPlanetaryCombustion;
  /** Angular separation from the Sun in degrees, when combustion evidence exists. */
  readonly combustionSeparationDegrees?: number;
  readonly combustionAssessment?: CombustionAssessment;

  readonly beneficSupport: boolean;

  readonly maleficPressure: boolean;

  readonly dataAvailable: boolean;

  readonly planetaryInfluenceTrace?: PlanetaryInfluenceTrace;

  readonly nonConsumedInfluence?: readonly CareerNonConsumedInfluence[];

  readonly assessmentStatus?: CareerPlanetaryConditionAssessment;

  readonly assessmentMissingFactors?: readonly CareerC6RequiredEvidenceDimension[];

  /**
   * Required dimensions whose evidence records exist but whose classification is
   * indeterminate (e.g. aspect sources resolved but only MIXED/unassessed).
   * These are partially resolved, not missing, and never count as negative evidence.
   */
  readonly assessmentPartiallyResolvedFactors?: readonly CareerC6RequiredEvidenceDimension[];
}

export interface CareerPlanetaryConditionAssessmentDetails {
  readonly status: CareerPlanetaryConditionAssessment;
  readonly missingFactors: readonly CareerC6RequiredEvidenceDimension[];
  readonly partiallyResolvedFactors?: readonly CareerC6RequiredEvidenceDimension[];
}

export interface CareerPlanetaryConditionResult {
  readonly planet: Planet;

  readonly relevance: CareerPlanetRelevance;

  readonly condition: CareerPlanetaryCondition;

  readonly dignity: CareerPlanetaryDignity;

  readonly affliction: CareerPlanetaryAffliction;

  readonly motion: CareerPlanetaryMotion;

  readonly combustion: CareerPlanetaryCombustion;
  readonly combustionAssessment?: CombustionAssessment;

  readonly positiveFactors: readonly CareerPlanetaryConditionFactor[];

  readonly negativeFactors: readonly CareerPlanetaryConditionFactor[];

  readonly relatedPlanets: readonly Planet[];

  readonly conditional: boolean;

  readonly assessment?: CareerPlanetaryConditionAssessment;

  readonly assessmentDetails?: CareerPlanetaryConditionAssessmentDetails;

  readonly planetaryInfluenceTrace?: PlanetaryInfluenceTrace;

  readonly nonConsumedInfluence?: readonly CareerNonConsumedInfluence[];

  readonly afflictionAssessed?: boolean;

  readonly statement: string;
}

export type CareerLordQualificationStatus =
  | 'QUALIFIED'
  | 'PARTIALLY_QUALIFIED'
  | 'UNQUALIFIED';

export interface CareerLordQualification {
  readonly planet: Planet;
  readonly qualificationStatus: CareerLordQualificationStatus;
  readonly direction: 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL';
  readonly condition: CareerPlanetaryCondition;
  readonly dignity: CareerPlanetaryDignity;
  readonly affliction: CareerPlanetaryAffliction;
  readonly combustion: CareerPlanetaryCombustion;
  readonly beneficSupport: boolean;
  readonly maleficPressure: boolean;
  readonly supportingFactors: readonly CareerPlanetaryConditionFactor[];
  readonly challengingFactors: readonly CareerPlanetaryConditionFactor[];
  readonly missingQualificationFactors: readonly CareerC6RequiredEvidenceDimension[];
  readonly result: CareerPlanetaryConditionResult;
}

export function resolveCareerLordQualification(
  result: CareerPlanetaryConditionResult | undefined
): CareerLordQualification | undefined {
  if (!result) return undefined;

  const assessment = result.assessmentDetails?.status ?? result.assessment;
  const missing = result.assessmentDetails?.missingFactors ??
    (assessment === 'UNAVAILABLE'
      ? CAREER_C6_REQUIRED_EVIDENCE_DIMENSIONS
      : []);

  let qualificationStatus: CareerLordQualificationStatus;
  if (assessment === 'FULL' && missing.length === 0) {
    qualificationStatus = 'QUALIFIED';
  } else if (
    assessment === 'PARTIAL' ||
    (!assessment && (
      result.positiveFactors.length > 0 ||
      result.negativeFactors.length > 0 ||
      result.dignity !== 'UNAVAILABLE'
    ))
  ) {
    qualificationStatus = 'PARTIALLY_QUALIFIED';
  } else {
    qualificationStatus = 'UNQUALIFIED';
  }

  const direction =
    result.negativeFactors.length > 0 && result.positiveFactors.length > 0
      ? 'MIXED'
      : result.negativeFactors.length > 0
        ? 'CHALLENGE'
        : result.positiveFactors.length > 0
          ? 'SUPPORT'
          : 'NEUTRAL';

  return Object.freeze({
    planet: result.planet,
    qualificationStatus,
    direction,
    condition: result.condition,
    dignity: result.dignity,
    affliction: result.affliction,
    combustion: result.combustion,
    beneficSupport: result.positiveFactors.some(
      factor => factor.type === 'BENEFIC_SUPPORT'
    ),
    maleficPressure: result.negativeFactors.some(
      factor => factor.type === 'MALEFIC_PRESSURE'
    ),
    supportingFactors: result.positiveFactors,
    challengingFactors: result.negativeFactors,
    missingQualificationFactors: Object.freeze([...new Set(missing)]),
    result
  });
}

function isCareerRelevant(
  relevance: CareerPlanetRelevance
): boolean {
  return relevance !== 'NEUTRAL';
}

function resolveDignityEffect(
  dignity: CareerPlanetaryDignity
): 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' {
  switch (dignity) {
    case 'EXALTED':
    case 'OWN_SIGN':
    case 'FRIENDLY_SIGN':
      return 'SUPPORT';

    case 'ENEMY_SIGN':
    case 'DEBILITATED':
      return 'CHALLENGE';

    case 'NEUTRAL_SIGN':
    case 'UNAVAILABLE':
      return 'NEUTRAL';
  }
}

function resolveAfflictionEffect(
  affliction: CareerPlanetaryAffliction
): 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' {
  switch (affliction) {
    case 'NONE':
    case 'UNAVAILABLE':
      return 'NEUTRAL';

    case 'MILD':
    case 'MODERATE':
    case 'SEVERE':
      return 'CHALLENGE';
  }
}

function resolveMotionEffect(
  motion: CareerPlanetaryMotion
): 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' | 'UNASSESSED' {
  switch (motion) {
    case 'DIRECT':
    case 'RETROGRADE':
    case 'STATIONARY':
      return 'NEUTRAL';
    case 'UNKNOWN':
      return 'UNASSESSED';
  }
}

function resolveCombustionEffect(
  combustion: CareerPlanetaryCombustion
): 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' {
  switch (combustion) {
    case 'COMBUST':
    case 'DEEP_COMBUST':
      return 'CHALLENGE';

    case 'NOT_COMBUST':
    case 'UNAVAILABLE':
      return 'NEUTRAL';
  }
}

function createConditionFactors(
  context: CareerPlanetaryConditionContext
): CareerPlanetaryConditionFactors {
  const positive: CareerPlanetaryConditionFactor[] = [];
  const negative: CareerPlanetaryConditionFactor[] = [];
  const neutral: CareerPlanetaryConditionFactor[] = [];

  switch (context.dignity) {
    case 'EXALTED':
      positive.push({
        type: 'DIGNITY',
        effect: 'SUPPORT',
        statement: 'Planet is exalted.'
      });
      break;

    case 'OWN_SIGN':
      positive.push({
        type: 'DIGNITY',
        effect: 'SUPPORT',
        statement: 'Planet is in its own sign.'
      });
      break;

    case 'FRIENDLY_SIGN':
      positive.push({
        type: 'DIGNITY',
        effect: 'SUPPORT',
        statement: 'Planet is in a friendly sign.'
      });
      break;

    case 'ENEMY_SIGN':
      negative.push({
        type: 'DIGNITY',
        effect: 'CHALLENGE',
        statement: 'Planet is in an enemy sign.'
      });
      break;

    case 'DEBILITATED':
      negative.push({
        type: 'DIGNITY',
        effect: 'CHALLENGE',
        statement: 'Planet is debilitated.'
      });
      break;

    default:
      break;
  }

  if (
    context.affliction === 'MILD' ||
    context.affliction === 'MODERATE' ||
    context.affliction === 'SEVERE'
  ) {
    negative.push({
      type: 'AFFLICTION',
      effect: 'CHALLENGE',
      statement:
        `Planet has ${context.affliction.toLowerCase()} affliction.`
    });
  }

  if (context.combustion === 'DEEP_COMBUST') {
    const canonical = context.combustionAssessment;
    negative.push({
      type: 'COMBUSTION',
      effect: 'CHALLENGE',
      statement: canonical
        ? `Planet is deeply combust (Sun separation ${canonical.separationDegrees.toFixed(2)}°; ${canonical.ruleVersion}; ${canonical.provenance}).`
        : context.combustionSeparationDegrees !== undefined
        ? `Planet is deeply combust (Sun separation ${context.combustionSeparationDegrees.toFixed(2)}°).`
        : 'Planet is deeply combust.'
    });
  } else if (context.combustion === 'COMBUST') {
    const canonical = context.combustionAssessment;
    negative.push({
      type: 'COMBUSTION',
      effect: 'CHALLENGE',
      statement: canonical
        ? `Planet is combust (Sun separation ${canonical.separationDegrees.toFixed(2)}°; ${canonical.ruleVersion}; ${canonical.provenance}).`
        : context.combustionSeparationDegrees !== undefined
        ? `Planet is combust (Sun separation ${context.combustionSeparationDegrees.toFixed(2)}°).`
        : 'Planet is combust.'
    });
  }

  if (context.beneficSupport) {
    positive.push({
      type: 'BENEFIC_SUPPORT',
      effect: 'SUPPORT',
      statement:
        'Planet receives deterministic benefic support.'
    });
  }

  if (context.maleficPressure) {
    negative.push({
      type: 'MALEFIC_PRESSURE',
      effect: 'CHALLENGE',
      statement:
        'Planet receives deterministic malefic pressure.'
    });
  }

  if (context.motion === 'RETROGRADE') {
    neutral.push({
      type: 'MOTION',
      effect: 'NEUTRAL',
      statement: 'Planet is retrograde.'
    });
  }

  return {
    positive: Object.freeze(positive),
    negative: Object.freeze(negative),
    neutral: Object.freeze(neutral)
  };
}

function hasRequiredConditionData(
  context: CareerPlanetaryConditionContext
): boolean {
  return (
    context.dataAvailable &&
    context.dignity !== 'UNAVAILABLE' &&
    context.combustion !== 'UNAVAILABLE' &&
    context.motion !== 'UNKNOWN'
  );
}

function resolveConditionAssessment(
  context: CareerPlanetaryConditionContext
): {
  readonly status: CareerPlanetaryConditionAssessment;
  readonly missingFactors: readonly CareerC6RequiredEvidenceDimension[];
  readonly partiallyResolvedFactors: readonly CareerC6RequiredEvidenceDimension[];
} {
  if (context.assessmentStatus !== undefined) {
    return {
      status: context.assessmentStatus,
      missingFactors: Object.freeze([
        ...new Set(context.assessmentMissingFactors ?? [])
      ]),
      partiallyResolvedFactors: Object.freeze([
        ...new Set(context.assessmentPartiallyResolvedFactors ?? [])
      ])
    };
  }

  const missingFactors: CareerC6RequiredEvidenceDimension[] = [];
  if (context.dignity === 'UNAVAILABLE') missingFactors.push('dignity');
  if (context.combustion === 'UNAVAILABLE') missingFactors.push('combustion');
  if (context.motion === 'UNKNOWN') missingFactors.push('motion');
  missingFactors.push('aspectSources');
  const resolvedCount = CAREER_C6_REQUIRED_EVIDENCE_DIMENSIONS.length -
    new Set(missingFactors).size;
  return {
    status: resolvedCount === 0 ? 'UNAVAILABLE' : 'PARTIAL',
    missingFactors: Object.freeze([...new Set(missingFactors)]),
    partiallyResolvedFactors: Object.freeze([])
  };
}

function resolveCondition(
  context: CareerPlanetaryConditionContext,
  assessment: CareerPlanetaryConditionAssessment,
  factors: CareerPlanetaryConditionFactors
): CareerPlanetaryCondition {
  const hasDirectionalFactors =
    factors.positive.length > 0 || factors.negative.length > 0;
  const hasResolvedCoreDimension =
    context.dignity !== 'UNAVAILABLE' || context.combustion !== 'UNAVAILABLE';
  // PARTIAL with directional evidence is provisional, not neutral or unavailable.
  if (assessment === 'PARTIAL' && hasDirectionalFactors && !hasResolvedCoreDimension) {
    return 'INSUFFICIENT_DATA';
  }

  if (!hasRequiredConditionData(context) && !hasDirectionalFactors) {
    return 'INSUFFICIENT_DATA';
  }

  if (assessment !== 'FULL' && !hasDirectionalFactors) {
    return 'INSUFFICIENT_DATA';
  }

  if (context.affliction === 'SEVERE') {
    return 'AFFLICTED';
  }

  if (context.dignity === 'DEBILITATED') {
    return 'WEAK';
  }

  const dignityEffect =
    resolveDignityEffect(context.dignity);

  const afflictionEffect =
    resolveAfflictionEffect(context.affliction);

  const combustionEffect =
    resolveCombustionEffect(context.combustion);

  const positive =
    dignityEffect === 'SUPPORT' ||
    context.beneficSupport;

  const negative =
    dignityEffect === 'CHALLENGE' ||
    afflictionEffect === 'CHALLENGE' ||
    combustionEffect === 'CHALLENGE' ||
    context.maleficPressure;

  if (
    context.dignity === 'EXALTED' &&
    !negative
  ) {
    return 'STRONG';
  }

  if (
    context.dignity === 'OWN_SIGN' &&
    !negative
  ) {
    return 'STRONG';
  }

  if (positive && negative) {
    return 'MODERATE';
  }

  if (positive) {
    return 'MODERATE';
  }

  if (negative) {
    // Named policy: combustion alone is not corroborated affliction evidence.
    // With affliction UNAVAILABLE, it remains a mixed/challenged assessment
    // rather than silently becoming WEAK. Independent dignity/pressure evidence
    // still follows the normal positive+negative MODERATE rule.
    if (
      context.affliction === 'UNAVAILABLE' &&
      combustionEffect === 'CHALLENGE' &&
      !positive &&
      !context.maleficPressure &&
      dignityEffect !== 'CHALLENGE'
    ) {
      return 'MODERATE';
    }
    return 'WEAK';
  }

  return 'NEUTRAL';
}

function createConditionStatement(
  context: CareerPlanetaryConditionContext,
  condition: CareerPlanetaryCondition,
  factors: CareerPlanetaryConditionFactors
): string {
  const parts = [
    `Planet ${context.planet} has Career condition ${condition}.`,
    `Career relevance is ${context.relevance}.`
  ];

  if (factors.positive.length > 0) {
    parts.push(
      `Supporting condition factors: ${factors.positive
        .map(factor => factor.statement)
        .join(' ')
      }`
    );
  }

  if (factors.negative.length > 0) {
    parts.push(
      `Challenging condition factors: ${factors.negative
        .map(factor => factor.statement)
        .join(' ')
      }`
    );
  }

  if (factors.neutral.length > 0) {
    parts.push(
      `Neutral condition factors: ${factors.neutral
        .map(factor => factor.statement)
        .join(' ')
      }`
    );
  }

  if (context.affliction === 'UNAVAILABLE') {
    parts.push(
      'Affliction was not assessed; no affliction-based challenge is inferred.'
    );
  }

  return parts.join(' ');
}

export function interpretCareerPlanetaryCondition(
  context: CareerPlanetaryConditionContext
): CareerPlanetaryConditionResult {
  const relevant = isCareerRelevant(context.relevance);

  if (!relevant) {
    return Object.freeze({
      planet: context.planet,
      relevance: context.relevance,
      condition: 'UNAVAILABLE',
      dignity: context.dignity,
      affliction: context.affliction,
      motion: context.motion,
      combustion: context.combustion,
      ...(context.combustionAssessment
        ? { combustionAssessment: context.combustionAssessment }
        : {}),
      positiveFactors: Object.freeze([]),
      negativeFactors: Object.freeze([]),
      relatedPlanets: Object.freeze([]),
      conditional: false,
      assessment: 'UNAVAILABLE',
      assessmentDetails: Object.freeze({
        status: 'UNAVAILABLE',
        missingFactors: Object.freeze([
          ...new Set(context.assessmentMissingFactors ?? [])
        ])
      }),
      ...(context.planetaryInfluenceTrace
        ? { planetaryInfluenceTrace: context.planetaryInfluenceTrace }
        : {}),
      nonConsumedInfluence: Object.freeze([...(context.nonConsumedInfluence ?? [])]),
      afflictionAssessed: context.affliction !== 'UNAVAILABLE',
      statement:
        `Planet ${context.planet} has no established Career relevance; ` +
        `Career condition is unavailable.`
    });
  }

  const factors = createConditionFactors(context);
  const resolvedAssessment = resolveConditionAssessment(context);
  const assessment = resolvedAssessment.status;
  const condition = resolveCondition(context, assessment, factors);

  const statement = createConditionStatement(
    context,
    condition,
    factors
  );

  return Object.freeze({
    planet: context.planet,
    relevance: context.relevance,
    condition,
    dignity: context.dignity,
    affliction: context.affliction,
    motion: context.motion,
    combustion: context.combustion,
    positiveFactors: factors.positive,
    negativeFactors: factors.negative,
    relatedPlanets: Object.freeze([]),
    conditional: condition === 'UNAVAILABLE' ||
      condition === 'INSUFFICIENT_DATA' ||
      context.affliction === 'UNAVAILABLE',
    assessment,
    assessmentDetails: Object.freeze({
      status: assessment,
      missingFactors: resolvedAssessment.missingFactors,
      ...(resolvedAssessment.partiallyResolvedFactors.length > 0
        ? { partiallyResolvedFactors: resolvedAssessment.partiallyResolvedFactors }
        : {})
    }),
    ...(context.planetaryInfluenceTrace
      ? { planetaryInfluenceTrace: context.planetaryInfluenceTrace }
      : {}),
    nonConsumedInfluence: Object.freeze([...(context.nonConsumedInfluence ?? [])]),
    afflictionAssessed: context.affliction !== 'UNAVAILABLE',
    statement
  });
}

export function interpretCareerPlanetaryConditionBatch(
  contexts: readonly CareerPlanetaryConditionContext[]
): readonly CareerPlanetaryConditionResult[] {
  return Object.freeze(
    contexts.map(interpretCareerPlanetaryCondition)
  );
}
