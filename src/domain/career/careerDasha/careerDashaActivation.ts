import type {
  CareerDashaActivationContext,
  CareerDashaActivation,
  CareerDashaActivationHierarchy,
  CareerDashaActivationLevel,
  CareerDashaActivationRole,
  CareerDashaActivationDirection,
  CareerDashaActivationStrength,
  CareerDashaActivationEffect,
  CareerDashaActivationEvidence,
  CareerDashaPlanetContext,
  CareerDashaTiming,
  CareerDashaEvidenceBasis,
  CareerDashaActivationDiagnosticCode
} from './careerDashaActivationTypes';
import { recordedCareerOccurrence } from './careerDashaEvidenceProvenance';
import { CAREER_EXPRESSION_RULES } from '../careerExpression/careerExpressionRules';
import type { CareerPlanetaryConditionAssessment } from '../careerPlanetaryCondition';

import {
  isCareerDashaRelevant,
  isCareerDashaConditionUsable,
  isCareerDashaConditionSupportive,
  hasEstablishedCareerPromise,
  doesPlanetActivateCareerPromise,
  doesPlanetChallengeCareerPromise,
  resolveConditionAssessmentMetadata,
  resolveCareerDashaActivationEligibility,
  resolveCareerDashaEffect,
  resolveCareerDashaStrength,
  resolveCareerDashaPlanetDirection,
  hasCandidateOnlyExpressionProvenance,
  createCanonicalEvidenceKey
} from './careerDashaActivationRules';

import {
  resolveDashaHierarchy,
  type DashaTimingEvidence
} from '../../reasoning/dashaHierarchy';

import type {
  TimingActivationEffect
} from '../../reasoning/reasoningTypes';

function toTimingActivationEffect(
  effect: CareerDashaActivationEffect
): TimingActivationEffect {
  // CareerDashaActivationEffect and TimingActivationEffect are semantically identical
  // This conversion is type-safe since both unions have the exact same values
  return effect as TimingActivationEffect;
}

function toCareerDashaActivationEffect(
  effect: TimingActivationEffect | null
): CareerDashaActivationEffect | null {
  if (effect === null) {
    return null;
  }
  // TimingActivationEffect and CareerDashaActivationEffect are semantically identical
  // This conversion is type-safe since both unions have the exact same values
  return effect as CareerDashaActivationEffect;
}

interface CareerDashaLevelDiagnosticCapture {
  level: CareerDashaActivationLevel;
  planet?: CareerDashaTiming['planet'];
  contextResolved: boolean;
  relevance?: CareerDashaPlanetContext['relevance'];
  condition?: CareerDashaPlanetContext['condition'];
  conditionAssessment?: CareerDashaPlanetContext['conditionAssessment'];
  afflictionAssessed?: boolean;
  expressionAnalysisStatus?: CareerDashaPlanetContext['expressionAnalysisStatus'];
  expressionCount?: number;
  expressionEvidenceCount?: number;
  evidenceBasis?: CareerDashaEvidenceBasis;
  activationEligibility?: CareerDashaActivation['activationEligibility'];
  diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  hasCareerPromise?: boolean;
  planetActivates?: boolean;
  planetChallenges?: boolean;
  isRelevant?: boolean;
}

