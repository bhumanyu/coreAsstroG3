import { describe, expect, it } from 'vitest';
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';
import type { AiTask } from '../../types/aiRequestTypes';
import { adaptExplanationSelectionInput } from '../explanationSelectionAdapter';

const TASKS: readonly AiTask[] = [
  'CAREER_ANALYSIS', 'WEALTH_ANALYSIS', 'CHART_SYNTHESIS',
  'LIFE_ANALYSIS_EXPLANATION', 'DASHA_ANALYSIS', 'LIFE_THEME_ANALYSIS',
  'SELECTED_PERIOD_ANALYSIS', 'GENERAL_QUERY',
];

function evidence(id: string, overrides: Partial<AiEvidence> = {}): AiEvidence {
  return {
    id, source: 'PLANET', effect: 'SUPPORT', strength: 'MODERATE',
    priority: 'SECONDARY', statement: `Synthetic evidence ${id}`,
    ...overrides,
  };
}

function context(
  items: readonly AiEvidence[],
  options: {
    owners?: readonly { domain: string; ids: readonly string[]; keys?: readonly string[] }[];
    canonical?: 'CAREER' | 'WEALTH' | 'LIFE';
    selected?: {
      availableEvidence: readonly AiEvidence[];
      evidence: readonly {
        evidenceId?: string;
        identityKey?: string;
        stage: 'CAREER' | 'WEALTH';
        referenceKind?: 'EVIDENCE' | 'RULE';
        classification?: 'SUPPORTING' | 'CHALLENGING' | 'NEUTRAL' | 'MIXED' | 'UNRESOLVED';
      }[];
    };
  } = {},
): AiContext {
  // Minimal synthetic producer DTO: only fields read by the adapter and
  // existing ownership resolver are populated. No personal/birth data.
  return {
    evidence: items,
    domainInterpretations: (options.owners ?? []).map((owner) => ({
      domain: owner.domain,
      evidenceOccurrenceIds: owner.ids,
      evidenceIdentityKeys: owner.keys ?? [],
      evidence: [],
    })),
    ...(options.canonical === 'CAREER' ? { career: { canonicalC11: { finalStatus: 'SUPPORTED', statement: 'Synthetic canonical' } } } : {}),
    ...(options.canonical === 'WEALTH' ? { wealth: { finalSynthesis: { status: 'SUPPORTED', summary: 'Synthetic canonical' } } } : {}),
    ...(options.canonical === 'LIFE' ? { lifeAnalysis: { status: 'SUPPORTED' } } : {}),
    ...(options.selected ? { selectedPeriod: options.selected } : {}),
  } as unknown as AiContext;
}

const owner = (domain: string, ...ids: string[]) => [{ domain, ids }];

