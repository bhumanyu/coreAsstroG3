import { describe, it, expect } from 'vitest';
import type { AiTask } from '../../types/aiRequestTypes';
import { getSelectionPolicy, SELECTION_POLICIES } from '../selectionPolicy';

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

describe('selectionPolicy', () => {
  it('defines a policy for all eight AiTask values', () => {
    for (const task of ALL_TASKS) {
      const policy = getSelectionPolicy(task);
      expect(policy.task).toBe(task);
      expect(policy.policyVersion).toBe('SELECTION_POLICY_V1');
      expect(policy.tieBreak[policy.tieBreak.length - 1]).toBe('CANDIDATE_ID');
      expect(policy.dependencies.closure).toBe('NONE');
    }
    expect(Object.keys(SELECTION_POLICIES).sort()).toEqual([...ALL_TASKS].sort());
  });

  it('marks canonical requirement exactly where buildExplanationContext defines a source', () => {
    const expected: Record<AiTask, boolean> = {
      CAREER_ANALYSIS: true,
      WEALTH_ANALYSIS: true,
      CHART_SYNTHESIS: true,
      LIFE_ANALYSIS_EXPLANATION: true,
      DASHA_ANALYSIS: false,
      LIFE_THEME_ANALYSIS: false,
      SELECTED_PERIOD_ANALYSIS: false,
      GENERAL_QUERY: false,
    };
    for (const task of ALL_TASKS) {
      const policy = getSelectionPolicy(task);
      expect(policy.canonical.required, task).toBe(expected[task]);
      expect(policy.canonical.sourceDescription !== null, task).toBe(expected[task]);
    }
    expect(getSelectionPolicy('CAREER_ANALYSIS').canonical.sourceDescription).toContain('C11');
    expect(getSelectionPolicy('WEALTH_ANALYSIS').canonical.sourceDescription).toContain('CW-05');
    expect(getSelectionPolicy('CHART_SYNTHESIS').canonical.sourceDescription).toContain('LIFE_ANALYSIS');
  });

  it('scopes permitted owners per task', () => {
    expect(getSelectionPolicy('CAREER_ANALYSIS').permittedOwners).toEqual(['CAREER']);
    expect(getSelectionPolicy('WEALTH_ANALYSIS').permittedOwners).toEqual(['WEALTH']);
    for (const task of ['CHART_SYNTHESIS', 'LIFE_ANALYSIS_EXPLANATION', 'DASHA_ANALYSIS', 'LIFE_THEME_ANALYSIS', 'SELECTED_PERIOD_ANALYSIS', 'GENERAL_QUERY'] as const) {
      expect(getSelectionPolicy(task).permittedOwners).toEqual(['CAREER', 'WEALTH', 'LIFE_THEME', 'DASHA']);
    }
  });

  it('keeps relevance rules conservative: no invented relevance for tasks without a deterministic basis', () => {
    // Tasks whose relevance basis remains a DES-02B question carry no default
    // rules, so undeclared relevance stays UNKNOWN rather than invented.
    for (const task of ['DASHA_ANALYSIS', 'LIFE_THEME_ANALYSIS', 'SELECTED_PERIOD_ANALYSIS', 'GENERAL_QUERY'] as const) {
      expect(getSelectionPolicy(task).relevanceRules, task).toEqual([]);
    }
    expect(getSelectionPolicy('CAREER_ANALYSIS').relevanceRules.every((r) => r.owner === 'CAREER')).toBe(true);
    expect(getSelectionPolicy('WEALTH_ANALYSIS').relevanceRules.every((r) => r.owner === 'WEALTH')).toBe(true);
  });
});
