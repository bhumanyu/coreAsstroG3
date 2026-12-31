import React from 'react';
import type {
  DashaTransitViewModel,
  DashaDomainTransitViewModel
} from '../../product/analysis/dashaViewModel';
import {
  getAvailabilityBadgeClass
} from './dashaFormat';
import { Compass, Info, Briefcase, Coins } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveTransitPresentationState } from './transitFormat';
import { enumLabel } from '../../i18n/enumLabels';

export interface TransitTimingSectionProps {
  readonly transit: DashaTransitViewModel;
}

interface DomainTransitBlockProps {
  readonly label: string;
  readonly transit: DashaDomainTransitViewModel;
  readonly icon: React.ReactNode;
}

const DomainTransitBlock: React.FC<DomainTransitBlockProps> = ({ label, transit, icon }) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const presentation = resolveTransitPresentationState(transit);
  const availabilityLabel = presentation.knownStatus
    ? enumLabel(tEnum, 'dashaAvailability', presentation.status)
    : t('sections.transit.unknownAvailability');
  const availabilityClass = getAvailabilityBadgeClass(presentation.status);
  const effectLabel = presentation.knownEffect
    ? enumLabel(tEnum, 'transitEffect', presentation.knownEffect)
    : t('sections.transit.unknownEffect');

  return (
    <section aria-label={label} className="min-w-0 bg-ca-bg/60 border border-ca-border rounded-xl p-4 space-y-3 flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ca-border/80 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="text-ca-text-muted">{icon}</span>
            <h3 className="text-base font-bold text-ca-text">{label}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              aria-label={t('sections.transit.availabilityLabel', { value: availabilityLabel })}
              className={`px-2 py-0.5 rounded text-xs font-semibold border ${availabilityClass}`}
            >
              {availabilityLabel}
            </span>
            {presentation.showEffect && (
              <span aria-label={t('sections.transit.effectLabel', { value: effectLabel })} className="px-2 py-0.5 rounded-full text-xs font-medium border border-ca-primary/40 bg-ca-bg text-ca-text">
                {effectLabel}
              </span>
            )}
          </div>
        </div>

        {presentation.status === 'UNAVAILABLE' && (
          <p className="text-sm text-ca-text-muted italic">{t('sections.transit.unavailableFor', { domain: label })}</p>
        )}
        {presentation.statement ? (presentation.status === 'UNAVAILABLE' ? (
          <div role="group" aria-label={t('sections.transit.providedContext')} className="border-t border-ca-border pt-2 text-ca-text-muted italic">
            <p className="text-xs font-semibold">{t('sections.transit.providedContext')}</p>
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{presentation.statement}</p>
          </div>
        ) : (
          <p className="text-sm text-ca-text leading-relaxed break-words whitespace-pre-wrap">{presentation.statement}</p>
        )) : presentation.status !== 'UNAVAILABLE' ? (
          <p className="text-sm text-ca-text-muted italic leading-relaxed">
            {t(presentation.missingStatementKey, { domain: label })}
          </p>
        ) : null}
      </div>
    </section>
  );
};

export const TransitTimingSection: React.FC<TransitTimingSectionProps> = ({ transit }) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-4 sm:p-6 space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('sections.transit.title')}</h2>
            <p className="text-xs text-ca-text-muted">
              {t('sections.transit.description')}
            </p>
          </div>
        </div>
      </div>

      {/* Domain Transit Blocks: Career and Wealth */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DomainTransitBlock
          label={enumLabel(tEnum, 'analysisDomain', 'CAREER')}
          transit={transit.career}
          icon={<Briefcase className="w-4 h-4 text-ca-primary" aria-hidden="true" />}
        />
        <DomainTransitBlock
          label={enumLabel(tEnum, 'analysisDomain', 'WEALTH')}
          transit={transit.wealth}
          icon={<Coins className="w-4 h-4 text-emerald-400" aria-hidden="true" />}
        />
      </div>

      {/* Methodological Context Callout */}
      <div className="flex items-start gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-3.5 rounded-xl border border-ca-border/60">
        <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          {t('sections.transit.methodology')}
        </p>
      </div>
    </div>
  );
};
