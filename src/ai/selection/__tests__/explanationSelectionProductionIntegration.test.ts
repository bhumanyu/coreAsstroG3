import { describe, expect, it } from 'vitest';
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';
import type { AiTask } from '../../types/aiRequestTypes';
import { adaptExplanationSelectionInput, relationshipCandidateId } from '../explanationSelectionAdapter';
import { select } from '../deterministicSelector';
import { materializeExplanationContext } from '../explanationSelectionMaterializer';
import { buildSelectedExplanationContext } from '../buildSelectedExplanationContext';
import { buildClaimCatalog } from '../../../../server/src/ai/claimCatalog';
import { getSelectionPolicy } from '../selectionPolicy';

const versions = { ruleVersion: 'synthetic-rules', interpretationPolicyVersion: 'synthetic-policy' };
const item = (id: string, overrides: Partial<AiEvidence> = {}): AiEvidence => ({
  id, source: 'CAREER', effect: 'SUPPORT', strength: 'MODERATE',
  priority: 'PRIMARY', statement: 'Synthetic occurrence ' + id, ...overrides,
});
const producer = (evidence: readonly AiEvidence[]): AiContext => ({
  evidence,
  career: { canonicalC11: { finalStatus: 'SUPPORTED', statement: 'Synthetic career canonical' } },
  domainInterpretations: [{
    domain: 'CAREER', evidenceOccurrenceIds: evidence.map(e => e.id),
    evidenceIdentityKeys: [], evidence: [],
    conclusion: { statement: 'Synthetic career assessment' },
  }],
  lifeThemes: [], dasha: {},
} as unknown as AiContext);

function pipeline(context: AiContext, task: AiTask) {
  const adapted = adaptExplanationSelectionInput({ context, task });
  const selection = select({ task, candidates: adapted.candidates });
  expect(selection.outcome).not.toBe('INSUFFICIENT');
  const graph = materializeExplanationContext({
    task, context, adapted, selection, ...versions,
  });
  const catalog = buildClaimCatalog(graph);
  return { adapted, selection, graph, catalog };
}

