import { careerHierarchyPresentation } from '../../product/analysis/careerPresentation/careerHierarchyPresentation';
import { careerPlanet } from '../../product/analysis/careerPresentation/careerTerminology';
import { careerDateFormat } from '../../product/analysis/careerPresentation/careerDateFormat';
import React from 'react';
import type { CareerDashaViewModel, CareerDashaPeriodViewModel } from '../../product/analysis/careerViewModel';
import { AlertCircle, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import { getEvidenceRoleBadgeClass, careerNarrativeText, formatCurrentActivation } from './careerFormat';
import { careerStatusLabel, careerClassificationLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';

/**
 * Tokens `formatCurrentActivation` can localize. Any other non-empty value is
 * treated as producer prose and passed through the narrative locale gate.
 */
const CURRENT_ACTIVATION_TOKENS: ReadonlySet<string> = new Set([
  'ACTIVE', 'PARTIALLY_ACTIVE', 'INACTIVE', 'LOW', 'STRONG', 'MODERATE',
  'INSUFFICIENT_DATA', 'UNKNOWN', 'UNAVAILABLE'
]);

export interface CareerDashaSectionProps {
  readonly dasha: CareerDashaViewModel;
  readonly displayTimeZone?: string;
}

const PeriodCard: React.FC<{ period: CareerDashaPeriodViewModel; displayTimeZone: string }> = ({ period, displayTimeZone }) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const copy = resolveUserFacingCopy(i18n.language);
  const roleLabel = period.role === 'UNAVAILABLE'
    ? tEnum("productEvidenceRole.UNAVAILABLE")
    : copy.evidenceRoleLabels[period.role] ?? copy.unknownEvidenceRoleLabel;
  const directionLabel = copy.evidenceDirectionLabels[period.direction] ?? copy.unknownEvidenceDirectionLabel;
  const effectLabel = careerClassificationLabel(period.effect, i18n.language);
  const roleClass = getEvidenceRoleBadgeClass(period.role);
  const directionClass = period.direction === 'SUPPORT'
    ? 'border-emerald-800/80 text-emerald-300'
    : period.direction === 'CHALLENGE'
      ? 'border-rose-800/80 text-rose-300'
      : 'border-ca-border/80 text-ca-text-muted';
  const tally = period.evidenceTally;
  const tallyParts = tally ? [
    tally.supportingCount > 0 ? t('ui.dasha.evidenceTally.supporting', { count: tally.supportingCount }) : null,
    tally.challengingCount > 0 ? t('ui.dasha.evidenceTally.challenging', { count: tally.challengingCount }) : null,
    tally.neutralCount > 0 ? t('ui.dasha.evidenceTally.neutral', { count: tally.neutralCount }) : null
  ].filter((part): part is string => part !== null) : [];

  return (
    <article className="bg-ca-bg/60 border border-ca-border rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-ca-border/80 pb-2">
        <span className="text-xs font-semibold tracking-wider text-ca-text-muted">
          {t(`ui.dasha.levels.${period.level}`)}
        </span>
        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${roleClass}`}>
          {roleLabel}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-base font-bold text-ca-text">
          {period.planet ? careerPlanet(t, period.planet) : t('ui.dasha.unknownPlanet')}
        </span>
        <span className={`px-2 py-0.5 rounded text-xs font-medium border ${directionClass}`}>
          {directionLabel}
        </span>
      </div>
      {(period.start || period.end) && <p className="text-xs text-ca-text-muted">{careerDateFormat(period.start, i18n.language, displayTimeZone, t('presentation.unavailable'))} — {careerDateFormat(period.end, i18n.language, displayTimeZone, t('presentation.unavailable'))}</p>}
      <p className="text-sm text-ca-text-muted leading-relaxed">{careerNarrativeText(period.statement, i18n.language) ?? effectLabel}</p>
      {period.reasonText && (
        <p className="text-xs text-ca-text-muted leading-relaxed italic">{period.reasonText}</p>
      )}
      {period.diagnostics?.includes('C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE') && (
        <p className="text-xs text-amber-300">
          {t('ui.dasha.expressionAnalysisUnavailable')}
        </p>
      )}
      {period.conditionAssessment === 'PARTIAL' && (
        <p className="text-xs text-amber-300">{t('ui.dasha.partialAssessment')}</p>
      )}
      {tallyParts.length > 0 && (
        <p className="text-xs text-ca-text-muted">
          {tallyParts.join(' · ')} {t('ui.dasha.evidenceTally.suffix')}
        </p>
      )}
      {period.evidence.length > 0 && (
        <details className="border-t border-ca-border/60 pt-2">
          <summary className="cursor-pointer text-xs text-ca-text-muted">
            {t('ui.dasha.evidence')} ({period.evidence.length})
          </summary>
          <ul className="mt-2 space-y-1">
            {period.evidence.map(item => (
              <li key={item.id} className="text-xs text-ca-text-muted">
                <span className="font-medium text-ca-text-muted">{item.title}: </span>
                {item.explanation}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
};

export const CareerDashaSection: React.FC<CareerDashaSectionProps> = ({ dasha, displayTimeZone = 'UTC' }) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const copy = resolveUserFacingCopy(i18n.language);
  const isAvailable = dasha.status === 'AVAILABLE';
  const hierarchyAssessment = dasha.hierarchyAssessment;
  const hierarchyPresentation = careerHierarchyPresentation(t, hierarchyAssessment, dasha.periods, i18n);
  const hierarchyReason = hierarchyPresentation.reason;
  const availabilityLabel = careerStatusLabel(tEnum, 'productAvailability', dasha.status);
  const hasPeriods = dasha.periods.length > 0;
  const rawActivation = dasha.currentActivation?.trim();
  const activationText = rawActivation === undefined || rawActivation === ''
    ? undefined
    : CURRENT_ACTIVATION_TOKENS.has(rawActivation.toUpperCase())
      ? formatCurrentActivation(rawActivation)
      : careerNarrativeText(rawActivation, i18n.language);

  return (
    <section aria-labelledby="career-dasha-title" className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="career-dasha-title" className="text-base font-semibold text-ca-text">
              {t('ui.dasha.title')}
            </h2>
            <p className="text-xs text-ca-text-muted">{t('ui.dasha.description')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            aria-label={t('ui.dasha.availabilityLabel', { value: availabilityLabel })}
            className="px-3 py-1 rounded-lg text-xs font-semibold border border-ca-border/80 text-ca-text-muted"
          >
            {availabilityLabel}
          </span>
          {isAvailable && (
            <span className="px-3 py-1 rounded-lg text-xs font-semibold border border-amber-500/30 bg-amber-500/10 text-amber-300">
              {t('ui.dasha.activeWindow')}
            </span>
          )}
        </div>
      </div>
      {hierarchyAssessment && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-1">
          <p className="text-xs font-semibold text-ca-text">
            {t('ui.dasha.combinedHierarchy')}: {careerStatusLabel(tEnum, 'dashaHierarchyResolutionStatus', hierarchyAssessment.resolutionStatus)}
            {hierarchyAssessment.overallEffect
              ? ` · ${careerClassificationLabel(hierarchyAssessment.overallEffect, i18n.language)}`
              : ''}
          </p>
          <p className="text-xs text-ca-text-muted">{hierarchyPresentation.levels}</p>
          {hierarchyReason && (
            <p className="text-xs text-ca-text-muted leading-relaxed">{hierarchyReason}</p>
          )}
        </div>
      )}
      {hasPeriods ? (
        <div className="space-y-3">
          {activationText && (
            <p className="text-sm text-ca-text-muted leading-relaxed">{activationText}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {dasha.periods.map((period, idx) => (
              <PeriodCard key={`${period.level}-${period.planet || 'unknown'}-${idx}`} period={period} displayTimeZone={displayTimeZone} />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm text-ca-text-muted bg-ca-bg/40 p-4 rounded-xl border border-ca-border/60">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span>{t('ui.dasha.unavailableMessage')}</span>
        </div>
      )}
    </section>
  );
};
