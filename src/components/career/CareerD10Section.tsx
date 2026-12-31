import React from 'react';
import { CareerD10AnalyticalDetails } from './CareerD10AnalyticalDetails';
import type { CareerD10ViewModel } from '../../product/analysis/careerViewModel';
import { getD10RelationshipBadgeClass } from './careerFormat';
import { Layers, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import { careerNarrativeText, careerNarrativeOriginalText } from './careerFormat';
import { CareerNarrativeOriginalText } from './CareerNarrativeOriginalText';

export interface CareerD10SectionProps {
  readonly d10: CareerD10ViewModel;
  /** Navigates to the divisional charts workspace pre-selected on D10. */
  readonly onOpenD10Chart?: () => void;
}

export const CareerD10Section: React.FC<CareerD10SectionProps> = ({ d10, onOpenD10Chart }) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const formattedRelationship = careerStatusLabel(tEnum, 'divisionalRelationship', d10.relationship);
  const badgeClass = getD10RelationshipBadgeClass(d10.relationship);
  const isAvailable = d10.relationship !== 'UNAVAILABLE';
  // Retained analytical metadata is analytical context only while the D10
  // relationship assessment itself is unavailable — never a confirmation.
  const analyticalOnly = !isAvailable && Boolean(d10.analyticalQualification);
  const cleanedStatement = d10.statement
    ?.replace(/\s*\(natal:\s*[^,)]*,\s*D10:\s*[^)]*\)\.?$/, '.')
    .replace(/\s*\(\s*,\s*\)\.?$/, '.');
  const statement = careerNarrativeText(cleanedStatement, i18n.language);
  const statementOriginal = careerNarrativeOriginalText(cleanedStatement, i18n.language);

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('ui.d10.title')}</h2>
            <p className="text-xs text-ca-text-muted">{t('ui.d10.description')}</p>
          </div>
        </div>

        <div>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider border ${badgeClass}`}
          >
            {formattedRelationship}
          </span>
        </div>
      </div>

      {d10.analyticalQualification && (analyticalOnly ? (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-2">
          <p className="text-xs font-semibold text-amber-300">{t('ui.d10.retainedAnalysis')}</p>
          <CareerD10AnalyticalDetails qualification={d10.analyticalQualification} />
        </div>
      ) : (
        <CareerD10AnalyticalDetails qualification={d10.analyticalQualification} />
      ))}

      {isAvailable ? (
        <div className="space-y-3">
          {statement && (
            <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
              {statement}
            </p>
          )}
          {statementOriginal && <CareerNarrativeOriginalText text={statementOriginal} />}
          <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-3 rounded-xl border border-ca-border/60">
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
            <span>
              {t('ui.d10.evaluated')}
            </span>
          </div>
          {onOpenD10Chart && (
            <button
              type="button"
              onClick={onOpenD10Chart}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/30 bg-teal-500/10 px-3 py-1.5 text-xs font-medium text-teal-300 transition-colors hover:bg-teal-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
            >
              {t('ui.d10.viewChart')}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-3 rounded-xl border border-ca-border/60">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            {statement || t('ui.d10.unavailable')}
          </span>
        </div>
      )}
      {!isAvailable && statementOriginal && <CareerNarrativeOriginalText text={statementOriginal} />}
    </div>
  );
};
