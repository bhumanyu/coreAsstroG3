import { wealthNarrativeText, wealthNarrativeFallback } from './wealthFormat';
import { useAstrologyNames } from '../../i18n/useAstrologyNames';
import { careerDateFormat } from '../../product/analysis/careerPresentation/careerDateFormat';
import React from 'react';
import type {
  WealthDashaViewModel,
  WealthDashaPeriodViewModel
} from '../../product/analysis/wealthViewModel';
import {
  getDirectionBadgeClass,
  getEvidenceRoleBadgeClass
} from './wealthFormat';
import { Clock, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthDashaSectionProps {
  readonly dasha: WealthDashaViewModel;
}

const PeriodCard: React.FC<{ period: WealthDashaPeriodViewModel }> = ({ period }) => {
  const { t, i18n } = useTranslation('wealth');
  const { planetName } = useAstrologyNames();
  const { t: tEnum } = useTranslation('enums');
  const roleLabel = enumLabel(tEnum, 'productEvidenceRole', period.role);
  const directionLabel = enumLabel(tEnum, 'productDirection', period.direction);
  const effectLabel = enumLabel(tEnum, 'activationEffect', period.effect);
  const directionClass = getDirectionBadgeClass(period.direction);
  const roleClass = getEvidenceRoleBadgeClass(period.role);

  return (
    <div className="bg-ca-bg/60 border border-ca-border rounded-xl p-4 space-y-3 light:bg-ca-surface ">
      <div className="flex items-center justify-between gap-2 border-b border-ca-border/80 pb-2 light:border-ca-border">
        <span className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-ca-text-muted ">
          {enumLabel(tEnum, 'dashaLevel', period.level)}
        </span>
        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${roleClass}`}>
          {roleLabel}
        </span>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-base font-bold text-ca-text font-sans">
          {period.planet ? planetName(period.planet.toUpperCase()) : t('ui.dasha.unknownPlanet')}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${directionClass}`}>
            {directionLabel}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono-code bg-ca-surface-raised/80 text-ca-text-muted border border-ca-border/80 light:bg-ca-surface-raised light:border-ca-border ">
            {effectLabel}
          </span>
        </div>
      </div>

      {(period.start || period.end) && <p className="text-xs text-ca-text-muted break-words">
        {careerDateFormat(period.start, i18n.language, 'UTC', t('ui.dasha.unavailable'))} — {careerDateFormat(period.end, i18n.language, 'UTC', t('ui.dasha.unavailable'))}
      </p>}
      {period.statement && (
        <p className="text-xs text-ca-text-muted leading-relaxed font-sans pt-1">
          {wealthNarrativeText(period.statement, i18n.language) ?? t(wealthNarrativeFallback(period.statement))}
        </p>
      )}
    </div>
  );
};

export const WealthDashaSection: React.FC<WealthDashaSectionProps> = ({ dasha }) => {
  const { t, i18n } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const isAvailable = ['AVAILABLE', 'PARTIAL', 'CONDITIONAL'].includes(dasha.status);
  const badgeLabel = enumLabel(tEnum, 'productAvailability', dasha.status);
  const badgeClass = 'bg-ca-surface-raised/60 border-ca-border text-ca-text-muted';

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4 light:bg-ca-surface/80 ">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text ">{t('ui.dasha.title')}</h2>
            <p className="text-xs text-ca-text-muted ">{t('ui.dasha.description')}</p>
          </div>
        </div>

        <div>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${badgeClass}`}
          >
            {badgeLabel}
          </span>
        </div>
      </div>

      {isAvailable && dasha.periods.length > 0 ? (
        <div className="space-y-3">
          {dasha.currentActivation && (
            <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
              {wealthNarrativeText(dasha.currentActivation, i18n.language) ?? t(wealthNarrativeFallback(dasha.currentActivation))}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {dasha.periods.map((period, idx) => (
              <PeriodCard key={`${period.level}-${period.planet || 'unknown'}-${idx}`} period={period} />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-4 rounded-xl border border-ca-border/60 light:bg-ca-surface light:border-ca-border">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            {t('ui.dasha.unavailableMessage')}
          </span>
        </div>
      )}
    </div>
  );
};
