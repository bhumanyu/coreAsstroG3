import React from 'react';
import type { ProductCareerEventTimeline } from '../../product/analysis/productAnalysisTypes';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface CareerEventTimelineSectionProps {
  readonly eventTimeline: ProductCareerEventTimeline;
  readonly diagnostics?: readonly string[];
}

function formatTiming(timing: ProductCareerEventTimeline['genericWindows'][number]['timing'], untimedLabel: string): string {
  return timing.type === 'DASHA_PERIOD_WINDOW' && timing.start && timing.end
    ? `${timing.start} — ${timing.end}`
    : untimedLabel;
}

export const CareerEventTimelineSection: React.FC<CareerEventTimelineSectionProps> = ({ eventTimeline, diagnostics = eventTimeline.diagnostics }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  return (
  <section
    aria-labelledby="career-event-timeline-heading"
    className="bg-ca-surface/70 border border-ca-border rounded-2xl p-5 space-y-4"
  >
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id="career-event-timeline-heading" className="text-sm font-semibold text-ca-text">
        {t('ui.timeline.title')}
      </h2>
      <span className="rounded-md border border-ca-border bg-ca-surface-raised/60 px-2 py-1 text-xs text-ca-text-muted">
        {enumLabel(tEnum, 'careerEventTimelineStatus', eventTimeline.status)}
      </span>
    </div>

    <p className="text-sm text-ca-text-muted">{eventTimeline.statement}</p>
    <p className="text-xs text-amber-300">
      {t('ui.timeline.disclaimer', { defaultValue: 'These are generic, source-linked timing windows—not predictions of a promotion, job change, business launch, interruption, or other specific event.' })}
    </p>

    {eventTimeline.eventCandidates.length > 0 && (
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ca-text">{t('ui.timeline.eventCandidates')}</h3>
        <ul aria-label={t('ui.timeline.eventCandidatesAria')} className="space-y-3">
          {eventTimeline.eventCandidates.map(candidate => (
            <li key={candidate.candidateId} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-ca-text">{enumLabel(tEnum, 'careerEventType', candidate.eventType)}</h4>
                <span className="text-xs text-ca-text-muted">{t('ui.timeline.candidateNoGuarantee')}</span>
              </div>
              <p className="text-xs text-ca-text-muted">{formatTiming(candidate.timing, t('ui.timeline.untimed'))}</p>
              <p className="text-xs text-ca-text-muted">
                {t('ui.timeline.evidenceOccurrences')}: {candidate.evidenceOccurrenceIds.join(', ') || t('ui.timeline.none')} · {t('ui.timeline.rootIdentities')}: {candidate.rootIdentityKeys.join(', ') || t('ui.timeline.none')}
              </p>
              <p className="text-xs text-ca-text-muted">{t('ui.timeline.rules')}: {candidate.ruleIds.join(', ') || t('ui.timeline.none')}</p>
              {candidate.counterEvidenceOccurrenceIds.length > 0 && (
                <p className="text-xs text-amber-300">{t('ui.timeline.counterEvidence')}: {candidate.counterEvidenceOccurrenceIds.join(', ')}</p>
              )}
              <ul className="list-disc pl-4 text-xs text-ca-text-muted">
                {candidate.limitations.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    )}

    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-ca-text">{t('ui.timeline.genericWindows')}</h3>
      {eventTimeline.genericWindows.length === 0 ? (
        <p className="text-xs text-ca-text-muted">
          {t('ui.timeline.noGeneric')}
        </p>
      ) : (
        <ul aria-label={t('ui.timeline.genericWindowsAria')} className="space-y-3">
          {eventTimeline.genericWindows.map(window => (
            <li key={window.windowId} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-ca-text">{enumLabel(tEnum, 'careerGenericWindowType', window.genericType)}</h4>
                <span className="text-xs text-ca-text-muted">{t('ui.timeline.genericCandidateOnly', { defaultValue: 'Generic timing candidate · no specific event inferred' })}</span>
              </div>
              <p className="text-xs text-ca-text-muted">{formatTiming(window.timing, t('ui.timeline.untimed'))}</p>
              <p className="text-xs text-ca-text-muted">
                {t('ui.timeline.qualification')}: {enumLabel(tEnum, 'careerWindowQualificationBasis', window.qualificationBasis)}
              </p>
              <p className="text-xs text-ca-text-muted">
                {t('ui.timeline.conditions')}: {window.conditions.join(', ').replaceAll('_', ' ')}
              </p>
              {window.counterEvidenceOccurrenceIds.length > 0 && (
                <p className="text-xs text-amber-300">
                  {t('ui.timeline.counterOccurrences')}: {window.counterEvidenceOccurrenceIds.join(', ')}
                </p>
              )}
              <p className="text-xs text-ca-text-muted">
                {t('ui.timeline.noInference', { defaultValue: 'The source supports a generic window only. No event-specific inference is made.' })}
              </p>
              <details className="border-t border-ca-border pt-2 text-[11px] text-ca-text-muted">
                <summary className="cursor-pointer">{t('ui.timeline.technicalDetail', { defaultValue: 'Technical linkage and provenance' })}</summary>
                <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                  <div><dt className="inline font-semibold">{t('ui.timeline.opportunity')}: </dt><dd className="inline">{window.opportunityId ?? t('ui.timeline.notApplicable')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.activation')}: </dt><dd className="inline">{window.activationId}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.semanticIdentities')}: </dt><dd className="inline">{window.evidence.semanticIdentityIds.join(', ') || t('ui.timeline.none')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.occurrences')}: </dt><dd className="inline">{window.evidence.occurrenceIds.join(', ') || t('ui.timeline.none')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.natalRoots')}: </dt><dd className="inline">{window.evidence.rootIdentityKeys.join(', ') || t('ui.timeline.none')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.rules')}: </dt><dd className="inline">{window.evidence.ruleIds.join(', ') || t('ui.timeline.none')}</dd></div>
                </dl>
              </details>
              <ul aria-label={t('ui.timeline.limitations', { id: window.windowId })} className="list-disc pl-4 text-xs text-ca-text-muted">
                {window.limitations.map((item, index) => <li key={index}>{item}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>

    <div className="space-y-2 border-t border-ca-border pt-3">
      <h3 className="text-xs font-semibold text-ca-text">{t('ui.timeline.taxonomy')}</h3>
      <p className="text-xs text-ca-text-muted">
        {t('ui.timeline.taxonomyDescription', { defaultValue: 'The event-specific categories below remain disabled until their individual evidence contracts are validated. A generic Dasha window cannot enable them.' })}
      </p>
      <ul aria-label={t('ui.timeline.taxonomyAria')} className="space-y-2">
        {eventTimeline.taxonomy.map(item => (
          <li key={item.eventType} className="rounded-md border border-ca-border p-2 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-ca-text">{enumLabel(tEnum, 'careerEventType', item.eventType)}</span>
              <span className="text-xs text-amber-300">{t('ui.timeline.disabled', { status: enumLabel(tEnum, 'careerEventValidationStatus', item.validationStatus) })}</span>
            </div>
            <p className="text-xs text-ca-text-muted">{item.validationGap}</p>
            <p className="text-xs text-ca-text-muted">
              {t('ui.timeline.required')}: {item.requiredEvidence.join(', ').replaceAll('_', ' ')}
            </p>
          </li>
        ))}
      </ul>
    </div>

    <div className="space-y-1 border-t border-ca-border pt-3">
      <h3 className="text-xs font-semibold text-ca-text">{t('ui.timeline.observed')}</h3>
      {eventTimeline.observedOutcomeReportIds.length === 0 ? (
        <p className="text-xs text-ca-text-muted">{t('ui.timeline.noOutcomeReferences')}</p>
      ) : (
        <p className="text-xs text-ca-text-muted">
          {t('ui.timeline.outcomeReferences', { count: eventTimeline.observedOutcomeReportIds.length })}: {eventTimeline.observedOutcomeReportIds.join(', ')}. {t('ui.timeline.separateCandidates')}
        </p>
      )}
    </div>

    {diagnostics.length > 0 && (
      <ul aria-label={t('ui.timeline.diagnostics')} className="list-disc pl-4 text-xs text-ca-text-muted">
        {diagnostics.map(item => <li key={item}>{item}</li>)}
      </ul>
    )}
  </section>
  );
};
