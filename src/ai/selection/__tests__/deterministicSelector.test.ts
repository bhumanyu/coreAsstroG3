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
  const req = request('CAREER_ANALYSIS', candidates, { capacity: { maxSelected: 10, maxCandidates: 80 } });

  it('returns a byte-for-byte equivalent result for repeated identical requests', () => {
    const a = select(req);
    const b = select(req);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(a).toEqual(b);
  });

  it('is permutation-invariant: input order is not a policy input', () => {
    const reversed = request('CAREER_ANALYSIS', [...candidates].reverse(), {
      capacity: { maxSelected: 10, maxCandidates: 80 },
    });
    const rotated = request('CAREER_ANALYSIS', [
      candidates[3], candidates[0], candidates[5], candidates[1], candidates[4], candidates[2],
    ], { capacity: { maxSelected: 10, maxCandidates: 80 } });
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
    ], { capacity: { maxSelected: 2, maxCandidates: 80 } }));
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
    // Both admissible. RELEVANT is an admission tier within KIND: it
    // outranks UNKNOWN regardless of strength, but UNKNOWN is never
    // promoted to RELEVANT — both remain selectable when capacity allows.
    expect(result.selectedIds).toContain('UNKNOWN_REL');
    expect(result.selectedIds).toContain('KNOWN_REL');
    expect(result.omissions).toEqual([]);
  });

  it('applies documented order: kind, relevance tier, PRIMARY, strength, id', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('B_STRONG_RELEVANT', { strength: 'STRONG' }),
      finding('A_STRONG_RELEVANT', { strength: 'STRONG' }),
      finding('C_STRONG_UNKNOWN', { strength: 'STRONG', taskRelevance: 'UNKNOWN' }),
      finding('D_PRIMARY_WEAK', { strength: 'WEAK', priority: 'PRIMARY' }),
      finding('E_MODERATE', { strength: 'MODERATE' }),
    ]));
    // RELEVANT tier first (ordered by the remaining tie-break), then the
    // UNKNOWN tier — C_STRONG_UNKNOWN cannot outrank E_MODERATE despite
    // STRONG strength.
    expect(result.selectedIds).toEqual([
      'CANON',
      'D_PRIMARY_WEAK',
      'A_STRONG_RELEVANT',
      'B_STRONG_RELEVANT',
      'E_MODERATE',
      'C_STRONG_UNKNOWN',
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
      capacity: { maxSelected: 3, maxCandidates: 80 },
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
    ], { capacity: { maxSelected: 1, maxCandidates: 80 } }));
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
      capacity: { maxSelected: 10, maxCandidates: 80, byteBudget: 20 },
      measureBytes,
    }));
    // CANON(10) + SMALL(5) = 15 fits; BIG(100) cannot.
    expect(tight.selectedIds).toEqual(['CANON', 'SMALL']);
    expect(omissionFor(tight, 'BIG')).toEqual([expect.objectContaining({ reason: 'CAPACITY' })]);

    const unmeasured = select(request('CAREER_ANALYSIS', candidates, {
      capacity: { maxSelected: 10, maxCandidates: 80, byteBudget: 20 },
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
      capacity: { maxSelected: 2, maxCandidates: 80 },
    });
    const before = JSON.stringify({ candidates, capacity: req.capacity, task: req.task });
    const result = select(req);
    expect(result.outcome).toBe('PARTIAL');
    expect(JSON.stringify({ candidates, capacity: req.capacity, task: req.task })).toBe(before);
    expect(Object.isFrozen(candidates)).toBe(false); // selector must not freeze caller data either
  });
});

