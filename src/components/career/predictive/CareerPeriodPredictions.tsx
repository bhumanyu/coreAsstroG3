import { careerDateFormat } from '../../../product/analysis/careerPresentation/careerDateFormat';
import { careerHierarchyPresentation } from '../../../product/analysis/careerPresentation/careerHierarchyPresentation';
import { careerPlanet } from '../../../product/analysis/careerPresentation/careerTerminology';
import type { CareerDashaViewModel } from '../../../product/analysis/careerViewModel';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerPredictiveReportViewModel, CareerPredictivePeriod } from '../../../product/analysis/careerPredictiveReportViewModel';
import type { CareerExperienceDisplayMode } from '../../../product/analysis/careerExperienceViewModel';
import { careerNarrativeText } from '../careerFormat';

function directionCopy(
  t: (key: string) => string,
  direction: CareerPredictivePeriod['direction']
): string {
  switch (direction) {
    case 'SUPPORT': return t('ui.predictiveReport.periods.direction.SUPPORT');
    case 'CHALLENGE': return t('ui.predictiveReport.periods.direction.CHALLENGE');
    case 'MIXED': return t('ui.predictiveReport.periods.direction.MIXED');
    case 'NEUTRAL': return t('ui.predictiveReport.periods.direction.NEUTRAL');
    default: return t('ui.predictiveReport.periods.direction.UNAVAILABLE');
  }
}

function roleCopy(t: (key: string) => string, role: string): string {
  switch (role) {
    case 'PRIMARY':
    case 'PRIMARY_DRIVER': return t('ui.predictiveReport.periods.role.primary');
    case 'MODIFIER': return t('ui.predictiveReport.periods.role.modifier');
    case 'REFINEMENT': return t('ui.predictiveReport.periods.role.refinement');
    default: return t('ui.predictiveReport.periods.role.unknown');
  }
}

function hierarchyStatusKey(status: string): string {
  switch (status) {
    case 'ACTIVE':
    case 'PARTIALLY_ACTIVE':
    case 'INACTIVE':
    case 'STRONG':
    case 'MODERATE':
    case 'LOW':
    case 'INSUFFICIENT_DATA':
    case 'UNKNOWN':
    case 'UNAVAILABLE':
      return status;
    default:
      return 'UNKNOWN';
  }
}

function addYears(dateValue: string, years: number): number | undefined {
  const date = new Date(dateValue);
  if (!Number.isFinite(date.getTime())) return undefined;
  date.setUTCFullYear(date.getUTCFullYear() + years);
  return date.getTime();
}

function intersectsDefaultHorizon(period: CareerPredictivePeriod, asOf: string): boolean {
  const horizonEnd = addYears(asOf, 5);
  const start = period.start ? Date.parse(period.start) : Number.NaN;
  const end = period.end ? Date.parse(period.end) : Number.NaN;
  const asOfTime = Date.parse(asOf);
  if (horizonEnd === undefined || !Number.isFinite(asOfTime)) return false;
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  return end > asOfTime && start < horizonEnd;
}

