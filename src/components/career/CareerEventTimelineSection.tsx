import { careerDateFormat } from '../../product/analysis/careerPresentation/careerDateFormat';
import { careerTimingReasonCodes } from '../../product/analysis/careerInsightsViewModel';
import React from 'react';
import type { ProductCareerEventTimeline } from '../../product/analysis/productAnalysisTypes';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerExperienceDisplayMode } from '../../product/analysis/careerExperienceViewModel';
import { careerNarrativeText, careerNarrativeOriginalText, resolveCareerNarrative } from './careerFormat';
import type { CareerNarrativeResolution } from './careerFormat';
import { CareerNarrativeOriginalText } from './CareerNarrativeOriginalText';

export interface CareerEventTimelineSectionProps {
  readonly eventTimeline: ProductCareerEventTimeline;
  readonly diagnostics?: readonly string[];
  readonly displayMode?: CareerExperienceDisplayMode;
  readonly displayTimeZone?: string;
}

function formatTiming(timing: ProductCareerEventTimeline['genericWindows'][number]['timing'], untimedLabel: string, locale: string, displayTimeZone: string): string {
  return timing.type === 'DASHA_PERIOD_WINDOW' && timing.start && timing.end
    ? `${careerDateFormat(timing.start, locale, displayTimeZone)} — ${careerDateFormat(timing.end, locale, displayTimeZone)}`
    : untimedLabel;
}

