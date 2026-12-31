import { CareerCopyReferenceButton } from './CareerTraceReferences';
import { careerFallback } from '../../product/analysis/careerPresentation/careerFallback';
import { groupProfessionCandidates } from '../../product/analysis/careerProfessionPresentation';
import React from 'react';
import type { CareerProfessionViewModel } from '../../product/analysis/careerViewModel';
import { getMissingInputLabel } from '../../product/analysis/careerQualificationPresentation';
import type { CareerProfessionStatus } from '../../product/analysis/careerQualificationPresentation';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import { selectPatternQualificationReasons, type PatternQualificationReason } from './patternQualificationReasons';
import type { CareerExperienceDisplayMode } from '../../product/analysis/careerExperienceViewModel';
import { careerNarrativeText } from './careerFormat';

export interface CareerProfessionStatusSectionProps {
  readonly profession: CareerProfessionViewModel;
  readonly displayMode?: CareerExperienceDisplayMode;
}

const isValidStageCounts = (
  stageCounts: CareerProfessionViewModel['stageCounts']
): stageCounts is NonNullable<CareerProfessionViewModel['stageCounts']> => {
  if (!stageCounts || typeof stageCounts !== 'object') {
    return false;
  }

  const valid = (count: number | undefined): count is number =>
    typeof count === 'number' && Number.isInteger(count) && count >= 0;
  const base = [stageCounts.inputExpressions, stageCounts.matchedRules, stageCounts.generatedCandidates,
    stageCounts.d10QualifiedCandidates, stageCounts.d10RemovedCandidates,
    stageCounts.rankingEligibleCandidates, stageCounts.rankedCandidates];
  if (!base.every(valid)) return false;
  const { examinedExpressions, d10ProcessedCandidates, retainedCandidates, deduplicatedCandidates,
    uniqueCandidateFamilies, promotedCandidates, rankedUniqueFamilies } = stageCounts;
  const modern = [examinedExpressions, d10ProcessedCandidates, retainedCandidates, deduplicatedCandidates,
    uniqueCandidateFamilies, promotedCandidates, rankedUniqueFamilies];
  if (modern.every(value => value === undefined)) {
    // Historical snapshots used d10QualifiedCandidates as retained count.
    return stageCounts.d10QualifiedCandidates + stageCounts.d10RemovedCandidates === stageCounts.generatedCandidates &&
      stageCounts.rankingEligibleCandidates <= stageCounts.d10QualifiedCandidates &&
      stageCounts.rankedCandidates <= stageCounts.rankingEligibleCandidates;
  }
  return valid(examinedExpressions) && valid(d10ProcessedCandidates) && valid(retainedCandidates) &&
    valid(deduplicatedCandidates) && valid(uniqueCandidateFamilies) && valid(promotedCandidates) &&
    valid(rankedUniqueFamilies) &&
    examinedExpressions <= stageCounts.inputExpressions &&
    d10ProcessedCandidates + deduplicatedCandidates === stageCounts.generatedCandidates &&
    retainedCandidates + stageCounts.d10RemovedCandidates === d10ProcessedCandidates &&
    stageCounts.d10QualifiedCandidates <= retainedCandidates &&
    uniqueCandidateFamilies <= retainedCandidates &&
    stageCounts.rankingEligibleCandidates <= retainedCandidates &&
    promotedCandidates <= stageCounts.rankingEligibleCandidates &&
    rankedUniqueFamilies <= promotedCandidates && rankedUniqueFamilies <= uniqueCandidateFamilies &&
    rankedUniqueFamilies === stageCounts.rankedCandidates;
};