describe('deterministicSelector — relevance admission tier (DES-02B)', () => {
  it('does not let STRONG+UNKNOWN outrank WEAK+RELEVANT within the same kind', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('STRONG_UNKNOWN', { strength: 'STRONG', taskRelevance: 'UNKNOWN' }),
      finding('WEAK_RELEVANT', { strength: 'WEAK', taskRelevance: 'RELEVANT' }),
    ], { capacity: { maxSelected: 2, maxCandidates: 80 } }));
    expect(result.selectedIds).toEqual(['CANON', 'WEAK_RELEVANT']);
    expect(omissionFor(result, 'STRONG_UNKNOWN')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
  });

  it('orders the whole RELEVANT tier before the UNKNOWN tier regardless of strength', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('STRONG_UNKNOWN', { strength: 'STRONG', taskRelevance: 'UNKNOWN' }),
      finding('WEAK_RELEVANT', { strength: 'WEAK', taskRelevance: 'RELEVANT' }),
    ]));
    expect(result.selectedIds).toEqual(['CANON', 'WEAK_RELEVANT', 'STRONG_UNKNOWN']);
    expect(result.outcome).toBe('COMPLETE');
  });

  it('keeps KIND first: relevance never promotes across kinds', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('REL_UNKNOWN', {
        kind: 'RELATIONSHIP',
        strength: 'STRONG',
        taskRelevance: 'RELEVANT',
      }),
      finding('FINDING_WEAK', { kind: 'FINDING', strength: 'WEAK', taskRelevance: 'UNKNOWN' }),
    ]));
    // FINDING (kind rank 1) precedes RELATIONSHIP (kind rank 2) even though
    // the RELATIONSHIP candidate is RELEVANT and the FINDING is UNKNOWN.
    expect(result.selectedIds).toEqual(['CANON', 'FINDING_WEAK', 'REL_UNKNOWN']);
  });
});

describe('deterministicSelector — canonical eligibility (DES-02B)', () => {
  it('omits an INELIGIBLE canonical before pooling and reports MISSING_REQUIRED_CANONICAL', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON', { eligibility: 'INELIGIBLE', ineligibleReasons: ['stale projection'] }),
      finding('F1'),
    ]));
    expect(omissionFor(result, 'CANON')).toEqual([
      expect.objectContaining({ reason: 'INELIGIBLE' }),
    ]);
    expect(result.selectedIds).toEqual(['F1']);
    expect(result.diagnostics.some((d) => d.code === 'MISSING_REQUIRED_CANONICAL')).toBe(true);
    expect(result.outcome).toBe('INSUFFICIENT');
  });

  it('admits an eligible canonical while an ineligible sibling is rejected', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON-BAD', { eligibility: 'INELIGIBLE' }),
      canonical('CANON-GOOD'),
      finding('F1'),
    ]));
    expect(result.selectedIds[0]).toBe('CANON-GOOD');
    expect(result.selectedIds).not.toContain('CANON-BAD');
    expect(omissionFor(result, 'CANON-BAD')).toEqual([
      expect.objectContaining({ reason: 'INELIGIBLE' }),
    ]);
    // Only one canonical entered the pool, so no MULTIPLE_CANONICAL noise.
    expect(result.diagnostics.some((d) => d.code === 'MULTIPLE_CANONICAL_CANDIDATES')).toBe(false);
    expect(result.outcome).toBe('COMPLETE');
  });
});

