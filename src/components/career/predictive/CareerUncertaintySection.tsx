import React from 'react';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';

export const CareerUncertaintySection: React.FC<{
  factors: CareerPredictiveReportViewModel['factors'];
  limitations: CareerPredictiveReportViewModel['limitations'];
}> = ({ factors, limitations }) => (
  <section aria-labelledby="career-predictive-uncertainty" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-4">
    <div>
      <h2 id="career-predictive-uncertainty" className="text-lg font-semibold text-ca-text">Supporting factors and limitations</h2>
      <p className="text-xs text-ca-text-muted">Evidence direction is preserved from canonical ProductAnalysis; unavailable evidence is not treated as adverse.</p>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-ca-text">Supporting factors ({factors.supporting.length})</h3>
        {factors.supporting.length ? <ul className="space-y-2">{factors.supporting.map(item => <li key={item.id} className="text-sm text-ca-text-muted">{item.statement}<span className="block text-[11px]">{item.direction} · {item.role} · {item.source} · {item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}{item.ruleId ? ` · ${item.ruleId}` : ''}</span></li>)}</ul> : <p className="text-sm text-ca-text-muted">No supporting evidence is projected in the available Career evidence.</p>}
      </div>
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-ca-text">Challenging factors ({factors.challenging.length})</h3>
        {factors.challenging.length ? <ul className="space-y-2">{factors.challenging.map(item => <li key={item.id} className="text-sm text-ca-text-muted">{item.statement}<span className="block text-[11px]">{item.direction} · {item.role} · {item.source} · {item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}{item.ruleId ? ` · ${item.ruleId}` : ''}</span></li>)}</ul> : <p className="text-sm text-ca-text-muted">No challenging evidence is projected in the available Career evidence.</p>}
      </div>
    </div>
    <div className="border-t border-ca-border pt-3 space-y-2">
      <h3 className="text-sm font-semibold text-ca-text">What remains uncertain</h3>
      {limitations.items.length ? <ul className="space-y-2">{limitations.items.map((item, index) => <li key={`${item.provenance.productAnalysisPath}-${index}`} className="text-sm text-ca-text-muted">{item.message}<span className="block text-[11px]">{item.provenance.sourceLayer} · {item.provenance.productAnalysisPath}</span></li>)}</ul> : <p className="text-sm text-ca-text-muted">No additional coverage limitations were projected by this report selector.</p>}
    </div>
    <p className="text-[11px] text-ca-text-muted">Supporting/challenging source: {factors.provenance.sourceLayer} · {factors.provenance.productAnalysisPath}. Limitation source: {limitations.provenance.productAnalysisPath}.</p>
  </section>
);
