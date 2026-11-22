import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AiExplanationResult } from '../../ai/product/aiExplanationTypes';

interface AiExplanationStatusAxesProps {
  readonly explanation?: AiExplanationResult;
  readonly deterministicAnalysisAvailable: boolean;
}

export const AiExplanationStatusAxes: React.FC<AiExplanationStatusAxesProps> = ({
  explanation,
  deterministicAnalysisAvailable
}) => {
  const { t } = useTranslation('reports');
  const providerOutcome = explanation?.providerExecutionOutcome ?? 'NOT_STARTED';
  const evidenceOutcome = explanation?.evidenceResolutionOutcome ?? 'NOT_AVAILABLE';
  const providerStatusKey = providerOutcome === 'SUCCESS'
    ? 'success'
    : providerOutcome === 'ERROR'
      ? 'error'
      : 'notStarted';
  const evidenceStatusKey = evidenceOutcome === 'SUCCESS'
    ? 'success'
    : evidenceOutcome === 'PARTIAL'
      ? 'partial'
      : evidenceOutcome === 'ERROR'
        ? 'error'
        : 'notAvailable';

  return (
    <dl
      data-testid="ai-explanation-status-axes"
      data-task={explanation?.task}
      className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs"
    >
      <div className="rounded-lg border border-slate-700 bg-slate-950/70 p-3">
        <dt className="text-slate-400">{t('ai.providerExecution')}</dt>
        <dd className="mt-1 font-semibold text-slate-100">{t(`ai.outcomes.${providerStatusKey}`)}</dd>
      </div>
      <div className="rounded-lg border border-slate-700 bg-slate-950/70 p-3">
        <dt className="text-slate-400">{t('ai.evidenceResolution')}</dt>
        <dd className="mt-1 font-semibold text-slate-100">
          {t(`ai.outcomes.${evidenceStatusKey}`)} · {t('ai.unresolvedEvidenceCount', {
            count: explanation?.unresolvedEvidenceCount ?? 0
          })}
        </dd>
      </div>
      <div className="rounded-lg border border-slate-700 bg-slate-950/70 p-3">
        <dt className="text-slate-400">{t('ai.deterministicAvailability')}</dt>
        <dd className="mt-1 font-semibold text-slate-100">
          {t(deterministicAnalysisAvailable ? 'ai.outcomes.available' : 'ai.outcomes.unavailable')}
        </dd>
      </div>
    </dl>
  );
};
