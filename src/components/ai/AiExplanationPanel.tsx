import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ChevronRight,
  Loader2,
  ShieldCheck,
  Sparkles,
  TriangleAlert
} from 'lucide-react';
import type { Horoscope } from '../../types';
import type { AiTask } from '../../ai/types/aiRequestTypes';
import {
  AI_EXPLANATION_TASKS,
  runAiExplanation
} from '../../ai/browser';
import type {
  AiExplanationResult,
  AiExplanationViewModel
} from '../../ai/browser';
import {
  AI_MALFORMED_STRUCTURED_OUTPUT_WARNING,
  AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX,
  AI_UNGROUNDED_TEXT_WARNING,
  AI_UNRESOLVED_EVIDENCE_WARNING,
  AI_UNRESOLVED_REASON_EVIDENCE_WARNING
} from '../../ai/product/aiExplanationTypes';
import { AiExplanationEvidenceList } from './AiExplanationEvidenceList';
import { AiExplanationStatusAxes } from './AiExplanationStatusAxes';
import { AiExplanationSupportingReasons } from './AiExplanationSupportingReasons';
import type { DomainInterpretation } from '../../domain/interpretation';
import type { LifeAnalysis } from '../../domain/synthesis';
import type { AnalysisTemporalState } from '../../core/analysis/AnalysisTemporalState';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface AiExplanationPanelProps {
  readonly analysisId?: string;
  readonly horoscope: Horoscope;
  readonly career: DomainInterpretation;
  readonly wealth: DomainInterpretation;
  readonly lifeAnalysis: LifeAnalysis;
  readonly temporalState: AnalysisTemporalState;
}