describe('deterministicSelector — atomic admission units (DES-02B)', () => {
  it('admits a parent with its required dependency as one capacity unit', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('PARENT', {
        strength: 'STRONG',
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
      finding('DEP', { strength: 'WEAK' }),
    ], { capacity: { maxSelected: 3, maxCandidates: 80 } }));
    // CANON + DEP + PARENT = 3 selected; the unit counted together.
    expect(result.selectedIds).toEqual(['CANON', 'DEP', 'PARENT']);
    expect(result.outcome).toBe('COMPLETE');
    expect(result.omissions).toEqual([]);
  });

  it('rejects the whole unit on capacity: no orphaned dependency, no partial pull-in', () => {
    // PARENT requires DEP1 and DEP2. The 3-member unit cannot fit with
    // CANON under maxSelected=3, so PARENT is rejected atomically. DEP1 and
    // DEP2 are then evaluated on their own turns: X (which ranks between
    // PARENT and the deps) is admitted first, DEP1 fits the last slot, and
    // DEP2 is capacity-omitted. Under the old pull-in-then-check order the
    // deps would have consumed the slots and X would have been omitted.
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('PARENT', {
        strength: 'STRONG',
        dependencies: [
          { targetCandidateId: 'DEP1', category: 'REQUIRED' },
          { targetCandidateId: 'DEP2', category: 'REQUIRED' },
        ],
      }),
      finding('X_MID', { strength: 'MODERATE' }),
      finding('DEP1', { strength: 'WEAK' }),
      finding('DEP2', { strength: 'WEAK' }),
    ], { capacity: { maxSelected: 3, maxCandidates: 80 } }));
    expect(result.selectedIds).toEqual(['CANON', 'X_MID', 'DEP1']);
    expect(omissionFor(result, 'PARENT')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
    expect(omissionFor(result, 'DEP2')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
    const unitDiag = result.diagnostics.find(
      (d) => d.code === 'CAPACITY_EXCEEDED' && d.candidateId === 'PARENT',
    );
    expect(unitDiag?.relatedCandidateIds).toEqual(['DEP1', 'DEP2']);
    expect(result.outcome).toBe('PARTIAL');
  });

  it('reports INSUFFICIENT with no orphaned dependency when a mandatory unit exceeds the byte budget', () => {
    const measureBytes = (c: SelectionCandidate) =>
      c.candidateId === 'CANON' ? 5 : c.candidateId === 'PARENT' ? 5 : 6;
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('PARENT', {
        mandatory: true,
        strength: 'STRONG',
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
      finding('DEP', { strength: 'WEAK' }),
    ], {
      capacity: { maxSelected: 10, maxCandidates: 80, byteBudget: 10 },
      measureBytes,
    }));
    // CANON(5) selected. The {PARENT(5)+DEP(6)} unit needs 11 bytes > 5
    // remaining, so the unit is rejected atomically; DEP alone (6 bytes)
    // also cannot fit afterwards — nothing is orphaned in selectedIds.
    expect(result.outcome).toBe('INSUFFICIENT');
    expect(result.selectedIds).toEqual(['CANON']);
    expect(omissionFor(result, 'PARENT')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
    expect(omissionFor(result, 'DEP')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
    const unitDiag = result.diagnostics.find(
      (d) => d.code === 'CAPACITY_EXCEEDED' && d.candidateId === 'PARENT',
    );
    expect(unitDiag?.relatedCandidateIds).toEqual(['DEP']);
  });

  it('does not partially pull a unit when one member is not directly pullable', () => {
    // DEP2 requires E_MISSING, so it cannot join PARENT's unit; the whole
    // dependency check fails with DEPENDENCY_UNSATISFIED and DEP1 is not
    // pulled as part of the rejected unit (it is later admitted on its own
    // merits as an ordinary admissible candidate).
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('PARENT', {
        strength: 'STRONG',
        dependencies: [
          { targetCandidateId: 'DEP1', category: 'REQUIRED' },
          { targetCandidateId: 'DEP2', category: 'REQUIRED' },
        ],
      }),
      finding('DEP1', { strength: 'MODERATE' }),
      finding('DEP2', {
        strength: 'WEAK',
        dependencies: [{ targetCandidateId: 'E_MISSING', category: 'REQUIRED' }],
      }),
    ]));
    expect(omissionFor(result, 'PARENT')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    const diag = result.diagnostics.find(
      (d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.candidateId === 'PARENT',
    );
    expect(diag?.relatedCandidateIds).toEqual(['DEP2']);
    // DEP2 fails its own dependency edge on its own turn as well.
    expect(omissionFor(result, 'DEP2')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    expect(result.outcome).toBe('PARTIAL');
  });
});