export function resolveCareerDashaActivation(
  context: CareerDashaActivationContext
): CareerDashaActivationHierarchy {
  const { mdTiming, adTiming, pdTiming } = context;
  const mdContext = mdTiming.planet ? findPlanetContext(context, mdTiming.planet) : undefined;
  const adContext = adTiming.planet ? findPlanetContext(context, adTiming.planet) : undefined;
  const pdContext = pdTiming.planet ? findPlanetContext(context, pdTiming.planet) : undefined;
  const mdDiagnostic: CareerDashaLevelDiagnosticCapture = {
    level: 'MD', planet: mdTiming.planet, contextResolved: mdContext !== undefined
  };
  const adDiagnostic: CareerDashaLevelDiagnosticCapture = {
    level: 'AD', planet: adTiming.planet, contextResolved: adContext !== undefined
  };
  const pdDiagnostic: CareerDashaLevelDiagnosticCapture = {
    level: 'PD', planet: pdTiming.planet, contextResolved: pdContext !== undefined
  };

  const md = resolveLevel(context, 'MD', 'PRIMARY_DRIVER', mdTiming, mdContext, mdDiagnostic);
  const ad = resolveLevel(context, 'AD', 'MODIFIER', adTiming, adContext, adDiagnostic);
  const pd = resolveLevel(context, 'PD', 'REFINEMENT', pdTiming, pdContext, pdDiagnostic);

  const diagnosticTrace = Object.freeze({
    structuralPrimarySupport: context.structuralPrimarySupport,
    expressionTrace: context.expressionTrace,
    planetContextResolution: Object.freeze([
      Object.freeze({ level: 'MD' as const, planet: mdTiming.planet, resolved: mdContext !== undefined }),
      Object.freeze({ level: 'AD' as const, planet: adTiming.planet, resolved: adContext !== undefined }),
      Object.freeze({ level: 'PD' as const, planet: pdTiming.planet, resolved: pdContext !== undefined })
    ]),
    levels: Object.freeze([
      Object.freeze({ ...mdDiagnostic, direction: md.direction, effect: md.effect }),
      Object.freeze({ ...adDiagnostic, direction: ad.direction, effect: ad.effect }),
      Object.freeze({ ...pdDiagnostic, direction: pd.direction, effect: pd.effect })
    ])
  });

  return resolveCareerDashaHierarchy(
    md,
    ad,
    pd,
    diagnosticTrace,
    context.relationshipAssessment,
    context.linkageAssessments,
    context.linkageConvergence
  );
}

