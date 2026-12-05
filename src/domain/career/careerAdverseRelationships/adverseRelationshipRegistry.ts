import type { CareerGraphEdgeType } from '../careerGraph/careerAstroGraphTypes';
import {
  getAdverseRelationshipTaxonomyEntry,
  listAdverseRelationshipTaxonomy
} from './adverseRelationshipTaxonomy';
import type { AdverseRelationshipTaxonomyEntry } from './adverseRelationshipTypes';

export function lookupAdverseRelationship(
  relationshipType: CareerGraphEdgeType,
  taxonomyVersion: string
): AdverseRelationshipTaxonomyEntry | undefined {
  return getAdverseRelationshipTaxonomyEntry(relationshipType, taxonomyVersion);
}

export function listRegisteredAdverseRelationships(): readonly AdverseRelationshipTaxonomyEntry[] {
  return listAdverseRelationshipTaxonomy();
}