describe('deterministicSelector — dependency contract (DES-02B)', () => {
  it('treats a CONDITIONAL dependency without a condition token as UNKNOWN, not OPTIONAL', () => {
    const result = select(request('DASHA_ANALYSIS', [
      finding('F1', {
        dependencies: [{ targetCandidateId: 'E_MISSING', category: 'CONDITIONAL' }],
      }),
    ]));
    expect(omissionFor(result, 'F1')).toEqual([
      expect.objectContaining({ reason: 'UNKNOWN_DEPENDENCY' }),
    ]);
    const diag = result.diagnostics.find((d) => d.code === 'UNKNOWN_DEPENDENCY' && d.candidateId === 'F1');
    expect(diag?.detail).toContain('CONDITIONAL');
    expect(diag?.detail).toContain('condition token');
    expect(result.outcome).toBe('PARTIAL');
  });

  it('admits a tokenless CONDITIONAL dependency when its target is already selected', () => {
    const result = select(request('DASHA_ANALYSIS', [
      finding('F_TARGET'),
      finding('F_USER', {
        dependencies: [{ targetCandidateId: 'F_TARGET', category: 'CONDITIONAL' }],
      }),
    ]));
    expect(result.selectedIds).toEqual(['F_TARGET', 'F_USER']);
    expect(result.omissions).toEqual([]);
    expect(result.outcome).toBe('COMPLETE');
  });

  it('records a SELF_DEPENDENCY diagnostic without blocking selection', () => {
    const result = select(request('DASHA_ANALYSIS', [
      finding('F1', {
        dependencies: [{ targetCandidateId: 'F1', category: 'REQUIRED' }],
      }),
    ]));
    expect(result.selectedIds).toEqual(['F1']);
    expect(result.omissions).toEqual([]);
    expect(result.diagnostics.some((d) => d.code === 'SELF_DEPENDENCY' && d.candidateId === 'F1')).toBe(true);
    expect(result.outcome).toBe('COMPLETE');
  });

  it('keeps RELATIONSHIP_ENDPOINT and RULE_ASSOCIATED_FINDING dependency kinds distinguishable', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('REL', {
        kind: 'RELATIONSHIP',
        strength: 'STRONG',
        dependencies: [
          {
            targetCandidateId: 'F_ENDPOINT',
            category: 'REQUIRED',
            dependencyKind: 'RELATIONSHIP_ENDPOINT',
          },
        ],
      }),
      finding('F_ENDPOINT'),
      finding('RULE_X', {
        kind: 'RULE',
        dependencies: [
          {
            targetCandidateId: 'F_MISSING',
            category: 'REQUIRED',
            dependencyKind: 'RULE_ASSOCIATED_FINDING',
          },
        ],
      }),
    ]));
    expect(result.selectedIds).toEqual(['CANON', 'F_ENDPOINT', 'REL']);
    expect(omissionFor(result, 'RULE_X')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    const diag = result.diagnostics.find(
      (d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.candidateId === 'RULE_X',
    );
    expect(diag?.relatedCandidateIds).toEqual(['F_MISSING']);
    expect(diag?.detail).toContain('RULE_ASSOCIATED_FINDING');
    expect(diag?.detail).not.toContain('RELATIONSHIP_ENDPOINT');
    expect(result.outcome).toBe('PARTIAL');
  });

  it('marks generic dependencies with the GENERIC kind in omission details', () => {
    const result = select(request('DASHA_ANALYSIS', [
      finding('F1', {
        dependencies: [{ targetCandidateId: 'E_MISSING', category: 'REQUIRED' }],
      }),
    ]));
    const diag = result.diagnostics.find(
      (d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.candidateId === 'F1',
    );
    expect(diag?.detail).toContain('E_MISSING [GENERIC]');
  });
});

