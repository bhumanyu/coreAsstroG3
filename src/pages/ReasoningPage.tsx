/**
 * Reasoning Page (P-UI-06)
 *
 * Pure presentation projection over canonical ProductAnalysis aggregate.
 * Does NOT perform any astrology/domain/D10/D2/Dasha/transit/AI calculations.
 */

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProductAnalysisState } from '../app/AppState';
import type { AppPage } from '../app/navigation/navigationTypes';
import {
  selectUnifiedReasoningViewModel,
  type ReasoningDomain
} from '../product/analysis/reasoningViewModel';
import { resolveUserFacingCopy } from '../product/life-analysis/userFacingInterpretation';
import {
  ReasoningHero,
  ReasoningOverallConclusion,
  ReasoningChain,
  ReasoningEvidenceGroup,
  ReasoningDivisionalComparison,
  ReasoningTransitComparison,
  ReasoningDashaSection,
  ReasoningQualificationSection,
  ReasoningConclusion,
  ReasoningAISection,
  ReasoningLoadingState,
  ReasoningUnavailableState,
  ReasoningErrorState
} from '../components/reasoning';
import { Network, Briefcase, Coins, Compass, Clock, Layers } from 'lucide-react';

export interface ReasoningPageProps {
  readonly productAnalysisState?: ProductAnalysisState;
  readonly onRetry?: () => void;
  readonly onNavigate?: (page: AppPage) => void;
}

