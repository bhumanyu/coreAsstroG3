import React from 'react';
import type { WealthDimensionItemViewModel } from '../../product/analysis/wealthViewModel';
import { getConclusionStatusBadgeClass } from './wealthFormat';
import { Landmark, TrendingUp, Sparkles, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthDimensionCardProps {
  readonly dimension: WealthDimensionItemViewModel;
}

const DIMENSION_ICONS: Record<string, React.ReactNode> = {
  ACCUMULATION: <Landmark className="w-4 h-4 text-emerald-400" aria-hidden="true" />,
  GAINS: <TrendingUp className="w-4 h-4 text-teal-400" aria-hidden="true" />,
  FORTUNE: <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />,
  SPECULATION: <Flame className="w-4 h-4 text-purple-400" aria-hidden="true" />
};

export const WealthDimensionCard: React.FC<WealthDimensionCardProps> = ({ dimension }) => {
  const { t } = useTranslation('enums');
  const formattedStatus = enumLabel(t, 'wealthDimensionStatus', dimension.status);
  const statusBadgeClass = getConclusionStatusBadgeClass(dimension.status);
  const icon = DIMENSION_ICONS[dimension.id] ?? (
    <Landmark className="w-4 h-4 text-ca-text-muted" aria-hidden="true" />
  );

  return (
    <div className="bg-ca-bg/60 border border-ca-border rounded-xl p-4 space-y-3 flex flex-col justify-between light:bg-ca-surface light:border-ca-border">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 border-b border-ca-border/80 pb-2 light:border-ca-border">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-ca-surface border border-ca-border light:bg-ca-surface light:border-ca-border">
              {icon}
            </div>
            <div>
              <span className="text-sm font-bold text-ca-text light:text-ca-text font-sans block">
                {dimension.label}
              </span>
              <span className="text-[11px] font-mono-code text-ca-text-muted light:text-ca-text-muted block">
                {dimension.houseLabel}
              </span>
            </div>
          </div>

          <span
            className={`px-2.5 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wider border ${statusBadgeClass}`}
          >
            {formattedStatus}
          </span>
        </div>

        {dimension.statement ? (
          <p className="text-xs text-ca-text-muted light:text-ca-text-muted leading-relaxed font-sans pt-1">
            {dimension.statement}
          </p>
        ) : (
          <p className="text-xs text-ca-text-muted light:text-ca-text-muted italic font-sans pt-1">
            Dimension analysis pending classical factor evaluation.
          </p>
        )}
      </div>
    </div>
  );
};
