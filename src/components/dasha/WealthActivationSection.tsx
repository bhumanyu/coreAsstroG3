import React from 'react';
import type { DashaDomainActivationViewModel } from '../../product/analysis/dashaViewModel';
import { getAvailabilityBadgeClass } from './dashaFormat';
import { DashaPeriodCard } from './DashaPeriodCard';
import { Coins } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthActivationSectionProps {
  readonly activation: DashaDomainActivationViewModel;
}

export const WealthActivationSection: React.FC<WealthActivationSectionProps> = ({ activation }) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const isAvailable = activation.status !== 'UNAVAILABLE';
  const availabilityLabel = enumLabel(tEnum, 'dashaAvailability', activation.status);
  const availabilityClass = getAvailabilityBadgeClass(activation.status);

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Coins className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('sections.wealthActivation.title')}</h2>
            <p className="text-xs text-ca-text-muted">
              {t('sections.wealthActivation.description')}
            </p>
          </div>
        </div>

        <div>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${availabilityClass}`}
          >
            {availabilityLabel}
          </span>
        </div>
      </div>

      {/* Synthesis Statement */}
      {activation.statement && (
        <p className="text-xs text-ca-text-muted leading-relaxed font-sans bg-ca-bg/50 p-4 rounded-xl border border-ca-border/70">
          {activation.statement}
        </p>
      )}

      {/* Domain Specific Dasha Periods */}
      {isAvailable && activation.periods.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {activation.periods.map((period, idx) => (
            <DashaPeriodCard key={`wealth-${period.level}-${period.planet ?? 'p'}-${idx}`} period={period} />
          ))}
        </div>
      ) : !activation.statement ? (
        <div className="p-6 rounded-xl bg-ca-bg/40 border border-ca-border/60 text-center text-xs text-ca-text-muted">
          {t('sections.wealthActivation.unavailable')}
        </div>
      ) : null}
    </div>
  );
};
