/**
 * Career Page (P-UI-04 / D05)
 *
 * Guided presentation over canonical ProductAnalysis. Does not calculate
 * astrology, score, profession fit, Dasha timing, or event outcomes.
 */
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { EvidenceConfidencePanel } from '../components/lifeAnalysis/EvidenceConfidencePanel';
import { selectEvidenceExperience } from '../product/analysis/evidenceExperienceViewModel';
import type { ProductAnalysisState } from '../app/AppState';
import type { AppPage } from '../app/navigation/navigationTypes';
import type { RouteParams } from '../app/routing/routes';
import { selectCareerViewModel } from '../product/analysis/careerViewModel';
import { selectCareerPredictiveReportViewModel } from '../product/analysis/careerPredictiveReportViewModel';
import { CareerPredictiveReport } from '../components/career/predictive/CareerPredictiveReport';
import { resolveUserFacingCopy } from '../product/life-analysis/userFacingInterpretation';
import {
  CareerHero,
  CareerPromiseSection,
  CareerExpressionSection,
  CareerD10Section,
  CareerDashaSection,
  CareerTransitSection,
  CareerQualificationsSection,
  CareerEvidenceSection,
  CareerConclusionSection,
  CareerIntegratedInterpretationSection,
  CareerProfessionStatusSection,
  CareerOutcomeQualificationSection,
  CareerEventTimelineSection,
  CareerLoadingState,
  CareerUnavailableState,
  CareerErrorState,
  CareerJourney,
  CareerAnalyticalAxesSection,
  CareerPathwayComparisonSection
} from '../components/career';

export interface CareerPageProps {
  readonly productAnalysisState?: ProductAnalysisState;
  readonly onRetry?: () => void;
  readonly onNavigate?: (page: AppPage, params?: RouteParams) => void;
}