export const CareerProfessionStatusSection: React.FC<CareerProfessionStatusSectionProps> = ({
  profession,
  displayMode = 'FINDINGS'
}) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const technical = displayMode === 'TECHNICAL';
  const headingId = `career-profession-status-heading-${displayMode.toLowerCase()}`;
  const statusCopyKeyByStatus: Record<CareerProfessionStatus, string> = {
    COMPLETE: 'complete',
    PARTIAL: 'partial',
    INSUFFICIENT_DATA: 'insufficient'
  };
  const statusCopyKey = statusCopyKeyByStatus[profession.status];
  const coverage = profession.coverageSummary;
  const hasCompleteCoverage = Boolean(
    coverage &&
    coverage.mechanismCandidateCount !== undefined &&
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
    coverage.networkResolutionStatus !== undefined &&
    coverage.expressionCount !== undefined &&
    coverage.expressionsWithEvidenceCount !== undefined &&
    coverage.evidenceCount !== undefined &&
    coverage.evidenceWithPlanetAttributionCount !== undefined
  );
  const hasNoResolvedMechanisms =
    profession.status === 'INSUFFICIENT_DATA' &&
    hasCompleteCoverage &&
    coverage?.conflictedCandidateCount === 0 &&
    coverage?.conflictedQualificationCount === 0 &&
    coverage?.qualificationResultMissingCount === 0 &&
    coverage?.resolvedMechanismCount === 0;
  const stageCounts = profession.stageCounts;
  const hasValidStageCounts = isValidStageCounts(stageCounts);
  const modernCounts = hasValidStageCounts && stageCounts.d10ProcessedCandidates !== undefined;
  const retainedCount = hasValidStageCounts ? stageCounts.retainedCandidates ?? stageCounts.d10QualifiedCandidates : undefined;
  const hasMissingProfessionInputs =
    profession.missingInputs.length > 0 ||
    profession.diagnostics.includes('PROFESSION_INPUTS_MISSING');
  const stageExplanationKey = hasValidStageCounts && !hasMissingProfessionInputs
    ? stageCounts.inputExpressions === 0
      ? 'noInputExpressionsExplanation'
      : stageCounts.matchedRules === 0
        ? 'noMatchedRulesExplanation'
        : stageCounts.generatedCandidates === 0
          ? 'noGeneratedCandidatesExplanation'
          : retainedCount === 0 &&
              stageCounts.d10RemovedCandidates > 0
            ? 'noD10QualifiedCandidatesExplanation'
            : (retainedCount ?? 0) > 0 && stageCounts.rankingEligibleCandidates === 0
              ? 'noRankingEligibleCandidatesExplanation'
              : undefined
    : undefined;
  const statusExplanation = hasMissingProfessionInputs
    ? t(`ui.profession.${statusCopyKey}Explanation`)
    : stageExplanationKey
      ? t(`ui.profession.${stageExplanationKey}`)
      : hasNoResolvedMechanisms
        ? t('ui.profession.noResolvedMechanismsExplanation')
        : t(`ui.profession.${statusCopyKey}Explanation`);
  const stageLabels = modernCounts ? [
    ['inputExpressions', 'stageInputExpressions'],
    ['examinedExpressions', 'stageExaminedExpressions'],
    ['matchedRules', 'stageMatchedRules'],
    ['generatedCandidates', 'stageGeneratedCandidates'],
    ['deduplicatedCandidates', 'stageDeduplicatedCandidates'],
    ['d10ProcessedCandidates', 'stageD10ProcessedCandidates'],
    ['retainedCandidates', 'stageRetainedCandidates'],
    ['d10QualifiedCandidates', 'stageD10QualifiedCandidates'],
    ['d10RemovedCandidates', 'stageD10RemovedCandidates'],
    ['uniqueCandidateFamilies', 'stageUniqueCandidateFamilies'],
    ['rankingEligibleCandidates', 'stageRankingEligibleCandidates'],
    ['promotedCandidates', 'stagePromotedCandidates'],
    ['rankedUniqueFamilies', 'stageRankedUniqueFamilies']
  ] as const : [
    ['inputExpressions', 'stageInputExpressions'],
    ['matchedRules', 'stageMatchedRules'],
    ['generatedCandidates', 'stageGeneratedCandidates'],
    ['d10QualifiedCandidates', 'stageRetainedCandidates'],
    ['d10RemovedCandidates', 'stageD10RemovedCandidates'],
    ['rankingEligibleCandidates', 'stageRankingEligibleCandidates'],
    ['rankedCandidates', 'stageRankedCandidates']
  ] as const;
  const missingInputKeys: Record<string, string> = {
    career10HFoundation: 'missingCareer10H',
    career10LFoundation: 'missingCareer10L',
    careerD10CanonicalAnalysis: 'missingD10',
    domainEvidence: 'missingDomainEvidence'
  };
  return (
  <section
    aria-labelledby={headingId}
    className="bg-ca-surface/70 border border-ca-border rounded-2xl p-5 space-y-2"
  >
    <div className="flex items-center justify-between gap-3">
      <h2 id={headingId} className="text-sm font-semibold text-ca-text">
        {t('ui.profession.title')}
      </h2>
      <span className="rounded-md border border-ca-border bg-ca-surface-raised/60 px-2 py-1 text-xs text-ca-text-muted">
        {careerStatusLabel(tEnum, 'professionStatus', profession.status)}
      </span>
    </div>
    <p className="text-xs leading-relaxed text-ca-text-muted">
      {profession.ranking.status === 'UNAVAILABLE' && profession.ranking.diagnostics.includes('PROFESSION_RANKING_REJECTED_BY_D1_GATE')
        ? t('ui.profession.consolidatedRankingUnavailable')
        : statusExplanation}
    </p>
    {!technical && profession.diagnostics.includes('PROFESSION_SECTOR_MAPPING_WITHHELD') && (
      <p className="text-xs text-ca-text-muted">{careerStatusLabel(tEnum, 'professionDiagnostic', 'PROFESSION_SECTOR_MAPPING_WITHHELD')}</p>
    )}
    {technical && hasCompleteCoverage && hasValidStageCounts && stageCounts.inputExpressions === 0 && coverage && (
      <p className="text-[11px] leading-relaxed text-ca-text-muted">
        {t('ui.profession.upstreamCoverageSummary', {
          patternsDetected: coverage.patternCandidateCount,
          qualifiedPatterns: coverage.qualifiedPatternCount,
          eligiblePatterns: coverage.eligiblePatternCount,
          mechanismsResolved: coverage.resolvedMechanismCount,
          expressions: coverage.expressionCount
        })}
      </p>
    )}
    {profession.patternQualifications && profession.patternQualifications.length > 0 && (
      <div className="space-y-2 pt-2">
        <h3 className="text-xs font-semibold text-ca-text-muted">
          {t('ui.profession.patternQualificationBreakdown')}
        </h3>
        <ol
          aria-label={t('ui.profession.patternQualificationsAria')}
          className="space-y-3"
        >
          {profession.patternQualifications.map(pattern => {
            const reasons = selectPatternQualificationReasons(pattern);
            const decisiveReasons = reasons.filter(reason => reason.role === 'DECISIVE');
            const contributingReasons = reasons.filter(reason => reason.role === 'CONTRIBUTING');
            const classificationLabel = careerFallback(tEnum, 'enums', `careerPatternClassification.${pattern.classification}`);
            const normalizedClassification = classificationLabel.trim().toLowerCase();
            const normalizedName = pattern.name.trim().toLowerCase();
            const patternHeading = normalizedClassification === normalizedName || !normalizedName
              ? classificationLabel
              : `${classificationLabel} · ${pattern.name.trim()}`;
            const reasonText = (reason: PatternQualificationReason): string => {
              if (reason.category === 'STRUCTURAL_EVIDENCE') {
                return t('ui.profession.patternReason.STRUCTURAL_EVIDENCE', {
                  explanation: reason.detail ?? ''
                });
              }
              if (reason.category === 'FULLY_ASSESSED_WEAK_PARTICIPANT') {
                const planet = reason.detail
                  ? careerFallback(tEnum, 'enums', `careerPatternParticipantPlanet.${reason.detail}`)
                  : t('ui.profession.unknownParticipant');
                if (reason.condition) {
                  return t('ui.profession.patternFullyAssessedWeakParticipant', {
                    planet,
                    condition: t(`ui.profession.patternAdverseCondition.${reason.condition}`)
                  });
                }
                return t('ui.profession.patternDecisionReason.FULLY_ASSESSED_WEAK_PARTICIPANT', { planet });
              }
              return t(`ui.profession.patternDecisionReason.${reason.category}`, {
                detail: reason.detail ?? ''
              });
            };

            return (
            <li
              key={pattern.patternId}
              className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 space-y-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-xs font-medium text-ca-text">
                  {patternHeading}
                </h4>
                <span className="rounded-md border border-ca-border bg-ca-surface-raised/60 px-2 py-1 text-[11px] text-ca-text-muted">
                  {careerFallback(tEnum, 'enums', `careerPatternQualificationStatus.${pattern.status}`)}
                </span>
              </div>
              {decisiveReasons.length > 0 && (
                <ul
                  aria-label={t('ui.profession.patternQualificationReasons')}
                  className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted"
                >
                  {decisiveReasons.map((reason, index) => (
                    <li key={`${reason.category}-${reason.detail ?? ''}-${index}`}>{reasonText(reason)}</li>
                  ))}
                </ul>
              )}
              {contributingReasons.length > 0 && (
                <div className="space-y-1">
                  <h5 className="text-xs font-medium text-ca-text-muted">{t('ui.profession.relatedObservations')}</h5>
                  <ul
                    aria-label={t('ui.profession.relatedObservations')}
                    className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted"
                  >
                    {contributingReasons.map((reason, index) => (
                      <li key={`${reason.category}-${reason.detail ?? ''}-${index}`}>{reasonText(reason)}</li>
                    ))}
                  </ul>
                </div>
              )}
              {technical && pattern.decisionBlockingReasons.length > 0 && (
                <ul
                  aria-label={t('ui.profession.patternBlockingReasons')}
                  className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted"
                >
                  {pattern.decisionBlockingReasons.map((reason, index) => (
                    <li key={`${reason.kind}-${index}`}>
                      {t('ui.profession.patternBlockingReasonTechnicalLine', {
                        kind: careerFallback(tEnum, 'enums', `careerPatternBlockingReasonKind.${reason.kind}`),
                        reason: reason.reason
                      })}
                    </li>
                  ))}
                </ul>
              )}
              {technical && pattern.deferredDimensions.length > 0 && (
                <p className="text-xs text-ca-text-muted">
                  {t('ui.profession.patternDeferredDimensions', {
                    dimensions: pattern.deferredDimensions
                      .map(dimension => careerFallback(tEnum, 'enums', `careerPatternDeferredDimension.${dimension}`))
                      .join(', ')
                  })}
                </p>
              )}
              {technical && pattern.participants.length > 0 && (
                <ul
                  aria-label={t('ui.profession.patternParticipantEvidence')}
                  className="space-y-1 text-xs text-ca-text-muted"
                >
                  {pattern.participants.map((participant, index) => {
                    const factors = [
                      participant.combustion
                        ? t('ui.profession.patternParticipantCombustion', {
                            value: careerFallback(tEnum, 'enums', `careerPatternCombustion.${participant.combustion}`)
                          })
                        : undefined,
                      participant.affliction
                        ? t('ui.profession.patternParticipantAffliction', {
                            value: careerFallback(tEnum, 'enums', `careerPatternAffliction.${participant.affliction}`)
                          })
                        : undefined,
                      participant.dignity
                        ? t('ui.profession.patternParticipantDignity', {
                            value: careerFallback(tEnum, 'enums', `careerPatternDignity.${participant.dignity}`)
                          })
                        : undefined,
                      participant.positiveFactorLabels.length > 0
                        ? t('ui.profession.patternParticipantPositiveFactors', {
                            factors: participant.positiveFactorLabels
                              .map(factor => careerFallback(tEnum, 'enums', `careerPatternFactor.${factor}`))
                              .join(', ')
                          })
                        : undefined,
                      participant.negativeFactorLabels.length > 0
                        ? t('ui.profession.patternParticipantNegativeFactors', {
                            factors: participant.negativeFactorLabels
                              .map(factor => careerFallback(tEnum, 'enums', `careerPatternFactor.${factor}`))
                              .join(', ')
                          })
                        : undefined
                    ].filter((factor): factor is string => factor !== undefined);
                    return (
                      <li key={`${pattern.patternId}-participant-${index}`}>
                        {t('ui.profession.patternParticipantEvidenceLine', {
                          planet: careerFallback(tEnum, 'enums', `careerPatternParticipantPlanet.${participant.planet}`),
                          relevance: careerFallback(tEnum, 'enums', `careerPatternRelevance.${participant.relevance}`),
                          condition: careerFallback(tEnum, 'enums', `careerPatternCondition.${participant.condition}`),
                          assessment: participant.conditionAssessment
                            ? careerFallback(tEnum, 'enums', `careerPatternConditionAssessment.${participant.conditionAssessment}`)
                            : t('ui.profession.patternAssessmentUnavailable'),
                          factors: factors.length > 0
                            ? factors.join('; ')
                            : t('ui.profession.patternParticipantNoFactors')
                        })}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
            );
          })}
        </ol>
      </div>
    )}
    {technical && hasValidStageCounts && (
      <div className="space-y-2 pt-2">
        <h3 className="text-xs font-semibold text-ca-text-muted">{t('ui.profession.stageCountsHeading')}</h3>
        <ol aria-label={t('ui.profession.stageCountsAria')} className="grid gap-2 sm:grid-cols-2">
          {stageLabels.map(([countKey, labelKey], index) => (
            <li key={countKey} className="flex items-center justify-between gap-3 rounded-lg border border-ca-border bg-ca-bg/40 px-3 py-2 text-xs">
              <span className="text-ca-text-muted">{index + 1}. {t(`ui.profession.${labelKey}`)}</span>
              <span className="font-semibold tabular-nums text-ca-text">{stageCounts[countKey]}</span>
            </li>
          ))}
        </ol>
      </div>
    )}
    {technical && profession.missingInputs.length > 0 && (
      <div className="space-y-1 pt-1">
        <h3 className="text-xs font-semibold text-ca-text-muted">{t('ui.profession.missingInputs')}</h3>
        <ul
          aria-label={t('ui.profession.missingInputsAria')}
          className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted"
        >
          {profession.missingInputs.map((input) => {
            const key = missingInputKeys[input];
            return <li key={input}>{key ? t(`ui.profession.${key}`) : getMissingInputLabel(input)}</li>;
          })}
        </ul>
      </div>
    )}
    {technical && profession.diagnostics.length > 0 && (
      <ul aria-label={t('ui.profession.analysisDiagnostics')} className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted">
        {profession.diagnostics.map((diagnostic) => (
          <li key={diagnostic}>{careerStatusLabel(tEnum, 'professionDiagnostic', diagnostic)}</li>
        ))}
      </ul>
    )}
    <div className="space-y-2 pt-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold text-ca-text-muted">{t('ui.profession.ranking')}</h3>
        <span className="text-[11px] text-ca-text-muted">{careerStatusLabel(tEnum, 'productAvailability', profession.ranking.status)}</span>
      </div>
      <p className="text-xs leading-relaxed text-ca-text-muted">
        {t('ui.profession.rankingDescription')}
      </p>
      <p className="text-xs leading-relaxed text-ca-text-muted">
        {t('ui.profession.hierarchyExplanation')}
      </p>
      {(technical || (modernCounts && profession.ranking.status === 'UNAVAILABLE')) && profession.ranking.diagnostics.length > 0 && (
        <ul aria-label={t('ui.profession.rankingDiagnostics')} className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted">
          {profession.ranking.diagnostics.map((diagnostic) => (
            <li key={diagnostic} title={diagnostic}>
              {careerStatusLabel(tEnum, 'professionDiagnostic', diagnostic)}
            </li>
          ))}
        </ul>
      )}
      {profession.ranking.rankedCandidates.length > 0 ? (
        <ol aria-label={t('ui.profession.rankingAria')} className="space-y-2">
          {profession.ranking.rankedCandidates.map((candidate) => {
            const domain = careerStatusLabel(tEnum, 'professionDomain', candidate.domain);
            const family = careerStatusLabel(tEnum, 'professionFamily', candidate.family);
            return (
                <li key={candidate.candidateId} className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-medium text-ca-text">
                      #{candidate.rank} · {domain} / {family}
                    </h4>
                    <span className="text-xs text-ca-text-muted">{careerStatusLabel(tEnum, 'professionCandidateStatus', candidate.d10Status)}</span>
                  </div>
                  <p className="text-xs text-ca-text-muted">{candidate.alternativeExplanation}</p>
                  {technical && <details open className="border-t border-ca-border pt-2 text-[11px] text-ca-text-muted">
                    <summary className="cursor-pointer">{t('ui.profession.rankingTrace')}</summary>
                    <p className="mt-2">{t('ui.profession.scorePoints', { points: candidate.score })} · {t('ui.profession.confidence', { confidence: careerStatusLabel(tEnum, 'productConfidence', candidate.confidence) })}</p>
                    {candidate.scoreContributions.length > 0 && (
                      <ul aria-label={t('ui.profession.contributionsAria', { domain, family })} className="space-y-1">
                        {candidate.scoreContributions.map((contribution) => (
                          <li key={`${contribution.referenceType}:${contribution.referenceId}`}>
                            {careerStatusLabel(tEnum, 'professionReferenceType', contribution.referenceType)} · {contribution.referenceId} · {t(contribution.points > 0 ? 'ui.profession.pointsPositive' : 'ui.profession.points', { points: contribution.points })} — {contribution.explanation}
                          </li>
                        ))}
                      </ul>
                    )}
                  </details>}
                  <dl className="grid gap-1 text-xs text-ca-text-muted sm:grid-cols-2">
                    <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.profession.d10')}: </dt><dd className="inline">{careerStatusLabel(tEnum, 'professionCandidateStatus', candidate.d10Status)} ({careerStatusLabel(tEnum, 'productDirection', candidate.d10Direction)})</dd></div>
                    {technical && <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.profession.evidenceCoverage')}: </dt><dd className="inline">{careerStatusLabel(tEnum, 'careerAxisCoverage', candidate.evidenceCoverage.status)} · {t('ui.profession.occurrences', { count: candidate.evidenceCoverage.occurrenceCount })} · {t('ui.profession.roots', { count: candidate.evidenceCoverage.rootIdentityCount })}</dd></div>}
                  </dl>
                  {candidate.reasons.length > 0 && (
                    <ul aria-label={t('ui.profession.reasonsAria', { domain, family })} className="list-disc space-y-1 pl-5 text-xs text-ca-text-muted">
                      {candidate.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                    </ul>
                  )}
                  {candidate.counterEvidenceReasons.length > 0 && (
                    <ul aria-label={t('ui.profession.counterEvidenceAria', { domain, family })} className="list-disc space-y-1 pl-5 text-xs text-amber-300">
                      {candidate.counterEvidenceReasons.map((reason) => <li key={reason}>{reason}</li>)}
                    </ul>
                  )}
                  {technical && <details open className="border-t border-ca-border pt-2 text-[11px] text-ca-text-muted">
                    <summary className="cursor-pointer">{t('ui.profession.provenance')}</summary>
                    <p className="mt-2">{t('ui.profession.candidateReference')}: {candidate.candidateId}</p>
                    <p>{t('ui.profession.supportingOccurrences')}: {candidate.supportingEvidenceOccurrenceIds.join(', ') || t('ui.axes.none')}</p>
                    <p>{t('ui.profession.d10Occurrences')}: {candidate.d10EvidenceOccurrenceIds.join(', ') || t('ui.axes.none')}</p>
                    <p>{t('ui.profession.counterOccurrences')}: {candidate.counterEvidenceOccurrenceIds.join(', ') || t('ui.axes.none')}</p>
                  </details>}
                </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-xs leading-relaxed text-ca-text-muted">
          {t('ui.profession.noRanking')}
        </p>
      )}
    </div>
    <div className="space-y-2 pt-2">
      <h3 className="text-xs font-semibold text-ca-text-muted">{t('ui.profession.expressionCandidates')}</h3>
      <p className="text-xs text-ca-text-muted">
        {t('ui.profession.candidateDescription')}
      </p>
      {profession.candidates.length === 0 ? (
        <p className="text-xs leading-relaxed text-ca-text-muted">
          {t('ui.profession.noCandidates')}
        </p>
      ) : (
        <ul aria-label={t('ui.profession.candidatesAria')} className="space-y-3">
          {groupProfessionCandidates(profession.candidates).map(group => {
            const domain = careerStatusLabel(tEnum, 'professionDomain', group.domain ?? '');
            const family = careerStatusLabel(tEnum, 'professionFamily', group.family);
            return (
              <li
              key={group.key}
              className="rounded-lg border border-ca-border bg-ca-bg/40 p-3 space-y-2"
            >
              <h4 className="text-sm font-medium text-ca-text">
                {domain} · {family}
              </h4>
              {group.members.map(candidate => <div key={candidate.candidateId} className="space-y-2">
              <p className="text-xs text-ca-text-muted">{t('ui.profession.basis')}: {careerStatusLabel(tEnum, 'professionBasis', candidate.basis)} · {t('ui.profession.d10Status')}: {careerStatusLabel(tEnum, 'professionCandidateStatus', candidate.d10Status)}</p>
              {candidate.rankingAssessment && <p className="text-xs text-ca-text-muted">{t(candidate.rankingAssessment.promoted ? 'ui.profession.candidatePromoted' : candidate.rankingAssessment.eligible ? 'ui.profession.candidateEligibleNotPromoted' : 'ui.profession.candidateIneligible')}</p>}
              {candidate.rankingAssessment?.reasons.filter(reason => !profession.ranking.diagnostics.includes(reason)).map(reason => <p key={reason} className="text-xs text-ca-text-muted">{careerStatusLabel(tEnum, 'professionDiagnostic', reason)}</p>)}
              {technical ? <details className="text-[11px] text-ca-text-muted break-all">
                <summary className="cursor-pointer">{t('ui.profession.candidateDetail')}</summary>
                <dl className="mt-2 grid gap-1 sm:grid-cols-2">
                  {candidate.rankingAssessment && <div><dt className="inline font-semibold">{t('ui.profession.candidateReference')}: </dt><dd className="inline break-all">{candidate.candidateId} <CareerCopyReferenceButton id={candidate.candidateId} /></dd></div>}
                  <div><dt className="inline font-semibold">{t('ui.profession.patternRefs')}: </dt><dd className="inline">{candidate.patternIds.join(', ') || t('ui.axes.none')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.profession.expressions')}: </dt><dd className="inline">{candidate.expressionTypes.map((value) => careerStatusLabel(tEnum, 'professionExpressionType', value)).join(', ') || t('ui.axes.none')}</dd></div>
                  <div><dt className="inline font-semibold">{t('ui.profession.mechanismTypes')}: </dt><dd className="inline">{candidate.mechanismTypes.map((value) => careerStatusLabel(tEnum, 'professionMechanismType', value)).join(', ') || t('ui.axes.none')}</dd></div>
                </dl>
              </details> : <p className="text-xs text-ca-text-muted">{t('ui.profession.expressions')}: {candidate.expressionTypes.map(value => careerStatusLabel(tEnum, 'professionExpressionType', value)).join(', ') || t('ui.axes.none')} · {t('ui.profession.mechanismTypes')}: {candidate.mechanismTypes.map(value => careerStatusLabel(tEnum, 'professionMechanismType', value)).join(', ') || t('ui.axes.none')}</p>}
              {candidate.evidence.length > 0 && (
                <ul aria-label={t('ui.profession.evidenceForAria', { domain, family })} className="space-y-2">
                  {candidate.evidence.map((evidence) => (
                    <li key={evidence.evidenceId} className="border-t border-ca-border pt-2 text-xs text-ca-text-muted">
                      <p>{careerNarrativeText(evidence.statement, i18n.language) ?? t('presentation.unavailable')}</p>
                      {technical && <dl className="mt-1 grid gap-1 sm:grid-cols-2">
                        <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.profession.evidenceId')}: </dt><dd className="inline break-all">{evidence.evidenceId} <CareerCopyReferenceButton id={evidence.evidenceId} /></dd></div>
                        <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.profession.ruleId')}: </dt><dd className="inline break-all">{evidence.ruleId} <CareerCopyReferenceButton id={evidence.ruleId} /></dd></div>
                        <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.profession.sourceIds')}: </dt><dd className="inline break-all">{evidence.sourceIds.length ? evidence.sourceIds.map(id => <span key={id} className="block">{id} <CareerCopyReferenceButton id={id} /></span>) : t('ui.axes.none')}</dd></div>
                        {evidence.linkage && (
                          <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.profession.linkage')}: </dt><dd className="inline">{careerStatusLabel(tEnum, 'professionEvidenceLinkage', evidence.linkage)}</dd></div>
                        )}
                        {evidence.unresolvedMechanismIds && evidence.unresolvedMechanismIds.length > 0 && (
                          <div><dt className="inline font-semibold text-ca-text-muted">{t('ui.profession.unresolvedMechanisms')}: </dt><dd className="inline">{evidence.unresolvedMechanismIds.join(', ')}</dd></div>
                        )}
                      </dl>
                      }
                    </li>
                  ))}
                </ul>
              )}
              </div>)}
            </li>
            );
          })}
        </ul>
      )}
    </div>
  </section>
  );
};
