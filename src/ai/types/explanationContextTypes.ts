import type { AiCareerCanonicalC11Fact, AiEvidence, AiLifeAnalysisProjection, CareerWealthFinalSynthesisFact } from './aiContextTypes';
import type { AiTask } from './aiRequestTypes';

export const EXPLANATION_CONTEXT_VERSION = 'AI-01-v1' as const;
export type ExplanationOwner = 'CAREER' | 'WEALTH' | 'LIFE_THEME' | 'DASHA';
export type ExplanationAssessmentStatus = 'EVALUATED' | 'CONDITIONAL' | 'UNAVAILABLE' | 'INSUFFICIENT_DATA' | 'PARTIAL';
export type ExplanationCanonicalConclusion =
  | ({ readonly sourceModule: 'C11' } & AiCareerCanonicalC11Fact)
  | ({ readonly sourceModule: 'CW-05' } & CareerWealthFinalSynthesisFact)
  | ({ readonly sourceModule: 'LIFE_ANALYSIS' } & AiLifeAnalysisProjection);

// Assessment IDs are finding:assessment:<owner>:<assessment-key>.
// Evidence IDs are finding:evidence:<encoded occurrence ID>. Identity aliases
// are provenance, not separate finding IDs. Relationships target these nodes.
export type ExplanationAssessmentId = `finding:assessment:${string}`;
export type ExplanationEvidenceId = `finding:evidence:${string}`;
export type ExplanationFinding =
  | { readonly id: ExplanationAssessmentId; readonly kind: 'ASSESSMENT'; readonly owner: ExplanationOwner; readonly assessmentStatus: ExplanationAssessmentStatus; readonly statement: string }
  | { readonly id: ExplanationEvidenceId; readonly kind: 'EVIDENCE'; readonly owner: ExplanationOwner; readonly evidence: AiEvidence };
export interface ExplanationRelationship {
  readonly sourceFindingId: ExplanationEvidenceId;
  readonly targetFindingId: ExplanationAssessmentId;
  readonly type: 'SUPPORTS' | 'CHALLENGES' | 'QUALIFIES' | 'MODIFIES' | 'DOES_NOT_ESTABLISH';
  readonly evidenceId: string;
}
export interface ExplanationRule {
  readonly ruleId: string;
  /** Explicit rule-to-finding links only; aggregate rule lists do not prove individual assessment linkage. */
  readonly findingIds: readonly (ExplanationAssessmentId | ExplanationEvidenceId)[];
}
export interface ExplanationConstraints {
  readonly authoritative: true;
  readonly allowProviderAddedFindings: false;
  readonly allowProviderAddedRelationships: false;
  readonly allowPredictionsOrRecommendations: false;
}
export type ExplanationEvidenceExclusionReason = 'OWNER_MISSING' | 'OWNER_AMBIGUOUS' | 'TASK_SCOPE_MISMATCH' | 'DUPLICATE_EVIDENCE_CONFLICT' | 'SUPPLEMENTAL_EVIDENCE_TRUNCATED';
export interface ExplanationDiagnostic {
  readonly code: 'MISSING_CANONICAL_CONCLUSION' | 'CANONICAL_CONCLUSION_NOT_DEFINED_FOR_TASK' | 'OWNER_MISSING' | 'OWNER_AMBIGUOUS' | 'TASK_SCOPE_MISMATCH' | 'DUPLICATE_EVIDENCE_CONFLICT' | 'SUPPLEMENTAL_EVIDENCE_TRUNCATED' | 'ASSESSMENT_LINK_UNRESOLVED' | 'RULE_LINK_UNRESOLVED' | 'RULE_EVIDENCE_NOT_SELECTED' | 'SELECTED_PERIOD_REFERENCE_MISMATCH' | 'SELECTION_ENDPOINT_OMITTED' | 'SELECTION_RULE_OMITTED';
  readonly evidenceId?: string;
  readonly ruleId?: string;
  readonly exclusionReasons?: readonly ExplanationEvidenceExclusionReason[];
  readonly relatedEvidenceIds?: readonly string[];
  readonly detail?: string;
}
export interface ExplanationContext {
  readonly schemaVersion: typeof EXPLANATION_CONTEXT_VERSION;
  readonly task: AiTask;
  readonly ruleVersion: string;
  readonly interpretationPolicyVersion: string;
  readonly canonicalConclusion: ExplanationCanonicalConclusion | null;
  /** Explicit period classification for retained occurrences; absent outside selected-period tasks. */
  readonly selectedPeriodReferences?: readonly { readonly evidenceId: string; readonly effect: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' }[];
  readonly constraints: ExplanationConstraints;
  readonly rules: readonly ExplanationRule[];
  readonly findings: readonly ExplanationFinding[];
  readonly relationships: readonly ExplanationRelationship[];
  readonly diagnostics: readonly ExplanationDiagnostic[];
}
