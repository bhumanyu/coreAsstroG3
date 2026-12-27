import type { AiExplanationResult } from '../product/aiExplanationTypes';
import type { AiTask } from '../types/aiRequestTypes';
import type { AiProviderKind } from '../types/aiProviderTypes';
import { AI04_PRESENTATION_VERSION } from './ai04Presentation';
import { evaluateAi04Result, type Ai04QualityReport } from './ai04Evaluation';

export type Ai04FeedbackRating = 'HELPFUL' | 'NOT_HELPFUL';
export interface Ai04FeedbackEvent {
  readonly version: typeof AI04_PRESENTATION_VERSION;
  readonly rating: Ai04FeedbackRating;
  readonly task: AiTask;
  readonly providerKind: AiProviderKind | 'UNKNOWN';
  readonly displayOutcome: Ai04QualityReport['displayOutcome'];
  readonly grounded: boolean;
  readonly claimValidationOutcome: Ai04QualityReport['claimValidationOutcome'];
}
export type Ai04FeedbackSink = (event: Ai04FeedbackEvent) => void | Promise<void>;
export function createAi04FeedbackEvent(result: AiExplanationResult, rating: Ai04FeedbackRating): Ai04FeedbackEvent {
  const quality = evaluateAi04Result(result);
  return Object.freeze({ version: AI04_PRESENTATION_VERSION, rating, task: result.task, providerKind: result.providerKind ?? 'UNKNOWN', displayOutcome: quality.displayOutcome, grounded: quality.grounded, claimValidationOutcome: quality.claimValidationOutcome });
}
