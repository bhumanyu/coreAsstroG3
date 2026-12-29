import { describe, expect, it } from 'vitest';
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';
import type { AiTask } from '../../types/aiRequestTypes';
import { adaptExplanationSelectionInput, relationshipCandidateId } from '../explanationSelectionAdapter';
import { buildExplanationContext } from '../../context/buildExplanationContext';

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
      // C1B: the CAREER domain-interpretation fallback also mints an
      // ASSESSMENT finding candidate (UNAVAILABLE status, so no relationship).
      expect(result.candidates.map((c) => c.candidateId)).toEqual([
        'OCC-1', 'finding:assessment:CAREER:domain',
      ]);
      expect(result.candidates[0].kind).toBe('FINDING');
      expect(result.sourceReferences.get('OCC-1')).toBe(e);
    }
  });

  it.each([
    ['CAREER_ANALYSIS', 'CAREER', 'context.career.canonicalC11'],
    ['WEALTH_ANALYSIS', 'WEALTH', 'context.wealth.finalSynthesis'],
    ['CHART_SYNTHESIS', 'LIFE', 'context.lifeAnalysis'],
    ['LIFE_ANALYSIS_EXPLANATION', 'LIFE', 'context.lifeAnalysis'],
  ] as const)('maps existing canonical source for %s, never fabricating evidence', (task, source, id) => {
    const result = adaptExplanationSelectionInput({ task, context: context([], { canonical: source }) });
    // C1B: CAREER/WEALTH canonical sources also mint their domain assessment.
    const assessmentId = source === 'CAREER' ? 'finding:assessment:CAREER:domain'
      : source === 'WEALTH' ? 'finding:assessment:WEALTH:domain' : undefined;
    expect(result.candidates.map((c) => c.candidateId)).toEqual(
      assessmentId ? [id, assessmentId] : [id],
    );
    expect(result.candidates[0]).toEqual(expect.objectContaining({
      candidateId: id, kind: 'CANONICAL', provenance: { canonicalSourcePath: id },
    }));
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
    expect(result.candidates.map((c) => c.candidateId)).toEqual(['SAME', 'finding:assessment:CAREER:domain']);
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
    expect(result.candidates.map(c => c.candidateId)).toEqual([
      'ORDERED', 'finding:assessment:CAREER:domain', 'rule:RULE:CAREER',
    ]);
    expect(result.diagnostics).toEqual([]);
    expect(result.sourceReferences.get('ORDERED')).toBe(first);
    expect(result.candidates.find(c => c.candidateId === 'rule:RULE:CAREER')).toEqual(expect.objectContaining({
      kind: 'RULE',
      dependencies: [expect.objectContaining({
        targetCandidateId: 'ORDERED',
        dependencyKind: 'RULE_ASSOCIATED_FINDING',
      })],
    }));
  });

  it('encodes rule identity components without owner-like suffix collisions', () => {
    const ids = ['R:CAREER', 'R%CAREER', 'R CAREER', 'R:WEALTH', 'R'];
    const entries = ids.map((ruleId, i) => evidence('RULE-OCC-' + i, { ruleId }));
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context(entries, { owners: owner('CAREER', ...entries.map(e => e.id)) }),
    });
    const rules = result.candidates.filter(c => c.kind === 'RULE');
    expect(rules).toHaveLength(ids.length);
    expect(new Set(rules.map(c => c.candidateId)).size).toBe(ids.length);
    for (const rule of rules) {
      expect(rule.candidateId).toBe('rule:' + encodeURIComponent(rule.provenance!.ruleId as string) + ':CAREER');
      expect(ids).toContain(rule.provenance!.ruleId);
    }
  });

  it('excludes conflicting same-ID occurrences with a typed diagnostic', () => {
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([evidence('CONFLICT'), evidence('CONFLICT', { strength: 'WEAK' })], {
        owners: owner('CAREER', 'CONFLICT'),
      }),
    });
    expect(result.candidates.map(c => c.candidateId)).toEqual(['finding:assessment:CAREER:domain']);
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
    expect(result.candidates.map(c => c.candidateId)).toEqual(['finding:assessment:CAREER:domain']);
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
      // ABSENT references confer no ownership; the domain projection supplies it.
      owners: owner('CAREER', 'ACTUAL'),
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

  it('maps rule-bearing evidence to a RULE candidate with occurrence-level dependencies (C1B)', () => {
    const e = evidence('RULE-EVIDENCE', { ruleId: 'R1' });
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([e], { owners: owner('CAREER', e.id) }),
    });
    const rule = result.candidates.find(c => c.candidateId === 'rule:R1:CAREER');
    expect(rule).toEqual(expect.objectContaining({
      kind: 'RULE', owner: 'CAREER', taskRelevance: 'UNKNOWN',
      provenance: { ruleId: 'R1' },
      dependencies: [{
        targetCandidateId: 'RULE-EVIDENCE',
        category: 'REQUIRED',
        dependencyKind: 'RULE_ASSOCIATED_FINDING',
      }],
    }));
    // The FINDING candidate itself carries no dependency edges.
    expect(result.candidates.find(c => c.candidateId === 'RULE-EVIDENCE')?.dependencies).toBeUndefined();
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
    // sourceReferences covers only evidence-occurrence FINDING candidates;
    // assessment/relationship/rule candidates are graph-level and have none.
    for (const [id, ref] of x.sourceReferences) {
      const candidate = x.candidates.find(c => c.candidateId === id);
      expect(candidate).toBeDefined();
      expect(candidate?.kind).toBe('FINDING');
      expect(ref.id).toBe(id);
    }
    // Graph-level candidates (assessment/relationship/rule) never appear in
    // sourceReferences, which maps only evidence occurrences.
    const assessment = x.candidates.find(c => c.candidateId === 'finding:assessment:CAREER:domain');
    expect(assessment).toBeDefined();
    expect(x.sourceReferences.has('finding:assessment:CAREER:domain')).toBe(false);
  });
});

