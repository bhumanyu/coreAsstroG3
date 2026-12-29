import { careerDateFormat } from '../../product/analysis/careerPresentation/careerDateFormat';
import React from 'react';
import type { ProductCareerAnalyticalAxes, ProductCareerAxisStatus } from '../../product/analysis/productAnalysisTypes';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerExperienceDisplayMode } from '../../product/analysis/careerExperienceViewModel';

export interface CareerAnalyticalAxesSectionProps {
  readonly axes?: ProductCareerAnalyticalAxes;
  readonly displayMode?: CareerExperienceDisplayMode;
  readonly displayTimeZone?: string;
}

export const CareerAnalyticalAxesSection: React.FC<CareerAnalyticalAxesSectionProps> = ({
  axes,
  displayMode = 'FINDINGS',
  displayTimeZone = 'UTC'
}) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  const sectionId = technical ? 'career-risks-technical' : 'career-risks';
  const headingId = `${sectionId}-heading`;
  return (
  <section id={sectionId} tabIndex={-1} aria-labelledby={headingId} className="scroll-mt-6 rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-4">
    <header className="space-y-1">
      <h2 id={headingId} className="text-base font-semibold text-ca-text">{t('ui.axes.title')}</h2>
      <p className="text-xs text-ca-text-muted">{t('ui.axes.description')}</p>
      <p className="text-xs leading-relaxed text-ca-text-muted">
        {t('ui.axes.independenceExplanation')}
      </p>
    </header>
    {!axes ? (
      <p className="text-sm text-ca-text-muted">{t('ui.axes.unavailable')}</p>
    ) : (
      <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label={t('ui.axes.overview')}>
        {([
          ['promise', axes.promise],
          ['activation', axes.activation],
          ['sustainability', axes.sustainability],
          ['risk', axes.risk],
          ['timing', axes.timing]
        ] as const).map(([key, axis]) => (
          <div key={key} className="rounded-lg border border-ca-border bg-ca-bg/50 p-3">
            <p className="text-[11px] text-ca-text-muted">{t(`ui.axes.${key}`)}</p>
            <p className="mt-1 text-xs font-semibold text-ca-text">{careerStatusLabel(tEnum, 'careerAxisStatus', axis.status)}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <AxisCard label={t('ui.axes.promise')} axis={axes.promise} displayMode={displayMode} renderResult={() => (
          axes.promise.result ? <p className="text-xs text-ca-text-muted">{careerStatusLabel(tEnum, 'productDirection', axes.promise.result.direction)} · {careerStatusLabel(tEnum, 'promiseStrength', axes.promise.result.strength)}</p> : null
        )} />
        <AxisCard label={t('ui.axes.activation')} axis={axes.activation} displayMode={displayMode} renderResult={() => (
          axes.activation.result ? <p className="text-xs text-ca-text-muted">{careerStatusLabel(tEnum, 'productDirection', axes.activation.result.direction)} · {careerStatusLabel(tEnum, 'activationEffect', axes.activation.result.effect)} · {t('ui.axes.dominantLevel')}: {careerStatusLabel(tEnum, 'dashaLevel', axes.activation.result.dominantLevel)}</p> : null
        )} />
        <AxisCard label={t('ui.axes.sustainability')} axis={axes.sustainability} displayMode={displayMode} renderResult={() => (
          axes.sustainability.result ? <p className="text-xs text-ca-text-muted">{technical
            ? `${t('ui.axes.assessment')}: ${careerStatusLabel(tEnum, 'careerSustainabilityAssessment', axes.sustainability.result.assessment)}. ${t('ui.axes.requiredEvidenceFamily')}: ${axes.sustainability.result.requiredEvidenceFamily}.`
            : t('ui.axes.sustainabilityNotAssessed')}</p> : null
        )} />
        <AxisCard label={t('ui.axes.risk')} axis={axes.risk} displayMode={displayMode} renderResult={() => (
          axes.risk.result ? (
            <div className="space-y-1">
              <p className="text-xs text-ca-text-muted">{technical
                ? careerStatusLabel(tEnum, 'careerRiskAssessment', axes.risk.result.assessment)
                : t(`ui.axes.riskAssessmentSummary.${axes.risk.result.assessment}`, {
                  defaultValue: t('ui.axes.riskAssessmentSummary.FALLBACK')
                })}</p>
              {technical && <p className="text-xs text-ca-text-muted">{t('ui.axes.conflictCount', { count: axes.risk.result.conflictCount })}</p>}
              {axes.risk.result.nonActivationOccurrences.length > 0 && (
                <p className="text-xs text-ca-text-muted">
                  {t('ui.axes.nonActivationOccurrences')}: {axes.risk.result.nonActivationOccurrences
                    .map(occurrence => `${occurrence.planet ?? t('ui.axes.unknown')} · ${careerStatusLabel(tEnum, 'dashaLevel', occurrence.level)}`)
                    .join(', ')}
                </p>
              )}
            </div>
          ) : null
        )} />
        <AxisCard label={t('ui.axes.timing')} axis={axes.timing} displayMode={displayMode} renderResult={() => (
          axes.timing.result ? (
            <div className="space-y-1">
              <p className="text-xs text-ca-text-muted">{technical
                ? `${t('ui.axes.candidateWindows', { count: axes.timing.result.candidateWindows.length })} · ${t('ui.axes.untimedLevels', { count: axes.timing.result.untimedLevels.length })} · ${t('ui.axes.guarantee')}: ${careerStatusLabel(tEnum, 'guarantee', axes.timing.result.guarantee)}`
                : t(axes.timing.result.candidateWindows.length > 0 ? 'ui.axes.timingCandidateSummary' : 'ui.axes.timingNoCandidatesSummary')}</p>
              {axes.timing.result.candidateWindows.map((window, index) => (
                <p key={`${window.level}-${window.planet ?? 'unknown'}-${index}`} className="text-xs text-ca-text-muted">
                  {technical
                    ? `${careerStatusLabel(tEnum, 'dashaLevel', window.level)} ${window.planet ?? ''}: ${window.dated ? `${careerDateFormat(window.start, i18n.language, displayTimeZone, t('ui.axes.unknown'))} — ${careerDateFormat(window.end, i18n.language, displayTimeZone, t('ui.axes.unknown'))}` : t('ui.axes.untimed')} · ${careerStatusLabel(tEnum, 'activationEffect', window.effect)} · ${careerStatusLabel(tEnum, 'productDirection', window.direction)}`
                    : t('ui.axes.timingWindowSummary', {
                      period: `${careerStatusLabel(tEnum, 'dashaLevel', window.level)} ${window.planet ?? ''}`.trim(),
                      dates: window.dated
                        ? `${careerDateFormat(window.start, i18n.language, displayTimeZone, t('ui.axes.unknown'))} — ${careerDateFormat(window.end, i18n.language, displayTimeZone, t('ui.axes.unknown'))}`
                        : t('ui.axes.untimed'),
                      effect: careerStatusLabel(tEnum, 'activationEffect', window.effect),
                      direction: careerStatusLabel(tEnum, 'productDirection', window.direction)
                    })}
                </p>
              ))}
            </div>
          ) : null
        )} />
      </div>
      </>
    )}
  </section>
  );
};

type Axis = ProductCareerAnalyticalAxes['promise']
  | ProductCareerAnalyticalAxes['activation']
  | ProductCareerAnalyticalAxes['sustainability']
  | ProductCareerAnalyticalAxes['risk']
  | ProductCareerAnalyticalAxes['timing'];

const AxisCard: React.FC<{ label: string; axis: Axis; displayMode: CareerExperienceDisplayMode; renderResult: () => React.ReactNode }> = ({ label, axis, displayMode, renderResult }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  const statusKey: Record<ProductCareerAxisStatus, string> = {
    AVAILABLE: 'ui.axes.available',
    PARTIAL: 'ui.axes.partial',
    UNAVAILABLE: 'ui.axes.unavailableStatus',
    BLOCKED: 'ui.axes.blocked',
    INSUFFICIENT: 'ui.axes.insufficient',
    NOT_APPLICABLE: 'ui.axes.notApplicable'
  };
  const statusDescription = axis.unavailableReason || t(statusKey[axis.status]);
  const diagnosticMessages: Record<string, string> = {
    C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT: t('ui.axes.partialConditionAssessment'),
    C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE: t('ui.axes.expressionAnalysisUnavailable'),
    C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE: t('ui.axes.provenanceIncomplete')
  };
  return (
  <article className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-medium text-ca-text">{label}</h3>
      <span className="rounded-md border border-ca-border px-2 py-1 text-[10px] text-ca-text-muted">{careerStatusLabel(tEnum, 'careerAxisStatus', axis.status)}</span>
    </div>
    <p className="text-xs leading-relaxed text-ca-text-muted">{statusDescription}</p>
    {axis.status === 'NOT_APPLICABLE' && (
      <p className="text-xs text-ca-text-muted">
        {t('ui.axes.notAssessedBoundary')}
      </p>
    )}
    <p className="text-xs text-ca-text-muted">{technical
      ? `${t('ui.axes.coverage')}: ${careerStatusLabel(tEnum, 'careerAxisCoverage', axis.coverage.status)} · ${t('ui.axes.occurrences', { count: axis.coverage.evidenceOccurrenceCount })}`
      : t('ui.axes.coverageSummary', { coverage: careerStatusLabel(tEnum, 'careerAxisCoverage', axis.coverage.status) })}</p>
    {technical && axis.diagnostic && <p className="text-xs text-amber-300">{axis.diagnostic}</p>}
    {technical && axis.diagnostics?.map(code => diagnosticMessages[code] && (
      <p key={code} className="text-xs text-amber-300" title={code}>{diagnosticMessages[code]}</p>
    ))}
    {technical && axis.coverage.missingSources.length > 0 && <p className="text-xs text-amber-300">{t('ui.axes.missingSources')}: {axis.coverage.missingSources.join(', ')}</p>}
    {technical && axis.conflictingEvidenceOccurrenceIds.length > 0 && <p className="text-xs text-amber-300">{t('ui.axes.conflictingOccurrences')}: {axis.conflictingEvidenceOccurrenceIds.join(', ')}</p>}
    {renderResult()}
    {technical && <details open className="text-[11px] text-ca-text-muted">
      <summary className="cursor-pointer">{t('ui.axes.trace')}</summary>
      <p className="mt-2">{t('ui.axes.supporting')}: {axis.supportingEvidenceOccurrenceIds.join(', ') || t('ui.axes.none')}</p>
      <p>{t('ui.axes.conflicting')}: {axis.conflictingEvidenceOccurrenceIds.join(', ') || t('ui.axes.none')}</p>
      <p>{t('ui.axes.rules')}: {axis.ruleIds.join(', ') || t('ui.axes.none')}</p>
      <p>{t('ui.axes.method')}: {axis.methodVersion}</p>
    </details>}
  </article>
  );
};