export const ReasoningPage: React.FC<ReasoningPageProps> = ({
  productAnalysisState,
  onRetry,
  onNavigate
}) => {
  const { t, i18n } = useTranslation('reports');
  const [focusedDomain, setFocusedDomain] = useState<ReasoningDomain | 'ALL'>('ALL');

  const status = productAnalysisState?.status;
  const analysis = productAnalysisState?.analysis;
  const errorMessage = productAnalysisState?.error;

  const unified = useMemo(
    () => (analysis
      ? selectUnifiedReasoningViewModel(analysis, resolveUserFacingCopy(i18n.language))
      : undefined),
    [analysis, i18n.language]
  );

  // 1. Error state when no analysis is available
  if (status === 'ERROR' && !analysis) {
    return <ReasoningErrorState errorMessage={errorMessage} onRetry={onRetry} />;
  }

  // 2. Loading state when calculation is actively running or idle
  if (status === 'LOADING' || (status === 'IDLE' && !analysis)) {
    return <ReasoningLoadingState />;
  }

  // 3. Unavailable state when no analysis can be projected
  if (!analysis || !unified) {
    return <ReasoningUnavailableState onRetry={onRetry} />;
  }

  const { career, wealth, overview, dedupedEvidence, dedupedEvidenceGroups } = unified;

  const handleSelectDomain = (domain: ReasoningDomain) => {
    setFocusedDomain(domain);
    const element = document.getElementById(
      domain === 'CAREER' ? 'section-career-reasoning' : 'section-wealth-reasoning'
    );
    if (element && typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // 4. Render unified presentation sections for both domains
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Navigation Controls / Related Links (§34, §35) */}
      {onNavigate && (
        <div
          id="reasoning-navigation-controls"
          className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-ca-surface/60 border border-ca-border text-xs"
        >
          <div className="flex items-center gap-2 text-ca-text-muted">
            <Compass className="w-4 h-4 text-ca-primary shrink-0" aria-hidden="true" />
            <span className="font-medium text-ca-text-muted">{t('reasoning.explorationLinks')}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="nav-link-career"
              onClick={() => onNavigate('career')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ca-surface-raised hover:bg-ca-surface-raised text-ca-text border border-ca-border/80 transition-colors font-medium"
            >
              <Briefcase className="w-3.5 h-3.5 text-blue-400" aria-hidden="true" />
              <span>{t('reasoning.viewCareer')}</span>
            </button>

            <button
              type="button"
              id="nav-link-dasha"
              onClick={() => onNavigate('dasha')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ca-surface-raised hover:bg-ca-surface-raised text-ca-text border border-ca-border/80 transition-colors font-medium"
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>{t('reasoning.viewDasha')}</span>
            </button>

            <button
              type="button"
              id="nav-link-detailed"
              onClick={() => onNavigate('detailed')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ca-surface-raised hover:bg-ca-surface-raised text-ca-text border border-ca-border/80 transition-colors font-medium"
            >
              <Layers className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
              <span>{t('reasoning.viewDetailed')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Unified Overall Conclusion (spec §26, §50) */}
      <ReasoningOverallConclusion
        overview={overview}
        selectedDomain={focusedDomain === 'ALL' ? undefined : focusedDomain}
        onSelectDomain={handleSelectDomain}
      />

      {/* Domain Navigation / Focus Switcher (Scroll & Focus only, never gates computation) */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-ca-border/80">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            id="domain-switcher-all"
            onClick={() => {
              setFocusedDomain('ALL');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              focusedDomain === 'ALL'
                ? 'bg-ca-primary text-white shadow-sm'
                : 'bg-ca-surface/60 text-ca-text-muted hover:text-ca-text border border-ca-border'
            }`}
          >
            <span>{t('reasoning.allDomains')}</span>
          </button>

          <button
            type="button"
            id="domain-switcher-career"
            onClick={() => handleSelectDomain('CAREER')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              focusedDomain === 'CAREER'
                ? 'bg-ca-primary text-white shadow-sm'
                : 'bg-ca-surface/60 text-ca-text-muted hover:text-ca-text border border-ca-border'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('reasoning.career')}</span>
          </button>

          <button
            type="button"
            id="domain-switcher-wealth"
            onClick={() => handleSelectDomain('WEALTH')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              focusedDomain === 'WEALTH'
                ? 'bg-ca-primary text-white shadow-sm'
                : 'bg-ca-surface/60 text-ca-text-muted hover:text-ca-text border border-ca-border'
            }`}
          >
            <Coins className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('reasoning.wealth')}</span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-mono-code text-ca-text-muted">
          <span>{t('reasoning.focus')}</span>
          <span className="text-ca-primary font-bold">
            {focusedDomain === 'CAREER'
              ? t('reasoning.careerDomain')
              : focusedDomain === 'WEALTH'
                ? t('reasoning.wealthDomain')
                : t('reasoning.allDomains')}
          </span>
        </div>
      </div>

      {/* Unified Cross-Domain Evidence Framework (§4, §39) */}
      <section
        id="section-cross-domain-evidence"
        aria-label={t('reasoning.evidence.ariaLabel')}
        className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <Network className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ca-text">{t('reasoning.evidence.title')}</h2>
              <p className="text-xs text-ca-text-muted">
                {t('reasoning.evidence.description')}
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
            {t('reasoning.evidence.count', { count: dedupedEvidence.length })}
          </span>
        </div>

        <div className="space-y-6">
          {dedupedEvidenceGroups.map((group) => (
            <ReasoningEvidenceGroup key={group.id} group={group} />
          ))}
        </div>
      </section>

      {/* Side-by-side Divisional Confirmation (§4, P1) */}
      <ReasoningDivisionalComparison
        d10={career.d10 ?? career.varga}
        d2={wealth.d2 ?? wealth.varga}
      />

      {/* Side-by-side Transit Timing (§4, P1) */}
      <ReasoningTransitComparison
        careerTransit={career.transit}
        wealthTransit={wealth.transit}
      />

      {/* Overall AI Explanation Section (§11, P1) */}
      <ReasoningAISection ai={unified.ai ?? career.ai ?? wealth.ai} />

      {/* Career Reasoning Section (§2b) */}
      <section
        id="section-career-reasoning"
        aria-label={t('reasoning.careerAria')}
        className="space-y-6 pt-2"
      >
        <div className="flex items-center gap-2 pb-2 border-b border-ca-border">
          <Briefcase className="w-5 h-5 text-ca-primary" aria-hidden="true" />
          <h2 className="text-xl font-bold text-ca-text">{t('reasoning.career')}</h2>
        </div>

        <ReasoningHero hero={career.hero} />

        <ReasoningChain chain={career.chain} />

        <ReasoningDashaSection dasha={career.dasha} />

        <ReasoningQualificationSection qualifications={career.qualifications} />

        <ReasoningConclusion conclusion={career.conclusion} />
      </section>

      {/* Wealth Reasoning Section (§2b) */}
      <section
        id="section-wealth-reasoning"
        aria-label={t('reasoning.wealthAria')}
        className="space-y-6 pt-6 border-t border-ca-border/80"
      >
        <div className="flex items-center gap-2 pb-2 border-b border-ca-border">
          <Coins className="w-5 h-5 text-amber-400" aria-hidden="true" />
          <h2 className="text-xl font-bold text-ca-text">{t('reasoning.wealth')}</h2>
        </div>

        <ReasoningHero hero={wealth.hero} />

        <ReasoningChain chain={wealth.chain} />

        <ReasoningDashaSection dasha={wealth.dasha} />

        <ReasoningQualificationSection qualifications={wealth.qualifications} />

        <ReasoningConclusion conclusion={wealth.conclusion} />
      </section>
    </div>
  );
};
