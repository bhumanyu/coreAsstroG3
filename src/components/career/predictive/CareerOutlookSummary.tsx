import { careerFallback } from '../../../product/analysis/careerPresentation/careerFallback';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel, careerStatusLabelWithFallback } from '../../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import type { CareerExperienceDisplayMode } from '../../../product/analysis/careerExperienceViewModel';

function outlookCopyKey(
  status?: CareerPredictiveReportViewModel['outlook']['finalStatus']
): string {
  return status ?? 'NO_CANONICAL_CONCLUSION';
}

function confidenceLabel(
  tEnum: (key: string) => string,
  tCareer: (key: string) => string,
  confidence: string
): string {
  switch (confidence) {
    case 'LOW': return careerFallback(tEnum, 'enums', 'productConfidence.LOW');
    case 'MEDIUM': return careerFallback(tEnum, 'enums', 'productConfidence.MEDIUM');
    case 'HIGH': return careerFallback(tEnum, 'enums', 'productConfidence.HIGH');
    case 'UNAVAILABLE': return careerFallback(tEnum, 'enums', 'productConfidence.UNAVAILABLE');
    default: return tCareer('ui.predictiveReport.outlook.confidenceUnavailable');
  }
}

export const CareerOutlookSummary: React.FC<{
  outlook: CareerPredictiveReportViewModel['outlook'];
  promise: CareerPredictiveReportViewModel['promise'];
  displayMode?: CareerExperienceDisplayMode;
}> = ({ outlook, promise, displayMode = 'FINDINGS' }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const outlookStatusKey = outlookCopyKey(outlook.finalStatus);
  return (
    <section aria-labelledby="career-predictive-outlook" className="rounded-2xl border border-ca-primary/30 bg-ca-surface p-5 space-y-4">
      <div className="space-y-1">
        <p className="text-xs uppercase tracking-wider text-ca-text-muted">{t('ui.predictiveReport.outlook.title')}</p>
        <h2 id="career-predictive-outlook" className="text-xl font-semibold text-ca-text">{t(`ui.predictiveReport.outlook.headline.${outlookStatusKey}`)}</h2>
        <p className="text-sm leading-relaxed text-ca-text">{t(`ui.predictiveReport.outlook.statement.${outlookStatusKey}`)}</p>
      </div>

      <p className="text-xs text-ca-text-muted">
        {t('ui.predictiveReport.outlook.confidenceAndPromise', {
          confidence: confidenceLabel(tEnum, t, outlook.confidence),
          promise: careerStatusLabelWithFallback(tEnum, 'promiseStrength', 'productDirection', promise.strength)
        })}
      </p>

      {displayMode === 'TECHNICAL' && <details open className="rounded-xl border border-ca-border/70 p-3 text-xs text-ca-text-muted">
        <summary className="cursor-pointer font-medium text-ca-text">{t('ui.predictiveReport.outlook.classification')}</summary>
        <dl className="mt-3 grid gap-2 sm:grid-cols-2">
          {outlook.finalStatus && <div><dt className="font-medium">{t('ui.predictiveReport.outlook.finalStatus')}</dt><dd>{careerStatusLabel(tEnum, 'conclusionStatus', outlook.finalStatus)}</dd></div>}
          {outlook.finalDirection && <div><dt className="font-medium">{t('ui.predictiveReport.outlook.finalDirection')}</dt><dd>{careerStatusLabel(tEnum, 'productDirection', outlook.finalDirection)}</dd></div>}
          {outlook.finalStrength && <div><dt className="font-medium">{t('ui.predictiveReport.outlook.finalStrength')}</dt><dd>{careerStatusLabelWithFallback(tEnum, 'promiseStrength', 'productDirection', outlook.finalStrength)}</dd></div>}
          {outlook.conclusionHeadline && <div><dt className="font-medium">{t('ui.predictiveReport.outlook.conclusionHeadline')}</dt><dd>{outlook.conclusionHeadline}</dd></div>}
          {outlook.conclusionStatement && <div><dt className="font-medium">{t('ui.predictiveReport.outlook.conclusionStatement')}</dt><dd>{outlook.conclusionStatement}</dd></div>}
          <div><dt className="font-medium">{t('ui.predictiveReport.outlook.confidenceSource')}</dt><dd>{outlook.confidenceProvenance.sourceLayer} · {outlook.confidenceProvenance.productAnalysisPath}</dd></div>
          <div><dt className="font-medium">{t('ui.predictiveReport.outlook.outlookSource')}</dt><dd>{outlook.provenance.sourceLayer} · {outlook.provenance.productAnalysisPath}</dd></div>
          <div><dt className="font-medium">{t('ui.predictiveReport.outlook.promiseSource')}</dt><dd>{promise.provenance.sourceLayer} · {promise.provenance.productAnalysisPath}</dd></div>
        </dl>
      </details>}
    </section>
  );
};
