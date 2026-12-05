import type { CareerGraphEdgeType } from '../careerGraph/careerAstroGraphTypes';
import type {
  AdverseRelationshipTaxonomyApproval,
  AdverseRelationshipTaxonomyEntry
} from './adverseRelationshipTypes';

export const ADVERSE_RELATIONSHIP_TAXONOMY_VERSION = '1.0.0';

const proposedApproval: AdverseRelationshipTaxonomyApproval = Object.freeze({
  taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
  approvedRuleIds: Object.freeze([]),
  decisionReference: 'NOT_RECORDED',
  ownerId: 'NOT_RECORDED',
  status: 'PROPOSED',
  scope: `P2-06E:${ADVERSE_RELATIONSHIP_TAXONOMY_VERSION}`
});

export const ADVERSE_RELATIONSHIP_APPROVAL_REGISTRY: readonly AdverseRelationshipTaxonomyApproval[] =
  Object.freeze([proposedApproval]);

const entries: readonly AdverseRelationshipTaxonomyEntry[] = [
  {
    taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
    relationshipType: 'ASPECTS',
    classification: 'STRUCTURAL',
    direction: 'SOURCE_TO_TARGET',
    reciprocity: 'NOT_REQUIRED',
    approvalStatus: 'PROPOSED',
    ruleId: 'P2-06E-STRUCTURAL-ASPECTS',
    compositeRule: {
      ruleId: 'P2-06E-PROPOSED-ADVERSE-ASPECT-TO-CORE',
      classification: 'ADVERSE',
      approvalStatus: 'PROPOSED',
      requiredDirection: 'SOURCE_TO_TARGET',
      requiresExplicitEdgeEvidence: true,
      description: 'Proposal only: requires an explicitly evidenced adverse relationship to a CORE participant; an ASPECTS edge by itself is not adverse.'
    }
  },
  {
    taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
    relationshipType: 'CONJUNCT',
    classification: 'STRUCTURAL',
    direction: 'UNDIRECTED',
    reciprocity: 'INTRINSIC',
    approvalStatus: 'PROPOSED',
    ruleId: 'P2-06E-STRUCTURAL-CONJUNCT'
  },
  {
    taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
    relationshipType: 'EXCHANGES',
    classification: 'STRUCTURAL',
    direction: 'BIDIRECTIONAL',
    reciprocity: 'INTRINSIC',
    approvalStatus: 'PROPOSED',
    ruleId: 'P2-06E-STRUCTURAL-EXCHANGES'
  },
  {
    taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
    relationshipType: 'LORD_OF',
    classification: 'STRUCTURAL',
    direction: 'SOURCE_TO_TARGET',
    reciprocity: 'NOT_REQUIRED',
    approvalStatus: 'PROPOSED',
    ruleId: 'P2-06E-STRUCTURAL-LORD-OF'
  },
  {
    taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
    relationshipType: 'OCCUPIES',
    classification: 'STRUCTURAL',
    direction: 'SOURCE_TO_TARGET',
    reciprocity: 'NOT_REQUIRED',
    approvalStatus: 'PROPOSED',
    ruleId: 'P2-06E-STRUCTURAL-OCCUPIES'
  }
];

export const ADVERSE_RELATIONSHIP_TAXONOMY: readonly AdverseRelationshipTaxonomyEntry[] =
  Object.freeze(entries.map(entry => Object.freeze({
    ...entry,
    ...(entry.compositeRule ? { compositeRule: Object.freeze({ ...entry.compositeRule }) } : {})
  })));

export const PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL: AdverseRelationshipTaxonomyApproval =
  ADVERSE_RELATIONSHIP_APPROVAL_REGISTRY[0];

export function getAdverseRelationshipTaxonomyApproval(
  taxonomyVersion: string
): AdverseRelationshipTaxonomyApproval | undefined {
  return ADVERSE_RELATIONSHIP_APPROVAL_REGISTRY.find(
    approval => approval.taxonomyVersion === taxonomyVersion
  );
}

export function listAdverseRelationshipTaxonomy(): readonly AdverseRelationshipTaxonomyEntry[] {
  return ADVERSE_RELATIONSHIP_TAXONOMY;
}

export function getAdverseRelationshipTaxonomyEntry(
  relationshipType: CareerGraphEdgeType,
  taxonomyVersion: string = ADVERSE_RELATIONSHIP_TAXONOMY_VERSION
): AdverseRelationshipTaxonomyEntry | undefined {
  return ADVERSE_RELATIONSHIP_TAXONOMY.find(entry =>
    entry.relationshipType === relationshipType && entry.taxonomyVersion === taxonomyVersion
  );
}
