import type { CareerTimingActivation } from '../../domain/career/careerTypes';
import type {
  ConcurrentChallenge,
  DashaHierarchyResolutionStatus,
  SubordinateRefinement,
  TimingActivationEffect,
  TimingLevel
} from '../../domain/reasoning/reasoningTypes';
import type { DashaLordRelationshipAssessment } from '../../domain/reasoning/dashaRelationshipAssessment';

export type DashaHierarchyLevel = 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';

export type DashaHierarchyRole = 'PRIMARY' | 'MODIFIER' | 'TRIGGER';

export const DASHA_HIERARCHY_ROLE: Readonly<Record<DashaHierarchyLevel, DashaHierarchyRole>> = Object.freeze({
  MAHADASHA: 'PRIMARY',
  ANTARDASHA: 'MODIFIER',
  PRATYANTARDASHA: 'TRIGGER'
});

export interface DashaHierarchyEvidenceRef {
  readonly evidenceId: string;
  readonly level: DashaHierarchyLevel;
  readonly role: DashaHierarchyRole;
}

export interface DashaCareerHierarchySynthesis {
  readonly primary: CareerTimingActivation;
  readonly modifier: CareerTimingActivation;
  readonly trigger: CareerTimingActivation;
  readonly overallEffect: TimingActivationEffect | null;
  readonly resolutionStatus: DashaHierarchyResolutionStatus;
  readonly governingLevel: 'MD';
  readonly dominantLevel: TimingLevel | 'NONE';
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly concurrentChallenge?: ConcurrentChallenge;
  readonly subordinateRefinements: readonly SubordinateRefinement[];
  readonly diagnosticCodes: readonly string[];
  readonly evidence: readonly DashaHierarchyEvidenceRef[];
  readonly evidenceIds: readonly string[];
  readonly traceability?: 'RESOLVED' | 'DEGRADED';
  readonly summary: string;
}

export interface DashaWealthDimensionHierarchy {
  readonly dimension: 'ACCUMULATION' | 'GAINS' | 'FORTUNE' | 'SPECULATION';
  readonly primary: TimingActivationEffect;
  readonly modifier: TimingActivationEffect;
  readonly trigger: TimingActivationEffect;
  readonly overallEffect: TimingActivationEffect | null;
  readonly resolutionStatus: DashaHierarchyResolutionStatus;
  readonly governingLevel: 'MD';
  readonly dominantLevel: TimingLevel | 'NONE';
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly concurrentChallenge?: ConcurrentChallenge;
  readonly subordinateRefinements: readonly SubordinateRefinement[];
  readonly diagnosticCodes: readonly string[];
  readonly evidence: readonly DashaHierarchyEvidenceRef[];
  readonly evidenceIds: readonly string[];
}

export interface DashaWealthHierarchySynthesis {
  readonly dimensions: readonly DashaWealthDimensionHierarchy[];
  readonly evidence: readonly DashaHierarchyEvidenceRef[];
  readonly evidenceIds: readonly string[];
  readonly traceability?: 'RESOLVED' | 'DEGRADED';
  readonly summary: string;
}
