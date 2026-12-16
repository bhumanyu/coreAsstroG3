import React, { useMemo, useState } from 'react';
import type { CareerPredictiveReportViewModel, CareerPredictivePeriod } from '../../../product/analysis/careerPredictiveReportViewModel';
import { formatCurrentActivation } from '../careerFormat';

function directionCopy(direction: CareerPredictivePeriod['direction']): string {
  switch (direction) {
    case 'SUPPORT': return 'Supportive';
    case 'CHALLENGE': return 'Challenging';
    case 'MIXED': return 'Mixed';
    case 'NEUTRAL': return 'Neutral';
    default: return 'Not assessed';
  }
}

function roleCopy(role: string): string {
  switch (role) {
    case 'PRIMARY':
    case 'PRIMARY_DRIVER': return 'Main period';
    case 'MODIFIER': return 'Modifying period';
    case 'REFINEMENT': return 'Refining period';
    default: return 'Period role not specified';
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

const activationCopy: Record<CareerPredictivePeriod['activation'], string> = {
  ACTIVATED: 'Career activation is indicated by the supplied C9 result.',
  NO_CAREER_ACTIVATION: 'No established career activation for this period.',
  CHALLENGING: 'The supplied C9 result is challenging for career activation.',
  MIXED: 'The supplied C9 result is mixed.',
  UNKNOWN: 'Career activation is not established from the available period data.',
  UNAVAILABLE: 'Career activation data is unavailable for this period.'
};

export const CareerPeriodPredictions: React.FC<{
  periods: CareerPredictiveReportViewModel['periods'];
  asOf: string;
}> = ({ periods, asOf }) => {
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
          <h2 id="career-period-predictions" className="text-lg font-semibold text-ca-text">Career predictions by Dasha period</h2>
          <p className="text-xs text-ca-text-muted">One nested Vimshottari hierarchy: Mahadasha → Antardasha → Pratyantardasha. Current badges reflect each supplied interval against the analysis date; they are not separate predictions.</p>
        </div>
        <button type="button" onClick={() => setShowAll(value => !value)} aria-pressed={showAll} className="rounded-lg border border-ca-border px-3 py-2 text-xs text-ca-text">
          {showAll ? 'Show five-year view' : 'Show all available periods'}
        </button>
      </div>
      <div className="rounded-xl border border-ca-border/70 bg-ca-bg/40 p-3 space-y-1">
        <p className="text-xs font-semibold text-ca-text">C9 hierarchy assessment: {formatCurrentActivation(periods.hierarchyStatus)}</p>
        {periods.hierarchyStatus === 'UNKNOWN' && periods.items.length > 0 && (
          <p className="text-xs text-ca-text-muted">The overall hierarchy assessment is unresolved. Individual MD, AD and PD period results are shown separately below and are not combined or reinterpreted by this report.</p>
        )}
        {periods.status !== 'AVAILABLE' && <p className="text-xs text-ca-text-muted">Period-data availability: {periods.status}. Missing data is not treated as a negative result.</p>}
      </div>
      {visible.length === 0 ? (
        <p className="rounded-xl border border-ca-border p-4 text-sm text-ca-text-muted">No career-relevant Dasha period is available in this view. No activation is inferred from missing period data.</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visible.map(period => (
            <article key={period.id} data-current={period.isCurrent ? 'true' : 'false'} className={`rounded-xl border p-4 space-y-2 ${period.isCurrent ? 'border-ca-primary bg-ca-primary/5' : 'border-ca-border bg-ca-bg/40'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-ca-text">{period.level} · {period.planet ?? 'Planet unavailable'}</h3>
                <div className="flex gap-2 text-[11px]">
                  {period.isCurrent && <span className="rounded-full bg-ca-primary/15 px-2 py-1 text-ca-primary">Current</span>}
                  <span className="rounded-full border border-ca-border px-2 py-1 text-ca-text-muted">{directionCopy(period.direction)}</span>
                </div>
              </div>
              {(period.start || period.end) && <p className="text-xs text-ca-text-muted">{period.start ?? 'Start unavailable'} – {period.end ?? 'End unavailable'}</p>}
              <p className="text-sm text-ca-text">{activationCopy[period.activation]}</p>
              <p className="text-xs text-ca-text-muted">{roleCopy(period.role)}</p>
              {period.statement && <p className="text-sm text-ca-text-muted">{period.statement}</p>}
              <details className="text-[11px] text-ca-text-muted">
                <summary className="cursor-pointer">View period assessment and evidence trace</summary>
                <p className="mt-2">Canonical effect: {period.effect} · Direction: {period.direction} · Role: {period.role}</p>
                <p>Evidence references: {period.evidenceIds.length}</p>
                <p>{period.provenance.sourceLayer} · {period.provenance.productAnalysisPath}</p>
              </details>
            </article>
          ))}
        </div>
      )}
      {!showAll && undated.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">Available periods with unavailable dates</h3>
          <p className="text-xs text-ca-text-muted">These supplied periods are retained, but cannot be assigned to the five-year window without canonical interval dates.</p>
          <div className="grid gap-3 md:grid-cols-2">
            {undated.map(period => (
              <article key={period.id} className="rounded-xl border border-ca-border bg-ca-bg/40 p-4">
                <p className="font-semibold text-ca-text">{period.level} · {period.planet ?? 'Planet unavailable'}</p>
                <p className="text-sm text-ca-text-muted">{activationCopy[period.activation]}</p>
                <p className="text-xs text-ca-text-muted">Effect: {period.effect} · Direction: {period.direction}</p>
                <p className="text-[11px] text-ca-text-muted">{period.provenance.sourceLayer} · {period.provenance.productAnalysisPath}</p>
              </article>
            ))}
          </div>
        </div>
      )}
      <p className="text-[11px] text-ca-text-muted">Five-year filtering is presentation-only. Dates and period hierarchy are supplied by canonical C9; no Dasha dates are calculated here.</p>
      <details className="text-[11px] text-ca-text-muted">
        <summary className="cursor-pointer">View Dasha source</summary>
        <p className="mt-2">{periods.provenance.sourceLayer} · {periods.provenance.productAnalysisPath}</p>
      </details>
    </section>
  );
};
