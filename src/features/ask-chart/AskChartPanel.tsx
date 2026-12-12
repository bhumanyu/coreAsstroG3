import React, { useRef, useState } from 'react';
import { Loader2, Send, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Horoscope } from '../../types';
import type { DomainInterpretation } from '../../domain/interpretation';
import type { LifeAnalysis } from '../../domain/synthesis';
import type { AnalysisTemporalState } from '../../core/analysis/AnalysisTemporalState';
import type { AiExplanationResult } from '../../ai/browser';
import { runAiExplanation } from '../../ai/browser';
import { AiExplanationSection } from '../../components/lifeAnalysis/AiExplanationSection';
import { classifyChartQuestion } from './questionClassifier';

export interface AskChartPanelProps {
  readonly analysisId?: string;
  readonly horoscope: Horoscope;
  readonly career: DomainInterpretation;
  readonly wealth: DomainInterpretation;
  readonly lifeAnalysis: LifeAnalysis;
  readonly temporalState: AnalysisTemporalState;
}

/**
 * UX-13: "Ask Your Chart" — a free-text question box that classifies the
 * question into an AI task, builds the canonical AI context through
 * aiContextFactory (inside runAiExplanation), and renders the grounded
 * explanation result.
 */
export const AskChartPanel: React.FC<AskChartPanelProps> = ({
  analysisId,
  horoscope,
  career,
  wealth,
  lifeAnalysis,
  temporalState
}) => {
  const { t } = useTranslation('askChart');
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<AiExplanationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const requestIdRef = useRef(0);

  const chartKey = [
    analysisId ?? '',
    temporalState.asOf,
    horoscope.birthDetails?.dateTimeStr ?? '',
    horoscope.birthDetails?.latitude ?? '',
    horoscope.birthDetails?.longitude ?? ''
  ].join('|');
  const lastChartKeyRef = useRef(chartKey);

  const handleAsk = async () => {
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;
    if (lastChartKeyRef.current !== chartKey) {
      lastChartKeyRef.current = chartKey;
      setResult(null);
    }
    const currentRequestId = ++requestIdRef.current;
    const requestChartKey = chartKey;
    setIsLoading(true);
    try {
      const next = await runAiExplanation({
        horoscope,
        task: classifyChartQuestion(trimmed),
        domainInterpretations: [career, wealth],
        lifeAnalysis,
        temporalState
      });
      if (requestIdRef.current !== currentRequestId || chartKey !== requestChartKey) return;
      setResult(next);
    } finally {
      if (requestIdRef.current === currentRequestId && chartKey === requestChartKey) {
        setIsLoading(false);
      }
    }
  };

  return (
    <section aria-labelledby="ask-chart-heading" className="space-y-4">
      <div className="rounded-2xl border border-ca-primary/20 bg-ca-surface/80 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-ca-primary/20 bg-ca-primary/10">
            <Sparkles className="h-5 w-5 text-ca-primary" aria-hidden="true" />
          </div>
          <div>
            <h2 id="ask-chart-heading" className="font-serif-astro text-lg font-semibold text-ca-text">
              {t('title')}
            </h2>
            <p className="text-xs text-ca-text-muted">{t('description')}</p>
          </div>
        </div>
        <form
          className="mt-4 flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            void handleAsk();
          }}
        >
          <label htmlFor="ask-chart-input" className="sr-only">{t('inputLabel')}</label>
          <input
            id="ask-chart-input"
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={t('placeholder')}
            disabled={isLoading}
            className="min-w-0 flex-1 rounded-xl border border-ca-border bg-ca-bg/60 px-4 py-2.5 text-sm text-ca-text placeholder:text-ca-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isLoading || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-ca-primary px-4 py-2.5 text-sm font-medium text-ca-bg transition-colors hover:bg-ca-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{t('asking')}</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t('ask')}</span>
              </>
            )}
          </button>
        </form>
      </div>

      {result && (
        <AiExplanationSection
          explanation={result}
          deterministicAnalysisAvailable
        />
      )}
    </section>
  );
};
