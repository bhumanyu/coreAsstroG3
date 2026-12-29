import { describe, it, expect } from 'vitest';
import type { AiTask } from '../../types/aiRequestTypes';
import { select } from '../deterministicSelector';
import { getSelectionPolicy } from '../selectionPolicy';
import type { SelectionCandidate, SelectionRequest } from '../selectionTypes';

const ALL_TASKS: readonly AiTask[] = [
  'CHART_SYNTHESIS',
  'CAREER_ANALYSIS',
  'WEALTH_ANALYSIS',
  'DASHA_ANALYSIS',
  'LIFE_THEME_ANALYSIS',
  'LIFE_ANALYSIS_EXPLANATION',
  'SELECTED_PERIOD_ANALYSIS',
  'GENERAL_QUERY',
];

const CANONICAL_TASKS: readonly AiTask[] = [
  'CHART_SYNTHESIS',
  'CAREER_ANALYSIS',
  'LIFE_ANALYSIS_EXPLANATION',
  'WEALTH_ANALYSIS',
];

function ownerFor(task: AiTask): SelectionCandidate['owner'] {
  return task === 'WEALTH_ANALYSIS' ? 'WEALTH' : 'CAREER';
}

function canonical(id = 'CANON', over: Partial<SelectionCandidate> = {}): SelectionCandidate {
  return { candidateId: id, kind: 'CANONICAL', ...over };
}

function finding(id: string, over: Partial<SelectionCandidate> = {}): SelectionCandidate {
  return {
    candidateId: id,
    kind: 'FINDING',
    owner: 'CAREER',
    strength: 'MODERATE',
    priority: 'SECONDARY',
    taskRelevance: 'RELEVANT',
    ...over,
  };
}

function request(task: AiTask, candidates: readonly SelectionCandidate[], over: Partial<SelectionRequest> = {}): SelectionRequest {
  return { task, candidates, ...over };
}

function omissionFor(result: ReturnType<typeof select>, id: string) {
  return result.omissions.filter((o) => o.candidateId === id);
}

describe('deterministicSelector — task coverage', () => {
  it('produces a defined result for every AiTask', () => {
    for (const task of ALL_TASKS) {
      const result = select(request(task, [
        canonical('CANON'),
        finding('F1', { owner: ownerFor(task) }),
      ]));
      expect(['COMPLETE', 'PARTIAL', 'INSUFFICIENT']).toContain(result.outcome);
      expect(result.policyVersion).toBe('SELECTION_POLICY_V1');
      expect(Array.isArray(result.selectedIds)).toBe(true);
    }
  });

  it('requires a canonical anchor exactly for the four canonical-bearing tasks', () => {
    for (const task of ALL_TASKS) {
      const result = select(request(task, [finding('F1', { owner: ownerFor(task) })]));
      if (CANONICAL_TASKS.includes(task)) {
        expect(result.outcome, task).toBe('INSUFFICIENT');
        expect(result.diagnostics.some((d) => d.code === 'MISSING_REQUIRED_CANONICAL'), task).toBe(true);
      } else {
        expect(result.outcome, task).toBe('COMPLETE');
        expect(result.selectedIds).toEqual(['F1']);
      }
    }
  });

  it('treats a CANONICAL candidate on a task with no canonical source as ineligible', () => {
    const result = select(request('DASHA_ANALYSIS', [
      canonical('CANON'),
      finding('F1'),
    ]));
    expect(result.selectedIds).toEqual(['F1']);
    expect(omissionFor(result, 'CANON')).toEqual([
      expect.objectContaining({ reason: 'INELIGIBLE' }),
    ]);
    expect(result.diagnostics.some((d) => d.code === 'CANONICAL_NOT_DEFINED_FOR_TASK')).toBe(true);
    // Pre-pool rejections do not downgrade completeness.
    expect(result.outcome).toBe('COMPLETE');
  });
});

