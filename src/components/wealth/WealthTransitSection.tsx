import { wealthNarrativeText, wealthNarrativeFallback } from './wealthFormat';
import React from 'react';
import type { WealthTransitViewModel } from '../../product/analysis/wealthViewModel';
import { Orbit, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthTransitSectionProps {
  readonly transit: WealthTransitViewModel;
}

export const WealthTransitSection: React.FC<WealthTransitSectionProps> = ({ transit }) => {
  const { t, i18n } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const isAvailable = transit.status === 'AVAILABLE';
  const formattedEffect = enumLabel(tEnum, 'transitEffect', transit.effect);

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4 light:bg-ca-surface/80 ">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
            <Orbit className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text ">{t('ui.transit.title')}</h2>
            <p className="text-xs text-ca-text-muted ">{t('ui.transit.description')}</p>
          </div>
        </div>

        <div>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${
              isAvailable
                ? 'bg-sky-950/60 border-sky-800/80 text-sky-300'
                : 'bg-ca-surface-raised/60 border-ca-border/80 text-ca-text-muted light:bg-ca-surface-raised light:border-ca-border '
            }`}
          >
            {formattedEffect}
          </span>
        </div>
      </div>

      {isAvailable ? (
        <div className="space-y-2">
          {transit.statement ? (
            <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
              {wealthNarrativeText(transit.statement, i18n.language) ?? t(wealthNarrativeFallback(transit.statement))}
            </p>
          ) : (
            <p className="text-xs text-ca-text-muted font-sans italic">
              {t('ui.transit.active')}
            </p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-4 rounded-xl border border-ca-border/60 light:bg-ca-surface light:border-ca-border">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            {wealthNarrativeText(transit.statement, i18n.language) ?? (transit.statement ? t(wealthNarrativeFallback(transit.statement)) : t('ui.transit.unavailable'))}
          </span>
        </div>
      )}
    </div>
  );
};
