import type {
  DomainEvidence,
  DomainManifestation,
  DomainConflict,
  ManifestationMode
} from '../interpretation';
import type { Horoscope } from '../../types';
import {
  createDomainManifestation,
  resolveManifestationStatus
} from '../interpretation/ManifestationMode';

import {
  classifyReasoningEvidence,
  summarizeLayers
} from '../reasoning/reasoningHierarchy';
import {
  resolveNatalPromise
} from '../reasoning/reasoningConclusion';
import {
  deduplicateReasoningEvidence,
  canonicalToWeighted
} from '../reasoning/deduplicateEvidence';
import {
  resolveDashaHierarchy,
  type DashaTimingEvidence
} from '../reasoning/dashaHierarchy';
import {
  assessDashaLordRelationship,
  type DashaLordRelationshipAssessment
} from '../reasoning/dashaRelationshipAssessment';
import {
  resolveReasoningConflicts,
  resolveFinalDomainStrength,
  resolveGradedCurrentPressure
} from '../reasoning/reasoningConflictResolver';
import { buildReasoningTrace } from '../reasoning/reasoningTrace';
import type {
  DomainStrength,
  HierarchicalDomainResult,
  ReasoningDirection,
  ReasoningTrace,
  TimingActivationEffect as ReasoningTimingActivationEffect,
  TimingHierarchyResult
} from '../reasoning/reasoningTypes';

import { WEALTH_DIMENSION_RULES } from './wealthReasoningRules';
import { calculateManifestationConfidence } from './wealthManifestations';
import type { WealthManifestationMode } from './wealthTypes';
import type {
  WealthDashaPeriodLevel,
  WealthPerPlanetDashaAssessment
} from './wealthDasha';

export interface WealthDashaHierarchyInputs {
  readonly perPlanetDashaAssessments: readonly WealthPerPlanetDashaAssessment[];
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
}

export interface WealthDimensionReasoningResult {
  readonly dimension: WealthManifestationMode;
  readonly natalDirection: ReasoningDirection;
  readonly natalStrength: DomainStrength;
  readonly timingEffect: ReasoningTimingActivationEffect | null;
  readonly evidenceIds: readonly string[];
  readonly dashaHierarchy: TimingHierarchyResult;
  readonly diagnostics: readonly string[];
}

export interface WealthReasoningResult extends HierarchicalDomainResult {
  readonly reasoningTrace: ReasoningTrace;
  readonly manifestations: readonly DomainManifestation[];
  readonly conflicts: readonly DomainConflict[];
  readonly timingHierarchy: TimingHierarchyResult;
  readonly perPlanetDashaAssessments?: readonly WealthPerPlanetDashaAssessment[];
  readonly dimensionResults: Readonly<Record<WealthManifestationMode, WealthDimensionReasoningResult>>;
  readonly currentActivation: 'STRONG' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_DATA';
  readonly currentPressure: 'NONE' | 'LOW' | 'MODERATE' | 'HIGH' | 'STRONG';
}

function getUniqueAssessmentForLevel(
  assessments: readonly WealthPerPlanetDashaAssessment[],
  level: WealthDashaPeriodLevel
): WealthPerPlanetDashaAssessment | undefined {
  const matches = assessments.filter(assessment => assessment.period.level === level);
  return matches.length === 1 ? matches[0] : undefined;
}

function getPlanetForLevel(
  assessments: readonly WealthPerPlanetDashaAssessment[],
  level: WealthDashaPeriodLevel
): string | undefined {
  const assessment = getUniqueAssessmentForLevel(assessments, level);
  return assessment ? String(assessment.period.planet) : undefined;
}

