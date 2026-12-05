import { describe, expect, it } from 'vitest';
import { buildCareerAstroGraph } from '../careerGraph/careerAstroGraphBuilder';
import type {
  CareerGraphEdgeType,
  CareerGraphProvenance
} from '../careerGraph/careerAstroGraphTypes';
import type { ParticipantId } from '../careerParticipantRoles/participantRoleTypes';
import {
  ADVERSE_RELATIONSHIP_TAXONOMY,
  ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
  PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL,
  buildAdverseRelationshipEvidenceId,
  createAdverseRelationshipEvidence,
  deduplicateAdverseRelationshipEvidence,
  getAdverseRelationshipTaxonomyEntry,
  validateAdverseRelationshipEvidence,
  validateAdverseRelationshipEvidenceBatch,
  type AdverseRelationshipEvidence
} from './index';

const provenance: CareerGraphProvenance = Object.freeze({
  sourceIds: Object.freeze(['C4-SOURCE-SATURN-JUPITER']),
  ruleIds: Object.freeze(['C4-RULE-EXPLICIT-RELATIONSHIP']),
  parentIds: Object.freeze([])
});

function makeGraph(
  relationshipType: CareerGraphEdgeType = 'ASPECTS',
  source = 'SATURN',
  target = 'JUPITER'
) {
  const relationshipTargetType = relationshipType === 'LORD_OF' || relationshipType === 'OCCUPIES'
    ? 'HOUSE' as const
    : 'PLANET' as const;
  const relationshipTarget = relationshipTargetType === 'HOUSE' ? '10' : target;
  const facts = [{
    sourceNode: { type: 'PLANET' as const, key: source },
    targetNode: { type: relationshipTargetType, key: relationshipTarget },
    relationship: relationshipType,
    provenance
  }];
  if (relationshipTargetType === 'HOUSE') {
    facts.push({
      sourceNode: { type: 'PLANET' as const, key: target },
      targetNode: { type: 'HOUSE' as const, key: '11' },
      relationship: 'OCCUPIES' as const,
      provenance
    });
  }
  return buildCareerAstroGraph({ facts });
}

function makeEvidence(
  relationshipType: CareerGraphEdgeType = 'ASPECTS',
  graph = makeGraph(relationshipType)
): AdverseRelationshipEvidence {
  const edge = graph.edges.find(item =>
    item.type === relationshipType && item.sourceNodeId === 'PLANET:SATURN'
  );
  if (!edge) throw new Error(`Missing test edge ${relationshipType}.`);
  const entry = getAdverseRelationshipTaxonomyEntry(relationshipType);
  if (!entry) throw new Error(`Missing test taxonomy entry ${relationshipType}.`);
  return createAdverseRelationshipEvidence({
    entry,
    relationship: edge,
    participantId: 'PLANET:SATURN',
    coreParticipantId: 'PLANET:JUPITER'
  });
}

