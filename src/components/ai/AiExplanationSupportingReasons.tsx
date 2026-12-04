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
      className="rounded-xl border border-ca-primary/20 bg-ca-primary-soft/10 p-4 space-y-3"
    >
      <div className="space-y-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider font-mono-code text-ca-primary">
          {t('lifeAnalysis.aiAuthoredInterpretations')}
        </h3>
        <p className="text-xs text-ca-text-muted">{t('lifeAnalysis.aiAuthoredDisclaimer')}</p>
      </div>
      <ol className="space-y-3">
        {reasons.map((reason, index) => (
          <li key={`${index}:${reason.text}`} className="rounded-lg border border-ca-border bg-ca-bg/60 p-3">
            <p className="text-sm text-ca-text">{reason.text}</p>
            <div className="mt-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ca-text-muted">
                {t('ai.validatedEvidenceReferences')}
              </p>
              <ul className="mt-1 space-y-1 text-xs text-ca-text-muted">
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
