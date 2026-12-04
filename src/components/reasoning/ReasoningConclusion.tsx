import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReasoningConclusionViewModel } from '../../product/analysis/reasoningViewModel';
import {
  getConclusionStatusBadgeClass,
  getPromiseStrengthBadgeClass
} from './reasoningFormat';
import { Sparkles, ShieldCheck, CheckCircle2, XCircle, FileText } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

export interface ReasoningConclusionProps {
  readonly conclusion: ReasoningConclusionViewModel;
}

export const ReasoningConclusion: React.FC<ReasoningConclusionProps> = ({ conclusion }) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const statusBadgeClass = getConclusionStatusBadgeClass(conclusion.status);
  const strengthBadgeClass = getPromiseStrengthBadgeClass(conclusion.strength);

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('reasoning.verdictTitle')}</h2>
            <p className="text-xs text-ca-text-muted">
              {t('reasoning.verdictDescription')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${statusBadgeClass}`}>
            {enumLabel(tEnum, 'conclusionStatus', conclusion.status)}
          </span>
          <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${strengthBadgeClass}`}>
            {enumLabel(tEnum, 'promiseStrength', conclusion.strength)}
          </span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
            {enumLabel(tEnum, 'productConfidence', conclusion.confidence)}
          </span>
        </div>
      </div>

      {conclusion.headline && (
        <h3 className="text-sm font-semibold text-ca-text">{conclusion.headline}</h3>
      )}

      {conclusion.statement && (
        <p className="text-xs text-ca-text-muted leading-relaxed font-sans">{conclusion.statement}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-ca-border/60 text-xs font-mono-code">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-ca-text-muted bg-ca-surface-raised/50 px-2.5 py-1 rounded-lg border border-ca-border/60">
            {t('reasoning.evidenceItems', { count: conclusion.evidenceCount })}
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300 bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-800/60">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>{t('reasoning.supporting', { count: conclusion.supportingEvidenceCount })}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-300 bg-rose-950/40 px-2.5 py-1 rounded-lg border border-rose-800/60">
            <XCircle className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
            <span>{t('reasoning.challenging', { count: conclusion.challengingEvidenceCount })}</span>
          </span>
        </div>

        {conclusion.provenanceAvailable && (
          <div className="inline-flex items-center gap-1.5 text-ca-primary bg-ca-primary-soft/30 px-2.5 py-1 rounded-lg border border-ca-primary/50">
            <FileText className="w-3.5 h-3.5 text-ca-primary" aria-hidden="true" />
            <span>{t('reasoning.provenanceAvailable')}</span>
          </div>
        )}
      </div>
    </div>
  );
};
