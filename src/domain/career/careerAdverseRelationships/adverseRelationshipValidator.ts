import type {
  CareerAstroGraph,
  CareerGraphEdge,
  CareerGraphProvenance
} from '../careerGraph/careerAstroGraphTypes';
import {
  buildAdverseRelationshipEvidenceId,
  hasSameAdverseRelationshipEvidenceSemantics
} from './adverseRelationshipEvidence';
import {
  createAdverseRelationshipDiagnostic
} from './adverseRelationshipDiagnostics';
import {
  ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
  getAdverseRelationshipTaxonomyApproval,
  getAdverseRelationshipTaxonomyEntry
} from './adverseRelationshipTaxonomy';
import type {
  AdverseRelationshipAvailability,
  AdverseRelationshipClassification,
  AdverseRelationshipDiagnostic,
  AdverseRelationshipTaxonomyApproval,
  AdverseRelationshipTaxonomyEntry,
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
  suppliedApproval: AdverseRelationshipTaxonomyApproval | undefined
): AdverseRelationshipDiagnostic | undefined {
  const approval = getAdverseRelationshipTaxonomyApproval(evidence.taxonomyVersion);
  if (
    !approval ||
    approval.status !== 'APPROVED' ||
    !approval.approvedRuleIds.includes(evidence.ruleId)
  ) {
    return createAdverseRelationshipDiagnostic(
      'APPROVAL_REQUIRED',
      'No version-controlled approved registry record authorizes this adverse-relationship rule.',
      { relationshipIdentityKey: evidence.relationshipIdentityKey, evidenceId: evidence.evidenceId }
    );
  }
  if (
    !approval.decisionReference.trim() ||
    approval.decisionReference === 'NOT_RECORDED' ||
    !approval.ownerId.trim() ||
    approval.ownerId === 'NOT_RECORDED' ||
    approval.scope !== `P2-06E:${evidence.taxonomyVersion}`
  ) {
    return createAdverseRelationshipDiagnostic(
      'APPROVAL_REFERENCE_MISSING',
      'Registered approved rules require a durable decision reference, owner identifier, and scope.',
      { relationshipIdentityKey: evidence.relationshipIdentityKey, evidenceId: evidence.evidenceId }
    );
  }
  if (suppliedApproval && !sameApproval(suppliedApproval, approval)) {
    return createAdverseRelationshipDiagnostic(
      'APPROVAL_REQUIRED',
      'Caller-supplied approval does not match the version-controlled approval registry.',
      { relationshipIdentityKey: evidence.relationshipIdentityKey, evidenceId: evidence.evidenceId }
    );
  }
  return undefined;
}

function sameApproval(
  left: AdverseRelationshipTaxonomyApproval,
  right: AdverseRelationshipTaxonomyApproval
): boolean {
  return left.taxonomyVersion === right.taxonomyVersion &&
    left.status === right.status &&
    left.decisionReference === right.decisionReference &&
    left.ownerId === right.ownerId &&
    left.scope === right.scope &&
    sameStrings(left.approvedRuleIds, right.approvedRuleIds);
}

function endpointsContainPair(
  relationship: CareerGraphEdge,
  participantId: string,
  relationshipTargetNodeId: string
): boolean {
  return (
    relationship.sourceNodeId === participantId &&
    relationship.targetNodeId === relationshipTargetNodeId
  ) || (
    relationship.sourceNodeId === relationshipTargetNodeId &&
    relationship.targetNodeId === participantId
  );
}

function directionMatchesPair(
  relationship: CareerGraphEdge,
  participantId: string,
  relationshipTargetNodeId: string,
  direction: AdverseRelationshipTaxonomyEntry['direction']
): boolean {
  switch (direction) {
    case 'SOURCE_TO_TARGET':
      return relationship.sourceNodeId === participantId &&
        relationship.targetNodeId === relationshipTargetNodeId;
    case 'TARGET_TO_SOURCE':
      return relationship.sourceNodeId === relationshipTargetNodeId &&
        relationship.targetNodeId === participantId;
    case 'UNDIRECTED':
    case 'BIDIRECTIONAL':
      return endpointsContainPair(relationship, participantId, relationshipTargetNodeId);
  }
}