export function assessWealthDashaLordRelationship(
  horoscope: Horoscope,
  assessments: readonly WealthPerPlanetDashaAssessment[]
): DashaLordRelationshipAssessment | undefined {
  const md = getUniqueAssessmentForLevel(assessments, 'MAHADASHA');
  const ad = getUniqueAssessmentForLevel(assessments, 'ANTARDASHA');
  if (!md || !ad) return undefined;

  const mdFact = horoscope.planetFacts?.[md.period.planet];
  const adFact = horoscope.planetFacts?.[ad.period.planet];
  const mdLordHouse = mdFact?.house;
  const adLordHouse = adFact?.house;
  const hasAnyPosition = mdLordHouse !== undefined || adLordHouse !== undefined;
  const hasBothPositions = mdLordHouse !== undefined && adLordHouse !== undefined;

  return assessDashaLordRelationship({
    mdPlanet: String(md.period.planet),
    adPlanet: String(ad.period.planet),
    ...(mdLordHouse !== undefined ? { mdLordHouse } : {}),
    ...(adLordHouse !== undefined ? { adLordHouse } : {}),
    positionCompleteness: hasBothPositions
      ? 'COMPLETE'
      : hasAnyPosition
        ? 'PARTIAL'
        : 'UNAVAILABLE',
    sourceEvidenceIds: []
  });
}

function makePerPlanetTimingEvidence(
  dimension: WealthManifestationMode,
  level: WealthDashaPeriodLevel,
  assessments: readonly WealthPerPlanetDashaAssessment[]
): { readonly evidence: DashaTimingEvidence; readonly diagnostics: readonly string[] } {
  const matches = assessments.filter(assessment => assessment.period.level === level);
  if (matches.length !== 1) {
    return Object.freeze({
      evidence: Object.freeze({
        level: level === 'MAHADASHA' ? 'MD' : level === 'ANTARDASHA' ? 'AD' : 'PD',
        effect: 'INSUFFICIENT_DATA',
        evidenceIds: []
      }),
      diagnostics: Object.freeze([
        matches.length === 0
          ? `WEALTH_DASHA_${level}_ASSESSMENT_UNAVAILABLE`
          : `WEALTH_DASHA_${level}_ASSESSMENT_DUPLICATE`
      ])
    });
  }

  const assessment = matches[0];
  const dimensionAssessment = assessment.dimensions[dimension];
  const evidenceIds = dimensionAssessment.evidence.flatMap(item =>
    item.sourceEvidenceId !== undefined ? [item.sourceEvidenceId] : []
  );
  return Object.freeze({
    evidence: Object.freeze({
      level: level === 'MAHADASHA' ? 'MD' : level === 'ANTARDASHA' ? 'AD' : 'PD',
      planet: String(assessment.period.planet),
      effect: dimensionAssessment.activationEffect ?? 'INSUFFICIENT_DATA',
      evidenceIds: Object.freeze(evidenceIds)
    }),
    diagnostics: Object.freeze([])
  });
}

