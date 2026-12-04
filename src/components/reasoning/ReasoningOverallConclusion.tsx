/**
 * Reasoning Overall Conclusion Component (P-UI-08)
 *
 * Unified panel displaying both Career and Wealth conclusions side-by-side
 * regardless of the currently selected active domain.
 * Maintains PromiseStrength, ConclusionStatus, ProductConfidence, and Availability
 * as four separate canonical fields (§26).
 * Renders "Unavailable" when a domain is UNAVAILABLE — never fabricates (§32, §57).
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import type {
  ReasoningOverviewViewModel,
  ReasoningDomainOverviewItem,
  ReasoningDomain
} from '../../product/analysis/reasoningViewModel';
import {
  getConclusionStatusBadgeClass,
  getPromiseStrengthBadgeClass,
  getAvailabilityBadgeClass
} from './reasoningFormat';
import { enumLabel } from '../../i18n/enumLabels';
import {
  Briefcase,
  Coins,
  ShieldCheck,
  BrainCircuit,
  Compass,
  ArrowRight,
  AlertCircle
} from 'lucide-react';

export interface ReasoningOverallConclusionProps {
  readonly overview: ReasoningOverviewViewModel;
  readonly selectedDomain?: ReasoningDomain;
  readonly onSelectDomain?: (domain: ReasoningDomain) => void;
}

interface DomainConclusionCardProps {
  readonly item: ReasoningDomainOverviewItem;
  readonly isSelected?: boolean;
  readonly onSelect?: () => void;
}

const DomainConclusionCard: React.FC<DomainConclusionCardProps> = ({
  item,
  isSelected,
  onSelect
}) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const isCareer = item.domain === 'CAREER';
  const Icon = isCareer ? Briefcase : Coins;
  const isUnavailable = item.availability === 'UNAVAILABLE' || item.status === 'UNAVAILABLE';

  const statusBadgeClass = getConclusionStatusBadgeClass(item.status);
  const strengthBadgeClass = getPromiseStrengthBadgeClass(item.strength);
  const availabilityBadgeClass = getAvailabilityBadgeClass(item.availability);

  return (
    <div
      id={`overall-conclusion-${item.domain.toLowerCase()}`}
      className={`relative flex flex-col justify-between rounded-xl p-5 transition-all border ${
        isSelected
          ? 'bg-ca-surface/90 border-ca-primary/50 shadow-md shadow-indigo-950/30'
          : 'bg-ca-surface/50 border-ca-border/80 hover:border-ca-border'
      }`}
    >
      <div className="space-y-4">
        {/* Card Header */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-ca-border/70">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-lg border ${
                isCareer
                  ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                  : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ca-text">
                {t(isCareer ? 'reasoning.detail.careerDomain' : 'reasoning.detail.wealthDomain')}
              </h3>
              <span className="text-[11px] font-mono-code text-ca-text-muted">
                {item.title || t(isCareer ? 'reasoning.detail.vocationalArchitecture' : 'reasoning.detail.financialSynthesis')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono-code font-medium border ${availabilityBadgeClass}`}
              title={t('reasoning.detail.availabilityStatus')}
            >
              {enumLabel(tEnum, 'dashaAvailability', item.availability)}
            </span>
            {isSelected && (
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-ca-primary/20 text-ca-primary border border-ca-primary/30">
                {t('reasoning.detail.viewing')}
              </span>
            )}
          </div>
        </div>

        {/* Four Distinct Fields (§26) */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-ca-bg/40 rounded-lg p-2.5 border border-ca-border/60">
            <span className="text-[10px] text-ca-text-muted font-mono-code block mb-1">{t('reasoning.detail.conclusionStatus')}</span>
            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${statusBadgeClass}`}>
              <BrainCircuit className="w-3 h-3" aria-hidden="true" />
              <span>{enumLabel(tEnum, 'conclusionStatus', item.status)}</span>
            </div>
          </div>

          <div className="bg-ca-bg/40 rounded-lg p-2.5 border border-ca-border/60">
            <span className="text-[10px] text-ca-text-muted font-mono-code block mb-1">{t('reasoning.detail.promiseStrength')}</span>
            <div className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono-code font-medium border ${strengthBadgeClass}`}>
              <span>{enumLabel(tEnum, 'promiseStrength', item.strength)}</span>
            </div>
          </div>

          <div className="bg-ca-bg/40 rounded-lg p-2.5 border border-ca-border/60">
            <span className="text-[10px] text-ca-text-muted font-mono-code block mb-1">{t('reasoning.detail.productConfidence')}</span>
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono-code bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
              <ShieldCheck className="w-3 h-3 text-ca-primary" aria-hidden="true" />
              <span>{enumLabel(tEnum, 'productConfidence', item.confidence)}</span>
            </div>
          </div>

          <div className="bg-ca-bg/40 rounded-lg p-2.5 border border-ca-border/60">
            <span className="text-[10px] text-ca-text-muted font-mono-code block mb-1">{t('reasoning.detail.dataAvailability')}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono-code border ${availabilityBadgeClass}`}>
              {enumLabel(tEnum, 'dashaAvailability', item.availability)}
            </span>
          </div>
        </div>

        {/* Narrative / Headline / Statement */}
        <div className="pt-1">
          {isUnavailable ? (
            <div className="p-3 rounded-lg bg-ca-bg/30 border border-ca-border space-y-1">
              <div className="flex items-center gap-2 text-xs text-ca-text-muted">
                <AlertCircle className="w-4 h-4 text-ca-text-muted shrink-0" aria-hidden="true" />
                <span className="font-semibold">
                  {item.headline ?? t(isCareer ? 'reasoning.detail.careerUnavailable' : 'reasoning.detail.wealthUnavailable')}
                </span>
              </div>
              {item.statement && (
                <p className="text-xs text-ca-text-muted pl-6 leading-relaxed">
                  {item.statement}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              {item.headline && (
                <h4 className="text-xs font-semibold text-ca-text line-clamp-1">
                  {item.headline}
                </h4>
              )}
              {item.statement && (
                <p className="text-xs text-ca-text-muted leading-relaxed line-clamp-3">
                  {item.statement}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Card Footer / Selector */}
      {onSelect && (
        <div className="pt-4 mt-3 border-t border-ca-border/60 flex items-center justify-between">
          <span className="text-[11px] text-ca-text-muted font-mono-code">
            {t(isSelected ? 'reasoning.detail.currentlySelected' : 'reasoning.detail.switchDomain')}
          </span>
          <button
            type="button"
            id={`btn-select-domain-${item.domain.toLowerCase()}`}
            onClick={onSelect}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
              isSelected
                ? 'bg-ca-primary text-white shadow-sm'
                : 'bg-ca-surface-raised/80 text-ca-text-muted hover:bg-ca-surface-raised hover:text-ca-text'
            }`}
          >
            <span>{t(isSelected ? 'reasoning.detail.activeDetails' : 'reasoning.detail.viewReasoning')}</span>
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export const ReasoningOverallConclusion: React.FC<ReasoningOverallConclusionProps> = ({
  overview,
  selectedDomain,
  onSelectDomain
}) => {
  const { t } = useTranslation('reports');
  return (
    <div
      id="reasoning-overall-conclusion-panel"
      className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('reasoning.detail.overallTitle')}</h2>
            <p className="text-xs text-ca-text-muted">
              {t('reasoning.detail.overallDescription')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono-code text-ca-text-muted">
          <span>{t('reasoning.detail.unifiedSummary')}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DomainConclusionCard
          item={overview.career}
          isSelected={selectedDomain === 'CAREER'}
          onSelect={onSelectDomain ? () => onSelectDomain('CAREER') : undefined}
        />
        <DomainConclusionCard
          item={overview.wealth}
          isSelected={selectedDomain === 'WEALTH'}
          onSelect={onSelectDomain ? () => onSelectDomain('WEALTH') : undefined}
        />
      </div>
    </div>
  );
};