describe('DES-02C1A — canonical and evidence candidate adapter', () => {
  it.each(TASKS)('maps evidence for %s without invoking the selector', (task) => {
    const e = evidence('OCC-1');
    const ctx = context([e], { owners: owner('CAREER', e.id) });
    const result = adaptExplanationSelectionInput({ task, context: ctx });
    if (task === 'WEALTH_ANALYSIS') {
      expect(result.candidates).toEqual([]);
      expect(result.diagnostics.map((d) => d.code)).toContain('TASK_SCOPE_MISMATCH');
    } else {
      expect(result.candidates.map((c) => c.candidateId)).toEqual(['OCC-1']);
      expect(result.sourceReferences.get('OCC-1')).toBe(e);
      expect(result.candidates[0].kind).toBe('FINDING');
    }
  });

  it.each([
    ['CAREER_ANALYSIS', 'CAREER', 'context.career.canonicalC11'],
    ['WEALTH_ANALYSIS', 'WEALTH', 'context.wealth.finalSynthesis'],
    ['CHART_SYNTHESIS', 'LIFE', 'context.lifeAnalysis'],
    ['LIFE_ANALYSIS_EXPLANATION', 'LIFE', 'context.lifeAnalysis'],
  ] as const)('maps existing canonical source for %s, never fabricating evidence', (task, source, id) => {
    const result = adaptExplanationSelectionInput({ task, context: context([], { canonical: source }) });
    expect(result.candidates).toEqual([expect.objectContaining({
      candidateId: id, kind: 'CANONICAL', provenance: { canonicalSourcePath: id },
    })]);
    expect(result.sourceReferences.size).toBe(0);
    // A canonical source locator is NEVER an evidence occurrence lookup ID.
    expect(result.sourceReferences.has(id)).toBe(false);
    expect(result.candidates[0].candidateId).not.toBe('SYNTHETIC-EVIDENCE');
    expect(adaptExplanationSelectionInput({ task, context: context([]) }).candidates).toEqual([]);
  });

  it.each(['DASHA_ANALYSIS', 'LIFE_THEME_ANALYSIS', 'SELECTED_PERIOD_ANALYSIS', 'GENERAL_QUERY'] as const)(
    'does not manufacture a canonical candidate for %s', (task) => {
      expect(adaptExplanationSelectionInput({
        task, context: context([], { canonical: 'LIFE' }),
      }).candidates).toEqual([]);
    },
  );

  it('collapses identical duplicate occurrences and preserves an original source object', () => {
    const e = evidence('SAME');
    const clone = { ...e };
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([e, clone], { owners: owner('CAREER', 'SAME') }),
    });
    expect(result.candidates.map((c) => c.candidateId)).toEqual(['SAME']);
    expect(result.sourceReferences.get('SAME')).toBe(e);
    expect(result.diagnostics).toEqual([]);
  });

  it('accepts identical fields with different insertion order without merging conflicting values', () => {
    const first = evidence('ORDERED', { identityKey: 'KEY', ruleId: 'RULE' });
    const reordered = {
      ruleId: 'RULE', identityKey: 'KEY', statement: first.statement,
      priority: first.priority, strength: first.strength, effect: first.effect,
      source: first.source, id: first.id,
    } as AiEvidence;
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([first, reordered], { owners: owner('CAREER', 'ORDERED') }),
    });
    expect(result.candidates.map(c => c.candidateId)).toEqual(['ORDERED']);
    expect(result.diagnostics).toEqual([]);
    expect(result.sourceReferences.get('ORDERED')).toBe(first);
  });

  it('excludes conflicting same-ID occurrences with a typed diagnostic', () => {
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([evidence('CONFLICT'), evidence('CONFLICT', { strength: 'WEAK' })], {
        owners: owner('CAREER', 'CONFLICT'),
      }),
    });
    expect(result.candidates).toEqual([]);
    expect(result.sourceReferences.size).toBe(0);
    expect(result.diagnostics).toEqual([expect.objectContaining({
      code: 'DUPLICATE_EVIDENCE_CONFLICT', candidateId: 'CONFLICT',
    })]);
  });

  it('mirrors OWNER_MISSING, OWNER_AMBIGUOUS and TASK_SCOPE_MISMATCH exclusions', () => {
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([evidence('MISSING'), evidence('AMBIGUOUS'), evidence('WRONG')], {
        owners: [
          { domain: 'CAREER', ids: ['AMBIGUOUS'] },
          { domain: 'WEALTH', ids: ['AMBIGUOUS', 'WRONG'] },
        ],
      }),
    });
    expect(result.candidates).toEqual([]);
    expect(result.diagnostics.map((d) => [d.candidateId, d.code])).toEqual([
      ['AMBIGUOUS', 'OWNER_AMBIGUOUS'],
      ['MISSING', 'OWNER_MISSING'],
      ['WRONG', 'TASK_SCOPE_MISMATCH'],
    ]);
  });

  it('keeps occurrence ID, semantic identity, rule provenance and strength independent', () => {
    const e = evidence('OCCURRENCE', {
      identityKey: 'SEMANTIC', ruleId: 'RULE-7',
      derivedFromIds: ['SOURCE-RECORD-9'], strength: 'STRONG', priority: 'PRIMARY',
    });
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([e], { owners: [{ domain: 'CAREER', ids: [], keys: ['SEMANTIC'] }] }),
    });
    expect(result.candidates[0]).toMatchObject({
      candidateId: 'OCCURRENCE', strength: 'STRONG', priority: 'PRIMARY',
      taskRelevance: 'UNKNOWN',
      provenance: { identityKey: 'SEMANTIC', ruleId: 'RULE-7', derivedFromIds: ['SOURCE-RECORD-9'] },
    });
    expect(result.candidates[0].dependencies).toBeUndefined();
    expect(result.sourceReferences.get('OCCURRENCE')).toBe(e);
  });

  it('uses selected-period evidence namespace without identityKey-only period linkage', () => {
    const e = evidence('ACTUAL', { identityKey: 'SHARED' });
    const ctx = context([], {
      selected: {
        availableEvidence: [e],
        evidence: [{ evidenceId: 'OTHER', identityKey: 'SHARED', stage: 'CAREER', classification: 'SUPPORTING' }],
      },
    });
    const result = adaptExplanationSelectionInput({ task: 'SELECTED_PERIOD_ANALYSIS', context: ctx });
    expect(result.candidates[0]).toMatchObject({ candidateId: 'ACTUAL', taskRelevance: 'UNKNOWN' });
    expect(result.candidates[0].periodReference).toBeUndefined();
    expect(result.diagnostics).toEqual([expect.objectContaining({
      code: 'SELECTED_PERIOD_REFERENCE_MISMATCH', candidateId: 'ACTUAL',
    })]);
    expect(result.sourceReferences.get('ACTUAL')).toBe(e);
  });

  it('retains exact selected-period occurrence linkage without inferring polarity as relevance', () => {
    const e = evidence('ACTUAL', { identityKey: 'SHARED' });
    const ctx = context([], {
      selected: {
        availableEvidence: [e],
        evidence: [{ evidenceId: 'ACTUAL', identityKey: 'SHARED', stage: 'CAREER', classification: 'CHALLENGING' }],
      },
    });
    const result = adaptExplanationSelectionInput({ task: 'SELECTED_PERIOD_ANALYSIS', context: ctx });
    expect(result.candidates[0].periodReference).toMatchObject({
      evidenceId: 'ACTUAL', classification: 'CHALLENGING',
    });
    expect(result.candidates[0].taskRelevance).toBe('UNKNOWN');
  });

  it.each([
    ['ABSENT', [], 'SELECTED_PERIOD_REFERENCE_ABSENT'],
    ['MULTIPLE', [
      { evidenceId: 'ACTUAL', stage: 'CAREER', classification: 'SUPPORTING' },
      { evidenceId: 'ACTUAL', stage: 'CAREER', classification: 'CHALLENGING' },
    ], 'SELECTED_PERIOD_REFERENCE_MULTIPLE'],
    ['RULE', [{ evidenceId: 'ACTUAL', stage: 'CAREER', referenceKind: 'RULE', classification: 'SUPPORTING' }], 'SELECTED_PERIOD_REFERENCE_RULE_KIND'],
    ['UNRESOLVED', [{ evidenceId: 'ACTUAL', stage: 'CAREER', classification: 'UNRESOLVED' }], 'SELECTED_PERIOD_REFERENCE_CLASSIFICATION_UNRESOLVED'],
  ] as const)('distinguishes selected-period reference outcome %s', (_label, references, code) => {
    const e = evidence('ACTUAL');
    const ctx = context([], {
      selected: {
        availableEvidence: [e],
        evidence: references.map(ref => ({ ...ref, stage: 'CAREER' as const })),
      },
    });
    const result = adaptExplanationSelectionInput({ task: 'SELECTED_PERIOD_ANALYSIS', context: ctx });
    expect(result.candidates[0].periodReference).toBeUndefined();
    expect(result.candidates[0].taskRelevance).toBe('UNKNOWN');
    expect(result.diagnostics).toEqual([expect.objectContaining({ code, candidateId: 'ACTUAL' })]);
  });

  it('never creates relationship/rule candidates or dependency edges in C1A', () => {
    const e = evidence('RULE-EVIDENCE', { ruleId: 'R1' });
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([e], { owners: owner('CAREER', e.id) }),
    });
    expect(result.candidates).toEqual([expect.objectContaining({
      kind: 'FINDING', provenance: { ruleId: 'R1' },
    })]);
    expect(result.candidates[0].dependencies).toBeUndefined();
  });

  it('does not mutate inputs and is permutation-invariant for distinct occurrences', () => {
    const a = evidence('A');
    const b = evidence('B', { strength: 'WEAK' });
    const owners = owner('CAREER', 'A', 'B');
    const first = context([b, a], { owners });
    const second = context([a, b], { owners });
    const before = JSON.stringify(first);
    const x = adaptExplanationSelectionInput({ task: 'CAREER_ANALYSIS', context: first });
    const y = adaptExplanationSelectionInput({ task: 'CAREER_ANALYSIS', context: second });
    expect(first.evidence[0]).toBe(b);
    expect(JSON.stringify(first)).toBe(before);
    expect(x.candidates).toEqual(y.candidates);
    expect(x.diagnostics).toEqual(y.diagnostics);
    expect([...x.sourceReferences.keys()]).toEqual([...y.sourceReferences.keys()]);
    for (const candidate of x.candidates) {
      expect(x.sourceReferences.get(candidate.candidateId)).toBeDefined();
      expect(x.sourceReferences.get(candidate.candidateId)?.id).toBe(candidate.candidateId);
    }
  });
});
