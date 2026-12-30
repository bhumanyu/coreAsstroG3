import type {
  DomainEvidence,
  DomainManifestation,
  DomainConflict,
  VargaConfirmation,
  ManifestationMode
} from '../interpretation';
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
import type { CareerDashaCanonicalAnalysis, CareerDashaCanonicalEvidence } from './careerDasha/careerDashaCanonicalTypes';
import type {
  CareerDashaActivationEffect,
  CareerDashaActivationHierarchy
} from './careerDasha/careerDashaActivationTypes';
import type { WeightedReasoningEvidence } from '../reasoning/reasoningTypes';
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
  TimingHierarchyResult,
  TimingActivationEffect
} from '../reasoning/reasoningTypes';

import { CAREER_MANIFESTATION_RULES } from './careerReasoningRules';
import {
  calculateManifestationConfidence,
  groupEvidenceByIndependence
} from './careerManifestations';

/**
 * Historical CW-01 compatibility calculation, retained for old direct callers only.
 * @deprecated Not authoritative; never used to project canonical C9, qualify
 * evidence, rank outcomes, resolve effects or determine the C11 conclusion.
 */
export function deriveDashaTimingConfidence(
  conditionAssessment: 'FULL' | 'PARTIAL' | 'UNAVAILABLE' | undefined,
  contextResolved: boolean,
  evidence: readonly (
    Pick<CareerDashaCanonicalEvidence, 'id'> & {
      readonly provenance: Pick<CareerDashaCanonicalEvidence['provenance'], 'natalRootIds'>;
    }
  )[],
  natalEvidence: readonly Pick<WeightedReasoningEvidence, 'identityKey'>[],
  effect: TimingActivationEffect
): number {
  if (!contextResolved) return 0;
  const natalIdentityKeys = new Set(natalEvidence.map(item => item.identityKey));
  const hasLinkedEvidence = evidence.some(item =>
    item.id.trim().length > 0 &&
    item.provenance.natalRootIds.some(rootId => natalIdentityKeys.has(rootId))
  );
  const hasResolvedEffect = effect !== 'INSUFFICIENT_DATA' && effect !== 'UNKNOWN';
  if (!hasLinkedEvidence || !hasResolvedEffect) return 0;
  if (conditionAssessment === 'FULL') return 1;
  if (conditionAssessment === 'PARTIAL') return 0.5;
  return 0;
}

export interface CareerReasoningResult extends HierarchicalDomainResult {
  readonly reasoningTrace: ReasoningTrace;
  readonly manifestations: readonly DomainManifestation[];
  readonly conflicts: readonly DomainConflict[];
  readonly timingHierarchy: TimingHierarchyResult;
  /** Original C9 hierarchy; timingHierarchy is only the legacy shape. */
  readonly canonicalDashaHierarchy?: CareerDashaActivationHierarchy;
  readonly currentActivation: 'STRONG' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_DATA';
  readonly currentPressure: 'NONE' | 'LOW' | 'MODERATE' | 'HIGH' | 'STRONG';
}

