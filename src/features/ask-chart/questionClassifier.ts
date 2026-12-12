import type { AiTask } from '../../ai/types/aiRequestTypes';

/**
 * UX-13: lightweight keyword classifier that routes a free-text question to
 * the most relevant deterministic AI task. Anything unrecognized falls back
 * to GENERAL_QUERY, which the provider treats as an explicit-owner query.
 */
export function classifyChartQuestion(question: string): AiTask {
  const q = question.toLowerCase();
  if (/\b(dasha|antardasha|mahadasha|transit|good time|right time|best time|timing|period|year ahead|month ahead)\b/.test(q)) {
    return 'DASHA_ANALYSIS';
  }
  if (/\b(career|job|profession|work|business|vocation|promotion|salary|office)\b/.test(q)) {
    return 'CAREER_ANALYSIS';
  }
  if (/\b(wealth|money|finances?|financial|property|assets?|income|rich|invest)\b/.test(q)) {
    return 'WEALTH_ANALYSIS';
  }
  if (/\b(marriage|relationship|love|partner|health|family|spiritual|purpose|life)\b/.test(q)) {
    return 'LIFE_THEME_ANALYSIS';
  }
  return 'GENERAL_QUERY';
}