describe('deterministicSelector — determinism', () => {
  const candidates: SelectionCandidate[] = [
    canonical('CANON'),
    finding('E1', { strength: 'STRONG', priority: 'PRIMARY' }),
    finding('E2', { strength: 'WEAK' }),
    finding('E3', { strength: 'MODERATE', taskRelevance: 'UNKNOWN' }),
    finding('E4', { strength: 'STRONG' }),
    finding('E5', { owner: 'WEALTH', taskRelevance: 'RELEVANT' }),
  ];
  const req = request('CAREER_ANALYSIS', candidates, { capacity: { maxSelectedClaims: 10, maxChoices: 80 } });

  it('returns a byte-for-byte equivalent result for repeated identical requests', () => {
    const a = select(req);
    const b = select(req);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a).toEqual(b);
  });

  it('is permutation-invariant: input order is not a policy input', () => {
    const reversed = request('CAREER_ANALYSIS', [...candidates].reverse(), {
      capacity: { maxSelectedClaims: 10, maxChoices: 80 },
    });
    const rotated = request('CAREER_ANALYSIS', [
      candidates[3], candidates[0], candidates[5], candidates[1], candidates[4], candidates[2],
    ], { capacity: { maxSelectedClaims: 10, maxChoices: 80 } });
    expect(select(reversed)).toEqual(select(req));
    expect(select(rotated)).toEqual(select(req));
  });
});

describe('deterministicSelector — canonical authority', () => {
  it('accepts a canonical-only package', () => {
    const result = select(request('CAREER_ANALYSIS', [canonical('CANON')]));
    expect(result.outcome).toBe('COMPLETE');
    expect(result.selectedIds).toEqual(['CANON']);
    expect(result.omissions).toEqual([]);
  });

  it('reports INSUFFICIENT when the required canonical is missing', () => {
    const result = select(request('WEALTH_ANALYSIS', [
      finding('W1', { owner: 'WEALTH' }),
    ]));
    expect(result.outcome).toBe('INSUFFICIENT');
    expect(result.diagnostics.some((d) => d.code === 'MISSING_REQUIRED_CANONICAL')).toBe(true);
  });

  it('selects exactly one canonical anchor and rejects extras explicitly', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON-B'),
      canonical('CANON-A'),
      finding('F1'),
    ]));
    expect(result.selectedIds[0]).toBe('CANON-A');
    expect(result.selectedIds).not.toContain('CANON-B');
    expect(omissionFor(result, 'CANON-B')).toEqual([
      expect.objectContaining({ reason: 'INELIGIBLE' }),
    ]);
    expect(result.diagnostics.some((d) => d.code === 'MULTIPLE_CANONICAL_CANDIDATES')).toBe(true);
  });
});

describe('deterministicSelector — relevance vs strength', () => {
  it('does not promote strong-but-irrelevant evidence over weaker relevant evidence', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('STRONG_IRRELEVANT', {
        strength: 'STRONG',
        priority: 'PRIMARY',
        taskRelevance: 'IRRELEVANT',
      }),
      finding('WEAK_RELEVANT', { strength: 'WEAK', taskRelevance: 'RELEVANT' }),
    ], { capacity: { maxSelectedClaims: 2, maxChoices: 80 } }));
    expect(result.selectedIds).toEqual(['CANON', 'WEAK_RELEVANT']);
    expect(omissionFor(result, 'STRONG_IRRELEVANT')).toEqual([
      expect.objectContaining({ reason: 'IRRELEVANT' }),
    ]);
  });

  it('preserves UNKNOWN relevance as unknown and does not infer it from strength', () => {
    const result = select(request('DASHA_ANALYSIS', [
      finding('UNKNOWN_REL', { strength: 'STRONG', taskRelevance: undefined }),
      finding('KNOWN_REL', { strength: 'WEAK', taskRelevance: 'RELEVANT' }),
    ]));
    // Both admissible; RELEVANT outranks UNKNOWN only after strength/priority
    // tie-break per the documented policy order, but UNKNOWN is never
    // promoted to RELEVANT — both remain selectable.
    expect(result.selectedIds).toContain('UNKNOWN_REL');
    expect(result.selectedIds).toContain('KNOWN_REL');
    expect(result.omissions).toEqual([]);
  });

  it('applies documented tie-break order: canonical, PRIMARY, strength, relevance, id', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('B_STRONG_RELEVANT', { strength: 'STRONG' }),
      finding('A_STRONG_RELEVANT', { strength: 'STRONG' }),
      finding('C_STRONG_UNKNOWN', { strength: 'STRONG', taskRelevance: 'UNKNOWN' }),
      finding('D_PRIMARY_WEAK', { strength: 'WEAK', priority: 'PRIMARY' }),
      finding('E_MODERATE', { strength: 'MODERATE' }),
    ]));
    expect(result.selectedIds).toEqual([
      'CANON',
      'D_PRIMARY_WEAK',
      'A_STRONG_RELEVANT',
      'B_STRONG_RELEVANT',
      'C_STRONG_UNKNOWN',
      'E_MODERATE',
    ]);
  });
});

