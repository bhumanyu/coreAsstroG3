import type {
  AdverseRelationshipDiagnostic,
  AdverseRelationshipDiagnosticCode
} from './adverseRelationshipTypes';

export const ADVERSE_RELATIONSHIP_DIAGNOSTIC_CODES = Object.freeze({
  TAXONOMY_VERSION_UNSUPPORTED: 'TAXONOMY_VERSION_UNSUPPORTED',
  RELATIONSHIP_NOT_FOUND: 'RELATIONSHIP_NOT_FOUND',
  RELATIONSHIP_TYPE_MISMATCH: 'RELATIONSHIP_TYPE_MISMATCH',
  EVIDENCE_IDENTITY_MISMATCH: 'EVIDENCE_IDENTITY_MISMATCH',
  PROVENANCE_MISSING: 'PROVENANCE_MISSING',
  PROVENANCE_MISMATCH: 'PROVENANCE_MISMATCH',
  DIRECTION_MISMATCH: 'DIRECTION_MISMATCH',
  RECIPROCITY_MISMATCH: 'RECIPROCITY_MISMATCH',
  PARTICIPANT_NOT_FOUND: 'PARTICIPANT_NOT_FOUND',
  CORE_PARTICIPANT_NOT_FOUND: 'CORE_PARTICIPANT_NOT_FOUND',
  CORE_PARTICIPANT_NOT_PLANET: 'CORE_PARTICIPANT_NOT_PLANET',
  PARTICIPANT_NOT_IN_RELATIONSHIP: 'PARTICIPANT_NOT_IN_RELATIONSHIP',
  APPROVAL_REQUIRED: 'APPROVAL_REQUIRED',
  APPROVAL_REFERENCE_MISSING: 'APPROVAL_REFERENCE_MISSING',
  CLASSIFICATION_CONFLICT: 'CLASSIFICATION_CONFLICT',
  EVIDENCE_UNAVAILABLE: 'EVIDENCE_UNAVAILABLE',
  EVIDENCE_UNRESOLVED: 'EVIDENCE_UNRESOLVED'
} satisfies Record<AdverseRelationshipDiagnosticCode, AdverseRelationshipDiagnosticCode>);

export function createAdverseRelationshipDiagnostic(
  code: AdverseRelationshipDiagnosticCode,
  message: string,
  options: {
    readonly severity?: AdverseRelationshipDiagnostic['severity'];
    readonly relationshipIdentityKey?: string;
    readonly evidenceId?: string;
  } = {}
): AdverseRelationshipDiagnostic {
  return Object.freeze({
    code,
    severity: options.severity ?? 'WARNING',
    message,
    ...(options.relationshipIdentityKey ? { relationshipIdentityKey: options.relationshipIdentityKey } : {}),
    ...(options.evidenceId ? { evidenceId: options.evidenceId } : {})
  });
}
