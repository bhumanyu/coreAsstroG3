import type { AiTask } from './aiRequestTypes';
export type Ai03Task = 'CHART_SYNTHESIS' | 'CAREER_ANALYSIS' | 'WEALTH_ANALYSIS' | 'LIFE_ANALYSIS_EXPLANATION';
export function isAi03Task(task: unknown): task is Ai03Task {
  return task === 'CHART_SYNTHESIS' || task === 'CAREER_ANALYSIS' || task === 'WEALTH_ANALYSIS' || task === 'LIFE_ANALYSIS_EXPLANATION';
}
