import { wealthNarrativeText, wealthNarrativeFallback } from './wealthFormat';
import React from 'react';
import type { WealthD2ViewModel } from '../../product/analysis/wealthViewModel';
import { getD2RelationshipBadgeClass } from './wealthFormat';
import { Layers, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthD2SectionProps {
  readonly d2: WealthD2ViewModel;
}

export const WealthD2Section: React.FC<WealthD2SectionProps> = ({ d2 }) => {
  const { t, i18n } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const formattedRelationship = enumLabel(tEnum, 'divisionalRelationship', d2.relationship);
  const badgeClass = getD2RelationshipBadgeClass(d2.relationship);
  const isAvailable = d2.relationship !== 'UNAVAILABLE';

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4 light:bg-ca-surface/80 ">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text ">{t('ui.d2.title')}</h2>
            <p className="text-xs text-ca-text-muted ">{t('ui.d2.description')}</p>
          </div>
        </div>

        <div>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${badgeClass}`}
          >
            {formattedRelationship}
          </span>
        </div>
      </div>

      {isAvailable ? (
        <div className="space-y-3">
          {d2.statement && (
            <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
              {wealthNarrativeText(d2.statement, i18n.language) ?? t(wealthNarrativeFallback(d2.statement))}
            </p>
          )}
          <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-3 rounded-xl border border-ca-border/60 light:bg-ca-surface light:border-ca-border">
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
            <span>
              {t('ui.d2.evaluated')}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-3 rounded-xl border border-ca-border/60 light:bg-ca-surface light:border-ca-border">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            {wealthNarrativeText(d2.statement, i18n.language) ?? t(d2.statement ? wealthNarrativeFallback(d2.statement) : 'ui.d2.unavailable')}
          </span>
        </div>
      )}
    </div>
  );
};