export function deriveCareerReasoningManifestations(
  evidence: readonly DomainEvidence[]
): readonly DomainManifestation[] {
  const manifestations: DomainManifestation[] = [];

  for (const [modeKey, rules] of Object.entries(CAREER_MANIFESTATION_RULES)) {
    const ruleSet = new Set(rules);
    const matchesRules = (item: DomainEvidence): boolean => {
      if (item.ruleId) {
        const baseRule = item.ruleId.split(':')[0];
        if (ruleSet.has(item.ruleId) || ruleSet.has(baseRule)) return true;
      }
      return false;
    };
    const supporting = evidence.filter((item) =>
      item.polarity === 'SUPPORTING' && matchesRules(item)
    );
    const challenging = evidence.filter((item) =>
      item.polarity === 'CHALLENGING' && matchesRules(item)
    );

    const rawConfidence = calculateManifestationConfidence(supporting);
    let confidence: DomainManifestation['confidence'];
    switch (rawConfidence) {
      case 'VERY_HIGH':
      case 'HIGH':
      case 'MODERATE':
      case 'LOW':
      case 'VERY_LOW':
        confidence = rawConfidence;
        break;
      default: {
        const exhaustive: never = rawConfidence;
        throw new Error(`Unrecognized career manifestation confidence: ${String(exhaustive)}`);
      }
    }
    const mode = modeKey as ManifestationMode;
    const status = resolveManifestationStatus(supporting, challenging);

    let statement = '';
    if (supporting.length > 0) {
      switch (modeKey) {
        case 'LEADERSHIP':
          statement = 'Strong capacity for executive leadership, institutional standing, and organizational command.';
          break;
        case 'MANAGEMENT':
          statement = 'Robust foundation for administrative oversight, operational stability, and team governance.';
          break;
        case 'TECHNICAL_SPECIALIZATION':
          statement = 'Pronounced aptitude for specialized analytical, engineering, or technical problem solving.';
          break;
        case 'SERVICE_EMPLOYMENT':
          statement = 'Consistent capacity for professional service, organizational employment, and structured execution.';
          break;
        case 'AUTHORITY':
          statement = 'Auspicious markers for authoritative presence, public governance, and decision-making power.';
          break;
        case 'INDEPENDENT_WORK':
          statement = 'Clear inclinations and independent drive toward self-directed professional initiatives.';
          break;
        case 'BUSINESS_ENTREPRENEURSHIP':
          statement = 'Supportive commercial acumen, business enterprise potential, and trade network leverage.';
          break;
        default:
          statement = `Promising alignment with ${modeKey.toLowerCase().replace(/_/g, ' ')} professional pathways.`;
      }
    } else {
      statement = `Limited or insufficient structural evidence for ${modeKey.toLowerCase().replace(/_/g, ' ')} in available natal factors.`;
    }

    const independentSupportCount = groupEvidenceByIndependence(supporting).size;
    if (independentSupportCount === 1) {
      statement = `Limited independent corroboration: ${statement}`;
    }
    if (challenging.length > 0) {
      statement = `Counter-evidence is present: ${statement}`;
    }

    manifestations.push(
      createDomainManifestation({
        mode,
        confidence,
        status,
        statement,
        evidenceIds: supporting.map((e) => e.id)
      })
    );
  }

  return Object.freeze(manifestations);
}

/**
 * Explicit C9 hierarchy effect -> TimingActivationEffect mapping.
 * Every canonical C9 effect value is already a TimingActivationEffect member;
 * the switch keeps the mapping exhaustive so future enum drift fails loudly
 * instead of passing through an unchecked cast. 'UNAVAILABLE' is a projection
 * placeholder (not a C9 value): it resolves to INSUFFICIENT_DATA when the
 * canonical analysis/evidence is absent, and UNKNOWN when an assessment was
 * supplied but its hierarchy could not be resolved.
 */
function mapC9HierarchyEffect(
  effect: CareerDashaActivationEffect | 'UNAVAILABLE',
  unavailableCase: 'EVIDENCE_ABSENT' | 'ASSESSMENT_UNRESOLVED'
): TimingActivationEffect {
  switch (effect) {
    case 'ACTIVATES':
    case 'PARTIALLY_ACTIVATES':
    case 'CHALLENGES':
    case 'DOES_NOT_ACTIVATE':
    case 'UNKNOWN':
    case 'INSUFFICIENT_DATA':
      return effect;
    case 'UNAVAILABLE':
      return unavailableCase === 'EVIDENCE_ABSENT' ? 'INSUFFICIENT_DATA' : 'UNKNOWN';
    default: {
      const exhaustive: never = effect;
      throw new Error(`Unrecognized C9 hierarchy effect: ${String(exhaustive)}`);
    }
  }
}

/**
 * CW-01E: project, never resolve, the authoritative C9 hierarchy.
 * Canonical C9 has no numeric timing confidence contract; omit the optional
 * legacy confidence field rather than deriving or defaulting a value.
 * The supplied canonical evidence is not reinterpreted or given another vote.
 */
export function projectCareerDashaTimingHierarchy(
  analysis: CareerDashaCanonicalAnalysis | undefined
): TimingHierarchyResult {
  const hierarchy = analysis?.hierarchy;
  if (!analysis || !hierarchy) {
    const unavailableEffect = mapC9HierarchyEffect(
      'UNAVAILABLE',
      analysis ? 'ASSESSMENT_UNRESOLVED' : 'EVIDENCE_ABSENT'
    );
    const missing = (level: 'MD' | 'AD' | 'PD') => Object.freeze({
      level, effect: unavailableEffect, evidenceIds: Object.freeze([] as string[])
    });
    return Object.freeze({
      md: missing('MD'), ad: missing('AD'), pd: missing('PD'),
      finalEffect: null, resolutionStatus: 'UNAVAILABLE', governingLevel: 'MD',
      dominantLevel: 'NONE', subordinateRefinements: Object.freeze([]),
      rationale: 'Canonical Career Dasha hierarchy unavailable.',
      diagnosticCodes: Object.freeze([...(analysis?.diagnosticCodes ?? [])])
    });
  }
  const project = (key: 'md' | 'ad' | 'pd') => {
    const period = hierarchy[key];
    return Object.freeze({
      level: period.level,
      effect: mapC9HierarchyEffect(period.effect, 'ASSESSMENT_UNRESOLVED'),
      evidenceIds: Object.freeze(period.evidence.map(item => item.id))
    });
  };
  return Object.freeze({
    md: project('md'), ad: project('ad'), pd: project('pd'),
    finalEffect: hierarchy.overallEffect,
    resolutionStatus: hierarchy.resolutionStatus,
    governingLevel: hierarchy.governingLevel ?? 'MD',
    dominantLevel: hierarchy.dominantLevel,
    relationshipAssessment: hierarchy.relationshipAssessment,
    concurrentChallenge: hierarchy.concurrentChallenge,
    subordinateRefinements: hierarchy.subordinateRefinements ?? Object.freeze([]),
    rationale: hierarchy.rationale ?? hierarchy.statement,
    diagnosticCodes: hierarchy.diagnosticCodes ?? Object.freeze([])
  });
}