describe('deterministicSelector — dependency-aware evaluation budget (DES-02C)', () => {
  it('evaluates a mandatory seed dependency outside maxCandidates via the one-level extension, with EVALUATION_BUDGET_EXTENDED', () => {
    // maxCandidates=1: the raw slice is [CANON]. DEP is a direct REQUIRED
    // target of the evaluated mandatory seed CANON, so it is evaluated via
    // the dependency-aware extension and pulled into CANON's unit — it is
    // NOT reported DEPENDENCY_UNSATISFIED. EXTENDED marks evaluation
    // eligibility, not admission: DEP is admitted only because its own
    // checks pass.
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON', {
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
      finding('DEP', { strength: 'WEAK' }),
      finding('F1'),
      finding('F2'),
    ], { capacity: { maxSelected: 10, maxCandidates: 1 } }));
    expect(result.selectedIds).toEqual(['DEP', 'CANON']);
    const diag = result.diagnostics.find(
      (d) => d.code === 'EVALUATION_BUDGET_EXTENDED' && d.candidateId === 'DEP',
    );
    expect(diag?.relatedCandidateIds).toEqual(['CANON']);
    expect(diag?.candidateStatus).toBe('ADMITTED');
    // EXCEEDED is reserved for admissible dependencies that cannot be
    // evaluated; a successfully extended evaluation never reports it.
    expect(
      result.diagnostics.some((d) => d.code === 'EVALUATION_BUDGET_EXCEEDED' && d.candidateId === 'DEP'),
    ).toBe(false);
    expect(
      result.diagnostics.some((d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.candidateId === 'CANON'),
    ).toBe(false);
    // F1/F2 are beyond the evaluation budget and are omitted with CAPACITY.
    expect(result.outcome).toBe('PARTIAL');
  });

  it('reports EVALUATION_BUDGET_EXCEEDED (CAPACITY, not DEPENDENCY_UNSATISFIED) for a non-seed dependency outside the budget', () => {
    // maxCandidates=2: slice = [CANON, P]. DEP is admissible but neither in
    // the slice nor a direct REQUIRED target of an evaluated mandatory seed
    // (P is not a seed), so P is blocked by the budget.
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('P', {
        strength: 'STRONG',
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
      finding('DEP', { strength: 'WEAK' }),
      finding('F1'),
    ], { capacity: { maxSelected: 10, maxCandidates: 2 } }));
    expect(omissionFor(result, 'P')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
    const diag = result.diagnostics.find(
      (d) => d.code === 'EVALUATION_BUDGET_EXCEEDED' && d.candidateId === 'P',
    );
    expect(diag?.relatedCandidateIds).toEqual(['DEP']);
    // P was evaluated and then blocked; DEP was admissible but never
    // evaluated — evaluation eligibility is not successful selection.
    expect(diag?.candidateStatus).toBe('EVALUATED');
    const depCap = result.diagnostics.find(
      (d) => d.code === 'CAPACITY_EXCEEDED' && d.candidateId === 'DEP',
    );
    expect(depCap?.candidateStatus).toBe('NOT_EVALUATED');
    expect(
      result.diagnostics.some((d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.candidateId === 'P'),
    ).toBe(false);
    expect(result.outcome).toBe('PARTIAL');
  });
});