describe('deterministicSelector — dependencies', () => {
  it('omits a candidate whose REQUIRED dependency target is absent', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('RULE_X', {
        kind: 'RULE',
        dependencies: [{ targetCandidateId: 'E_MISSING', category: 'REQUIRED' }],
      }),
    ]));
    expect(result.outcome).toBe('PARTIAL');
    expect(omissionFor(result, 'RULE_X')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    expect(result.diagnostics.some((d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.candidateId === 'RULE_X')).toBe(true);
  });

  it('omits a candidate whose REQUIRED dependency target was itself rejected', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('DEP_TARGET', { taskRelevance: 'IRRELEVANT' }),
      finding('DEP_USER', {
        dependencies: [{ targetCandidateId: 'DEP_TARGET', category: 'REQUIRED' }],
      }),
    ]));
    expect(omissionFor(result, 'DEP_USER')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    expect(result.selectedIds).toEqual(['CANON']);
  });

  it('reports INSUFFICIENT when a mandatory candidate has an unsatisfied REQUIRED dependency', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('MANDATORY_F', {
        mandatory: true,
        dependencies: [{ targetCandidateId: 'E_MISSING', category: 'REQUIRED' }],
      }),
    ]));
    expect(result.outcome).toBe('INSUFFICIENT');
    expect(omissionFor(result, 'MANDATORY_F')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
  });

  it('reports INSUFFICIENT when the canonical anchor has an unsatisfied REQUIRED dependency', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON', {
        dependencies: [{ targetCandidateId: 'E_MISSING', category: 'REQUIRED' }],
      }),
      finding('F1'),
    ]));
    expect(result.outcome).toBe('INSUFFICIENT');
    expect(omissionFor(result, 'CANON')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
  });

  it('treats OPTIONAL dependency misses as non-blocking', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('F1', {
        dependencies: [{ targetCandidateId: 'E_MISSING', category: 'OPTIONAL' }],
      }),
    ]));
    expect(result.outcome).toBe('COMPLETE');
    expect(result.selectedIds).toEqual(['CANON', 'F1']);
    expect(result.omissions).toEqual([]);
  });

  it('treats CONDITIONAL dependencies as OPTIONAL unless the condition is active', () => {
    const candidates: SelectionCandidate[] = [
      finding('F1', {
        dependencies: [{ targetCandidateId: 'E_MISSING', category: 'CONDITIONAL', condition: 'PERIOD_ACTIVE' }],
      }),
    ];
    const inactive = select(request('DASHA_ANALYSIS', candidates));
    expect(inactive.selectedIds).toEqual(['F1']);
    expect(inactive.omissions).toEqual([]);

    const activePolicy = {
      ...getSelectionPolicy('DASHA_ANALYSIS'),
      dependencies: { closure: 'NONE' as const, activeConditions: ['PERIOD_ACTIVE'] },
    };
    const active = select(request('DASHA_ANALYSIS', candidates, { policy: activePolicy }));
    expect(omissionFor(active, 'F1')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
  });

  it('never treats an UNKNOWN dependency as satisfied and emits an explicit diagnostic', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('F1', {
        dependencies: [{ targetCandidateId: 'E_UNKNOWN', category: 'UNKNOWN' }],
      }),
    ]));
    expect(omissionFor(result, 'F1')).toEqual([
      expect.objectContaining({ reason: 'UNKNOWN_DEPENDENCY' }),
    ]);
    const diag = result.diagnostics.find((d) => d.code === 'UNKNOWN_DEPENDENCY' && d.candidateId === 'F1');
    expect(diag).toBeDefined();
    expect(result.outcome).toBe('PARTIAL');
  });

  it('allows a candidate whose UNKNOWN dependency target is already selected', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('DEP_TARGET'),
      finding('F1', {
        dependencies: [{ targetCandidateId: 'DEP_TARGET', category: 'UNKNOWN' }],
      }),
    ]));
    expect(result.selectedIds).toEqual(['CANON', 'DEP_TARGET', 'F1']);
    expect(result.omissions).toEqual([]);
  });

  it('pulls in a directly required dependency that ranks lower, without transitive closure', () => {
    // REL (kind RELATIONSHIP) depends on RULE_X (kind RULE). RULE ranks after
    // REL, so the selector must pull RULE_X in directly. RULE_X's own
    // REQUIRED dependency on E_DEEP is NOT transitively pulled: it is already
    // selected here, so the chain resolves — but nothing beyond the declared
    // edges participates.
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('E_DEEP'),
      finding('RULE_X', {
        kind: 'RULE',
        dependencies: [{ targetCandidateId: 'E_DEEP', category: 'REQUIRED' }],
      }),
      finding('REL', {
        kind: 'RELATIONSHIP',
        dependencies: [{ targetCandidateId: 'RULE_X', category: 'REQUIRED' }],
      }),
    ]));
    expect(result.outcome).toBe('COMPLETE');
    // RULE_X is pulled in while evaluating REL's dependency, so it is
    // selected before REL even though RULE ranks after RELATIONSHIP.
    expect(result.selectedIds).toEqual(['CANON', 'E_DEEP', 'RULE_X', 'REL']);
  });

  it('does not silently close a dependency chain: each declared edge is enforced or typed-omitted', () => {
    // E1 requires E2 (absent); RULE_X requires E1. Neither may be silently
    // admitted: E1 fails its own edge, then RULE_X's edge to the omitted E1
    // also fails — both get typed omissions, no transitive rescue.
    const candidates = [
      canonical('CANON'),
      finding('E1', {
        dependencies: [{ targetCandidateId: 'E2', category: 'REQUIRED' }],
      }),
      finding('RULE_X', {
        kind: 'RULE',
        dependencies: [{ targetCandidateId: 'E1', category: 'REQUIRED' }],
      }),
    ];
    const result = select(request('CAREER_ANALYSIS', candidates));
    expect(result.selectedIds).toEqual(['CANON']);
    expect(omissionFor(result, 'E1')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    expect(omissionFor(result, 'RULE_X')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    expect(select(request('CAREER_ANALYSIS', candidates))).toEqual(result);
  });
});

