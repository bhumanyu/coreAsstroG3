import React from 'react';
import { useTranslation } from 'react-i18next';

export interface CareerNarrativeOriginalTextProps {
  /** Original producer narrative preserved verbatim (locale-unavailable case only). */
  readonly text: string;
  readonly className?: string;
}

/**
 * Technical/details disclosure that preserves the original producer narrative
 * with an explicit language label when the localized fallback is shown.
 * Render only with `careerNarrativeOriginalText(...)` output.
 */
export const CareerNarrativeOriginalText: React.FC<CareerNarrativeOriginalTextProps> = ({
  text,
  className = 'text-xs text-ca-text-muted'
}) => {
  const { t } = useTranslation('career');
  return (
    <details className={className}>
      <summary className="cursor-pointer">{t('presentation.narrativeOriginalLabel')}</summary>
      <p className="mt-1 leading-relaxed">{text}</p>
    </details>
  );
};
