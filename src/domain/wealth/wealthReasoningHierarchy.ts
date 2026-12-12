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
  isCanonicalDashaPeriodId,
  parseDashaPeriodId
} from '../../engine/dasha/dashaPeriodIdentity';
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
  readonly assessmentSelection: WealthDashaAssessmentSelection;
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
}

interface WealthDashaAssessmentSelection {
  readonly assessments: Readonly<Partial<Record<WealthDashaPeriodLevel, WealthPerPlanetDashaAssessment>>>;
  readonly diagnosticsByLevel: Readonly<Record<WealthDashaPeriodLevel, readonly string[]>>;
  readonly diagnostics: readonly string[];
}

export interface WealthDashaRelationshipEvaluation {
  readonly assessment?: DashaLordRelationshipAssessment;
  readonly diagnostics: readonly string[];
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
  /**
   * Non-dimensional MD/AD/PD summary retained for compatibility. It does not
   * aggregate `dimensionResults[*].dashaHierarchy` and must not be interpreted
   * as the overall Wealth Dasha activation result.
   */
  readonly timingHierarchy: TimingHierarchyResult;
  readonly dashaDiagnostics: readonly string[];
  readonly perPlanetDashaAssessments?: readonly WealthPerPlanetDashaAssessment[];
  readonly dimensionResults: Readonly<Record<WealthManifestationMode, WealthDimensionReasoningResult>>;
  readonly currentActivation: 'STRONG' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_DATA';
  readonly currentPressure: 'NONE' | 'LOW' | 'MODERATE' | 'HIGH' | 'STRONG';
}

interface AssessmentSelection {
  readonly assessment?: WealthPerPlanetDashaAssessment;
  readonly diagnostics: readonly string[];
}

function getUniqueAssessmentForLevel(
  assessments: readonly WealthPerPlanetDashaAssessment[],
  level: WealthDashaPeriodLevel
): AssessmentSelection {
  const matches = assessments.filter(assessment => assessment.period.level === level);
  if (matches.length === 0) {
    return Object.freeze({
      diagnostics: Object.freeze([`WEALTH_DASHA_${level}_ASSESSMENT_UNAVAILABLE`])
    });
  }
  if (matches.length > 1) {
    return Object.freeze({
      diagnostics: Object.freeze([`WEALTH_DASHA_${level}_ASSESSMENT_DUPLICATE`])
    });
  }

  const assessment = matches[0];
  const period = assessment.period;
  const parsedPeriodId = parseDashaPeriodId(period.periodId);
  const periodIdMatches = isCanonicalDashaPeriodId(period.periodId) &&
    parsedPeriodId !== undefined &&
    parsedPeriodId.level === period.level &&
    parsedPeriodId.planet === String(period.planet) &&
    (period.start === undefined || parsedPeriodId.start === period.start) &&
    (period.end === undefined || parsedPeriodId.end === period.end);
  const expectedParentLevel = level === 'ANTARDASHA'
    ? 'MAHADASHA'
    : level === 'PRATYANTARDASHA'
      ? 'ANTARDASHA'
      : undefined;
  const parsedParentPeriodId = period.parentPeriodId === undefined
    ? undefined
    : parseDashaPeriodId(period.parentPeriodId);
  const parentPeriodIdValid = expectedParentLevel === undefined
    ? period.parentPeriodId === undefined
    : isCanonicalDashaPeriodId(period.parentPeriodId ?? '') &&
      parsedParentPeriodId?.level === expectedParentLevel;
  const rootHasNoParent = level !== 'MAHADASHA' || period.parentPeriodId === undefined;
  if (!periodIdMatches || !parentPeriodIdValid || !rootHasNoParent) {
    return Object.freeze({
      diagnostics: Object.freeze(['WEALTH_DASHA_ASSESSMENT_IDENTITY_INVALID'])
    });
  }
  return Object.freeze({ assessment, diagnostics: Object.freeze([]) });
}

