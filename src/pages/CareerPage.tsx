/**
 * Career Page (P-UI-04 / D05)
 *
 * Guided presentation over canonical ProductAnalysis. Does not calculate
 * astrology, score, profession fit, Dasha timing, or event outcomes.
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EvidenceConfidencePanel } from '../components/lifeAnalysis/EvidenceConfidencePanel';
import { selectEvidenceExperience } from '../product/analysis/evidenceExperienceViewModel';
import type { ProductAnalysisState } from '../app/AppState';
import type { AppPage } from '../app/navigation/navigationTypes';
import type { RouteParams } from '../app/routing/routes';
import { selectCareerViewModel } from '../product/analysis/careerViewModel';
import {
  selectCareerExperienceViewModel,
  type CareerExperienceLayer,
  type CareerExperienceSectionId
} from '../product/analysis/careerExperienceViewModel';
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
  const [activeLayer, setActiveLayer] = useState<CareerExperienceLayer>('INSIGHTS');
  const pendingJourneyTarget = useRef<CareerExperienceSectionId | null>(null);
  const layerTabRefs = useRef<Record<CareerExperienceLayer, HTMLButtonElement | null>>({
    INSIGHTS: null,
    DETAILED_ANALYSIS: null,
    TECHNICAL_EVIDENCE: null
  });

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
  const experience = useMemo(
    () => viewModel ? selectCareerExperienceViewModel({
      profession: viewModel.profession,
      pathwayPotential: viewModel.pathwayPotential,
      eventTimeline: viewModel.eventTimeline,
      eventTimelineDiagnostics: viewModel.eventTimelineDiagnostics,
      analyticalAxes: viewModel.analyticalAxes,
      expression: viewModel.expression,
      d10: viewModel.d10,
      dasha: viewModel.dasha,
      hasEvidenceExperience: Boolean(evidenceExperience)
    }) : undefined,
    [viewModel, evidenceExperience]
  );

  const focusJourneyTarget = (stepId: CareerExperienceSectionId) => {
    const target = document.getElementById(stepId);
    if (!target) {
      throw new Error(`Career journey target was not rendered: ${stepId}`);
    }
    target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  };

  useLayoutEffect(() => {
    const stepId = pendingJourneyTarget.current;
    if (!stepId || !experience) return;
    const destination = experience.journeySteps.find(step => step.id === stepId);
    if (!destination) {
      throw new Error(`Career journey step was not projected: ${stepId}`);
    }
    if (destination.layer !== activeLayer) return;
    pendingJourneyTarget.current = null;
    focusJourneyTarget(stepId);
  }, [activeLayer, experience]);

  if (status === 'ERROR' && !analysis) {
    return <CareerErrorState errorMessage={errorMessage} onRetry={onRetry} />;
  }
  if (status === 'LOADING' || (status === 'IDLE' && !analysis)) {
    return <CareerLoadingState />;
  }
  if (!analysis || !viewModel) {
    return <CareerUnavailableState onRetry={onRetry} />;
  }

  if (!experience) {
    throw new Error('Career experience projection is unavailable for a ready analysis');
  }

  const navigateToJourneyStep = (stepId: CareerExperienceSectionId) => {
    const destination = experience.journeySteps.find(step => step.id === stepId);
    if (!destination) {
      throw new Error(`Career journey step was not projected: ${stepId}`);
    }
    pendingJourneyTarget.current = stepId;
    if (destination.layer === activeLayer) {
      pendingJourneyTarget.current = null;
      focusJourneyTarget(stepId);
      return;
    }
    setActiveLayer(destination.layer);
  };

  const handleLayerKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentLayer: CareerExperienceLayer
  ) => {
    const currentIndex = experience.layers.findIndex(layer => layer.id === currentLayer);
    const nextIndex = event.key === 'ArrowRight'
      ? (currentIndex + 1) % experience.layers.length
      : event.key === 'ArrowLeft'
        ? (currentIndex + experience.layers.length - 1) % experience.layers.length
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? experience.layers.length - 1
            : -1;
    if (nextIndex < 0) return;
    event.preventDefault();
    const nextLayer = experience.layers[nextIndex].id;
    setActiveLayer(nextLayer);
    layerTabRefs.current[nextLayer]?.focus();
  };

  const layerContent: Record<CareerExperienceLayer, React.ReactNode> = {
    INSIGHTS: (
      <>
        <section id="career-overview" tabIndex={-1} aria-label={t('sections.overview')} className="scroll-mt-6 space-y-4">
          <CareerHero hero={viewModel.hero} />
          <CareerJourney steps={experience.journeySteps} onNavigate={navigateToJourneyStep} />
        </section>
        <CareerConclusionSection
          conclusion={viewModel.conclusion}
          onOpenReasoning={() => onNavigate?.('reasoning')}
        />
        <section id="career-promise" tabIndex={-1} aria-label={t('sections.promise')} className="scroll-mt-6">
          <CareerPromiseSection promise={viewModel.promise} />
        </section>
        {viewModel.integratedInterpretation ? (
          <CareerIntegratedInterpretationSection interpretation={viewModel.integratedInterpretation} />
        ) : null}
      </>
    ),
    DETAILED_ANALYSIS: (
      <>
        <section id="career-expressions" tabIndex={-1} aria-label={t('sections.expressions')} className="scroll-mt-6">
          <CareerExpressionSection expression={viewModel.expression} />
        </section>
        <section id="career-d10" tabIndex={-1} aria-label={t('sections.d10')} className="scroll-mt-6">
          <CareerD10Section
            d10={viewModel.d10}
            onOpenD10Chart={onNavigate ? () => onNavigate('divisional', { varga: 'D10' }) : undefined}
          />
        </section>
        <section id="career-activation" tabIndex={-1} aria-label={t('sections.activation')} className="scroll-mt-6 space-y-4">
          <CareerDashaSection dasha={viewModel.dasha} />
          <CareerTransitSection transit={viewModel.transit} />
        </section>
      </>
    ),
    TECHNICAL_EVIDENCE: (
      <>
        <section id="career-professions" tabIndex={-1} aria-label={t('sections.professions')} className="scroll-mt-6">
          <CareerProfessionStatusSection profession={viewModel.profession} />
        </section>
        <CareerPathwayComparisonSection pathwayPotential={viewModel.pathwayPotential} />
        <section id="career-events" tabIndex={-1} aria-label={t('sections.events')} className="scroll-mt-6 space-y-4">
          {viewModel.outcomeQualification
            ? <CareerOutcomeQualificationSection outcomeQualification={viewModel.outcomeQualification} />
            : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.outcome')}</div>}
          {viewModel.eventTimeline
            ? <CareerEventTimelineSection eventTimeline={viewModel.eventTimeline} diagnostics={viewModel.eventTimelineDiagnostics} />
            : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.timeline')}</div>}
        </section>
        <CareerAnalyticalAxesSection axes={viewModel.analyticalAxes} />
        <section id="career-qualifications" tabIndex={-1} aria-label={t('ui.qualifications.title')} className="scroll-mt-6">
          <CareerQualificationsSection qualifications={viewModel.qualifications} />
        </section>
        <section id="career-evidence" tabIndex={-1} aria-label={t('sections.evidence')} className="scroll-mt-6 space-y-4">
          <CareerEvidenceSection
            evidence={viewModel.evidence}
            onOpenReasoning={() => onNavigate?.('reasoning')}
          />
          {evidenceExperience
            ? <EvidenceConfidencePanel model={evidenceExperience} />
            : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.evidence')}</div>}
        </section>
        {predictiveReport && (
          <CareerPredictiveReport
            report={predictiveReport}
            showOutlookSummary={false}
          />
        )}
      </>
    )
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div role="tablist" aria-label={t('ui.experienceLayer.aria')} className="flex flex-wrap gap-2 border-b border-ca-border pb-3">
        {experience.layers.map(layer => {
          const selected = layer.id === activeLayer;
          const tabId = `career-layer-tab-${layer.id.toLowerCase().replace('_', '-')}`;
          const panelId = `career-layer-panel-${layer.id.toLowerCase().replace('_', '-')}`;
          return (
            <button
              key={layer.id}
              ref={element => { layerTabRefs.current[layer.id] = element; }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveLayer(layer.id)}
              onKeyDown={event => handleLayerKeyDown(event, layer.id)}
              className="rounded-lg border border-ca-border px-3 py-2 text-sm text-ca-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 aria-selected:border-ca-primary aria-selected:bg-ca-primary/10"
            >
              {t(layer.labelKey)}
            </button>
          );
        })}
      </div>
      {experience.layers.map(layer => {
        const isActive = layer.id === activeLayer;
        const tabId = `career-layer-tab-${layer.id.toLowerCase().replace('_', '-')}`;
        const panelId = `career-layer-panel-${layer.id.toLowerCase().replace('_', '-')}`;
        return (
          <div
            key={layer.id}
            id={panelId}
            role="tabpanel"
            aria-labelledby={tabId}
            aria-label={t(layer.panelLabelKey)}
            tabIndex={-1}
            hidden={!isActive}
            className="space-y-6"
          >
            {layerContent[layer.id]}
          </div>
        );
      })}
    </main>
  );
};
