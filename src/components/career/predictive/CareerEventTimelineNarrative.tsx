import React from 'react';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';

export const CareerEventTimelineNarrative: React.FC<{
  events: CareerPredictiveReportViewModel['events'];
}> = ({ events }) => (
  <section aria-labelledby="career-event-narrative" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="career-event-narrative" className="text-lg font-semibold text-ca-text">Career opportunity windows</h2><span className="rounded-full border border-ca-border px-2 py-1 text-[11px] text-ca-text-muted">B06 · {events.status}</span></div>
    <p className="text-sm text-ca-text-muted">{events.statement}</p>
    {events.windows.length > 0 ? (
      <ul className="space-y-2">
        {events.windows.map(window => (
          <li key={window.id} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3">
            <p className="text-sm font-medium text-ca-text">{window.type.replaceAll('_', ' ')}</p>
            {(window.start || window.end) && <p className="text-xs text-ca-text-muted">{window.start ?? 'Start unavailable'} – {window.end ?? 'End unavailable'}</p>}
            <p className="text-sm text-ca-text-muted">{window.statement}</p>
            <p className="text-[11px] text-ca-text-muted">{window.status} · specific event inference: {window.specificEventInference} · {window.qualificationBasis}</p>
            {window.limitations.length > 0 && <ul className="list-disc pl-5 text-[11px] text-ca-text-muted">{window.limitations.map((limitation, index) => <li key={index}>{limitation}</li>)}</ul>}
            <p className="text-[11px] text-ca-text-muted">{window.provenance.sourceLayer} · {window.provenance.productAnalysisPath}</p>
          </li>
        ))}
      </ul>
    ) : <p className="text-sm text-ca-text-muted">No qualified generic opportunity window is supplied. No event is inferred from Dasha alone.</p>}
    <p className="text-xs text-ca-text-muted">A generic window is not a prediction of promotion, job change, employment, business launch, or a guaranteed event.</p>
  </section>
);
