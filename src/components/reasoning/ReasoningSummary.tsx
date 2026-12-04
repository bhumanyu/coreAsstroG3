import React from 'react';
import { useTranslation } from 'react-i18next';
import { HelpCircle, CheckCircle2, XCircle } from 'lucide-react';

export interface ReasoningSummaryProps {
  readonly evidenceCount: number;
  readonly supportingEvidenceCount: number;
  readonly challengingEvidenceCount: number;
}

export const ReasoningSummary: React.FC<ReasoningSummaryProps> = ({
  evidenceCount,
  supportingEvidenceCount,
  challengingEvidenceCount
}) => {
  const { t } = useTranslation('reports');
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div className="bg-ca-surface/80 border border-ca-border rounded-xl p-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('reasoning.totalEvidence')}</span>
          <span className="text-lg font-bold text-ca-text">{evidenceCount}</span>
        </div>
        <HelpCircle className="w-5 h-5 text-ca-primary" aria-hidden="true" />
      </div>

      <div className="bg-ca-surface/80 border border-ca-border rounded-xl p-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-mono-code uppercase text-emerald-400/80 block">{t('reasoning.supportingLabel')}</span>
          <span className="text-lg font-bold text-emerald-300">{supportingEvidenceCount}</span>
        </div>
        <CheckCircle2 className="w-5 h-5 text-emerald-400" aria-hidden="true" />
      </div>

      <div className="bg-ca-surface/80 border border-ca-border rounded-xl p-3 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-mono-code uppercase text-rose-400/80 block">{t('reasoning.challengingLabel')}</span>
          <span className="text-lg font-bold text-rose-300">{challengingEvidenceCount}</span>
        </div>
        <XCircle className="w-5 h-5 text-rose-400" aria-hidden="true" />
      </div>
    </div>
  );
};
