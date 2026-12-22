import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ProductCareerIntegratedInterpretation } from '../../product/analysis/careerIntegratedInterpretationViewModel';

export interface CareerIntegratedInterpretationSectionProps {
  readonly interpretation: ProductCareerIntegratedInterpretation;
}

/**
 * P4-07 presentation-only component. It renders the already-validated
 * deterministic P4 narrative and limitations; it performs no domain reasoning.
 */
export const CareerIntegratedInterpretationSection: React.FC<
  CareerIntegratedInterpretationSectionProps
> = ({ interpretation }) => {
  const { t } = useTranslation('career');
  return (
    <section
      id="career-integrated-interpretation"
      tabIndex={-1}
      aria-labelledby="career-integrated-interpretation-heading"
      className="scroll-mt-6 rounded-2xl border border-ca-border bg-ca-surface/60 p-5 space-y-5"
    >
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="career-integrated-interpretation-heading" className="text-lg font-semibold text-ca-text">
            {t('ui.integratedInterpretation.title')}
          </h2>
          <span className="rounded-full border border-ca-border px-3 py-1 text-xs font-medium text-ca-text-muted">
            {t(`ui.integratedInterpretation.availability.${interpretation.availability}`)}
          </span>
        </div>
        <p className="text-xs text-ca-text-muted">
          {t('ui.integratedInterpretation.explanationOnly')}
        </p>
      </header>

      <div className="space-y-4">
        {interpretation.sections.filter(section => section.id !== 'OVERALL').map(section => (
          <section
            key={section.id}
            aria-label={t(`ui.integratedInterpretation.sections.${section.id}`)}
            className="space-y-2"
          >
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-medium text-ca-text">
                {t(`ui.integratedInterpretation.sections.${section.id}`)}
              </h3>
              <span className="text-xs text-ca-text-muted">
                {t(`ui.integratedInterpretation.availability.${section.status}`)}
              </span>
            </div>
            {section.paragraphs.map((paragraph, index) => (
              <p key={index} className="text-sm leading-6 text-ca-text-muted">{paragraph}</p>
            ))}
          </section>
        ))}
      </div>

      {interpretation.overallExplanation ? (
        <div className="space-y-1">
          <h3 className="font-medium text-ca-text">{t('ui.integratedInterpretation.explanatoryContext')}</h3>
          <p className="text-sm leading-6 text-ca-text-muted">{interpretation.overallExplanation}</p>
        </div>
      ) : null}

      {interpretation.limitations.length > 0 ? (
        <aside
          aria-label={t('ui.integratedInterpretation.limitationsTitle')}
          className="rounded-xl border border-ca-border bg-ca-surface p-4"
        >
          <h3 className="font-medium text-ca-text">{t('ui.integratedInterpretation.limitationsTitle')}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ca-text-muted">
            {interpretation.limitations.map(limitation => (
              <li key={`${limitation.code}:${limitation.affectedAssessment}`}>
                {t(`ui.integratedInterpretation.limitations.${limitation.code}`)}
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </section>
  );
};
