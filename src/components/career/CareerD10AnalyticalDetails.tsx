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
      <table className="w-full border-collapse text-left">
        <tbody>
        {([
          ['effect', qualification.d10Effect],
          ['direction', qualification.d10Direction],
          ['strength', qualification.d10Strength],
          ['qualifiedDirection', qualification.qualifiedDirection]
        ] as const).map(([key, val]) => (
          <tr key={key} className="border-b border-ca-border">
            <th scope="row" className="w-1/2 p-2 font-medium">{t(`ui.d10.${key}`)}</th>
            <td className="p-2 font-semibold text-ca-text">{value(val)}</td>
          </tr>
        ))}
        </tbody>
      </table>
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
      {qualification.chartAssessment?.facts && qualification.chartAssessment.facts.length > 0 && (
        <details className="rounded-lg border border-ca-border p-3">
          <summary className="cursor-pointer font-medium">{t('ui.d10.factContributions')}</summary>
          <dl className="mt-2 grid gap-1 sm:grid-cols-2">
            {qualification.chartAssessment.facts.map((fact, index) => (
              <div key={`${fact.planet ?? fact.house ?? 'fact'}-${index}`} className="grid grid-cols-2 gap-2 border-b border-ca-border/50 py-1">
                <dt>{careerPlanet(t, fact.planet)} · {fact.house}</dt>
                <dd>{`${fact.role} · ${fact.source} · ${value(fact.condition)}`}</dd>
              </div>
            ))}
          </dl>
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
