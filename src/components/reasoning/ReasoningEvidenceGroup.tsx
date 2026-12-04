import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReasoningEvidenceGroupViewModel } from '../../product/analysis/reasoningViewModel';
import { ReasoningEvidenceCard } from './ReasoningEvidenceCard';

export interface ReasoningEvidenceGroupProps {
  readonly group: ReasoningEvidenceGroupViewModel;
}

export const ReasoningEvidenceGroup: React.FC<ReasoningEvidenceGroupProps> = ({ group }) => {
  const { t } = useTranslation('reports');
  const count = group.items.length;
  const countLabel = t(
    count === 1 ? 'reasoning.detail.ruleCountSingular' : 'reasoning.detail.ruleCountPlural',
    { count }
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between pb-1 border-b border-ca-border/60">
        <h3 className="text-sm font-semibold text-ca-text">{group.title}</h3>
        <span className="text-xs font-mono-code text-ca-text-muted">{countLabel}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {group.items.map((item) => (
          <ReasoningEvidenceCard key={item.id} evidence={item} />
        ))}
      </div>
    </div>
  );
};
