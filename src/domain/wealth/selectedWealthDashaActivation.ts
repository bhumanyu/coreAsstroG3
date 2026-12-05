import type { SelectedPeriodActivationContext } from '../../core/analysis';
import type {
  DashaAntardashaInterpretation,
  DashaInterpretationEvidence,
  DashaMahadashaInterpretation
} from '../../engine/dashaInterpretation/dashaInterpretationTypes';
import type { DomainEvidence } from '../interpretation/DomainEvidence';
import type {
  DomainId,
  EvidencePhase,
  EvidencePolarity,
  TimingActivationEffect as DomainTimingActivationEffect
} from '../interpretation/DomainInterpretationTypes';
import type { TimingActivationEffect } from '../reasoning/reasoningTypes';
import type {
  ConcurrentChallenge,
  DashaHierarchyResolutionStatus,
  SubordinateRefinement,
  TimingLevel
} from '../reasoning/reasoningTypes';
import type { DashaLordRelationshipAssessment } from '../reasoning/dashaRelationshipAssessment';
import { resolveDashaHierarchy } from '../reasoning/dashaHierarchy';
import { validateSelectedPeriodContext } from '../../core/analysis';
import { WEALTH_DIMENSION_HOUSES, type WealthDimension } from './wealthTypes';

/**
 * Dasha rule reference for selected-period activation.
 * Captures provenance without fabricating evidence IDs.
 */
export interface SelectedWealthDashaRuleReference {
  readonly ruleId: string;
  readonly level: 'MD' | 'AD' | 'PD';
  readonly source: string;
}

/**
 * One successful Wealth promise-to-Dasha linkage.
 * The matched house is the actual house carried by the promise evidence.
 */
export interface SelectedWealthActivationLinkageTrace {
  readonly promiseEvidenceId: string;
  readonly dashaRuleReference: SelectedWealthDashaRuleReference;
  readonly level: 'MD' | 'AD' | 'PD';
  readonly matchedHouse: number;
}

/**
 * Per-dimension activation result for selected period.
 *
 * Effect semantics:
 * - MIXED evidence from dasha rules is collapsed to PARTIALLY_ACTIVATES (partial activation, not unresolved)
 * - Individual rule provenance is preserved in dashaRuleReferences for traceability
 *
 * insufficientReason semantics (PBA-05 diagnostics):
 * - NO_PROMISE_EVIDENCE: No natal promise evidence for this dimension (empty promiseEvidenceIds)
 * - PROMISE_NOT_LINKED: Promise exists but no MD/AD linkage (populated promiseEvidenceIds, empty linkedLevels)
 *   A diagnostic explains that the dasha evidence does not touch the dimension's canonical house.
 * - LINKED: At least one MD or AD level linked (populated linkedLevels)
 */
export interface SelectedWealthDimensionActivation {
  readonly dimension: WealthDimension;
  readonly effect: DomainTimingActivationEffect | null;
  readonly linkageStatus: 'NOT_ASSESSED' | 'NOT_LINKED' | 'LINKED';
  /** Present only when the shared Dasha hierarchy resolver was invoked. */
  readonly finalEffect?: TimingActivationEffect | null;
  /** Hierarchy resolution status; linkage assessment has its own `linkageStatus`. */
  readonly resolutionStatus?: DashaHierarchyResolutionStatus;
  readonly governingLevel?: 'MD';
  readonly dominantLevel?: TimingLevel | 'NONE';
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly concurrentChallenge?: ConcurrentChallenge;
  readonly subordinateRefinements?: readonly SubordinateRefinement[];
  readonly diagnosticCodes?: readonly string[];
  readonly linkedLevels: readonly ('MD' | 'AD' | 'PD')[];
  readonly md: {
    readonly effect: TimingActivationEffect;
    readonly dashaRuleReferences: readonly SelectedWealthDashaRuleReference[];
  };
  readonly ad: {
    readonly effect: TimingActivationEffect;
    readonly dashaRuleReferences: readonly SelectedWealthDashaRuleReference[];
  };
  readonly pd?: {
    readonly effect: TimingActivationEffect;
    readonly dashaRuleReferences: readonly SelectedWealthDashaRuleReference[];
  };
  readonly promiseEvidenceIds: readonly string[];
  readonly dashaRuleReferences: readonly SelectedWealthDashaRuleReference[];
  readonly linkageTrace: readonly SelectedWealthActivationLinkageTrace[];
  readonly insufficientReason: 'NO_PROMISE_EVIDENCE' | 'PROMISE_NOT_LINKED' | 'LINKED';
  readonly diagnostic?: string;
}

