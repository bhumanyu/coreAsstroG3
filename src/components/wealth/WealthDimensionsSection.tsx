import React from 'react';
import { useTranslation } from 'react-i18next';
import type { WealthDimensionsViewModel } from '../../product/analysis/wealthViewModel';
import { WealthDimensionCard } from './WealthDimensionCard';
import { PieChart } from 'lucide-react';

export interface WealthDimensionsSectionProps {
  readonly dimensions: WealthDimensionsViewModel;
}

export const WealthDimensionsSection: React.FC<WealthDimensionsSectionProps> = ({
  dimensions
}) => {
  const { t } = useTranslation('wealth');
  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4 light:bg-ca-surface/80 light:border-ca-border">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <PieChart className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text light:text-ca-text">{t('indicators.title')}</h2>
            <p className="text-xs text-ca-text-muted light:text-ca-text-muted">
              {t('disclaimers.chartIndications')}
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted light:bg-ca-surface-raised light:border-ca-border light:text-ca-text-muted">
          {t('indicators.count')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {dimensions.items.map((dim) => (
          <WealthDimensionCard key={dim.id} dimension={dim} />
        ))}
      </div>
    </div>
  );
};
