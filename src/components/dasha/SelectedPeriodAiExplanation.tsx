/**
 * Selected Period AI Explanation (PBA-09)
 *
 * Displays AI explanation for the selected-period synthesis.
 * Renders only when synthesis.period IDs match submittedPeriod.
 * Clears on selection change via existing onSelectionChange path.
 * Stale-async guard using request-counter ref keyed on {mdId}|{adId}.
 *
 * States per spec:
 * - Pending: Loading indicator
 * - Success: Conclusion + supporting/challenging evidence
 * - Partial: Partial results with warnings
 * - Error: Error message
 *
 * No deterministic fields sourced from AI output.
 */

import React, { useEffect, useRef } from 'react';
import { Brain, AlertCircle, CheckCircle2, TriangleAlert } from 'lucide-react';
import type { AiExplanationResult } from '../../ai/browser';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';
import { AiExplanationEvidenceList } from '../ai/AiExplanationEvidenceList';
import { AiExplanationStatusAxes } from '../ai/AiExplanationStatusAxes';
import { AiExplanationSupportingReasons } from '../ai/AiExplanationSupportingReasons';
import {
  AI_MALFORMED_STRUCTURED_OUTPUT_WARNING,
  AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX,
  AI_UNGROUNDED_TEXT_WARNING,
  AI_UNRESOLVED_EVIDENCE_WARNING,
  AI_UNRESOLVED_REASON_EVIDENCE_WARNING
} from '../../ai/product/aiExplanationTypes';

export interface SelectedPeriodAiExplanationProps {
  readonly synthesis: {
    readonly period: {
      readonly mahadashaId: string;
      readonly antardashaId: string;
    };
    readonly aiExplanationStatus?: 'OK' | 'ERROR' | 'NOT_REQUESTED';
    readonly aiExplanation?: AiExplanationResult;
  };
  readonly submittedPeriod: {
    readonly mahadashaId: string;
    readonly antardashaId: string;
  } | null;
}

