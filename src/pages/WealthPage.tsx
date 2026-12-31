/**
 * Wealth Page (P-UI-05 / D06)
 *
 * Pure guided presentation over canonical ProductAnalysis.
 * CW-05 remains the only Wealth conclusion authority. No astrology,
 * financial metric, suitability, D2 or lifecycle calculations occur here.
 */
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../i18n/enumLabels';
import { EvidenceConfidencePanel } from '../components/lifeAnalysis/EvidenceConfidencePanel';
import { selectEvidenceExperience } from '../product/analysis/evidenceExperienceViewModel';
import type { ProductAnalysisState } from '../app/AppState';
import type { AppPage } from '../app/navigation/navigationTypes';
import { selectWealthViewModel } from '../product/analysis/wealthViewModel';
import { resolveUserFacingCopy } from '../product/life-analysis/userFacingInterpretation';
import {
  WealthHero,
  WealthOverallSection,
  WealthDimensionsSection,
  WealthD2Section,
  WealthDashaSection,
  WealthTransitSection,
  WealthSpeculativeRiskSection,
  WealthLifecycleSection,
  WealthQualificationsSection,
  WealthEvidenceSection,
  WealthConclusionSection,
  WealthLoadingState,
  WealthUnavailableState,
  WealthErrorState,
  WealthJourney,
  WealthFinancialFactsSection
} from '../components/wealth';
import { journeyStateForStatus, combineJourneyStates } from '../components/wealth/wealthFormat';
import { WealthFinancialFactsManager } from '../components/wealth/WealthFinancialFactsManager';

export interface WealthPageProps {
  readonly productAnalysisState?: ProductAnalysisState;
  readonly onRetry?: () => void;
  readonly onNavigate?: (page: AppPage) => void;
}

