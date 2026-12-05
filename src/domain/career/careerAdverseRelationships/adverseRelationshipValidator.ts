import type {
  CareerAstroGraph,
  CareerGraphEdge,
  CareerGraphProvenance
} from '../careerGraph/careerAstroGraphTypes';
import {
  buildAdverseRelationshipEvidenceId
} from './adverseRelationshipEvidence';
import {
  createAdverseRelationshipDiagnostic
} from './adverseRelationshipDiagnostics';
import {
  ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
  getAdverseRelationshipTaxonomyEntry
} from './adverseRelationshipTaxonomy';
import type {
  AdverseRelationshipAvailability,
  AdverseRelationshipClassification,
  AdverseRelationshipDiagnostic,
  AdverseRelationshipTaxonomyApproval,
  AdverseRelationshipValidationResult,
  ValidateAdverseRelationshipInput
} from './adverseRelationshipTypes';

function sortedUnique(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

function sameStrings(left: readonly string[], right: readonly string[]): boolean {
  const a = sortedUnique(left);
  const b = sortedUnique(right);
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function provenanceIsWellFormed(provenance: CareerGraphProvenance): boolean {
  return Array.isArray(provenance.sourceIds) &&
    provenance.sourceIds.length > 0 &&
    provenance.sourceIds.every(value => typeof value === 'string' && value.length > 0) &&
    Array.isArray(provenance.ruleIds) &&
    provenance.ruleIds.length > 0 &&
    provenance.ruleIds.every(value => typeof value === 'string' && value.length > 0) &&
    Array.isArray(provenance.parentIds) &&
    provenance.parentIds.every(value => typeof value === 'string' && value.length > 0);
}

function provenanceMatches(
  evidence: CareerGraphProvenance,
  edge: CareerGraphProvenance
): boolean {
  return sameStrings(evidence.sourceIds, edge.sourceIds) &&
    sameStrings(evidence.ruleIds, edge.ruleIds) &&
    sameStrings(evidence.parentIds, edge.parentIds);
}

function result(
  classification: AdverseRelationshipClassification,
  availability: AdverseRelationshipAvailability,
  evidence: ValidateAdverseRelationshipInput['evidence'],
  diagnostics: readonly AdverseRelationshipDiagnostic[]
): AdverseRelationshipValidationResult {
  return Object.freeze({
    classification,
    availability,
    accepted: classification === 'ADVERSE',
    evidence,
    relationshipIdentityKey: evidence.relationshipIdentityKey,
    diagnostics: Object.freeze([...diagnostics].sort((a, b) => a.code.localeCompare(b.code)))
  });
}

function unresolved(
  input: ValidateAdverseRelationshipInput,
  code: AdverseRelationshipDiagnostic['code'],
  message: string
): AdverseRelationshipValidationResult {
  return result(
    'UNRESOLVED',
    'UNRESOLVED',
    input.evidence,
    [createAdverseRelationshipDiagnostic(code, message, {
      relationshipIdentityKey: input.evidence.relationshipIdentityKey,
      evidenceId: input.evidence.evidenceId
    })]
  );
}

function validateApprovedAdverseRule(
  evidence: ValidateAdverseRelationshipInput['evidence'],
  approval: AdverseRelationshipTaxonomyApproval | undefined
): AdverseRelationshipDiagnostic | undefined {
  if (!approval || approval.status !== 'APPROVED') {
    return createAdverseRelationshipDiagnostic(
      'APPROVAL_REQUIRED',
      'The adverse-relationship rule is proposed or deferred and cannot produce an ADVERSE classification.',
      { relationshipIdentityKey: evidence.relationshipIdentityKey, evidenceId: evidence.evidenceId }
    );
  }
  if (approval.taxonomyVersion !== evidence.taxonomyVersion) {
    return createAdverseRelationshipDiagnostic(
      'TAXONOMY_VERSION_UNSUPPORTED',
      'Approval taxonomy version does not match the evidence taxonomy version.',
      { relationshipIdentityKey: evidence.relationshipIdentityKey, evidenceId: evidence.evidenceId }
    );
  }
  if (!approval.ownerReference?.trim() || !approval.ownerId?.trim()) {
    return createAdverseRelationshipDiagnostic(
      'APPROVAL_REFERENCE_MISSING',
      'Approved adverse rules require a durable owner reference and owner identifier.',
      { relationshipIdentityKey: evidence.relationshipIdentityKey, evidenceId: evidence.evidenceId }
    );
  }
  return undefined;
}

export function validateAdverseRelationshipEvidence(
  input: ValidateAdverseRelationshipInput
): AdverseRelationshipValidationResult {
  const { evidence, graph } = input;

  if (evidence.availability === 'UNAVAILABLE') {
    return result('UNAVAILABLE', 'UNAVAILABLE', evidence, [
      createAdverseRelationshipDiagnostic('EVIDENCE_UNAVAILABLE', 'Required relationship evidence is unavailable.', {
        relationshipIdentityKey: evidence.relationshipIdentityKey,
        evidenceId: evidence.evidenceId
      })
    ]);
  }
  if (evidence.availability === 'UNRESOLVED') {
    return result('UNRESOLVED', 'UNRESOLVED', evidence, [
      createAdverseRelationshipDiagnostic('EVIDENCE_UNRESOLVED', 'Relationship evidence has not been resolved.', {
        relationshipIdentityKey: evidence.relationshipIdentityKey,
        evidenceId: evidence.evidenceId
      })
    ]);
  }

  const entry = getAdverseRelationshipTaxonomyEntry(evidence.relationshipType, evidence.taxonomyVersion);
  if (!entry || evidence.taxonomyVersion !== ADVERSE_RELATIONSHIP_TAXONOMY_VERSION) {
    return unresolved(input, 'TAXONOMY_VERSION_UNSUPPORTED', 'No registered taxonomy entry exists for this type and version.');
  }

  const relationship = graph.edges.find(edge => edge.identityKey === evidence.relationshipIdentityKey);
  if (!relationship) {
    return unresolved(input, 'RELATIONSHIP_NOT_FOUND', 'Evidence relationship identity does not resolve to an edge in the supplied graph.');
  }
  if (relationship.type !== evidence.relationshipType) {
    return unresolved(input, 'RELATIONSHIP_TYPE_MISMATCH', 'Resolved graph edge type differs from the evidence relationship type.');
  }
  if (evidence.direction !== entry.direction) {
    return unresolved(input, 'DIRECTION_MISMATCH', 'Evidence direction does not match the versioned taxonomy entry.');
  }
  if (evidence.evidenceId !== buildAdverseRelationshipEvidenceId({
    taxonomyVersion: evidence.taxonomyVersion,
    ruleId: evidence.ruleId,
    participantId: evidence.participantId,
    coreParticipantId: evidence.coreParticipantId,
    relationshipIdentityKey: evidence.relationshipIdentityKey
  })) {
    return unresolved(input, 'EVIDENCE_IDENTITY_MISMATCH', 'Evidence ID does not match its semantic identity components.');
  }

  const graphNodes = new Map(graph.nodes.map(node => [node.nodeId, node]));
  const participant = graphNodes.get(evidence.participantId);
  if (!participant || participant.type !== 'PLANET') {
    return unresolved(input, 'PARTICIPANT_NOT_FOUND', 'Participant is not a planet node in the supplied graph.');
  }
  const coreParticipant = graphNodes.get(evidence.coreParticipantId);
  if (!coreParticipant || coreParticipant.type !== 'PLANET') {
    return unresolved(input, 'CORE_PARTICIPANT_NOT_FOUND', 'Core participant is not a planet node in the supplied graph.');
  }
  if (!provenanceIsWellFormed(relationship.provenance) || !provenanceIsWellFormed(evidence.provenance)) {
    return unresolved(input, 'PROVENANCE_MISSING', 'Graph edge and evidence require non-empty sourceIds/ruleIds and valid parentIds.');
  }
  if (!provenanceMatches(evidence.provenance, relationship.provenance)) {
    return unresolved(input, 'PROVENANCE_MISMATCH', 'Evidence provenance must exactly match provenance on the resolved graph edge.');
  }

  const connectsParticipantPair =
    (relationship.sourceNodeId === evidence.participantId && relationship.targetNodeId === evidence.coreParticipantId) ||
    (relationship.sourceNodeId === evidence.coreParticipantId && relationship.targetNodeId === evidence.participantId);
  if (evidence.classification === 'ADVERSE') {
    const compositeRule = entry.compositeRule;
    if (
      !compositeRule ||
      compositeRule.classification !== 'ADVERSE' ||
      evidence.ruleId !== compositeRule.ruleId ||
      !compositeRule.requiresExplicitEdgeEvidence
    ) {
      return unresolved(input, 'CLASSIFICATION_CONFLICT', 'ADVERSE classification is not authorized by the registered composite rule.');
    }
    if (compositeRule.requiredDirection === 'SOURCE_TO_TARGET' &&
      (relationship.sourceNodeId !== evidence.participantId ||
        relationship.targetNodeId !== evidence.coreParticipantId)) {
      return unresolved(input, 'DIRECTION_MISMATCH', 'Adverse relationship must point from the participant to the CORE participant.');
    }
    if (!connectsParticipantPair) {
      return unresolved(input, 'PARTICIPANT_NOT_IN_RELATIONSHIP', 'The resolved edge does not connect the participant and CORE participant.');
    }
    const approvalDiagnostic = validateApprovedAdverseRule(evidence, input.approval);
    if (approvalDiagnostic) {
      return result('UNRESOLVED', 'AVAILABLE', evidence, [approvalDiagnostic]);
    }
    if (compositeRule.approvalStatus !== 'APPROVED') {
      return result('UNRESOLVED', 'AVAILABLE', evidence, [
        createAdverseRelationshipDiagnostic(
          'APPROVAL_REQUIRED',
          'The registered composite rule is not approved in the versioned taxonomy.',
          { relationshipIdentityKey: evidence.relationshipIdentityKey, evidenceId: evidence.evidenceId }
        )
      ]);
    }
    return result('ADVERSE', 'AVAILABLE', evidence, []);
  }

  if (relationship.sourceNodeId !== evidence.participantId &&
    relationship.targetNodeId !== evidence.participantId) {
    return unresolved(input, 'PARTICIPANT_NOT_IN_RELATIONSHIP', 'The graph edge does not include the evidence participant.');
  }

  if (entry.reciprocity === 'REVERSE_EDGE_REQUIRED' &&
    !graph.edges.some(edge =>
      edge.type === relationship.type &&
      edge.sourceNodeId === relationship.targetNodeId &&
      edge.targetNodeId === relationship.sourceNodeId
    )) {
    return unresolved(input, 'RECIPROCITY_MISMATCH', 'The taxonomy requires a reciprocal reverse edge that is absent.');
  }

  return result('NON_ADVERSE', 'AVAILABLE', evidence, []);
}

export function validateAdverseRelationshipEvidenceBatch(input: {
  readonly graph: CareerAstroGraph;
  readonly evidence: readonly ValidateAdverseRelationshipInput['evidence'][];
  readonly approval?: AdverseRelationshipTaxonomyApproval;
}): readonly AdverseRelationshipValidationResult[] {
  const ordered = [...input.evidence].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId));
  const grouped = new Map<string, typeof ordered>();
  for (const evidence of ordered) {
    const group = grouped.get(evidence.evidenceId) ?? [];
    group.push(evidence);
    grouped.set(evidence.evidenceId, group);
  }

  const results: AdverseRelationshipValidationResult[] = [];
  for (const records of grouped.values()) {
    const classifications = new Set(records.map(record => record.classification));
    if (classifications.size > 1) {
      const first = records[0];
      results.push(result('UNRESOLVED', 'UNRESOLVED', first, [
        createAdverseRelationshipDiagnostic('CLASSIFICATION_CONFLICT', 'Conflicting classifications share one semantic evidence identity.', {
          relationshipIdentityKey: first.relationshipIdentityKey,
          evidenceId: first.evidenceId
        })
      ]));
      continue;
    }
    results.push(validateAdverseRelationshipEvidence({
      graph: input.graph,
      evidence: records[0],
      ...(input.approval ? { approval: input.approval } : {})
    }));
  }
  return Object.freeze(results.sort((a, b) => (a.evidence?.evidenceId ?? '').localeCompare(b.evidence?.evidenceId ?? '')));
}
