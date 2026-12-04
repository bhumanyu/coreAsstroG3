import React from 'react';
import type { WealthOverallViewModel } from '../../product/analysis/wealthViewModel';
import {
  getPromiseStrengthBadgeClass,
  getConclusionStatusBadgeClass
} from './wealthFormat';
import { Coins, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel, enumLabelWithFallback } from '../../i18n/enumLabels';

export interface WealthOverallSectionProps {
  readonly overall: WealthOverallViewModel;
}

export const WealthOverallSection: React.FC<WealthOverallSectionProps> = ({ overall }) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const formattedStrength = enumLabelWithFallback(tEnum, 'promiseStrength', 'productDirection', overall.promise);
  const formattedStatus = enumLabel(tEnum, 'wealthDimensionStatus', overall.status);
  const formattedConfidence = enumLabel(tEnum, 'productConfidence', overall.confidence);

  const promiseBadgeClass = getPromiseStrengthBadgeClass(overall.promise);
  const statusBadgeClass = getConclusionStatusBadgeClass(overall.status);

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-5 light:bg-ca-surface/80 light:border-ca-border">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Coins className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text light:text-ca-text">{t('ui.overall.title')}</h2>
            <p className="text-xs text-ca-text-muted light:text-ca-text-muted">{t('ui.overall.description')}</p>
          </div>
        </div>

        {/* Three separate dimensions rendered in header badges */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${promiseBadgeClass}`}
          >
            {formattedStrength}
          </span>
          <span
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${statusBadgeClass}`}
          >
            {formattedStatus}
          </span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted light:bg-ca-surface-raised light:border-ca-border light:text-ca-text-muted">
            {formattedConfidence}
          </span>
        </div>
      </div>

      {/* Three separate dimension metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-ca-bg/60 border border-ca-border space-y-1.5 light:bg-ca-surface light:border-ca-border">
          <div className="flex items-center gap-1.5 text-xs text-ca-text-muted light:text-ca-text-muted font-mono-code uppercase">
            <Sparkles className="w-3.5 h-3.5 text-ca-primary" aria-hidden="true" />
            <span>{t('ui.overall.natalPromise')}</span>
          </div>
          <div className="text-sm font-bold text-ca-text light:text-ca-text font-sans">
            {formattedStrength}
          </div>
          <p className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('ui.overall.promiseDescription')}</p>
        </div>

        <div className="p-4 rounded-xl bg-ca-bg/60 border border-ca-border space-y-1.5 light:bg-ca-surface light:border-ca-border">
          <div className="flex items-center gap-1.5 text-xs text-ca-text-muted light:text-ca-text-muted font-mono-code uppercase">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
            <span>{t('ui.overall.domainConclusion')}</span>
          </div>
          <div className="text-sm font-bold text-ca-text light:text-ca-text font-sans">
            {formattedStatus}
          </div>
          <p className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('ui.overall.conclusionDescription')}</p>
        </div>

        <div className="p-4 rounded-xl bg-ca-bg/60 border border-ca-border space-y-1.5 light:bg-ca-surface light:border-ca-border">
          <div className="flex items-center gap-1.5 text-xs text-ca-text-muted light:text-ca-text-muted font-mono-code uppercase">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
            <span>{t('ui.overall.confidence')}</span>
          </div>
          <div className="text-sm font-bold text-ca-text light:text-ca-text font-sans">
            {formattedConfidence}
          </div>
          <p className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('ui.overall.confidenceDescription')}</p>
        </div>
      </div>

      {overall.headline && (
        <h3 className="text-sm font-semibold text-ca-text light:text-ca-text">
          {overall.headline}
        </h3>
      )}

      {overall.statement && (
        <p className="text-xs text-ca-text-muted light:text-ca-text-muted leading-relaxed font-sans">
          {overall.statement}
        </p>
      )}
    </div>
  );
};