export const WealthPage: React.FC<WealthPageProps> = ({
  productAnalysisState,
  onRetry,
  onNavigate
}) => {
  const { t, i18n } = useTranslation('wealth');
  const status = productAnalysisState?.status;
  const analysis = productAnalysisState?.analysis;
  const errorMessage = productAnalysisState?.error;

  const viewModel = useMemo(
    () => (analysis
      ? selectWealthViewModel(analysis, resolveUserFacingCopy(i18n.language))
      : undefined),
    [analysis, i18n.language]
  );
  const evidenceExperience = useMemo(
    () => (analysis && viewModel
      ? selectEvidenceExperience(analysis, 'WEALTH', viewModel.confidenceCompleteness)
      : undefined),
    [analysis, viewModel]
  );

  if (status === 'ERROR' && !analysis) {
    return <WealthErrorState errorMessage={errorMessage} onRetry={onRetry} />;
  }
  if (status === 'LOADING' || (status === 'IDLE' && !analysis)) {
    return <WealthLoadingState />;
  }
  if (!analysis || !viewModel) {
    return <WealthUnavailableState onRetry={onRetry} />;
  }

  const timingState = combineJourneyStates([journeyStateForStatus(viewModel.dasha.status), journeyStateForStatus(viewModel.transit.status)]);
  const overviewState = combineJourneyStates([journeyStateForStatus(viewModel.overall.status), journeyStateForStatus(viewModel.overall.promise), journeyStateForStatus(viewModel.overall.confidence)]);
  // The validated projection groups indications separately from real-world facts.
  // Dataset availability alone can mean only an astrological indication exists.
  const usableFacts = viewModel.financialData.classificationValid
    ? viewModel.financialData.items.filter(item => item.group === 'FINANCIAL_FACT' && item.availability === 'AVAILABLE').length
    : 0;
  const financialState = usableFacts === 0 ? 'UNAVAILABLE' as const
    : viewModel.financialData.unavailableCount > 0 || viewModel.financialData.indicationCount > 0 ? 'PARTIAL' as const : 'AVAILABLE' as const;
  // Suitability is deliberately unavailable in this product. Even when chart-derived
  // propensity or factual exposure exists, the risk section is therefore only partial.
  const hasRiskInputs = viewModel.riskAndSuitability.actualExposure === 'AVAILABLE'
    || viewModel.riskAndSuitability.tradingHistory === 'AVAILABLE'
    || viewModel.speculativePropensity.status !== 'INSUFFICIENT_DATA';
  const riskState = hasRiskInputs ? 'PARTIAL' as const : 'UNAVAILABLE' as const;

  const steps = [
    { id: 'wealth-overview', title: t('journey.overview'), description: t('journey.overviewDescription'), state: overviewState },
    { id: 'wealth-accumulation', title: t('journey.accumulation'), description: t('journey.accumulationDescription'), state: journeyStateForStatus(viewModel.dimensions.accumulation.status) },
    { id: 'wealth-gains', title: t('journey.gains'), description: t('journey.gainsDescription'), state: journeyStateForStatus(viewModel.dimensions.gains.status) },
    { id: 'wealth-fortune', title: t('journey.fortune'), description: t('journey.fortuneDescription'), state: journeyStateForStatus(viewModel.dimensions.fortune.status) },
    { id: 'wealth-speculation', title: t('journey.speculation'), description: t('journey.speculationDescription'), state: journeyStateForStatus(viewModel.dimensions.speculation.status) },
    { id: 'wealth-financial-facts', title: t('journey.financialFacts'), description: t('journey.financialFactsDescription'), state: financialState },
    { id: 'wealth-d2', title: t('journey.d2'), description: t('journey.d2Description'), state: journeyStateForStatus(viewModel.d2.relationship) },
    { id: 'wealth-timing', title: t('journey.timing'), description: t('journey.timingDescription'), state: timingState },
    { id: 'wealth-risk', title: t('journey.risk'), description: t('journey.riskDescription'), state: riskState },
    { id: 'wealth-evidence', title: t('journey.evidence'), description: t('journey.evidenceDescription'), state: viewModel.evidence.length > 0 ? 'AVAILABLE' as const : 'UNAVAILABLE' as const }
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <section id="wealth-overview" aria-label={t('sections.overview')} className="scroll-mt-6 space-y-4">
        <WealthHero hero={viewModel.hero} />
        <WealthJourney steps={steps} />
        <WealthOverallSection overall={viewModel.overall} />
      </section>

      <section aria-label={t('sections.dimensions')} className="scroll-mt-6 space-y-4">
        <WealthDimensionsSection dimensions={viewModel.dimensions} />
      </section>

      <section id="wealth-speculative-risk" aria-label={t('sections.speculation')} className="scroll-mt-6 space-y-4">
        <WealthSpeculativeRiskSection speculativePropensity={viewModel.speculativePropensity} riskAndSuitability={viewModel.riskAndSuitability} />
      </section>

      <WealthFinancialFactsSection financialData={viewModel.financialData} />
      <WealthFinancialFactsManager />

      <section id="wealth-d2" aria-label={t('sections.d2')} className="scroll-mt-6 space-y-4">
        <WealthD2Section d2={viewModel.d2} />
      </section>

      <section id="wealth-timing" aria-label={t('sections.timing')} className="scroll-mt-6 space-y-4">
        <WealthDashaSection dasha={viewModel.dasha} />
        <WealthTransitSection transit={viewModel.transit} />
        <WealthLifecycleSection lifecycle={viewModel.lifecycle} />
      </section>

      <section id="wealth-risk" aria-label={t('sections.risk')} className="scroll-mt-6 space-y-4">
        <WealthQualificationsSection qualifications={viewModel.qualifications} />
        <WealthRiskSummary
          actualExposure={viewModel.riskAndSuitability.actualExposure}
          tradingHistory={viewModel.riskAndSuitability.tradingHistory}
          suitability={viewModel.riskAndSuitability.suitability}
          confidence={viewModel.overall.confidence}
        />
      </section>

      <section id="wealth-evidence" aria-label={t('sections.evidence')} className="scroll-mt-6 space-y-4">
        <WealthEvidenceSection evidence={viewModel.evidence} onOpenReasoning={() => onNavigate?.('reasoning')} />
        {evidenceExperience && <EvidenceConfidencePanel model={evidenceExperience} />}
      </section>

      <WealthConclusionSection conclusion={viewModel.conclusion} onOpenReasoning={() => onNavigate?.('reasoning')} />
    </main>
  );
};

const WealthRiskSummary: React.FC<{
  actualExposure: string;
  tradingHistory: string;
  suitability: string;
  confidence: string;
}> = ({ actualExposure, tradingHistory, suitability, confidence }) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  return (
  <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-3" aria-labelledby="wealth-risk-summary-heading">
    <h2 id="wealth-risk-summary-heading" className="text-base font-semibold text-ca-text">{t('risk.title')}</h2>
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div><dt className="text-xs text-ca-text-muted">{t('risk.actualExposure')}</dt><dd className="mt-1 text-sm text-ca-text">{enumLabel(tEnum, 'productAvailability', actualExposure)}</dd></div>
      <div><dt className="text-xs text-ca-text-muted">{t('risk.tradingHistory')}</dt><dd className="mt-1 text-sm text-ca-text">{enumLabel(tEnum, 'productAvailability', tradingHistory)}</dd></div>
      <div><dt className="text-xs text-ca-text-muted">{t('risk.suitability')}</dt><dd className="mt-1 text-sm text-ca-text">{enumLabel(tEnum, 'productAvailability', suitability)}</dd></div>
      <div><dt className="text-xs text-ca-text-muted">{t('risk.confidence')}</dt><dd className="mt-1 text-sm text-ca-text">{enumLabel(tEnum, 'productConfidence', confidence)}</dd></div>
    </dl>
    <p className="text-xs text-ca-text-muted">{t('disclaimers.riskSummary')}</p>
  </section>
  );
};