/**
 * E-01 temporal handoff presence contract (own property, not truthiness):
 * - Omitted canonicalDashaAnalysis: retained legacy direct-call resolver only.
 * - Present with valid C9 analysis: project the original hierarchy, never resolve.
 * - Present with undefined (or missing hierarchy): canonical unavailable; never
 *   fall back to effect-only timings, even when legacy compatibility is enabled.
 * Production interpretCareerV2 always supplies the property.
 */
export function evaluateCareerReasoningHierarchy(params: {
  readonly evidence: readonly DomainEvidence[];
  readonly d10Confirmation?: VargaConfirmation;
  readonly dashaTimings?: {
    readonly md?: DashaTimingEvidence;
    readonly ad?: DashaTimingEvidence;
    readonly pd?: DashaTimingEvidence;
  };
  /** Own-property presence selects canonical mode even if no hierarchy is available. */
  readonly canonicalDashaAnalysis?: CareerDashaCanonicalAnalysis;
  /** Legacy direct callers only; never consulted when canonical input is supplied. */
  readonly useLegacyDashaCompatibility?: boolean;
  readonly transitEvidence?: readonly DomainEvidence[];
  readonly rawConflicts?: readonly DomainConflict[];
}): CareerReasoningResult {
  const {
    evidence,
    d10Confirmation,
    dashaTimings,
    useLegacyDashaCompatibility = true,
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

  // 2. Resolve Natal Promise
  const natalPromiseResult = resolveNatalPromise(deduplicatedWeighted);

  // 3. Resolve D10 Varga Direction
  let vargaDirection: ReasoningDirection = 'UNAVAILABLE';
  if (d10Confirmation) {
    if (d10Confirmation.relationship === 'CONFIRMS') {
      vargaDirection = 'SUPPORT';
    } else if (d10Confirmation.relationship === 'CONFLICTS') {
      vargaDirection = 'CHALLENGE';
    } else if (d10Confirmation.relationship === 'MODIFIES') {
      vargaDirection = 'NEUTRAL';
    } else {
      vargaDirection = 'UNAVAILABLE';
    }
  }

  // 4. Canonical production input is projected, not resolved a second time.
  // The original resolver is retained only for old direct callers.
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

  const canonicalSupplied = Object.prototype.hasOwnProperty.call(params, 'canonicalDashaAnalysis');
  const timingHierarchy = canonicalSupplied
    ? projectCareerDashaTimingHierarchy(params.canonicalDashaAnalysis)
    : useLegacyDashaCompatibility
      ? resolveDashaHierarchy(mdTiming, adTiming, pdTiming, undefined, {
          compatibilityBaseline: true
        })
      : resolveDashaHierarchy(mdTiming, adTiming, pdTiming);

  // 5. Resolve Transit Trigger Direction
  // TODO(CW-01 Follow-up Issue #6): Implement rich transit target/strength/role modeling beyond binary polarity checks.
  let transitDirection: ReasoningDirection = 'UNAVAILABLE';
  if (transitEvidence.length > 0) {
    transitDirection = 'NEUTRAL';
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

  // 6. Conflict Resolution & Final Synthesis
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
  const manifestations = deriveCareerReasoningManifestations(evidence);

  const finalStatement =
    conflictRes.rationale ||
    'Career reasoning hierarchy evaluated across natal promise, varga confirmation, dasha timing, and transit triggers.';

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
    ...(params.canonicalDashaAnalysis?.hierarchy ? { canonicalDashaHierarchy: params.canonicalDashaAnalysis.hierarchy } : {}),
    currentActivation,
    currentPressure
  });
}
