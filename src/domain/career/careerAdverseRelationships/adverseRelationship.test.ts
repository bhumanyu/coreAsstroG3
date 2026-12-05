import { describe, expect, it } from 'vitest';
import { buildCareerAstroGraph } from '../careerGraph/careerAstroGraphBuilder';
import type {
  CareerGraphFact,
  CareerGraphEdgeType,
  CareerGraphNodeType,
  CareerGraphProvenance
} from '../careerGraph/careerAstroGraphTypes';
import type { ParticipantId } from '../careerParticipantRoles/participantRoleTypes';
import {
  ADVERSE_RELATIONSHIP_TAXONOMY,
  ADVERSE_RELATIONSHIP_APPROVAL_REGISTRY,
  ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
  PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL,
  buildAdverseRelationshipEvidenceId,
  createAdverseRelationshipEvidence,
  deduplicateAdverseRelationshipEvidence,
  hasRequiredReciprocalEdge,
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
  graph = makeGraph(relationshipType),
  participantId: ParticipantId = 'PLANET:SATURN',
  ruleId?: string
): AdverseRelationshipEvidence {
  const edge = graph.edges.find(item =>
    item.type === relationshipType && item.sourceNodeId === participantId
  ) ?? graph.edges.find(item =>
    item.type === relationshipType && item.targetNodeId === participantId
  ) ?? graph.edges.find(item => item.type === relationshipType);
  if (!edge) throw new Error(`Missing test edge ${relationshipType}.`);
  const entry = getAdverseRelationshipTaxonomyEntry(relationshipType);
  if (!entry) throw new Error(`Missing test taxonomy entry ${relationshipType}.`);
  return createAdverseRelationshipEvidence({
    entry,
    relationship: edge,
    participantId,
    ...(ruleId ? { ruleId } : {})
  });
}

