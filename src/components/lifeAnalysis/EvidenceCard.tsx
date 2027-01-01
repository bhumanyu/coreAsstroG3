import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChevronRight,
  ShieldCheck,
  Compass,
  FileCode,
  Link2
} from 'lucide-react';
import type {
  EvidenceDetailViewModel
} from '../../product/life-analysis/lifeAnalysisEvidenceTypes';
import { formatDomainDisplayName, resolveEvidenceSourceLabel } from '../../product/life-analysis/domainPresentationUtils';
import { formatEnum } from './lifeAnalysisUx';

// Out of scope for UserFacingEvidence projection: this card renders
// EvidenceDetailViewModel from the separate life-analysis "Why" flow
// (domain interpretation evidence with its own rule/chartFact model),
// not canonical ProductEvidence.
interface EvidenceCardProps {
  readonly evidence: EvidenceDetailViewModel;
  readonly allEvidenceMap?: ReadonlyMap<string, EvidenceDetailViewModel>;
}

export const EvidenceCard: React.FC<EvidenceCardProps> = ({
  evidence,
  allEvidenceMap
}) => {
  const { t, i18n } = useTranslation('reports');
  // Resolve related evidence IDs strictly against the rendered set
  const validRelatedItems = evidence.relatedEvidenceIds
    .map((id) => allEvidenceMap?.get(id))
    .filter((item): item is EvidenceDetailViewModel => item !== undefined);

  const getRoleBadgeClasses = (role: string) => {
    switch (role) {
      case 'PRIMARY':
        return 'bg-ca-primary/10 text-ca-primary border-ca-primary/20';
      case 'SECONDARY':
        return 'bg-blue-500/10 text-blue-300 border-blue-500/20';
      case 'CONFIRMATION':
        return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
      case 'TIMING':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/20';
      case 'MODIFIER':
        return 'bg-purple-500/10 text-purple-300 border-purple-500/20';
      default:
        return 'bg-ca-surface-raised text-ca-text-muted border-ca-border';
    }
  };

  const getPolarityBadgeClasses = (polarity: string) => {
    switch (polarity) {
      case 'CONFLICTING':
        return 'bg-rose-500/10 text-rose-300 border-rose-500/20';
      case 'CHALLENGING':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/20';
      case 'NEUTRAL':
        return 'bg-ca-surface-raised/10 text-ca-text-muted border-ca-border/20';
      case 'SUPPORTING':
      default:
        return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
    }
  };

  return (
    <article
      id={`evidence-card-${evidence.id}`}
      className="bg-ca-bg/70 border border-ca-border/90 hover:border-ca-border/80 rounded-xl p-4 space-y-3 transition-colors flex flex-col justify-between"
    >
      <div className="space-y-2">
        {/* Header Badges: Domain, Evidence Role, and Polarity Effect */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
          <div className="flex items-center gap-1.5">
            <span
              className="px-2 py-0.5 rounded font-mono-code font-semibold uppercase tracking-wider bg-ca-surface-raised/80 text-ca-text-muted border border-ca-border/80"
              title={t('lifeAnalysis.evidenceCard.domainTitle')}
            >
              {formatDomainDisplayName(evidence.domain, i18n.language)}
            </span>
            <span
              className={`px-2 py-0.5 rounded font-mono-code font-semibold uppercase tracking-wider border ${getRoleBadgeClasses(
                evidence.role
              )}`}
              title={`Evidence Role: ${evidence.role}`}
            >
              {formatEnum(evidence.role)}
            </span>
          </div>

          <span
            className={`px-2 py-0.5 rounded font-mono-code font-semibold uppercase tracking-wider border ${getPolarityBadgeClasses(
              evidence.displayPolarity
            )}`}
            title={`Directional Effect: ${evidence.displayPolarity}`}
          >
            {formatEnum(evidence.displayPolarity)}
          </span>
        </div>

        {/* Title */}
        <h4 className="text-xs font-semibold text-ca-text tracking-tight">
          {evidence.title}
        </h4>

        {/* Statement */}
        <p className="text-xs text-ca-text-muted leading-relaxed font-serif-astro">
          {evidence.statement}
        </p>
      </div>

      {/* "Why is this relevant?" Disclosure */}
      <details className="group/details pt-2 border-t border-ca-border/60">
        <summary className="text-[11px] text-ca-primary hover:text-ca-primary/80 cursor-pointer select-none flex items-center gap-1 font-medium transition-colors list-none">
          <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200 group-open/details:rotate-90 text-ca-primary" aria-hidden="true" />
          <span>{t('lifeAnalysis.whyRelevant')}</span>
        </summary>

        <div className="mt-2.5 pt-2 border-t border-ca-border/40 space-y-2 text-[11px] text-ca-text-muted">
          {/* Source Fact */}
          <div className="flex items-start gap-2">
            <Compass className="w-3.5 h-3.5 text-ca-text-muted mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <span className="text-ca-text-muted font-medium">{t('lifeAnalysis.sourceLabel')} </span>
              <span className="text-ca-text">{resolveEvidenceSourceLabel({ sourceType: evidence.source.type, source: evidence.source.source, timing: evidence.source.timing }, i18n.language)}</span>
              <span className="text-ca-text-muted text-[10px] ml-1.5 font-mono-code">
                ({evidence.source.type})
              </span>
            </div>
          </div>

          {/* Rule Metadata (only when defined) */}
          {evidence.rule && (
            <div className="flex items-start gap-2 bg-ca-surface/60 border border-ca-border/60 rounded-lg p-2">
              <FileCode className="w-3.5 h-3.5 text-ca-primary mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-ca-primary font-medium">
                    {evidence.rule.name}
                  </span>
                  <span className="text-[9px] font-mono-code uppercase px-1.5 py-0.2 rounded bg-ca-primary/10 text-ca-primary border border-ca-primary/20">
                    {evidence.rule.category}
                  </span>
                </div>
                {evidence.rule.description && (
                  <p className="text-[10px] text-ca-text-muted leading-normal">
                    {evidence.rule.description}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Chart Fact (only when present) */}
          {evidence.chartFact && (
            <div className="flex items-start gap-2">
              <div className="w-3.5 h-3.5 rounded-full bg-ca-surface-raised flex items-center justify-center text-[9px] text-ca-text-muted mt-0.5 shrink-0" aria-hidden="true">
                •
              </div>
              <div>
                <span className="text-ca-text-muted font-medium">
                  {evidence.chartFact.label}:{' '}
                </span>
                <span className="text-ca-text font-mono-code">
                  {evidence.chartFact.value}
                </span>
              </div>
            </div>
          )}

          {/* Related Evidence links (only linking to rendered items) */}
          {validRelatedItems.length > 0 && (
            <div className="flex items-start gap-2 pt-1">
              <Link2 className="w-3.5 h-3.5 text-ca-text-muted mt-0.5 shrink-0" aria-hidden="true" />
              <div className="space-y-1">
                <span className="text-ca-text-muted font-medium">{t('lifeAnalysis.relatedFactors')}</span>
                <div className="flex flex-wrap gap-1">
                  {validRelatedItems.map((rel) => (
                    <span
                      key={rel.id}
                      className="px-1.5 py-0.5 rounded text-[9px] font-mono-code bg-ca-surface-raised/80 text-ca-text-muted border border-ca-border/60"
                      title={rel.statement}
                    >
                      {rel.title}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Traceability Status */}
          <div className="flex items-center justify-between gap-2 pt-1 text-[10px] font-mono-code text-ca-text-muted border-t border-ca-border/40">
            <span className="truncate" title={evidence.id}>
              {t('lifeAnalysis.idLabel')} {evidence.id} · {evidence.domain}
            </span>
            <div className="flex items-center gap-1 text-emerald-400 font-sans font-medium">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('lifeAnalysis.verifiedTraceable')}</span>
            </div>
          </div>
        </div>
      </details>
    </article>
  );
};