describe('deterministicSelector — chained dependencies beyond the one-level extension', () => {
  it('CANONICAL → A → B with maxCandidates=1: A evaluated via extension, B budget-blocked, INSUFFICIENT', () => {
    // The extension runs only over original mandatory seeds. CANON is in
    // the slice, A enters via the extension, and B does NOT: A is not an
    // original seed, so B is an admissible-but-unevaluated dependency —
    // a budget limitation, never missing evidence.
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON', {
        dependencies: [
          { targetCandidateId: 'A', category: 'REQUIRED' },
          { targetCandidateId: 'ABSENT_X', category: 'REQUIRED' },
        ],
      }),
      finding('A', {
        strength: 'STRONG',
        dependencies: [{ targetCandidateId: 'B', category: 'REQUIRED' }],
      }),
      finding('B', { strength: 'WEAK' }),
    ], { capacity: { maxSelected: 10, maxCandidates: 1 } }));

    // The required canonical unit cannot be admitted: A cannot be pulled
    // (its own REQUIRED dep B is unevaluated) and ABSENT_X does not exist.
    expect(result.outcome).toBe('INSUFFICIENT');
    expect(result.selectedIds).toEqual([]);

    // A: evaluated via the extension — distinct from admission.
    const extended = result.diagnostics.find(
      (d) => d.code === 'EVALUATION_BUDGET_EXTENDED' && d.candidateId === 'A',
    );
    expect(extended?.relatedCandidateIds).toEqual(['CANON']);
    expect(extended?.candidateStatus).toBe('EVALUATED');
    expect(omissionFor(result, 'A')).toEqual([expect.objectContaining({ reason: 'CAPACITY' })]);

    // B: admissible but outside the evaluation budget — reported as a
    // budget limitation against A, never as missing evidence, and B is
    // not silently admitted.
    const budgetBlocked = result.diagnostics.find(
      (d) => d.code === 'EVALUATION_BUDGET_EXCEEDED' && d.candidateId === 'A',
    );
    expect(budgetBlocked?.relatedCandidateIds).toEqual(['B']);
    expect(budgetBlocked?.candidateStatus).toBe('EVALUATED');
    expect(omissionFor(result, 'B')).toEqual([expect.objectContaining({ reason: 'CAPACITY' })]);
    expect(result.diagnostics.some(
      (d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.relatedCandidateIds?.includes('B'),
    )).toBe(false);
    const bCap = result.diagnostics.find(
      (d) => d.code === 'CAPACITY_EXCEEDED' && d.candidateId === 'B',
    );
    expect(bCap?.candidateStatus).toBe('NOT_EVALUATED');

    // CANON: evaluated, then omitted because its required unit cannot be
    // admitted. ABSENT_X is genuinely absent — distinguishable from the
    // budget-blocked B.
    expect(omissionFor(result, 'CANON')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    const canonDiag = result.diagnostics.find(
      (d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.candidateId === 'CANON',
    );
    expect(canonDiag?.relatedCandidateIds).toEqual(['A', 'ABSENT_X']);
    expect(canonDiag?.candidateStatus).toBe('EVALUATED');
  });

  it('MANDATORY → A → B with maxCandidates=1 mirrors the canonical chain on a non-canonical task', () => {
    const result = select(request('DASHA_ANALYSIS', [
      finding('M', {
        mandatory: true,
        strength: 'STRONG',
        dependencies: [
          { targetCandidateId: 'A', category: 'REQUIRED' },
          { targetCandidateId: 'ABSENT_Y', category: 'REQUIRED' },
        ],
      }),
      finding('A', {
        strength: 'MODERATE',
        dependencies: [{ targetCandidateId: 'B', category: 'REQUIRED' }],
      }),
      finding('B', { strength: 'WEAK' }),
      finding('Z', { strength: 'WEAK' }),
    ], { capacity: { maxSelected: 10, maxCandidates: 1 } }));

    expect(result.outcome).toBe('INSUFFICIENT');
    expect(result.selectedIds).toEqual([]);

    // Same three-way distinction: A evaluated via extension, B admissible
    // but outside the evaluation budget, ABSENT_Y genuinely absent.
    const extended = result.diagnostics.find(
      (d) => d.code === 'EVALUATION_BUDGET_EXTENDED' && d.candidateId === 'A',
    );
    expect(extended?.relatedCandidateIds).toEqual(['M']);
    expect(extended?.candidateStatus).toBe('EVALUATED');

    const budgetBlocked = result.diagnostics.find(
      (d) => d.code === 'EVALUATION_BUDGET_EXCEEDED' && d.candidateId === 'A',
    );
    expect(budgetBlocked?.relatedCandidateIds).toEqual(['B']);

    expect(omissionFor(result, 'M')).toEqual([
      expect.objectContaining({ reason: 'DEPENDENCY_UNSATISFIED' }),
    ]);
    const mDiag = result.diagnostics.find(
      (d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.candidateId === 'M',
    );
    expect(mDiag?.relatedCandidateIds).toEqual(['A', 'ABSENT_Y']);

    for (const id of ['A', 'B', 'Z']) {
      expect(omissionFor(result, id)).toEqual([expect.objectContaining({ reason: 'CAPACITY' })]);
    }
    // Only A reached evaluation (via the extension); B and the ordinary
    // beyond-budget Z were never evaluated.
    for (const id of ['B', 'Z']) {
      const cap = result.diagnostics.find(
        (d) => d.code === 'CAPACITY_EXCEEDED' && d.candidateId === id,
      );
      expect(cap?.candidateStatus).toBe('NOT_EVALUATED');
    }
    expect(result.diagnostics.some(
      (d) => d.code === 'DEPENDENCY_UNSATISFIED' && d.relatedCandidateIds?.includes('B'),
    )).toBe(false);
  });
});

