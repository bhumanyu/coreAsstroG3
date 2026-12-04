import React from 'react';
import { PageHeading } from '../layout/PageHeading';
import type { WealthHeroViewModel } from '../../product/analysis/wealthViewModel';
import { Compass, Moon, Sun, Star, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthHeroProps {
  readonly hero: WealthHeroViewModel;
}

export const WealthHero: React.FC<WealthHeroProps> = ({ hero }) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const ascendant = hero.ascendantSign || t('ui.hero.unavailable');
  const moon = hero.moonSign || t('ui.hero.unavailable');
  const sun = hero.sunSign || t('ui.hero.unavailable');
  const nakshatra = hero.moonNakshatra || t('ui.hero.unavailable');
  const warnings = hero.warnings || [];

  return (
    <div className="space-y-4">
      <PageHeading
        eyebrow={t('ui.hero.eyebrow')}
        title={t('ui.hero.title')}
        description={t('ui.hero.description')}
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ca-primary/10 border border-ca-primary/20 text-ca-primary text-xs font-mono-code">
            <ShieldCheck className="w-3.5 h-3.5 text-ca-primary" aria-hidden="true" />
            <span>{enumLabel(tEnum, 'productConfidence', hero.confidence)}</span>
          </div>
          {warnings.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono-code">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>
                {t(warnings.length === 1 ? 'ui.hero.notices' : 'ui.hero.noticePlural', { count: warnings.length })}
              </span>
            </div>
          )}
        </div>
      </PageHeading>

      {/* Astrological Chart Context Chips */}
      <div
        aria-label={t('ui.hero.chartPositions')}
        className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 pb-2"
      >
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-ca-surface/60 border border-ca-border text-xs text-ca-text-muted light:bg-ca-surface light:border-ca-border light:text-ca-text-muted">
          <Compass className="w-4 h-4 text-ca-primary shrink-0" aria-hidden="true" />
          <div className="truncate">
            <span className="text-ca-text-muted light:text-ca-text-muted block text-[10px] uppercase font-mono-code">{t('ui.hero.ascendant')}</span>
            <span className="font-semibold text-ca-text light:text-ca-text">{ascendant}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-ca-surface/60 border border-ca-border text-xs text-ca-text-muted light:bg-ca-surface light:border-ca-border light:text-ca-text-muted">
          <Moon className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
          <div className="truncate">
            <span className="text-ca-text-muted light:text-ca-text-muted block text-[10px] uppercase font-mono-code">{t('ui.hero.moonSign')}</span>
            <span className="font-semibold text-ca-text light:text-ca-text">{moon}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-ca-surface/60 border border-ca-border text-xs text-ca-text-muted light:bg-ca-surface light:border-ca-border light:text-ca-text-muted">
          <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <div className="truncate">
            <span className="text-ca-text-muted light:text-ca-text-muted block text-[10px] uppercase font-mono-code">{t('ui.hero.sunSign')}</span>
            <span className="font-semibold text-ca-text light:text-ca-text">{sun}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-ca-surface/60 border border-ca-border text-xs text-ca-text-muted light:bg-ca-surface light:border-ca-border light:text-ca-text-muted">
          <Star className="w-4 h-4 text-purple-400 shrink-0" aria-hidden="true" />
          <div className="truncate">
            <span className="text-ca-text-muted light:text-ca-text-muted block text-[10px] uppercase font-mono-code">{t('ui.hero.nakshatra')}</span>
            <span className="font-semibold text-ca-text light:text-ca-text">{nakshatra}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
