import React from 'react';
import { useTranslation } from 'react-i18next';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';

export function resolveLifeNarrative(value: string | undefined | null, language: string) {
  const copy = resolveUserFacingCopy(language);
  if (!value?.trim() || /\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b|\b(?:ev|rule|evidence|candidate|occurrence)[_-][a-z0-9_-]+\b|\b(?:ruleId|evidenceId)\b/i.test(value) && /\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b|\b(?:ev|rule|evidence|candidate|occurrence)[_-][a-z0-9_-]+\b|\b(?:ruleId|evidenceId)\b/.test(value)) return { kind: 'absent' as const, text: copy.notAvailable };
  if (/^[A-Z][A-Z0-9_]*$/.test(value.trim())) return { kind: 'absent' as const, text: copy.notAvailable };
  const hi = language.toLowerCase().split(/[-_]/)[0] === 'hi';
  const devanagari = /[\u0900-\u097f]/.test(value);
  if (hi === devanagari) return { kind: 'available' as const, text: value };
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