describe('DES-02C2 production graph/catalog integration (synthetic only)', () => {
  it('encodes each relationship endpoint independently, including empty and adversarial components', () => {
    const pairs: readonly (readonly [string, string])[] = [
      ['A:B', 'C'], ['A', 'B:C'], ['A%3AB', 'C'],
      ['A B', 'C'], ['A', 'B C'], ['', 'A:B'], ['A:', 'B'],
      ['A', ''], ['', 'A'], ['', ''],
    ];
    const ids = pairs.map(([evidenceId, targetId]) => relationshipCandidateId(evidenceId, targetId));
    expect(new Set(ids).size).toBe(pairs.length);
    for (const [i, [evidenceId, targetId]] of pairs.entries()) {
      expect(ids[i]).toBe(
        'relationship:' + encodeURIComponent(evidenceId) + ':' + encodeURIComponent(targetId),
      );
    }
    expect(ids[0]).not.toBe(ids[1]);
    expect(ids[0]).not.toBe(ids[2]);
  });

  it('rejects a relationship candidate with a legacy unencoded ID even when its endpoints are valid', () => {
    const context = producer([item('A:B', { effect: 'SUPPORT' })]);
    const adapted = adaptExplanationSelectionInput({ task: 'CAREER_ANALYSIS', context });
    const original = adapted.candidates.find(c => c.kind === 'RELATIONSHIP');
    expect(original).toBeDefined();
    if (!original) return;
    expect(original.candidateId).toBe(relationshipCandidateId('A:B', 'finding:assessment:CAREER:domain'));
    const selectedOriginal = adapted.candidates.map(c => c.candidateId);
    expect(() => materializeExplanationContext({
      task: 'CAREER_ANALYSIS', context, adapted,
      selection: { outcome: 'COMPLETE', policyVersion: 'synthetic', selectedIds: selectedOriginal,
        omissions: [], diagnostics: [] }, ...versions,
    })).not.toThrow();
    const malformed = {
      ...original,
      candidateId: 'relationship:A:B:finding:assessment:CAREER:domain',
    };
    const candidates = adapted.candidates.map(c => c === original ? malformed : c);
    expect(malformed.dependencies).toEqual(original.dependencies);
    expect(malformed.provenance).toEqual(original.provenance);
    const selectedIds = candidates.map(c => c.candidateId);
    expect(() => materializeExplanationContext({
      task: 'CAREER_ANALYSIS', context,
      adapted: { ...adapted, candidates },
      selection: {
        outcome: 'COMPLETE', policyVersion: 'synthetic',
        selectedIds, omissions: [], diagnostics: [],
      } as unknown as ReturnType<typeof select>,
      ...versions,
    })).toThrow(/missing producer source/);
  });

  it('materializes actual evidence→assessment relationship and rule closure', () => {
    const { graph, catalog } = pipeline(producer([
      item('PROD-1', { ruleId: 'R:CAREER' }),
    ]), 'CAREER_ANALYSIS');
    const evidenceId = 'finding:evidence:PROD-1';
    const assessmentId = 'finding:assessment:CAREER:domain';
    expect(graph.canonicalConclusion).not.toBeNull();
    expect(graph.findings.map(f => f.id)).toEqual(expect.arrayContaining([evidenceId, assessmentId]));
    expect(graph.relationships).toContainEqual({
      sourceFindingId: evidenceId, targetFindingId: assessmentId,
      evidenceId: 'PROD-1', type: 'SUPPORTS',
    });
    expect(graph.rules).toContainEqual({ ruleId: 'R:CAREER', findingIds: [evidenceId] });
    const choices = JSON.parse(catalog.input).choices as { kind: string }[];
    expect(choices.map(c => c.kind)).toContain('RELATIONSHIP');
    expect(choices.map(c => c.kind)).toContain('RULE');
  });

  it('emits selection omission for a non-canonical task when RULE candidate is omitted', () => {
    const context = producer([item('OMIT-RULE', { ruleId: 'R:OMITTED' })]);
    const adapted = adaptExplanationSelectionInput({ task: 'GENERAL_QUERY', context });
    expect(adapted.candidates.some(c => c.kind === 'RULE')).toBe(true);
    const selection = select({
      task: 'GENERAL_QUERY', candidates: adapted.candidates,
      capacity: { maxSelected: 2 },
    });
    expect(selection.selectedIds).not.toContain('rule:R%3AOMITTED:CAREER');
    const graph = materializeExplanationContext({
      task: 'GENERAL_QUERY', context, adapted, selection, ...versions,
    });
    expect(graph.diagnostics).toContainEqual(expect.objectContaining({
      code: 'SELECTION_RULE_OMITTED', ruleId: 'R:OMITTED',
      relatedEvidenceIds: ['OMIT-RULE'],
    }));
    expect(graph.rules).toEqual([]);
  });

  it('retains valid selected-period occurrence reference and excludes invalid bridge', () => {
    const context = {
      ...producer([]),
      selectedPeriod: {
        availableEvidence: [
          item('PER-VALID'), item('PER-INVALID', { identityKey: 'SHARED' }),
        ],
        evidence: [
          { evidenceId: 'PER-VALID', stage: 'CAREER', classification: 'SUPPORTING' },
          { evidenceId: 'OTHER', identityKey: 'SHARED', stage: 'CAREER', classification: 'CHALLENGING' },
        ],
      },
    } as unknown as AiContext;
    const { graph, adapted, catalog } = pipeline(context, 'SELECTED_PERIOD_ANALYSIS');
    expect(adapted.diagnostics).toContainEqual(expect.objectContaining({
      code: 'SELECTED_PERIOD_REFERENCE_MISMATCH', candidateId: 'PER-INVALID',
    }));
    expect(graph.selectedPeriodReferences).toEqual([
      { evidenceId: 'PER-VALID', effect: 'SUPPORT' },
    ]);
    expect(graph.relationships.map(r => r.evidenceId)).toEqual(['PER-VALID']);
    expect(() => JSON.parse(catalog.input)).not.toThrow();
  });

  it('READY orchestration produces the same graph as the direct real pipeline', () => {
    const context = producer([item('ORCH-1', { ruleId: 'R-ORCH' })]);
    const direct = pipeline(context, 'CAREER_ANALYSIS');
    const result = buildSelectedExplanationContext(context, 'CAREER_ANALYSIS', versions);
    expect(result.outcome).toBe('READY');
    if (result.outcome === 'READY') {
      expect(result.explanationContext).toEqual(direct.graph);
      expect(buildClaimCatalog(result.explanationContext).input).toBe(direct.catalog.input);
    }
  });
  it('C3 catalog completeness is computed after real selector and materializer', () => {
    const context = producer([item('C3-FINDING', { ruleId: 'R:C3' })]);
    const { graph } = pipeline(context, 'CAREER_ANALYSIS');
    const complete = buildClaimCatalog(graph);
    expect(complete.completeness).toBe('COMPLETE');
    expect(complete.omissions).toEqual([]);
    expect(complete.bytes).toBe(Buffer.byteLength(complete.input, 'utf8'));
    const partial = buildClaimCatalog(graph, { capacity: { maxChoices: 2 } });
    expect(partial.completeness).not.toBe('COMPLETE');
    expect(partial.omitted).toBe(partial.omissions.length);
    expect(partial.omissions.every(o => o.reason === 'CATALOG_CHOICE_LIMIT' ||
      o.reason === 'DEPENDENCY_NOT_ADMITTED')).toBe(true);
  });

  const taskMatrix: readonly { task: AiTask; canonical: 'C11' | 'CW-05' | 'LIFE_ANALYSIS' | null }[] = [
    { task: 'CAREER_ANALYSIS', canonical: 'C11' },
    { task: 'WEALTH_ANALYSIS', canonical: 'CW-05' },
    { task: 'CHART_SYNTHESIS', canonical: 'LIFE_ANALYSIS' },
    { task: 'LIFE_ANALYSIS_EXPLANATION', canonical: 'LIFE_ANALYSIS' },
    { task: 'DASHA_ANALYSIS', canonical: null },
    { task: 'LIFE_THEME_ANALYSIS', canonical: null },
    { task: 'SELECTED_PERIOD_ANALYSIS', canonical: null },
    { task: 'GENERAL_QUERY', canonical: null },
  ];
  const taskProducer = (): AiContext => ({
    ...producer([item('TASK-MATRIX', { ruleId: 'R:MATRIX' })]),
    wealth: { finalSynthesis: { status: 'SUPPORTED', summary: 'Synthetic wealth authority' } },
    lifeAnalysis: { status: 'SUPPORTED', overallStatement: 'Synthetic life authority' },
  } as unknown as AiContext);

  it.each(taskMatrix)('$task: real adapter, selector, materializer, catalog and repeated deterministic output', ({ task, canonical }) => {
    const context = taskProducer();
    const adapted = adaptExplanationSelectionInput({ task, context });
    const selection = select({ task, candidates: adapted.candidates });
    const selected = buildSelectedExplanationContext(context, task, versions);
    expect(selected.outcome).toBe('READY');
    expect(selection.outcome).not.toBe('INSUFFICIENT');
    if (selected.outcome !== 'READY') return;
    const graph = materializeExplanationContext({ task, context, adapted, selection, ...versions });
    expect(selected.explanationContext).toEqual(graph);
    expect(graph.canonicalConclusion?.sourceModule ?? null).toBe(canonical);
    const catalog = buildClaimCatalog(graph);
    expect(catalog.bytes).toBe(Buffer.byteLength(catalog.input, 'utf8'));
    expect(catalog.omitted).toBe(catalog.omissions.length);
    expect(catalog.completeness).not.toBe('INSUFFICIENT');
    const repeated = buildSelectedExplanationContext(context, task, versions);
    expect(repeated).toEqual(selected);
    if (repeated.outcome === 'READY') {
      const again = buildClaimCatalog(repeated.explanationContext);
      expect(again.input).toBe(catalog.input);
      expect(again.bytes).toBe(catalog.bytes);
      expect(again.completeness).toBe(catalog.completeness);
    }
    const allowed = getSelectionPolicy(task).permittedOwners;
    expect(graph.findings.every(f => allowed.includes(f.owner))).toBe(true);
  });

  it.each(taskMatrix)('$task: absent canonical follows actual task policy without fabricated authority', ({ task, canonical }) => {
    const context = { ...taskProducer(), career: undefined, wealth: undefined, lifeAnalysis: undefined } as AiContext;
    const result = buildSelectedExplanationContext(context, task, versions);
    expect(result.outcome).toBe(canonical ? 'INSUFFICIENT' : 'READY');
    if (result.outcome === 'INSUFFICIENT') {
      expect(result).not.toHaveProperty('explanationContext');
      expect(result.selection.diagnostics.map(d => d.code)).toContain('MISSING_REQUIRED_CANONICAL');
    } else {
      expect(result.explanationContext.canonicalConclusion).toBeNull();
      const catalog = buildClaimCatalog(result.explanationContext);
      expect(catalog.canonicalOmitted).toBe(false);
      expect(catalog.completeness).not.toBe('INSUFFICIENT');
    }
  });

  it.each(taskMatrix)('$task: zero selector admission/evaluation slots never fabricate a graph (not catalog capacity)', ({ task }) => {
    const context = taskProducer();
    const capacity = { maxSelected: 0, maxCandidates: 0 };
    const a = buildSelectedExplanationContext(context, task, { ...versions, capacity });
    const b = buildSelectedExplanationContext(context, task, { ...versions, capacity });
    expect(a).toEqual(b);
    expect(a.selection.selectedIds).toEqual([]);
    if (a.outcome === 'INSUFFICIENT') {
      expect(a).not.toHaveProperty('explanationContext');
    } else {
      expect(a.explanationContext.findings).toEqual([]);
      const catalog = buildClaimCatalog(a.explanationContext);
      expect(catalog.bytes).toBe(Buffer.byteLength(catalog.input, 'utf8'));
    }
  });

  it.each(taskMatrix.filter(t => t.canonical === null))('$task: canonical candidate is ineligible on non-authorizing task', ({ task }) => {
    const adapted = adaptExplanationSelectionInput({ task, context: taskProducer() });
    const injected = {
      candidateId: 'canonical:INJECTED', kind: 'CANONICAL' as const,
    };
    const result = select({ task, candidates: [...adapted.candidates, injected] });
    expect(result.selectedIds).not.toContain(injected.candidateId);
    expect(result.omissions).toContainEqual(expect.objectContaining({
      candidateId: injected.candidateId, reason: 'INELIGIBLE',
    }));
    expect(result.diagnostics.map(d => d.code)).toContain('CANONICAL_NOT_DEFINED_FOR_TASK');
  });

});
