import { getPlanetName } from '../../i18n/astrologyNames';
import { LifeAnalysisNarrative } from './LifeAnalysisNarrative';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, AlertTriangle } from 'lucide-react';
import type { LifeAnalysisTimingViewModel } from '../../product/life-analysis/lifeAnalysisTypes';
import { formatDomainDisplayName } from '../../product/life-analysis/domainPresentationUtils';
import { formatEnum, getEffectBadgeClass } from './lifeAnalysisUx';

interface SharedTimingSectionProps {
  readonly sharedTiming: readonly LifeAnalysisTimingViewModel[];
  readonly onNavigateToDashaTiming?: () => void;
}

export const SharedTimingSection: React.FC<SharedTimingSectionProps> = ({
  sharedTiming,
  onNavigateToDashaTiming
}) => {
  const { t, i18n } = useTranslation('reports');
  if (!sharedTiming || sharedTiming.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="shared-timing-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-ca-primary" aria-hidden="true" />
          <h2 id="shared-timing-heading" className="text-base sm:text-lg font-semibold text-ca-text">
            {t('lifeAnalysis.sharedTimingTitle')}
          </h2>
          <span className="text-xs font-mono-code text-ca-text-muted">
            ({sharedTiming.length})
          </span>
        </div>

        {onNavigateToDashaTiming && (
          <button
            type="button"
            onClick={onNavigateToDashaTiming}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-ca-primary/10 hover:bg-ca-primary/20 text-ca-primary border border-ca-primary/20 transition-colors cursor-pointer"
          >
            <span>{t('lifeAnalysis.viewDasha')}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {sharedTiming.map((timing) => {
          // Stable composite key derived from deterministic source, activation title, and active period
          const stableKey = `${formatEnum(timing.source, i18n.language)}-${timing.level ?? ''}-${timing.planet ?? ''}-${timing.period || 'active'}`;
          const planet = timing.planet ? getPlanetName(timing.planet, i18n.language.startsWith('hi') ? 'hi' : 'en') : undefined;
          const level = timing.level && ['MD','AD','PD','MAHADASHA','ANTARDASHA','PRATYANTARDASHA'].includes(timing.level.toUpperCase()) ? formatEnum(timing.level.toUpperCase(), i18n.language) : undefined;
          const title = timing.source === 'DASHA' ? (level && planet ? t('lifeAnalysis.timing.dashaTitle', { level, planet }) : t('lifeAnalysis.timing.dashaGeneric')) : (planet ? t('lifeAnalysis.timing.transitTitle', { planet }) : t('lifeAnalysis.timing.transitGeneric'));

          return (
            <article
              key={stableKey}
              className={`rounded-2xl border p-5 transition-all ${
                timing.isConflict
                  ? 'bg-amber-950/20 border-amber-500/30'
                  : 'bg-ca-surface/90 border-ca-border'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/60">
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono-code uppercase tracking-wider bg-ca-primary/20 text-ca-primary border border-ca-primary/30">
                    {timing.source}
                  </span>
                  <h3 className="font-semibold text-sm sm:text-base text-ca-text">
                    {title}
                  </h3>
                </div>

                {timing.isConflict && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('lifeAnalysis.divergentEffects')}</span>
                  </div>
                )}
              </div>

              <LifeAnalysisNarrative value={timing.statement} className="mt-3 text-xs sm:text-sm text-ca-text-muted leading-relaxed font-serif-astro" />

              <div className="mt-4 pt-3 border-t border-ca-border/60 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono-code text-ca-text-muted">
                    {t('lifeAnalysis.impactByDomain')}:
                  </span>
                  {timing.domains.map((d) => (
                    <span
                      key={d.domain}
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-medium ${getEffectBadgeClass(
                        d.effect
                      )}`}
                    >
                      <span className="font-semibold">{formatDomainDisplayName(d.domain, i18n.language)}:</span>
                      <span>{formatEnum(d.effect, i18n.language)}</span>
                    </span>
                  ))}
                </div>

                <span className="text-[10px] font-mono-code text-ca-text-muted">
                  {t('lifeAnalysis.linkedEvidence', { count: timing.evidenceCount })}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
