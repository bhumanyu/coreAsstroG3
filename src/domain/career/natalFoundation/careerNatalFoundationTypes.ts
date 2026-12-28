import type { Planet } from '../../../types';
import type { CareerLordRelationshipSemantic } from '../careerLordRelationshipSemantics';

export const CAREER_NATAL_FOUNDATION_DIMENSIONS = Object.freeze([
  'dignity',
  'combustion',
  'retrogression',
  'affliction',
  'pressure',
  'relationships',
  'beneficSupport'
] as const);

export type CareerNatalFoundationDimension =
  typeof CAREER_NATAL_FOUNDATION_DIMENSIONS[number];

export const CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS = Object.freeze([
  'dignity',
  'combustion',
  'retrogression',
  'pressure'
] as const satisfies readonly CareerNatalFoundationDimension[]);

export type CareerNatalFoundationAssessmentState =
  | 'ASSESSED_POSITIVE'
  | 'ASSESSED_NEGATIVE'
  | 'ASSESSED_NEUTRAL'
  | 'UNKNOWN'
  | 'NOT_ASSESSED'
  | 'INVALID';

export type CareerNatalFoundationEffect =
  | 'SUPPORT'
  | 'CHALLENGE'
  | 'NEUTRAL'
  | 'MIXED'
  | 'UNAVAILABLE';

export type CareerNatalFoundationSourceCoverage =
  | 'COMPLETE'
  | 'PARTIAL'
  | 'UNAVAILABLE'
  | 'INVALID'
  | 'NOT_APPLICABLE';

export interface CareerNatalFoundationSourceReference {
  readonly producer: 'C4' | 'C6' | 'C7';
  readonly path: string;
  readonly planet?: Planet;
  /** Present only when supplied by the existing producer; never synthesized here. */
  readonly occurrenceId?: string;
}

export interface CareerNatalFoundationAssessment {
  readonly scope: 'D1';
  readonly dimension: CareerNatalFoundationDimension;
  readonly state: CareerNatalFoundationAssessmentState;
  readonly value?: string;
  readonly reportedValue?: string;
  readonly effect: CareerNatalFoundationEffect;
  readonly detected: 'DETECTED' | 'NOT_DETECTED' | 'UNKNOWN' | 'NOT_ASSESSED' | 'INVALID';
  readonly requiredForCoverage: boolean;
  readonly sourceCoverage: CareerNatalFoundationSourceCoverage;
  readonly sourceReference: CareerNatalFoundationSourceReference;
  readonly sourceOccurrenceIds: readonly string[];
  readonly correlationIdentityKeys: readonly string[];
  readonly diagnosticCodes: readonly string[];
}

export interface CareerNatalModifierReconciliation {
  readonly scope: 'D1';
  readonly dimension: CareerNatalFoundationDimension;
  readonly detected: CareerNatalFoundationAssessment['detected'];
  readonly conditionRelevance: 'RELEVANT_CONDITION' | 'NOT_RELEVANT' | 'UNASSESSED';
  readonly eligible: 'NOT_ASSESSED';
  readonly applied: 'NOT_ASSESSED';
  readonly sourceReference: CareerNatalFoundationSourceReference;
  readonly sourceOccurrenceIds: readonly string[];
  readonly correlationIdentityKeys: readonly string[];
  readonly diagnosticCodes: readonly string[];
}

export interface CareerNatalFoundationEvidenceOccurrence {
  readonly occurrenceId: string;
  readonly direction: string;
  readonly role: string;
  readonly weight: number;
  readonly statement: string;
  readonly correlationIdentityKeys: readonly string[];
}

export interface CareerNatalFoundationEvidenceCorrelationGroup {
  readonly identityKey: string;
  readonly occurrences: readonly {
    readonly occurrenceId: string;
    readonly sourceOccurrenceIds: readonly string[];
    readonly layer: string;
    readonly direction: string;
    readonly weight: number;
    readonly statement: string;
  }[];
}

export interface CareerNatalFoundationRelationshipOccurrence {
  readonly sourceOccurrenceId?: string;
  readonly occurrenceId?: string;
  readonly planet: Planet;
  readonly house: number;
  readonly lordshipRole: string;
  readonly relationship: CareerLordRelationshipSemantic;
  readonly sourceStatus: 'VALID' | 'MISSING' | 'DANGLING' | 'CONFLICTING' | 'DUPLICATE';
  readonly correlationIdentityKeys: readonly string[];
}

export type CareerNatalThemeKind =
  | 'PROFESSION_GAINS_CONNECTION'
  | 'EMPLOYMENT_GAINS_CONNECTION'
  | 'EIGHTH_HOUSE_COUNTER_INDICATION'
  | 'PLANETARY_CONDITION_CONTEXT';

export interface CareerNatalTheme {
  readonly kind: CareerNatalThemeKind;
  readonly supportingOccurrenceIds: readonly string[];
  readonly challengingOccurrenceIds: readonly string[];
  readonly contextualOccurrenceIds: readonly string[];
  readonly correlationIdentityKeys: readonly string[];
}

export interface CareerNatalFoundationPlanet {
  readonly scope: 'D1';
  readonly planet: Planet;
  readonly relevance: 'RELEVANT' | 'UNKNOWN';
  readonly assessments: readonly CareerNatalFoundationAssessment[];
  readonly modifiers: readonly CareerNatalModifierReconciliation[];
  readonly relationships: readonly CareerNatalFoundationRelationshipOccurrence[];
  readonly evidenceOccurrences: readonly CareerNatalFoundationEvidenceOccurrence[];
}

export interface CareerNatalFoundationCoverage {
  readonly status: 'FULL' | 'PARTIAL' | 'UNAVAILABLE' | 'INVALID';
  readonly requiredDimensions: typeof CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS;
  readonly applicablePlanetCount: number;
  readonly unknownRelevancePlanetCount: number;
  readonly assessedDimensionCount: number;
  readonly incompleteSourceAssessmentCount: number;
  readonly requiredAssessmentCount: number;
}

export interface CareerNatalFoundation {
  readonly scope: 'D1';
  readonly status: 'VALID' | 'PARTIAL' | 'INVALID';
  readonly coverage: CareerNatalFoundationCoverage;
  readonly planets: readonly CareerNatalFoundationPlanet[];
  readonly evidenceOccurrences: readonly CareerNatalFoundationEvidenceOccurrence[];
  readonly evidenceCorrelationGroups: readonly CareerNatalFoundationEvidenceCorrelationGroup[];
  readonly themes: readonly CareerNatalTheme[];
  readonly diagnostics: readonly string[];
}

