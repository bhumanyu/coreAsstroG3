import React from 'react';
import type { ProductCareerPathwayAnalysis, ProductCareerPathwayModeAssessment } from '../../product/analysis/productAnalysisTypes';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface CareerPathwayComparisonSectionProps {
  readonly pathwayPotential?: ProductCareerPathwayAnalysis;
}

const diagnosticCopyKeys: Readonly<Record<string, string>> = {
  NATAL_PROMISE_NOT_ESTABLISHED: 'NATAL_PROMISE_NOT_ESTABLISHED',
  DASHA_ACTIVATION_NOT_ESTABLISHED: 'DASHA_ACTIVATION_NOT_ESTABLISHED',
  NO_LINKED_P2_09B_OUTCOME_CANDIDATE: 'NO_LINKED_P2_09B_OUTCOME_CANDIDATE',
  EMPLOYMENT_SERVICE_CANDIDATE_NOT_IDENTIFIED: 'EMPLOYMENT_SERVICE_CANDIDATE_NOT_IDENTIFIED',
  INDEPENDENT_BUSINESS_CANDIDATE_NOT_IDENTIFIED: 'INDEPENDENT_BUSINESS_CANDIDATE_NOT_IDENTIFIED',
  B02_OUTCOME_ANALYSIS_NOT_PROVIDED: 'B02_OUTCOME_ANALYSIS_NOT_PROVIDED',
  C11_FINAL_CONCLUSION_NOT_SUPPORTIVE: 'C11_FINAL_CONCLUSION_NOT_SUPPORTIVE',
  P2_09B_CANDIDATE_NOT_PROMOTED_WITHOUT_BOTH_PROMISE_AND_ACTIVATION:
    'P2_09B_CANDIDATE_NOT_PROMOTED_WITHOUT_BOTH_PROMISE_AND_ACTIVATION',
  OTHER_CAREER_CANDIDATE_NOT_CLASSIFIED_TO_EITHER_MODE: 'OTHER_CAREER_CANDIDATE_NOT_CLASSIFIED_TO_EITHER_MODE'
};

function ModePanel({ title, assessment, pathwayStatus }: {
  title: string;
  assessment: ProductCareerPathwayModeAssessment;
  pathwayStatus: ProductCareerPathwayAnalysis['status'];
}) {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  return (
    <article className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ca-text">{title}</h3>
        <span className="rounded-full border border-ca-border px-2 py-1 text-[11px] font-mono text-ca-text-muted">
          {assessment.status === 'NOT_IDENTIFIED' && pathwayStatus !== 'AVAILABLE'
            ? t('ui.pathways.incompleteAssessment')
            : enumLabel(tEnum, 'careerPathwayModeStatus', assessment.status)}
        </span>
      </header>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div><span className="block text-ca-text-muted">{t('ui.pathways.candidates')}</span><span className="text-ca-text">{assessment.candidateCount}</span></div>
        <div><span className="block text-ca-text-muted">{t('ui.pathways.supported')}</span><span className="text-ca-text">{assessment.supportedCandidateCount}</span></div>
        <div><span className="block text-ca-text-muted">{t('ui.pathways.conditional')}</span><span className="text-ca-text">{assessment.conditionalCandidateCount}</span></div>
      </div>
      {assessment.candidates.length > 0 ? assessment.candidates.map(candidate => (
        <div key={candidate.candidateId} className="border-t border-ca-border pt-3 space-y-1">
          <p className="text-xs font-semibold text-ca-text">{candidate.candidateId} · {enumLabel(tEnum, 'careerPathwayCandidateQualification', candidate.qualification)}</p>
          <p className="text-xs text-ca-text-muted">
            {candidate.timing.type === 'DASHA_PERIOD_WINDOW'
              ? `${t('ui.pathways.timing')}: ${candidate.timing.start ?? t('ui.pathways.startUnavailable')} — ${candidate.timing.end ?? t('ui.pathways.endUnavailable')}`
              : `${t('ui.pathways.timing')}: ${t('ui.pathways.untimed')}`}
          </p>
          <p className="text-xs text-ca-text-muted">{t('ui.pathways.counterSeverity')}: {enumLabel(tEnum, 'careerCounterIndicationSeverity', candidate.counterIndicationSeverity)}</p>
          {candidate.counterEvidenceOccurrenceIds.length > 0 && (
            <p className="text-xs text-amber-300">{t('ui.pathways.counterEvidenceAvailable', { defaultValue: 'Counter-indications are present; review the conditions before interpreting this pathway.' })}</p>
          )}
          <details className="border-t border-ca-border pt-2 text-[11px] text-ca-text-muted">
            <summary className="cursor-pointer">{t('ui.pathways.technicalDetail', { defaultValue: 'Technical evidence and provenance' })}</summary>
            <p className="mt-2">{t('ui.pathways.evidenceOccurrences')}: {candidate.supportingEvidenceOccurrenceIds.join(', ') || t('ui.pathways.notLinked')}</p>
            <p>{t('ui.pathways.rules')}: {candidate.ruleIds.join(', ') || t('ui.pathways.notLinked')}</p>
            <p>{t('ui.pathways.counterOccurrences')}: {candidate.counterEvidenceOccurrenceIds.join(', ') || t('ui.pathways.notLinked')}</p>
          </details>
        </div>
      )) : (
        <p className="text-xs text-ca-text-muted">{t('ui.pathways.noCandidate')}</p>
      )}
      <p className="text-[11px] text-ca-text-muted">
        {t('ui.pathways.execution')}: {enumLabel(tEnum, 'careerPathwayAssessment', assessment.practicalExecution)} · {t('ui.pathways.financialReadiness')}: {enumLabel(tEnum, 'careerPathwayAssessment', assessment.financialReadiness)} · {t('ui.pathways.personalPreference')}: {enumLabel(tEnum, 'careerPathwayAssessment', assessment.personalPreference)}
      </p>
    </article>
  );
}

