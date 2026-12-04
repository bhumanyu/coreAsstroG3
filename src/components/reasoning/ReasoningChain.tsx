import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReasoningChainNodeViewModel } from '../../product/analysis/reasoningViewModel';
import { ReasoningNode } from './ReasoningNode';
import { GitBranch } from 'lucide-react';

export interface ReasoningChainProps {
  readonly chain: readonly ReasoningChainNodeViewModel[];
}

export const ReasoningChain: React.FC<ReasoningChainProps> = ({ chain }) => {
  const { t } = useTranslation('reports');
  if (!chain || chain.length === 0) {
    return null;
  }

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            <GitBranch className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('reasoning.frameworkTitle')}</h2>
            <p className="text-xs text-ca-text-muted">{t('reasoning.frameworkDescription')}</p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
          {t('reasoning.evidenceLayers', { count: chain.length })}
        </span>
      </div>

      <div className="space-y-3">
        {chain.map((node) => (
          <ReasoningNode key={node.id} node={node} />
        ))}
      </div>
    </div>
  );
};