export const AiExplanationPanel: React.FC<AiExplanationPanelProps> = ({
  analysisId,
  horoscope,
  career,
  wealth,
  lifeAnalysis,
  temporalState
}) => {
  const [selectedTask, setSelectedTask] = useState<AiTask>('CHART_SYNTHESIS');
  const [result, setResult] = useState<AiExplanationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const { t: tReports } = useTranslation('reports');

  const requestIdRef = useRef(0);

  const chartKey = useMemo(
    () =>
      analysisId ??
      [
        temporalState.asOf,
        horoscope.birthDetails?.dateTimeStr ?? '',
        horoscope.birthDetails?.latitude ?? '',
        horoscope.birthDetails?.longitude ?? '',
        horoscope.birthDetails?.ayanamsa ?? '',
        horoscope.birthDetails?.timeZone ?? '',
        horoscope.ascendant?.longitude ?? ''
      ].join('|'),
    [analysisId, temporalState.asOf, horoscope]
  );

  useEffect(() => {
    requestIdRef.current += 1;
    setResult(null);
    setHasGenerated(false);
    setIsLoading(false);
  }, [chartKey]);

  const handleGenerate = async () => {
    const currentRequestId = ++requestIdRef.current;
    const requestChartKey = chartKey;

    setIsLoading(true);
    setResult(null);

    try {
      const nextResult = await runAiExplanation({
        horoscope,
        task: selectedTask,
        domainInterpretations: [career, wealth],
        lifeAnalysis,
        temporalState
      });

      // Guard against chart change or newer request initiated during in-flight async call
      if (
        requestIdRef.current !== currentRequestId ||
        chartKey !== requestChartKey
      ) {
        return;
      }

      setResult(nextResult);
      setHasGenerated(true);
    } finally {
      if (
        requestIdRef.current === currentRequestId &&
        chartKey === requestChartKey
      ) {
        setIsLoading(false);
      }
    }
  };

  return (
    <section className="space-y-5">
      <div className="bg-ca-surface/90 border border-ca-primary/20 rounded-2xl p-5 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-ca-primary/10 border border-ca-primary/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-ca-primary" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-ca-text">
                  {tReports('reasoning.aiTitle')}
                </h2>

                <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wide font-mono-code bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  Local • Offline
                </span>
              </div>

              <p className="text-sm text-ca-text-muted mt-1">
                {tReports('reasoning.aiDescription')}
              </p>
            </div>
          </div>

          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {AI_EXPLANATION_TASKS.map((option) => {
            const active = selectedTask === option.task;

            return (
              <button
                key={option.task}
                type="button"
                disabled={isLoading}
                onClick={() => setSelectedTask(option.task)}
                className={[
                  'text-left rounded-xl border p-3 transition-all',
                  isLoading
                    ? 'opacity-60 cursor-not-allowed'
                    : 'cursor-pointer',
                  active
                    ? 'border-ca-primary/60 bg-ca-primary/10 text-ca-primary'
                    : 'border-ca-border bg-ca-bg/50 text-ca-text-muted hover:border-ca-border-hover hover:text-ca-text'
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    {option.label}
                  </span>

                  {active && (
                    <CheckCircle2 className="w-4 h-4 text-ca-primary" />
                  )}
                </div>

                <p className="text-[11px] leading-relaxed mt-1 text-ca-text-muted">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={isLoading}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-medium text-white transition-all cursor-pointer shadow-md shadow-indigo-600/20"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{tReports('ai.generating')}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>
                {hasGenerated
                  ? tReports('ai.regenerate')
                  : tReports('ai.generate')}
              </span>
            </>
          )}
        </button>
      </div>

      {result && <AiExplanationResultView result={result} />}
    </section>
  );
};

interface AiExplanationResultViewProps {
  readonly result: AiExplanationResult;
}

const AiExplanationResultView: React.FC<AiExplanationResultViewProps> = ({
  result
}) => {
  const { t: tReports } = useTranslation('reports');
  const localizeWarning = (warning: string): string => {
    const localizedWarnings: Record<string, string> = {
      [AI_UNRESOLVED_EVIDENCE_WARNING]: tReports('ai.unresolvedEvidenceWarning'),
      [AI_UNRESOLVED_REASON_EVIDENCE_WARNING]: tReports('ai.unresolvedReasonEvidenceWarning'),
      [AI_MALFORMED_STRUCTURED_OUTPUT_WARNING]: tReports('ai.malformedStructuredOutputWarning'),
      [AI_UNGROUNDED_TEXT_WARNING]: tReports('ai.ungroundedTextWarning')
    };
    return localizedWarnings[warning] ?? warning;
  };
  if (result.kind === 'ERROR') {
    return (
      <div className="bg-ca-surface/90 border border-rose-500/20 rounded-2xl p-5">
        <AiExplanationStatusAxes
          explanation={result}
          deterministicAnalysisAvailable
        />
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 mt-0.5" />

          <div>
            <h3 className="font-semibold text-ca-text">
              {tReports('ai.unavailable')}
            </h3>

            <p className="text-sm text-ca-text-muted mt-1">
              {result.message}
            </p>
            <p className="mt-1 text-xs text-ca-text-muted">
              {tReports('selectedPeriodReport.aiTask')}: {result.task}
            </p>
            {(result.providerName || result.routingMode) && (
              <p className="mt-1 text-xs text-ca-text-muted">
                {result.providerName && tReports('lifeAnalysis.aiProvider', {
                  provider: result.providerKind
                    ? `${result.providerName} (${result.providerKind})`
                    : result.providerName
                })}
                {result.providerName && result.routingMode ? ' · ' : ''}
                {result.routingMode && tReports('lifeAnalysis.aiMode', { mode: result.routingMode })}
              </p>
            )}
            {result.warnings.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-300">
                {result.warnings.map((warning) => (
                  <li key={warning}>
                    {localizeWarning(warning)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <AiExplanationSuccessView result={result} />;
};

interface AiExplanationSuccessViewProps {
  readonly result: AiExplanationViewModel;
}

const AiExplanationSuccessView: React.FC<AiExplanationSuccessViewProps> = ({
  result
}) => {
  const { t: tEnum } = useTranslation('enums');
  const { t: tReports } = useTranslation('reports');
  const isPartial = result.status === 'PARTIAL';
  const localizeWarning = (warning: string): string => {
    const localizedWarnings: Record<string, string> = {
      [AI_UNRESOLVED_EVIDENCE_WARNING]: tReports('ai.unresolvedEvidenceWarning'),
      [AI_UNRESOLVED_REASON_EVIDENCE_WARNING]: tReports('ai.unresolvedReasonEvidenceWarning'),
      [AI_MALFORMED_STRUCTURED_OUTPUT_WARNING]: tReports('ai.malformedStructuredOutputWarning'),
      [AI_UNGROUNDED_TEXT_WARNING]: tReports('ai.ungroundedTextWarning')
    };
    return localizedWarnings[warning] ?? warning;
  };
  const localizeQuestion = (question: string): string => {
    const prefix = `${AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX} `;
    return question.startsWith(prefix)
      ? `${tReports('ai.unresolvedEvidenceDetails')}: ${question.slice(prefix.length)}`
      : question;
  };
  return (
    <div className="space-y-4">
      <div className="bg-ca-surface/90 border border-ca-border rounded-2xl p-5">
        <AiExplanationStatusAxes
          explanation={result}
          deterministicAnalysisAvailable
        />
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isPartial
              ? <TriangleAlert className="w-5 h-5 text-amber-400" />
              : <CheckCircle2 className="w-5 h-5 text-emerald-400" />}

            <h3 className="font-semibold text-ca-text">
              {tReports('reasoning.aiTitle')}
            </h3>
          </div>

          <span className={`text-[10px] uppercase tracking-wide font-mono-code ${isPartial ? 'text-amber-300' : 'text-emerald-300'}`}>
            {enumLabel(tEnum, 'selectedPeriodAiStatus', result.status)}
          </span>
        </div>

        <div className="mt-4 rounded-xl bg-ca-bg/70 border border-ca-border p-4">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-purple-300">
            {tReports('ai.explanation')}
          </div>
          <p className="text-sm leading-7 text-ca-text">
            {result.conclusion}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-mono-code">
          <span className="px-2 py-1 rounded-md bg-ca-surface-raised text-ca-text-muted">
            {tReports('selectedPeriodReport.aiTask')}: {result.task}
          </span>
          <span className="px-2 py-1 rounded-md bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            {tReports('lifeAnalysis.aiProvider', { provider: `${result.providerName} (${result.providerKind})` })}
          </span>

          <span className="px-2 py-1 rounded-md bg-ca-surface-raised text-ca-text-muted">
            {tReports('lifeAnalysis.aiMode', { mode: result.routingMode })}
          </span>

          {result.fallbackUsed && (
            <span className="px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300">
              {tReports('ai.fallbackUsed')}
            </span>
          )}
          {result.model && (
            <span className="px-2 py-1 rounded-md bg-ca-surface-raised text-ca-text-muted">
              {tReports('lifeAnalysis.aiModel', { model: result.model })}
            </span>
          )}
          {result.promptVersion && (
            <span className="px-2 py-1 rounded-md bg-ca-surface-raised text-ca-text-muted">
              {tReports('lifeAnalysis.aiPromptVersion', { version: result.promptVersion })}
            </span>
          )}
        </div>
      </div>

      {result.supportingReasons && (
        <AiExplanationSupportingReasons reasons={result.supportingReasons} />
      )}

      {result.supportingEvidence.length > 0 && (
        <AiExplanationEvidenceList
          title={tReports('lifeAnalysis.supportingFactors')}
          items={result.supportingEvidence}
          variant="supporting"
        />
      )}

      {result.challengingEvidence.length > 0 && (
        <AiExplanationEvidenceList
          title={tReports('lifeAnalysis.challengingFactors')}
          items={result.challengingEvidence}
          variant="challenging"
        />
      )}

      {result.unresolvedQuestions.length > 0 && (
        <div className="bg-ca-surface/90 border border-amber-500/20 rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <TriangleAlert className="w-4 h-4 text-amber-400" />

            <h3 className="font-semibold text-ca-text">
              {tReports('lifeAnalysis.aiUnresolvedReferences')}
            </h3>
          </div>

          <ul className="mt-3 space-y-2">
            {result.unresolvedQuestions.map((question) => (
              <li
                key={question}
                className="flex items-start gap-2 text-sm text-ca-text-muted"
              >
                <ChevronRight className="w-4 h-4 mt-0.5 text-amber-400 shrink-0" />
                  <span>{localizeQuestion(question)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.warnings.length > 0 && (
        <div className="bg-ca-surface/90 border border-amber-500/20 rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <TriangleAlert className="w-4 h-4 text-amber-400" />

            <h3 className="font-semibold text-ca-text">
              {tReports('ai.warnings')}
            </h3>
          </div>

          <ul className="mt-3 space-y-2">
            {result.warnings.map((warning) => (
              <li
                key={warning}
                className="text-sm text-ca-text-muted"
              >
                {localizeWarning(warning)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
