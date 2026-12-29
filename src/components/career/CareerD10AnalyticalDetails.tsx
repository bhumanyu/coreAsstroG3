import { careerFallback } from '../../product/analysis/careerPresentation/careerFallback';
import { careerPlanet, careerSign, careerDignity } from '../../product/analysis/careerPresentation/careerTerminology';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel, careerScopedStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerD10ViewModel } from '../../product/analysis/careerViewModel';

export const CareerD10AnalyticalDetails: React.FC<{
  readonly qualification: NonNullable<CareerD10ViewModel['analyticalQualification']>;
}> = ({ qualification }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const value = (token: string) => careerScopedStatusLabel(t, 'd10Value', token);
  const coverage = qualification.assessmentCoverage;
  return (
    <div className="space-y-3 text-xs text-ca-text-muted">
      <dl className="grid gap-2 sm:grid-cols-3">
        {([
          ['effect', qualification.d10Effect],
          ['direction', qualification.d10Direction],
          ['strength', qualification.d10Strength]
        ] as const).map(([key, val]) => (
          <div key={key} className="rounded-lg border border-ca-border p-2">
            <dt>{t(`ui.d10.${key}`)}</dt><dd className="font-semibold text-ca-text">{value(val)}</dd>
          </div>
        ))}
      </dl>
      <p>{t('ui.d10.scopeExplanation')}</p>
      {qualification.chartFacts && qualification.chartFacts.houses.length > 0 && (
        <details className="rounded-lg border border-ca-border p-3">
          <summary className="cursor-pointer font-medium">{t('ui.d10.chartFacts')}</summary>
          {qualification.chartFacts.ascendantSign !== undefined && <p className="mt-2">{t('ui.d10.ascendant')}: {careerSign(t, qualification.chartFacts.ascendantSign)}</p>}
          <ul className="mt-2 space-y-1">
            {[...qualification.chartFacts.houses].sort((a, b) => a.house - b.house).map(house => (
              <li key={house.house}>{t('ui.d10.houseFact', {
                house: house.house, lord: careerPlanet(t, house.lord), sign: careerSign(t, house.sign),
                placement: house.lordPlacementHouse ?? value('UNAVAILABLE'),
                dignity: careerDignity(t, house.lordDignity),
                occupants: house.occupants.map(planet => careerPlanet(t, planet)).join(', ') || '—'
              })}</li>
            ))}
          </ul>
          <p className="mt-2">{t('ui.d10.yogasNotCalculated')}</p>
        </details>
      )}
      {coverage && (
        <div className="space-y-2">
          <h4 className="font-semibold text-ca-text">{t('ui.d10.expressionsTitle')}</h4>
          <p>{t('ui.d10.coverage', { total: coverage.total, assessed: coverage.assessed, qualified: coverage.qualified,
            unavailable: coverage.unavailable, unresolved: coverage.unresolved })}</p>
          <p>{t('ui.d10.candidateBoundary')}</p>
          {(qualification.expressionAssessments ?? []).map((row, index) => (
            <details key={`${row.expressionId}:${index}`} className="rounded-lg border border-ca-border p-3">
              <summary className="cursor-pointer font-medium text-ca-text">
                {careerStatusLabel(tEnum, 'professionExpressionType', row.expressionType)} — {value(row.status)}
              </summary>
              <div className="mt-2 space-y-2">
                <p>{t('ui.d10.expressionScope', { scope: row.scope ? value(row.scope) : value('UNAVAILABLE'),
                  c8: careerStatusLabel(tEnum, 'careerExpressionQualification', row.c8Status),
                  qualified: value(row.qualified ? 'QUALIFIED' : 'NOT_QUALIFIED') })}</p>
                <p>{t('ui.d10.indicators', { resolved: row.coverage.resolvedIndicatorCount, configured: row.coverage.configuredIndicatorCount })}</p>
                <p>{t(`ui.d10.reasons.${row.reason}`)}</p>
                {row.factors.length > 0 && <ul className="space-y-1">
                  {row.factors.map(factor => <li key={factor.factId}>
                    {t('ui.d10.factor', { planet: careerPlanet(t, factor.planet), house: factor.house,
                      source: value(factor.source), condition: value(factor.condition), direction: value(factor.direction) })}
                  </li>)}
                </ul>}
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
};
