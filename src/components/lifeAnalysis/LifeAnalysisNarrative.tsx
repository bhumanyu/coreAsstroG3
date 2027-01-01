import { containsTechnicalIdentifier, matchesNarrativeScript } from '../../product/life-analysis/narrativeSafety';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';

export function resolveLifeNarrative(value: string | undefined | null, language: string) {
  const copy = resolveUserFacingCopy(language);
  if (!value?.trim() || containsTechnicalIdentifier(value)) return { kind: 'absent' as const, text: copy.notAvailable };
  if (matchesNarrativeScript(value, language)) return { kind: 'available' as const, text: value };
  return { kind: 'locale-unavailable' as const, text: copy.notAvailable, sourceText: value };
}

export function LifeAnalysisNarrative({ value, className }: { value?: string | null; className?: string }) {
  const { t, i18n } = useTranslation('reports');
  const result = resolveLifeNarrative(value, i18n.language);
  return <div className={className}>
    <p>{result.kind === 'locale-unavailable' ? t('lifeAnalysis.presentation.languageUnavailable') : result.text}</p>
    {result.kind === 'locale-unavailable' && <details className="mt-2 text-xs break-words"><summary className="cursor-pointer focus-visible:outline">{t('lifeAnalysis.presentation.original')}</summary><p className="mt-1">{result.sourceText}</p></details>}
  </div>;
}