function selectWealthDashaAssessments(
  assessments: readonly WealthPerPlanetDashaAssessment[],
): WealthDashaAssessmentSelection {
  const selections: Record<WealthDashaPeriodLevel, AssessmentSelection> = {
    MAHADASHA: getUniqueAssessmentForLevel(assessments, 'MAHADASHA'),
    ANTARDASHA: getUniqueAssessmentForLevel(assessments, 'ANTARDASHA'),
    PRATYANTARDASHA: getUniqueAssessmentForLevel(assessments, 'PRATYANTARDASHA')
  };
  const selected: Partial<Record<WealthDashaPeriodLevel, WealthPerPlanetDashaAssessment>> = {};
  const diagnosticsByLevel: Record<WealthDashaPeriodLevel, readonly string[]> = {
    MAHADASHA: selections.MAHADASHA.diagnostics,
    ANTARDASHA: selections.ANTARDASHA.diagnostics,
    PRATYANTARDASHA: selections.PRATYANTARDASHA.diagnostics
  };
  for (const level of ['MAHADASHA', 'ANTARDASHA', 'PRATYANTARDASHA'] as const) {
    if (selections[level].assessment) selected[level] = selections[level].assessment;
  }

  const invalidateLevel = (level: WealthDashaPeriodLevel) => {
    delete selected[level];
    diagnosticsByLevel[level] = Object.freeze([
      ...diagnosticsByLevel[level],
      'WEALTH_DASHA_ASSESSMENT_IDENTITY_INVALID'
    ]);
  };

  const hasMdAssessment = assessments.some(item => item.period.level === 'MAHADASHA');
  const hasAdAssessment = assessments.some(item => item.period.level === 'ANTARDASHA');

  if (
    selected.MAHADASHA &&
    selected.ANTARDASHA &&
    selected.ANTARDASHA.period.parentPeriodId !== selected.MAHADASHA.period.periodId
  ) {
    invalidateLevel('ANTARDASHA');
  } else if (!selected.MAHADASHA && hasMdAssessment && selected.ANTARDASHA) {
    invalidateLevel('ANTARDASHA');
  }
  if (
    selected.ANTARDASHA &&
    selected.PRATYANTARDASHA &&
    selected.PRATYANTARDASHA.period.parentPeriodId !== selected.ANTARDASHA.period.periodId
  ) {
    invalidateLevel('PRATYANTARDASHA');
  } else if (!selected.ANTARDASHA && hasAdAssessment && selected.PRATYANTARDASHA) {
    invalidateLevel('PRATYANTARDASHA');
  }

  const diagnostics = Object.freeze(
    [...new Set(Object.values(diagnosticsByLevel).flat())]
  );
  return Object.freeze({
    assessments: Object.freeze(selected),
    diagnosticsByLevel: Object.freeze(diagnosticsByLevel),
    diagnostics
  });
}

function getSelectedAssessment(
  selection: WealthDashaAssessmentSelection,
  level: WealthDashaPeriodLevel
): WealthPerPlanetDashaAssessment | undefined {
  return selection.assessments[level];
}

function getPlanetForLevel(
  selection: WealthDashaAssessmentSelection,
  level: WealthDashaPeriodLevel
): string | undefined {
  const assessment = getSelectedAssessment(selection, level);
  return assessment ? String(assessment.period.planet) : undefined;
}

function isValidHouse(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12;
}

