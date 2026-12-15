import React from 'react';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';

export const CareerEventTimelineNarrative: React.FC<{
  events: CareerPredictiveReportViewModel['events'];
}> = ({ events }) => (
  <section aria-labelledby="career-event-narrative" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="career-event-narrative" className="text-lg font-semibold text-ca-text">Career opportunity windows</h2>
      <span className="rounded-full border border-ca-border px-2 py-1 text-[11px] text-ca-text-muted">B06 · {events.status}</span>
    </div>

    {events.windows.length > 0 ? (
      <ul className="space-y-2">
        {events.windows.map(window => (
          <li key={window.id} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3">
            <p className="text-sm font-medium text-ca-text">{window.type.replaceAll('_', ' ')}</p>
            {(window.start || window.end) && <p className="text-xs text-ca-text-muted">{window.start ?? 'Start unavailable'} – {window.end ?? 'End unavailable'}</p>}
            <p className="text-sm text-ca-text-muted">{window.statement}</p>
            <details className="mt-2 text-xs text-ca-text-muted">
              <summary className="cursor-pointer">View qualification and limitations</summary>
              <p className="mt-2">{window.status} · specific event inference: {window.specificEventInference} · {window.qualificationBasis}</p>
              {window.limitations.map((limitation, index) => <p key={index}>{limitation}</p>)}
              <p>{window.provenance.sourceLayer} · {window.provenance.productAnalysisPath}</p>
            </details>
          </li>
        ))}
      </ul>
    ) : (
      <div className="rounded-xl border border-ca-border/70 p-3 space-y-1">
        <p className="text-sm font-medium text-ca-text">No validated career event window is available in this analysis.</p>
        <p className="text-sm text-ca-text-muted">The current B06 result does not establish a qualified generic window. No promotion, job change, business start or other specific event is inferred from Dasha alone.</p>
      </div>
    )}

    <details className="text-xs text-ca-text-muted">
      <summary className="cursor-pointer">View B06 status and source</summary>
      <p className="mt-2">{events.statement}</p>
      <p>{events.provenance.sourceLayer} · {events.provenance.productAnalysisPath}</p>
    </details>
  </section>
);