export function evaluateWealthDimension(
  dimension: WealthManifestationMode,
  allEvidence: readonly DomainEvidence[],
  dashaTimings?: {
    readonly md?: DashaTimingEvidence;
    readonly ad?: DashaTimingEvidence;
    readonly pd?: DashaTimingEvidence;
  },
  dashaHierarchyInputs?: WealthDashaHierarchyInputs
): WealthDimensionReasoningResult {
  const rules = new Set(WEALTH_DIMENSION_RULES[dimension] || []);

  const dimEvidence = allEvidence.filter((item) => {
    if (item.dimension === dimension) return true;
    if (item.ruleId) {
      const baseRule = item.ruleId.split(':')[0];
      if (rules.has(item.ruleId) || rules.has(baseRule)) return true;
    }
    return false;
  });

  const weighted = classifyReasoningEvidence(dimEvidence);

  // Deduplicate evidence by canonical identity for dimension evaluation
  const deduplicatedDimEvidence = deduplicateReasoningEvidence(weighted);
  const deduplicatedDimWeighted = canonicalToWeighted(deduplicatedDimEvidence);

  const natalPromise = resolveNatalPromise(deduplicatedDimWeighted);

  // Collect canonical evidence IDs (identityKey) for dimension result
  // sourceIds remain available in reasoningTrace for occurrence-level provenance
  const dimensionEvidenceIds = Array.from(
    new Set(deduplicatedDimEvidence.map((e) => e.identityKey))
  );

  const perPlanetTimings = dashaHierarchyInputs
    ? [
        makePerPlanetTimingEvidence(dimension, 'MAHADASHA', dashaHierarchyInputs.perPlanetDashaAssessments),
        makePerPlanetTimingEvidence(dimension, 'ANTARDASHA', dashaHierarchyInputs.perPlanetDashaAssessments),
        makePerPlanetTimingEvidence(dimension, 'PRATYANTARDASHA', dashaHierarchyInputs.perPlanetDashaAssessments)
      ]
    : undefined;
  const mdTiming: DashaTimingEvidence = perPlanetTimings?.[0].evidence ?? dashaTimings?.md ?? {
    level: 'MD',
    effect: 'INSUFFICIENT_DATA',
    evidenceIds: [],
    confidence: 0
  };
  const adTiming: DashaTimingEvidence = perPlanetTimings?.[1].evidence ?? dashaTimings?.ad ?? {
    level: 'AD',
    effect: 'INSUFFICIENT_DATA',
    evidenceIds: [],
    confidence: 0
  };
  const pdTiming: DashaTimingEvidence = perPlanetTimings?.[2].evidence ?? dashaTimings?.pd ?? {
    level: 'PD',
    effect: 'INSUFFICIENT_DATA',
    evidenceIds: [],
    confidence: 0
  };
  const relation = dashaHierarchyInputs?.relationshipAssessment;
  const timing = dashaHierarchyInputs
    ? resolveDashaHierarchy(mdTiming, adTiming, pdTiming, relation)
    : resolveDashaHierarchy(mdTiming, adTiming, pdTiming, undefined, {
        compatibilityBaseline: true
      });

  return Object.freeze({
    dimension,
    natalDirection: natalPromise.direction,
    natalStrength: natalPromise.strength,
    timingEffect: timing.finalEffect,
    evidenceIds: Object.freeze(dimensionEvidenceIds),
    dashaHierarchy: timing,
    diagnostics: Object.freeze(perPlanetTimings?.flatMap(item => item.diagnostics) ?? [])
  });
}

export function deriveWealthReasoningManifestations(
  evidence: readonly DomainEvidence[]
): readonly DomainManifestation[] {
  const manifestations: DomainManifestation[] = [];
  const modes: readonly WealthManifestationMode[] = [
    'ACCUMULATION',
    'GAINS',
    'FORTUNE',
    'SPECULATION'
  ];

  for (const mode of modes) {
    const rules = new Set(WEALTH_DIMENSION_RULES[mode] || []);
    const supporting = evidence.filter((item) => {
      if (item.polarity !== 'SUPPORTING') return false;
      if (item.dimension === mode) return true;
      if (item.ruleId) {
        const baseRule = item.ruleId.split(':')[0];
        if (rules.has(item.ruleId) || rules.has(baseRule)) return true;
      }
      return false;
    });

    const rawConfidence = calculateManifestationConfidence(supporting);
    const confidence = (
      rawConfidence === 'VERY_HIGH' ||
      rawConfidence === 'HIGH' ||
      rawConfidence === 'MODERATE' ||
      rawConfidence === 'LOW' ||
      rawConfidence === 'VERY_LOW'
    ) ? rawConfidence : 'LOW';

    let statement = '';
    switch (mode) {
      case 'ACCUMULATION':
        statement = supporting.length > 0
          ? 'Strong capacity for capital accumulation, liquid savings preservation, and tangible asset building.'
          : 'Limited or insufficient data for liquid savings and capital accumulation in the available evidence.';
        break;
      case 'GAINS':
        statement = supporting.length > 0
          ? 'Active channels for recurring income, business revenues, and social network monetization.'
          : 'Limited or insufficient data for recurring gains and network monetization in the available evidence.';
        break;
      case 'FORTUNE':
        statement = supporting.length > 0
          ? 'Auspicious indications for long-term prosperity, luck, and hereditary or unearned fortune.'
          : 'Standard financial fortune trajectory without pronounced indicators in the available evidence.';
        break;
      case 'SPECULATION':
        statement = supporting.length > 0
          ? 'The chart contains supportive indicators for speculative activity, though these should be interpreted separately from overall wealth potential.'
          : 'Speculative indicators are comparatively weaker than accumulation and gains.';
        break;
    }

    manifestations.push(
      createDomainManifestation({
        mode: mode as ManifestationMode,
        confidence,
        status: resolveManifestationStatus(supporting),
        statement,
        evidenceIds: supporting.map((e) => e.id)
      })
    );
  }

  return Object.freeze(manifestations);
}

