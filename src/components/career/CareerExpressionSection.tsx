import { groupCareerExpressionPresentation } from '../../product/analysis/careerExpressionPresentation';
import { careerCandidateLabels } from '../../product/analysis/careerPresentation/careerCandidateLabels';
import React from 'react';
import type { CareerExpressionViewModel } from '../../product/analysis/careerViewModel';
import { Target, Compass, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import { careerNarrativeText } from './careerFormat';

export interface CareerExpressionSectionProps {
  readonly expression: CareerExpressionViewModel;
}

export const CareerExpressionSection: React.FC<CareerExpressionSectionProps> = ({ expression }) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const primaryStyle = careerNarrativeText(expression.primaryStyle, i18n.language);
  const leadershipPotential = careerNarrativeText(expression.leadershipPotential, i18n.language);
  const secondaryTraits = [...new Set(
    (expression.secondaryTraits ?? [])
      .map(trait => careerNarrativeText(trait, i18n.language))
      .filter((trait): trait is string => trait !== undefined)
  )];
  const coverage = expression.coverageSummary;
  let stageAttributionKey: string | undefined;
  if (
    coverage &&
    coverage.patternCandidateCount !== undefined &&
    coverage.patternCandidateRecordCount !== undefined &&
    coverage.distinctCandidateIdCount !== undefined &&
    coverage.conflictedCandidateCount !== undefined &&
    coverage.conflictedQualificationCount !== undefined &&
    coverage.qualificationResultMissingCount !== undefined &&
    coverage.qualifiedPatternCount !== undefined &&
    coverage.eligiblePatternCount !== undefined &&
    coverage.invalidRolePatternCount !== undefined &&
    coverage.roleAssignmentSkippedPatternCount !== undefined &&
    coverage.resolvedMechanismCount !== undefined &&
    coverage.networkResolutionStatus !== undefined
  ) {
    stageAttributionKey = coverage.conflictedCandidateCount > 0 ||
      coverage.conflictedQualificationCount > 0
      ? undefined
      : coverage.networkResolutionStatus === 'MISSING'
      ? 'missingNetworkEvidence'
      : coverage.qualificationResultMissingCount > 0
        ? 'qualificationResultsMissing'
        : coverage.networkResolutionStatus === 'INCOMPLETE'
        ? 'incompleteNetworkEvidence'
        : coverage.patternCandidateCount === 0
          ? 'noPatternsDiscovered'
          : coverage.eligiblePatternCount === 0
            ? 'noPatternsQualified'
            : coverage.invalidRolePatternCount > 0
              ? 'participantRoleAssignmentFailed'
              : coverage.roleAssignmentSkippedPatternCount > 0
                ? 'participantRoleAssignmentSkipped'
              : coverage.resolvedMechanismCount === 0
                ? 'noMechanismRuleMatched'
                : undefined;
  }
  if (expression.status === 'EXECUTED_NO_CANDIDATES') {
    return (
      <div className="bg-ca-surface/50 border border-ca-border/80 rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-surface-raised/60 border border-ca-border/60 text-ca-text-muted">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('ui.expression.executedNoCandidatesTitle')}</h2>
            <p className="text-xs text-ca-text-muted">{t('ui.expression.executedNoCandidatesDescription')}</p>
          </div>
        </div>
        <p className="text-xs text-ca-text-muted italic">{t('ui.expression.executedNoCandidatesMessage')}</p>
        {coverage?.mechanismCandidateCount === 0 && stageAttributionKey && (
          <p className="text-xs text-ca-text-muted">{t(`ui.expression.${stageAttributionKey}`)}</p>
        )}
      </div>
    );
  }
  if (!expression.available) {
    return (
      <div className="bg-ca-surface/50 border border-ca-border/80 rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-surface-raised/60 border border-ca-border/60 text-ca-text-muted">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('ui.expression.unavailableTitle')}</h2>
            <p className="text-xs text-ca-text-muted">{t('ui.expression.unavailableDescription')}</p>
          </div>
        </div>
        <p className="text-xs text-ca-text-muted italic">
          {t('ui.expression.unavailableMessage')}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-2.5 pb-3 border-b border-ca-border/80">
        <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
          <Compass className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-ca-text">{t('ui.expression.title')}</h2>
          <p className="text-xs text-ca-text-muted">{t('ui.expression.description')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {primaryStyle && (
          <div className="p-4 rounded-xl bg-ca-bg/60 border border-ca-border space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-mono-code uppercase tracking-wider text-ca-text-muted">
              <Target className="w-3.5 h-3.5 text-ca-primary" aria-hidden="true" />
              <span>{t('ui.expression.operatingStyle')}</span>
            </div>
            <p className="text-sm font-semibold text-ca-text">{primaryStyle}</p>
          </div>
        )}

        {leadershipPotential && (
          <div className="p-4 rounded-xl bg-ca-bg/60 border border-ca-border space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-mono-code uppercase tracking-wider text-ca-text-muted">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>{t('ui.expression.leadership')}</span>
            </div>
            <p className="text-sm font-semibold text-ca-text">{leadershipPotential}</p>
          </div>
        )}
      </div>

      {secondaryTraits.length > 0 && (
        <div className="pt-2 space-y-2">
          <span className="text-[11px] font-mono-code uppercase tracking-wider text-ca-text-muted block">
            {t('ui.expression.competencies')}
          </span>
          <div className="flex flex-wrap gap-2">
            {secondaryTraits.map((trait, idx) => (
              <span
                key={`${trait}-${idx}`}
                className="px-2.5 py-1 rounded-lg text-xs bg-ca-bg/60 border border-ca-border/80 text-ca-text-muted"
              >
                {trait}
              </span>
            ))}
          </div>
        </div>
      )}

      {expression.candidates.length > 0 && (
        <div className="space-y-2 border-t border-ca-border pt-3">
          <span className="text-[11px] font-mono-code uppercase tracking-wider text-ca-text-muted block">
            {t('ui.expression.candidates')}
          </span>
          <ul className="space-y-2">
            {groupCareerExpressionPresentation(expression.candidates).map(candidate => (
              <li key={candidate.expressionType} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ca-text">{careerStatusLabel(tEnum, 'professionExpressionType', candidate.expressionType)}</span>
                <span className="text-ca-text-muted">{candidate.qualificationCounts.map(({ status, occurrenceCount }) => `${careerCandidateLabels(tEnum, t, status).label}${candidate.qualificationCounts.length > 1 ? ` (${occurrenceCount})` : ''}`).join(' · ')}</span>
              <p className="w-full text-xs text-ca-text-muted">{candidate.qualificationCounts.map(({ status }) => careerCandidateLabels(tEnum, t, status).explanation).join(' ')}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
