import { describe, expect, it } from 'vitest';
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';
import type { SelectionCandidate, SelectionResult } from '../selectionTypes';
import { materializeExplanationContext } from '../explanationSelectionMaterializer';

const context = {
  evidence: [], domainInterpretations: [], lifeThemes: [], dasha: { interpretation: null },
} as unknown as AiContext;
const evidence = {
  id: 'OCC-1', source: 'PLANET', effect: 'SUPPORT', strength: 'STRONG',
  priority: 'PRIMARY', statement: 'Synthetic evidence',
} as AiEvidence;
const finding: SelectionCandidate = {
  candidateId: 'OCC-1', kind: 'FINDING', owner: 'CAREER', taskRelevance: 'UNKNOWN',
};
const ready: SelectionResult = {
  outcome: 'COMPLETE', policyVersion: 'test', selectedIds: ['OCC-1'], omissions: [], diagnostics: [],
};
const adapted = {
  candidates: [finding], sourceReferences: new Map([['OCC-1', evidence]]), diagnostics: [],
};
const options = {
  task: 'GENERAL_QUERY' as const, context, adapted, selection: ready,
  ruleVersion: 'synthetic-rule', interpretationPolicyVersion: 'synthetic-policy',
};

describe('DES-02C2 materializer fail-closed invariants', () => {
  it('uses exact occurrence ID and original producer evidence statement', () => {
    const graph = materializeExplanationContext(options);
    expect(graph.findings).toEqual([expect.objectContaining({
      id: 'finding:evidence:OCC-1', kind: 'EVIDENCE',
      evidence: expect.objectContaining({ id: 'OCC-1', statement: 'Synthetic evidence' }),
    })]);
    expect(graph.canonicalConclusion).toBeNull();
  });

  it('rejects missing evidence source reference rather than reconstructing it', () => {
    expect(() => materializeExplanationContext({
      ...options, adapted: { ...adapted, sourceReferences: new Map() },
    })).toThrow(/missing producer source/);
  });

  it('rejects INSUFFICIENT before graph materialization', () => {
    expect(() => materializeExplanationContext({
      ...options, selection: { ...ready, outcome: 'INSUFFICIENT' },
    })).toThrow(/INSUFFICIENT/);
  });

  it('rejects relationship candidate with fabricated endpoint identity', () => {
    const edge: SelectionCandidate = {
      candidateId: 'relationship:WRONG:target', kind: 'RELATIONSHIP', owner: 'CAREER',
      provenance: {
        evidenceId: 'OCC-1', sourceFindingId: 'finding:evidence:OCC-1',
        targetFindingId: 'finding:assessment:CAREER:domain', relationshipType: 'SUPPORTS',
      },
    };
    expect(() => materializeExplanationContext({
      ...options,
      adapted: { ...adapted, candidates: [finding, edge] },
      selection: { ...ready, selectedIds: ['OCC-1', edge.candidateId] },
    })).toThrow(/missing producer source/);
  });
});