/**
 * Complete selected-period activation result for Wealth domain.
 */
export interface SelectedWealthPeriodActivation {
  readonly selectedPeriodId: string;
  readonly interval: { readonly start: string; readonly end: string };
  readonly temporalRelation: SelectedPeriodActivationContext['temporalRelation'];
  readonly dimensions: Readonly<Record<WealthDimension, SelectedWealthDimensionActivation>>;
}

/**
 * Input for evaluateSelectedWealthPeriodActivation.
 *
 * IMPORTANT: wealthEvidence must be the already-computed interpretation's evidence array.
 * Callers must pass the evidence from interpretWealthV2's result - never re-invoke interpretWealthV2.
 */
export interface EvaluateSelectedWealthPeriodActivationInput {
  readonly selectedPeriod: SelectedPeriodActivationContext;
  readonly wealthEvidence?: readonly DomainEvidence[];
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
}

/**
 * Result type for evaluateSelectedWealthPeriodActivation.
 */
export type EvaluateSelectedWealthPeriodActivationResult =
  | { readonly ok: true; readonly value: SelectedWealthPeriodActivation }
  | {
      readonly ok: false;
      readonly error:
        | 'INVALID_SELECTED_PERIOD_CONTEXT'
        | 'WEALTH_EVIDENCE_UNAVAILABLE'
        | 'SELECTED_DASHA_EVIDENCE_UNAVAILABLE';
    };

type DashaEvidenceWithLevel = {
  readonly level: 'MD' | 'AD' | 'PD';
  readonly evidence: DashaInterpretationEvidence;
  readonly planet?: string;
};

interface WealthLinkageMatch {
  readonly dasha: DashaEvidenceWithLevel;
  readonly promise: DomainEvidence;
  readonly matchedHouse: number;
}

const DOMAIN_IDS: readonly DomainId[] = Object.freeze([
  'CAREER',
  'WEALTH',
  'MARRIAGE',
  'CHILDREN',
  'PROPERTY',
  'HEALTH',
  'SPIRITUALITY'
]);

const EVIDENCE_PHASES: readonly EvidencePhase[] = Object.freeze([
  'NATAL_PROMISE',
  'DASHA_ACTIVATION',
  'TRANSIT_TRIGGER',
  'VARGA_CONFIRMATION',
  'MODIFIER'
]);

const EVIDENCE_POLARITIES: readonly EvidencePolarity[] = Object.freeze([
  'SUPPORTING',
  'CHALLENGING',
  'NEUTRAL'
]);

const WEALTH_DIMENSIONS: readonly WealthDimension[] = Object.freeze([
  'ACCUMULATION',
  'GAINS',
  'FORTUNE',
  'SPECULATION'
]);

const DIMENSIONS: readonly WealthDimension[] = Object.freeze([
  'ACCUMULATION',
  'GAINS',
  'FORTUNE',
  'SPECULATION'
]);

/**
 * Selects Wealth evidence for a specific dimension.
 *
 * This function selects natal promise evidence only. Dasha/transit/varga evidence
 * can never establish a promise for the selected period.
 *
 * Rules:
 * - Must have phase === 'NATAL_PROMISE'
 * - Must have domain === 'WEALTH'
 * - Prefers explicit dimension field when present
 * - Falls back to house matching when dimension is absent
 * - When dimension and house conflict, explicit dimension wins (no expansion via conflicting house)
 */
