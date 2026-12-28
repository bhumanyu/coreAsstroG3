import type { Planet } from '../../../types';
import type { CareerLordRelationshipSemantic } from '../careerLordRelationshipSemantics';

export const CAREER_NATAL_FOUNDATION_DIMENSIONS = Object.freeze([
  'dignity',
  'combustion',
  'retrogression',
  'affliction',
  'pressure',
  'relationships',
  'mitigation'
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
  readonly effect: CareerNatalFoundationEffect;
  readonly detected: 'DETECTED' | 'NOT_DETECTED' | 'UNKNOWN' | 'NOT_ASSESSED' | 'INVALID';
  readonly requiredForCoverage: boolean;
  readonly sourceReference: CareerNatalFoundationSourceReference;
  readonly sourceOccurrenceIds: readonly string[];
  readonly correlationIdentityKeys: readonly string[];
  readonly diagnosticCodes: readonly string[];
}

export interface CareerNatalModifierReconciliation {
  readonly scope: 'D1';
  readonly dimension: CareerNatalFoundationDimension;
  readonly detected: CareerNatalFoundationAssessment['detected'];
  readonly relevant: 'RELEVANT' | 'UNRELATED' | 'UNKNOWN' | 'NOT_ASSESSED' | 'INVALID';
  readonly eligible: 'ELIGIBLE' | 'INELIGIBLE' | 'NOT_ASSESSED' | 'INVALID';
  readonly applied: 'APPLIED' | 'NOT_APPLIED' | 'NOT_ASSESSED' | 'INVALID';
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
  readonly correlationIdentityKeys: readonly string[];
}

export interface CareerNatalFoundationPlanet {
  readonly scope: 'D1';
  readonly planet: Planet;
  readonly relevance: string;
  readonly assessments: readonly CareerNatalFoundationAssessment[];
  readonly modifiers: readonly CareerNatalModifierReconciliation[];
  readonly relationships: readonly CareerNatalFoundationRelationshipOccurrence[];
  readonly evidenceOccurrences: readonly CareerNatalFoundationEvidenceOccurrence[];
}

export interface CareerNatalFoundationCoverage {
  readonly status: 'FULL' | 'PARTIAL' | 'UNAVAILABLE' | 'INVALID';
  readonly requiredDimensions: typeof CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS;
  readonly applicablePlanetCount: number;
  readonly assessedDimensionCount: number;
  readonly requiredAssessmentCount: number;
}

export interface CareerNatalFoundation {
  readonly scope: 'D1';
  readonly status: 'VALID' | 'PARTIAL' | 'INVALID';
  readonly coverage: CareerNatalFoundationCoverage;
  readonly planets: readonly CareerNatalFoundationPlanet[];
  readonly evidenceOccurrences: readonly CareerNatalFoundationEvidenceOccurrence[];
  readonly evidenceCorrelationGroups: readonly CareerNatalFoundationEvidenceCorrelationGroup[];
  readonly diagnostics: readonly string[];
}