describe('P2-06E adverse relationship contract', () => {
  describe('A. Taxonomy', () => {
    it('registers all five graph edge types as structural proposals with explicit direction and reciprocity', () => {
      expect(ADVERSE_RELATIONSHIP_TAXONOMY.map(entry => entry.relationshipType).sort()).toEqual([
        'ASPECTS', 'CONJUNCT', 'EXCHANGES', 'LORD_OF', 'OCCUPIES'
      ]);
      for (const entry of ADVERSE_RELATIONSHIP_TAXONOMY) {
        expect(entry.taxonomyVersion).toBe(ADVERSE_RELATIONSHIP_TAXONOMY_VERSION);
        expect(entry.classification).toBe('STRUCTURAL');
        expect(entry.approvalStatus).toBe('PROPOSED');
        expect(entry.direction).toBeDefined();
        expect(entry.reciprocity).toBeDefined();
        expect(Object.isFrozen(entry)).toBe(true);
      }
    });

    it('keeps a concrete adverse composite rule proposed and explicit-evidence gated', () => {
      const aspects = getAdverseRelationshipTaxonomyEntry('ASPECTS');
      expect(aspects?.compositeRule).toMatchObject({
        ruleId: 'P2-06E-PROPOSED-ADVERSE-ASPECT-TO-CORE',
        classification: 'ADVERSE',
        approvalStatus: 'PROPOSED',
        requiresExplicitEdgeEvidence: true
      });
      expect(PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL.status).toBe('PROPOSED');
      expect(PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL.ownerReference).toBeUndefined();
    });
  });

  describe('B. Evidence identity and construction', () => {
    it('encodes colon-delimited identity components without delimiter ambiguity', () => {
      const first = buildAdverseRelationshipEvidenceId({
        taxonomyVersion: '1.0',
        ruleId: 'RULE:A',
        participantId: 'PLANET:SATURN',
        coreParticipantId: 'PLANET:JUPITER',
        relationshipIdentityKey: 'ASPECTS:PLANET:SATURN→PLANET:JUPITER'
      });
      const second = buildAdverseRelationshipEvidenceId({
        taxonomyVersion: '1.0',
        ruleId: 'RULE',
        participantId: 'A:PLANET:SATURN',
        coreParticipantId: 'PLANET:JUPITER',
        relationshipIdentityKey: 'ASPECTS:PLANET:SATURN→PLANET:JUPITER'
      });
      expect(first).not.toBe(second);
      expect(first).toContain('RULE%3AA');
      expect(first).toContain('ASPECTS%3APLANET%3ASATURN');
    });

    it('copies graph provenance and deeply freezes evidence records and arrays', () => {
      const graph = makeGraph();
      const evidence = makeEvidence('ASPECTS', graph);
      expect(evidence.provenance).toEqual(graph.edges[0].provenance);
      expect(Object.isFrozen(evidence)).toBe(true);
      expect(Object.isFrozen(evidence.provenance)).toBe(true);
      expect(Object.isFrozen(evidence.provenance.sourceIds)).toBe(true);
      expect(Object.isFrozen(evidence.provenance.ruleIds)).toBe(true);
      expect(Object.isFrozen(evidence.provenance.parentIds)).toBe(true);
    });

    it('deduplicates equivalent semantic evidence and returns deterministic frozen order', () => {
      const aspects = makeEvidence('ASPECTS');
      const conjunct = makeEvidence('CONJUNCT');
      const deduplicated = deduplicateAdverseRelationshipEvidence([conjunct, aspects, aspects]);
      expect(deduplicated).toHaveLength(2);
      expect(deduplicated.map(item => item.evidenceId)).toEqual(
        [...deduplicated.map(item => item.evidenceId)].sort()
      );
      expect(Object.isFrozen(deduplicated)).toBe(true);
    });

    it('rejects conflicting records that claim one semantic identity', () => {
      const evidence = makeEvidence('ASPECTS');
      expect(() => deduplicateAdverseRelationshipEvidence([
        evidence,
        { ...evidence, classification: 'STRUCTURAL' }
      ])).toThrow(/Conflicting adverse-relationship evidence/);
    });
  });

  describe('C. Graph edge and provenance resolution', () => {
    it('resolves evidence only by an exact identityKey on a real graph edge', () => {
      const graph = makeGraph();
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.relationshipIdentityKey).toBe(graph.edges[0].identityKey);
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('APPROVAL_REQUIRED');
    });

    it('rejects a fabricated relationship identity', () => {
      const graph = makeGraph();
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence: { ...evidence, relationshipIdentityKey: 'FABRICATED:EDGE' }
      });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('RELATIONSHIP_NOT_FOUND');
    });

    it('rejects an evidence ID that does not match the semantic identity tuple', () => {
      const graph = makeGraph();
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence: { ...evidence, evidenceId: 'P2-06E:EVIDENCE:FORGED' }
      });
      expect(result.diagnostics[0].code).toBe('EVIDENCE_IDENTITY_MISMATCH');
    });

    it('rejects fabricated or incomplete graph provenance', () => {
      const graph = makeGraph();
      const evidence = makeEvidence('ASPECTS', graph);
      const fabricated = validateAdverseRelationshipEvidence({
        graph,
        evidence: {
          ...evidence,
          classification: 'STRUCTURAL',
          provenance: { ...evidence.provenance, sourceIds: ['INVENTED-SOURCE'] }
        }
      });
      expect(fabricated.classification).toBe('UNRESOLVED');
      expect(fabricated.diagnostics[0].code).toBe('PROVENANCE_MISMATCH');

      const noProvenanceGraph = makeGraphWithProvenance({
        sourceIds: [],
        ruleIds: [],
        parentIds: []
      });
      const noProvenanceEvidence = makeEvidence('ASPECTS', noProvenanceGraph);
      const missing = validateAdverseRelationshipEvidence({
        graph: noProvenanceGraph,
        evidence: noProvenanceEvidence
      });
      expect(missing.diagnostics[0].code).toBe('PROVENANCE_MISSING');
    });

    it('does not accept a mismatched taxonomy version', () => {
      const graph = makeGraph();
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence: { ...evidence, taxonomyVersion: '99.0.0' }
      });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('TAXONOMY_VERSION_UNSUPPORTED');
    });
  });

  describe('D. Direction, reciprocity, and participant membership', () => {
    it('requires the proposed directed adverse edge to point from participant to CORE participant', () => {
      const graph = makeGraph('ASPECTS', 'JUPITER', 'SATURN');
      const evidence = createAdverseRelationshipEvidence({
        relationship: graph.edges[0],
        participantId: 'PLANET:SATURN',
        coreParticipantId: 'PLANET:JUPITER'
      });
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('DIRECTION_MISMATCH');
    });

    it('requires both participants to belong to the supplied graph', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = createAdverseRelationshipEvidence({
        relationship: graph.edges[0],
        participantId: 'PLANET:MARS' as ParticipantId,
        coreParticipantId: 'PLANET:JUPITER'
      });
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('PARTICIPANT_NOT_FOUND');
    });

    it('treats EXCHANGES as intrinsically bidirectional without inventing a reverse edge', () => {
      const graph = makeGraph('EXCHANGES');
      const evidence = makeEvidence('EXCHANGES', graph);
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('NON_ADVERSE');
      expect(result.accepted).toBe(false);
    });

    it('keeps all five graph edge types structural unless a registered adverse composite is supplied', () => {
      const types: readonly CareerGraphEdgeType[] = ['LORD_OF', 'OCCUPIES', 'ASPECTS', 'CONJUNCT', 'EXCHANGES'];
      for (const type of types) {
        const graph = makeGraph(type);
        const evidence = makeEvidence(type, graph);
        if (type === 'ASPECTS') {
          expect(validateAdverseRelationshipEvidence({ graph, evidence }).classification).toBe('UNRESOLVED');
        } else {
          expect(validateAdverseRelationshipEvidence({ graph, evidence }).classification).toBe('NON_ADVERSE');
        }
      }
    });
  });

  describe('E. Availability and classification states', () => {
    it('keeps UNAVAILABLE, UNRESOLVED, and NON_ADVERSE distinct', () => {
      const graph = makeGraph('CONJUNCT');
      const evidence = makeEvidence('CONJUNCT', graph);
      const unavailable = validateAdverseRelationshipEvidence({
        graph,
        evidence: { ...evidence, availability: 'UNAVAILABLE' }
      });
      const unresolved = validateAdverseRelationshipEvidence({
        graph,
        evidence: { ...evidence, availability: 'UNRESOLVED' }
      });
      const available = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(unavailable.classification).toBe('UNAVAILABLE');
      expect(unresolved.classification).toBe('UNRESOLVED');
      expect(available.classification).toBe('NON_ADVERSE');
    });
  });

  describe('F. Approval and no maleficence inference', () => {
    it('does not emit ADVERSE while the taxonomy rule remains proposed', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence,
        approval: PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL
      });
      expect(evidence.classification).toBe('ADVERSE');
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.accepted).toBe(false);
      expect(result.diagnostics[0].code).toBe('APPROVAL_REQUIRED');
    });

    it('rejects an approval without durable owner provenance', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence,
        approval: {
          taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
          status: 'APPROVED'
        }
      });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('APPROVAL_REFERENCE_MISSING');
    });

    it('natural maleficence alone cannot qualify as an adverse relationship', () => {
      const graph = makeGraph('CONJUNCT');
      const evidence = {
        ...makeEvidence('CONJUNCT', graph),
        naturalMaleficenceOnly: true
      } as AdverseRelationshipEvidence;
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence,
        approval: {
          taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
          status: 'APPROVED',
          ownerReference: 'TEST-ONLY-APPROVAL',
          ownerId: 'TEST-OWNER'
        }
      });
      expect(result.classification).toBe('NON_ADVERSE');
      expect(result.accepted).toBe(false);
    });

    it('does not let a supplied approval override the registered proposed status', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence,
        approval: {
          taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
          status: 'APPROVED',
          ownerReference: 'TEST-ONLY-DECISION-RECEIPT',
          ownerId: 'TEST-OWNER'
        }
      });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.accepted).toBe(false);
      expect(result.diagnostics[0].code).toBe('APPROVAL_REQUIRED');
    });
  });

  describe('G. Conflicts and deterministic outputs', () => {
    it('reports conflicting classifications for one semantic identity', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = makeEvidence('ASPECTS', graph);
      const conflict = { ...evidence, classification: 'STRUCTURAL' as const };
      const results = validateAdverseRelationshipEvidenceBatch({
        graph,
        evidence: [evidence, conflict]
      });
      expect(results).toHaveLength(1);
      expect(results[0].classification).toBe('UNRESOLVED');
      expect(results[0].diagnostics[0].code).toBe('CLASSIFICATION_CONFLICT');
    });

    it('sorts batch output independently of evidence order', () => {
      const graph = makeGraph('CONJUNCT');
      const first = makeEvidence('CONJUNCT', graph);
      const second = {
        ...first,
        ruleId: 'P2-06E-STRUCTURAL-CONJUNCT-SECOND',
        evidenceId: buildAdverseRelationshipEvidenceId({
          taxonomyVersion: first.taxonomyVersion,
          ruleId: 'P2-06E-STRUCTURAL-CONJUNCT-SECOND',
          participantId: first.participantId,
          coreParticipantId: first.coreParticipantId,
          relationshipIdentityKey: first.relationshipIdentityKey
        })
      };
      const runA = validateAdverseRelationshipEvidenceBatch({ graph, evidence: [first, second] });
      const runB = validateAdverseRelationshipEvidenceBatch({ graph, evidence: [second, first] });
      expect(runA).toEqual(runB);
      expect(Object.isFrozen(runA)).toBe(true);
      expect(runA.every(item => Object.isFrozen(item) && Object.isFrozen(item.diagnostics))).toBe(true);
    });
  });
});

function makeGraphWithProvenance(sourceProvenance: CareerGraphProvenance) {
  return buildCareerAstroGraph({
    facts: [{
      sourceNode: { type: 'PLANET', key: 'SATURN' },
      targetNode: { type: 'PLANET', key: 'JUPITER' },
      relationship: 'ASPECTS',
      provenance: sourceProvenance
    }]
  });
}