function resolveLevel(
  context: CareerDashaActivationContext,
  level: CareerDashaActivationLevel,
  role: CareerDashaActivationRole,
  timing: CareerDashaTiming,
  planetContext?: CareerDashaPlanetContext,
  diagnostic?: CareerDashaLevelDiagnosticCapture
): CareerDashaActivation {
  const { structuralDirection, structuralPrimarySupport } = context;

  const actualPlanetContext = planetContext ?? (timing.planet ? findPlanetContext(context, timing.planet) : undefined);

  if (!actualPlanetContext) {
    const diagnostics = Object.freeze([
      'C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE' as const
    ]);
    if (diagnostic) {
      diagnostic.conditionAssessment = 'UNAVAILABLE';
      diagnostic.afflictionAssessed = false;
      diagnostic.expressionAnalysisStatus = 'UNAVAILABLE';
      diagnostic.expressionCount = 0;
      diagnostic.expressionEvidenceCount = 0;
      diagnostic.evidenceBasis = 'UNAVAILABLE';
      diagnostic.diagnostics = diagnostics;
    }

    return Object.freeze({
      level,
      ...(timing.periodId !== undefined ? { periodId: timing.periodId } : {}),
      ...(level !== 'MD' && timing.parentPeriodId !== undefined
        ? { parentPeriodId: timing.parentPeriodId }
        : {}),
      planet: timing.planet,
      role,
      effect: 'INSUFFICIENT_DATA',
      direction: 'UNAVAILABLE',
      strength: 'UNDETERMINED',
      conditionAssessment: 'UNAVAILABLE',
      afflictionAssessed: false,
      expressionEvidenceCount: 0,
      evidenceBasis: 'UNAVAILABLE',
      expressionAnalysisStatus: 'UNAVAILABLE',
      activationEligibility: 'NONE',
      diagnostics,
      evidence: Object.freeze([]),
      statement: timing.planet ? `Planet ${timing.planet} has insufficient context for ${level} activation.` : `No planet specified for ${level} activation.`,
      start: timing.start,
      end: timing.end,
      active: false,
      activatedPromiseEvidenceIds: Object.freeze([]),
      challengedPromiseEvidenceIds: Object.freeze([]),
      expressionEvidenceIds: Object.freeze([])
    });
  }

  const hasCareerPromise = hasEstablishedCareerPromise(structuralDirection, structuralPrimarySupport);
  const planetActivates = doesPlanetActivateCareerPromise(actualPlanetContext, structuralDirection);
  const planetChallenges = doesPlanetChallengeCareerPromise(actualPlanetContext);
  const isRelevant = isCareerDashaRelevant(actualPlanetContext.relevance);
  const conditionMetadata = resolveConditionAssessmentMetadata(actualPlanetContext);
  const { conditionAssessment, afflictionAssessed } = conditionMetadata;
  const expressionEvidenceCount = new Set(
    actualPlanetContext.expressions.flatMap(expression => expression.evidence.map(item => item.id))
  ).size;
  const evidenceBasis: CareerDashaEvidenceBasis = expressionEvidenceCount > 0
    ? 'CONDITION_RELEVANCE_AND_C8_EXPRESSION'
    : 'CONDITION_AND_RELEVANCE';
  const effect = resolveCareerDashaEffect(
    hasCareerPromise,
    planetActivates,
    planetChallenges,
    actualPlanetContext.expressions,
    isRelevant
  );

  const direction = resolveCareerDashaPlanetDirection(actualPlanetContext);

  const strength = resolveCareerDashaStrength(
    actualPlanetContext.condition,
    direction
  );

  // CW-05D: eligibility marker on the result object. The effect vocabulary is
  // unchanged — CONDITIONAL_ASPECT records that a SUPPORTING planet activated
  // through the qualified career-house aspect fallback.
  const activationEligibility = resolveCareerDashaActivationEligibility(
    actualPlanetContext,
    direction,
    effect
  );

  const upstreamEvidenceIds = extractUpstreamEvidenceIds(actualPlanetContext);
  // evidenceBasis is derived from expressionEvidenceCount above, so this expression-ID check is defensive.
  const hasRequiredUpstreamEvidenceIds =
    upstreamEvidenceIds.relevanceEvidenceIds.length > 0 &&
    upstreamEvidenceIds.conditionEvidenceIds.length > 0 &&
    (evidenceBasis !== 'CONDITION_RELEVANCE_AND_C8_EXPRESSION' ||
      upstreamEvidenceIds.expressionEvidenceIds.length > 0);

  const diagnostics: readonly CareerDashaActivationDiagnosticCode[] = Object.freeze([
    ...(hasCandidateOnlyExpressionProvenance(actualPlanetContext)
      ? ['C9_EXPRESSION_CANDIDATE_ONLY' as const]
      : []),
    ...(conditionAssessment === 'PARTIAL' && (effect === 'ACTIVATES' || effect === 'CHALLENGES')
      ? ['C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT' as const]
      : []),
    ...(actualPlanetContext.relevance === 'PRIMARY' &&
        (actualPlanetContext.condition === 'STRONG' || actualPlanetContext.condition === 'MODERATE') &&
        actualPlanetContext.expressions.length === 0 &&
        actualPlanetContext.expressionAnalysisStatus !== 'EXECUTED'
      ? ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE' as const]
      : []),
    ...(activationEligibility === 'CONDITIONAL_ASPECT' &&
        (effect === 'ACTIVATES' || effect === 'PARTIALLY_ACTIVATES')
      ? ['C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK' as const]
      : []),
    ...(!hasRequiredUpstreamEvidenceIds
      ? ['C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE' as const]
      : [])
  ]);
  if (diagnostic) {
    diagnostic.relevance = actualPlanetContext.relevance;
    diagnostic.condition = actualPlanetContext.condition;
    diagnostic.conditionAssessment = conditionMetadata.conditionAssessment;
    diagnostic.afflictionAssessed = conditionMetadata.afflictionAssessed;
    diagnostic.expressionAnalysisStatus = actualPlanetContext.expressionAnalysisStatus;
    diagnostic.expressionCount = actualPlanetContext.expressions.length;
    diagnostic.expressionEvidenceCount = expressionEvidenceCount;
    diagnostic.evidenceBasis = evidenceBasis;
    diagnostic.activationEligibility = activationEligibility;
    diagnostic.diagnostics = diagnostics;
    diagnostic.hasCareerPromise = hasCareerPromise;
    diagnostic.planetActivates = planetActivates;
    diagnostic.planetChallenges = planetChallenges;
    diagnostic.isRelevant = isRelevant;
  }

  const evidence = buildActivationEvidence(
    context,
    actualPlanetContext,
    level,
    role,
    effect,
    direction,
    strength,
    conditionAssessment,
    afflictionAssessed,
    upstreamEvidenceIds
  );

  const statement = buildActivationStatement(
    level,
    actualPlanetContext.planet,
    role,
    effect,
    direction,
    strength,
    evidence,
    !afflictionAssessed
  );

  // Determine active status and collect evidence IDs from consumed sources
  const active = effect !== 'INSUFFICIENT_DATA' && effect !== 'UNKNOWN';
  // Only populate activatedPromiseEvidenceIds when there's an established career promise
  const activatedPromiseEvidenceIds = (hasCareerPromise && planetActivates)
    ? extractActivatedPromiseEvidenceIds(evidence)
    : Object.freeze([]);
  const challengedPromiseEvidenceIds = planetChallenges
    ? extractChallengedPromiseEvidenceIds(evidence)
    : Object.freeze([]);
  const expressionEvidenceIds = extractExpressionEvidenceIds(evidence);

  return Object.freeze({
    level,
    ...(timing.periodId !== undefined ? { periodId: timing.periodId } : {}),
    ...(level !== 'MD' && timing.parentPeriodId !== undefined
      ? { parentPeriodId: timing.parentPeriodId }
      : {}),
    planet: actualPlanetContext.planet,
    role,
    effect,
    direction,
    strength,
    conditionAssessment,
    afflictionAssessed,
    expressionEvidenceCount,
    evidenceBasis,
    expressionAnalysisStatus: actualPlanetContext.expressionAnalysisStatus,
    activationEligibility,
    diagnostics,
    ...(actualPlanetContext.expressionQualificationStatuses !== undefined
      ? {
          expressionQualificationStatuses:
            actualPlanetContext.expressionQualificationStatuses
        }
      : {}),
    evidence,
    statement,
    start: timing.start,
    end: timing.end,
    active,
    activatedPromiseEvidenceIds,
    challengedPromiseEvidenceIds,
    expressionEvidenceIds
  });
}