export const SelectedPeriodAiExplanation: React.FC<SelectedPeriodAiExplanationProps> = ({
  synthesis,
  submittedPeriod
}) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const { t: tReports } = useTranslation('reports');
  const requestIdRef = useRef(0);
  const localizeQuestion = (question: string): string => {
    const prefix = `${AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX} `;
    return question.startsWith(prefix)
      ? `${tReports('ai.unresolvedEvidenceDetails')}: ${question.slice(prefix.length)}`
      : question;
  };
  const localizeWarning = (warning: string): string => {
    const localizedWarnings: Record<string, string> = {
      [AI_UNRESOLVED_EVIDENCE_WARNING]: tReports('ai.unresolvedEvidenceWarning'),
      [AI_UNRESOLVED_REASON_EVIDENCE_WARNING]: tReports('ai.unresolvedReasonEvidenceWarning'),
      [AI_MALFORMED_STRUCTURED_OUTPUT_WARNING]: tReports('ai.malformedStructuredOutputWarning'),
      [AI_UNGROUNDED_TEXT_WARNING]: tReports('ai.ungroundedTextWarning')
    };
    return localizedWarnings[warning] ?? warning;
  };

  // Stale-async guard: only render if IDs match
  const isMatching = submittedPeriod &&
    synthesis.period.mahadashaId === submittedPeriod.mahadashaId &&
    synthesis.period.antardashaId === submittedPeriod.antardashaId;

  // Clear on selection change
  useEffect(() => {
    requestIdRef.current += 1;
  }, [synthesis.period.mahadashaId, synthesis.period.antardashaId]);

  // If not matching, don't render
  if (!isMatching) {
    return null;
  }

  // Render nothing for NOT_REQUESTED when aiExplanation is absent
  if (synthesis.aiExplanationStatus === 'NOT_REQUESTED' && !synthesis.aiExplanation) {
    return null;
  }

  const explanation = synthesis.aiExplanation;

  // Guard: if no explanation despite a status that should have one, render nothing
  if (!explanation) {
    return null;
  }

  // Render based on kind (status discriminant)
  if (explanation.kind === 'ERROR') {
    // Log error message for debugging (kept in production for now)
    console.log('[SelectedPeriodAiExplanation] AI explanation error:', explanation.message);

    return (
      <div className="bg-ca-surface-raised/40 border border-ca-border/60 rounded-2xl p-5 space-y-3" role="status" aria-live="polite">
        <AiExplanationStatusAxes
          explanation={explanation}
          deterministicAnalysisAvailable
        />
        <div className="flex items-center gap-2">
          <TriangleAlert className="w-4 h-4 text-ca-text-muted" aria-hidden="true" />
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
            {t('selectedPeriodAi.narrativeUnavailable')}
          </span>
        </div>
        <div className="text-xs text-ca-text-muted">
          {t('selectedPeriodAi.unavailableDescription')}
        </div>
        <div className="text-xs text-ca-text-muted">
          {tReports('selectedPeriodReport.aiTask')}: {explanation.task}
          {explanation.providerName && (
            <>
              {' · '}
              {tReports('lifeAnalysis.aiProvider', {
                provider: explanation.providerKind
                  ? `${explanation.providerName} (${explanation.providerKind})`
                  : explanation.providerName
              })}
            </>
          )}
          {explanation.routingMode && (
            <>
              {' · '}
              {tReports('lifeAnalysis.aiMode', { mode: explanation.routingMode })}
            </>
          )}
        </div>
        {explanation.warnings.length > 0 && (
          <div className="space-y-1">
            {explanation.warnings.map((warning, idx) => (
              <div key={idx} className="text-xs text-ca-text-muted flex items-start gap-2">
                <TriangleAlert className="w-3 h-3 mt-0.5 flex-shrink-0" aria-hidden="true" />
                <span>{localizeWarning(warning)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (explanation.kind === 'SUCCESS') {
    const isSuccess = explanation.status === 'SUCCESS';
    const statusColor = isSuccess ? 'text-emerald-300' : 'text-amber-300';
    const StatusIcon = isSuccess ? CheckCircle2 : TriangleAlert;
    const statusLabel = isSuccess ? t('selectedPeriodAi.explanation') : t('selectedPeriodAi.partialExplanation');

    return (
      <div className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-5 space-y-4">
        <AiExplanationStatusAxes
          explanation={explanation}
          deterministicAnalysisAvailable
        />
        <div className="flex items-center gap-2 border-b border-ca-border/80 pb-3">
          <Brain className="w-4 h-4 text-ca-primary" aria-hidden="true" />
          <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
            {statusLabel}
          </span>
          <div className={`flex items-center gap-1.5 ml-auto ${statusColor}`}>
            <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[10px] font-mono-code uppercase">{enumLabel(tEnum, 'selectedPeriodAiStatus', explanation.status)}</span>
          </div>
        </div>

        <div className="text-xs text-ca-text-muted leading-relaxed">
          {explanation.conclusion}
        </div>
        <div className="text-[10px] text-ca-text-muted font-mono-code">
          {tReports('selectedPeriodReport.aiTask')}: {explanation.task}
        </div>

        {explanation.supportingReasons && (
          <AiExplanationSupportingReasons reasons={explanation.supportingReasons} />
        )}

        {explanation.unresolvedQuestions.length > 0 && (
          <div className="bg-amber-950/40 border border-amber-800/60 rounded-lg p-3 space-y-2">
            <div className="text-xs font-mono-code text-amber-300">{t('selectedPeriodAi.unresolvedQuestions')}</div>
            <div className="space-y-1">
              {explanation.unresolvedQuestions.map((q, idx) => (
                <div key={idx} className="text-xs text-ca-text-muted flex items-start gap-2">
                  <span className="text-amber-400 font-mono-code">{idx + 1}.</span>
                  <span>{localizeQuestion(q)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {explanation.supportingEvidence.length > 0 && (
          <AiExplanationEvidenceList
            title={t('selectedPeriodAi.supportingEvidence', { count: explanation.supportingEvidence.length })}
            items={explanation.supportingEvidence}
            variant="supporting"
          />
        )}
        {explanation.challengingEvidence.length > 0 && (
          <AiExplanationEvidenceList
            title={t('selectedPeriodAi.challengingEvidence', { count: explanation.challengingEvidence.length })}
            items={explanation.challengingEvidence}
            variant="challenging"
          />
        )}

        {explanation.warnings.length > 0 && (
          <div className="bg-amber-950/40 border border-amber-800/60 rounded-lg p-3 space-y-2">
            <div className="text-xs font-mono-code text-amber-300">{tReports('ai.warnings')}</div>
            <div className="space-y-1">
              {explanation.warnings.map((warning, idx) => (
                <div key={idx} className="text-xs text-ca-text-muted flex items-start gap-2">
                  <TriangleAlert className="w-3 h-3 mt-0.5 flex-shrink-0 text-amber-400" aria-hidden="true" />
                  <span>{localizeWarning(warning)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {explanation.providerName && (
          <div className="text-[10px] text-ca-text-muted font-mono-code pt-2 border-t border-ca-border/60">
            {tReports('lifeAnalysis.aiProvider', {
              provider: `${explanation.providerName} (${explanation.providerKind})`
            })}
            {explanation.routingMode && (
              <> · {tReports('lifeAnalysis.aiMode', { mode: explanation.routingMode })}</>
            )}
          </div>
        )}
      </div>
    );
  }

  return null;
};
