import { careerFallback } from '../../product/analysis/careerPresentation/careerFallback';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { careerNarrativeText } from './careerFormat';
import type { CareerNatalFoundation } from '../../domain/career/natalFoundation/careerNatalFoundationTypes';
import type { CareerNatalFoundationSummaryViewModel } from '../../product/analysis/careerViewModel';
import { CareerTraceReferences } from './CareerTraceReferences';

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
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const displayPlanets = foundation?.planets ?? [];
  const coverage = foundation?.coverage ?? {
    status: summary?.coverageStatus ?? 'UNAVAILABLE',
    assessedDimensionCount: summary?.assessedDimensionCount ?? 0,
    requiredAssessmentCount: summary?.requiredAssessmentCount ?? 0,
    applicablePlanetCount: summary?.applicablePlanetCount ?? 0,
    unknownRelevancePlanetCount: summary?.unknownRelevancePlanetCount ?? 0,
    incompleteSourceAssessmentCount: summary?.incompleteSourceAssessmentCount ?? 0
  };
  const combustionNames = summary?.knownCombustionPlanets
    .map(planet => careerFallback(tEnum, 'enums', `careerPatternParticipantPlanet.${planet}`))
    .join(', ') ?? '';

  return (
    <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-3">
      <div>
        <h2 className="text-base font-semibold text-ca-text">{t('ui.natalFoundation.title')}</h2>
        <p className="text-xs text-ca-text-muted">
          {t('ui.natalFoundation.conditionCoverageLabel', {
            status: careerFallback(tEnum, 'enums', `careerNatalFoundationCoverage.${coverage.status}`),
            assessed: coverage.assessedDimensionCount,
            required: coverage.requiredAssessmentCount,
            planets: coverage.applicablePlanetCount,
            unknown: coverage.unknownRelevancePlanetCount,
            incomplete: coverage.incompleteSourceAssessmentCount
          })}
        </p>
        {summary && <p className="text-xs text-ca-text-muted">{t('ui.natalFoundation.careerEvidenceCompleteness', {
          status: careerFallback(tEnum, 'enums', `careerNatalFoundationCoverage.${summary.coverageStatus}`)
        })}</p>}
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

      {technical && displayPlanets.length === 0 && (
        <p className="text-sm text-ca-text-muted">{t('ui.natalFoundation.empty')}</p>
      )}

      {technical && displayPlanets.map(planet => (
        <article key={planet.planet} className="rounded-xl border border-ca-border/70 bg-ca-bg/40 p-3 space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">
            {careerFallback(tEnum, 'enums', `careerPatternParticipantPlanet.${planet.planet}`)} · {careerFallback(tEnum, 'enums', `careerNatalFoundationValue.${planet.relevance}`)}
          </h3>
          <ul className="space-y-2">
            {planet.assessments.map((assessment, index) => {
              const reconciliation = planet.modifiers.find(item => item.dimension === assessment.dimension);
              return (
                <li key={`${assessment.dimension}-${index}`} className="text-xs text-ca-text-muted">
                  <p>
                    {t(`ui.natalFoundation.dimension.${assessment.dimension}`)}: {' '}
                    {assessment.value
                      ? careerFallback(tEnum, 'enums', `careerNatalFoundationValue.${assessment.value}`)
                      : t(`ui.natalFoundation.state.${assessment.state}`)}
                    {' · '}{t(`ui.natalFoundation.state.${assessment.state}`)}
                    {' · '}{t(`ui.natalFoundation.effect.${assessment.effect}`)}
                    {assessment.sourceCoverage === 'PARTIAL'
                      ? ` · ${careerFallback(tEnum, 'enums', `careerNatalFoundationSourceCoverage.${assessment.sourceCoverage}`)}`
                      : ''}
                  </p>
                  {reconciliation && (
                    <dl className="grid grid-cols-2 gap-1 rounded-lg border border-ca-border p-2 sm:grid-cols-4">
                      {([
                        ['detected', reconciliation.detected],
                        ['evaluated', reconciliation.conditionRelevance],
                        ['applied', reconciliation.applied],
                        ['incorporated', reconciliation.applied === 'NOT_ASSESSED' ? 'NOT_ASSESSED' : reconciliation.applied]
                      ] as const).map(([key, value]) => (
                        <div key={key}>
                          <dt className="font-medium">{t(`ui.natalFoundation.conditionState.${key}`)}</dt>
                          <dd>{key === 'detected'
                            ? careerFallback(tEnum, 'enums', `careerNatalFoundationValue.${reconciliation.detected}`)
                            : key === 'evaluated'
                              ? careerFallback(tEnum, 'enums', `careerNatalFoundationValue.${reconciliation.conditionRelevance}`)
                              : key === 'applied'
                                ? careerFallback(tEnum, 'enums', `careerNatalFoundationValue.${reconciliation.applied}`)
                                : t('ui.natalFoundation.conditionState.notAssessed')}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <p>{t('ui.natalFoundation.source', { source: assessment.sourceReference.path })}</p>
                  {assessment.sourceOccurrenceIds.length > 0 && (
                    <details className="rounded-lg border border-ca-border p-2">
                      <summary className="cursor-pointer">{t('ui.natalFoundation.occurrenceIds')} ({assessment.sourceOccurrenceIds.length})</summary>
                      <CareerTraceReferences label={t('ui.natalFoundation.occurrenceIds')} ids={assessment.sourceOccurrenceIds} />
                    </details>
                  )}
                  {assessment.reportedValue !== undefined && (
                    <p>{t('ui.natalFoundation.reportedValue', {
                      value: careerFallback(tEnum, 'enums', `careerNatalFoundationValue.${assessment.reportedValue}`)
                    })}</p>
                  )}
                  {assessment.correlationIdentityKeys.length > 0 && (
                    <details className="rounded-lg border border-ca-border p-2">
                      <summary className="cursor-pointer">{t('ui.natalFoundation.correlationsLabel')}</summary>
                      <CareerTraceReferences label={t('ui.natalFoundation.correlationIds')} ids={assessment.correlationIdentityKeys} />
                    </details>
                  )}
                  {assessment.diagnosticCodes.length > 0 && (
                    <details className="rounded-lg border border-ca-border p-2">
                      <summary className="cursor-pointer">{t('ui.natalFoundation.diagnosticCodesLabel')}</summary>
                      <CareerTraceReferences label={t('ui.natalFoundation.diagnosticCodesLabel')} ids={assessment.diagnosticCodes} />
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
          {planet.relationships.length > 0 && (
            <ul className="text-xs text-ca-text-muted">
              {planet.relationships.map((relationship, index) => (
                <li key={`${relationship.sourceOccurrenceId ?? relationship.occurrenceId ?? 'unlinked'}-${index}`}>
                  {relationship.sourceStatus === 'VALID'
                    ? t('ui.natalFoundation.lordship', {
                        house: relationship.house,
                        role: relationship.lordshipRole
                      })
                    : t('ui.natalFoundation.relationshipSourceStatus', {
                        status: careerFallback(tEnum, 'enums', `careerNatalFoundationSourceStatus.${relationship.sourceStatus}`)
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
                      {' · '}{careerFallback(tEnum, 'enums', `careerNatalFoundationValue.${occurrence.role}`)}
                      {' · '}{careerFallback(tEnum, 'enums', `productDirection.${occurrence.direction}`)}
                    </p>
                    {careerNarrativeText(occurrence.statement, i18n.language) && (
                      <p>{careerNarrativeText(occurrence.statement, i18n.language)}</p>
                    )}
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
                      {' · '}{careerFallback(tEnum, 'enums', `productDirection.${occurrence.direction}`)}
                    </p>
                    {careerNarrativeText(occurrence.statement, i18n.language) && (
                      <p>{careerNarrativeText(occurrence.statement, i18n.language)}</p>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {technical && foundation && foundation.themes.length > 0 && (
        <ul className="text-xs text-ca-text-muted space-y-1">
          {foundation.themes.map(theme => (
            <li key={`${theme.kind}-${theme.supportingOccurrenceIds.join(',')}-${theme.challengingOccurrenceIds.join(',')}-${theme.contextualOccurrenceIds.join(',')}`}>
              {careerFallback(tEnum, 'enums', `careerNatalFoundationTheme.${theme.kind}`)}
              {' · '}{t('ui.natalFoundation.occurrence', {
                id: [
                  ...theme.supportingOccurrenceIds,
                  ...theme.challengingOccurrenceIds,
                  ...theme.contextualOccurrenceIds
                ].join(', ')
              })}
              {theme.correlationIdentityKeys.length > 0
                ? ` · ${t('ui.natalFoundation.correlations', {
                    identities: theme.correlationIdentityKeys.join(', ')
                  })}`
                : ''}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