function selectDimensionEvidence(
  evidence: readonly DomainEvidence[],
  dimension: WealthDimension
): readonly DomainEvidence[] {
  return evidence.filter((item) => {
    // Only natal promise evidence can establish a promise for the selected period
    if (item.phase !== 'NATAL_PROMISE') return false;

    if (item.domain !== 'WEALTH') return false;

    // Prefer explicit dimension classification
    if (item.dimension !== undefined) {
      return item.dimension === dimension;
    }

    // Fallback to house when dimension is absent
    if (item.house !== undefined) {
      return item.house === WEALTH_DIMENSION_HOUSES[dimension];
    }

    return false;
  });
}

/**
 * Extracts MD and AD evidence from selected period context.
 */
function extractSelectedDashaEvidence(
  context: SelectedPeriodActivationContext
): readonly DashaEvidenceWithLevel[] {
  const md = context.mahadashaNode as DashaMahadashaInterpretation;
  const ad = context.antardashaNode as DashaAntardashaInterpretation;
  return Object.freeze([
    ...md.evidence.map((evidence) => ({ level: 'MD' as const, evidence, planet: context.mahadasha.planet })),
    ...ad.evidence.map((evidence) => ({ level: 'AD' as const, evidence, planet: context.antardasha.planet })),
    ...(context.pratyantardashaNode?.evidence ?? []).map((evidence) => ({
      level: 'PD' as const,
      evidence,
      planet: context.pratyantardashaNode?.planet
    }))
  ]);
}

/**
 * Returns accepted linkage records for Dasha and selected promise evidence.
 *
 * Linkage rules:
 * - Explicit house match via DashaInterpretationEvidence.houses to the actual house of promise evidence
 *   (not the dimension's canonical house if evidence has conflicting house)
 * - Planet overlap is NOT sufficient alone; a matching actual house is required
 *   (prevents spurious cross-dimension activation via planetary overlap alone)
 * - Planet-only evidence (no houses) cannot link under the current conservative contract
 */
function isLinkedToDimension(
  dasha: DashaEvidenceWithLevel,
  promiseEvidence: readonly DomainEvidence[]
): readonly WealthLinkageMatch[] {
  return promiseEvidence.flatMap((promise) => {
    if (promise.house === undefined || !dasha.evidence.houses?.includes(promise.house)) {
      return [];
    }

    return [{ dasha, promise, matchedHouse: promise.house }];
  });
}

