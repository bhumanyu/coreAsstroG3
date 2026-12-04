import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReasoningEvidenceViewModel } from '../../product/analysis/reasoningViewModel';
import {
  getEvidenceRoleBadgeClass,
  getDirectionBadgeClass
} from './reasoningFormat';
import { ReasoningProvenance } from './ReasoningProvenance';
import { ShieldCheck } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

export interface ReasoningEvidenceCardProps {
  readonly evidence: ReasoningEvidenceViewModel;
}

export const ReasoningEvidenceCard: React.FC<ReasoningEvidenceCardProps> = ({ evidence }) => {
  const { t } = useTranslation('enums');
  const roleLabel = enumLabel(t, 'productEvidenceRole', evidence.role);
  const directionLabel = enumLabel(t, 'productDirection', evidence.direction);
  const roleClass = getEvidenceRoleBadgeClass(evidence.role);
  const directionClass = getDirectionBadgeClass(evidence.direction);

  return (
    <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-ca-text-muted shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold text-ca-text">{evidence.title}</span>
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

      <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
        {evidence.explanation}
      </p>

      <ReasoningProvenance provenance={evidence.provenance} />
    </div>
  );
};
