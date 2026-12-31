import { careerDateFormat } from '../../../product/analysis/careerPresentation/careerDateFormat';
import { groupProfessionCandidates } from '../../../product/analysis/careerProfessionPresentation';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerDashaViewModel } from '../../../product/analysis/careerViewModel';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import { CareerOutlookSummary } from './CareerOutlookSummary';
import { CareerPeriodPredictions } from './CareerPeriodPredictions';
import { CareerEventTimelineNarrative } from './CareerEventTimelineNarrative';
import { CareerUncertaintySection } from './CareerUncertaintySection';
import type { CareerExperienceDisplayMode } from '../../../product/analysis/careerExperienceViewModel';
import { CareerTraceReferences } from '../CareerTraceReferences';
import { careerNarrativeText } from '../careerFormat';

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
  hierarchyAssessment?: CareerDashaViewModel['hierarchyAssessment'];
  displayMode?: CareerExperienceDisplayMode;
  displayTimeZone?: string;
}> = ({ report, hierarchyAssessment, showOutlookSummary = true, displayMode = 'FINDINGS', displayTimeZone = 'UTC' }) => {
  const { t, i18n } = useTranslation('career');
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
          <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.asOf', { asOf: careerDateFormat(report.asOf, i18n.language, displayTimeZone) })}</p>
        </header>
        <section aria-labelledby="career-predictive-technical-title" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-4">
          <h3 id="career-predictive-technical-title" className="text-lg font-semibold text-ca-text">{t('ui.predictiveReport.technicalTitle')}</h3>
          <dl className="space-y-3 text-xs text-ca-text-muted">
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.outlook.confidenceSource')} · {t('ui.predictiveReport.outlook.outlookSource')}</dt>
              <dd><CareerTraceReferences label={t('presentation.trace')} ids={[report.outlook.confidenceProvenance.sourceLayer, report.outlook.confidenceProvenance.productAnalysisPath, report.outlook.provenance.sourceLayer, report.outlook.provenance.productAnalysisPath]} /></dd>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.outlook.promiseSource')}</dt>
              <dd><CareerTraceReferences label={t('presentation.trace')} ids={[report.promise.provenance.sourceLayer, report.promise.provenance.productAnalysisPath]} /></dd>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.professionProvenance')}</dt>
              <dd><CareerTraceReferences label={t('presentation.trace')} ids={[report.development.provenance.sourceLayer, report.development.provenance.productAnalysisPath]} /></dd>
              <ul className="mt-1 space-y-1">
                {report.development.professionFamilies.map(candidate => (
                  <li key={candidate.candidateId}>
                    {careerStatusLabel(tEnum, 'professionFamily', candidate.family)}
                    <CareerTraceReferences label={t('ui.outcomes.candidateReference')} ids={[candidate.candidateId]} />
                    <CareerTraceReferences label={t('ui.predictiveReport.rule')} ids={[candidate.ruleId]} />
                    <CareerTraceReferences label={t('presentation.trace')} ids={[candidate.provenance.sourceLayer, candidate.provenance.productAnalysisPath]} />
                  </li>
                ))}
              </ul>
            </div>
            {report.development.pathwayProvenance && (
              <div>
                <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.pathwayVerdict')}</dt>
                <dd>{careerStatusLabel(tEnum, 'careerPathwayVerdict', report.development.pathwayVerdict)}
                  <CareerTraceReferences label={t('presentation.trace')} ids={[report.development.pathwayProvenance.sourceLayer, report.development.pathwayProvenance.productAnalysisPath]} />
                </dd>
              </div>
            )}
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.periods.source')}</dt>
              <dd><CareerTraceReferences label={t('presentation.trace')} ids={[report.periods.provenance.sourceLayer, report.periods.provenance.productAnalysisPath]} /></dd>
              <ul className="mt-1 space-y-1">
                {report.periods.items.map(period => (
                  <li key={period.id}>
                    <CareerTraceReferences label={t('ui.predictiveReport.periods.periodReference')} ids={[period.id]} />
                    <CareerTraceReferences label={t('ui.predictiveReport.periods.evidenceReferences')} ids={period.evidenceIds} />
                    <CareerTraceReferences label={t('presentation.trace')} ids={[period.provenance.sourceLayer, period.provenance.productAnalysisPath]} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.events.source')}</dt>
              <dd><CareerTraceReferences label={t('presentation.trace')} ids={[report.events.provenance.sourceLayer, report.events.provenance.productAnalysisPath]} /></dd>
              <ul className="mt-1 space-y-1">
                {report.events.windows.map(window => (
                  <li key={window.id}>
                    <CareerTraceReferences label={t('ui.predictiveReport.events.windowReference')} ids={[window.id]} />
                    <CareerTraceReferences label={t('presentation.trace')} ids={[window.provenance.sourceLayer, window.provenance.productAnalysisPath]} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.uncertainty.provenance')}</dt>
              <dd><CareerTraceReferences label={t('presentation.trace')} ids={[report.factors.provenance.sourceLayer, report.factors.provenance.productAnalysisPath]} /></dd>
              <ul className="mt-1 space-y-1">
                {[...report.factors.supporting, ...report.factors.challenging].map(factor => (
                  <li key={factor.id}>
                    <CareerTraceReferences label={t('ui.predictiveReport.uncertainty.occurrence')} ids={[factor.id]} />
                    {factor.ruleId && <CareerTraceReferences label={t('ui.predictiveReport.uncertainty.rule')} ids={[factor.ruleId]} />}
                    <CareerTraceReferences label={t('presentation.trace')} ids={[factor.provenance.sourceLayer, factor.provenance.productAnalysisPath]} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <dt className="font-semibold text-ca-text">{t('ui.predictiveReport.uncertainty.remaining')}</dt>
              <dd><CareerTraceReferences label={t('presentation.trace')} ids={[report.limitations.provenance.sourceLayer, report.limitations.provenance.productAnalysisPath]} /></dd>
              <ul className="mt-1 space-y-1">
                {report.limitations.items.map((item, index) => (
                  <li key={`${item.messageKey}-${index}`}><CareerTraceReferences label={t('presentation.trace')} ids={[item.provenance.sourceLayer, item.provenance.productAnalysisPath]} /></li>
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
        <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.asOf', { asOf: careerDateFormat(report.asOf, i18n.language, displayTimeZone) })}</p>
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
            {groupProfessionCandidates(report.development.professionFamilies).map(group => (
              <li key={group.key} className="rounded-lg border border-ca-border/70 p-3">
                <p className="font-medium text-ca-text">{careerStatusLabel(tEnum, 'professionFamily', group.family)}</p>
                <p className="text-xs text-ca-text-muted">{t('ui.predictiveReport.qualification')}: {[...new Set(group.members.map(candidate => candidate.d10Status))].sort().map(status => careerStatusLabel(tEnum, 'careerOutcomeD10Qualification', status)).join(' · ')}</p>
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
                {t('ui.predictiveReport.pathwayStatus')}: {careerStatusLabel(tEnum, 'careerPathwayStatus', report.development.pathwayStatus)}.{careerNarrativeText(report.development.pathwayStatement, i18n.language) ? ` ${careerNarrativeText(report.development.pathwayStatement, i18n.language)}` : ` ${t('ui.predictiveReport.pathwayStatementFallback')}`}
              </p>
            )}
          </div>
        )}
      </section>

      <CareerPeriodPredictions hierarchyAssessment={hierarchyAssessment} periods={report.periods} asOf={report.asOf} displayMode={displayMode} displayTimeZone={displayTimeZone} />
      <CareerEventTimelineNarrative events={report.events} displayMode={displayMode} displayTimeZone={displayTimeZone} />
      <CareerUncertaintySection factors={report.factors} limitations={report.limitations} displayMode={displayMode} />
      <details className="rounded-xl border border-ca-border/70 p-3 text-xs text-ca-text-muted">
        <summary className="cursor-pointer font-medium text-ca-text">{t('ui.predictiveReport.aboutExplanations')}</summary>
        <p className="mt-2">{t('ui.predictiveReport.explanationDisclaimer')}</p>
      </details>
    </section>
  );
};
