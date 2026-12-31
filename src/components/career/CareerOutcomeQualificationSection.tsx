import { careerDateFormat } from '../../product/analysis/careerPresentation/careerDateFormat';
import React from 'react';
import type { ProductCareerOutcomeAnalysis } from '../../product/analysis/productAnalysisTypes';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerExperienceDisplayMode } from '../../product/analysis/careerExperienceViewModel';
import { careerNarrativeText } from './careerFormat';

export interface CareerOutcomeQualificationSectionProps {
  readonly outcomeQualification: ProductCareerOutcomeAnalysis;
  readonly displayMode?: CareerExperienceDisplayMode;
  readonly displayTimeZone?: string;
}

function timingLabel(timing: ProductCareerOutcomeAnalysis['candidateOutcomes'][number]['timing'], untimedLabel: string, locale: string, displayTimeZone: string): string {
  return timing.type === 'DASHA_PERIOD_WINDOW' && timing.start && timing.end
    ? `${careerDateFormat(timing.start, locale, displayTimeZone)} — ${careerDateFormat(timing.end, locale, displayTimeZone)}`
    : untimedLabel;
}

export const CareerOutcomeQualificationSection: React.FC<CareerOutcomeQualificationSectionProps> = ({
  outcomeQualification,
  displayMode = 'FINDINGS',
  displayTimeZone = 'UTC'
}) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  const headingId = `career-outcome-qualification-heading-${displayMode.toLowerCase()}`;
  const statement = careerNarrativeText(outcomeQualification.statement, i18n.language);
  return (
  <section
    aria-labelledby={headingId}
    className="bg-ca-surface/70 border border-ca-border rounded-2xl p-5 space-y-4"
  >
    <div className="flex items-center justify-between gap-3">
      <h2 id={headingId} className="text-sm font-semibold text-ca-text">
        {t('ui.outcomes.title')}
      </h2>
      <span className="rounded-md border border-ca-border bg-ca-surface-raised/60 px-2 py-1 text-xs text-ca-text-muted">
        {careerStatusLabel(tEnum, 'careerOutcomeStatus', outcomeQualification.status)}
      </span>
    </div>

    {statement && <p className="text-sm text-ca-text-muted">{statement}</p>}

    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-ca-text">{t('ui.outcomes.candidates')}</h3>
      {outcomeQualification.candidateOutcomes.length === 0 ? (
        <p className="text-xs text-ca-text-muted">
          {t('ui.outcomes.noCandidate')}
        </p>
      ) : (
        <ul aria-label={t('ui.outcomes.candidatesAria')} className="space-y-3">
          {outcomeQualification.candidateOutcomes.map(candidate => (
            <li key={candidate.candidateId} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-ca-text">{careerStatusLabel(tEnum, 'careerOutcomeType', candidate.outcomeType)}</h4>
                <span className="text-xs text-ca-text-muted">{careerStatusLabel(tEnum, 'careerOutcomeQualification', candidate.qualification)}</span>
              </div>
              <p className="text-xs text-ca-text-muted">
                {t('ui.outcomes.candidateOnly')} · {t('ui.outcomes.noGuarantee')} · {timingLabel(candidate.timing, t('ui.outcomes.untimed'), i18n.language, displayTimeZone)}
              </p>
              <dl className="grid gap-1 text-xs text-ca-text-muted sm:grid-cols-2">
                <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.outcomes.d10Qualification')}: </dt><dd className="inline">{careerStatusLabel(tEnum, 'careerOutcomeD10Qualification', candidate.executionConditions.d10Qualification)}</dd></div>
                <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.outcomes.professionAnalysis')}: </dt><dd className="inline">{careerStatusLabel(tEnum, 'careerOutcomeProfessionAnalysis', candidate.executionConditions.professionAnalysisStatus)}</dd></div>
                {technical
                  ? <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.outcomes.practicalExecution')}: </dt><dd className="inline">{careerStatusLabel(tEnum, 'careerPathwayAssessment', candidate.executionConditions.practicalExecution)}</dd></div>
                  : null}
                {technical && <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.outcomes.counterSeverity')}: </dt><dd className="inline">{careerStatusLabel(tEnum, 'careerCounterIndicationSeverity', candidate.counterIndications.severity)}</dd></div>}
              </dl>
              {!technical && <p className="text-xs text-ca-text-muted">{t('ui.outcomes.practicalExecutionNotAssessed')}</p>}
              <p className="text-xs text-ca-text-muted">
                {t('ui.outcomes.practicalChecks')}: {candidate.executionConditions.requiredChecks.map((check) =>
                  careerStatusLabel(tEnum, 'careerRequiredCheck', check)
                ).join(', ')}
              </p>
              {(candidate.counterIndications.severity !== 'NONE' ||
                candidate.counterIndications.evidenceOccurrenceIds.length > 0 ||
                candidate.counterIndications.conflicts.length > 0) && (
                technical
                  ? <ul aria-label={t('ui.outcomes.counterIndications', { id: candidate.candidateId })} className="space-y-1 text-xs text-amber-300">
                    {candidate.counterIndications.conflicts.map((conflict, index) => (
                      <li key={`${conflict.source}-${conflict.evidenceIdentityIds.join('|')}-${index}`}>
                        {t('ui.outcomes.conflictSource')}: {careerStatusLabel(tEnum, 'careerConflictSource', conflict.source)} · {t('ui.outcomes.conflictDirection')}: {careerStatusLabel(tEnum, 'productDirection', conflict.direction)} · {t('ui.outcomes.counterSeverity')}: {careerStatusLabel(tEnum, 'careerCounterIndicationSeverity', conflict.severity)} · {t('ui.outcomes.evidenceIdentityRefs')}: {conflict.evidenceIdentityIds.join(', ') || t('ui.axes.none')}
                      </li>
                    ))}
                  </ul>
                  : <p className="text-xs text-amber-300">
                    {t(`ui.outcomes.counterIndicationNature.${candidate.counterIndications.severity === 'NONE' ? 'PRESENT' : candidate.counterIndications.severity}`, {
                      defaultValue: t('ui.outcomes.counterIndicationNature.FALLBACK')
                    })}
                  </p>
              )}
              {technical && <details open className="border-t border-ca-border pt-2 text-[11px] text-ca-text-muted">
                <summary className="cursor-pointer">{t('ui.outcomes.technicalDetail')}</summary>
                <p className="mt-2">{t('ui.outcomes.evidenceRefs')}: {t('ui.outcomes.promiseEvidence')} [{candidate.supportingEvidence.natalPromiseOccurrenceIds.join(', ') || t('ui.axes.none')}] · {t('ui.outcomes.activationEvidence')} [{candidate.supportingEvidence.activationOccurrenceIds.join(', ') || t('ui.axes.none')}]</p>
                <p>{t('ui.outcomes.candidateReference')}: {candidate.candidateId}</p>
                <p>{t('ui.outcomes.sourceReferences')}: {candidate.sourceEventId} · {candidate.opportunityId} · {candidate.activationId} · {candidate.supportingEvidence.candidateEventEvidenceIds.join(', ') || t('ui.axes.none')}</p>
                <p>{t('ui.outcomes.ruleReferences')}: {candidate.supportingEvidence.ruleIds.join(', ') || t('ui.axes.none')}</p>
                <p>{t('ui.outcomes.counterEvidenceRefs')}: {candidate.counterIndications.evidenceOccurrenceIds.join(', ') || t('ui.axes.none')} · {candidate.counterIndications.conflicts.flatMap(conflict => conflict.evidenceIdentityIds).join(', ') || t('ui.axes.none')}</p>
              </details>}
            </li>
          ))}
        </ul>
      )}
    </div>

    <div className="space-y-2 border-t border-ca-border pt-3">
      <h3 className="text-xs font-semibold text-ca-text">{t('ui.outcomes.observed')}</h3>
      {outcomeQualification.observedOutcomes.length === 0 ? (
        <p className="text-xs text-ca-text-muted">
          {t('ui.outcomes.noObserved')}
        </p>
      ) : (
        <ul aria-label={t('ui.outcomes.observedAria')} className="space-y-2">
          {outcomeQualification.observedOutcomes.map(outcome => (
            <li key={outcome.reportId} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3">
              <p className="text-sm font-medium text-ca-text">{careerStatusLabel(tEnum, 'observedOutcomeType', outcome.outcomeType)}</p>
              <p className="text-xs text-ca-text-muted">{outcome.statement}</p>
              <p className="text-xs text-ca-text-muted">
                {careerStatusLabel(tEnum, 'observedOutcomeSource', outcome.source)}{outcome.occurredAt ? ` · ${careerDateFormat(outcome.occurredAt, i18n.language, displayTimeZone)}` : ''}
                {technical ? ` · ${t('ui.outcomes.outcomeReference')}: ${outcome.reportId}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>

    <p className="text-xs text-ca-text-muted">
      {t('ui.outcomes.noSuccessRate')}
    </p>
  </section>
  );
};
