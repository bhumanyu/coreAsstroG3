import type { AiContext } from '../types/aiContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import type { ExplanationContext } from '../types/explanationContextTypes';
import { assessmentStatus } from './assessmentProjection';
import { buildSelectedExplanationContext } from '../selection/buildSelectedExplanationContext';
import type { BuildSelectedExplanationContextOptions } from '../selection/buildSelectedExplanationContext';

export { assessmentStatus } from './assessmentProjection';

export interface BuildExplanationContextOptions extends BuildSelectedExplanationContextOptions {
  /**
   * Deprecated source-compatibility option, intentionally ignored.
   * The selector exclusively owns candidate retention; 60 is NOT maxSelected.
   */
  readonly maxSupplementalEvidence?: number;
}

export class InsufficientExplanationSelectionError extends Error {
  readonly code = 'INSUFFICIENT_EXPLANATION_SELECTION' as const;
  constructor() {
    super('Mandatory explanation selection is insufficient; no graph may be dispatched.');
    this.name = 'InsufficientExplanationSelectionError';
  }
}

/**
 * Compatibility facade. New provider callers MUST use buildSelectedExplanationContext
 * to handle INSUFFICIENT explicitly, before catalog or provider dispatch.
 */
export function buildExplanationContext(
  context: AiContext,
  task: AiTask,
  options: BuildExplanationContextOptions,
): ExplanationContext {
  const result = buildSelectedExplanationContext(context, task, options);
  if (result.outcome === 'INSUFFICIENT') throw new InsufficientExplanationSelectionError();
  return result.explanationContext;
}