export const CareerPage: React.FC<CareerPageProps> = ({
  productAnalysisState,
  onRetry,
  onNavigate
}) => {
  const { t, i18n } = useTranslation('career');
  const status = productAnalysisState?.status;
  const analysis = productAnalysisState?.analysis;
  const errorMessage = productAnalysisState?.error;

  const viewModel = useMemo(
    () => (analysis
      ? selectCareerViewModel(analysis, resolveUserFacingCopy(i18n.language))
      : undefined),
    [analysis, i18n.language]
  );
  const predictiveReport = useMemo(
    () => (analysis && viewModel
      ? selectCareerPredictiveReportViewModel(analysis, viewModel)
      : undefined),
    [analysis, viewModel]
  );
  const evidenceExperience = useMemo(
    () => (analysis && viewModel
      ? selectEvidenceExperience(analysis, 'CAREER', viewModel.confidenceCompleteness)
      : undefined),
    [analysis, viewModel]
  );

  if (status === 'ERROR' && !analysis) {
    return <CareerErrorState errorMessage={errorMessage} onRetry={onRetry} />;
  }
  if (status === 'LOADING' || (status === 'IDLE' && !analysis)) {
    return <CareerLoadingState />;
  }
  if (!analysis || !viewModel) {
    return <CareerUnavailableState onRetry={onRetry} />;
  }

  const professionDiagnostics = viewModel.profession.ranking.diagnostics;
  const professionState = professionDiagnostics.includes('PROFESSION_ANALYSIS_NOT_PROVIDED')
    ? 'ABSENT' as const
    : professionDiagnostics.includes('NO_PROFESSION_FAMILY_CANDIDATES_AVAILABLE')
      ? 'EXECUTED_NO_CANDIDATES' as const
      : professionDiagnostics.includes('D1_NATAL_PROMISE_NOT_ESTABLISHED')
        && viewModel.profession.candidates.length > 0
        ? 'QUALIFICATION_BLOCKED' as const
        : viewModel.profession.ranking.status === 'AVAILABLE'
    && viewModel.profession.status === 'COMPLETE'
    ? 'AVAILABLE' as const
    : viewModel.profession.ranking.status === 'PARTIAL'
      || viewModel.profession.status === 'PARTIAL'
      ? 'PARTIAL' as const
      : 'UNAVAILABLE' as const;
  const pathwayState = !viewModel.pathwayPotential
    ? 'ABSENT' as const
    : viewModel.pathwayPotential.status === 'AVAILABLE'
    ? 'AVAILABLE' as const
    : viewModel.pathwayPotential?.status === 'PARTIAL' || viewModel.pathwayPotential?.status === 'UNRESOLVED'
      ? 'PARTIAL' as const
      : 'UNAVAILABLE' as const;
  const eventState = !viewModel.eventTimeline
    ? 'ABSENT' as const
    : viewModel.eventTimelineDiagnostics.includes('NO_P2_09B_SOURCE_WINDOWS_AVAILABLE')
      ? 'EXECUTED_NO_CANDIDATES' as const
      : viewModel.eventTimeline.genericWindows.length === 0
        && viewModel.eventTimelineDiagnostics.includes('UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED')
        ? 'QUALIFICATION_BLOCKED' as const
        : viewModel.eventTimeline.status === 'GENERIC_WINDOWS_ONLY'
          && viewModel.eventTimeline.genericWindows.length > 0
          ? 'AVAILABLE' as const
          : viewModel.eventTimeline.status === 'PARTIAL'
            ? 'PARTIAL' as const
            : 'UNAVAILABLE' as const;
  const axesState = !viewModel.analyticalAxes
    ? 'ABSENT' as const
    : (() => {
      // Sustainability is deliberately excluded: it is NOT_ASSESSED by design, not missing coverage.
      const assessedAxes = [
        viewModel.analyticalAxes.promise,
        viewModel.analyticalAxes.activation,
        viewModel.analyticalAxes.risk,
        viewModel.analyticalAxes.timing
      ];
      const allAvailable = assessedAxes.every(axis => axis.status === 'AVAILABLE');
      const hasPartialCoverage = assessedAxes.some(axis => axis.status === 'AVAILABLE' || axis.status === 'PARTIAL');
      const allBlocked = assessedAxes.every(axis => axis.status === 'BLOCKED');

      if (allAvailable) return 'AVAILABLE' as const;
      if (allBlocked) return 'QUALIFICATION_BLOCKED' as const;
      if (hasPartialCoverage) return 'PARTIAL' as const;
      return 'UNAVAILABLE' as const;
    })();

  const expressionState = viewModel.expression.status === 'ABSENT'
    ? 'ABSENT' as const
    : viewModel.expression.status === 'EXECUTED_NO_CANDIDATES'
      ? 'EXECUTED_NO_CANDIDATES' as const
      : viewModel.expression.candidates.length > 0
      && viewModel.expression.candidates.every(candidate => candidate.qualificationStatus === 'NOT_APPLICABLE')
      ? 'NOT_ASSESSED' as const
      : viewModel.expression.candidates.length > 0
        && !viewModel.expression.candidates.some(candidate => candidate.qualificationStatus === 'QUALIFIED')
        ? 'QUALIFICATION_BLOCKED' as const
        : viewModel.expression.candidates.some(candidate => candidate.qualificationStatus !== 'QUALIFIED')
          ? 'PARTIAL' as const
          : 'AVAILABLE' as const;

  const journeySteps = [
    { id: 'career-overview', title: t('journey.overview'), description: t('journey.overviewDescription'), state: 'AVAILABLE' as const },
    { id: 'career-promise', title: t('journey.promise'), description: t('journey.promiseDescription'), state: 'AVAILABLE' as const },
    { id: 'career-expressions', title: t('journey.expressions'), description: t('journey.expressionsDescription'), state: expressionState },
    { id: 'career-professions', title: t('journey.professions'), description: t('journey.professionsDescription'), state: professionState },
    { id: 'career-pathways', title: t('journey.pathways'), description: t('journey.pathwaysDescription'), state: pathwayState },
    { id: 'career-d10', title: t('journey.d10'), description: t('journey.d10Description'), state: viewModel.d10.relationship === 'UNAVAILABLE' ? 'UNAVAILABLE' as const : viewModel.d10.relationship === 'PARTIALLY_CONFIRMS' ? 'PARTIAL' as const : 'AVAILABLE' as const },
    { id: 'career-activation', title: t('journey.dashaAnalysis', { defaultValue: 'Dasha analysis' }), description: t('journey.dashaAnalysisDescription', { defaultValue: 'Availability of the C9 Dasha-period analysis; separate from the B01 Activation axis.' }), state: viewModel.dasha.status === 'AVAILABLE' ? 'AVAILABLE' as const : viewModel.dasha.status === 'PARTIAL' ? 'PARTIAL' as const : 'UNAVAILABLE' as const },
    { id: 'career-events', title: t('journey.events'), description: t('journey.eventsDescription'), state: eventState },
    { id: 'career-risks', title: t('journey.risks'), description: t('journey.risksDescription'), state: axesState },
    { id: 'career-evidence', title: t('journey.evidence'), description: t('journey.evidenceDescription'), state: evidenceExperience ? 'AVAILABLE' as const : 'UNAVAILABLE' as const }
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {predictiveReport && <CareerPredictiveReport report={predictiveReport} />}
      <section id="career-overview" aria-label={t('sections.overview')} className="scroll-mt-6 space-y-4">
        <CareerHero hero={viewModel.hero} />
        <CareerJourney steps={journeySteps} />
      </section>

      <section id="career-promise" aria-label={t('sections.promise')} className="scroll-mt-6 space-y-4">
        <CareerPromiseSection promise={viewModel.promise} />
      </section>

      <section id="career-expressions" aria-label={t('sections.expressions')} className="scroll-mt-6 space-y-4">
        <CareerExpressionSection expression={viewModel.expression} />
      </section>

      <section id="career-professions" aria-label={t('sections.professions')} className="scroll-mt-6 space-y-4">
        <CareerProfessionStatusSection profession={viewModel.profession} />
      </section>

      <CareerPathwayComparisonSection pathwayPotential={viewModel.pathwayPotential} />

      <section id="career-d10" aria-label={t('sections.d10')} className="scroll-mt-6 space-y-4">
        <CareerD10Section
          d10={viewModel.d10}
          onOpenD10Chart={onNavigate ? () => onNavigate('divisional', { varga: 'D10' }) : undefined}
        />
      </section>

      <section id="career-activation" aria-label={t('sections.activation')} className="scroll-mt-6 space-y-4">
        <CareerDashaSection dasha={viewModel.dasha} />
        <CareerTransitSection transit={viewModel.transit} />
      </section>

      <section id="career-events" aria-label={t('sections.events')} className="scroll-mt-6 space-y-4">
        {viewModel.outcomeQualification
          ? <CareerOutcomeQualificationSection outcomeQualification={viewModel.outcomeQualification} />
          : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.outcome')}</div>}
        {viewModel.eventTimeline
          ? <CareerEventTimelineSection eventTimeline={viewModel.eventTimeline} diagnostics={viewModel.eventTimelineDiagnostics} />
          : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.timeline')}</div>}
      </section>

      <CareerConclusionSection
        conclusion={viewModel.conclusion}
        onOpenReasoning={() => onNavigate?.('reasoning')}
      />

      {viewModel.integratedInterpretation ? (
        <CareerIntegratedInterpretationSection
          interpretation={viewModel.integratedInterpretation}
        />
      ) : null}

      <section aria-label={t('sections.risks')} className="scroll-mt-6 space-y-4">
        <CareerAnalyticalAxesSection axes={viewModel.analyticalAxes} />
        <CareerQualificationsSection qualifications={viewModel.qualifications} />
      </section>

      <section id="career-evidence" aria-label={t('sections.evidence')} className="scroll-mt-6 space-y-4">
        <CareerEvidenceSection
          evidence={viewModel.evidence}
          onOpenReasoning={() => onNavigate?.('reasoning')}
        />
        {evidenceExperience
          ? <EvidenceConfidencePanel model={evidenceExperience} />
          : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.evidence')}</div>}
      </section>

    </main>
  );
};