function findPlanetContext(
  context: CareerDashaActivationContext,
  planet: string
): CareerDashaPlanetContext | undefined {
  return context.planetContexts.find(pc => pc.planet === planet);
}

/**
 * Extracts activated promise evidence IDs from the evidence array.
 * Returns IDs from evidence with role 'PLANETARY_RELEVANCE' or 'PLANETARY_CONDITION'
 * that indicate promise activation.
 */
function extractActivatedPromiseEvidenceIds(
  evidence: readonly CareerDashaActivationEvidence[]
): readonly string[] {
  const ids = evidence
    .filter(e => e.role === 'PLANETARY_RELEVANCE' || e.role === 'PLANETARY_CONDITION')
    .map(e => e.id);
  return Object.freeze(Array.from(new Set(ids)).sort());
}

/**
 * Extracts challenged promise evidence IDs from the evidence array.
 * Returns IDs from evidence with role 'PLANETARY_CONDITION' that indicate challenge.
 */
function extractChallengedPromiseEvidenceIds(
  evidence: readonly CareerDashaActivationEvidence[]
): readonly string[] {
  const ids = evidence
    .filter(e => e.role === 'PLANETARY_CONDITION' && e.direction === 'CHALLENGE')
    .map(e => e.id);
  return Object.freeze(Array.from(new Set(ids)).sort());
}

/**
 * Extracts expression evidence IDs from the evidence array.
 * Returns IDs from evidence with role 'EXPRESSION'.
 */
interface UpstreamEvidenceIds {
  relevanceEvidenceIds: readonly string[];
  conditionEvidenceIds: readonly string[];
  expressionEvidenceIds: readonly string[];
  mechanismSourceEvidenceIds: readonly string[];
}

function extractUpstreamEvidenceIds(
  planetContext: CareerDashaPlanetContext
): UpstreamEvidenceIds {
  return Object.freeze({
    relevanceEvidenceIds: Object.freeze([
      ...new Set((planetContext.relevanceEvidenceIds ?? []).filter(recordedCareerOccurrence))
    ].sort()),
    conditionEvidenceIds: Object.freeze([
      ...new Set((planetContext.conditionEvidenceIds ?? []).filter(recordedCareerOccurrence))
    ].sort()),
    expressionEvidenceIds: Object.freeze(
      Array.from(new Set(
        planetContext.expressions.flatMap(expr => expr.evidence.filter(e => e.planets.includes(planetContext.planet) && recordedCareerOccurrence(e.id)).map(e => e.id))
      )).sort()
    ),
    mechanismSourceEvidenceIds: Object.freeze([
      ...new Set((planetContext.mechanismSourceEvidenceIds ?? []).filter(recordedCareerOccurrence))
    ].sort())
  });
}

