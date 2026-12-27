import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProductAnalysis } from '../product/analysis';
import type { AppPage } from '../app/navigation/navigationTypes';
import type { Horoscope } from '../types';
import type { LifeAnalysisProductState } from '../product/life-analysis/lifeAnalysisTypes';
import { selectOverviewViewModel } from '../product/analysis/overviewViewModel';
import { AskChartPanel } from '../features/ask-chart';
import { resolveUserFacingCopy } from '../product/life-analysis/userFacingInterpretation';
import {
  OverviewHeader,
  OverallAssessmentCard,
  DomainSummaryCard,
  KeyFindingsCard,
  QualificationsCard,
  EvidencePreview,
  OverviewEmptyState,
  OverviewLoadingState,
  OverviewErrorState
} from '../components/overview';

export interface OverviewPageProps {
  readonly analysis?: ProductAnalysis;
  readonly status?: 'IDLE' | 'LOADING' | 'READY' | 'ERROR';
  readonly errorMessage?: string;
  readonly onNavigate?: (page: AppPage) => void;
  readonly onRetry?: () => void;
  /** UX-13 inputs for the Ask Your Chart panel; rendered only when complete. */
  readonly horoscope?: Horoscope;
  readonly lifeAnalysisState?: LifeAnalysisProductState;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  analysis,
  status = 'IDLE',
  errorMessage,
  onNavigate,
  onRetry,
  horoscope,
  lifeAnalysisState
}) => {
  const { i18n } = useTranslation('dashboard');
  const viewModel = useMemo(
    () => (analysis
      ? selectOverviewViewModel(analysis, resolveUserFacingCopy(i18n.language))
      : undefined),
    [analysis, i18n.language]
  );

  if (status === 'LOADING') {
    return <OverviewLoadingState />;
  }

  if (status === 'ERROR' || (!analysis && errorMessage)) {
    return (
      <OverviewErrorState
        errorMessage={errorMessage}
        onRetry={onRetry}
      />
    );
  }

  if (!analysis || status === 'IDLE') {
    return <OverviewEmptyState onRetry={onRetry} />;
  }

  if (!viewModel) {
    return <OverviewEmptyState onRetry={onRetry} />;
  }

  return (
    <div
      data-testid="overview-page"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6"
    >
      {/* Header & Chart Metadata */}
      <OverviewHeader
        chart={viewModel.chart}
        warnings={viewModel.warnings}
      />

      {/* Overall Assessment Banner */}
      <OverallAssessmentCard overall={viewModel.overall} />

      {/* UX-13: Ask Your Chart — free-text question grounded in chart evidence */}
      {horoscope && lifeAnalysisState?.career && lifeAnalysisState?.wealth &&
        lifeAnalysisState?.lifeAnalysis && lifeAnalysisState?.temporalState && (
        <AskChartPanel
          analysisProvenance={{
            ruleVersion: analysis.rulesVersion,
            interpretationPolicyVersion:
              analysis.versionManifest?.deterministic.interpretationPolicy?.status === 'RECORDED'
                ? analysis.versionManifest.deterministic.interpretationPolicy.version
                : undefined
          }}
          analysisId={analysis.analysisId}
          horoscope={horoscope}
          career={lifeAnalysisState.career}
          wealth={lifeAnalysisState.wealth}
          lifeAnalysis={lifeAnalysisState.lifeAnalysis}
          temporalState={lifeAnalysisState.temporalState}
        />
      )}

      {/* Domain Summaries: Career and Wealth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DomainSummaryCard
          domain={viewModel.career}
          domainKey="career"
          onOpen={() => onNavigate?.('career')}
        />
        <DomainSummaryCard
          domain={viewModel.wealth}
          domainKey="wealth"
          onOpen={() => onNavigate?.('wealth')}
        />
      </div>

      {/* Key Cross-Domain Findings & Qualifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <KeyFindingsCard findings={viewModel.findings} onOpenFinding={onNavigate} />
        <QualificationsCard qualifications={viewModel.qualifications} />
      </div>

      {/* Evidence & Transparent Reasoning Provenance Teaser */}
      <EvidencePreview
        onOpenReasoning={() => onNavigate?.('reasoning')}
        totalEvidenceCount={viewModel.totalEvidenceCount}
      />
    </div>
  );
};