function getLinkageTrace(
  matches: readonly WealthLinkageMatch[]
): readonly SelectedWealthActivationLinkageTrace[] {
  const levelOrder = { MD: 0, AD: 1, PD: 2 } as const;
  return Object.freeze(matches
    .map(({ dasha, promise, matchedHouse }) => Object.freeze({
      promiseEvidenceId: promise.id,
      dashaRuleReference: toRuleReference(dasha),
      level: dasha.level,
      matchedHouse
    }))
    .sort((a, b) =>
      levelOrder[a.level] - levelOrder[b.level] ||
      a.promiseEvidenceId.localeCompare(b.promiseEvidenceId) ||
      a.dashaRuleReference.ruleId.localeCompare(b.dashaRuleReference.ruleId) ||
      a.matchedHouse - b.matchedHouse
    ));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDashaEvidenceList(value: unknown): value is readonly DashaInterpretationEvidence[] {
  return Array.isArray(value) && value.every((item: unknown) => {
    if (!isRecord(item)) return false;
    return typeof item.ruleId === 'string' && item.ruleId.trim().length > 0 &&
      typeof item.source === 'string' && item.source.trim().length > 0 &&
      typeof item.effect === 'string' && ['SUPPORT', 'CHALLENGE', 'NEUTRAL', 'MIXED'].includes(item.effect) &&
      (item.houses === undefined ||
        (Array.isArray(item.houses) &&
          item.houses.every((house: unknown) =>
            typeof house === 'number' && Number.isInteger(house) && house >= 1 && house <= 12
          )));
  });
}

function isWealthEvidenceList(value: unknown): value is readonly DomainEvidence[] {
  return Array.isArray(value) && value.every((item: unknown) => {
    if (!isRecord(item)) return false;
    return typeof item.id === 'string' &&
      item.id.trim().length > 0 &&
      typeof item.domain === 'string' &&
      DOMAIN_IDS.includes(item.domain as DomainId) &&
      typeof item.phase === 'string' &&
      EVIDENCE_PHASES.includes(item.phase as EvidencePhase) &&
      typeof item.polarity === 'string' &&
      EVIDENCE_POLARITIES.includes(item.polarity as EvidencePolarity) &&
      (item.dimension === undefined ||
        (typeof item.dimension === 'string' && WEALTH_DIMENSIONS.includes(item.dimension as WealthDimension))) &&
      (item.house === undefined ||
        (typeof item.house === 'number' && Number.isInteger(item.house) && item.house >= 1 && item.house <= 12));
  });
}

/**
 * Resolves activation effect from dasha evidence.
 *
 * Effect semantics:
 * - No evidence → INSUFFICIENT_DATA
 * - Neutral-only → UNKNOWN
 * - Support + challenge or MIXED → PARTIALLY_ACTIVATES
 *   (MIXED is collapsed to PARTIALLY_ACTIVATES - partial activation, not unresolved)
 * - Support only → ACTIVATES
 * - Challenge only → CHALLENGES
 *
 * Individual rule provenance is preserved in dashaRuleReferences for traceability.
 */
function resolveEffect(evidence: readonly DashaInterpretationEvidence[]): TimingActivationEffect {
  if (evidence.length === 0) {
    return 'INSUFFICIENT_DATA';
  }

  const hasSupport = evidence.some((item) => item.effect === 'SUPPORT');
  const hasChallenge = evidence.some((item) => item.effect === 'CHALLENGE');
  const hasMixed = evidence.some((item) => item.effect === 'MIXED');

  if ((hasSupport && hasChallenge) || hasMixed) {
    return 'PARTIALLY_ACTIVATES';
  }
  if (hasSupport) {
    return 'ACTIVATES';
  }
  if (hasChallenge) {
    return 'CHALLENGES';
  }

  return 'UNKNOWN'; // Neutral-only
}

function toDomainEffect(effect: TimingActivationEffect | null): DomainTimingActivationEffect | null {
  if (effect === null) return null;
  switch (effect) {
    case 'ACTIVATES':
    case 'PARTIALLY_ACTIVATES':
    case 'CHALLENGES':
    case 'DOES_NOT_ACTIVATE':
    case 'UNKNOWN':
    case 'INSUFFICIENT_DATA':
      return effect;
    default:
      throw new Error(`Unsupported selected Wealth hierarchy effect: ${effect}`);
  }
}

/**
 * Converts dasha evidence to rule reference.
 */
function toRuleReference(item: DashaEvidenceWithLevel): SelectedWealthDashaRuleReference {
  return Object.freeze({
    ruleId: item.evidence.ruleId,
    level: item.level,
    source: item.evidence.source
  });
}

/**
 * Evaluates activation for a single dimension.
 */
function evaluateDimension(
  dimension: WealthDimension,
  wealthEvidence: readonly DomainEvidence[],
  selectedEvidence: readonly DashaEvidenceWithLevel[],
  mdPlanet: string | undefined,
  adPlanet: string | undefined,
  pdPlanet: string | undefined,
  relationshipMatchesSelectedPair: boolean,
  relationshipAssessment?: DashaLordRelationshipAssessment
): SelectedWealthDimensionActivation {
  // Select promise evidence for this dimension
  const promiseEvidence = selectDimensionEvidence(wealthEvidence, dimension);

  // A supplied assessment for another period is rejected even when this
  // dimension exits before the shared hierarchy resolver is reached.
  if (promiseEvidence.length === 0) {
    return Object.freeze({
      dimension,
      effect: null,
      linkageStatus: 'NOT_ASSESSED',
      ...(!relationshipMatchesSelectedPair
        ? { diagnosticCodes: Object.freeze(['DASHA_RELATIONSHIP_IDENTITY_MISMATCH']) }
        : {}),
      linkedLevels: Object.freeze([]),
      md: Object.freeze({
        effect: 'INSUFFICIENT_DATA',
        dashaRuleReferences: Object.freeze([])
      }),
      ad: Object.freeze({
        effect: 'INSUFFICIENT_DATA',
        dashaRuleReferences: Object.freeze([])
      }),
      pd: Object.freeze({
        effect: 'INSUFFICIENT_DATA',
        dashaRuleReferences: Object.freeze([])
      }),
      promiseEvidenceIds: Object.freeze([]),
      dashaRuleReferences: Object.freeze([]),
      linkageTrace: Object.freeze([]),
      insufficientReason: 'NO_PROMISE_EVIDENCE' as const
    });
  }

  // Separate MD and AD evidence
  const mdEvidence = selectedEvidence.filter((item) => item.level === 'MD');
  const adEvidence = selectedEvidence.filter((item) => item.level === 'AD');
  const pdEvidence = selectedEvidence.filter((item) => item.level === 'PD');

  // Find linked evidence per level
  const withMatches = (items: readonly DashaEvidenceWithLevel[]) => items
    .map((dasha) => ({ dasha, matches: isLinkedToDimension(dasha, promiseEvidence) }))
    .filter((entry) => entry.matches.length > 0);
  const linkedMd = withMatches(mdEvidence);
  const linkedAd = withMatches(adEvidence);
  const linkedPd = withMatches(pdEvidence);

  // No linkage at any level → INSUFFICIENT_DATA, unless relationship identity
  // validation has already rejected the supplied MD/AD assessment.
  if (linkedMd.length === 0 && linkedAd.length === 0 && linkedPd.length === 0) {
    return Object.freeze({
      dimension,
      effect: null,
      linkageStatus: 'NOT_LINKED',
      ...(!relationshipMatchesSelectedPair
        ? { diagnosticCodes: Object.freeze(['DASHA_RELATIONSHIP_IDENTITY_MISMATCH']) }
        : {}),
      linkedLevels: Object.freeze([]),
      md: Object.freeze({
        effect: 'INSUFFICIENT_DATA',
        dashaRuleReferences: Object.freeze([])
      }),
      ad: Object.freeze({
        effect: 'INSUFFICIENT_DATA',
        dashaRuleReferences: Object.freeze([])
      }),
      pd: Object.freeze({
        effect: 'INSUFFICIENT_DATA',
        dashaRuleReferences: Object.freeze([])
      }),
      promiseEvidenceIds: Object.freeze(promiseEvidence.map((item) => item.id)),
      dashaRuleReferences: Object.freeze([]),
      linkageTrace: Object.freeze([]),
      insufficientReason: 'PROMISE_NOT_LINKED' as const,
      diagnostic: `Promise evidence is present, but the selected-period dasha lord does not touch the ${dimension}'s canonical house.`
    });
  }

  // Resolve effects per level
  const mdEvidenceLinked = linkedMd.map(({ dasha }) => dasha);
  const adEvidenceLinked = linkedAd.map(({ dasha }) => dasha);
  const pdEvidenceLinked = linkedPd.map(({ dasha }) => dasha);
  const mdEffect = resolveEffect(mdEvidenceLinked.map((item) => item.evidence));
  const adEffect = resolveEffect(adEvidenceLinked.map((item) => item.evidence));
  const pdEffect = resolveEffect(pdEvidenceLinked.map((item) => item.evidence));

  const linkedLevels: ('MD' | 'AD' | 'PD')[] = [];
  if (linkedMd.length > 0) linkedLevels.push('MD');
  if (linkedAd.length > 0) linkedLevels.push('AD');
  if (linkedPd.length > 0) linkedLevels.push('PD');

  const acceptedMatches = [...linkedMd, ...linkedAd, ...linkedPd].flatMap(({ matches }) => matches);
  const allLinked = [...mdEvidenceLinked, ...adEvidenceLinked, ...pdEvidenceLinked];
  const linkageTrace = getLinkageTrace(acceptedMatches);
  const mdLinkedEvidenceIds = linkedMd.flatMap(({ matches }) =>
    matches.map(({ promise }) => promise.id)
  );
  const adLinkedEvidenceIds = linkedAd.flatMap(({ matches }) =>
    matches.map(({ promise }) => promise.id)
  );
  const pdLinkedEvidenceIds = linkedPd.flatMap(({ matches }) =>
    matches.map(({ promise }) => promise.id)
  );
  // These identities come from the selected canonical period, never from whichever
  // evidence happened to link to a given Wealth dimension.
  const hierarchy = linkedMd.length > 0 && linkedAd.length > 0
    ? resolveDashaHierarchy(
        {
          level: 'MD',
          planet: mdPlanet,
          effect: mdEffect,
          evidenceIds: mdLinkedEvidenceIds
        },
        {
          level: 'AD',
          planet: adPlanet,
          effect: adEffect,
          evidenceIds: adLinkedEvidenceIds
        },
        {
          level: 'PD',
          planet: pdPlanet,
          effect: pdEffect,
          evidenceIds: pdLinkedEvidenceIds
        },
        relationshipAssessment
      )
    : undefined;
  const overallEffect = hierarchy ? toDomainEffect(hierarchy.finalEffect) : null;

  // Build rule references
  const mdRuleReferences = Object.freeze(mdEvidenceLinked.map(toRuleReference));
  const adRuleReferences = Object.freeze(adEvidenceLinked.map(toRuleReference));
  const pdRuleReferences = Object.freeze(pdEvidenceLinked.map(toRuleReference));
  const allRuleReferences = Object.freeze(allLinked.map(toRuleReference));

  return Object.freeze({
    dimension,
    effect: overallEffect,
    linkageStatus: 'LINKED',
    ...(hierarchy
      ? {
          finalEffect: hierarchy.finalEffect,
          resolutionStatus: hierarchy.resolutionStatus,
          governingLevel: hierarchy.governingLevel,
          dominantLevel: hierarchy.dominantLevel,
          ...(hierarchy.relationshipAssessment
            ? { relationshipAssessment: hierarchy.relationshipAssessment }
            : {}),
          ...(hierarchy.concurrentChallenge
            ? { concurrentChallenge: hierarchy.concurrentChallenge }
            : {}),
          subordinateRefinements: hierarchy.subordinateRefinements
        }
      : {}),
    diagnosticCodes: Object.freeze(Array.from(new Set([
      ...(hierarchy?.diagnosticCodes ?? []),
      ...(!relationshipMatchesSelectedPair
        ? ['DASHA_RELATIONSHIP_IDENTITY_MISMATCH']
        : []),
      'WEALTH_DASHA_SEMANTIC_EVIDENCE_IDENTITY_UNAVAILABLE'
    ]))),
    linkedLevels: Object.freeze(linkedLevels),
    md: Object.freeze({
      effect: mdEffect,
      dashaRuleReferences: mdRuleReferences
    }),
    ad: Object.freeze({
      effect: adEffect,
      dashaRuleReferences: adRuleReferences
    }),
    pd: Object.freeze({
      effect: pdEffect,
      dashaRuleReferences: pdRuleReferences
    }),
    promiseEvidenceIds: Object.freeze(promiseEvidence.map((item) => item.id)),
    dashaRuleReferences: allRuleReferences,
    linkageTrace,
    insufficientReason: 'LINKED' as const
  });
}

/**
 * Evaluates Wealth activation for a selected MD/AD period.
 *
 * This is an additive selected-period evaluator. It does not mutate:
 * - Lifetime Wealth interpretation
 * - Current Dasha state
 * - AnalysisContext.asOf
 * - Existing Wealth V2 timing
 * - report.current or activePeriods
 * - WealthConclusionData
 *
 * @param input - The selected period and pre-computed Wealth evidence
 * @returns Frozen activation result or error if validation fails
 */
export function evaluateSelectedWealthPeriodActivation(
  input: EvaluateSelectedWealthPeriodActivationInput
): EvaluateSelectedWealthPeriodActivationResult {
  const { selectedPeriod, wealthEvidence, relationshipAssessment } = input;

  // Validate selected period context consistency
  if (!validateSelectedPeriodContext(selectedPeriod)) {
    return {
      ok: false,
      error: 'INVALID_SELECTED_PERIOD_CONTEXT'
    };
  }

  if (!isWealthEvidenceList(wealthEvidence)) {
    return { ok: false, error: 'WEALTH_EVIDENCE_UNAVAILABLE' };
  }

  const selectedDashaNodes: readonly unknown[] = [
    selectedPeriod.mahadashaNode,
    selectedPeriod.antardashaNode,
    ...(selectedPeriod.pratyantardashaNode ? [selectedPeriod.pratyantardashaNode] : [])
  ];
  if (!selectedDashaNodes.every((node) =>
    typeof node === 'object' &&
    node !== null &&
    isDashaEvidenceList((node as { readonly evidence?: unknown }).evidence)
  )) {
    return { ok: false, error: 'SELECTED_DASHA_EVIDENCE_UNAVAILABLE' };
  }

  // Extract selected MD/AD evidence
  const selectedEvidence = extractSelectedDashaEvidence(selectedPeriod);
  const mdPlanet = selectedPeriod.mahadasha.planet;
  const adPlanet = selectedPeriod.antardasha.planet;
  const pdPlanet = selectedPeriod.pratyantardashaNode?.planet;
  const relationshipMatchesSelectedPair = !relationshipAssessment ||
    (relationshipAssessment.mdPlanet === mdPlanet && relationshipAssessment.adPlanet === adPlanet);

  // Evaluate each dimension
  const dimensions: Record<WealthDimension, SelectedWealthDimensionActivation> = {
    ACCUMULATION: evaluateDimension(
      'ACCUMULATION', wealthEvidence, selectedEvidence, mdPlanet, adPlanet, pdPlanet,
      relationshipMatchesSelectedPair, relationshipAssessment
    ),
    GAINS: evaluateDimension(
      'GAINS', wealthEvidence, selectedEvidence, mdPlanet, adPlanet, pdPlanet,
      relationshipMatchesSelectedPair, relationshipAssessment
    ),
    FORTUNE: evaluateDimension(
      'FORTUNE', wealthEvidence, selectedEvidence, mdPlanet, adPlanet, pdPlanet,
      relationshipMatchesSelectedPair, relationshipAssessment
    ),
    SPECULATION: evaluateDimension(
      'SPECULATION', wealthEvidence, selectedEvidence, mdPlanet, adPlanet, pdPlanet,
      relationshipMatchesSelectedPair, relationshipAssessment
    )
  };

  // Freeze and return result
  const result: SelectedWealthPeriodActivation = Object.freeze({
    selectedPeriodId: selectedPeriod.selectedPeriodId,
    interval: Object.freeze({
      start: selectedPeriod.interval.start,
      end: selectedPeriod.interval.end
    }),
    temporalRelation: selectedPeriod.temporalRelation,
    dimensions: Object.freeze(dimensions)
  });

  return { ok: true, value: result };
}
