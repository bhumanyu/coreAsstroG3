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
  readonly coreParticipantId: ParticipantId;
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
  readonly coreParticipantId: string;
  readonly relationshipIdentityKey: string;
}): string {
  return [
    'P2-06E',
    'EVIDENCE',
    input.taxonomyVersion,
    input.ruleId,
    input.participantId,
    input.coreParticipantId,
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

  const ruleId = input.ruleId ??
    (entry.compositeRule ? entry.compositeRule.ruleId : entry.ruleId);
  const classification = entry.compositeRule && ruleId === entry.compositeRule.ruleId
    ? 'ADVERSE'
    : 'STRUCTURAL';

  return Object.freeze({
    evidenceId: buildAdverseRelationshipEvidenceId({
      taxonomyVersion,
      ruleId,
      participantId: input.participantId,
      coreParticipantId: input.coreParticipantId,
      relationshipIdentityKey: input.relationship.identityKey
    }),
    taxonomyVersion,
    relationshipType: input.relationship.type,
    ruleId,
    participantId: input.participantId,
    coreParticipantId: input.coreParticipantId,
    relationshipIdentityKey: input.relationship.identityKey,
    classification,
    direction: entry.direction,
    availability: input.availability ?? 'AVAILABLE',
    provenance: normalizeProvenance(input.relationship.provenance)
  });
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
    if (
      existing.classification !== record.classification ||
      existing.direction !== record.direction ||
      existing.availability !== record.availability ||
      existing.relationshipType !== record.relationshipType
    ) {
      throw new Error(`Conflicting adverse-relationship evidence for semantic identity ${record.evidenceId}.`);
    }
    byIdentity.set(record.evidenceId, Object.freeze({
      ...existing,
      provenance: normalizeProvenance({
        sourceIds: [...existing.provenance.sourceIds, ...record.provenance.sourceIds],
        ruleIds: [...existing.provenance.ruleIds, ...record.provenance.ruleIds],
        parentIds: [...existing.provenance.parentIds, ...record.provenance.parentIds]
      })
    }));
  }
  return Object.freeze(Array.from(byIdentity.values()).sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)));
}