export function evaluateWealthReasoningHierarchy(params: {
  readonly evidence: readonly DomainEvidence[];
  readonly dashaTimings?: {
    readonly md?: DashaTimingEvidence;
    readonly ad?: DashaTimingEvidence;
    readonly pd?: DashaTimingEvidence;
  };
  readonly perPlanetDashaAssessments?: readonly WealthPerPlanetDashaAssessment[];
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly transitEvidence?: readonly DomainEvidence[];
  readonly rawConflicts?: readonly DomainConflict[];
}): WealthReasoningResult {
  const {
    evidence,
    dashaTimings,
    perPlanetDashaAssessments,
    relationshipAssessment,
    transitEvidence = [],
    rawConflicts = []
  } = params;

  // 1. Classify evidence into reasoning layers and build trace
  const weightedEvidence = classifyReasoningEvidence(evidence);

  // Deduplicate evidence by canonical identity to ensure the same semantic fact
  // contributes once regardless of how many representations/layers reference it
  const deduplicatedEvidence = deduplicateReasoningEvidence(weightedEvidence);
  const deduplicatedWeighted = canonicalToWeighted(deduplicatedEvidence);

  const reasoningTrace = buildReasoningTrace(deduplicatedWeighted);
  const layerSummaries = summarizeLayers(deduplicatedWeighted);

  // 2. Evaluate 4 dimensions independently
  const dashaHierarchyInputs = perPlanetDashaAssessments === undefined
    ? undefined
    : { perPlanetDashaAssessments, relationshipAssessment };
  const accumulationResult = evaluateWealthDimension('ACCUMULATION', evidence, dashaTimings, dashaHierarchyInputs);
  const gainsResult = evaluateWealthDimension('GAINS', evidence, dashaTimings, dashaHierarchyInputs);
  const fortuneResult = evaluateWealthDimension('FORTUNE', evidence, dashaTimings, dashaHierarchyInputs);
  const speculationResult = evaluateWealthDimension('SPECULATION', evidence, dashaTimings, dashaHierarchyInputs);

  const dimensionResults: Readonly<Record<WealthManifestationMode, WealthDimensionReasoningResult>> = Object.freeze({
    ACCUMULATION: accumulationResult,
    GAINS: gainsResult,
    FORTUNE: fortuneResult,
    SPECULATION: speculationResult
  });

  // 3. Resolve Natal Promise (Overall)
  // Excludes speculation from weakening core accumulation/gains
  const natalPromiseResult = resolveNatalPromise(deduplicatedWeighted);

  // 4. D2 Varga Confirmation is explicitly UNAVAILABLE (per CW-01 §22)
  const vargaDirection: ReasoningDirection = 'UNAVAILABLE';

  // 5. Resolve Dasha Timing Hierarchy
  // TODO(CW-01 Follow-up Issue #2): Implement true per-planet Dasha domain synthesis across karaka and lordships.
  const mdTiming: DashaTimingEvidence = dashaTimings?.md ?? {
    level: 'MD',
    effect: 'INSUFFICIENT_DATA',
    evidenceIds: [],
    confidence: 0
  };
  const adTiming: DashaTimingEvidence = dashaTimings?.ad ?? {
    level: 'AD',
    effect: 'INSUFFICIENT_DATA',
    evidenceIds: [],
    confidence: 0
  };
  const pdTiming: DashaTimingEvidence = dashaTimings?.pd ?? {
    level: 'PD',
    effect: 'INSUFFICIENT_DATA',
    evidenceIds: [],
    confidence: 0
  };

  const timingHierarchy = perPlanetDashaAssessments === undefined
    ? resolveDashaHierarchy(mdTiming, adTiming, pdTiming, undefined, {
        compatibilityBaseline: true
      })
    : resolveDashaHierarchy(
        {
          level: 'MD',
          planet: getPlanetForLevel(perPlanetDashaAssessments, 'MAHADASHA'),
          effect: 'INSUFFICIENT_DATA',
          evidenceIds: []
        },
        {
          level: 'AD',
          planet: getPlanetForLevel(perPlanetDashaAssessments, 'ANTARDASHA'),
          effect: 'INSUFFICIENT_DATA',
          evidenceIds: []
        },
        {
          level: 'PD',
          planet: getPlanetForLevel(perPlanetDashaAssessments, 'PRATYANTARDASHA'),
          effect: 'INSUFFICIENT_DATA',
          evidenceIds: []
        },
        relationshipAssessment
      );

  // 6. Resolve Transit Trigger Direction
  // TODO(CW-01 Follow-up Issue #6): Implement rich transit target/strength/role modeling beyond binary polarity checks.
  let transitDirection: ReasoningDirection = 'NEUTRAL';
  if (transitEvidence.length > 0) {
    const hasTransitChallenge = transitEvidence.some((e) => e.polarity === 'CHALLENGING');
    const hasTransitSupport = transitEvidence.some((e) => e.polarity === 'SUPPORTING');
    if (hasTransitChallenge && hasTransitSupport) {
      transitDirection = 'MIXED';
    } else if (hasTransitChallenge) {
      transitDirection = 'CHALLENGE';
    } else if (hasTransitSupport) {
      transitDirection = 'SUPPORT';
    }
  }

  // 7. Conflict Resolution & Final Synthesis
  const conflictRes = resolveReasoningConflicts({
    natalPromise: natalPromiseResult,
    vargaDirection,
    dashaEffect: timingHierarchy.finalEffect ?? undefined,
    transitDirection
  });

  // Calculate final strength using centralized resolver (consumes full hierarchy)
  const finalStrength: DomainStrength = resolveFinalDomainStrength({
    natalStrength: natalPromiseResult.strength,
    natalDirection: natalPromiseResult.direction,
    vargaDirection,
    dashaEffect: timingHierarchy.finalEffect ?? undefined,
    transitDirection,
    conflicts: conflictRes.conflicts
  });

  // Derive current activation
  let currentActivation: 'STRONG' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_DATA' = 'INSUFFICIENT_DATA';
  if (timingHierarchy.finalEffect === 'ACTIVATES') {
    currentActivation = 'STRONG';
  } else if (timingHierarchy.finalEffect === 'PARTIALLY_ACTIVATES') {
    currentActivation = 'MODERATE';
  } else if (
    timingHierarchy.finalEffect === 'CHALLENGES' ||
    timingHierarchy.finalEffect === 'DOES_NOT_ACTIVATE'
  ) {
    currentActivation = 'LOW';
  }

  // Derive graded current pressure
  const currentPressure = resolveGradedCurrentPressure({
    transitEvidence,
    transitDirection,
    timingHierarchy,
    dashaEffect: timingHierarchy.finalEffect ?? undefined,
    conflicts: conflictRes.conflicts
  });

  // Collect canonical evidence IDs (semantic identity, equals identityKey after P0-08)
  const primaryEvidenceIds = Array.from(
    new Set(
      deduplicatedEvidence
        .filter((e) => e.layer === 'PRIMARY_PROMISE')
        .map((e) => e.identityKey)
    )
  );

  const supportingEvidenceIds = Array.from(
    new Set(
      deduplicatedEvidence
        .filter((e) => e.direction === 'SUPPORT')
        .map((e) => e.identityKey)
    )
  );

  const challengingEvidenceIds = Array.from(
    new Set(
      deduplicatedEvidence
        .filter((e) => e.direction === 'CHALLENGE')
        .map((e) => e.identityKey)
    )
  );

  const unresolvedEvidenceIds = Array.from(
    new Set(
      deduplicatedEvidence
        .filter((e) => e.direction === 'NEUTRAL' || e.direction === 'UNAVAILABLE')
        .map((e) => e.identityKey)
    )
  );

  // Collect occurrence-level source IDs for provenance traceability
  // sourceIds point directly to input DomainEvidence items present in result.evidence
  const primarySourceIds = Array.from(
    new Set(
      deduplicatedEvidence
        .filter((e) => e.layer === 'PRIMARY_PROMISE')
        .flatMap((e) => e.sourceIds.length > 0 ? e.sourceIds : [e.representativeOccurrenceId])
    )
  );

  const supportingSourceIds = Array.from(
    new Set(
      deduplicatedEvidence
        .filter((e) => e.direction === 'SUPPORT')
        .flatMap((e) => e.sourceIds.length > 0 ? e.sourceIds : [e.representativeOccurrenceId])
    )
  );

  const challengingSourceIds = Array.from(
    new Set(
      deduplicatedEvidence
        .filter((e) => e.direction === 'CHALLENGE')
        .flatMap((e) => e.sourceIds.length > 0 ? e.sourceIds : [e.representativeOccurrenceId])
    )
  );

  const unresolvedSourceIds = Array.from(
    new Set(
      deduplicatedEvidence
        .filter((e) => e.direction === 'NEUTRAL' || e.direction === 'UNAVAILABLE')
        .flatMap((e) => e.sourceIds.length > 0 ? e.sourceIds : [e.representativeOccurrenceId])
    )
  );

  // Derive manifestations
  const manifestations = deriveWealthReasoningManifestations(evidence);

  const finalStatement =
    conflictRes.rationale ||
    'Wealth reasoning hierarchy evaluated independently across accumulation, gains, fortune, and speculation dimensions.';

  return Object.freeze({
    natalDirection: natalPromiseResult.direction,
    natalStrength: natalPromiseResult.strength,
    layerSummaries,
    dasha: timingHierarchy,
    vargaDirection,
    transitDirection,
    finalStrength,
    finalStatement,
    primaryEvidenceIds: Object.freeze(primaryEvidenceIds),
    supportingEvidenceIds: Object.freeze(supportingEvidenceIds),
    challengingEvidenceIds: Object.freeze(challengingEvidenceIds),
    unresolvedEvidenceIds: Object.freeze(unresolvedEvidenceIds),
    primarySourceIds: Object.freeze(primarySourceIds),
    supportingSourceIds: Object.freeze(supportingSourceIds),
    challengingSourceIds: Object.freeze(challengingSourceIds),
    unresolvedSourceIds: Object.freeze(unresolvedSourceIds),
    reasoningTrace,
    manifestations,
    conflicts: rawConflicts,
    timingHierarchy,
    ...(perPlanetDashaAssessments !== undefined
      ? { perPlanetDashaAssessments: Object.freeze([...perPlanetDashaAssessments]) }
      : {}),
    dimensionResults,
    currentActivation,
    currentPressure
  });
}
