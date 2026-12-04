import React from 'react';
import type { WealthEvidenceViewModel } from '../../product/analysis/wealthViewModel';
import {
  getDirectionBadgeClass,
  getEvidenceRoleBadgeClass
} from './wealthFormat';
import { FileText, GitFork, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';
import { TechnicalEvidenceDetails } from '../reasoning/TechnicalEvidenceDetails';

export interface WealthEvidenceSectionProps {
  readonly evidence: readonly WealthEvidenceViewModel[];
  readonly onOpenReasoning?: () => void;
}

export const WealthEvidenceSection: React.FC<WealthEvidenceSectionProps> = ({
  evidence,
  onOpenReasoning
}) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4 light:bg-ca-surface/80 light:border-ca-border">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text light:text-ca-text">{t('ui.evidence.title')}</h2>
            <p className="text-xs text-ca-text-muted light:text-ca-text-muted">{t('ui.evidence.description')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted light:bg-ca-surface-raised light:border-ca-border light:text-ca-text-muted">
            {evidence.length} {t(evidence.length === 1 ? 'ui.evidence.factor' : 'ui.evidence.factors')}
          </span>
          {onOpenReasoning && (
            <button
              type="button"
              onClick={onOpenReasoning}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-ca-primary bg-ca-primary/10 border border-ca-primary/20 hover:bg-ca-primary/20 transition-colors"
            >
              <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('ui.evidence.explore')}</span>
              <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {evidence.map((item) => {
          const roleLabel = enumLabel(tEnum, 'productEvidenceRole', item.role);
          const directionLabel = enumLabel(tEnum, 'productDirection', item.direction);
          const roleClass = getEvidenceRoleBadgeClass(item.role);
          const directionClass = getDirectionBadgeClass(item.direction);

          return (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-ca-bg/60 border border-ca-border space-y-2 hover:border-ca-border-hover transition-colors light:bg-ca-surface light:border-ca-border light:hover:border-ca-border-hover"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-ca-text light:text-ca-text">
                    {item.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${roleClass}`}>
                    {roleLabel}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${directionClass}`}>
                    {directionLabel}
                  </span>
                </div>
              </div>

              <p className="text-xs text-ca-text-muted light:text-ca-text-muted leading-relaxed font-sans">
                {item.explanation}
              </p>

              <p className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{item.sourceLabel}</p>
              <TechnicalEvidenceDetails evidence={item} />
            </div>
          );
        })}
      </div>
    </div>
  );
};