describe('deterministicSelector — admission-unit cycle detection', () => {
  const cyclicCouple = (): SelectionCandidate[] => [
    canonical('CANON'),
    finding('PARENT', {
      strength: 'STRONG',
      dependencies: [
        { targetCandidateId: 'A', category: 'REQUIRED' },
        { targetCandidateId: 'B', category: 'REQUIRED' },
      ],
    }),
    finding('A', {
      strength: 'WEAK',
      dependencies: [{ targetCandidateId: 'B', category: 'REQUIRED' }],
    }),
    finding('B', {
      strength: 'WEAK',
      dependencies: [{ targetCandidateId: 'A', category: 'REQUIRED' }],
    }),
  ];

  it('rejects a two-node REQUIRED cycle (A↔B) wholly inside a proposed unit', () => {
    const result = select(request('CAREER_ANALYSIS', cyclicCouple()));
    expect(result.selectedIds).toEqual(['CANON']);
    expect(omissionFor(result, 'PARENT')).toEqual([
      expect.objectContaining({ reason: 'CYCLIC_DEPENDENCY' }),
    ]);
    const diag = result.diagnostics.find(
      (d) => d.code === 'CYCLIC_DEPENDENCY' && d.candidateId === 'PARENT',
    );
    expect(diag?.relatedCandidateIds).toEqual(['A', 'B']);
    expect(result.outcome).toBe('PARTIAL');
  });

  it('rejects a three-node REQUIRED cycle (A→B→C→A) wholly inside a proposed unit', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('PARENT', {
        strength: 'STRONG',
        dependencies: [
          { targetCandidateId: 'A', category: 'REQUIRED' },
          { targetCandidateId: 'B', category: 'REQUIRED' },
          { targetCandidateId: 'C', category: 'REQUIRED' },
        ],
      }),
      finding('A', { strength: 'WEAK', dependencies: [{ targetCandidateId: 'B', category: 'REQUIRED' }] }),
      finding('B', { strength: 'WEAK', dependencies: [{ targetCandidateId: 'C', category: 'REQUIRED' }] }),
      finding('C', { strength: 'WEAK', dependencies: [{ targetCandidateId: 'A', category: 'REQUIRED' }] }),
    ]));
    expect(result.selectedIds).toEqual(['CANON']);
    expect(omissionFor(result, 'PARENT')).toEqual([
      expect.objectContaining({ reason: 'CYCLIC_DEPENDENCY' }),
    ]);
    const diag = result.diagnostics.find(
      (d) => d.code === 'CYCLIC_DEPENDENCY' && d.candidateId === 'PARENT',
    );
    expect(diag?.relatedCandidateIds).toEqual(['A', 'B', 'C']);
    expect(result.outcome).toBe('PARTIAL');
  });

  it('permits a cyclic unit only when the policy explicitly allows it', () => {
    const allowCycles = {
      ...getSelectionPolicy('CAREER_ANALYSIS'),
      dependencies: {
        closure: 'NONE' as const,
        activeConditions: [] as readonly string[],
        allowCyclicDependencies: true,
      },
    };
    const permitted = select(request('CAREER_ANALYSIS', cyclicCouple(), { policy: allowCycles }));
    expect(permitted.selectedIds).toEqual(['CANON', 'A', 'B', 'PARENT']);
    expect(permitted.diagnostics.some((d) => d.code === 'CYCLIC_DEPENDENCY')).toBe(false);
    expect(permitted.outcome).toBe('COMPLETE');

    const defaulted = select(request('CAREER_ANALYSIS', cyclicCouple()));
    expect(defaulted.diagnostics.some((d) => d.code === 'CYCLIC_DEPENDENCY')).toBe(true);
    expect(defaulted.selectedIds).toEqual(['CANON']);
  });
});

