import React from 'react';
import type { ProductCareerOutcomeAnalysis } from '../../product/analysis/productAnalysisTypes';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';
import type { CareerExperienceDisplayMode } from '../../product/analysis/careerExperienceViewModel';

export interface CareerOutcomeQualificationSectionProps {
  readonly outcomeQualification: ProductCareerOutcomeAnalysis;
  readonly displayMode?: CareerExperienceDisplayMode;
}

function timingLabel(timing: ProductCareerOutcomeAnalysis['candidateOutcomes'][number]['timing'], untimedLabel: string): string {
  return timing.type === 'DASHA_PERIOD_WINDOW' && timing.start && timing.end
    ? `${timing.start} — ${timing.end}`
    : untimedLabel;
}

export const CareerOutcomeQualificationSection: React.FC<CareerOutcomeQualificationSectionProps> = ({
  outcomeQualification,
  displayMode = 'FINDINGS'
}) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  const headingId = `career-outcome-qualification-heading-${displayMode.toLowerCase()}`;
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
        {enumLabel(tEnum, 'careerOutcomeStatus', outcomeQualification.status)}
      </span>
    </div>

    <p className="text-sm text-ca-text-muted">{outcomeQualification.statement}</p>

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
                <h4 className="text-sm font-medium text-ca-text">{enumLabel(tEnum, 'careerOutcomeType', candidate.outcomeType)}</h4>
                <span className="text-xs text-ca-text-muted">{enumLabel(tEnum, 'careerOutcomeQualification', candidate.qualification)}</span>
              </div>
              <p className="text-xs text-ca-text-muted">
                {t('ui.outcomes.candidateOnly')} · {t('ui.outcomes.noGuarantee')} · {timingLabel(candidate.timing, t('ui.outcomes.untimed'))}
              </p>
              <dl className="grid gap-1 text-xs text-ca-text-muted sm:grid-cols-2">
                <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.outcomes.d10Qualification')}: </dt><dd className="inline">{enumLabel(tEnum, 'careerOutcomeD10Qualification', candidate.executionConditions.d10Qualification)}</dd></div>
                <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.outcomes.professionAnalysis')}: </dt><dd className="inline">{enumLabel(tEnum, 'careerOutcomeProfessionAnalysis', candidate.executionConditions.professionAnalysisStatus)}</dd></div>
                <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.outcomes.practicalExecution')}: </dt><dd className="inline">{enumLabel(tEnum, 'careerPathwayAssessment', candidate.executionConditions.practicalExecution)}</dd></div>
                <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.outcomes.counterSeverity')}: </dt><dd className="inline">{enumLabel(tEnum, 'careerCounterIndicationSeverity', candidate.counterIndications.severity)}</dd></div>
              </dl>
              <p className="text-xs text-ca-text-muted">
                {t('ui.outcomes.practicalChecks')}: {candidate.executionConditions.requiredChecks.map((check) =>
                  enumLabel(tEnum, 'careerRequiredCheck', check)
                ).join(', ')}
              </p>
              {candidate.counterIndications.conflicts.length > 0 && (
                <ul aria-label={technical
                  ? t('ui.outcomes.counterIndications', { id: candidate.candidateId })
                  : t('ui.outcomes.counterIndicationsAria')} className="space-y-1 text-xs text-amber-300">
                  {candidate.counterIndications.conflicts.map((conflict, index) => (
                    <li key={`${conflict.source}-${conflict.evidenceIdentityIds.join('|')}-${index}`}>
                      {enumLabel(tEnum, 'careerConflictSource', conflict.source)}: {enumLabel(tEnum, 'productDirection', conflict.direction)} ({enumLabel(tEnum, 'careerCounterIndicationSeverity', conflict.severity)})
                    </li>
                  ))}
                </ul>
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
              <p className="text-sm font-medium text-ca-text">{enumLabel(tEnum, 'observedOutcomeType', outcome.outcomeType)}</p>
              <p className="text-xs text-ca-text-muted">{outcome.statement}</p>
              <p className="text-xs text-ca-text-muted">
                {enumLabel(tEnum, 'observedOutcomeSource', outcome.source)}{outcome.occurredAt ? ` · ${outcome.occurredAt}` : ''}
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
