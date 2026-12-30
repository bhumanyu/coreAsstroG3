import React from 'react';
import type { DashaPeriodViewModel } from '../../product/analysis/dashaViewModel';
import type { ProductAvailability } from '../../product/analysis/productAnalysisTypes';
import { DashaPeriodCard } from './DashaPeriodCard';
import { getAvailabilityBadgeClass, formatDashaLevel } from './dashaFormat';
import { Clock, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface CurrentDashaHierarchyProps {
  readonly hierarchy: readonly DashaPeriodViewModel[];
  readonly availability?: ProductAvailability;
}

export const CurrentDashaHierarchy: React.FC<CurrentDashaHierarchyProps> = ({
  hierarchy,
  availability = 'AVAILABLE'
}) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const isAvailable = availability !== 'UNAVAILABLE';
  const levels = ['MD', 'AD', 'PD'] as const;
  const renderLevel = (level: typeof levels[number]) => {
    const period = hierarchy.find(item => item.level === level);
    return period ? <DashaPeriodCard period={period} /> : <div className="border border-dashed border-ca-border rounded-xl p-3 text-ca-text-muted text-xs"><p className="font-semibold">{formatDashaLevel(level)}</p><p>{t('currentHierarchy.missingLevel')}</p></div>;
  };
  const availabilityLabel = enumLabel(tEnum, 'dashaAvailability', availability);
  const availabilityClass = getAvailabilityBadgeClass(availability);

  return (
    <div
      role="region"
      aria-label={t('sections.hierarchy.title')}
      data-testid="current-dasha-hierarchy"
      className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('sections.hierarchy.title')}</h2>
            <p className="text-xs text-ca-text-muted">
              {t('sections.hierarchy.description')}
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

      {/* Period Cards Grid */}
      {isAvailable && hierarchy.length > 0 ? (
        <div className="space-y-3" role="group" aria-label={formatDashaLevel('MD')} data-testid="dasha-level-MD">
          {renderLevel('MD')}
          <div className="ml-2 sm:ml-5 pl-2 sm:pl-4 border-l-2 border-ca-border space-y-3" role="group" aria-label={formatDashaLevel('AD')} data-testid="dasha-level-AD">
            {renderLevel('AD')}
            <div className="ml-2 sm:ml-5 pl-2 sm:pl-4 border-l border-ca-border" role="group" aria-label={formatDashaLevel('PD')} data-testid="dasha-level-PD">
              {renderLevel('PD')}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-xl bg-ca-bg/40 border border-ca-border/60 text-center text-xs text-ca-text-muted">
          {t('sections.hierarchy.empty')}
        </div>
      )}

      {/* Semantic Hierarchy Notice */}
      <div className="flex items-start gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-3 rounded-xl border border-ca-border/60">
        <Info className="w-4 h-4 text-ca-primary shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-ca-text-muted">{t('sections.hierarchy.distinction')}</strong> {t('sections.hierarchy.distinctionText')}
        </p>
      </div>
    </div>
  );
};