function extractExpressionEvidenceIds(
  evidence: readonly CareerDashaActivationEvidence[]
): readonly string[] {
  const ids = evidence
    .filter(e => e.role === 'EXPRESSION')
    .map(e => e.id);
  return Object.freeze(Array.from(new Set(ids)).sort());
}

function buildActivationEvidence(
  context: CareerDashaActivationContext,
  planetContext: CareerDashaPlanetContext,
  level: CareerDashaActivationLevel,
  role: CareerDashaActivationRole,
  effect: CareerDashaActivationEffect,
  direction: CareerDashaActivationDirection,
  strength: CareerDashaActivationStrength,
  conditionAssessment: CareerPlanetaryConditionAssessment,
  afflictionAssessed: boolean,
  upstreamEvidenceIds: UpstreamEvidenceIds
): readonly CareerDashaActivationEvidence[] {
  const evidence: CareerDashaActivationEvidence[] = [];
  const seenKeys = new Set<string>();

  const relevanceEvidenceIds = upstreamEvidenceIds.relevanceEvidenceIds;
  const conditionEvidenceIds = upstreamEvidenceIds.conditionEvidenceIds;
  const mechanismSourceEvidenceIds = upstreamEvidenceIds.mechanismSourceEvidenceIds;
  const sortedExpressionEvidenceIds = upstreamEvidenceIds.expressionEvidenceIds;
  // Opaque caller-supplied mechanism rule keys have no approved source mapping.
  const mechanismRuleIds = Object.freeze([]);

  // Related planet IDs from planet context (relatedPlanets as string representations)
  const relatedPlanetIds = Object.freeze(
    planetContext.relatedPlanets.map(p => p).sort()
  );

  const structuralKey = createCanonicalEvidenceKey(level, planetContext.planet, role, direction, 'STRUCTURAL');
  if (!seenKeys.has(structuralKey)) {
    // Preserve MIXED (and NEUTRAL/UNAVAILABLE) from context.structuralDirection
    // Use explicit mapping instead of ternary to preserve all direction values
    let structuralDirection: CareerDashaActivationDirection;
    switch (context.structuralDirection) {
      case 'SUPPORT':
        structuralDirection = 'SUPPORT';
        break;
      case 'CHALLENGE':
        structuralDirection = 'CHALLENGE';
        break;
      case 'MIXED':
        structuralDirection = 'MIXED';
        break;
      case 'NEUTRAL':
        structuralDirection = 'NEUTRAL';
        break;
      case 'UNAVAILABLE':
        structuralDirection = 'UNAVAILABLE';
        break;
      default:
        structuralDirection = 'NEUTRAL';
    }

    evidence.push(Object.freeze({
      id: structuralKey,
      role: 'STRUCTURAL',
      statement: `Structural direction: ${context.structuralDirection}, strength: ${context.structuralStrength}, primary support: ${context.structuralPrimarySupport}.`,
      direction: structuralDirection,
      level,
      relatedPlanetIds,
      relevanceEvidenceIds,
      conditionEvidenceIds,
      expressionEvidenceIds: Object.freeze([]),
      activationRuleIds: Object.freeze([]),
      sourceIds: Object.freeze([])
    }));
    seenKeys.add(structuralKey);
  }

  const relevanceKey = createCanonicalEvidenceKey(level, planetContext.planet, role, direction, `RELEVANCE:${planetContext.relevance}`);
  if (!seenKeys.has(relevanceKey)) {
    evidence.push(Object.freeze({
      id: relevanceKey,
      role: 'PLANETARY_RELEVANCE',
      statement: `Planet ${planetContext.planet} has ${planetContext.relevance.toLowerCase()} career relevance with roles: ${planetContext.roles.join(', ')}.`,
      planet: planetContext.planet,
      level,
      relatedPlanetIds,
      relevanceEvidenceIds,
      conditionEvidenceIds,
      expressionEvidenceIds: Object.freeze([]),
      activationRuleIds: Object.freeze([]),
      sourceIds: relevanceEvidenceIds
    }));
    seenKeys.add(relevanceKey);
  }

  const conditionKey = createCanonicalEvidenceKey(level, planetContext.planet, role, direction, `CONDITION:${planetContext.condition}`);
  if (!seenKeys.has(conditionKey)) {
    // Set direction to CHALLENGE when planet challenges career promise, otherwise SUPPORT for supportive conditions
    const conditionDirection = doesPlanetChallengeCareerPromise(planetContext)
      ? 'CHALLENGE'
      : isCareerDashaConditionSupportive(planetContext.condition)
        ? 'SUPPORT'
        : 'NEUTRAL';

    evidence.push(Object.freeze({
      id: conditionKey,
      role: 'PLANETARY_CONDITION',
      statement: `Planet ${planetContext.planet} has ${planetContext.condition.toLowerCase()} condition (${
        conditionAssessment === 'FULL' ? 'fully assessed' :
          conditionAssessment === 'PARTIAL' ? 'partially assessed' : 'not assessed'
      }${afflictionAssessed ? '' : '; affliction not evaluated'}).`,
      planet: planetContext.planet,
      direction: conditionDirection,
      level,
      relatedPlanetIds,
      relevanceEvidenceIds,
      conditionEvidenceIds,
      expressionEvidenceIds: Object.freeze([]),
      activationRuleIds: Object.freeze([]),
      sourceIds: conditionEvidenceIds
    }));
    seenKeys.add(conditionKey);
  }

  for (const expression of planetContext.expressions) {
    const exprKey = createCanonicalEvidenceKey(level, planetContext.planet, role, direction, `EXPRESSION:${expression.mode}:${expression.direction}`);
    if (!seenKeys.has(exprKey)) {
      // Keep the existing row grouping and finding, but preserve every actual
      // occurrence/rule reference represented by that row.
      const members = planetContext.expressions.filter(item =>
        item.mode === expression.mode && item.direction === expression.direction);
      const idsFor = (item: typeof expression) => item.evidence.filter(e =>
        e.planets.includes(planetContext.planet) && recordedCareerOccurrence(e.id)).map(e => e.id);
      const exprEvidenceIds = Object.freeze([...new Set(members.flatMap(idsFor))].sort());
      const expressionRules = Object.freeze([...new Set(members.flatMap(member => {
        const provenance = member.sourceMechanismProvenance;
        const memberIds = idsFor(member);
        return (provenance?.evidence ?? []).flatMap(item => {
          if (!provenance || !memberIds.includes(item.evidenceId) ||
              provenance.candidateId !== member.expressionId ||
              provenance.evidence.filter(row => row.evidenceId === item.evidenceId).length !== 1) return [];
          const mechanism = provenance.mechanisms.filter(row => row.candidateId === item.sourceMechanismId);
          if (mechanism.length !== 1 || !mechanism[0].mechanismType) return [];
          return CAREER_EXPRESSION_RULES.some(rule => rule.ruleId === item.ruleId &&
            rule.mechanismTypes.some(type => type === mechanism[0].mechanismType))
            ? [item.ruleId] : [];
        });
      }))].sort());
      evidence.push(Object.freeze({
        id: exprKey,
        role: 'EXPRESSION',
        statement: `${expression.mode} expression with ${expression.direction.toLowerCase()} direction and ${expression.strength.toLowerCase()} strength.`,
        planet: planetContext.planet,
        direction: expression.direction === 'SUPPORTED' ? 'SUPPORT' : expression.direction === 'CONDITIONAL' ? 'NEUTRAL' : 'UNAVAILABLE',
        level,
        relatedPlanetIds,
        relevanceEvidenceIds,
        conditionEvidenceIds,
        expressionEvidenceIds: exprEvidenceIds,
        activationRuleIds: expressionRules,
        sourceIds: exprEvidenceIds
      }));
      seenKeys.add(exprKey);
    }
  }

  const timingKey = createCanonicalEvidenceKey(level, planetContext.planet, role, direction, 'TIMING');
  if (!seenKeys.has(timingKey)) {
    evidence.push(Object.freeze({
      id: timingKey,
      role: 'TIMING',
      statement: `${level} period role: ${role}.`,
      level,
      relatedPlanetIds,
      relevanceEvidenceIds,
      conditionEvidenceIds,
      expressionEvidenceIds: Object.freeze([]),
      activationRuleIds: Object.freeze([]),
      sourceIds: Object.freeze([])
    }));
    seenKeys.add(timingKey);
  }

  // Add activation-summary evidence row with effect, direction, and strength
  const activationKey = createCanonicalEvidenceKey(level, planetContext.planet, role, direction, `ACTIVATION:${effect}`);
  if (!seenKeys.has(activationKey)) {
    evidence.push(Object.freeze({
      id: activationKey,
      role: 'ACTIVATION',
      statement: `Activation effect: ${effect}, direction: ${direction}, strength: ${strength}.`,
      direction,
      strength,
      level,
      relatedPlanetIds,
      relevanceEvidenceIds,
      conditionEvidenceIds,
      expressionEvidenceIds: sortedExpressionEvidenceIds,
      ...(mechanismSourceEvidenceIds.length > 0
        ? { mechanismSourceEvidenceIds }
        : {}),
      activationRuleIds: mechanismRuleIds,
      sourceIds: Object.freeze([
        ...new Set([
          ...relevanceEvidenceIds,
          ...conditionEvidenceIds,
          ...sortedExpressionEvidenceIds,
          ...mechanismSourceEvidenceIds
        ])
      ].sort())
    }));
    seenKeys.add(activationKey);
  }

  return Object.freeze(evidence);
}

