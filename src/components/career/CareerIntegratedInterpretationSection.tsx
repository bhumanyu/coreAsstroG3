import React from 'react';
import type { ProductCareerIntegratedInterpretation } from '../../product/analysis/careerIntegratedInterpretationViewModel';
import {
  formatCareerInterpretationAvailability,
  formatCareerLimitation
} from '../../product/analysis/careerInterpretationPresentation';

export interface CareerIntegratedInterpretationSectionProps {
  readonly interpretation: ProductCareerIntegratedInterpretation;
}

/**
 * P4-07 presentation-only component. It renders the already-validated
 * deterministic P4 narrative and limitations; it performs no domain reasoning.
 */
export const CareerIntegratedInterpretationSection: React.FC<
  CareerIntegratedInterpretationSectionProps
> = ({ interpretation }) => (
  <section
    id="career-integrated-interpretation"
    aria-labelledby="career-integrated-interpretation-heading"
    className="scroll-mt-6 rounded-2xl border border-ca-border bg-ca-surface/60 p-5 space-y-5"
  >
    <header className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="career-integrated-interpretation-heading"
          className="text-lg font-semibold text-ca-text"
        >
          Career Interpretation
        </h2>
        <span className="rounded-full border border-ca-border px-3 py-1 text-xs font-medium text-ca-text-muted">
          {formatCareerInterpretationAvailability(interpretation.availability)}
        </span>
      </div>
      <p className="text-xs text-ca-text-muted">
        Explanation of the canonical career conclusion; it is not a separate verdict.
      </p>
      <h3 className="text-base font-medium text-ca-text">{interpretation.headline}</h3>
      <p className="text-sm leading-6 text-ca-text-muted">{interpretation.summary}</p>
    </header>

    <div className="space-y-4">
      {interpretation.sections.map(section => (
        <section key={section.id} aria-label={section.title} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium text-ca-text">{section.title}</h3>
            <span className="text-xs text-ca-text-muted">
              {formatCareerInterpretationAvailability(section.status)}
            </span>
          </div>
          {section.headline ? (
            <p className="text-sm font-medium text-ca-text">{section.headline}</p>
          ) : null}
          {section.paragraphs.map((paragraph, index) => (
            <p key={index} className="text-sm leading-6 text-ca-text-muted">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </div>

    {interpretation.overallExplanation ? (
      <p className="text-sm leading-6 text-ca-text-muted">
        {interpretation.overallExplanation}
      </p>
    ) : null}

    {interpretation.limitations.length > 0 ? (
      <aside
        aria-label="Career interpretation limitations"
        className="rounded-xl border border-ca-border bg-ca-surface p-4"
      >
        <h3 className="font-medium text-ca-text">Limitations</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ca-text-muted">
          {interpretation.limitations.map(limitation => (
            <li key={`${limitation.code}:${limitation.affectedAssessment}`}>
              {formatCareerLimitation(limitation.code)}
            </li>
          ))}
        </ul>
      </aside>
    ) : null}
  </section>
);
