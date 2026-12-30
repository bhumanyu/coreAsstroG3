import React from 'react';
import type { DashaPeriodViewModel } from '../../product/analysis/dashaViewModel';
import {
  getRoleBadgeClass,
  getDirectionBadgeClass
} from './dashaFormat';
import { Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface DashaPeriodCardProps {
  readonly period: DashaPeriodViewModel;
}

export const DashaPeriodCard: React.FC<DashaPeriodCardProps> = ({ period }) => {
  const { t } = useTranslation('common');
  const { t: tDasha } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const levelLabel = enumLabel(tEnum, 'dashaLevel', period.level);
  const roleLabel = enumLabel(tEnum, 'productEvidenceRole', period.role);
  const directionLabel = enumLabel(tEnum, 'productDirection', period.direction);
  const activationEffectLabel = enumLabel(tEnum, 'activationEffect', period.effect);
  const effectLabel = activationEffectLabel === period.effect
    ? enumLabel(tEnum, 'productDirection', period.effect)
    : activationEffectLabel;
  const roleClass = getRoleBadgeClass(period.role);
  const directionClass = getDirectionBadgeClass(period.direction);

  const hasDates = Boolean(period.start && period.end);

  return (
    <div className="bg-ca-bg/60 border border-ca-border rounded-xl p-4 space-y-3">
      {/* Top Header: Level & Role */}
      <div className="flex items-center justify-between gap-2 border-b border-ca-border/80 pb-2">
        <span className="text-[11px] font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
          {levelLabel}
        </span>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${roleClass}`}
        >
          {roleLabel}
        </span>
      </div>

      {/* Planet & Direction */}
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-base font-bold text-ca-text font-sans">
          {period.planet || t('noData')}
        </span>
        <div className="flex items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${directionClass}`}
          >
            {directionLabel}
          </span>
          {period.effect && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-code bg-ca-surface-raised/80 text-ca-text-muted border border-ca-border/80">
              {effectLabel}
            </span>
          )}
        </div>
      </div>

      {/* Dates Interval */}
      {hasDates && (
        <div className="flex items-center gap-1.5 text-xs text-ca-text-muted font-mono-code">
          <Calendar className="w-3.5 h-3.5 text-ca-text-muted shrink-0" aria-hidden="true" />
          <span>
            {period.start} → {period.end}
          </span>
        </div>
      )}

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

      {!period.available && (
        <div className="text-[10px] font-mono-code text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded">
          {tDasha('sections.periodCard.partialUnavailable')}
        </div>
      )}
    </div>
  );
};