export const CareerPeriodPredictions: React.FC<{
  periods: CareerPredictiveReportViewModel['periods'];
  asOf: string;
  hierarchyAssessment?: CareerDashaViewModel['hierarchyAssessment'];
  displayMode?: CareerExperienceDisplayMode;
  displayTimeZone?: string;
}> = ({ periods, asOf, hierarchyAssessment, displayMode = 'FINDINGS', displayTimeZone = 'UTC' }) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  const hierarchyPresentation = careerHierarchyPresentation(t, hierarchyAssessment, periods.items.filter(item => item.isCurrent), i18n);
  const [showAll, setShowAll] = useState(false);
  const visible = useMemo(
    () => showAll ? periods.items : periods.items.filter(item => intersectsDefaultHorizon(item, asOf)),
    [showAll, periods.items, asOf]
  );
  const undated = useMemo(
    () => showAll ? [] : periods.items.filter(item => !item.start || !item.end
      || !Number.isFinite(Date.parse(item.start)) || !Number.isFinite(Date.parse(item.end))),
    [showAll, periods.items]
  );

  return (
    <section aria-labelledby="career-period-predictions" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="career-period-predictions" className="text-lg font-semibold text-ca-text">{t('ui.predictiveReport.periods.title')}</h2>
          <p className="text-xs text-ca-text-muted">{t('ui.predictiveReport.periods.description')}</p>
        </div>
        <button type="button" onClick={() => setShowAll(value => !value)} aria-pressed={showAll} className="rounded-lg border border-ca-border px-3 py-2 text-xs text-ca-text">
          {showAll ? t('ui.predictiveReport.periods.showFiveYears') : t('ui.predictiveReport.periods.showAll')}
        </button>
      </div>
      <div className="rounded-xl border border-ca-border/70 bg-ca-bg/40 p-3 space-y-1">
        <p className="text-xs font-semibold text-ca-text">
          {t('ui.predictiveReport.periods.hierarchyAssessment')}: {hierarchyAssessment ? careerStatusLabel(tEnum, 'dashaHierarchyResolutionStatus', hierarchyAssessment.resolutionStatus) : t(
            `ui.predictiveReport.periods.hierarchyStatus.${hierarchyStatusKey(periods.hierarchyStatus)}`,
            { status: periods.hierarchyStatus }
          )}
        </p>
        {hierarchyAssessment && <p className="text-xs text-ca-text-muted">{hierarchyPresentation.levels}</p>}
        {hierarchyAssessment && hierarchyAssessment.resolutionStatus !== 'RESOLVED' && <p className="text-xs text-ca-text-muted">{hierarchyPresentation.reason || t('ui.predictiveReport.periods.unresolvedHierarchy')}</p>}
        {!hierarchyAssessment && periods.hierarchyStatus === 'UNKNOWN' && periods.items.length > 0 && (
          <p className="text-xs text-ca-text-muted">{t('ui.predictiveReport.periods.unresolvedHierarchy')}</p>
        )}
        {periods.status !== 'AVAILABLE' && (
          <p className="text-xs text-ca-text-muted">
            {t('ui.predictiveReport.periods.availability')}: {careerStatusLabel(tEnum, 'productAvailability', periods.status)}. {t('ui.predictiveReport.periods.missingIsNotNegative')}
          </p>
        )}
      </div>
      {visible.length === 0 ? (
        <p className="rounded-xl border border-ca-border p-4 text-sm text-ca-text-muted">{t('ui.predictiveReport.periods.empty')}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visible.map(period => (
            <article key={period.id} data-current={period.isCurrent ? 'true' : 'false'} className={`rounded-xl border p-4 space-y-2 ${period.isCurrent ? 'border-ca-primary bg-ca-primary/5' : 'border-ca-border bg-ca-bg/40'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-ca-text">{t(`ui.dasha.levels.${period.level}`)} · {period.planet ? careerPlanet(t, period.planet) : t('ui.predictiveReport.periods.planetUnavailable')}</h3>
                <div className="flex gap-2 text-[11px]">
                  {period.isCurrent && <span className="rounded-full bg-ca-primary/15 px-2 py-1 text-ca-primary">{t('ui.predictiveReport.periods.current')}</span>}
                  <span className="rounded-full border border-ca-border px-2 py-1 text-ca-text-muted">{directionCopy(t, period.direction)}</span>
                </div>
              </div>
              {(period.start || period.end) && <p className="text-xs text-ca-text-muted">{careerDateFormat(period.start, i18n.language, displayTimeZone, t('ui.predictiveReport.periods.startUnavailable'))} – {careerDateFormat(period.end, i18n.language, displayTimeZone, t('ui.predictiveReport.periods.endUnavailable'))}</p>}
              <p className="text-sm text-ca-text">{t(`ui.predictiveReport.periods.activation.${period.activation}`)}</p>
              <p className="text-xs text-ca-text-muted">{roleCopy(t, period.role)}</p>
              {careerNarrativeText(period.statement, i18n.language) && <p className="text-sm text-ca-text-muted">{careerNarrativeText(period.statement, i18n.language)}</p>}
              {technical && <details open className="text-[11px] text-ca-text-muted">
                <summary className="cursor-pointer">{t('ui.predictiveReport.periods.technicalDetail')}</summary>
                <p className="mt-2">{t('ui.predictiveReport.periods.periodReference')}: {period.id}</p>
                <p className="mt-2">{t('ui.predictiveReport.periods.effect')}: {careerStatusLabel(tEnum, 'activationEffect', period.effect)} · {t('ui.predictiveReport.periods.directionLabel')}: {careerStatusLabel(tEnum, 'productDirection', period.direction)} · {t('ui.predictiveReport.periods.roleLabel')}: {careerStatusLabel(tEnum, 'productEvidenceRole', period.role)}</p>
                <p>{t('ui.predictiveReport.periods.evidenceReferences')}: {period.evidenceIds.join(', ') || t('ui.axes.none')}</p>
                <p>{period.provenance.sourceLayer} · {period.provenance.productAnalysisPath}</p>
              </details>}
            </article>
          ))}
        </div>
      )}
      {!showAll && undated.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('ui.predictiveReport.periods.undatedTitle')}</h3>
          <p className="text-xs text-ca-text-muted">{t('ui.predictiveReport.periods.undatedDescription')}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {undated.map(period => (
              <article key={period.id} className="rounded-xl border border-ca-border bg-ca-bg/40 p-4">
                <p className="font-semibold text-ca-text">{t(`ui.dasha.levels.${period.level}`)} · {period.planet ? careerPlanet(t, period.planet) : t('ui.predictiveReport.periods.planetUnavailable')}</p>
                <p className="text-sm text-ca-text-muted">{t(`ui.predictiveReport.periods.activation.${period.activation}`)}</p>
                <p className="text-xs text-ca-text-muted">{t('ui.predictiveReport.periods.effect')}: {careerStatusLabel(tEnum, 'activationEffect', period.effect)} · {t('ui.predictiveReport.periods.directionLabel')}: {careerStatusLabel(tEnum, 'productDirection', period.direction)}</p>
                {technical && <p className="text-[11px] text-ca-text-muted">{period.id} · {period.provenance.sourceLayer} · {period.provenance.productAnalysisPath}</p>}
              </article>
            ))}
          </div>
        </div>
      )}
      <p className="text-[11px] text-ca-text-muted">{t('ui.predictiveReport.periods.filteringDisclaimer')}</p>
      {technical && <details open className="text-[11px] text-ca-text-muted">
        <summary className="cursor-pointer">{t('ui.predictiveReport.periods.source')}</summary>
        <p className="mt-2">{periods.provenance.sourceLayer} · {periods.provenance.productAnalysisPath}</p>
      </details>}
    </section>
  );
};