export function assessWealthDashaLordRelationship(
  horoscope: Horoscope,
  assessments: readonly WealthPerPlanetDashaAssessment[]
): WealthDashaRelationshipEvaluation {
  const selection = selectWealthDashaAssessments(assessments);
  const md = getSelectedAssessment(selection, 'MAHADASHA');
  const ad = getSelectedAssessment(selection, 'ANTARDASHA');
  const diagnostics = [...selection.diagnostics];
  if (!md || !ad) {
    return Object.freeze({ diagnostics: Object.freeze([...new Set(diagnostics)]) });
  }

  const mdFact = horoscope.planetFacts?.[md.period.planet];
  const adFact = horoscope.planetFacts?.[ad.period.planet];
  const rawMdLordHouse: unknown = mdFact?.house;
  const rawAdLordHouse: unknown = adFact?.house;
  const mdLordHouse = isValidHouse(rawMdLordHouse) ? rawMdLordHouse : undefined;
  const adLordHouse = isValidHouse(rawAdLordHouse) ? rawAdLordHouse : undefined;
  if (rawMdLordHouse !== undefined && mdLordHouse === undefined) {
    diagnostics.push('WEALTH_DASHA_MD_LORD_HOUSE_INVALID');
  }
  if (rawAdLordHouse !== undefined && adLordHouse === undefined) {
    diagnostics.push('WEALTH_DASHA_AD_LORD_HOUSE_INVALID');
  }
  const hasAnyPosition = mdLordHouse !== undefined || adLordHouse !== undefined;
  const hasBothPositions = mdLordHouse !== undefined && adLordHouse !== undefined;

  const assessment = assessDashaLordRelationship({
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
  return Object.freeze({
    assessment,
    diagnostics: Object.freeze([...new Set(diagnostics)])
  });
}

function makePerPlanetTimingEvidence(
  dimension: WealthManifestationMode,
  level: WealthDashaPeriodLevel,
  selection: WealthDashaAssessmentSelection
): { readonly evidence: DashaTimingEvidence; readonly diagnostics: readonly string[] } {
  const assessment = getSelectedAssessment(selection, level);
  const diagnostics = selection.diagnosticsByLevel[level];
  if (!assessment) {
    return Object.freeze({
      evidence: Object.freeze({
        level: level === 'MAHADASHA' ? 'MD' : level === 'ANTARDASHA' ? 'AD' : 'PD',
        effect: 'INSUFFICIENT_DATA',
        evidenceIds: []
      }),
      diagnostics
    });
  }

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
        makePerPlanetTimingEvidence(dimension, 'MAHADASHA', dashaHierarchyInputs.assessmentSelection),
        makePerPlanetTimingEvidence(dimension, 'ANTARDASHA', dashaHierarchyInputs.assessmentSelection),
        makePerPlanetTimingEvidence(dimension, 'PRATYANTARDASHA', dashaHierarchyInputs.assessmentSelection)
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
  readonly dashaDiagnostics?: readonly string[];
  readonly transitEvidence?: readonly DomainEvidence[];
  readonly rawConflicts?: readonly DomainConflict[];
}): WealthReasoningResult {
  const {
    evidence,
    dashaTimings,
    perPlanetDashaAssessments,
    relationshipAssessment,
    dashaDiagnostics: externalDashaDiagnostics = [],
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
  const assessmentSelection = perPlanetDashaAssessments === undefined
    ? undefined
    : selectWealthDashaAssessments(perPlanetDashaAssessments);
  const dashaHierarchyInputs = assessmentSelection === undefined
    ? undefined
    : { assessmentSelection, relationshipAssessment };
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

  // The top-level timingHierarchy is a non-dimensional compatibility summary.
  // No approved rule aggregates the four independent Wealth dimension results,
  // so canonical per-planet input deliberately leaves this summary unresolved.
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

  const timingHierarchy = assessmentSelection === undefined
    ? resolveDashaHierarchy(mdTiming, adTiming, pdTiming, undefined, {
        compatibilityBaseline: true
      })
    : resolveDashaHierarchy(
        {
          level: 'MD',
          planet: getPlanetForLevel(assessmentSelection, 'MAHADASHA'),
          effect: 'INSUFFICIENT_DATA',
          evidenceIds: []
        },
        {
          level: 'AD',
          planet: getPlanetForLevel(assessmentSelection, 'ANTARDASHA'),
          effect: 'INSUFFICIENT_DATA',
          evidenceIds: []
        },
        {
          level: 'PD',
          planet: getPlanetForLevel(assessmentSelection, 'PRATYANTARDASHA'),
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

  const allDashaDiagnostics = Object.freeze([...new Set([
    ...externalDashaDiagnostics,
    ...(assessmentSelection?.diagnostics ?? []),
    ...Object.values(dimensionResults).flatMap(result => result.diagnostics),
    ...(assessmentSelection === undefined
      ? ['WEALTH_DASHA_LEGACY_COMPATIBILITY_BASELINE_USED']
      : [])
  ])]);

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
    dashaDiagnostics: allDashaDiagnostics,
    ...(perPlanetDashaAssessments !== undefined
      ? { perPlanetDashaAssessments: Object.freeze([...perPlanetDashaAssessments]) }
      : {}),
    dimensionResults,
    currentActivation,
    currentPressure
  });
}
