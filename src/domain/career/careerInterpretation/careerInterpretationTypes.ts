import type { CareerFinalSynthesisResult } from '../careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerExpressionCanonicalResult } from '../careerExpression/careerExpressionTypes';
import type { CareerDashaCanonicalAnalysis } from '../careerDasha/careerDashaCanonicalTypes';
import type { CareerD10CanonicalAnalysis } from '../careerD10/careerD10CanonicalTypes';
import type { CanonicalEvidenceAccounting, EvidenceClassificationConflict } from '../../reasoning/evidenceAccountingTypes';

export const CAREER_INTERPRETATION_VERSION = 'P4-INTERPRETATION-V1' as const;
export type InterpretationAvailability = 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' | 'INSUFFICIENT';
export type InterpretationSource = 'C11' | 'C8' | 'C9' | 'C10' | 'TRANSIT';
export interface CareerInterpretationInput {
  readonly canonicalC11: CareerFinalSynthesisResult | null;
  readonly canonicalC8?: CareerExpressionCanonicalResult | null;
  readonly canonicalC9?: CareerDashaCanonicalAnalysis | null;
  readonly canonicalD10?: CareerD10CanonicalAnalysis | null;
  readonly currentPressure?: CareerFinalSynthesisResult['currentPressure'] | null;
  readonly accounting?: readonly CanonicalEvidenceAccounting[];
  readonly classificationConflicts?: readonly EvidenceClassificationConflict[];
  /** Upstream canonical-source failures already isolated by the production orchestrator. */
  readonly sourceDiagnostics?: readonly CareerInterpretationDiagnosticCode[];
}
export type CareerInterpretationDiagnosticCode =
  | 'P4_C11_UNAVAILABLE' | 'P4_CANONICAL_INPUT_MISSING'
  | 'P4_CANONICAL_SOURCE_INVALID' | 'P4_CLAIM_SOURCE_UNRESOLVED'
  | 'P4_EVIDENCE_IDENTITY_UNRESOLVED' | 'P4_OCCURRENCE_REFERENCE_INVALID'
  | 'P4_RELATIONSHIP_NOT_ESTABLISHED' | 'P4_NATAL_AUTHORITY_PROTECTED'
  | 'P4_D10_QUALIFICATION_ONLY' | 'P4_ACTIVATION_INCOMPLETE'
  | 'P4_EXPRESSION_INCOMPLETE' | 'P4_NARRATIVE_CLAIM_REJECTED'
  | 'P4_NARRATIVE_CONTRADICTION' | 'P4_AI_OUTPUT_REJECTED'
  | 'P4_DETERMINISTIC_FALLBACK_USED';
export type RelationshipKind = 'SUPPORTS' | 'QUALIFIES' | 'CHALLENGES' | 'REFINES' | 'ACTIVATES' | 'DOES_NOT_ESTABLISH' | 'INCOMPLETE' | 'UNAVAILABLE';
export type ClaimKind = 'FOUNDATION' | 'SUPPORT' | 'CHALLENGE' | 'QUALIFICATION' | 'EXPRESSION' | 'ACTIVATION' | 'TIMING' | 'LIMITATION' | 'OVERALL_CONCLUSION';
export type ClaimStatus = 'ESTABLISHED' | 'PARTIAL' | 'UNAVAILABLE' | 'INSUFFICIENT';
export type LimitationCode = 'NATAL_ASSESSMENT_PARTIAL' | 'EXPRESSION_ASSESSMENT_INCOMPLETE' | 'DASHA_ACTIVATION_INCOMPLETE' | 'D10_UNAVAILABLE' | 'D10_ASSESSMENT_PARTIAL' | 'TRANSIT_UNAVAILABLE' | 'C11_EVIDENCE_INCOMPLETE' | 'EVIDENCE_CLASSIFICATION_CONFLICT' | 'SOURCE_PROVENANCE_INCOMPLETE';
export interface InterpretationReference {
  readonly source: InterpretationSource;
  readonly field: string;
}
export interface InterpretationRelationship {
  readonly id: string;
  readonly kind: RelationshipKind;
  readonly sourceAssessment: InterpretationSource;
  readonly targetAssessment: InterpretationSource;
  readonly canonicalSourceReferences: readonly InterpretationReference[];
  readonly evidenceIdentityKeys: readonly string[];
  readonly occurrenceIds: readonly string[];
  readonly limitations: readonly LimitationCode[];
}
export interface InterpretationClaim {
  readonly id: string;
  readonly kind: ClaimKind;
  readonly status: ClaimStatus;
  readonly statementCode: string;
  readonly canonicalSourceReferences: readonly InterpretationReference[];
  readonly evidenceIdentityKeys: readonly string[];
  readonly occurrenceIds: readonly string[];
  readonly relationshipIds: readonly string[];
  readonly limitationCodes: readonly LimitationCode[];
  readonly parameters: Readonly<Record<string, string | number | boolean>>;
}
export interface InterpretationLimitation {
  readonly code: LimitationCode;
  readonly affectedAssessment: InterpretationSource;
  readonly explanationCode: LimitationCode;
  readonly canonicalSourceReferences: readonly InterpretationReference[];
  readonly evidenceIdentityKeys: readonly string[];
  /** Actual claim IDs, scoped to this interpretation, never free-form prose. */
  readonly preventsClaims: readonly string[];
}
export interface CareerInterpretationNarrativeSection {
  readonly sectionId: string;
  readonly title: string;
  readonly status: InterpretationAvailability;
  readonly headline?: string;
  readonly paragraphs: readonly string[];
  readonly claimIds: readonly string[];
  readonly limitationCodes: readonly LimitationCode[];
}
export interface CareerIntegratedNarrative {
  readonly headline: string;
  readonly summary: string;
  readonly sections: readonly CareerInterpretationNarrativeSection[];
  readonly overallExplanation: string;
  readonly limitations: readonly string[];
}
export interface CareerIntegratedInterpretationResult {
  readonly schemaVersion: 'CAREER_INTERPRETATION_V1';
  readonly interpretationVersion: typeof CAREER_INTERPRETATION_VERSION;
  readonly availability: InterpretationAvailability;
  readonly canonicalConclusion: CareerFinalSynthesisResult | null;
  readonly foundation: Readonly<Pick<CareerFinalSynthesisResult, 'natalDirection' | 'natalStrength'>> | null;
  readonly expression: CareerExpressionCanonicalResult | null;
  readonly activation: CareerDashaCanonicalAnalysis | null;
  readonly d10: CareerD10CanonicalAnalysis | null;
  readonly transit: CareerFinalSynthesisResult['currentPressure'] | null;
  readonly relationships: readonly InterpretationRelationship[];
  readonly claims: readonly InterpretationClaim[];
  readonly evidenceReferences: readonly CanonicalEvidenceAccounting[];
  readonly limitations: readonly InterpretationLimitation[];
  readonly narrative: CareerIntegratedNarrative;
  readonly diagnostics: readonly CareerInterpretationDiagnosticCode[];
}