describe('deterministicSelector — dependency slot accounting invariants', () => {
  it('counts a dependency shared by two parents exactly once', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('P1', {
        strength: 'STRONG',
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
      finding('P2', {
        strength: 'STRONG',
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
      finding('DEP', { strength: 'WEAK' }),
    ], { capacity: { maxSelected: 4, maxCandidates: 80 } }));
    // CANON + DEP + P1 + P2 = exactly 4 slots; DEP is pulled once by P1 and
    // already selected when P2 is evaluated.
    expect(result.selectedIds).toEqual(['CANON', 'DEP', 'P1', 'P2']);
    expect(result.selectedIds.filter((id) => id === 'DEP')).toHaveLength(1);
    expect(result.outcome).toBe('COMPLETE');
    expect(result.omissions).toEqual([]);
  });

  it('consumes no extra slot when the dependency was already selected before the parent turn', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('DEP', { strength: 'STRONG' }),
      finding('PARENT', {
        strength: 'WEAK',
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
    ], { capacity: { maxSelected: 3, maxCandidates: 80 } }));
    // DEP ranks before PARENT and is selected on its own turn; PARENT's
    // unit is {PARENT} alone, so 3 slots suffice exactly.
    expect(result.selectedIds).toEqual(['CANON', 'DEP', 'PARENT']);
    expect(result.outcome).toBe('COMPLETE');
    expect(result.omissions).toEqual([]);
  });

  it('leaves no unit member SELECTED when the atomic unit is rejected for capacity', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('PARENT', {
        mandatory: true,
        strength: 'STRONG',
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
      finding('DEP', { strength: 'WEAK' }),
    ], { capacity: { maxSelected: 1, maxCandidates: 80 } }));
    // CANON fills the only slot; the {DEP, PARENT} unit cannot fit and is
    // rejected atomically. DEP cannot fit on its own turn either, so no
    // unit member is left SELECTED.
    expect(result.outcome).toBe('INSUFFICIENT');
    expect(result.selectedIds).toEqual(['CANON']);
    expect(omissionFor(result, 'PARENT')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
    expect(omissionFor(result, 'DEP')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
  });

  it('reports INSUFFICIENT when a mandatory candidate is omitted after its dependency was independently selected', () => {
    const result = select(request('CAREER_ANALYSIS', [
      canonical('CANON'),
      finding('DEP', { strength: 'STRONG' }),
      finding('MAND', {
        mandatory: true,
        strength: 'WEAK',
        dependencies: [{ targetCandidateId: 'DEP', category: 'REQUIRED' }],
      }),
    ], { capacity: { maxSelected: 2, maxCandidates: 80 } }));
    // DEP is selected independently before MAND's turn; MAND's dependency
    // is satisfied but the mandatory candidate itself does not fit, so the
    // outcome is INSUFFICIENT — never a successful package.
    expect(result.selectedIds).toEqual(['CANON', 'DEP']);
    expect(omissionFor(result, 'MAND')).toEqual([
      expect.objectContaining({ reason: 'CAPACITY' }),
    ]);
    expect(result.outcome).toBe('INSUFFICIENT');
  });
});
