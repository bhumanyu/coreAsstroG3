import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AiExplanationViewModel } from '../../ai/product/aiExplanationTypes';

interface AiExplanationSupportingReasonsProps {
  readonly reasons: NonNullable<AiExplanationViewModel['supportingReasons']>;
}

export const AiExplanationSupportingReasons: React.FC<AiExplanationSupportingReasonsProps> = ({
  reasons
}) => {
  const { t } = useTranslation('reports');
  if (reasons.length === 0) return null;

  return (
    <section
      aria-label={t('lifeAnalysis.aiAuthoredInterpretations')}
      className="rounded-xl border border-indigo-500/20 bg-indigo-950/10 p-4 space-y-3"
    >
      <div className="space-y-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider font-mono-code text-indigo-300">
          {t('lifeAnalysis.aiAuthoredInterpretations')}
        </h3>
        <p className="text-xs text-slate-400">{t('lifeAnalysis.aiAuthoredDisclaimer')}</p>
      </div>
      <ol className="space-y-3">
        {reasons.map((reason, index) => (
          <li key={`${index}:${reason.text}`} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-sm text-slate-200">{reason.text}</p>
            <div className="mt-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                {t('ai.validatedEvidenceReferences')}
              </p>
              <ul className="mt-1 space-y-1 text-xs text-slate-300">
                {reason.evidenceReferences.map((reference) => (
                  <li key={`${reference.referenceNamespace}:${reference.referenceId}`}>
                    <code>{reference.referenceId}</code>
                    {' · '}
                    {t(`ai.referenceNamespaces.${reference.referenceNamespace}`)}
                    {' — '}
                    {reference.evidence.statement}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
};