export const CareerEventTimelineSection: React.FC<CareerEventTimelineSectionProps> = ({
  eventTimeline,
  diagnostics = eventTimeline.diagnostics,
  displayMode = 'FINDINGS',
  displayTimeZone = 'UTC'
}) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  const headingId = `career-event-timeline-heading-${displayMode.toLowerCase()}`;
  const statement = careerNarrativeText(eventTimeline.statement, i18n.language);
  const statementOriginal = careerNarrativeOriginalText(eventTimeline.statement, i18n.language);
  // Locale-unavailable items collapse to the same localized fallback, so
  // dedupe on the rendered text (plus the preserved source in TECHNICAL).
  const narrativeItems = (items: readonly string[]): Exclude<CareerNarrativeResolution, { kind: 'absent' }>[] => {
    const seen = new Set<string>();
    return items
      .map(item => resolveCareerNarrative(item, i18n.language))
      .filter((item): item is Exclude<CareerNarrativeResolution, { kind: 'absent' }> => item.kind !== 'absent')
      .filter(item => {
        const key = item.kind === 'available'
          ? item.text
          : `${item.fallbackText}${technical ? `|${item.sourceText}` : ''}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  };
  return (
  <section
    aria-labelledby={headingId}
    className="bg-ca-surface/70 border border-ca-border rounded-2xl p-5 space-y-4"
  >
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id={headingId} className="text-sm font-semibold text-ca-text">
        {t('ui.timeline.title')}
      </h2>
      <span className="rounded-md border border-ca-border bg-ca-surface-raised/60 px-2 py-1 text-xs text-ca-text-muted">
        {careerStatusLabel(tEnum, 'careerEventTimelineStatus', eventTimeline.status)}
      </span>
    </div>

    {statement && <p className="text-sm text-ca-text-muted">{statement}</p>}
    {technical && statementOriginal && <CareerNarrativeOriginalText text={statementOriginal} />}
    <p className="text-xs text-amber-300">
      {t('ui.timeline.disclaimer')}
    </p>

    {eventTimeline.eventCandidates.length > 0 && (
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-ca-text">{t('ui.timeline.eventCandidates')}</h3>
        <ul aria-label={t('ui.timeline.eventCandidatesAria')} className="space-y-3">
          {eventTimeline.eventCandidates.map(candidate => (
            <li key={candidate.candidateId} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-ca-text">{careerStatusLabel(tEnum, 'careerEventType', candidate.eventType)}</h4>
                <span className="text-xs text-ca-text-muted">{t('ui.timeline.candidateNoGuarantee')}</span>
              </div>
              <p className="text-xs text-ca-text-muted">{formatTiming(candidate.timing, t('ui.timeline.untimed'), i18n.language, displayTimeZone)}</p>
              {technical && <p className="text-xs text-ca-text-muted">
                {t('ui.timeline.evidenceOccurrences')}: {candidate.evidenceOccurrenceIds.join(', ') || t('ui.timeline.none')} · {t('ui.timeline.rootIdentities')}: {candidate.rootIdentityKeys.join(', ') || t('ui.timeline.none')}
              </p>}
              {technical && <p className="text-xs text-ca-text-muted">{t('ui.timeline.rules')}: {candidate.ruleIds.join(', ') || t('ui.timeline.none')}</p>}
              {technical && candidate.counterEvidenceOccurrenceIds.length > 0 && (
                <p className="text-xs text-amber-300">{t('ui.timeline.counterEvidence')}: {candidate.counterEvidenceOccurrenceIds.join(', ')}</p>
              )}
              <ul className="list-disc pl-4 text-xs text-ca-text-muted">
                {narrativeItems(candidate.limitations).map((item, index) => (
                  <li key={index}>
                    {item.kind === 'available' ? item.text : item.fallbackText}
                    {technical && item.kind === 'locale-unavailable' && (
                      <CareerNarrativeOriginalText text={item.sourceText} className="mt-1 text-[11px] text-ca-text-muted" />
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    )}

    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-ca-text">{t('ui.timeline.genericWindows')}</h3>
      {eventTimeline.status === 'PARTIAL' && eventTimeline.genericWindows.length > 0 && <p className="text-xs text-ca-text-muted">{t('ui.timeline.partialWindows')}</p>}
      {careerTimingReasonCodes(diagnostics).map(code => <p key={code} className="text-xs text-ca-text-muted">{t(`ui.timeline.reasons.${code}`)}</p>)}
      {eventTimeline.genericWindows.length === 0 ? (
        <p className="text-xs text-ca-text-muted">
          {t('ui.timeline.noGeneric')}
        </p>
      ) : (
        <ul aria-label={t('ui.timeline.genericWindowsAria')} className="space-y-3">
          {eventTimeline.genericWindows.map(window => (
            <li key={window.windowId} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-ca-text">{careerStatusLabel(tEnum, 'careerGenericWindowType', window.genericType)}</h4>
                <span className="text-xs text-ca-text-muted">{t('ui.timeline.genericCandidateOnly')}</span>
              </div>
              <p className="text-xs text-ca-text-muted">{formatTiming(window.timing, t('ui.timeline.untimed'), i18n.language, displayTimeZone)}</p>
              <p className="text-xs text-ca-text-muted">
                {t('ui.timeline.qualification')}: {careerStatusLabel(tEnum, 'careerWindowQualificationBasis', window.qualificationBasis)}
              </p>
              {technical && <p className="text-xs text-ca-text-muted">
                {t('ui.timeline.conditions')}: {window.conditions.join(', ').replaceAll('_', ' ')}
              </p>}
              {technical && window.counterEvidenceOccurrenceIds.length > 0 && (
                <p className="text-xs text-amber-300">
                  {t('ui.timeline.counterOccurrences')}: {window.counterEvidenceOccurrenceIds.join(', ')}
                </p>
              )}
              <p className="text-xs text-ca-text-muted">
                {t('ui.timeline.noInference')}
              </p>
              {technical && <details open className="border-t border-ca-border pt-2 text-[11px] text-ca-text-muted">
                <summary className="cursor-pointer">{t('ui.timeline.technicalDetail')}</summary>
                <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                  <div><dt className="inline font-semibold">{t('ui.timeline.windowReference')}: </dt><dd className="inline">{window.windowId}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.opportunity')}: </dt><dd className="inline">{window.opportunityId ?? t('ui.timeline.notApplicable')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.activation')}: </dt><dd className="inline">{window.activationId}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.semanticIdentities')}: </dt><dd className="inline">{window.evidence.semanticIdentityIds.join(', ') || t('ui.timeline.none')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.occurrences')}: </dt><dd className="inline">{window.evidence.occurrenceIds.join(', ') || t('ui.timeline.none')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.natalRoots')}: </dt><dd className="inline">{window.evidence.rootIdentityKeys.join(', ') || t('ui.timeline.none')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.timeline.rules')}: </dt><dd className="inline">{window.evidence.ruleIds.join(', ') || t('ui.timeline.none')}</dd></div>
                </dl>
              </details>}
              <ul aria-label={technical
                ? t('ui.timeline.limitations', { id: window.windowId })
                : t('ui.timeline.limitationsAria')} className="list-disc pl-4 text-xs text-ca-text-muted">
                {narrativeItems(window.limitations).map((item, index) => (
                  <li key={index}>
                    {item.kind === 'available' ? item.text : item.fallbackText}
                    {technical && item.kind === 'locale-unavailable' && (
                      <CareerNarrativeOriginalText text={item.sourceText} className="mt-1 text-[11px] text-ca-text-muted" />
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>

    {technical && <div className="space-y-2 border-t border-ca-border pt-3">
      <h3 className="text-xs font-semibold text-ca-text">{t('ui.timeline.taxonomy')}</h3>
      <p className="text-xs text-ca-text-muted">
        {t('ui.timeline.taxonomyDescription')}
      </p>
      <ul aria-label={t('ui.timeline.taxonomyAria')} className="space-y-2">
        {eventTimeline.taxonomy.map(item => (
          <li key={item.eventType} className="rounded-md border border-ca-border p-2 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-ca-text">{careerStatusLabel(tEnum, 'careerEventType', item.eventType)}</span>
              <span className="text-xs text-amber-300">{t('ui.timeline.disabled', { status: careerStatusLabel(tEnum, 'careerEventValidationStatus', item.validationStatus) })}</span>
            </div>
            <p className="text-xs text-ca-text-muted">{item.validationGap}</p>
            <p className="text-xs text-ca-text-muted">
              {t('ui.timeline.required')}: {item.requiredEvidence.join(', ').replaceAll('_', ' ')}
            </p>
          </li>
        ))}
      </ul>
    </div>}

    <div className="space-y-1 border-t border-ca-border pt-3">
      <h3 className="text-xs font-semibold text-ca-text">{t('ui.timeline.observed')}</h3>
      {eventTimeline.observedOutcomeReportIds.length === 0 ? (
        <p className="text-xs text-ca-text-muted">{t('ui.timeline.noOutcomeReferences')}</p>
      ) : (
        <p className="text-xs text-ca-text-muted">
          {technical
            ? `${t('ui.timeline.outcomeReferences', { count: eventTimeline.observedOutcomeReportIds.length })}: ${eventTimeline.observedOutcomeReportIds.join(', ')}. ${t('ui.timeline.separateCandidates')}`
            : t('ui.timeline.outcomeReferencesSummary')}
        </p>
      )}
    </div>

    {technical && diagnostics.length > 0 && (
      <ul aria-label={t('ui.timeline.diagnostics')} className="list-disc pl-4 text-xs text-ca-text-muted">
        {diagnostics.map(item => <li key={item}>{item}</li>)}
      </ul>
    )}
  </section>
  );
};