describe('DES-02C1B — assessment, relationship and rule candidates', () => {
  const CAREER_ASSESSMENT = 'finding:assessment:CAREER:domain';

  it('mints assessment FINDING candidates for every producer assessment source', () => {
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([], {
        canonical: 'CAREER',
        owners: [{ domain: 'WEALTH', ids: ['W-1'] }],
      }),
    });
    // CAREER canonical + CAREER domain fallback dedup to one CAREER
    // assessment; the WEALTH domain interpretation is out of scope for
    // CAREER_ANALYSIS and mints nothing.
    expect(result.candidates.map(c => c.candidateId)).toEqual([
      'context.career.canonicalC11', CAREER_ASSESSMENT,
    ]);
    expect(result.candidates.find(c => c.candidateId === CAREER_ASSESSMENT)).toEqual(expect.objectContaining({
      kind: 'FINDING', owner: 'CAREER', taskRelevance: 'UNKNOWN',
      provenance: { assessmentStatus: 'EVALUATED' },
    }));
  });

  it('emits RELATIONSHIP candidates only for SUPPORT/CHALLENGE effects with a live assessment target', () => {
    const support = evidence('SUP-1', { effect: 'SUPPORT', priority: 'PRIMARY' });
    const challenge = evidence('CHAL-1', { effect: 'CHALLENGE' });
    const neutral = evidence('NEU-1', { effect: 'NEUTRAL' });
    const result = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([support, challenge, neutral], {
        canonical: 'CAREER',
        owners: owner('CAREER', 'SUP-1', 'CHAL-1', 'NEU-1'),
      }),
    });
    const relationships = result.candidates.filter(c => c.kind === 'RELATIONSHIP');
    expect(relationships.map(c => c.candidateId)).toEqual([
      relationshipCandidateId('CHAL-1', CAREER_ASSESSMENT),
      relationshipCandidateId('SUP-1', CAREER_ASSESSMENT),
    ]);
    expect(relationships[0]).toEqual(expect.objectContaining({
      owner: 'CAREER', taskRelevance: 'UNKNOWN',
      provenance: expect.objectContaining({
        evidenceId: 'CHAL-1',
        sourceFindingId: 'finding:evidence:CHAL-1',
        targetFindingId: CAREER_ASSESSMENT,
        relationshipType: 'CHALLENGES',
      }),
      dependencies: [
        { targetCandidateId: 'CHAL-1', category: 'REQUIRED', dependencyKind: 'RELATIONSHIP_ENDPOINT' },
        { targetCandidateId: CAREER_ASSESSMENT, category: 'REQUIRED', dependencyKind: 'RELATIONSHIP_ENDPOINT' },
      ],
    }));
    expect(relationships[1].provenance?.relationshipType).toBe('SUPPORTS');
  });

  it('emits no RELATIONSHIP candidate when the assessment target is UNAVAILABLE or unresolved', () => {
    // Domain-interpretation fallback assessments are always UNAVAILABLE, so
    // polarized evidence produces no relationship — mirroring the builder.
    const polarized = evidence('POL-1', { effect: 'SUPPORT' });
    const withoutCanonical = adaptExplanationSelectionInput({
      task: 'CAREER_ANALYSIS',
      context: context([polarized], { owners: owner('CAREER', 'POL-1') }),
    });
    expect(withoutCanonical.candidates.filter(c => c.kind === 'RELATIONSHIP')).toEqual([]);
    expect(withoutCanonical.candidates.map(c => c.candidateId)).toContain(CAREER_ASSESSMENT);

    // LIFE_THEME evidence with no matching theme assessment: no target.
    const themeEvidence = evidence('LIFE_THEME:MISSING:R1:x::', { effect: 'SUPPORT' });
    const themed = adaptExplanationSelectionInput({
      task: 'LIFE_THEME_ANALYSIS',
      context: { ...context([themeEvidence]), lifeThemes: [] } as AiContext,
    });
    expect(themed.candidates.filter(c => c.kind === 'RELATIONSHIP')).toEqual([]);
  });

  it('targets LIFE_THEME relationships only at the exact prefixed theme assessment', () => {
    const alpha = evidence('LIFE_THEME:ALPHA:R1:x::', { effect: 'SUPPORT' });
    const beta = evidence('LIFE_THEME:BETA:R2:x::', { effect: 'CHALLENGE' });
    const result = adaptExplanationSelectionInput({
      task: 'CHART_SYNTHESIS',
      context: {
        ...context([alpha, beta]),
        lifeThemes: [
          { theme: 'ALPHA', effect: 'SUPPORT', evidenceCount: 1 },
          { theme: 'BETA', effect: 'CHALLENGE', evidenceCount: 1 },
        ],
      } as AiContext,
    });
    const relationships = result.candidates.filter(c => c.kind === 'RELATIONSHIP');
    expect(relationships.map(c => c.provenance?.targetFindingId).sort()).toEqual([
      'finding:assessment:LIFE_THEME:ALPHA',
      'finding:assessment:LIFE_THEME:BETA',
    ]);
    expect(result.candidates.filter(c => c.candidateId.startsWith('finding:assessment:LIFE_THEME:'))).toHaveLength(2);
  });

  it('gates selected-period relationships on the strict occurrence-level reference', () => {
    const valid = evidence('PER-OK', { effect: 'UNKNOWN' });
    const ruleKind = evidence('PER-RULE', { effect: 'UNKNOWN' });
    const mismatched = evidence('PER-MIS', { effect: 'UNKNOWN', identityKey: 'SHARED-KEY' });
    const ctx = context([], {
      canonical: 'CAREER',
      selected: {
        availableEvidence: [valid, ruleKind, mismatched],
        evidence: [
          { evidenceId: 'PER-OK', stage: 'CAREER', classification: 'SUPPORTING' },
          { evidenceId: 'PER-RULE', stage: 'CAREER', referenceKind: 'RULE', classification: 'SUPPORTING' },
          { evidenceId: 'OTHER-OCC', identityKey: 'SHARED-KEY', stage: 'CAREER', classification: 'CHALLENGING' },
        ],
      },
    });
    const result = adaptExplanationSelectionInput({ task: 'SELECTED_PERIOD_ANALYSIS', context: ctx });
    const relationships = result.candidates.filter(c => c.kind === 'RELATIONSHIP');
    // Only the exact-evidenceId SUPPORTING reference produces a relationship;
    // RULE-kind and identityKey-bridge references never do.
    expect(relationships).toHaveLength(1);
    expect(relationships[0].candidateId).toBe(relationshipCandidateId('PER-OK', CAREER_ASSESSMENT));
    expect(relationships[0].provenance?.relationshipType).toBe('SUPPORTS');
    expect(result.diagnostics.map(d => d.code)).toEqual(expect.arrayContaining([
      'SELECTED_PERIOD_REFERENCE_RULE_KIND',
      'SELECTED_PERIOD_REFERENCE_MISMATCH',
    ]));
  });

  it('encodes every (ruleId, owner) pair injectively, including punctuation and owner-like suffixes', () => {
    const ruleIds = ['R:CAREER', 'R%CAREER', 'R CAREER', 'R:WEALTH', 'R', 'R:CAREER:WEALTH'];
    const entries = ruleIds.flatMap((ruleId, i) => [
      evidence('ENC-C-' + i, { ruleId }),
      evidence('ENC-W-' + i, { ruleId }),
    ]);
    const result = adaptExplanationSelectionInput({
      task: 'CHART_SYNTHESIS',
      context: context(entries, {
        owners: [
          owner('CAREER', ...entries.filter(e => e.id.startsWith('ENC-C-')).map(e => e.id))[0],
          owner('WEALTH', ...entries.filter(e => e.id.startsWith('ENC-W-')).map(e => e.id))[0],
        ],
      }),
    });
    const rules = result.candidates.filter(c => c.kind === 'RULE');
    expect(rules).toHaveLength(ruleIds.length * 2);
    expect(new Set(rules.map(c => c.candidateId)).size).toBe(rules.length);
    for (const rule of rules) {
      expect(rule.candidateId).toBe(
        'rule:' + encodeURIComponent(rule.provenance?.ruleId as string) +
        ':' + encodeURIComponent(rule.owner as string),
      );
      expect(ruleIds).toContain(rule.provenance?.ruleId);
    }
    expect(rules.map(r => r.candidateId)).toContain('rule:R%3ACAREER:CAREER');
    expect(rules.map(r => r.candidateId)).toContain('rule:R%25CAREER:WEALTH');
    expect(rules.map(r => r.candidateId)).toContain('rule:R%20CAREER:CAREER');
  });

  it('splits a multi-owner ruleId into per-owner RULE candidates', () => {
    const careerItem = evidence('R-CAREER', { ruleId: 'R-SHARED' });
    const wealthItem = evidence('R-WEALTH', { ruleId: 'R-SHARED' });
    const result = adaptExplanationSelectionInput({
      task: 'CHART_SYNTHESIS',
      context: context([careerItem, wealthItem], {
        owners: [
          { domain: 'CAREER', ids: ['R-CAREER'] },
          { domain: 'WEALTH', ids: ['R-WEALTH'] },
        ],
      }),
    });
    const rules = result.candidates.filter(c => c.kind === 'RULE');
    // Components are encoded independently; the hyphenated ruleId needs no escaping.
    expect(rules.map(c => c.candidateId)).toEqual(['rule:R-SHARED:CAREER', 'rule:R-SHARED:WEALTH']);
    expect(rules[0].dependencies).toEqual([
      expect.objectContaining({ targetCandidateId: 'R-CAREER', dependencyKind: 'RULE_ASSOCIATED_FINDING' }),
    ]);
    expect(rules[1].dependencies).toEqual([
      expect.objectContaining({ targetCandidateId: 'R-WEALTH', dependencyKind: 'RULE_ASSOCIATED_FINDING' }),
    ]);
  });

  it('matches buildExplanationContext relationship and rule materialization when nothing is truncated', () => {
    const items = [
      evidence('P-SUP', { effect: 'SUPPORT', ruleId: 'RA', priority: 'PRIMARY' }),
      evidence('P-CHAL', { effect: 'CHALLENGE', ruleId: 'RB' }),
      evidence('P-NEU', { effect: 'NEUTRAL' }),
    ];
    const ctx = context(items, {
      canonical: 'CAREER',
      owners: owner('CAREER', 'P-SUP', 'P-CHAL', 'P-NEU'),
    });
    // The builder requires the full AiContext shape; supply the fields it reads.
    const graphContext = {
      ...ctx,
      lifeThemes: [],
      dasha: {},
      domainInterpretations: ctx.domainInterpretations?.map(d => ({
        ...d, conclusion: { statement: 'Synthetic assessment' },
      })),
    } as unknown as AiContext;
    const graph = buildExplanationContext(graphContext, 'CAREER_ANALYSIS', {
      ruleVersion: 'TEST_RULES', interpretationPolicyVersion: 'TEST_POLICY',
      maxSupplementalEvidence: 100,
    });
    const adapted = adaptExplanationSelectionInput({ task: 'CAREER_ANALYSIS', context: ctx });

    const adaptedRelationships = adapted.candidates.filter(c => c.kind === 'RELATIONSHIP');
    expect(adaptedRelationships).toHaveLength(graph.relationships.length);
    for (const rel of graph.relationships) {
      const candidate = adaptedRelationships.find(c => c.provenance?.evidenceId === rel.evidenceId);
      expect(candidate).toBeDefined();
      expect(candidate?.provenance?.targetFindingId).toBe(rel.targetFindingId);
      expect(candidate?.provenance?.relationshipType).toBe(rel.type);
      expect(candidate?.provenance?.sourceFindingId).toBe(rel.sourceFindingId);
    }

    const adaptedRules = adapted.candidates.filter(c => c.kind === 'RULE');
    expect(adaptedRules).toHaveLength(graph.rules.length);
    for (const rule of graph.rules) {
      const candidate = adaptedRules.find(c => c.provenance?.ruleId === rule.ruleId);
      expect(candidate).toBeDefined();
      const depIds = (candidate?.dependencies ?? []).map(d => d.targetCandidateId).sort();
      const occurrenceIds = rule.findingIds
        .map(id => decodeURIComponent(id.slice('finding:evidence:'.length)))
        .sort();
      expect(depIds).toEqual(occurrenceIds);
    }
  });
});
