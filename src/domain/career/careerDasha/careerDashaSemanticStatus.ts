import type { CareerDashaCanonicalEffect, CareerDashaSemanticStatus } from './careerDashaCanonicalTypes';
import type { CareerDashaAssessmentCompleteness } from './careerDashaPeriodAssessment';
import type { ReasoningDirection, DashaHierarchyResolutionStatus } from '../../reasoning/reasoningTypes';
import type { CareerDashaExpressionAnalysisStatus } from './careerDashaActivationTypes';

export interface ResolveCareerDashaSemanticStatusInput {
  readonly effect: CareerDashaCanonicalEffect | null;
  readonly direction: ReasoningDirection;
  readonly completeness: CareerDashaAssessmentCompleteness;
  readonly resolutionStatus: DashaHierarchyResolutionStatus;
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
}

/**
 * Maps already-resolved C9 outputs to a stable semantic status.
 * This function never recalculates activation or hierarchy verdicts.
 */
export function resolveCareerDashaSemanticStatus(
  input: ResolveCareerDashaSemanticStatusInput
): CareerDashaSemanticStatus {
  const {
    effect,
    direction,
    completeness,
    resolutionStatus,
    expressionAnalysisStatus
  } = input;

  if (
    effect === null ||
    resolutionStatus === 'UNAVAILABLE' ||
    resolutionStatus === 'BLOCKED' ||
    completeness === 'UNAVAILABLE'
  ) {
    return 'UNAVAILABLE';
  }

  if (
    completeness === 'PARTIAL' ||
    expressionAnalysisStatus === 'PARTIAL' ||
    expressionAnalysisStatus === 'FAILED' ||
    expressionAnalysisStatus === 'UNAVAILABLE'
  ) {
    return 'PARTIAL';
  }

  if (
    effect === 'UNKNOWN' ||
    effect === 'INSUFFICIENT_DATA' ||
    resolutionStatus !== 'RESOLVED' ||
    direction === 'UNAVAILABLE'
  ) {
    return 'INSUFFICIENT';
  }

  if (effect === 'PARTIALLY_ACTIVATES' || direction === 'MIXED') {
    return 'MIXED';
  }
  if (effect === 'ACTIVATES' || direction === 'SUPPORT') {
    return 'SUPPORTIVE';
  }
  if (effect === 'CHALLENGES' || direction === 'CHALLENGE') {
    return 'CHALLENGING';
  }
  if (effect === 'DOES_NOT_ACTIVATE' && direction === 'NEUTRAL') {
    return 'NEUTRAL';
  }
  return 'INSUFFICIENT';
}
