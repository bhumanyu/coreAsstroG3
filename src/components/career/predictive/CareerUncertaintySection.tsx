import React from 'react';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';

export const CareerUncertaintySection: React.FC<{
  factors: CareerPredictiveReportViewModel['factors'];
  limitations: CareerPredictiveReportViewModel['limitations'];
}> = ({ factors, limitations }) => (
  <section aria-labelledby="career-predictive-uncertainty" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-4">
    <div>
      <h2 id="career-predictive-uncertainty" className="text-lg font-semibold text-ca-text">What supports or limits this assessment</h2>
      <p className="text-sm text-ca-text-muted">These factors are taken from the canonical Career evidence. Missing evidence is not treated as adverse.</p>
    </div>

    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-ca-text">Supporting factors ({factors.supporting.length})</h3>
        {factors.supporting.length ? (
          <ul className="space-y-3">
            {factors.supporting.map(item => (
              <li key={item.id} className="rounded-lg border border-ca-border/70 p-3">
                <p className="text-sm leading-relaxed text-ca-text">{item.statement}</p>
                <details className="mt-2 text-xs text-ca-text-muted">
                  <summary className="cursor-pointer">View technical evidence trace</summary>
                  <p className="mt-2">{item.direction} · {item.role} · {item.source}</p>
                  <p>{item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}</p>
                  <p>Occurrence: {item.id}{item.ruleId ? ` · Rule: ${item.ruleId}` : ''}</p>
                </details>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-ca-text-muted">No supporting factor is established in the supplied evidence.</p>}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-ca-text">Challenging factors ({factors.challenging.length})</h3>
        {factors.challenging.length ? (
          <ul className="space-y-3">
            {factors.challenging.map(item => (
              <li key={item.id} className="rounded-lg border border-ca-border/70 p-3">
                <p className="text-sm leading-relaxed text-ca-text">{item.statement}</p>
                <details className="mt-2 text-xs text-ca-text-muted">
                  <summary className="cursor-pointer">View technical evidence trace</summary>
                  <p className="mt-2">{item.direction} · {item.role} · {item.source}</p>
                  <p>{item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}</p>
                  <p>Occurrence: {item.id}{item.ruleId ? ` · Rule: ${item.ruleId}` : ''}</p>
                </details>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-ca-text-muted">No challenging factor is established in the supplied evidence.</p>}
      </div>
    </div>

    <div className="border-t border-ca-border pt-3 space-y-2">
      <h3 className="text-sm font-semibold text-ca-text">What remains uncertain</h3>
      {limitations.items.length ? (
        <ul className="space-y-2">
          {limitations.items.map((item, index) => (
            <li key={`${item.provenance.productAnalysisPath}-${index}`} className="text-sm text-ca-text-muted">
              {item.message}
              <details className="mt-1 text-xs">
                <summary className="cursor-pointer">View source</summary>
                <p className="mt-1">{item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}</p>
              </details>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-ca-text-muted">No additional coverage limitations were projected.</p>}
    </div>

    <details className="text-xs text-ca-text-muted">
      <summary className="cursor-pointer">View evidence collection provenance</summary>
      <p className="mt-2">{factors.provenance.sourceLayer} · {factors.provenance.productAnalysisPath}</p>
      <p>{limitations.provenance.sourceLayer} · {limitations.provenance.productAnalysisPath}</p>
    </details>
  </section>
);
