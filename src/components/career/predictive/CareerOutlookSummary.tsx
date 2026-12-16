import React from 'react';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';

export const CareerOutlookSummary: React.FC<{
  outlook: CareerPredictiveReportViewModel['outlook'];
  promise: CareerPredictiveReportViewModel['promise'];
}> = ({ outlook, promise }) => (
  <section aria-labelledby="career-predictive-outlook" className="rounded-2xl border border-ca-primary/30 bg-ca-surface p-5 space-y-4">
    <div className="space-y-1">
      <p className="text-xs uppercase tracking-wider text-ca-text-muted">Overall career assessment</p>
      <h2 id="career-predictive-outlook" className="text-xl font-semibold text-ca-text">{outlook.headline}</h2>
      <p className="text-sm leading-relaxed text-ca-text">{outlook.statement}</p>
    </div>

    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="rounded-full border border-ca-border px-3 py-1 text-ca-text-muted">Evidence confidence: {outlook.confidence}</span>
      <span className="rounded-full border border-ca-border px-3 py-1 text-ca-text-muted">Natal promise: {promise.strength}</span>
    </div>

    <details className="rounded-xl border border-ca-border/70 p-3 text-xs text-ca-text-muted">
      <summary className="cursor-pointer font-medium text-ca-text">View analytical classification and provenance</summary>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        {outlook.finalStatus && <div><dt className="font-medium">C11 final status</dt><dd>{outlook.finalStatus}</dd></div>}
        {outlook.finalDirection && <div><dt className="font-medium">C11 final direction</dt><dd>{outlook.finalDirection}</dd></div>}
        {outlook.finalStrength && <div><dt className="font-medium">C11 final strength</dt><dd>{outlook.finalStrength}</dd></div>}
        {outlook.conclusionHeadline && <div><dt className="font-medium">C11 conclusion headline</dt><dd>{outlook.conclusionHeadline}</dd></div>}
        {outlook.conclusionStatement && <div><dt className="font-medium">C11 conclusion statement</dt><dd>{outlook.conclusionStatement}</dd></div>}
        <div><dt className="font-medium">Confidence source</dt><dd>{outlook.confidenceProvenance.sourceLayer} · {outlook.confidenceProvenance.productAnalysisPath}</dd></div>
        <div><dt className="font-medium">Outlook source</dt><dd>{outlook.provenance.sourceLayer} · {outlook.provenance.productAnalysisPath}</dd></div>
        <div><dt className="font-medium">Natal promise source</dt><dd>{promise.provenance.sourceLayer} · {promise.provenance.productAnalysisPath}</dd></div>
      </dl>
    </details>
  </section>
);
