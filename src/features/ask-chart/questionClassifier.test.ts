import { describe, expect, it } from 'vitest';
import { classifyChartQuestion } from './questionClassifier';

describe('classifyChartQuestion', () => {
  it('routes career questions to CAREER_ANALYSIS', () => {
    expect(classifyChartQuestion('What does my chart say about my job prospects?')).toBe('CAREER_ANALYSIS');
    expect(classifyChartQuestion('Will I get a promotion this year?')).toBe('CAREER_ANALYSIS');
  });

  it('routes wealth questions to WEALTH_ANALYSIS', () => {
    expect(classifyChartQuestion('When will my finances improve?')).toBe('WEALTH_ANALYSIS');
  });

  it('routes timing questions to DASHA_ANALYSIS', () => {
    expect(classifyChartQuestion('What does my dasha say about this period?')).toBe('DASHA_ANALYSIS');
    expect(classifyChartQuestion('When is a good time to start a business?')).toBe('DASHA_ANALYSIS');
    expect(classifyChartQuestion('Is this a good time to invest?')).toBe('DASHA_ANALYSIS');
  });

  it('routes life theme questions to LIFE_THEME_ANALYSIS', () => {
    expect(classifyChartQuestion('What does my chart say about marriage?')).toBe('LIFE_THEME_ANALYSIS');
  });

  it('falls back to GENERAL_QUERY for unrecognized questions', () => {
    expect(classifyChartQuestion('hello there')).toBe('GENERAL_QUERY');
    expect(classifyChartQuestion('')).toBe('GENERAL_QUERY');
  });
});