describe('deterministicSelector — capacity', () => {
  it('selects a deterministic bounded set when candidates exceed capacity', () => {
    const findings = [
      finding('F_STRONG', { strength: 'STRONG' }),
      finding('F_MOD_A', { strength: 'MODERATE' }),
      finding('F_WEAK', { strength: 'WEAK' }),
      finding('F_STRONG_B', { strength: 'STRONG' }),
      finding('F_MOD_B', { strength: 'MODERATE' }),
    ];
    const req = request('CAREER_ANALYSIS', [canonical('CANON'), ...findings], {
      capacity: { maxSelectedClaims: 3, maxChoices: 80 },
    });
    const result = select(req);
    expect(result.selectedIds).toEqual(['CANON', 'F_STRONG', 'F_STRONG_B']);
    expect(result.outcome).toBe('PARTIAL');
    for (const id of ['F_MOD_A', 'F_WEAK', 'F_MOD_B']) {
      expect(omissionFor(result, id)).toEqual([expect.objectContaining({ reason: 'CAPACITY' })]);
    }
    expect(select(req)).toEqual(result);
  });

  it('reports INSUFFICIENT when mandatory content cannot fit', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON', {
        dependencies: [{ targetCandidateId: 'F1', category: 'REQUIRED' }],
      }),
      finding('F1'),
    ], { capacity: { maxSelectedClaims: 1, maxChoices: 80 } }));
    expect(result.outcome).toBe('INSUFFICIENT');
    expect(result.diagnostics.some((d) => d.code === 'MISSING_REQUIRED_CANONICAL')).toBe(false);
    // One of the two mandatory candidates must carry a CAPACITY omission.
    const capacityOmissions = result.omissions.filter((o) => o.reason === 'CAPACITY');
    expect(capacityOmissions.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces the byte budget only when measureBytes is supplied', () => {
    const candidates = [
      canonical('CANON'),
      finding('BIG', { provenance: { blob: 'x'.repeat(40) } }),
      finding('SMALL'),
    ];
    const measureBytes = (c: SelectionCandidate) =>
      c.candidateId === 'BIG' ? 100 : c.candidateId === 'CANON' ? 10 : 5;
    const tight = select(request('CAREER_ANALYSIS', candidates, {
      capacity: { maxSelectedClaims: 10, maxChoices: 80, byteBudget: 20 },
      measureBytes,
    }));
    // CANON(10) + SMALL(5) = 15 fits; BIG(100) cannot.
    expect(tight.selectedIds).toEqual(['CANON', 'SMALL']);
    expect(omissionFor(tight, 'BIG')).toEqual([expect.objectContaining({ reason: 'CAPACITY' })]);

    const unmeasured = select(request('CAREER_ANALYSIS', candidates, {
      capacity: { maxSelectedClaims: 10, maxChoices: 80, byteBudget: 20 },
    }));
    expect(unmeasured.selectedIds).toEqual(['CANON', 'BIG', 'SMALL']);
    expect(unmeasured.diagnostics.some((d) => d.code === 'BYTE_BUDGET_NOT_MEASURED')).toBe(true);
  });
});

