import type {
  DashaHierarchyEvidenceRef,
  DashaHierarchyLevel,
  DashaHierarchyRole
} from './dashaHierarchyTypes';
import { resolveDashaHierarchy } from '../../domain/reasoning/dashaHierarchy';
import type {
  DashaLordRelationshipAssessment
} from '../../domain/reasoning/dashaRelationshipAssessment';
import type {
  DashaHierarchyResolutionStatus,
  SubordinateRefinement,
  ConcurrentChallenge,
  TimingActivationEffect,
  TimingLevel
} from '../../domain/reasoning/reasoningTypes';

export function formatEffectLabel(effect?: TimingActivationEffect | string | null): string {
  switch (effect) {
    case 'ACTIVATES':
      return 'Activates';
    case 'PARTIALLY_ACTIVATES':
      return 'Partially Activates';
    case 'CHALLENGES':
      return 'Challenges';
    case 'DOES_NOT_ACTIVATE':
      return 'Does Not Activate';
    case 'INSUFFICIENT_DATA':
      return 'Insufficient Data';
    case 'RESOLVED':
      return 'Resolved';
    case 'NOT_ASSESSED':
    case 'NOT ASSESSED':
      return 'Not Assessed';
    case 'UNAVAILABLE':
      return 'Unavailable';
    case 'BLOCKED':
      return 'Blocked';
    case 'UNKNOWN':
      return 'Unknown';
    case null:
      return 'Not Assessed';
    default:
      return 'Unknown';
  }
}

export interface DashaPeriodActivations<T> {
  readonly md?: T;
  readonly ad?: T;
  readonly pd?: T;
}

/**
 * Indexes an array of period timing activations into `{ md, ad, pd }`.
 */
export function indexDashaPeriodActivations<T extends { readonly period?: string }>(
  activations?: readonly T[]
): DashaPeriodActivations<T> {
  if (!activations || activations.length === 0) {
    return {};
  }
  let md: T | undefined;
  let ad: T | undefined;
  let pd: T | undefined;
  for (const act of activations) {
    if (act.period === 'MD') {
      if (md !== undefined) {
        throw new Error("Invariant violation: duplicate dasha period 'MD' in timing activations");
      }
      md = act;
    } else if (act.period === 'AD') {
      if (ad !== undefined) {
        throw new Error("Invariant violation: duplicate dasha period 'AD' in timing activations");
      }
      ad = act;
    } else if (act.period === 'PD') {
      if (pd !== undefined) {
        throw new Error("Invariant violation: duplicate dasha period 'PD' in timing activations");
      }
      pd = act;
    }
  }
  return { md, ad, pd };
}

/**
 * Compatibility projection over the domain-owned canonical resolver.
 *
 * The optional relationship argument is easy to omit on rows that require it;
 * those rows then remain UNAVAILABLE. New consumers should call
 * resolveDashaHierarchy directly and provide typed level evidence.
 *
 * @deprecated Compatibility only; do not add new consumers.
 */
export function combineTimingHierarchy(
  primary: TimingActivationEffect,
  modifier: TimingActivationEffect,
  trigger: TimingActivationEffect,
  relationshipAssessment?: DashaLordRelationshipAssessment
): {
  readonly overallEffect: TimingActivationEffect | null;
  readonly resolutionStatus: DashaHierarchyResolutionStatus;
  readonly governingLevel: 'MD';
  readonly dominantLevel: TimingLevel | 'NONE';
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly concurrentChallenge?: ConcurrentChallenge;
  readonly subordinateRefinements: readonly SubordinateRefinement[];
  readonly diagnosticCodes: readonly string[];
} {
  const hierarchy = resolveDashaHierarchy(
    { level: 'MD', effect: primary, evidenceIds: [] },
    { level: 'AD', effect: modifier, evidenceIds: [] },
    { level: 'PD', effect: trigger, evidenceIds: [] },
    relationshipAssessment
  );
  return Object.freeze({
    overallEffect: hierarchy.finalEffect,
    resolutionStatus: hierarchy.resolutionStatus,
    governingLevel: hierarchy.governingLevel,
    dominantLevel: hierarchy.dominantLevel,
    relationshipAssessment: hierarchy.relationshipAssessment,
    concurrentChallenge: hierarchy.concurrentChallenge,
    subordinateRefinements: hierarchy.subordinateRefinements,
    diagnosticCodes: hierarchy.diagnosticCodes
  });
}

/**
 * Builds tag-enriched DashaHierarchyEvidenceRef list and unique evidence IDs.
 */
export function buildHierarchyEvidence(
  mdIds: readonly string[] = [],
  adIds: readonly string[] = [],
  pdIds: readonly string[] = []
): {
  evidence: readonly DashaHierarchyEvidenceRef[];
  evidenceIds: readonly string[];
} {
  const refs: DashaHierarchyEvidenceRef[] = [];
  const idSet = new Set<string>();
  const uniqueIds: string[] = [];

  const addIds = (
    ids: readonly string[],
    level: DashaHierarchyLevel,
    role: DashaHierarchyRole
  ) => {
    for (const id of ids) {
      if (id && typeof id === 'string') {
        refs.push(Object.freeze({ evidenceId: id, level, role }));
        if (!idSet.has(id)) {
          idSet.add(id);
          uniqueIds.push(id);
        }
      }
    }
  };

  addIds(mdIds, 'MAHADASHA', 'PRIMARY');
  addIds(adIds, 'ANTARDASHA', 'MODIFIER');
  addIds(pdIds, 'PRATYANTARDASHA', 'TRIGGER');

  return {
    evidence: Object.freeze(refs),
    evidenceIds: Object.freeze(uniqueIds)
  };
}