function buildActivationStatement(
  level: CareerDashaActivationLevel,
  planet: string | undefined,
  role: CareerDashaActivationRole,
  effect: CareerDashaActivationEffect,
  direction: CareerDashaActivationDirection,
  strength: CareerDashaActivationStrength,
  evidence: readonly CareerDashaActivationEvidence[],
  afflictionUnassessed: boolean
): string {
  const parts = [
    `${level} period for planet ${planet ?? 'none'}.`,
    `Role: ${role}.`,
    `Effect: ${effect}.`,
    `Direction: ${direction}.`,
    `Strength: ${strength}.`,
    `Evidence count: ${evidence.length}.`
  ];

  if (afflictionUnassessed) {
    parts.push('Affliction was not assessed; no affliction-based challenge is inferred.');
  }

  return parts.join(' ');
}

function resolveCareerDashaHierarchy(
  md: CareerDashaActivation,
  ad: CareerDashaActivation,
  pd: CareerDashaActivation,
  diagnosticTrace: CareerDashaActivationHierarchy['diagnosticTrace'],
  relationshipAssessment: CareerDashaActivationContext['relationshipAssessment'],
  linkageAssessments: CareerDashaActivationContext['linkageAssessments'],
  linkageConvergence: CareerDashaActivationContext['linkageConvergence']
): CareerDashaActivationHierarchy {
  // Build DashaTimingEvidence for each level
  const mdEvidence: DashaTimingEvidence = Object.freeze({
    level: 'MD',
    planet: md.planet,
    effect: toTimingActivationEffect(md.effect),
    evidenceIds: md.evidence.map(e => e.id),
    confidence: 1
  });

  const adEvidence: DashaTimingEvidence = Object.freeze({
    level: 'AD',
    planet: ad.planet,
    effect: toTimingActivationEffect(ad.effect),
    evidenceIds: ad.evidence.map(e => e.id),
    confidence: 1
  });

  const pdEvidence: DashaTimingEvidence = Object.freeze({
    level: 'PD',
    planet: pd.planet,
    effect: toTimingActivationEffect(pd.effect),
    evidenceIds: pd.evidence.map(e => e.id),
    confidence: 1
  });

  // Delegate to canonical hierarchy resolver
  const hierarchyResult = resolveDashaHierarchy(
    mdEvidence,
    adEvidence,
    pdEvidence,
    relationshipAssessment
  );

  // Derive overallDirection and overallStrength from finalEffect + dominantLevel
  const overallDirection = deriveOverallDirection(hierarchyResult.finalEffect);
  const overallStrength = deriveOverallStrength(hierarchyResult.dominantLevel, md, ad, pd);

  const statement = hierarchyResult.finalEffect === null
    ? `Career Dasha hierarchy is ${hierarchyResult.resolutionStatus}; MD, AD, PD, and relationship evidence are preserved.`
    : buildHierarchyStatement(
      md,
      ad,
      pd,
      hierarchyResult.finalEffect,
      overallDirection,
      overallStrength,
      hierarchyResult.dominantLevel
    );
  const activations = [md, ad, pd];
  const conditionAssessment: CareerPlanetaryConditionAssessment = activations.some(item => item.conditionAssessment === 'PARTIAL')
    ? 'PARTIAL'
    : activations.some(item => item.conditionAssessment === 'FULL')
      ? 'FULL'
      : 'UNAVAILABLE';
  const diagnostics = Object.freeze(Array.from(new Set(activations.flatMap(item => item.diagnostics ?? []))));

  return Object.freeze({
    md,
    ad,
    pd,
    overallEffect: toCareerDashaActivationEffect(hierarchyResult.finalEffect),
    overallDirection,
    overallStrength,
    conditionAssessment,
    diagnostics,
    dominantLevel: hierarchyResult.dominantLevel,
    governingLevel: hierarchyResult.governingLevel,
    resolutionStatus: hierarchyResult.resolutionStatus,
    relationshipAssessment: hierarchyResult.relationshipAssessment,
    concurrentChallenge: hierarchyResult.concurrentChallenge,
    subordinateRefinements: hierarchyResult.subordinateRefinements,
    diagnosticCodes: hierarchyResult.diagnosticCodes,
    rationale: hierarchyResult.rationale,
    ...(linkageAssessments ? { linkageAssessments } : {}),
    ...(linkageConvergence ? { linkageConvergence } : {}),
    statement,
    diagnosticTrace
  });
}

