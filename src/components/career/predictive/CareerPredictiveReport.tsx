import React from 'react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../../i18n/enumLabels';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import { CareerOutlookSummary } from './CareerOutlookSummary';
import { CareerPeriodPredictions } from './CareerPeriodPredictions';
import { CareerEventTimelineNarrative } from './CareerEventTimelineNarrative';
import { CareerUncertaintySection } from './CareerUncertaintySection';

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
}> = ({ report, showOutlookSummary = true }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const noPathwayCandidates = report.development.pathwayVerdict === 'NO_MODE_CANDIDATE';

  return (
    <section id="career-predictive-report" tabIndex={-1} aria-label={t('ui.predictiveReport.aria')} className="scroll-mt-6 space-y-4">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-[0.18em] text-ca-primary">{t('ui.predictiveReport.eyebrow')}</p>
        <h2 className="text-2xl font-bold text-ca-text">{t('ui.predictiveReport.title')}</h2>
        <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.asOf', { asOf: report.asOf })}</p>
      </header>

      {showOutlookSummary && (
        <CareerOutlookSummary outlook={report.outlook} promise={report.promise} />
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
                <details className="mt-2 text-xs text-ca-text-muted">
                  <summary className="cursor-pointer">{t('ui.predictiveReport.candidateBasis')}</summary>
                  <p className="mt-2">{candidate.basis} · {t('ui.predictiveReport.rule')} {candidate.ruleId}</p>
                  <p>{candidate.provenance.sourceLayer} · {candidate.provenance.productAnalysisPath}</p>
                </details>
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
              <p>{report.development.pathwayProvenance?.sourceLayer} · {report.development.pathwayProvenance?.productAnalysisPath}</p>
            </details>
          </div>
        )}
        <details className="text-xs text-ca-text-muted">
          <summary className="cursor-pointer">{t('ui.predictiveReport.professionProvenance')}</summary>
          <p className="mt-2">{report.development.provenance.sourceLayer} · {report.development.provenance.productAnalysisPath}</p>
        </details>
      </section>

      <CareerPeriodPredictions periods={report.periods} asOf={report.asOf} />
      <CareerEventTimelineNarrative events={report.events} />
      <CareerUncertaintySection factors={report.factors} limitations={report.limitations} />
      <details className="rounded-xl border border-ca-border/70 p-3 text-xs text-ca-text-muted">
        <summary className="cursor-pointer font-medium text-ca-text">{t('ui.predictiveReport.aboutExplanations')}</summary>
        <p className="mt-2">{t('ui.predictiveReport.explanationDisclaimer')}</p>
      </details>
    </section>
  );
};
