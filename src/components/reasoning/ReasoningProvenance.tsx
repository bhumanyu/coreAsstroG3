import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReasoningProvenanceViewModel } from '../../product/analysis/reasoningViewModel';
import { Database, GitFork, BookOpen } from 'lucide-react';

export interface ReasoningProvenanceProps {
  readonly provenance?: ReasoningProvenanceViewModel;
}

export const ReasoningProvenance: React.FC<ReasoningProvenanceProps> = ({ provenance }) => {
  const { t } = useTranslation('reports');
  const hasRuleId = Boolean(provenance?.ruleId);
  const hasDerivedFrom = Boolean(provenance?.derivedFromIds && provenance.derivedFromIds.length > 0);
  const source = provenance?.source;
  const ruleLabel = hasRuleId
    ? provenance?.ruleId?.startsWith('CAREER_STRUCTURAL_')
      ? t('reasoning.detail.careerStructuralRule')
      : t('reasoning.detail.ruleReference')
    : t('reasoning.detail.ruleNotSpecified');
  const derivedFromLabel = (id: string): string =>
    id === 'C4_STRUCTURAL_REASONING'
      ? t('reasoning.detail.careerStructuralSource')
      : id;

  return (
    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-ca-border/60 text-[11px] font-mono-code text-ca-text-muted">
      {hasRuleId ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ca-surface border border-ca-border/80 text-ca-primary">
          <BookOpen className="w-3 h-3 text-ca-primary shrink-0" aria-hidden="true" />
          <span>{ruleLabel}</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ca-surface/60 border border-ca-border text-ca-text-muted">
          <BookOpen className="w-3 h-3 text-ca-text-muted shrink-0" aria-hidden="true" />
          <span>{t('reasoning.detail.ruleNotSpecified')}</span>
        </span>
      )}

      {hasDerivedFrom ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ca-surface border border-ca-border/80 text-teal-300">
          <GitFork className="w-3 h-3 text-teal-400 shrink-0" aria-hidden="true" />
          <span>{t('reasoning.detail.derivedFrom')}: {provenance!.derivedFromIds.map(derivedFromLabel).join(', ')}</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ca-surface/60 border border-ca-border text-ca-text-muted">
          <GitFork className="w-3 h-3 text-ca-text-muted shrink-0" aria-hidden="true" />
          <span>{t('reasoning.detail.derivedFrom')}: {t('reasoning.detail.notSpecified')}</span>
        </span>
      )}

      {source && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ca-surface/60 border border-ca-border text-ca-text-muted">
          <Database className="w-3 h-3 text-ca-text-muted shrink-0" aria-hidden="true" />
          <span>{t('reasoning.detail.source')}: {source}</span>
        </span>
      )}
    </div>
  );
};