function deriveOverallDirection(
  finalEffect: TimingActivationEffect | null
): CareerDashaActivationDirection {
  if (finalEffect === null) {
    // Compatibility display state only. The canonical completeness/result state
    // is resolutionStatus, which remains distinct on the hierarchy.
    return 'UNAVAILABLE';
  }
  // Derive direction deterministically from finalEffect
  // The effect hierarchy is the single source of truth
  if (finalEffect === 'ACTIVATES') {
    return 'SUPPORT';
  }
  if (finalEffect === 'CHALLENGES') {
    return 'CHALLENGE';
  }
  if (finalEffect === 'PARTIALLY_ACTIVATES') {
    return 'MIXED';
  }
  if (finalEffect === 'DOES_NOT_ACTIVATE' || finalEffect === 'UNKNOWN' || finalEffect === 'INSUFFICIENT_DATA') {
    return 'NEUTRAL';
  }
  return 'UNAVAILABLE';
}

function deriveOverallStrength(
  dominantLevel: 'MD' | 'AD' | 'PD' | 'NONE',
  md: CareerDashaActivation,
  ad: CareerDashaActivation,
  pd: CareerDashaActivation
): CareerDashaActivationStrength {
  // Take strength from the dominant level
  if (dominantLevel === 'MD') {
    return md.strength;
  }
  if (dominantLevel === 'AD') {
    return ad.strength;
  }
  if (dominantLevel === 'PD') {
    return pd.strength;
  }
  return 'UNDETERMINED';
}

function buildHierarchyStatement(
  md: CareerDashaActivation,
  ad: CareerDashaActivation,
  pd: CareerDashaActivation,
  finalEffect: TimingActivationEffect,
  overallDirection: CareerDashaActivationDirection,
  overallStrength: CareerDashaActivationStrength,
  dominantLevel: 'MD' | 'AD' | 'PD' | 'NONE'
): string {
  const parts = [
    `Career Dasha activation hierarchy.`,
    `MD: ${md.planet ?? 'none'} (${md.effect}, ${md.direction}, ${md.strength}).`,
    `AD: ${ad.planet ?? 'none'} (${ad.effect}, ${ad.direction}, ${ad.strength}).`,
    `PD: ${pd.planet ?? 'none'} (${pd.effect}, ${pd.direction}, ${pd.strength}).`,
    `Overall effect: ${finalEffect}.`,
    `Overall direction: ${overallDirection}.`,
    `Overall strength: ${overallStrength}.`,
    `Dominant level: ${dominantLevel}.`
  ];

  return parts.join(' ');
}
