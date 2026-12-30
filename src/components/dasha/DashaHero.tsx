import React from 'react';
import { PageHeading } from '../layout/PageHeading';
import type { DashaHeroViewModel } from '../../product/analysis/dashaViewModel';
import { getAvailabilityBadgeClass, formatDashaDate } from './dashaFormat';
import { Clock, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAstrologyNames } from '../../i18n/useAstrologyNames';
import { dashaWarningKey } from './dashaWarnings';
import { enumLabel } from '../../i18n/enumLabels';

export interface DashaHeroProps {
  readonly hero: DashaHeroViewModel;
}

export const DashaHero: React.FC<DashaHeroProps> = ({ hero }) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const warnings = hero.warnings || [];
  const { planetName } = useAstrologyNames();

  const unavailablePlanet = t('hero.unavailablePlanet');
  const name = (planet: string | null) => planet?.trim() ? planetName(planet.trim().toUpperCase()) : unavailablePlanet;
  const mdPlanet = name(hero.mdPlanet);
  const adPlanet = name(hero.adPlanet);
  const pdPlanet = name(hero.pdPlanet);

  const availabilityLabel = enumLabel(tEnum, 'dashaAvailability', hero.availability);
  const availabilityClass = getAvailabilityBadgeClass(hero.availability);

  return (
    <div className="space-y-4">
      <PageHeading
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        description={t('hero.description')}
      >
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono-code ${availabilityClass}`}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{availabilityLabel}</span>
          </div>

          {warnings.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono-code">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>{t('hero.notices', { count: warnings.length })}</span>
            </div>
          )}
        </div>
      </PageHeading>

      <p className="text-xs text-ca-text-muted" role="note">
        {t('hero.disclaimer')}
      </p>

      {/* Active Periods Overview Card */}
      <div className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ca-border/80 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-ca-primary" aria-hidden="true" />
            <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted">
              {t('hero.activeHierarchyWindow')}
            </span>
          </div>
          <span className="text-xs font-mono-code text-ca-text-muted">
            {t('currentHierarchy.asOf')}: {formatDashaDate(hero.asOf)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-ca-bg/60 border border-ca-border rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted tracking-wider">
              {t('hero.mahadasha')}
            </span>
            <div className="text-base font-bold text-ca-text">{mdPlanet}</div>
          </div>

          <div className="bg-ca-bg/60 border border-ca-border rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted tracking-wider">
              {t('hero.antardasha')}
            </span>
            <div className="text-base font-bold text-ca-text">{adPlanet}</div>
          </div>

          <div className="bg-ca-bg/60 border border-ca-border rounded-xl p-3 space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted tracking-wider">
              {t('hero.pratyantardasha')}
            </span>
            <div className="text-base font-bold text-ca-text">{pdPlanet}</div>
          </div>
        </div>

        {warnings.length > 0 && <ul className="list-disc pl-5 text-xs text-ca-text-muted space-y-1">{warnings.map((warning, index) => <li key={`${warning.code}-${index}`}>{t(dashaWarningKey(warning))}</li>)}</ul>}
        {(warnings.length > 0 || hero.summary) && (
          <details className="text-xs text-ca-text-muted border-t border-ca-border/60 pt-2">
            <summary className="cursor-pointer focus-visible:ring-2 focus-visible:ring-ca-primary">{t('warnings.technicalDetails')}</summary>
            {warnings.length > 0 && <ul className="list-disc pl-5 mt-2 break-words">{warnings.map((warning, index) => <li key={`${warning.code}-${index}`}><code>{warning.code}</code>: {warning.message}</li>)}</ul>}
            {hero.summary && <p className="mt-2">{hero.summary}</p>}
          </details>
        )}
      </div>
    </div>
  );
};
