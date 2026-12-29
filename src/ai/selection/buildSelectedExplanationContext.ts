import type { AiContext } from '../types/aiContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import type { ExplanationContext } from '../types/explanationContextTypes';
import { adaptExplanationSelectionInput, type ExplanationSelectionAdapterDiagnostic } from './explanationSelectionAdapter';
import { materializeExplanationContext } from './explanationSelectionMaterializer';
import { select } from './deterministicSelector';
import type { SelectionCapacity, SelectionResult } from './selectionTypes';

export interface BuildSelectedExplanationContextOptions {
  /** Producing AnalysisContext.rulesVersion. */
  readonly ruleVersion: string;
  /** Recorded interpretation policy version. */
  readonly interpretationPolicyVersion: string;
  /** Selection-stage capacity only; NOT provider catalog limits. */
  readonly capacity?: Partial<SelectionCapacity>;
}

export type SelectedExplanationContextResult =
  | {
    readonly outcome: 'INSUFFICIENT';
    readonly selection: SelectionResult;
    readonly adapterDiagnostics: readonly ExplanationSelectionAdapterDiagnostic[];
  }
  | {
    readonly outcome: 'READY';
    readonly explanationContext: ExplanationContext;
    readonly selection: SelectionResult;
    readonly adapterDiagnostics: readonly ExplanationSelectionAdapterDiagnostic[];
  };

/** No provider or governance side effects. INSUFFICIENT never materializes a graph. */
export function buildSelectedExplanationContext(
  context: AiContext,
  task: AiTask,
  options: BuildSelectedExplanationContextOptions,
): SelectedExplanationContextResult {
  if (!options?.ruleVersion?.trim() || !options?.interpretationPolicyVersion?.trim()) {
    throw new Error('Explanation context requires ruleVersion and interpretationPolicyVersion');
  }
  const adapted = adaptExplanationSelectionInput({ task, context });
  const selection = select({ task, candidates: adapted.candidates, capacity: options.capacity });
  if (selection.outcome === 'INSUFFICIENT') {
    return { outcome: 'INSUFFICIENT', selection, adapterDiagnostics: adapted.diagnostics };
  }
  const explanationContext = materializeExplanationContext({
    task, context, adapted, selection,
    ruleVersion: options.ruleVersion,
    interpretationPolicyVersion: options.interpretationPolicyVersion,
  });
  return { outcome: 'READY', explanationContext, selection, adapterDiagnostics: adapted.diagnostics };
}
