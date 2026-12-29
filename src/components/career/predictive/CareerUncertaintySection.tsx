import React from 'react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import type { CareerExperienceDisplayMode } from '../../../product/analysis/careerExperienceViewModel';

export const CareerUncertaintySection: React.FC<{
  factors: CareerPredictiveReportViewModel['factors'];
  limitations: CareerPredictiveReportViewModel['limitations'];
  displayMode?: CareerExperienceDisplayMode;
}> = ({ factors, limitations, displayMode = 'FINDINGS' }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  return (
    <section aria-labelledby="career-predictive-uncertainty" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-4">
      <div>
        <h2 id="career-predictive-uncertainty" className="text-lg font-semibold text-ca-text">{t('ui.predictiveReport.uncertainty.title')}</h2>
        <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.uncertainty.description')}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('ui.predictiveReport.uncertainty.supporting')}</h3>
          {factors.supporting.length ? (
            <ul className="space-y-3">
              {factors.supporting.map(item => (
                <li key={item.id} className="rounded-lg border border-ca-border/70 p-3">
                  <p className="text-sm leading-relaxed text-ca-text">{item.statement}</p>
                  {technical && <details open className="mt-2 text-xs text-ca-text-muted">
                    <summary className="cursor-pointer">{t('ui.predictiveReport.uncertainty.technicalTrace')}</summary>
                    <p className="mt-2">{careerStatusLabel(tEnum, 'productDirection', item.direction)} · {careerStatusLabel(tEnum, 'productEvidenceRole', item.role)} · {t('ui.predictiveReport.uncertainty.source')}: {item.source}</p>
                    <p>{item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}</p>
                    <p>{t('ui.predictiveReport.uncertainty.occurrence')}: {item.id}{item.ruleId ? ` · ${t('ui.predictiveReport.uncertainty.rule')}: ${item.ruleId}` : ''}</p>
                  </details>}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.uncertainty.noSupporting')}</p>}
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('ui.predictiveReport.uncertainty.challenging')}</h3>
          {factors.challenging.length ? (
            <ul className="space-y-3">
              {factors.challenging.map(item => (
                <li key={item.id} className="rounded-lg border border-ca-border/70 p-3">
                  <p className="text-sm leading-relaxed text-ca-text">{item.statement}</p>
                  {technical && <details open className="mt-2 text-xs text-ca-text-muted">
                    <summary className="cursor-pointer">{t('ui.predictiveReport.uncertainty.technicalTrace')}</summary>
                    <p className="mt-2">{careerStatusLabel(tEnum, 'productDirection', item.direction)} · {careerStatusLabel(tEnum, 'productEvidenceRole', item.role)} · {t('ui.predictiveReport.uncertainty.source')}: {item.source}</p>
                    <p>{item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}</p>
                    <p>{t('ui.predictiveReport.uncertainty.occurrence')}: {item.id}{item.ruleId ? ` · ${t('ui.predictiveReport.uncertainty.rule')}: ${item.ruleId}` : ''}</p>
                  </details>}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.uncertainty.noChallenging')}</p>}
        </div>
      </div>

      <div className="border-t border-ca-border pt-3 space-y-2">
        <h3 className="text-sm font-semibold text-ca-text">{t('ui.predictiveReport.uncertainty.remaining')}</h3>
        {limitations.items.length ? (
          <ul className="space-y-2">
            {limitations.items.map((item, index) => (
              <li key={`${item.provenance.productAnalysisPath}-${index}`} className="text-sm text-ca-text-muted">
                {t(`ui.predictiveReport.limitations.${item.messageKey}`, { value: item.messageValue })}
                {technical && <details open className="mt-1 text-xs">
                  <summary className="cursor-pointer">{t('ui.predictiveReport.uncertainty.viewSource')}</summary>
                  <p className="mt-1">{item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}</p>
                </details>}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-ca-text-muted">{t('ui.predictiveReport.uncertainty.noLimitations')}</p>}
      </div>

      {technical && <details open className="text-xs text-ca-text-muted">
        <summary className="cursor-pointer">{t('ui.predictiveReport.uncertainty.provenance')}</summary>
        <p className="mt-2">{factors.provenance.sourceLayer} · {factors.provenance.productAnalysisPath}</p>
        <p>{limitations.provenance.sourceLayer} · {limitations.provenance.productAnalysisPath}</p>
      </details>}
    </section>
  );
};
