import React from 'react';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';

export const CareerOutlookSummary: React.FC<{
  outlook: CareerPredictiveReportViewModel['outlook'];
  promise: CareerPredictiveReportViewModel['promise'];
}> = ({ outlook, promise }) => (
  <section aria-labelledby="career-predictive-outlook" className="rounded-2xl border border-ca-primary/30 bg-ca-surface p-5 space-y-3">
    <div>
      <p className="text-xs uppercase tracking-wider text-ca-text-muted">Career outlook · C11 synthesis</p>
      <h2 id="career-predictive-outlook" className="mt-1 text-xl font-semibold text-ca-text">{outlook.headline}</h2>
    </div>
    <p className="text-sm leading-relaxed text-ca-text">{outlook.statement}</p>
    <div className="flex flex-wrap gap-2 text-xs">
      <span className="rounded-full border border-ca-border px-3 py-1 text-ca-text-muted">Confidence: {outlook.confidence}</span>
      {outlook.finalStatus && <span className="rounded-full border border-ca-border px-3 py-1 text-ca-text-muted">Status: {outlook.finalStatus}</span>}
      {outlook.finalDirection && <span className="rounded-full border border-ca-border px-3 py-1 text-ca-text-muted">Direction: {outlook.finalDirection}</span>}
      {outlook.finalStrength && <span className="rounded-full border border-ca-border px-3 py-1 text-ca-text-muted">Strength: {outlook.finalStrength}</span>}
    </div>
    <p className="text-xs text-ca-text-muted">Natal promise: {promise.strength} · {promise.confidence} confidence.</p>
    {promise.statement && <p className="text-sm text-ca-text-muted">{promise.statement}</p>}
    <p className="text-[11px] text-ca-text-muted">Sources: {outlook.provenance.sourceLayer} · {outlook.provenance.productAnalysisPath}; {promise.provenance.sourceLayer} · {promise.provenance.productAnalysisPath}</p>
  </section>
);
