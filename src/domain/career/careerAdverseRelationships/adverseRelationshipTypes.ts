import type {
  CareerGraphEdgeType,
  CareerGraphProvenance,
  CareerAstroGraph
} from '../careerGraph/careerAstroGraphTypes';
import type { ParticipantId } from '../careerParticipantRoles/participantRoleTypes';

export type AdverseRelationshipClassification =
  | 'STRUCTURAL'
  | 'ADVERSE'
  | 'NON_ADVERSE'
  | 'UNRESOLVED'
  | 'UNAVAILABLE';

export type AdverseRelationshipDirection =
  | 'SOURCE_TO_TARGET'
  | 'TARGET_TO_SOURCE'
  | 'UNDIRECTED'
  | 'BIDIRECTIONAL';

export type AdverseRelationshipAvailability =
  | 'AVAILABLE'
  | 'UNAVAILABLE'
  | 'UNRESOLVED';

export type AdverseRelationshipApprovalStatus = 'PROPOSED' | 'DEFERRED' | 'APPROVED';

export type AdverseRelationshipCandidateClassification = 'STRUCTURAL' | 'ADVERSE';

export type AdverseRelationshipCoreParticipantId = ParticipantId | `HOUSE:${string}`;

export type AdverseRelationshipReciprocity =
  | 'NOT_REQUIRED'
  | 'INTRINSIC'
  | 'REVERSE_EDGE_REQUIRED';

export interface AdverseRelationshipCompositeRule {
  readonly ruleId: string;
  readonly classification: 'ADVERSE';
  readonly approvalStatus: AdverseRelationshipApprovalStatus;
  readonly requiredDirection: AdverseRelationshipDirection;
  readonly requiresExplicitEdgeEvidence: true;
  readonly description: string;
}

export interface AdverseRelationshipTaxonomyEntry {
  readonly taxonomyVersion: string;
  readonly relationshipType: CareerGraphEdgeType;
  readonly classification: 'STRUCTURAL';
  readonly direction: AdverseRelationshipDirection;
  readonly reciprocity: AdverseRelationshipReciprocity;
  readonly approvalStatus: 'PROPOSED' | 'DEFERRED';
  readonly ruleId: string;
  readonly compositeRule?: AdverseRelationshipCompositeRule;
}

export interface AdverseRelationshipEvidence {
  readonly evidenceId: string;
  readonly taxonomyVersion: string;
  readonly relationshipType: CareerGraphEdgeType;
  readonly ruleId: string;
  readonly participantId: ParticipantId;
  readonly coreParticipantId: AdverseRelationshipCoreParticipantId;
  readonly relationshipIdentityKey: string;
  readonly candidateClassification: AdverseRelationshipCandidateClassification;
  readonly direction: AdverseRelationshipDirection;
  readonly availability: AdverseRelationshipAvailability;
  readonly provenance: CareerGraphProvenance;
}

export type AdverseRelationshipDiagnosticCode =
  | 'TAXONOMY_VERSION_UNSUPPORTED'
  | 'RELATIONSHIP_NOT_FOUND'
  | 'RELATIONSHIP_TYPE_MISMATCH'
  | 'EVIDENCE_IDENTITY_MISMATCH'
  | 'PROVENANCE_MISSING'
  | 'PROVENANCE_MISMATCH'
  | 'DIRECTION_MISMATCH'
  | 'RECIPROCITY_MISMATCH'
  | 'PARTICIPANT_NOT_FOUND'
  | 'CORE_PARTICIPANT_NOT_FOUND'
  | 'PARTICIPANT_NOT_IN_RELATIONSHIP'
  | 'APPROVAL_REQUIRED'
  | 'APPROVAL_REFERENCE_MISSING'
  | 'CLASSIFICATION_CONFLICT'
  | 'EVIDENCE_UNAVAILABLE'
  | 'EVIDENCE_UNRESOLVED';

export interface AdverseRelationshipDiagnostic {
  readonly code: AdverseRelationshipDiagnosticCode;
  readonly severity: 'INFO' | 'WARNING' | 'ERROR';
  readonly message: string;
  readonly relationshipIdentityKey?: string;
  readonly evidenceId?: string;
}

export interface AdverseRelationshipTaxonomyApproval {
  readonly taxonomyVersion: string;
  readonly approvedRuleIds: readonly string[];
  readonly decisionReference: string;
  readonly ownerId: string;
  readonly status: AdverseRelationshipApprovalStatus;
  readonly scope: string;
}

export interface AdverseRelationshipValidationResult {
  readonly classification: AdverseRelationshipClassification;
  readonly availability: AdverseRelationshipAvailability;
  readonly accepted: boolean;
  readonly evidence?: AdverseRelationshipEvidence;
  readonly relationshipIdentityKey?: string;
  readonly diagnostics: readonly AdverseRelationshipDiagnostic[];
}

export interface ValidateAdverseRelationshipInput {
  readonly graph: CareerAstroGraph;
  readonly evidence: AdverseRelationshipEvidence;
  readonly approval?: AdverseRelationshipTaxonomyApproval;
}
