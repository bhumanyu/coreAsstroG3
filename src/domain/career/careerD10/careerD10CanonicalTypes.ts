import type {
  CareerD10QualificationEffect,
  CareerD10QualificationDirection,
  CareerD10QualificationStrength,
  CareerD10EvidenceRole,
  CareerD10HouseRole,
  CareerD10FactDiagnostic,
  CareerD10DimensionCoverage
} from './careerD10QualificationTypes';

import type {
  CareerExpression
} from '../careerExpression';

import type {
  CareerStructuralDirection,
  CareerStructuralStrength
} from '../careerStructuralReasoning';

import type {
  Planet
} from '../../../types';

/**
 * Canonical availability status for D10 data.
 */
export const D10_AVAILABILITY = Object.freeze([
  'AVAILABLE', 'UNAVAILABLE'
] as const);
export type CareerD10CanonicalAvailability = typeof D10_AVAILABILITY[number];

/**
 * Canonical relationship type for D10 qualification.
 */
export const D10_RELATIONSHIPS = Object.freeze([
  'REINFORCES', 'QUALIFIES', 'MODIFIES', 'CONFLICTS', 'PRESERVES', 'UNAVAILABLE'
] as const);
export type CareerD10CanonicalRelationship = typeof D10_RELATIONSHIPS[number];

/**
 * Canonical provenance for D10 evidence.
 * Tracks the source of evidence and its relationship to natal analysis.
 */
export interface CareerD10CanonicalProvenance {
  readonly source: 'C10_D10';
  readonly ruleIds: readonly string[];
  readonly sourceIds: readonly string[];
  /** Canonical semantic identityKey references; empty when no natal roots are explicitly linked. */
  readonly natalRootIds: readonly string[];
}

/**
 * Canonical evidence for D10 qualification.
 * Each evidence item has an identityKey (semantic identity) and id (occurrence identity).
 */
export interface CareerD10CanonicalEvidence {
  readonly identityKey: string;
  readonly id: string;
  readonly role: CareerD10EvidenceRole;
  readonly direction: CareerD10QualificationDirection;
  readonly d10Effect: CareerD10QualificationEffect;
  readonly d10Strength: CareerD10QualificationStrength;
  readonly weight: number;
  readonly statement: string;
  readonly sourceIds: readonly string[];
  readonly provenance: CareerD10CanonicalProvenance;
  /**
   * Evidence kind: all canonical D10 evidence is projected as OCCURRENCE records.
   * The original raw evidence IDs (e.g., CAREER_D10_QUAL:*) are preserved in sourceIds and provenance
   * for traceability. Resolution namespace IDs are no longer distinguished as a separate kind.
   */
  readonly evidenceKind: 'OCCURRENCE';
}

/**
 * Canonical conflict for D10 evidence.
 * Represents conflicts between supporting and challenging evidence for the same identity.
 */
export interface CareerD10Conflict {
  readonly identityKey: string;
  readonly supportEvidenceIds: readonly string[];
  readonly challengeEvidenceIds: readonly string[];
  readonly supportWeight: number;
  readonly challengeWeight: number;
  readonly statement: string;
}

/**
 * Per P2-11C Gate 4 (Fix for commit 83556417): Mapping status for C8→C10 expression resolution.
 */
export type C8ToC10MappingStatus = 'RESOLVED' | 'UNMAPPED' | 'AMBIGUOUS';

/**
 * Per P2-11C Gate 4 Finding 1: Mapping granularity for C8→C10 expression resolution.
 *
 * MODE: Many-to-one mapping where multiple canonical types map to the same C10 mode.
 * The representative-type bridge is only defensible at mode granularity.
 * EXPRESSION_TYPE: One-to-one mapping where the canonical type maps exactly to a C10 mode.
 */
export type C8ToC10MappingGranularity = 'MODE' | 'EXPRESSION_TYPE';

/**
 * Per P2-11C Gate 4 (Fix for commit 83556417): Canonical expression qualification with typed mapping outcome.
 *
 * D10 qualifies existing C8 expressions; it never creates new ones.
 * This type includes mappingStatus and mappingDiagnostic for UNMAPPED/AMBIGUOUS outcomes.
 *
 * expression: The original expression (or null if the expression reference was lost during resolution)
 * mappingGranularity: Indicates whether the mapping is at mode granularity (many-to-one) or expression type granularity (one-to-one)
 */
export interface CareerD10ExpressionQualificationCanonical {
  readonly expressionId: string;
  readonly expression: CareerExpression | null;
  readonly qualified: boolean;
  readonly effect: CareerD10QualificationEffect;
  readonly direction: CareerD10QualificationDirection;
  readonly strength: CareerD10QualificationStrength;
  readonly dimensionCoverage?: CareerD10DimensionCoverage;
  readonly evidence: readonly CareerD10CanonicalEvidence[];
  readonly mappingStatus?: C8ToC10MappingStatus;
  readonly mappingDiagnostic?: string;
  readonly mappingGranularity?: C8ToC10MappingGranularity;
  readonly statement: string;
}

/**
 * Canonical D10 analysis result.
 * This is the adapter-only output that wraps the existing C10 semantic engine.
 * Does NOT include dasha/timing/C11 fields (no dashaEffect, no timing, no finalConclusion).
 */
export interface CareerD10CanonicalAnalysis {
  readonly availability: CareerD10CanonicalAvailability;
  readonly natalDirection: CareerStructuralDirection;
  readonly natalStrength: CareerStructuralStrength;
  readonly d10Effect: CareerD10QualificationEffect;
  readonly d10Direction: CareerD10QualificationDirection;
  readonly d10Strength: CareerD10QualificationStrength;
  readonly qualifiedDirection: CareerD10QualificationDirection;
  readonly qualifiedStrength: CareerD10QualificationStrength;
  readonly natalPromisePreserved: boolean;
  readonly relationship: CareerD10CanonicalRelationship;
  readonly evidence: readonly CareerD10CanonicalEvidence[];
  readonly conflicts: readonly CareerD10Conflict[];
  readonly diagnostics?: readonly CareerD10FactDiagnostic[];
  readonly expressionQualifications: readonly CareerD10ExpressionQualificationCanonical[];
  /** Aggregate of explicit canonical root identityKey references from D10 evidence. */
  readonly rootEvidenceIds: readonly string[];
  readonly statement: string;
}
