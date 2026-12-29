import { careerDateFormat } from '../../../product/analysis/careerPresentation/careerDateFormat';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import type { CareerExperienceDisplayMode } from '../../../product/analysis/careerExperienceViewModel';

export const CareerEventTimelineNarrative: React.FC<{
  events: CareerPredictiveReportViewModel['events'];
  displayMode?: CareerExperienceDisplayMode;
  displayTimeZone?: string;
}> = ({ events, displayMode = 'FINDINGS', displayTimeZone = 'UTC' }) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  return (
    <section aria-labelledby="career-event-narrative" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="career-event-narrative" className="text-lg font-semibold text-ca-text">{t('ui.predictiveReport.events.title')}</h2>
        <span className="rounded-full border border-ca-border px-2 py-1 text-[11px] text-ca-text-muted">{t('ui.predictiveReport.events.status', { status: careerStatusLabel(tEnum, 'careerEventTimelineStatus', events.status) })}</span>
      </div>

      {events.windows.length > 0 ? (
        <ul className="space-y-2">
          {events.windows.map(window => (
            <li key={window.id} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3">
              <p className="text-sm font-medium text-ca-text">{careerStatusLabel(tEnum, 'careerGenericWindowType', window.type)}</p>
              {(window.start || window.end) && <p className="text-xs text-ca-text-muted">{careerDateFormat(window.start, i18n.language, displayTimeZone, t('ui.predictiveReport.events.startUnavailable'))} – {careerDateFormat(window.end, i18n.language, displayTimeZone, t('ui.predictiveReport.events.endUnavailable'))}</p>}
              <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.events.windowStatement')}</p>
              <details open={technical} className="mt-2 text-xs text-ca-text-muted">
                <summary className="cursor-pointer">{t('ui.predictiveReport.events.qualificationDetails')}</summary>
                <p className="mt-2">{t('ui.predictiveReport.events.windowStatus')}: {t('ui.predictiveReport.events.genericCandidateWindow')} · {t('ui.predictiveReport.events.specificEventInference')}: {t('ui.predictiveReport.events.notMade')} · {careerStatusLabel(tEnum, 'careerWindowQualificationBasis', window.qualificationBasis)}</p>
                {window.limitations.map((limitation, index) => <p key={index}>{limitation}</p>)}
                {technical && <p>{t('ui.predictiveReport.events.windowReference')}: {window.id} · {window.provenance.sourceLayer} · {window.provenance.productAnalysisPath}</p>}
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-ca-border/70 p-3 space-y-1">
          <p className="text-sm font-medium text-ca-text">{t('ui.predictiveReport.events.emptyTitle')}</p>
          <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.events.emptyDescription')}</p>
        </div>
      )}

      {technical && <details open className="text-xs text-ca-text-muted">
        <summary className="cursor-pointer">{t('ui.predictiveReport.events.source')}</summary>
        <p>{events.provenance.sourceLayer} · {events.provenance.productAnalysisPath}</p>
      </details>}
    </section>
  );
};
