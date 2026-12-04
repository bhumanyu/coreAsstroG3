import React from 'react';
import { useTranslation } from 'react-i18next';
import { MajorLifePeriodsSection as MajorLifePeriodsSectionType } from '../../types';
import { EmptyState } from './EmptyState';
import { PartialStateNotice } from './PartialStateNotice';
import { formatPlanetName, formatLifeThemeLabel } from './reportUtils';
import { Calendar, Compass } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

interface MajorLifePeriodsSectionProps {
  readonly section: MajorLifePeriodsSectionType;
}

export const MajorLifePeriodsSection: React.FC<MajorLifePeriodsSectionProps> = ({ section }) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  if (section.status === 'UNAVAILABLE' || !section.periods || section.periods.length === 0) {
    return <EmptyState title={t('fullNatal.components.majorLifePeriods.unavailableTitle')} message={t('fullNatal.components.majorLifePeriods.unavailableMessage')} />;
  }

  return (
    <div className="space-y-4">
      {section.status === 'PARTIAL' && <PartialStateNotice message={t('fullNatal.components.partial.majorLifePeriods')} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {section.periods.map((period) => (
          <div key={`${period.planet}-${period.start}-${period.end}`} className="bg-ca-bg/70 border border-ca-border/90 rounded-xl p-4 space-y-3 hover:border-ca-border transition-colors">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-ca-border">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-ca-primary" />
                <span className="font-bold text-sm text-ca-text font-serif-astro">
                  {t('fullNatal.components.majorLifePeriods.period', { planet: formatPlanetName(period.planet) })}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono-code bg-ca-primary/10 text-ca-primary border border-ca-primary/20">
                {t('fullNatal.components.majorLifePeriods.confidence', { value: enumLabel(tEnum, 'productConfidence', period.confidence) })}
              </span>
            </div>

            {/* Timeline Dates */}
            <div className="bg-ca-surface/60 p-2.5 rounded-lg border border-ca-border/80 font-mono-code text-xs flex justify-between text-ca-text-muted">
              <span>{t('fullNatal.components.majorLifePeriods.start')} <strong className="text-ca-primary">{period.start}</strong></span>
              <span>{t('fullNatal.components.majorLifePeriods.end')} <strong className="text-ca-primary">{period.end}</strong></span>
            </div>

            {/* Focus Houses */}
            {period.primaryFocusHouses && period.primaryFocusHouses.length > 0 && (
              <div className="text-xs space-y-1">
                <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">
                  {t('fullNatal.components.majorLifePeriods.primaryFocusHouses')}
                </span>
                <div className="flex flex-wrap gap-1.5 font-mono-code text-xs">
                  {period.primaryFocusHouses.map((h) => (
                    <span key={h} className="px-2 py-0.5 bg-purple-500/10 text-purple-300 border border-purple-500/20 rounded font-semibold">
                      {t('fullNatal.components.majorLifePeriods.house', { number: h })}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Key Themes ONLY IF non-empty */}
            {period.keyThemes && period.keyThemes.length > 0 && (
              <div className="text-xs space-y-1 pt-1 border-t border-ca-border/60">
                <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">
                  {t('fullNatal.components.majorLifePeriods.keyThemes')}
                </span>
                <div className="flex flex-wrap gap-1.5 font-mono-code text-xs">
                  {period.keyThemes.map((t) => (
                    <span key={t} className="px-2 py-0.5 bg-ca-primary/10 text-ca-primary border border-ca-primary/20 rounded">
                      {formatLifeThemeLabel(t)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
