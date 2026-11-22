import React from 'react';
import { CheckCircle2, CircleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AiExplanationEvidence } from '../../ai/product/aiExplanationTypes';

// Out of scope for UserFacingEvidence projection: items are AiEvidence
// from the AI explanation context pipeline (separate type/flow), not
// canonical ProductEvidence.
interface AiExplanationEvidenceListProps {
  readonly title: string;
  readonly items: readonly AiExplanationEvidence[];
  readonly variant: 'supporting' | 'challenging';
}

export const AiExplanationEvidenceList: React.FC<AiExplanationEvidenceListProps> = ({
  title,
  items,
  variant
}) => {
  const supporting = variant === 'supporting';
  const { t } = useTranslation('reports');

  return (
    <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
      <div className="flex items-center gap-2">
        {supporting ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        ) : (
          <CircleAlert className="w-4 h-4 text-amber-400" />
        )}
        <h3 className="font-semibold text-slate-100">{title}</h3>
        <span className="text-[10px] font-mono-code text-slate-500">
          {items.length}
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {items.map(({ evidence, referenceId, referenceNamespace, ownerDomains }) => (
          <article
            key={`${referenceNamespace}:${referenceId}:${evidence.id}`}
            className="rounded-xl bg-slate-950/60 border border-slate-800 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-mono-code text-indigo-400">
                {referenceId}
              </span>
              <div className="flex gap-2">
                {evidence.priority && (
                  <span className="text-[9px] uppercase tracking-wide text-slate-500">
                    {evidence.priority}
                  </span>
                )}
                <span className="text-[9px] uppercase tracking-wide text-slate-500">
                  {evidence.strength}
                </span>
              </div>
            </div>

            <p className="mt-2 text-sm leading-6 text-slate-300">
              {evidence.statement}
            </p>

            <div className="mt-2 flex flex-wrap gap-2 text-[9px] uppercase tracking-wide text-slate-500">
              <span>{t('ai.referenceNamespace', { namespace: t(`ai.referenceNamespaces.${referenceNamespace}`) })}</span>
              {referenceId !== evidence.id && <span>{t('ai.resolvedOccurrence', { id: evidence.id })}</span>}
              <span>{t('ai.evidenceOwner', {
                owner: ownerDomains.length > 0
                  ? ownerDomains.map((domain) => t(`ai.domains.${domain}`)).join(', ')
                  : t('ai.unknownOwner')
              })}</span>
              <span>{t('ai.sourceLabel', { source: evidence.source })}</span>
              <span>•</span>
              <span>{t('ai.effectLabel', { effect: evidence.effect })}</span>
              {evidence.varga && (
                <>
                  <span>•</span>
                  <span>{evidence.varga}</span>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
