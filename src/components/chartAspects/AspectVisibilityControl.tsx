import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AspectVisibilityMode } from './chartAspectAdapter';

const modes = ['OFF', 'OUTGOING', 'INCOMING', 'BOTH'] as const;
export function AspectVisibilityControl({ value, onChange }: { value: AspectVisibilityMode; onChange: (mode: AspectVisibilityMode) => void }) {
  const { t } = useTranslation('astrology');
  return <div role="group" aria-label={t('aspects.visibility')} className="flex flex-wrap gap-1 mb-3">
    {modes.map(mode => <button key={mode} type="button" aria-pressed={value === mode} onClick={() => onChange(mode)}
      className={`rounded px-2 py-1 text-xs border focus-visible:ring-2 focus-visible:ring-ca-primary ${value === mode ? 'bg-ca-primary text-white' : 'border-ca-border text-ca-text'}`}>
      {t(`aspects.mode.${mode}`)}
    </button>)}
  </div>;
}
