import { describe, expect, it } from 'vitest';
import type { AiContext } from '../../types/aiContextTypes';
import { projectExplanationAssessments, assessmentStatus } from '../assessmentProjection';

const base = {
  evidence: [], domainInterpretations: [], lifeThemes: [], dasha: { interpretation: null },
} as unknown as AiContext;

describe('DES-02C2 shared assessment projection', () => {
  it('maps all legacy status categories', () => {
    expect(assessmentStatus('UNAVAILABLE')).toBe('UNAVAILABLE');
    expect(assessmentStatus('UNDETERMINED')).toBe('INSUFFICIENT_DATA');
    expect(assessmentStatus('LIMITED')).toBe('PARTIAL');
    expect(assessmentStatus('CONDITIONAL')).toBe('CONDITIONAL');
    expect(assessmentStatus('SUPPORTED')).toBe('EVALUATED');
    expect(assessmentStatus('UNKNOWN')).toBe('UNAVAILABLE');
  });

  it('does not invent assessment nodes from an empty producer context', () => {
    expect(projectExplanationAssessments(base, 'GENERAL_QUERY')).toEqual([]);
  });

  it('retains canonical career assessment status and exact producer statement', () => {
    const context = { ...base, career: { canonicalC11: {
      finalStatus: 'SUPPORTED', statement: 'Synthetic career assessment',
    } } } as unknown as AiContext;
    expect(projectExplanationAssessments(context, 'CAREER_ANALYSIS')).toContainEqual({
      id: 'finding:assessment:CAREER:domain', kind: 'ASSESSMENT', owner: 'CAREER',
      assessmentStatus: 'EVALUATED', statement: 'Synthetic career assessment',
    });
  });

  it('deduplicates repeated themes and preserves theme text', () => {
    const context = { ...base, lifeThemes: [
      { theme: 'Synthetic theme', effect: 'UNKNOWN' },
      { theme: 'Synthetic theme', effect: 'SUPPORT' },
    ] } as unknown as AiContext;
    expect(projectExplanationAssessments(context, 'LIFE_THEME_ANALYSIS')).toEqual([{
      id: 'finding:assessment:LIFE_THEME:Synthetic%20theme', kind: 'ASSESSMENT',
      owner: 'LIFE_THEME', assessmentStatus: 'UNAVAILABLE', statement: 'Synthetic theme',
    }]);
  });
});
