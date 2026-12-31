import React from 'react';
import { AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CareerTransitViewModel } from '../../product/analysis/careerViewModel';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import { careerStatusLabel, hasCareerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import { careerNarrativeText } from './careerFormat';

export interface CareerTransitSectionProps { readonly transit: CareerTransitViewModel; }

const KNOWN_AVAILABILITY: ReadonlySet<string> = new Set(['AVAILABLE', 'PARTIAL', 'CONDITIONAL', 'UNAVAILABLE']);

export const CareerTransitSection: React.FC<CareerTransitSectionProps> = ({ transit }) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const copy = resolveUserFacingCopy(i18n.language);
  const knownStatus = KNOWN_AVAILABILITY.has(transit.status);
  const isUnavailable = transit.status === 'UNAVAILABLE';
  // Effect is an independent badge: it renders whenever an assessment exists
  // (AVAILABLE/PARTIAL/CONDITIONAL) and is suppressed for UNAVAILABLE or
  // unknown runtime statuses, mirroring the UI-05D transit pattern.
  const showEffect = knownStatus && !isUnavailable;
  const availabilityLabel = knownStatus
    ? careerStatusLabel(tEnum, 'productAvailability', transit.status)
    : t('insights.valueUnavailable');
  const effectLabel = hasCareerStatusLabel('transitEffect', transit.effect)
    ? careerStatusLabel(tEnum, 'transitEffect', transit.effect)
    : t('insights.valueUnavailable');
  const statement = careerNarrativeText(transit.statement, i18n.language);
  return (
    <section aria-labelledby="career-transit-title" className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div>
          <h2 id="career-transit-title" className="text-base font-semibold text-ca-text">{t('ui.transit.title')}</h2>
          <p className="text-xs text-ca-text-muted">{t('ui.transit.description')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            aria-label={t('ui.transit.availabilityLabel', { value: availabilityLabel })}
            className="px-3 py-1 rounded-lg text-xs font-semibold border border-ca-border/80 text-ca-text-muted"
          >
            {availabilityLabel}
          </span>
          {showEffect && (
            <span
              aria-label={t('ui.transit.effectLabel', { value: effectLabel })}
              className="px-3 py-1 rounded-lg text-xs font-semibold border border-ca-primary/40 bg-ca-primary/10 text-ca-text"
            >
              {effectLabel}
            </span>
          )}
        </div>
      </div>
      {statement ? (
        isUnavailable ? (
          <div role="group" aria-label={t('ui.transit.providedContext')} className="rounded-xl border border-ca-border/60 bg-ca-bg/40 p-4 text-ca-text-muted italic space-y-1">
            <p className="text-xs font-semibold not-italic">{t('ui.transit.providedContext')}</p>
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{statement}</p>
          </div>
        ) : (
          <p className="text-sm text-ca-text-muted leading-relaxed break-words whitespace-pre-wrap">{statement}</p>
        )
      ) : isUnavailable ? (
        <div className="flex items-center gap-2 text-sm text-ca-text-muted bg-ca-bg/40 p-4 rounded-xl border border-ca-border/60"><AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" /><span>{copy.notAssessedExplanation}</span></div>
      ) : (
        <p className="text-sm text-ca-text-muted leading-relaxed">{copy.genericExplanation}</p>
      )}
    </section>
  );
};
