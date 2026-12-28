import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CareerNatalFoundation } from '../../domain/career/natalFoundation/careerNatalFoundationTypes';
import type { CareerNatalFoundationSummaryViewModel } from '../../product/analysis/careerViewModel';

export interface CareerNatalFoundationSectionProps {
  readonly foundation?: CareerNatalFoundation;
  readonly summary?: CareerNatalFoundationSummaryViewModel;
  readonly technical?: boolean;
}

export const CareerNatalFoundationSection: React.FC<CareerNatalFoundationSectionProps> = ({
  foundation,
  summary,
  technical = false
}) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const relevantPlanets = foundation?.planets.filter(
    planet => planet.relevance !== 'NEUTRAL' && planet.relevance !== 'UNKNOWN'
  ) ?? [];
  const coverage = foundation?.coverage ?? {
    status: summary?.coverageStatus ?? 'UNAVAILABLE',
    assessedDimensionCount: summary?.assessedDimensionCount ?? 0,
    requiredAssessmentCount: summary?.requiredAssessmentCount ?? 0,
    applicablePlanetCount: summary?.applicablePlanetCount ?? 0
  };
  const combustionNames = summary?.knownCombustionPlanets
    .map(planet => tEnum(`careerPatternParticipantPlanet.${planet}`))
    .join(', ') ?? '';

  return (
    <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-3">
      <div>
        <h2 className="text-base font-semibold text-ca-text">{t('ui.natalFoundation.title')}</h2>
        <p className="text-xs text-ca-text-muted">
          {t('ui.natalFoundation.coverage', {
            status: tEnum(`careerNatalFoundationCoverage.${coverage.status}`),
            assessed: coverage.assessedDimensionCount,
            required: coverage.requiredAssessmentCount,
            planets: coverage.applicablePlanetCount
          })}
        </p>
      </div>

      {!technical && summary && (
        <div className="space-y-1 text-sm text-ca-text-muted">
          <p>{t('insights.outlook.natalConditionsSummary', {
            count: summary.detectedConditionCount,
            planets: combustionNames || t('ui.natalFoundation.noKnownCombustion')
          })}</p>
          {summary.modifierApplicationAssessed
            ? <p>{t('ui.natalFoundation.appliedCount', { count: summary.appliedModifierCount })}</p>
            : <p>{t('ui.natalFoundation.applicationNotAssessed')}</p>}
        </div>
      )}

      {technical && relevantPlanets.length === 0 && (
        <p className="text-sm text-ca-text-muted">{t('ui.natalFoundation.empty')}</p>
      )}

      {technical && relevantPlanets.map(planet => (
        <article key={planet.planet} className="rounded-xl border border-ca-border/70 bg-ca-bg/40 p-3 space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">
            {tEnum(`careerPatternParticipantPlanet.${planet.planet}`)} · {tEnum(`careerNatalFoundationValue.${planet.relevance}`)}
          </h3>
          <ul className="space-y-2">
            {planet.assessments.map((assessment, index) => {
              const reconciliation = planet.modifiers.find(item => item.dimension === assessment.dimension);
              return (
                <li key={`${assessment.dimension}-${index}`} className="text-xs text-ca-text-muted">
                  <p>
                    {t(`ui.natalFoundation.dimension.${assessment.dimension}`)}: {' '}
                    {assessment.value
                      ? tEnum(`careerNatalFoundationValue.${assessment.value}`)
                      : t(`ui.natalFoundation.state.${assessment.state}`)}
                    {' · '}{t(`ui.natalFoundation.state.${assessment.state}`)}
                    {' · '}{t(`ui.natalFoundation.effect.${assessment.effect}`)}
                  </p>
                  {reconciliation && (
                    <p>
                      {t('ui.natalFoundation.reconciliation', {
                        detected: tEnum(`careerNatalFoundationValue.${reconciliation.detected}`),
                        relevant: tEnum(`careerNatalFoundationValue.${reconciliation.relevant}`),
                        eligible: tEnum(`careerNatalFoundationValue.${reconciliation.eligible}`),
                        applied: tEnum(`careerNatalFoundationValue.${reconciliation.applied}`)
                      })}
                    </p>
                  )}
                  <p>{t('ui.natalFoundation.source', { source: assessment.sourceReference.path })}</p>
                  {assessment.sourceOccurrenceIds.length > 0 && (
                    <p>{t('ui.natalFoundation.occurrence', { id: assessment.sourceOccurrenceIds.join(', ') })}</p>
                  )}
                  {assessment.correlationIdentityKeys.length > 0 && (
                    <p>{t('ui.natalFoundation.correlations', {
                      identities: assessment.correlationIdentityKeys.join(', ')
                    })}</p>
                  )}
                  {assessment.diagnosticCodes.length > 0 && (
                    <p>{assessment.diagnosticCodes.join(', ')}</p>
                  )}
                </li>
              );
            })}
          </ul>
          {planet.relationships.length > 0 && (
            <ul className="text-xs text-ca-text-muted">
              {planet.relationships.map((relationship, index) => (
                <li key={`${relationship.sourceOccurrenceId ?? relationship.occurrenceId ?? 'unlinked'}-${index}`}>
                  {t('ui.natalFoundation.lordship', {
                    house: relationship.house,
                    role: relationship.lordshipRole
                  })}
                  {relationship.sourceOccurrenceId
                    ? ` · ${t('ui.natalFoundation.occurrence', { id: relationship.sourceOccurrenceId })}`
                    : ''}
                </li>
              ))}
            </ul>
          )}
          {planet.evidenceOccurrences.length > 0 && (
            <ul className="text-xs text-ca-text-muted">
              {planet.evidenceOccurrences.map(occurrence => (
                  <li key={occurrence.occurrenceId} className="space-y-1">
                    <p>
                      {t('ui.natalFoundation.occurrence', { id: occurrence.occurrenceId })}
                      {' · '}{tEnum(`careerNatalFoundationValue.${occurrence.role}`)}
                      {' · '}{tEnum(`productDirection.${occurrence.direction}`)}
                    </p>
                    <p>{occurrence.statement}</p>
                  {occurrence.correlationIdentityKeys.length > 0
                    ? ` · ${t('ui.natalFoundation.correlations', {
                        identities: occurrence.correlationIdentityKeys.join(', ')
                      })}`
                    : ''}
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}

      {technical && foundation && foundation.diagnostics.length > 0 && (
        <p className="text-xs text-amber-300">{foundation.diagnostics.join(', ')}</p>
      )}
      {technical && foundation && foundation.evidenceCorrelationGroups.length > 0 && (
        <ul className="text-xs text-ca-text-muted space-y-1">
          {foundation.evidenceCorrelationGroups.map(group => (
            <li key={group.identityKey}>
              <p>{t('ui.natalFoundation.correlations', { identities: group.identityKey })}</p>
              <ul className="space-y-1">
                {group.occurrences.map((occurrence, index) => (
                  <li key={`${occurrence.occurrenceId}-${index}`}>
                    <p>
                      {t('ui.natalFoundation.occurrence', {
                        id: [...new Set([
                          occurrence.occurrenceId,
                          ...occurrence.sourceOccurrenceIds
                        ])].join(', ')
                      })}
                      {' · '}{occurrence.layer}
                      {' · '}{tEnum(`productDirection.${occurrence.direction}`)}
                    </p>
                    <p>{occurrence.statement}</p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
