import React from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, Brain, AlertCircle } from 'lucide-react';
import type { AiExplanationResult } from '../../ai/browser';
import { AiExplanationEvidenceList } from '../ai/AiExplanationEvidenceList';
import { enumLabel } from '../../i18n/enumLabels';
import {
  AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX,
  AI_UNRESOLVED_EVIDENCE_WARNING
} from '../../ai/product/aiExplanationTypes';

interface AiExplanationSectionProps {
  readonly explanation?: AiExplanationResult;
}

export const AiExplanationSection: React.FC<AiExplanationSectionProps> = ({
  explanation
}) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const localizeQuestion = (question: string): string => {
    const prefix = `${AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX} `;
    return question.startsWith(prefix)
      ? `${t('ai.unresolvedEvidenceDetails')}: ${question.slice(prefix.length)}`
      : question;
  };
  const localizeWarning = (warning: string): string =>
    warning === AI_UNRESOLVED_EVIDENCE_WARNING
      ? t('ai.unresolvedEvidenceWarning')
      : warning;

  if (!explanation) {
    return (
      <section
        aria-labelledby="ai-explanation-empty-heading"
        className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 text-center flex items-center justify-center gap-3 text-slate-400"
      >
        <Sparkles className="w-5 h-5 text-purple-400" aria-hidden="true" />
        <span id="ai-explanation-empty-heading" className="text-xs sm:text-sm font-medium text-slate-300">
          {t('lifeAnalysis.aiUnavailable')}
        </span>
      </section>
    );
  }

  if (explanation.kind === 'ERROR') {
    return (
      <section
        aria-labelledby="ai-explanation-error-heading"
        className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-5 space-y-2"
      >
        <div className="flex items-center gap-2 text-amber-400 text-sm font-semibold">
          <AlertCircle className="w-4 h-4" aria-hidden="true" />
          <span id="ai-explanation-error-heading">{t('lifeAnalysis.aiNote')}</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {t('lifeAnalysis.aiError', { message: explanation.message })}
        </p>
        {explanation.warnings.length > 0 && (
          <div className="space-y-1 pt-1">
            <h3 className="text-xs font-semibold uppercase tracking-wider font-mono-code text-amber-300">
              {t('lifeAnalysis.aiWarnings')}
            </h3>
            <ul className="space-y-1 text-xs text-slate-300">
              {explanation.warnings.map((warning) => (
                <li key={warning}>{localizeWarning(warning)}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="ai-explanation-heading"
      className="bg-slate-900/90 border border-purple-500/30 rounded-2xl p-6 space-y-6 shadow-lg shadow-purple-500/5 relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Brain className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 id="ai-explanation-heading" className="text-base sm:text-lg font-semibold text-slate-100">
                {t('lifeAnalysis.aiTitle')}
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono-code bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase tracking-wider">
                {explanation.task}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {t('lifeAnalysis.aiDescription')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-mono-code text-slate-400">
          <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
            {explanation.routingMode}
          </span>
          <span aria-hidden="true">•</span>
          <span>{new Date(explanation.generatedAt).toLocaleTimeString()}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-[11px] font-mono-code text-slate-400">
        <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
          {t('lifeAnalysis.aiProvider', { provider: explanation.providerName })}
        </span>
        <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
          {t('lifeAnalysis.aiStatus', { status: enumLabel(tEnum, 'selectedPeriodAiStatus', explanation.status) })}
        </span>
        <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
          {t('lifeAnalysis.aiMode', { mode: explanation.routingMode })}
        </span>
        {explanation.promptVersion && (
          <span className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
            {t('lifeAnalysis.aiPromptVersion', { version: explanation.promptVersion })}
          </span>
        )}
      </div>

      {/* Conclusion Statement */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5 space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider font-mono-code text-purple-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          {t('lifeAnalysis.synthesizedInterpretation')}
        </h3>
        <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-serif-astro">
          {explanation.conclusion}
        </p>
      </div>

      {explanation.unresolvedQuestions.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider font-mono-code text-amber-300">
            {t('lifeAnalysis.aiUnresolvedReferences')}
          </h3>
          <ul className="space-y-1 text-xs text-slate-300">
            {explanation.unresolvedQuestions.map((question) => (
              <li key={question}>{localizeQuestion(question)}</li>
            ))}
          </ul>
        </div>
      )}

      {explanation.warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider font-mono-code text-amber-300">
            {t('lifeAnalysis.aiWarnings')}
          </h3>
          <ul className="space-y-1 text-xs text-slate-300">
            {explanation.warnings.map((warning) => (
              <li key={warning}>{localizeWarning(warning)}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Supporting / Challenging Evidence Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {explanation.supportingEvidence.length > 0 && (
          <AiExplanationEvidenceList
            title={t('lifeAnalysis.supportingFactors')}
            items={explanation.supportingEvidence}
            variant="supporting"
          />
        )}

        {explanation.challengingEvidence.length > 0 && (
          <AiExplanationEvidenceList
            title={t('lifeAnalysis.challengingFactors')}
            items={explanation.challengingEvidence}
            variant="challenging"
          />
        )}
      </div>
    </section>
  );
};
