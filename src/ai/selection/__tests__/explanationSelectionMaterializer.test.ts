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

  it('materializes when a canonical conclusion lacks the rule-ID field', () => {
    const canonicalContext = {
      ...context,
      career: { canonicalC11: { finalStatus: 'SUPPORTED', statement: 'Synthetic canonical' } },
    } as unknown as AiContext;
    const canonicalCandidate: SelectionCandidate = {
      candidateId: 'context.career.canonicalC11', kind: 'CANONICAL',
      taskRelevance: 'UNKNOWN',
      provenance: { canonicalSourcePath: 'context.career.canonicalC11' },
    };
    const graph = materializeExplanationContext({
      task: 'CAREER_ANALYSIS', context: canonicalContext,
      adapted: {
        candidates: [canonicalCandidate], sourceReferences: new Map(), diagnostics: [],
      },
      selection: { ...ready, selectedIds: ['context.career.canonicalC11'] },
      ruleVersion: 'synthetic-rule', interpretationPolicyVersion: 'synthetic-policy',
    });
    expect(graph.canonicalConclusion).toEqual(expect.objectContaining({
      sourceModule: 'C11', finalStatus: 'SUPPORTED',
    }));
    expect(graph.rules).toEqual([]);
    expect(graph.findings).toEqual([]);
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
