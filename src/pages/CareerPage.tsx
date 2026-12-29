import { CareerNarrativeSection } from '../components/career/CareerNarrativeSection';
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
import { selectCareerInsightsViewModel } from '../product/analysis/careerInsightsViewModel';
import { CareerInsights } from '../components/career/CareerInsights';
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
  CareerNatalFoundationSection,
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
  const [displayTimeZone, setDisplayTimeZone] = useState('UTC');
  const [journeyAnnouncement, setJourneyAnnouncement] = useState('');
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
  const insightsViewModel = useMemo(
    () => analysis && viewModel
      ? selectCareerInsightsViewModel(analysis, viewModel, { language: i18n.language })
      : undefined,
    [analysis, viewModel, i18n.language]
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
      natalPathways: viewModel.natalPathways,
      eventTimeline: viewModel.eventTimeline,
      eventTimelineDiagnostics: viewModel.eventTimelineDiagnostics,
      analyticalAxes: viewModel.analyticalAxes,
      expression: viewModel.expression,
      d10: viewModel.d10,
      dasha: viewModel.dasha,
      evidenceExperience: evidenceExperience
        ? { coverage: evidenceExperience.coverage }
        : undefined
    }) : undefined,
    [viewModel, evidenceExperience]
  );

  const focusJourneyTarget = (stepId: CareerExperienceSectionId, layer: CareerExperienceLayer) => {
    const target = document.getElementById(stepId);
    if (!target) {
      const destination = experience?.journeySteps.find(step => step.id === stepId);
      console.warn('[CareerPage] Journey destination was not rendered', { stepId, layer });
      setJourneyAnnouncement(t('ui.journey.destinationUnavailable', {
        destination: destination ? t(destination.titleKey) : stepId
      }));
      layerTabRefs.current[layer]?.focus();
      return;
    }
    setJourneyAnnouncement('');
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
    focusJourneyTarget(stepId, activeLayer);
  }, [activeLayer, experience, t]);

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
      focusJourneyTarget(stepId, activeLayer);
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

  const openTechnical = () => {
    setActiveLayer('TECHNICAL_EVIDENCE');
    layerTabRefs.current.TECHNICAL_EVIDENCE?.focus();
  };
  const unavailableTiming = !viewModel.outcomeQualification || !viewModel.eventTimeline;
  const layerContent: Record<CareerExperienceLayer, React.ReactNode> = {
    INSIGHTS: insightsViewModel ? (
      <CareerInsights
        model={insightsViewModel}
        displayTimeZone={displayTimeZone}
        onOpenDetailedAnalysis={() => setActiveLayer('DETAILED_ANALYSIS')}
        onOpenTechnicalEvidence={openTechnical}
        onOpenReasoning={() => onNavigate?.('reasoning')}
      />
    ) : (
      <p className="text-sm text-ca-text-muted">{t('insights.unavailablePanel')}</p>
    ),
    DETAILED_ANALYSIS: (
      <>
        {viewModel.narrativeProjection && <CareerNarrativeSection projection={viewModel.narrativeProjection} mode="FINDINGS" />}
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
          <CareerDashaSection dasha={viewModel.dasha} displayTimeZone={displayTimeZone} />
          <CareerTransitSection transit={viewModel.transit} />
        </section>
        <section id="career-professions" tabIndex={-1} aria-label={t('sections.professions')} className="scroll-mt-6">
          <CareerProfessionStatusSection profession={viewModel.profession} displayMode="FINDINGS" />
        </section>
        {viewModel.natalFoundationSummary && (
          <CareerNatalFoundationSection
            foundation={viewModel.natalFoundation}
            summary={viewModel.natalFoundationSummary}
          />
        )}
        <CareerPathwayComparisonSection pathwayPotential={viewModel.pathwayPotential} natalPathways={viewModel.natalPathways} displayMode="FINDINGS" displayTimeZone={displayTimeZone} />
        {unavailableTiming && <aside className="rounded-2xl border border-ca-border bg-ca-surface/60 p-4 text-sm text-ca-text-muted space-y-2">
          <h3 className="font-semibold text-ca-text">{t('presentation.limitations')}</h3>
          {!viewModel.outcomeQualification && <section id="career-outcomes" tabIndex={-1} aria-label={t('ui.outcomes.title')}><p>{t('unavailable.outcome')}</p></section>}
          {!viewModel.eventTimeline && <section id="career-events" tabIndex={-1} aria-label={t('sections.events')}><p>{t('unavailable.timeline')}</p></section>}
          <button type="button" onClick={openTechnical} className="underline text-ca-primary focus-visible:outline focus-visible:outline-2">{t('presentation.detailsLink')}</button>
        </aside>}
        {viewModel.outcomeQualification && <section id="career-outcomes" tabIndex={-1} aria-label={t('ui.outcomes.title')} className="scroll-mt-6">
          <CareerOutcomeQualificationSection outcomeQualification={viewModel.outcomeQualification} displayMode="FINDINGS" displayTimeZone={displayTimeZone} />
        </section>}
        {viewModel.eventTimeline && <section id="career-events" tabIndex={-1} aria-label={t('sections.events')} className="scroll-mt-6">
          <CareerEventTimelineSection eventTimeline={viewModel.eventTimeline} diagnostics={viewModel.eventTimelineDiagnostics} displayMode="FINDINGS" displayTimeZone={displayTimeZone} />
        </section>}
        <CareerAnalyticalAxesSection axes={viewModel.analyticalAxes} displayMode="FINDINGS" displayTimeZone={displayTimeZone} />
        {predictiveReport && (
          <CareerPredictiveReport report={predictiveReport} displayMode="FINDINGS" showOutlookSummary={false} displayTimeZone={displayTimeZone} />
        )}
      </>
    ),
    TECHNICAL_EVIDENCE: (
      <>
        {viewModel.narrativeProjection && <CareerNarrativeSection projection={viewModel.narrativeProjection} mode="TECHNICAL" />}
        <section id="career-professions-technical" tabIndex={-1} aria-label={t('sections.professions')} className="scroll-mt-6">
          <CareerProfessionStatusSection profession={viewModel.profession} displayMode="TECHNICAL" />
        </section>
        <CareerPathwayComparisonSection pathwayPotential={viewModel.pathwayPotential} natalPathways={viewModel.natalPathways} displayMode="TECHNICAL" displayTimeZone={displayTimeZone} />
        <section id="career-outcomes-technical" tabIndex={-1} aria-label={t('ui.outcomes.title')} className="scroll-mt-6">
          {viewModel.outcomeQualification
            ? <CareerOutcomeQualificationSection outcomeQualification={viewModel.outcomeQualification} displayMode="TECHNICAL" displayTimeZone={displayTimeZone} />
            : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.outcome')}</div>}
        </section>
        <section id="career-events-technical" tabIndex={-1} aria-label={t('sections.events')} className="scroll-mt-6">
          {viewModel.eventTimeline
            ? <CareerEventTimelineSection eventTimeline={viewModel.eventTimeline} diagnostics={viewModel.eventTimelineDiagnostics} displayMode="TECHNICAL" displayTimeZone={displayTimeZone} />
            : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.timeline')}</div>}
        </section>
        <CareerAnalyticalAxesSection axes={viewModel.analyticalAxes} displayMode="TECHNICAL" displayTimeZone={displayTimeZone} />
        <section id="career-natal-foundation" tabIndex={-1} aria-label={t('ui.natalFoundation.title')} className="scroll-mt-6">
          <CareerNatalFoundationSection
            foundation={viewModel.natalFoundation}
            summary={viewModel.natalFoundationSummary}
            technical
          />
        </section>
        <section id="career-qualifications" tabIndex={-1} aria-label={t('ui.qualifications.title')} className="scroll-mt-6">
          <CareerQualificationsSection qualifications={viewModel.qualifications} />
        </section>
        <section id="career-evidence" tabIndex={-1} aria-label={t('sections.evidence')} className="scroll-mt-6 space-y-4 min-w-0 [overflow-wrap:anywhere]">
          <CareerEvidenceSection
            evidence={viewModel.evidence}
            evidenceDiagnostics={viewModel.evidenceDiagnostics}
            semanticGroups={viewModel.narrativeProjection?.groups}
            onOpenReasoning={() => onNavigate?.('reasoning')}
          />
          {evidenceExperience
            ? <EvidenceConfidencePanel model={evidenceExperience} />
            : <div className="rounded-2xl border border-ca-border bg-ca-surface/60 p-5 text-sm text-ca-text-muted">{t('unavailable.evidence')}</div>}
        </section>
        {predictiveReport && (
          <CareerPredictiveReport
            report={predictiveReport}
            displayMode="TECHNICAL"
            showOutlookSummary={false}
            displayTimeZone={displayTimeZone}
          />
        )}
      </>
    )
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex items-center gap-2 text-xs text-ca-text-muted">
        <label htmlFor="career-display-timezone">{t('presentation.displayTimezone')}</label>
        <select id="career-display-timezone" value={displayTimeZone} onChange={event => setDisplayTimeZone(event.target.value)}
          className="rounded-lg border border-ca-border bg-ca-surface px-2 py-1 text-ca-text">
          {['UTC', 'Asia/Kolkata', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Sydney'].map(zone =>
            <option key={zone} value={zone}>{zone}</option>)}
        </select>
      </div>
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
              onClick={() => {
                setJourneyAnnouncement('');
                setActiveLayer(layer.id);
              }}
              onKeyDown={event => handleLayerKeyDown(event, layer.id)}
              className="rounded-lg border border-ca-border px-3 py-2 text-sm text-ca-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 aria-selected:border-ca-primary aria-selected:bg-ca-primary/10"
            >
              {t(layer.labelKey)}
            </button>
          );
        })}
      </div>
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {journeyAnnouncement}
      </p>
      {experience.layers.map(layer => {
        const isActive = layer.id === activeLayer;
        const tabId = `career-layer-tab-${layer.id.toLowerCase().replace('_', '-')}`;
        const panelId = `career-layer-panel-${layer.id.toLowerCase().replace('_', '-')}`;
        return (
          <div
            key={layer.id}
            id={panelId}
            role="tabpanel"
            data-career-print-panel="true"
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
