import React from 'react';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import { CareerOutlookSummary } from './CareerOutlookSummary';
import { CareerPeriodPredictions } from './CareerPeriodPredictions';
import { CareerEventTimelineNarrative } from './CareerEventTimelineNarrative';
import { CareerUncertaintySection } from './CareerUncertaintySection';

export const CareerPredictiveReport: React.FC<{
  report: CareerPredictiveReportViewModel;
}> = ({ report }) => (
  <section aria-label="Career predictive report" className="space-y-4">
    <header className="space-y-1">
      <p className="text-xs uppercase tracking-[0.18em] text-ca-primary">Your career report</p>
      <h1 className="text-2xl font-bold text-ca-text">Career outlook and timing</h1>
      <p className="text-sm text-ca-text-muted">Deterministic interpretation of the available career analysis as of {report.asOf}. Explanations do not add predictions beyond the canonical results.</p>
    </header>
    <CareerOutlookSummary outlook={report.outlook} promise={report.promise} />
    <section aria-labelledby="career-development-summary" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-2">
      <h2 id="career-development-summary" className="text-lg font-semibold text-ca-text">Career development and professional domains</h2>
      <p className="text-sm text-ca-text-muted">Profession analysis: {report.development.professionStatus}. The families below are B04 profession candidates, not employment or business pathway verdicts.</p>
      {report.development.professionFamilies.length > 0
        ? <ul className="list-disc pl-5 text-sm text-ca-text">{report.development.professionFamilies.map(candidate => <li key={candidate.candidateId}>{candidate.family} <span className="text-xs text-ca-text-muted">({candidate.basis}; D10 {candidate.d10Status}; {candidate.ruleId})</span></li>)}</ul>
        : <p className="text-sm text-ca-text-muted">No profession family candidate is available from B04.</p>}
      {report.development.pathwayStatus && <p className="text-sm text-ca-text-muted">B05 pathway comparison: {report.development.pathwayStatus} · verdict {report.development.pathwayVerdict ?? 'not provided'}. {report.development.pathwayStatement ?? ''} <span className="text-[11px]">({report.development.pathwayProvenance?.sourceLayer} · {report.development.pathwayProvenance?.productAnalysisPath})</span></p>}
      <p className="text-[11px] text-ca-text-muted">Sources: {report.development.provenance.sourceLayer} · {report.development.provenance.productAnalysisPath}; B05 · career.pathwayPotential.</p>
    </section>
    <CareerPeriodPredictions periods={report.periods} asOf={report.asOf} />
    <CareerEventTimelineNarrative events={report.events} />
    <CareerUncertaintySection factors={report.factors} limitations={report.limitations} />
    <p className="text-xs text-ca-text-muted">AI explanation is not currently applied to this report: the existing career AI task consumes a broader evidence context, which is not a concluded-results-only input contract. Deterministic template explanations are used so provider availability cannot remove or alter report content.</p>
  </section>
);
