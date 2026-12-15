import React from 'react';
import type { CareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import { CareerOutlookSummary } from './CareerOutlookSummary';
import { CareerPeriodPredictions } from './CareerPeriodPredictions';
import { CareerEventTimelineNarrative } from './CareerEventTimelineNarrative';
import { CareerUncertaintySection } from './CareerUncertaintySection';

function professionStatusCopy(status: string): string {
  switch (status) {
    case 'AVAILABLE': return 'Qualified profession-family results are available.';
    case 'PARTIAL': return 'Some profession analysis is available, but the result remains incomplete.';
    case 'INSUFFICIENT_DATA': return 'The available evidence is insufficient to establish a profession family.';
    case 'UNAVAILABLE': return 'Profession-family analysis is unavailable for this result.';
    default: return 'Profession-family status: ' + status + '.';
  }
}

export const CareerPredictiveReport: React.FC<{
  report: CareerPredictiveReportViewModel;
}> = ({ report }) => {
  const noPathwayCandidates = report.development.pathwayVerdict === 'NO_MODE_CANDIDATE';

  return (
    <section aria-label="Career predictive report" className="space-y-4">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-[0.18em] text-ca-primary">Your career report</p>
        <h1 className="text-2xl font-bold text-ca-text">Career outlook and timing</h1>
        <p className="text-sm text-ca-text-muted">Based on the canonical career analysis as of {report.asOf}. The report explains established results and does not add predictions.</p>
      </header>

      <CareerOutlookSummary outlook={report.outlook} promise={report.promise} />

      <section aria-labelledby="career-development-summary" className="rounded-2xl border border-ca-border bg-ca-surface p-5 space-y-3">
        <div className="space-y-1">
          <h2 id="career-development-summary" className="text-lg font-semibold text-ca-text">Professional directions</h2>
          <p className="text-sm text-ca-text-muted">{professionStatusCopy(report.development.professionStatus)}</p>
        </div>

        {report.development.professionFamilies.length > 0 ? (
          <ul className="space-y-2">
            {report.development.professionFamilies.map(candidate => (
              <li key={candidate.candidateId} className="rounded-lg border border-ca-border/70 p-3">
                <p className="font-medium text-ca-text">{candidate.family}</p>
                <p className="text-xs text-ca-text-muted">Qualification: {candidate.d10Status}</p>
                <details className="mt-2 text-xs text-ca-text-muted">
                  <summary className="cursor-pointer">View candidate basis and provenance</summary>
                  <p className="mt-2">{candidate.basis} · Rule {candidate.ruleId}</p>
                  <p>{candidate.provenance.sourceLayer} · {candidate.provenance.productAnalysisPath}</p>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-ca-border/70 p-3 text-sm text-ca-text-muted">
            No profession family is established by the current B04 result. This is not evidence that professional potential is absent or that a particular occupation is unsuitable.
          </p>
        )}

        {report.development.pathwayStatus && (
          <div className="border-t border-ca-border pt-3 space-y-2">
            <h3 className="text-sm font-semibold text-ca-text">Employment and independent pathways</h3>
            {noPathwayCandidates ? (
              <p className="text-sm text-ca-text-muted">
                The current B02 output does not establish an employment/service or independent/business candidate. The comparison is therefore inconclusive; neither pathway is classified as unsuitable.
              </p>
            ) : (
              <p className="text-sm text-ca-text-muted">
                Pathway comparison status: {report.development.pathwayStatus}. {report.development.pathwayStatement ?? 'The result is limited to the explicit candidates supplied to B05.'}
              </p>
            )}
            <details className="text-xs text-ca-text-muted">
              <summary className="cursor-pointer">View B05 verdict and provenance</summary>
              <p className="mt-2">Verdict: {report.development.pathwayVerdict ?? 'Not supplied'}</p>
              <p>{report.development.pathwayProvenance?.sourceLayer} · {report.development.pathwayProvenance?.productAnalysisPath}</p>
            </details>
          </div>
        )}
        <details className="text-xs text-ca-text-muted">
          <summary className="cursor-pointer">View profession analysis provenance</summary>
          <p className="mt-2">{report.development.provenance.sourceLayer} · {report.development.provenance.productAnalysisPath}</p>
        </details>
      </section>

      <CareerPeriodPredictions periods={report.periods} asOf={report.asOf} />
      <CareerEventTimelineNarrative events={report.events} />
      <CareerUncertaintySection factors={report.factors} limitations={report.limitations} />
      <details className="rounded-xl border border-ca-border/70 p-3 text-xs text-ca-text-muted">
        <summary className="cursor-pointer font-medium text-ca-text">About report explanations</summary>
        <p className="mt-2">This report currently uses deterministic explanations. AI narrative is deferred until a section-scoped contract can restrict inputs to concluded results. AI cannot change or create career conclusions.</p>
      </details>
    </section>
  );
};
