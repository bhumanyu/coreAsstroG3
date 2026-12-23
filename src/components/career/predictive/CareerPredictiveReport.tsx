import React from 'react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../../i18n/enumLabels';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import { CareerOutlookSummary } from './CareerOutlookSummary';
import { CareerPeriodPredictions } from './CareerPeriodPredictions';
import { CareerEventTimelineNarrative } from './CareerEventTimelineNarrative';
import { CareerUncertaintySection } from './CareerUncertaintySection';
import type { CareerExperienceDisplayMode } from '../../../product/analysis/careerExperienceViewModel';

function professionStatusCopy(
  t: (key: string) => string,
  status: string
): string {
  switch (status) {
    case 'AVAILABLE': return t('ui.predictiveReport.professionStatus.AVAILABLE');
    case 'PARTIAL': return t('ui.predictiveReport.professionStatus.PARTIAL');
    case 'INSUFFICIENT_DATA': return t('ui.predictiveReport.professionStatus.INSUFFICIENT_DATA');
    case 'UNAVAILABLE': return t('ui.predictiveReport.professionStatus.UNAVAILABLE');
    default: return t('ui.predictiveReport.professionStatus.UNKNOWN');
  }
}

export const CareerPredictiveReport: React.FC<{
  report: CareerPredictiveReportViewModel;
  showOutlookSummary?: boolean;
  displayMode?: CareerExperienceDisplayMode;
}> = ({ report, showOutlookSummary = true, displayMode = 'FINDINGS' }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const noPathwayCandidates = report.development.pathwayVerdict === 'NO_MODE_CANDIDATE';
  const technical = displayMode === 'TECHNICAL';
  const sectionId = technical ? 'career-predictive-report-technical' : 'career-predictive-report';

  if (technical) {
    const provenance = (value: CareerPredictiveReportViewModel['outlook']['provenance']) =>
      `${value.sourceLayer} · ${value.productAnalysisPath}`;
    return (
      <section id={sectionId} tabIndex={-1} aria-label={t('ui.predictiveReport.aria')} className="scroll-mt-6 space-y-4">
        <header className="space-y-1">
          <p className="text-xs uppercase tracking-[0.18em] text-ca-primary">{t('ui.predictiveReport.eyebrow')}</p>
          <h2 className="text-2xl font-bold text-ca-text">{t('ui.predictiveReport.title')}</h2>
          <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.asOf', { asOf: report.asOf })}</p>
        </header>
        <section aria-labelledby="career-predictive-technical-title" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-4">
          <h3 id="career-predictive-technical-title" className="text-lg font-semibold text-ca-text">{t('ui.predictiveReport.technicalTitle')}</h3>
          <dl className="space-y-3 text-xs text-ca-text-muted">
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.outlook.confidenceSource')} · {t('ui.predictiveReport.outlook.outlookSource')}</dt>
              <dd>{provenance(report.outlook.confidenceProvenance)} · {provenance(report.outlook.provenance)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.outlook.promiseSource')}</dt>
              <dd>{provenance(report.promise.provenance)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.professionProvenance')}</dt>
              <dd>{provenance(report.development.provenance)}</dd>
              <ul className="mt-1 space-y-1">
                {report.development.professionFamilies.map(candidate => (
                  <li key={candidate.candidateId}>
                    {candidate.family} · {t('ui.outcomes.candidateReference')}: {candidate.candidateId} · {t('ui.predictiveReport.rule')}: {candidate.ruleId} · {provenance(candidate.provenance)}
                  </li>
                ))}
              </ul>
            </div>
            {report.development.pathwayProvenance && (
              <div>
                <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.pathwayVerdict')}</dt>
                <dd>{report.development.pathwayVerdict} · {provenance(report.development.pathwayProvenance)}</dd>
              </div>
            )}
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.periods.source')}</dt>
              <dd>{provenance(report.periods.provenance)}</dd>
              <ul className="mt-1 space-y-1">
                {report.periods.items.map(period => (
                  <li key={period.id}>
                    {t('ui.predictiveReport.periods.periodReference')}: {period.id} · {t('ui.predictiveReport.periods.evidenceReferences')}: {period.evidenceIds.join(', ') || t('ui.axes.none')} · {provenance(period.provenance)}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.events.source')}</dt>
              <dd>{provenance(report.events.provenance)}</dd>
              <ul className="mt-1 space-y-1">
                {report.events.windows.map(window => (
                  <li key={window.id}>
                    {t('ui.predictiveReport.events.windowReference')}: {window.id} · {provenance(window.provenance)}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.uncertainty.provenance')}</dt>
              <dd>{provenance(report.factors.provenance)}</dd>
              <ul className="mt-1 space-y-1">
                {[...report.factors.supporting, ...report.factors.challenging].map(factor => (
                  <li key={factor.id}>
                    {t('ui.predictiveReport.uncertainty.occurrence')}: {factor.id}{factor.ruleId ? ` · ${t('ui.predictiveReport.uncertainty.rule')}: ${factor.ruleId}` : ''} · {provenance(factor.provenance)}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.uncertainty.remaining')}</dt>
              <dd>{provenance(report.limitations.provenance)}</dd>
              <ul className="mt-1 space-y-1">
                {report.limitations.items.map((item, index) => (
                  <li key={`${item.messageKey}-${index}`}>{provenance(item.provenance)}</li>
                ))}
              </ul>
            </div>
          </dl>
        </section>
      </section>
    );
  }

  return (
    <section id={sectionId} tabIndex={-1} aria-label={t('ui.predictiveReport.aria')} className="scroll-mt-6 space-y-4">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-[0.18em] text-ca-primary">{t('ui.predictiveReport.eyebrow')}</p>
        <h2 className="text-2xl font-bold text-ca-text">{t('ui.predictiveReport.title')}</h2>
        <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.asOf', { asOf: report.asOf })}</p>
      </header>

      {showOutlookSummary && (
        <CareerOutlookSummary outlook={report.outlook} promise={report.promise} displayMode={displayMode} />
      )}

      <section aria-labelledby="career-development-summary" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-3">
        <div className="space-y-1">
          <h3 id="career-development-summary" className="text-lg font-semibold text-ca-text">{t('ui.predictiveReport.professionalDirections')}</h3>
          <p className="text-sm text-ca-text-muted">{professionStatusCopy(t, report.development.professionStatus)}</p>
        </div>

        {report.development.professionFamilies.length > 0 ? (
          <ul className="space-y-2">
            {report.development.professionFamilies.map(candidate => (
              <li key={candidate.candidateId} className="rounded-lg border border-ca-border/70 p-3">
                <p className="font-medium text-ca-text">{candidate.family}</p>
                <p className="text-xs text-ca-text-muted">{t('ui.predictiveReport.qualification')}: {enumLabel(tEnum, 'careerOutcomeD10Qualification', candidate.d10Status)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-ca-border/70 p-3 text-sm text-ca-text-muted">
            {t('ui.predictiveReport.noProfessionFamily')}
          </p>
        )}

        {report.development.pathwayStatus && (
          <div className="border-t border-ca-border pt-3 space-y-2">
            <h3 className="text-sm font-semibold text-ca-text">{t('ui.predictiveReport.pathways')}</h3>
            {noPathwayCandidates ? (
              <p className="text-sm text-ca-text-muted">
                {t('ui.predictiveReport.noPathwayCandidates')}
              </p>
            ) : (
              <p className="text-sm text-ca-text-muted">
                {t('ui.predictiveReport.pathwayStatus')}: {enumLabel(tEnum, 'careerPathwayStatus', report.development.pathwayStatus)}. {report.development.pathwayStatement ?? t('ui.predictiveReport.pathwayStatementFallback')}
              </p>
            )}
            <details className="text-xs text-ca-text-muted">
              <summary className="cursor-pointer">{t('ui.predictiveReport.pathwayVerdict')}</summary>
              <p className="mt-2">{t('ui.predictiveReport.verdict')}: {report.development.pathwayVerdict
                ? enumLabel(tEnum, 'careerPathwayVerdict', report.development.pathwayVerdict)
                : t('ui.predictiveReport.notSupplied')}</p>
            </details>
          </div>
        )}
      </section>

      <CareerPeriodPredictions periods={report.periods} asOf={report.asOf} displayMode={displayMode} />
      <CareerEventTimelineNarrative events={report.events} displayMode={displayMode} />
      <CareerUncertaintySection factors={report.factors} limitations={report.limitations} displayMode={displayMode} />
      <details className="rounded-xl border border-ca-border/70 p-3 text-xs text-ca-text-muted">
        <summary className="cursor-pointer font-medium text-ca-text">{t('ui.predictiveReport.aboutExplanations')}</summary>
        <p className="mt-2">{t('ui.predictiveReport.explanationDisclaimer')}</p>
      </details>
    </section>
  );
};