describe('deterministicSelector — duplicates, period references, edge cases', () => {
  it('rejects duplicate candidateIds without silent merge or overwrite', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('DUP', { strength: 'STRONG' }),
      finding('DUP', { strength: 'WEAK' }),
      finding('OK'),
    ]));
    expect(result.selectedIds).toEqual(['CANON', 'OK']);
    const dups = omissionFor(result, 'DUP');
    expect(dups).toHaveLength(2);
    expect(dups.every((o) => o.reason === 'DUPLICATE_CONFLICT')).toBe(true);
    expect(result.diagnostics.some((d) => d.code === 'DUPLICATE_CANDIDATE_ID' && d.candidateId === 'DUP')).toBe(true);
    // No merged candidate survives under either identity.
    expect(result.selectedIds).not.toContain('DUP');
  });

  it('does not infer selected-period reference or polarity from an identityKey-only bridge', () => {
    const result = select(request('SELECTED_PERIOD_ANALYSIS', [
      finding('PERIOD_OK', {
        owner: 'CAREER',
        periodReference: {
          evidenceId: 'PERIOD_OK',
          referenceKind: 'EVIDENCE',
          classification: 'SUPPORTING',
        },
      }),
      finding('PERIOD_BAD', {
        owner: 'CAREER',
        periodReference: {
          evidenceId: 'OTHER_OCCURRENCE',
          identityKey: 'PERIOD_BAD',
          referenceKind: 'EVIDENCE',
          classification: 'CHALLENGING',
        },
      }),
      finding('PERIOD_RULE', {
        owner: 'CAREER',
        periodReference: {
          evidenceId: 'PERIOD_RULE',
          referenceKind: 'RULE',
        },
      }),
    ]));
    expect(result.selectedIds).toEqual(['PERIOD_OK']);
    for (const id of ['PERIOD_BAD', 'PERIOD_RULE']) {
      expect(omissionFor(result, id)).toEqual([expect.objectContaining({ reason: 'IRRELEVANT' })]);
    }
    const mismatches = result.diagnostics.filter((d) => d.code === 'SELECTED_PERIOD_REFERENCE_MISMATCH');
    expect(mismatches.map((d) => d.candidateId).sort()).toEqual(['PERIOD_BAD', 'PERIOD_RULE']);
  });

  it('returns a defined result for an empty candidate set', () => {
    const emptyPeriod = select(request('SELECTED_PERIOD_ANALYSIS', []));
    expect(emptyPeriod.outcome).toBe('COMPLETE');
    expect(emptyPeriod.selectedIds).toEqual([]);
    expect(emptyPeriod.omissions).toEqual([]);

    const emptyCareer = select(request('CAREER_ANALYSIS', []));
    expect(emptyCareer.outcome).toBe('INSUFFICIENT');
    expect(emptyCareer.diagnostics.some((d) => d.code === 'MISSING_REQUIRED_CANONICAL')).toBe(true);
  });

  it('does not mutate request inputs', () => {
    const candidates: SelectionCandidate[] = [
      canonical('CANON'),
      finding('F1', { dependencies: [{ targetCandidateId: 'CANON', category: 'REQUIRED' }] }),
      finding('F2', { taskRelevance: 'UNKNOWN' }),
    ];
    const req = request('CAREER_ANALYSIS', candidates, {
      capacity: { maxSelectedClaims: 2, maxChoices: 80 },
    });
    const before = JSON.stringify({ candidates, capacity: req.capacity, task: req.task });
    const result = select(req);
    expect(result.outcome).toBe('PARTIAL');
    expect(JSON.stringify({ candidates, capacity: req.capacity, task: req.task })).toBe(before);
    expect(Object.isFrozen(candidates)).toBe(false); // selector must not freeze caller data either
  });
});
