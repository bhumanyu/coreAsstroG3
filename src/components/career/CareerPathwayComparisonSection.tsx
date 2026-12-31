import { careerDateFormat } from '../../product/analysis/careerPresentation/careerDateFormat';
import React from 'react';
import { CareerNatalPathwaySection } from './CareerNatalPathwaySection';
import type { ProductCareerPathwayAnalysis, ProductCareerPathwayModeAssessment, ProductCareerNatalPathwayAssessment } from '../../product/analysis/productAnalysisTypes';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import type { CareerExperienceDisplayMode } from '../../product/analysis/careerExperienceViewModel';
import { careerNarrativeText } from './careerFormat';

export interface CareerPathwayComparisonSectionProps {
  readonly pathwayPotential?: ProductCareerPathwayAnalysis;
  readonly natalPathways?: ProductCareerNatalPathwayAssessment;
  readonly displayMode?: CareerExperienceDisplayMode;
  readonly displayTimeZone?: string;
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

function ModePanel({ title, assessment, pathwayStatus, displayMode, displayTimeZone }: {
  title: string;
  assessment: ProductCareerPathwayModeAssessment;
  pathwayStatus: ProductCareerPathwayAnalysis['status'];
  displayMode: CareerExperienceDisplayMode;
  displayTimeZone: string;
}) {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  return (
    <article className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ca-text">{title}</h3>
        <span className="rounded-full border border-ca-border px-2 py-1 text-[11px] font-mono text-ca-text-muted">
          {assessment.status === 'NOT_IDENTIFIED' && pathwayStatus !== 'AVAILABLE'
            ? t('ui.pathways.incompleteAssessment')
            : careerStatusLabel(tEnum, 'careerPathwayModeStatus', assessment.status)}
        </span>
      </header>
      {displayMode === 'TECHNICAL' && <div className="grid grid-cols-3 gap-2 text-xs">
        <div><span className="block text-ca-text-muted">{t('ui.pathways.candidates')}</span><span className="text-ca-text">{assessment.candidateCount}</span></div>
        <div><span className="block text-ca-text-muted">{t('ui.pathways.supported')}</span><span className="text-ca-text">{assessment.supportedCandidateCount}</span></div>
        <div><span className="block text-ca-text-muted">{t('ui.pathways.conditional')}</span><span className="text-ca-text">{assessment.conditionalCandidateCount}</span></div>
      </div>}
      {assessment.candidates.length > 0 ? assessment.candidates.map(candidate => (
        <div key={candidate.candidateId} className="border-t border-ca-border pt-3 space-y-1">
          <p className="text-xs font-semibold text-ca-text">
            {displayMode === 'TECHNICAL' && <>{candidate.candidateId} · </>}
            {careerStatusLabel(tEnum, 'careerPathwayCandidateQualification', candidate.qualification)}
          </p>
          <p className="text-xs text-ca-text-muted">
            {candidate.timing.type === 'DASHA_PERIOD_WINDOW'
              ? `${t('ui.pathways.timing')}: ${careerDateFormat(candidate.timing.start, i18n.language, displayTimeZone, t('ui.pathways.startUnavailable'))} — ${careerDateFormat(candidate.timing.end, i18n.language, displayTimeZone, t('ui.pathways.endUnavailable'))}`
              : `${t('ui.pathways.timing')}: ${t('ui.pathways.untimed')}`}
          </p>
          <p className="text-xs text-ca-text-muted">{displayMode === 'TECHNICAL'
            ? `${t('ui.pathways.counterSeverity')}: ${careerStatusLabel(tEnum, 'careerCounterIndicationSeverity', candidate.counterIndicationSeverity)}`
            : t(`ui.pathways.counterQualificationNature.${candidate.counterIndicationSeverity}`, {
              defaultValue: t('ui.pathways.counterQualificationNature.FALLBACK')
            })}</p>
          {candidate.counterEvidenceOccurrenceIds.length > 0 && (
            <p className="text-xs text-amber-300">{t('ui.pathways.counterEvidenceAvailable')}</p>
          )}
          {displayMode === 'TECHNICAL' && (
            <details open className="border-t border-ca-border pt-2 text-[11px] text-ca-text-muted">
              <summary className="cursor-pointer">{t('ui.pathways.technicalDetail')}</summary>
              <p className="mt-2">{t('ui.pathways.evidenceOccurrences')}: {candidate.supportingEvidenceOccurrenceIds.join(', ') || t('ui.pathways.notLinked')}</p>
              <p>{t('ui.pathways.rules')}: {candidate.ruleIds.join(', ') || t('ui.pathways.notLinked')}</p>
              <p>{t('ui.pathways.counterOccurrences')}: {candidate.counterEvidenceOccurrenceIds.join(', ') || t('ui.pathways.notLinked')}</p>
              <p>{t('ui.pathways.source')}: {candidate.sourceEventId} · {candidate.opportunityId} · {candidate.activationId}</p>
            </details>
          )}
        </div>
      )) : (
        <p className="text-xs text-ca-text-muted">{t('ui.pathways.noCandidate')}</p>
      )}
      {displayMode === 'TECHNICAL' && <p className="text-[11px] text-ca-text-muted">
        {t('ui.pathways.execution')}: {careerStatusLabel(tEnum, 'careerPathwayAssessment', assessment.practicalExecution)} · {t('ui.pathways.financialReadiness')}: {careerStatusLabel(tEnum, 'careerPathwayAssessment', assessment.financialReadiness)} · {t('ui.pathways.personalPreference')}: {careerStatusLabel(tEnum, 'careerPathwayAssessment', assessment.personalPreference)}
      </p>}
    </article>
  );
}

export const CareerPathwayComparisonSection: React.FC<CareerPathwayComparisonSectionProps> = ({
  pathwayPotential,
  natalPathways,
  displayMode = 'FINDINGS',
  displayTimeZone = 'UTC'
}) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  const sectionId = technical ? 'career-pathways-technical' : 'career-pathways';
  const headingId = `${sectionId}-heading`;
  const pathwayStatement = pathwayPotential ? careerNarrativeText(pathwayPotential.statement, i18n.language) : undefined;
  if (!pathwayPotential) {
    return (
      <section id={sectionId} tabIndex={-1} aria-labelledby={headingId} className="scroll-mt-6 rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-3">
        <h2 id={headingId} className="text-base font-semibold text-ca-text">{t('ui.pathways.title')}</h2>
        {natalPathways && <CareerNatalPathwaySection assessment={natalPathways} technical={technical} />}
        <h3 className="text-sm font-semibold text-ca-text">{t('ui.natalPathways.b05Title')}</h3>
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
    <section id={sectionId} tabIndex={-1} aria-labelledby={headingId} className="scroll-mt-6 rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-4">
      <h2 id={headingId} className="text-base font-semibold text-ca-text">{t('ui.pathways.title')}</h2>
      {natalPathways && <CareerNatalPathwaySection assessment={natalPathways} technical={technical} />}
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('ui.natalPathways.b05Title')}</h3>
          <span className="rounded-full border border-ca-border px-2 py-1 text-[11px] font-mono text-ca-text-muted">{careerStatusLabel(tEnum, 'careerPathwayVerdict', pathwayPotential.verdict)}</span>
        </div>
        <p className="text-xs text-ca-text-muted">{t('ui.natalPathways.b05Boundary')}</p>
        {pathwayStatement && <p className="text-xs text-ca-text-muted">{pathwayStatement}</p>}
        <p className="text-xs text-ca-text-muted">{t('ui.pathways.status')}: {careerStatusLabel(tEnum, 'careerPathwayStatus', pathwayPotential.status)} · {t('ui.pathways.confidence')}: {careerStatusLabel(tEnum, 'careerPathwayAssessment', pathwayPotential.confidence.status)}</p>
        {technical && <p className="text-xs text-ca-text-muted">{t('ui.pathways.source')}: {pathwayPotential.sourceReasoningVersion} / {pathwayPotential.sourceMethodVersion}</p>}
      </header>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ModePanel title={t('ui.natalPathways.b05Employment')} assessment={pathwayPotential.employment} pathwayStatus={pathwayPotential.status} displayMode={displayMode} displayTimeZone={displayTimeZone} />
        <ModePanel title={t('ui.natalPathways.b05Independent')} assessment={pathwayPotential.independent} pathwayStatus={pathwayPotential.status} displayMode={displayMode} displayTimeZone={displayTimeZone} />
      </div>
      {!technical && <p className="text-xs text-ca-text-muted">{t('ui.pathways.executionNotAssessed')}</p>}
      {hasOtherCareerCandidateCount && (
        <p className="text-xs text-ca-text-muted">
          {technical
            ? t('ui.pathways.otherCareerCandidates', { count: otherCareerCandidateCount })
            : t('ui.pathways.otherCareerCandidatesPresent')}
        </p>
      )}
      {technical && pathwayPotential.diagnostics.length > 0 && (
        <ul aria-label={t('ui.pathways.diagnostics')} className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted">
          {[...new Set(pathwayPotential.diagnostics)].map((diagnostic, index) => (
            <li key={`${diagnostic}-${index}`}>
              {t(`ui.pathways.diagnosticCopy.${diagnosticCopyKeys[diagnostic] ?? 'unknown'}`)}
            </li>
          ))}
        </ul>
      )}
      {displayMode === 'FINDINGS' && <div className="rounded-lg border border-amber-900/60 bg-amber-950/20 p-3 space-y-2">
        <p className="text-xs text-amber-200">{t('ui.pathways.disclaimer')}</p>
        <ul className="list-disc space-y-1 pl-4 text-xs text-ca-text-muted">
          {pathwayPotential.limitations.map((limitation, index) => <li key={index}>{limitation}</li>)}
        </ul>
      </div>}
    </section>
  );
};
