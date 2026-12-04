import React from 'react';
import { useTranslation } from 'react-i18next';
import type { OverviewDomain } from '../../product/analysis/overviewViewModel';
import { Briefcase, Coins, ArrowRight, CheckCircle2 } from 'lucide-react';
import { enumLabel, enumLabelWithFallback } from '../../i18n/enumLabels';
import { TechnicalEvidenceDetails } from '../reasoning/TechnicalEvidenceDetails';

export interface DomainSummaryCardProps {
  readonly domain: OverviewDomain;
  readonly domainKey: 'career' | 'wealth';
  readonly onOpen?: () => void;
}

export const DomainSummaryCard: React.FC<DomainSummaryCardProps> = ({
  domain,
  domainKey,
  onOpen
}) => {
  const { t } = useTranslation('dashboard');
  const { t: tEnum } = useTranslation('enums');
  const isCareer = domainKey === 'career';
  const Icon = isCareer ? Briefcase : Coins;
  const iconColor = isCareer ? 'text-ca-primary' : 'text-amber-400';
  const iconBg = isCareer ? 'bg-ca-primary/10 border-ca-primary/20' : 'bg-amber-500/10 border-amber-500/20';
  const domainName = t(isCareer ? 'domain.careerName' : 'domain.wealthName');

  const strengthText = enumLabelWithFallback(tEnum, 'promiseStrength', 'productDirection', domain.strength);
  const confidenceText = enumLabel(tEnum, 'productConfidence', domain.confidence);
  const assessmentDimensions = [
    domain.assessment.foundation,
    domain.assessment.dashaSupport,
    domain.assessment.timing,
    domain.assessment.confidence
  ];

  return (
    <div
      aria-label={t('domain.summaryAria', { domain: domainName })}
      className="bg-ca-surface/80 border border-ca-border rounded-2xl p-5 sm:p-6 flex flex-col justify-between shadow-sm"
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-ca-border/80">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center ${iconBg} ${iconColor}`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-ca-text">
                {domainName}
              </h3>
              <span className="text-xs text-ca-text-muted">
                {t(isCareer ? 'domain.careerSubtitle' : 'domain.wealthSubtitle')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 justify-end">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium font-mono-code bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
              {strengthText}
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono-code bg-ca-surface-raised border border-ca-border text-ca-text-muted">
              {confidenceText}
            </span>
          </div>
        </div>

        {/* Synthesis Summary */}
        <div className="mt-4">
          <p className="text-sm text-ca-text-muted leading-relaxed">
            {domain.summary || t('domain.summaryUnavailable')}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {assessmentDimensions.map((dimension) => (
            <div key={dimension.title} className="rounded-xl bg-ca-bg/50 border border-ca-border/80 p-3">
              <h4 className="text-xs font-semibold text-ca-text-muted">{dimension.title}</h4>
              <p className="mt-1 text-sm text-ca-primary">{dimension.label}</p>
              <p className="mt-1 text-xs text-ca-text-muted leading-relaxed break-words">{dimension.explanation}</p>
            </div>
          ))}
        </div>

        <details className="mt-3 rounded-xl bg-ca-bg/40 border border-ca-border/80 p-3">
          <summary className="cursor-pointer text-xs font-medium text-ca-text-muted">
            {domain.assessment.detailsLabel}
          </summary>
          <div className="mt-3 space-y-2">
            {domain.assessment.details.map((detail) => (
              <div key={detail.label} className="text-xs">
                <p className="font-medium text-ca-text-muted">{detail.label}</p>
                <p className="mt-0.5 text-ca-text-muted leading-relaxed break-words">{detail.explanation}</p>
              </div>
            ))}
          </div>
        </details>

        {/* Top Evidentiary Drivers */}
        {domain.topEvidence.length > 0 && (
          <div className="mt-5 space-y-2.5">
            <h4 className="text-xs font-mono-code uppercase font-semibold text-ca-text-muted tracking-wider">
              {t('domain.topDrivers')}
            </h4>
            <div className="space-y-2">
              {domain.topEvidence.map((evidence, idx) => (
                <div
                  key={`${evidence.id}-${idx}`}
                  className="p-2.5 rounded-xl bg-ca-bg/50 border border-ca-border/80 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-ca-text line-clamp-1">
                      {evidence.title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono-code font-semibold bg-ca-primary-soft/60 border border-ca-primary/60 text-ca-primary">
                        {enumLabel(tEnum, 'productEvidenceRole', evidence.role)}
                      </span>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono-code bg-ca-surface-raised border border-ca-border text-ca-text-muted">
                        {enumLabel(tEnum, 'productDirection', evidence.direction)}
                      </span>
                    </div>
                  </div>
                  {evidence.explanation && (
                    <p className="text-xs text-ca-text-muted leading-relaxed line-clamp-2">
                      {evidence.explanation}
                    </p>
                  )}
                  <p className="text-[10px] text-ca-text-muted">{evidence.sourceLabel}</p>
                  <TechnicalEvidenceDetails evidence={evidence} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Action Footer */}
      {onOpen && (
        <div className="mt-6 pt-4 border-t border-ca-border/80 flex items-center justify-between">
          <span className="text-xs text-ca-text-muted inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>{t('domain.deterministicAnalysis')}</span>
          </span>
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ca-primary hover:text-ca-primary/80 transition-colors cursor-pointer group"
          >
            <span>{t(isCareer ? 'domain.exploreCareer' : 'domain.exploreWealth')}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