function withParticipant(
  evidence: AdverseRelationshipEvidence,
  participantId: ParticipantId
): AdverseRelationshipEvidence {
  return {
    ...evidence,
    participantId,
    evidenceId: buildAdverseRelationshipEvidenceId({
      taxonomyVersion: evidence.taxonomyVersion,
      ruleId: evidence.ruleId,
      participantId,
      relationshipTargetNodeId: evidence.relationshipTargetNodeId,
      relationshipIdentityKey: evidence.relationshipIdentityKey
    })
  };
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
      expect(PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL.approvedRuleIds).toEqual([]);
      expect(PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL.decisionReference).toBe('NOT_RECORDED');
      expect(PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL.ownerId).toBe('NOT_RECORDED');
      expect(ADVERSE_RELATIONSHIP_APPROVAL_REGISTRY).toHaveLength(1);
    });
  });

  describe('B. Evidence identity and construction', () => {
    it('encodes colon-delimited identity components without delimiter ambiguity', () => {
      const first = buildAdverseRelationshipEvidenceId({
        taxonomyVersion: '1.0',
        ruleId: 'RULE:A',
        participantId: 'PLANET:SATURN',
        relationshipTargetNodeId: 'PLANET:JUPITER',
        relationshipIdentityKey: 'ASPECTS:PLANET:SATURN→PLANET:JUPITER'
      });
      const second = buildAdverseRelationshipEvidenceId({
        taxonomyVersion: '1.0',
        ruleId: 'RULE',
        participantId: 'A:PLANET:SATURN',
        relationshipTargetNodeId: 'PLANET:JUPITER',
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
        { ...evidence, candidateClassification: 'STRUCTURAL' }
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

    it('requires structural candidates to use the registered structural rule ID', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence: { ...evidence, candidateClassification: 'STRUCTURAL' }
      });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('CLASSIFICATION_CONFLICT');
    });

    it('rejects fabricated or incomplete graph provenance', () => {
      const graph = makeGraph();
      const evidence = makeEvidence('ASPECTS', graph);
      const fabricated = validateAdverseRelationshipEvidence({
        graph,
        evidence: {
          ...evidence,
          candidateClassification: 'STRUCTURAL',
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
        participantId: 'PLANET:SATURN'
      });
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('DIRECTION_MISMATCH');
    });

    it('requires both participants to belong to the supplied graph', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = withParticipant(makeEvidence('ASPECTS', graph), 'PLANET:MARS' as ParticipantId);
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

    it('accepts either endpoint order for undirected and bidirectional planet relationships', () => {
      for (const type of ['CONJUNCT', 'EXCHANGES'] as const) {
        const graph = makeGraph(type, 'JUPITER', 'SATURN');
        const evidence = makeEvidence(type, graph, 'PLANET:SATURN');
        expect(validateAdverseRelationshipEvidence({ graph, evidence }).classification).toBe('NON_ADVERSE');
      }
    });

    it('validates LORD_OF and OCCUPIES pairs against their house-node endpoints', () => {
      for (const type of ['LORD_OF', 'OCCUPIES'] as const) {
        const graph = makeGraph(type);
        const evidence = makeEvidence(type, graph);
        expect(evidence.relationshipTargetNodeId).toBe('HOUSE:10');
        expect(evidence.coreParticipantId).toBeUndefined();
        expect(validateAdverseRelationshipEvidence({ graph, evidence }).classification).toBe('NON_ADVERSE');
      }
    });

    it('falls back to structural evidence for an implicit composite with a house target', () => {
      const graph = makeGraphWithFacts([
        fact('PLANET', 'SATURN', 'HOUSE', '10', 'ASPECTS')
      ]);
      const evidence = makeEvidence('ASPECTS', graph);
      expect(evidence.candidateClassification).toBe('STRUCTURAL');
      expect(evidence.ruleId).toBe('P2-06E-STRUCTURAL-ASPECTS');
      expect(evidence.relationshipTargetNodeId).toBe('HOUSE:10');
      expect(evidence.coreParticipantId).toBeUndefined();
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('NON_ADVERSE');
    });

    it('throws when an explicit adverse composite is requested for a house target', () => {
      const graph = makeGraphWithFacts([
        fact('PLANET', 'SATURN', 'HOUSE', '10', 'ASPECTS')
      ]);
      const entry = getAdverseRelationshipTaxonomyEntry('ASPECTS');
      if (!entry?.compositeRule) throw new Error('Missing proposed ASPECTS composite rule.');
      const compositeRule = entry.compositeRule;
      expect(() => createAdverseRelationshipEvidence({
        entry,
        relationship: graph.edges[0],
        participantId: 'PLANET:SATURN',
        ruleId: compositeRule.ruleId
      })).toThrow(/requires a planet relationship target/);
    });

    it('allows an explicit adverse composite for a planet target', () => {
      const graph = makeGraph('ASPECTS');
      const entry = getAdverseRelationshipTaxonomyEntry('ASPECTS');
      if (!entry?.compositeRule) throw new Error('Missing proposed ASPECTS composite rule.');
      const evidence = createAdverseRelationshipEvidence({
        entry,
        relationship: graph.edges[0],
        participantId: 'PLANET:SATURN',
        ruleId: entry.compositeRule.ruleId
      });
      expect(evidence.candidateClassification).toBe('ADVERSE');
      expect(evidence.coreParticipantId).toBe('PLANET:JUPITER');
    });

    it('validator independently rejects a hand-constructed adverse house-target record', () => {
      const graph = makeGraphWithFacts([
        fact('PLANET', 'SATURN', 'HOUSE', '10', 'ASPECTS')
      ]);
      const entry = getAdverseRelationshipTaxonomyEntry('ASPECTS');
      if (!entry?.compositeRule) throw new Error('Missing proposed ASPECTS composite rule.');
      const structuralEvidence = makeEvidence('ASPECTS', graph);
      const evidence: AdverseRelationshipEvidence = {
        ...structuralEvidence,
        ruleId: entry.compositeRule.ruleId,
        candidateClassification: 'ADVERSE',
        evidenceId: buildAdverseRelationshipEvidenceId({
          taxonomyVersion: structuralEvidence.taxonomyVersion,
          ruleId: entry.compositeRule.ruleId,
          participantId: structuralEvidence.participantId,
          relationshipTargetNodeId: structuralEvidence.relationshipTargetNodeId,
          relationshipIdentityKey: structuralEvidence.relationshipIdentityKey
        })
      };
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('CORE_PARTICIPANT_NOT_PLANET');
    });

    it('rejects a declared CORE participant with no matching graph node', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = {
        ...makeEvidence('ASPECTS', graph),
        coreParticipantId: 'PLANET:MARS' as ParticipantId
      };
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('CORE_PARTICIPANT_NOT_FOUND');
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

    it('rejects an edge joining the correct participant to the wrong CORE participant', () => {
      const graph = makeGraphWithFacts([
        fact('PLANET', 'SATURN', 'PLANET', 'MARS', 'ASPECTS'),
        fact('PLANET', 'JUPITER', 'HOUSE', '11', 'OCCUPIES')
      ]);
      const evidence = {
        ...makeEvidence('ASPECTS', graph),
        coreParticipantId: 'PLANET:JUPITER' as ParticipantId
      };
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('PARTICIPANT_NOT_IN_RELATIONSHIP');
    });

    it('rejects an edge joining the correct CORE participant to the wrong candidate', () => {
      const graph = makeGraphWithFacts([
        fact('PLANET', 'MARS', 'PLANET', 'JUPITER', 'ASPECTS'),
        fact('PLANET', 'SATURN', 'HOUSE', '10', 'OCCUPIES')
      ]);
      const evidence = withParticipant(
        makeEvidence('ASPECTS', graph, 'PLANET:MARS'),
        'PLANET:SATURN'
      );
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('PARTICIPANT_NOT_IN_RELATIONSHIP');
    });

    it('rejects an edge connecting neither declared participant', () => {
      const graph = makeGraphWithFacts([
        fact('PLANET', 'MARS', 'PLANET', 'VENUS', 'ASPECTS'),
        fact('PLANET', 'SATURN', 'HOUSE', '10', 'OCCUPIES'),
        fact('PLANET', 'JUPITER', 'HOUSE', '11', 'OCCUPIES')
      ]);
      const evidence = withParticipant(
        makeEvidence('ASPECTS', graph, 'PLANET:MARS'),
        'PLANET:SATURN'
      );
      const result = validateAdverseRelationshipEvidence({ graph, evidence });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.diagnostics[0].code).toBe('PARTICIPANT_NOT_IN_RELATIONSHIP');
    });

    it('does not require a reverse edge when the taxonomy says reciprocity is not required', () => {
      const graph = makeGraphWithFacts([
        fact('PLANET', 'SATURN', 'PLANET', 'JUPITER', 'ASPECTS'),
        fact('PLANET', 'JUPITER', 'PLANET', 'SATURN', 'ASPECTS')
      ]);
      const evidence = makeEvidence(
        'ASPECTS',
        graph,
        'PLANET:SATURN',
        'P2-06E-STRUCTURAL-ASPECTS'
      );
      expect(validateAdverseRelationshipEvidence({ graph, evidence }).classification).toBe('NON_ADVERSE');
    });

    it('checks a REVERSE_EDGE_REQUIRED taxonomy fixture without changing registered edge semantics', () => {
      const graph = makeGraph('ASPECTS');
      const relationship = graph.edges[0];
      const registeredEntry = getAdverseRelationshipTaxonomyEntry('ASPECTS');
      if (!registeredEntry) throw new Error('Missing ASPECTS taxonomy entry.');
      const reverseRequiredFixture = {
        ...registeredEntry,
        reciprocity: 'REVERSE_EDGE_REQUIRED' as const
      };
      expect(hasRequiredReciprocalEdge(graph, relationship, reverseRequiredFixture)).toBe(false);

      const reciprocalGraph = makeGraphWithFacts([
        fact('PLANET', 'SATURN', 'PLANET', 'JUPITER', 'ASPECTS'),
        fact('PLANET', 'JUPITER', 'PLANET', 'SATURN', 'ASPECTS')
      ]);
      const reciprocalEdge = reciprocalGraph.edges.find(edge => edge.sourceNodeId === 'PLANET:SATURN');
      if (!reciprocalEdge) throw new Error('Missing test ASPECTS edge.');
      expect(hasRequiredReciprocalEdge(
        reciprocalGraph,
        reciprocalEdge,
        reverseRequiredFixture
      )).toBe(true);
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
      expect(evidence.candidateClassification).toBe('ADVERSE');
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.accepted).toBe(false);
      expect(result.diagnostics[0].code).toBe('APPROVAL_REQUIRED');
    });

    it('keeps approval data version-controlled and records no approved rules', () => {
      expect(PROPOSED_ADVERSE_RELATIONSHIP_APPROVAL).toMatchObject({
        taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
        approvedRuleIds: [],
        decisionReference: 'NOT_RECORDED',
        ownerId: 'NOT_RECORDED',
        status: 'PROPOSED',
        scope: `P2-06E:${ADVERSE_RELATIONSHIP_TAXONOMY_VERSION}`
      });
    });

    it('does not let a fully formed caller approval authorize a rule absent from the registry', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = makeEvidence('ASPECTS', graph);
      const result = validateAdverseRelationshipEvidence({
        graph,
        evidence,
        approval: {
          taxonomyVersion: ADVERSE_RELATIONSHIP_TAXONOMY_VERSION,
          approvedRuleIds: [evidence.ruleId],
          decisionReference: 'TEST-ONLY-RECEIPT',
          ownerId: 'TEST-ONLY-OWNER',
          status: 'APPROVED',
          scope: `P2-06E:${ADVERSE_RELATIONSHIP_TAXONOMY_VERSION}`
        }
      });
      expect(result.classification).toBe('UNRESOLVED');
      expect(result.accepted).toBe(false);
      expect(result.diagnostics[0].code).toBe('APPROVAL_REQUIRED');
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
          approvedRuleIds: [],
          decisionReference: 'TEST-ONLY-RECEIPT',
          ownerId: 'TEST-ONLY-OWNER',
          status: 'APPROVED',
          scope: `P2-06E:${ADVERSE_RELATIONSHIP_TAXONOMY_VERSION}`
        }
      });
      expect(result.classification).toBe('NON_ADVERSE');
      expect(result.accepted).toBe(false);
    });

  });

  describe('G. Conflicts and deterministic outputs', () => {
    it('reports conflicting classifications for one semantic identity', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = makeEvidence('ASPECTS', graph);
      const conflict = { ...evidence, candidateClassification: 'STRUCTURAL' as const };
      const results = validateAdverseRelationshipEvidenceBatch({
        graph,
        evidence: [evidence, conflict]
      });
      expect(results).toHaveLength(1);
      expect(results[0].classification).toBe('UNRESOLVED');
      expect(results[0].diagnostics[0].code).toBe('CLASSIFICATION_CONFLICT');
    });

    it('reports any semantic disagreement under a duplicate identity as a conflict', () => {
      const graph = makeGraph('ASPECTS');
      const evidence = makeEvidence('ASPECTS', graph);
      const conflicts: readonly AdverseRelationshipEvidence[] = [
        { ...evidence, candidateClassification: 'STRUCTURAL' },
        { ...evidence, direction: 'TARGET_TO_SOURCE' },
        { ...evidence, availability: 'UNAVAILABLE' },
        { ...evidence, relationshipType: 'CONJUNCT' },
        { ...evidence, participantId: 'PLANET:MARS' as ParticipantId },
        { ...evidence, coreParticipantId: 'PLANET:VENUS' },
        { ...evidence, ruleId: 'P2-06E-OTHER-RULE' },
        { ...evidence, provenance: { ...evidence.provenance, sourceIds: ['OTHER-SOURCE'] } },
        { ...evidence, provenance: { ...evidence.provenance, ruleIds: ['OTHER-RULE'] } },
        { ...evidence, provenance: { ...evidence.provenance, parentIds: ['OTHER-PARENT'] } }
      ];

      for (const conflict of conflicts) {
        const results = validateAdverseRelationshipEvidenceBatch({
          graph,
          evidence: [evidence, conflict]
        });
        expect(results[0].classification).toBe('UNRESOLVED');
        expect(results[0].diagnostics[0].code).toBe('CLASSIFICATION_CONFLICT');
      }
    });

    it('sorts batch output independently of evidence order', () => {
      const graph = makeGraphWithFacts([
        fact('PLANET', 'SATURN', 'PLANET', 'JUPITER', 'CONJUNCT'),
        fact('PLANET', 'SATURN', 'PLANET', 'MARS', 'CONJUNCT')
      ]);
      const first = makeEvidence('CONJUNCT', graph, 'PLANET:SATURN');
      const secondEdge = graph.edges.find(edge => edge.targetNodeId === 'PLANET:MARS');
      const entry = getAdverseRelationshipTaxonomyEntry('CONJUNCT');
      if (!secondEdge || !entry) throw new Error('Missing test CONJUNCT edge or taxonomy entry.');
      const second = createAdverseRelationshipEvidence({
        entry,
        relationship: secondEdge,
        participantId: 'PLANET:SATURN'
      });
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

function makeGraphWithFacts(facts: readonly CareerGraphFact[]) {
  return buildCareerAstroGraph({ facts });
}

function fact(
  sourceType: CareerGraphNodeType,
  sourceKey: string,
  targetType: CareerGraphNodeType,
  targetKey: string,
  relationship: CareerGraphEdgeType
): CareerGraphFact {
  return {
    sourceNode: { type: sourceType, key: sourceKey },
    targetNode: { type: targetType, key: targetKey },
    relationship,
    provenance
  };
}