export function hasRequiredReciprocalEdge(
  graph: CareerAstroGraph,
  relationship: CareerGraphEdge,
  entry: AdverseRelationshipTaxonomyEntry
): boolean {
  return entry.reciprocity !== 'REVERSE_EDGE_REQUIRED' || graph.edges.some(edge =>
    edge.type === relationship.type &&
    edge.sourceNodeId === relationship.targetNodeId &&
    edge.targetNodeId === relationship.sourceNodeId
  );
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
    relationshipTargetNodeId: evidence.relationshipTargetNodeId,
    relationshipIdentityKey: evidence.relationshipIdentityKey
  })) {
    return unresolved(input, 'EVIDENCE_IDENTITY_MISMATCH', 'Evidence ID does not match its semantic identity components.');
  }

  const graphNodes = new Map(graph.nodes.map(node => [node.nodeId, node]));
  const participant = graphNodes.get(evidence.participantId);
  if (!participant || participant.type !== 'PLANET') {
    return unresolved(input, 'PARTICIPANT_NOT_FOUND', 'Participant is not a planet node in the supplied graph.');
  }
  if (!provenanceIsWellFormed(relationship.provenance) || !provenanceIsWellFormed(evidence.provenance)) {
    return unresolved(input, 'PROVENANCE_MISSING', 'Graph edge and evidence require non-empty sourceIds/ruleIds and valid parentIds.');
  }
  if (!provenanceMatches(evidence.provenance, relationship.provenance)) {
    return unresolved(input, 'PROVENANCE_MISMATCH', 'Evidence provenance must exactly match provenance on the resolved graph edge.');
  }

  if (!endpointsContainPair(relationship, evidence.participantId, evidence.relationshipTargetNodeId)) {
    return unresolved(input, 'PARTICIPANT_NOT_IN_RELATIONSHIP', 'The resolved edge does not connect the participant and declared relationship target.');
  }
  if (!directionMatchesPair(relationship, evidence.participantId, evidence.relationshipTargetNodeId, entry.direction)) {
    return unresolved(input, 'DIRECTION_MISMATCH', 'The resolved edge endpoint order does not match the taxonomy direction.');
  }
  if (!hasRequiredReciprocalEdge(graph, relationship, entry)) {
    return unresolved(input, 'RECIPROCITY_MISMATCH', 'The taxonomy requires a reciprocal reverse edge that is absent.');
  }

  if (
    evidence.candidateClassification === 'STRUCTURAL' &&
    evidence.ruleId !== entry.ruleId
  ) {
    return unresolved(input, 'CLASSIFICATION_CONFLICT', 'Structural evidence must use the registered relationship rule.');
  }

  if (evidence.candidateClassification === 'ADVERSE') {
    const compositeRule = entry.compositeRule;
    if (
      !compositeRule ||
      compositeRule.classification !== 'ADVERSE' ||
      evidence.ruleId !== compositeRule.ruleId ||
      !compositeRule.requiresExplicitEdgeEvidence
    ) {
      return unresolved(input, 'CLASSIFICATION_CONFLICT', 'ADVERSE classification is not authorized by the registered composite rule.');
    }
    if (!directionMatchesPair(
      relationship,
      evidence.participantId,
      evidence.relationshipTargetNodeId,
      compositeRule.requiredDirection
    )) {
      return unresolved(input, 'DIRECTION_MISMATCH', 'Adverse relationship must point from the participant to the CORE participant.');
    }
    if (!evidence.coreParticipantId) {
      return unresolved(input, 'CORE_PARTICIPANT_NOT_PLANET', 'An adverse candidate requires a planet CORE participant.');
    }
    const coreParticipant = graphNodes.get(evidence.coreParticipantId);
    if (!coreParticipant) {
      return unresolved(input, 'CORE_PARTICIPANT_NOT_FOUND', 'The declared CORE participant is not a graph node.');
    }
    const relationshipTarget = graphNodes.get(evidence.relationshipTargetNodeId);
    if (
      coreParticipant.type !== 'PLANET' ||
      relationshipTarget?.type !== 'PLANET'
    ) {
      return unresolved(input, 'CORE_PARTICIPANT_NOT_PLANET', 'A house endpoint cannot serve as an adverse CORE participant.');
    }
    if (evidence.coreParticipantId !== evidence.relationshipTargetNodeId) {
      return unresolved(input, 'PARTICIPANT_NOT_IN_RELATIONSHIP', 'The declared CORE participant must be the relationship target planet.');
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
    const first = records[0];
    if (records.some(record => !hasSameAdverseRelationshipEvidenceSemantics(first, record))) {
      results.push(result('UNRESOLVED', 'UNRESOLVED', first, [
        createAdverseRelationshipDiagnostic('CLASSIFICATION_CONFLICT', 'Conflicting semantic fields share one evidence identity.', {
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
