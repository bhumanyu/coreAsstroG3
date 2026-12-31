import React from 'react';
import type { WealthTransitViewModel } from '../../product/analysis/wealthViewModel';
import { Orbit } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';
import { wealthNarrativeText, wealthNarrativeFallback, wealthTransitMissingKey } from './wealthFormat';

export interface WealthTransitSectionProps { readonly transit: WealthTransitViewModel; }

export const WealthTransitSection: React.FC<WealthTransitSectionProps> = ({ transit }) => {
  const { t, i18n } = useTranslation('wealth');
  const { t: te } = useTranslation('enums');
  const knownStatus = ['AVAILABLE', 'PARTIAL', 'CONDITIONAL', 'UNAVAILABLE'].includes(transit.status);
  const knownEffect = ['TRIGGER', 'MODIFIER', 'CHALLENGE', 'NO_MATERIAL_TRIGGER', 'UNKNOWN', 'INSUFFICIENT_DATA', 'UNAVAILABLE'].includes(transit.effect);
  const statusLabel = knownStatus ? enumLabel(te, 'productAvailability', transit.status) : t('ui.transit.unknownStatus');
  const effectLabel = knownEffect ? enumLabel(te, 'transitEffect', transit.effect) : t('ui.transit.unknownStatus');
  const statement = transit.statement?.trim() ? wealthNarrativeText(transit.statement, i18n.language) ?? t(wealthNarrativeFallback(transit.statement)) : undefined;
  const unavailable = transit.status === 'UNAVAILABLE' || !knownStatus;
  const badge = 'rounded-lg border border-ca-border px-3 py-1 text-xs font-semibold text-ca-text-muted';
  return (
    <section aria-labelledby="wealth-transit-heading" className="min-w-0 rounded-2xl border border-ca-border bg-ca-surface/70 p-4 sm:p-6 space-y-4 [overflow-wrap:anywhere]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ca-border pb-3">
        <div className="flex items-start gap-2">
          <Orbit className="h-5 w-5 shrink-0 text-sky-400" aria-hidden="true" />
          <div><h2 id="wealth-transit-heading" className="text-base font-semibold text-ca-text">{t('ui.transit.title')}</h2>
          <p className="text-xs text-ca-text-muted">{t('ui.transit.description')}</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className={badge}>{t('ui.transit.availabilityLabel')}: {statusLabel}</span>
          {!unavailable && <span className={badge + ' bg-ca-bg/50'}>{t('ui.transit.effectLabel')}: {effectLabel}</span>}
        </div>
      </header>
      {(unavailable || !statement) && <p className="text-sm italic text-ca-text-muted">{t(wealthTransitMissingKey(transit))}</p>}
      {statement && (transit.status !== 'AVAILABLE'
        ? <div role="group" aria-label={t('ui.transit.providedContext')} className="border-t border-ca-border pt-2 italic text-ca-text-muted">
            <h3 className="text-xs font-semibold">{t('ui.transit.providedContext')}</h3><p className="text-sm whitespace-pre-wrap">{statement}</p>
          </div>
        : <p className="text-sm leading-relaxed whitespace-pre-wrap text-ca-text">{statement}</p>)}
      <p className="text-xs text-ca-text-muted">{t('ui.transit.boundary')}</p>
    </section>
  );
};
