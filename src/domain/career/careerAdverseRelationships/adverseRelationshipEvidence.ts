import type {
  CareerGraphEdge,
  CareerGraphProvenance
} from '../careerGraph/careerAstroGraphTypes';
import type { ParticipantId } from '../careerParticipantRoles/participantRoleTypes';
import { getAdverseRelationshipTaxonomyEntry, ADVERSE_RELATIONSHIP_TAXONOMY_VERSION } from './adverseRelationshipTaxonomy';
import type {
  AdverseRelationshipAvailability,
  AdverseRelationshipEvidence,
  AdverseRelationshipTaxonomyEntry
} from './adverseRelationshipTypes';

export interface CreateAdverseRelationshipEvidenceInput {
  readonly entry?: AdverseRelationshipTaxonomyEntry;
  readonly taxonomyVersion?: string;
  readonly relationship: CareerGraphEdge;
  readonly participantId: ParticipantId;
  readonly ruleId?: string;
  readonly availability?: AdverseRelationshipAvailability;
}

function encodeIdentityComponent(value: string): string {
  return encodeURIComponent(value);
}

export function buildAdverseRelationshipEvidenceId(input: {
  readonly taxonomyVersion: string;
  readonly ruleId: string;
  readonly participantId: string;
  readonly relationshipTargetNodeId: string;
  readonly relationshipIdentityKey: string;
}): string {
  return [
    'P2-06E',
    'EVIDENCE',
    input.taxonomyVersion,
    input.ruleId,
    input.participantId,
    input.relationshipTargetNodeId,
    input.relationshipIdentityKey
  ].map(encodeIdentityComponent).join(':');
}

function normalizeProvenance(provenance: CareerGraphProvenance): CareerGraphProvenance {
  const normalize = (values: readonly string[]) =>
    Object.freeze(Array.from(new Set(values)).sort((a, b) => a.localeCompare(b)));
  return Object.freeze({
    sourceIds: normalize(provenance.sourceIds),
    ruleIds: normalize(provenance.ruleIds),
    parentIds: normalize(provenance.parentIds)
  });
}

export function createAdverseRelationshipEvidence(
  input: CreateAdverseRelationshipEvidenceInput
): AdverseRelationshipEvidence {
  const taxonomyVersion = input.taxonomyVersion ?? input.entry?.taxonomyVersion ?? ADVERSE_RELATIONSHIP_TAXONOMY_VERSION;
  const entry = input.entry ?? getAdverseRelationshipTaxonomyEntry(input.relationship.type, taxonomyVersion);
  if (!entry || entry.taxonomyVersion !== taxonomyVersion) {
    throw new Error(`No adverse-relationship taxonomy entry for ${input.relationship.type}@${taxonomyVersion}.`);
  }
  if (entry.relationshipType !== input.relationship.type) {
    throw new Error('Taxonomy relationship type does not match the source graph edge.');
  }

  const relationshipTargetNodeId =
    input.relationship.sourceNodeId === input.participantId
      ? input.relationship.targetNodeId
      : input.relationship.targetNodeId === input.participantId
        ? input.relationship.sourceNodeId
        : undefined;
  if (!relationshipTargetNodeId) {
    throw new Error('The source graph edge does not contain the declared participant.');
  }

  let ruleId = input.ruleId ??
    (entry.compositeRule ? entry.compositeRule.ruleId : entry.ruleId);
  const isCompositeCandidate = entry.compositeRule && ruleId === entry.compositeRule.ruleId;
  const targetIsPlanet = relationshipTargetNodeId.startsWith('PLANET:');
  if (isCompositeCandidate && !targetIsPlanet) {
    if (input.ruleId === entry.compositeRule?.ruleId) {
      throw new Error('The adverse composite rule requires a planet relationship target.');
    }
    ruleId = entry.ruleId;
  }
  const candidateClassification = entry.compositeRule && ruleId === entry.compositeRule.ruleId
    ? 'ADVERSE'
    : 'STRUCTURAL';
  const coreParticipantId = targetIsPlanet
    ? relationshipTargetNodeId as ParticipantId
    : undefined;

  return Object.freeze({
    evidenceId: buildAdverseRelationshipEvidenceId({
      taxonomyVersion,
      ruleId,
      participantId: input.participantId,
      relationshipTargetNodeId,
      relationshipIdentityKey: input.relationship.identityKey
    }),
    taxonomyVersion,
    relationshipType: input.relationship.type,
    ruleId,
    participantId: input.participantId,
    ...(coreParticipantId ? { coreParticipantId } : {}),
    relationshipTargetNodeId,
    relationshipIdentityKey: input.relationship.identityKey,
    candidateClassification,
    direction: entry.direction,
    availability: input.availability ?? 'AVAILABLE',
    provenance: normalizeProvenance(input.relationship.provenance)
  });
}

function sameStringSet(left: readonly string[], right: readonly string[]): boolean {
  const normalizedLeft = Array.from(new Set(left)).sort((a, b) => a.localeCompare(b));
  const normalizedRight = Array.from(new Set(right)).sort((a, b) => a.localeCompare(b));
  return normalizedLeft.length === normalizedRight.length &&
    normalizedLeft.every((value, index) => value === normalizedRight[index]);
}

export function hasSameAdverseRelationshipEvidenceSemantics(
  left: AdverseRelationshipEvidence,
  right: AdverseRelationshipEvidence
): boolean {
  return left.evidenceId === right.evidenceId &&
    left.taxonomyVersion === right.taxonomyVersion &&
    left.relationshipType === right.relationshipType &&
    left.ruleId === right.ruleId &&
    left.participantId === right.participantId &&
    left.coreParticipantId === right.coreParticipantId &&
    left.relationshipTargetNodeId === right.relationshipTargetNodeId &&
    left.relationshipIdentityKey === right.relationshipIdentityKey &&
    left.candidateClassification === right.candidateClassification &&
    left.direction === right.direction &&
    left.availability === right.availability &&
    sameStringSet(left.provenance.sourceIds, right.provenance.sourceIds) &&
    sameStringSet(left.provenance.ruleIds, right.provenance.ruleIds) &&
    sameStringSet(left.provenance.parentIds, right.provenance.parentIds);
}

export function deduplicateAdverseRelationshipEvidence(
  records: readonly AdverseRelationshipEvidence[]
): readonly AdverseRelationshipEvidence[] {
  const byIdentity = new Map<string, AdverseRelationshipEvidence>();
  for (const record of records) {
    const existing = byIdentity.get(record.evidenceId);
    if (!existing) {
      byIdentity.set(record.evidenceId, record);
      continue;
    }
    if (!hasSameAdverseRelationshipEvidenceSemantics(existing, record)) {
      throw new Error(`Conflicting adverse-relationship evidence for semantic identity ${record.evidenceId}.`);
    }
  }
  return Object.freeze(Array.from(byIdentity.values()).sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)));
}
