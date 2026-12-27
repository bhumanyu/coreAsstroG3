import type { AiTask } from '../types/aiRequestTypes';
import type { BuildExplanationContextOptions } from '../context/buildExplanationContext';

export type AiAssistantRequestedMode = 'AUTO' | 'OFF' | 'ENFORCE';
export type AiAssistantPolicyMode = 'ENFORCE' | 'LOCAL_LEGACY';

export interface AiAssistantDeploymentCapabilities {
  readonly supportsAi02ClaimValidation: boolean;
}

export interface ResolvedAiAssistantExecutionPolicy {
  readonly task: AiTask;
  readonly requestedMode: AiAssistantRequestedMode;
  readonly mode: AiAssistantPolicyMode;
  readonly claimValidationMode: 'OFF' | 'ENFORCE';
  readonly enforcementAvailable: boolean;
  readonly provenanceAvailable: boolean;
  readonly explanationContextOptions?: BuildExplanationContextOptions;
}

export interface AiAssistantAnalysisProvenance {
  readonly ruleVersion?: string;
  readonly interpretationPolicyVersion?: string;
}

export const AI_ASSISTANT_INTERPRETATION_POLICY_VERSION = 'AI-02-ADOPTION-v1';

export const DEFAULT_AI_ASSISTANT_DEPLOYMENT_CAPABILITIES: AiAssistantDeploymentCapabilities =
  Object.freeze({ supportsAi02ClaimValidation: true });

const TASK_POLICY: Readonly<Record<AiTask, AiAssistantPolicyMode>> = Object.freeze({
  CAREER_ANALYSIS: 'ENFORCE',
  WEALTH_ANALYSIS: 'ENFORCE',
  CHART_SYNTHESIS: 'ENFORCE',
  LIFE_ANALYSIS_EXPLANATION: 'ENFORCE',
  DASHA_ANALYSIS: 'LOCAL_LEGACY',
  LIFE_THEME_ANALYSIS: 'LOCAL_LEGACY',
  SELECTED_PERIOD_ANALYSIS: 'LOCAL_LEGACY',
  GENERAL_QUERY: 'LOCAL_LEGACY'
});

export function resolveExecutionPolicy(
  task: AiTask,
  requestedMode: AiAssistantRequestedMode,
  deploymentCapabilities: AiAssistantDeploymentCapabilities,
  analysisProvenance?: AiAssistantAnalysisProvenance
): ResolvedAiAssistantExecutionPolicy {
  const mode = TASK_POLICY[task];
  const ruleVersion = analysisProvenance?.ruleVersion?.trim();
  const interpretationPolicyVersion = analysisProvenance?.interpretationPolicyVersion?.trim();
  const provenanceAvailable = mode === 'LOCAL_LEGACY' ||
    Boolean(ruleVersion && interpretationPolicyVersion);
  return Object.freeze({
    task,
    requestedMode,
    mode,
    claimValidationMode: mode === 'ENFORCE' ? 'ENFORCE' : 'OFF',
    enforcementAvailable: mode === 'LOCAL_LEGACY' || deploymentCapabilities.supportsAi02ClaimValidation,
    provenanceAvailable,
    ...(mode === 'ENFORCE' && ruleVersion && interpretationPolicyVersion
      ? { explanationContextOptions: { ruleVersion, interpretationPolicyVersion } }
      : {})
  });
}
