import React from 'react';
import type { DashaPeriodViewModel } from '../../product/analysis/dashaViewModel';
import {
  getRoleBadgeClass,
  getDirectionBadgeClass,
  formatDashaDate,
  formatDirection,
  formatRole,
  formatDashaLevel
} from './dashaFormat';
import { Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAstrologyNames } from '../../i18n/useAstrologyNames';
import { enumLabel } from '../../i18n/enumLabels';

export interface DashaPeriodCardProps {
  readonly period: DashaPeriodViewModel;
}

export const DashaPeriodCard: React.FC<DashaPeriodCardProps> = ({ period }) => {
  const { t } = useTranslation('common');
  const { t: tDasha } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const { planetName } = useAstrologyNames();
  const levelLabel = formatDashaLevel(period.level);
  const roleLabel = formatRole(period.role);
  const directionLabel = formatDirection(period.direction);
  const activationEffectLabel = enumLabel(tEnum, 'activationEffect', period.effect);
  const effectLabel = activationEffectLabel === period.effect
    ? formatDirection(period.effect)
    : activationEffectLabel;
  const roleClass = getRoleBadgeClass(period.role);
  const directionClass = getDirectionBadgeClass(period.direction);

  const emphasis = period.level === 'MD' ? 'border-ca-primary/50 bg-ca-surface-raised/60' : 'border-ca-border bg-ca-bg/60';

  return (
    <div className={`min-w-0 border rounded-xl p-3 sm:p-4 space-y-3 ${emphasis}`}>
      {/* Top Header: Level & Role */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ca-border/80 pb-2">
        <span className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
          <span>{levelLabel}</span> · {tDasha(`currentHierarchy.level.${period.level}`)}
        </span>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${roleClass}`}
        >
          <span className="sr-only">{tDasha('currentHierarchy.role')}: </span><span>{roleLabel}</span>
        </span>
      </div>

      {/* Planet & Direction */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className={`${period.level === 'MD' ? 'text-xl' : 'text-base'} font-bold text-ca-text font-sans break-words min-w-0`}>
          {period.planet?.trim() ? planetName(period.planet.trim().toUpperCase()) : t('notAvailable')}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${directionClass}`}
          >
            <span className="sr-only">{tDasha('currentHierarchy.direction')}: </span><span>{directionLabel}</span>
          </span>
          {period.effect && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-code bg-ca-surface-raised/80 text-ca-text-muted border border-ca-border/80">
              <span className="sr-only">{tDasha('currentHierarchy.effect')}: </span><span>{effectLabel}</span>
            </span>
          )}
        </div>
      </div>

      {/* Dates Interval */}
      <div className="flex items-start gap-1.5 text-xs text-ca-text-muted">
        <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <dl className="flex flex-wrap gap-x-4 gap-y-1">
          <div><dt>{tDasha('currentHierarchy.start')}</dt><dd>{formatDashaDate(period.start)}</dd></div>
          <div><dt>{tDasha('currentHierarchy.end')}</dt><dd>{formatDashaDate(period.end)}</dd></div>
        </dl>
      </div>

      {/* Statement */}
      {period.statement && (
        <p className="text-xs text-ca-text-muted leading-relaxed font-sans pt-1">
          {period.statement}
        </p>
      )}

      {/* Deterministic C9 reason line (localized) */}
      {period.reasonText && (
        <p className="text-xs text-ca-text-muted leading-relaxed font-sans italic">
          {period.reasonText}
        </p>
      )}

      <div className="text-xs text-ca-text-muted">
        <span className="font-semibold">{tDasha('currentHierarchy.evidence')}: </span>
        {period.evidenceIds?.length ? <ul className="list-disc pl-5 break-all">{period.evidenceIds.map((id, index) => <li key={`${id}-${index}`}>{id}</li>)}</ul> : <span>{tDasha('currentHierarchy.noEvidence')}</span>}
      </div>

      {!period.available && (
        <div className="text-[10px] font-mono-code text-ca-text-muted bg-ca-bg/60 border border-ca-border px-2 py-1 rounded">
          {tDasha('sections.periodCard.partialUnavailable')}
        </div>
      )}
    </div>
  );
};
