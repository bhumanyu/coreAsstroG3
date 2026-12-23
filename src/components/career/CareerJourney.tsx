import React from 'react';
import { Compass, CheckCircle2, CircleDashed, CircleMinus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  CareerExperienceJourneyStep,
  CareerExperienceSectionId
} from '../../product/analysis/careerExperienceViewModel';

export interface CareerJourneyProps {
  readonly steps: readonly CareerExperienceJourneyStep[];
  readonly onNavigate: (stepId: CareerExperienceSectionId) => void;
}

export const CareerJourney: React.FC<CareerJourneyProps> = ({ steps, onNavigate }) => {
  const { t } = useTranslation('career');
  const stateLabel: Record<CareerExperienceJourneyStep['navigationIndicator'], string> = {
    AVAILABLE: t('ui.journey.available'),
    PARTIAL: t('ui.journey.partial'),
    UNAVAILABLE: t('ui.journey.unavailable'),
    ABSENT: t('ui.journey.absent'),
    ASSESSED: t('ui.journey.assessed'),
    NOT_ASSESSED: t('ui.journey.notAssessed'),
    EXECUTED_NO_CANDIDATES: t('ui.journey.executedNoCandidates'),
    QUALIFICATION_BLOCKED: t('ui.journey.qualificationBlocked')
  };
  return (
  <nav aria-label={t('ui.journey.aria')} className="rounded-2xl border border-ca-border bg-ca-surface/70 p-4 sm:p-5 space-y-3">
    <div className="flex items-center gap-2">
      <Compass className="h-4 w-4 text-ca-primary" aria-hidden="true" />
      <h2 className="text-sm font-semibold text-ca-text">{t('ui.journey.title')}</h2>
      <span className="text-xs text-ca-text-muted">{t('ui.journey.scope')}</span>
    </div>
    <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {steps.map((step, index) => (
        <li key={step.id}>
          <a
            href={`#${step.id}`}
            data-navigation-indicator={step.navigationIndicator}
            onClick={event => {
              event.preventDefault();
              onNavigate(step.id);
            }}
            className="group flex h-full min-h-16 items-start gap-2 rounded-xl border border-ca-border bg-ca-bg/50 p-3 text-left transition-colors hover:border-ca-primary/60 hover:bg-ca-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
          >
            <span className="mt-0.5 shrink-0 text-ca-text-muted" aria-hidden="true">
              {step.navigationIndicator === 'AVAILABLE'
                ? <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                : step.navigationIndicator === 'ASSESSED'
                  ? <CircleMinus className="h-4 w-4" />
                  : <CircleDashed className="h-4 w-4 text-amber-300" />}
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-medium text-ca-text">{index + 1}. {t(step.titleKey)}</span>
              <span className="mt-1 block text-[11px] leading-relaxed text-ca-text-muted">{t(step.descriptionKey)}</span>
              <span className="mt-1 block text-[10px] uppercase tracking-wide text-ca-text-muted">{stateLabel[step.navigationIndicator]}</span>
            </span>
          </a>
        </li>
      ))}
    </ol>
  </nav>
  );
};