export const CareerPathwayComparisonSection: React.FC<CareerPathwayComparisonSectionProps> = ({ pathwayPotential }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  if (!pathwayPotential) {
    return (
      <section id="career-pathways" aria-labelledby="career-pathways-heading" className="scroll-mt-6 rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-3">
        <h2 id="career-pathways-heading" className="text-base font-semibold text-ca-text">{t('ui.pathways.title')}</h2>
        <p className="text-sm text-ca-text-muted">{t('ui.pathways.unavailable')}</p>
      </section>
    );
  }
  const otherCareerCandidateCount = pathwayPotential.otherCareerCandidateCount;
  const hasOtherCareerCandidateCount =
    typeof otherCareerCandidateCount === 'number' &&
    Number.isInteger(otherCareerCandidateCount) &&
    otherCareerCandidateCount > 0;

  return (
    <section id="career-pathways" aria-labelledby="career-pathways-heading" className="scroll-mt-6 rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-4">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="career-pathways-heading" className="text-base font-semibold text-ca-text">{t('ui.pathways.title')}</h2>
          <span className="rounded-full border border-ca-border px-2 py-1 text-[11px] font-mono text-ca-text-muted">{enumLabel(tEnum, 'careerPathwayVerdict', pathwayPotential.verdict)}</span>
        </div>
        <p className="text-xs text-ca-text-muted">{pathwayPotential.statement}</p>
        <p className="text-xs text-ca-text-muted">{t('ui.pathways.status')}: {enumLabel(tEnum, 'careerPathwayStatus', pathwayPotential.status)} · {t('ui.pathways.confidence')}: {enumLabel(tEnum, 'careerPathwayAssessment', pathwayPotential.confidence.status)} · {t('ui.pathways.source')}: {pathwayPotential.sourceReasoningVersion} / {pathwayPotential.sourceMethodVersion}</p>
      </header>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ModePanel title={t('ui.pathways.employment')} assessment={pathwayPotential.employment} pathwayStatus={pathwayPotential.status} />
        <ModePanel title={t('ui.pathways.independent')} assessment={pathwayPotential.independent} pathwayStatus={pathwayPotential.status} />
      </div>
      {hasOtherCareerCandidateCount && (
        <p className="text-xs text-ca-text-muted">
          {t('ui.pathways.otherCareerCandidates', { count: otherCareerCandidateCount })}
        </p>
      )}
      {pathwayPotential.diagnostics.length > 0 && (
        <ul aria-label={t('ui.pathways.diagnostics')} className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted">
          {[...new Set(pathwayPotential.diagnostics)].map((diagnostic, index) => (
            <li key={`${diagnostic}-${index}`}>
              {t(`ui.pathways.diagnosticCopy.${diagnosticCopyKeys[diagnostic] ?? 'unknown'}`)}
            </li>
          ))}
        </ul>
      )}
      <div className="rounded-lg border border-amber-900/60 bg-amber-950/20 p-3 space-y-2">
        <p className="text-xs text-amber-200">{t('ui.pathways.disclaimer', { defaultValue: 'This compares chart-derived candidate modes only. It is not a recommendation, suitability assessment, employment forecast, or business-success prediction.' })}</p>
        <ul className="list-disc space-y-1 pl-4 text-xs text-ca-text-muted">
          {pathwayPotential.limitations.map((limitation, index) => <li key={index}>{limitation}</li>)}
        </ul>
      </div>
    </section>
  );
};
