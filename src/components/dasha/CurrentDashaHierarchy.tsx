import React from 'react';
import type { DashaPeriodViewModel } from '../../product/analysis/dashaViewModel';
import type { ProductAvailability } from '../../product/analysis/productAnalysisTypes';
import { DashaPeriodCard } from './DashaPeriodCard';
import { getAvailabilityBadgeClass } from './dashaFormat';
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
  const { t: tEnum } = useTranslation('enums');
  const isAvailable = availability !== 'UNAVAILABLE';
  const availabilityLabel = enumLabel(tEnum, 'dashaAvailability', availability);
  const availabilityClass = getAvailabilityBadgeClass(availability);

  return (
    <div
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
            <h2 className="text-base font-semibold text-ca-text">Current Dasha Hierarchy</h2>
            <p className="text-xs text-ca-text-muted">
              Planetary period sequence from primary Mahadasha ruler down to active Pratyantardasha refinement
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {hierarchy.map((period, idx) => (
            <DashaPeriodCard key={`${period.level}-${period.planet ?? 'unknown'}-${idx}`} period={period} />
          ))}
        </div>
      ) : (
        <div className="p-6 rounded-xl bg-ca-bg/40 border border-ca-border/60 text-center text-xs text-ca-text-muted">
          No active dasha periods available for current chart date.
        </div>
      )}

      {/* Semantic Hierarchy Notice */}
      <div className="flex items-start gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-3 rounded-xl border border-ca-border/60">
        <Info className="w-4 h-4 text-ca-primary shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-ca-text-muted">Hierarchical Distinction:</strong> Mahadasha establishes primary baseline promise, Antardasha serves as active manifestation modifier, and Pratyantardasha operates as granular operational refinement. Evidential role and direction are independent dimensions.
        </p>
      </div>
    </div>
  );
};
