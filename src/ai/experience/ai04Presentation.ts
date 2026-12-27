import type { AiExplanationResult } from '../product/aiExplanationTypes';
import type { AiTask } from '../types/aiRequestTypes';

export const AI04_PRESENTATION_VERSION = 'AI-04-v1' as const;
export interface Ai04Preferences {
  readonly detail: 'CONCISE' | 'COMPLETE';
  readonly showEvidence: boolean;
}
export const AI04_DEFAULT_PREFERENCES: Ai04Preferences = Object.freeze({ detail: 'CONCISE', showEvidence: false });

/** Exact first paragraph, without summarizing or changing engine/provider wording. */
export function conciseExactExcerpt(text: string): string {
  return text.split(/\r?\n[\t ]*\r?\n/, 1)[0] ?? '';
}
const taskKeys: Record<AiTask, string> = {
  CHART_SYNTHESIS: 'ai04.tasks.chartSynthesis',
  CAREER_ANALYSIS: 'ai04.tasks.career',
  WEALTH_ANALYSIS: 'ai04.tasks.wealth',
  DASHA_ANALYSIS: 'ai04.tasks.dasha',
  LIFE_THEME_ANALYSIS: 'ai04.tasks.lifeThemes',
  LIFE_ANALYSIS_EXPLANATION: 'ai04.tasks.lifeAnalysis',
  SELECTED_PERIOD_ANALYSIS: 'ai04.tasks.selectedPeriod',
  GENERAL_QUERY: 'ai04.tasks.generalQuery'
};
export function getAi04TitleKey(task: AiTask): string { return taskKeys[task]; }

export function createAi04Presentation(result: AiExplanationResult, preferences: Ai04Preferences = AI04_DEFAULT_PREFERENCES) {
  const completeText = result.kind === 'SUCCESS' ? result.conclusion : result.message;
  const conciseText = result.kind === 'SUCCESS' ? conciseExactExcerpt(completeText) : completeText;
  return Object.freeze({
    version: AI04_PRESENTATION_VERSION,
    task: result.task,
    titleKey: getAi04TitleKey(result.task),
    outcome: result.kind === 'ERROR' ? 'ERROR' as const : result.status,
    completeText, conciseText,
    text: preferences.detail === 'COMPLETE' ? completeText : conciseText,
    hasCompleteDetail: conciseText !== completeText,
    preferences: Object.freeze({ detail: preferences.detail, showEvidence: preferences.showEvidence }),
    supportingEvidence: result.kind === 'SUCCESS' ? result.supportingEvidence : [],
    challengingEvidence: result.kind === 'SUCCESS' ? result.challengingEvidence : []
  });
}
export type Ai04Presentation = ReturnType<typeof createAi04Presentation>;
export function withAi04Preferences(presentation: Ai04Presentation, preferences: Partial<Ai04Preferences>): Ai04Presentation {
  const next = Object.freeze({ ...presentation.preferences, ...preferences });
  return Object.freeze({ ...presentation, preferences: next, text: next.detail === 'COMPLETE' ? presentation.completeText : presentation.conciseText });
}
