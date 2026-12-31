import { careerPlanet } from '../../product/analysis/careerPresentation/careerTerminology';
import { careerHierarchyPresentation } from '../../product/analysis/careerPresentation/careerHierarchyPresentation';
import { careerCandidateLabels } from '../../product/analysis/careerPresentation/careerCandidateLabels';
import { hasCareerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import { careerDateFormat } from '../../product/analysis/careerPresentation/careerDateFormat';
import { CareerNarrativeSection, CareerNarrativeFactors } from './CareerNarrativeSection';
import { CareerNatalPathwaySection } from './CareerNatalPathwaySection';
import { groupCareerExpressionPresentation } from '../../product/analysis/careerExpressionPresentation';
import { groupProfessionCandidates } from '../../product/analysis/careerProfessionPresentation';
import React from 'react';
import { CareerD10AnalyticalDetails } from './CareerD10AnalyticalDetails';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel, type EnumLabelFamily } from '../../product/analysis/careerPresentation/careerStatusLabels';
import { selectCareerInsightEvidenceThemes, type CareerInsightsViewModel, type CareerInsightFactor, type CareerInsightNarrative } from '../../product/analysis/careerInsightsViewModel';
import { CareerNatalFoundationSection } from './CareerNatalFoundationSection';

export interface CareerInsightsProps {
  readonly model: CareerInsightsViewModel;
  readonly onOpenDetailedAnalysis: () => void;
  readonly onOpenTechnicalEvidence: () => void;
  readonly onOpenReasoning?: () => void;
  readonly displayTimeZone?: string;
}

/**
 * P4 limitation codes with verified bilingual copy under
 * `career.ui.integratedInterpretation.limitations`. Any other code is dropped
 * rather than rendered as a raw token.
 */
const P4_LIMITATION_CODES: ReadonlySet<string> = new Set([
  'NATAL_ASSESSMENT_PARTIAL',
  'EXPRESSION_ASSESSMENT_INCOMPLETE',
  'DASHA_ACTIVATION_INCOMPLETE',
  'D10_UNAVAILABLE',
  'D10_ASSESSMENT_PARTIAL',
  'TRANSIT_UNAVAILABLE',
  'C11_EVIDENCE_INCOMPLETE',
  'EVIDENCE_CLASSIFICATION_CONFLICT',
  'SOURCE_PROVENANCE_INCOMPLETE'
]);

const Panel: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5 sm:p-6 space-y-4">
    <h2 className="text-base font-semibold text-ca-text">{title}</h2>
    {children}
  </section>
);

const FactorList: React.FC<{ items: readonly CareerInsightFactor[]; empty: string; partial: string; neutralSupport: string; neutralChallenge: string; neutralExplanation: string; unavailable: string; suppressedLimitation?: string; showEmpty?: boolean }> = ({ items, empty, partial, neutralSupport, neutralChallenge, neutralExplanation, unavailable, suppressedLimitation, showEmpty = true }) => (
  <div className="space-y-3">
    {items.length ? <ul className="grid gap-3 sm:grid-cols-2">
      {items.map(({ evidence, eligibility, neutralCopy }) => <li key={evidence.id} className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-2">
        <h3 className="text-sm font-semibold text-ca-text">{neutralCopy ? (evidence.direction === 'CHALLENGE' ? neutralChallenge : neutralSupport) : evidence.title.localeAvailable ? evidence.title.text : unavailable}</h3>
        <p className="text-sm leading-relaxed text-ca-text-muted">{neutralCopy ? neutralExplanation : evidence.explanation.localeAvailable ? evidence.explanation.text : unavailable}</p>
        {eligibility === 'PARTIAL' && <p className="text-xs text-ca-text-muted">{partial}</p>}
      </li>)}
    </ul> : showEmpty ? <p className="text-sm text-ca-text-muted">{empty}</p> : null}
    {suppressedLimitation && <p className="text-xs text-ca-text-muted">{suppressedLimitation}</p>}
  </div>
);

export const CareerInsights: React.FC<CareerInsightsProps> = ({ model, onOpenDetailedAnalysis, onOpenTechnicalEvidence, onOpenReasoning, displayTimeZone = 'UTC' }) => {
  const { t, i18n } = useTranslation('career');
  const { t: te } = useTranslation('enums');
  const unavailable = t('insights.valueUnavailable');
  const evidenceThemes = selectCareerInsightEvidenceThemes(model);
  const hierarchyAssessment = model.dasha.hierarchyAssessment;
  const hierarchyPresentation = careerHierarchyPresentation(t, hierarchyAssessment, model.dasha.periods);
  const hierarchyReason = hierarchyPresentation.reason;
  // Narrative contract: producer text renders only when a locale-available
  // copy exists; otherwise the localized unavailable fallback is shown.
  const narrativeText = (narrative: CareerInsightNarrative): string =>
    narrative.localeAvailable ? narrative.text : unavailable;
  // Allowlisted enum rendering: unrecognized or missing values fall back to
  // neutral localized copy, never a raw enum token.
  const label = (family: EnumLabelFamily, value: string | null | undefined): string => {
    if (value === null || value === undefined || value === '') return unavailable;
    const text = careerStatusLabel(te, family, value);
    return text === value ? unavailable : text;
  };
  // Optional enum rendering: returns undefined when the value has no verified
  // bilingual label, so callers can omit the field entirely.
  const knownLabel = (family: EnumLabelFamily, value: string | null | undefined): string | undefined => {
    if (value === null || value === undefined || value === '') return undefined;
    return hasCareerStatusLabel(family, value) ? careerStatusLabel(te, family, value) : undefined;
  };
  const statusCopy: Record<string, string> = {
    STRONGLY_SUPPORTED: t('insights.verdict.stronglySupported'),
    SUPPORTED: t('insights.verdict.supported'),
    CONDITIONALLY_SUPPORTED: t('insights.verdict.conditionallySupported'),
    MIXED: t('insights.verdict.mixed'),
    CHALLENGED: t('insights.verdict.challenged'),
    INSUFFICIENT_DATA: t('insights.verdict.insufficient')
  };
  const verdict = model.outlook.finalStatus ? statusCopy[String(model.outlook.finalStatus)] ?? t('insights.verdict.unavailable') : t('insights.verdict.unavailable');
  const outlookConfidence = model.outlook.confidenceSource === 'C11_SYNTHESIS' && model.outlook.confidence
    ? label('productConfidence', model.outlook.confidence)
    : t('insights.outlook.confidenceUnavailable');
  const natalStrength = label('promiseStrength', model.outlook.natalStrength);
  const natalConfidence = label('productConfidence', model.outlook.natalConfidence);
  const d10Effect = model.d10.analyticalQualification?.d10Effect;
  const d10Direction = model.d10.analyticalQualification?.d10Direction;
  const dashaResolution = model.dasha.hierarchyAssessment?.resolutionStatus;
  // D10 qualification boundary: when the relationship assessment is
  // unavailable, retained analyticalQualification metadata is analytical
  // context only — never an established D10 confirmation.
  const d10AnalyticalOnly = model.d10.relationship === 'UNAVAILABLE' && Boolean(model.d10.analyticalQualification);
  const outlookLines = [
    { label: t('insights.outlook.hierarchy.careerOutlook'), value: verdict, explanation: t('insights.outlook.hierarchy.careerOutlookExplanation') },
    { label: t('insights.outlook.hierarchy.natalFoundation'), value: natalStrength, explanation: t('insights.outlook.hierarchy.natalFoundationExplanation') },
    { label: t('insights.outlook.hierarchy.confidence'), value: outlookConfidence, explanation: t('insights.outlook.hierarchy.confidenceExplanation') },
    { label: t('insights.outlook.hierarchy.d10'), value: d10AnalyticalOnly ? unavailable : d10Direction && d10Effect ? `${label('careerFinalDirection', d10Direction)} · ${label('activationEffect', d10Effect)}` : unavailable,
      explanation: d10AnalyticalOnly ? t('ui.d10.retainedAnalysis') : d10Direction && d10Effect ? t('insights.outlook.hierarchy.d10Explanation') : unavailable },
    { label: t('insights.outlook.hierarchy.dasha'), value: dashaResolution ? label('dashaHierarchyResolutionStatus', dashaResolution) : unavailable,
      explanation: hierarchyReason ?? t('insights.outlook.hierarchy.dashaExplanation') }
  ];
  const expressionQualified = model.expression.candidates.filter(item => item.qualificationStatus === 'QUALIFIED');
  const periods = model.dasha.periods;
  const timingAxis = model.axes?.timing;
  const timingWindows = timingAxis?.result?.candidateWindows ?? [];
  const eventTimeline = model.eventTimeline;
  const eventWindows = eventTimeline?.genericWindows ?? [];
  const p4Limitations = model.outlook.p4Limitations.filter(code => P4_LIMITATION_CODES.has(code));
  const pathways = model.pathways;
  const transit = model.transit;
  const transitEffectLabel = knownLabel('transitEffect', transit.effect);
  const transitStatement = transit.statement ? narrativeText(transit.statement) : undefined;

  const indicativeMessage = !model.axes || !timingAxis
    ? t('insights.timing.indicativeAbsent')
    : timingAxis.status === 'NOT_APPLICABLE'
      ? t('insights.timing.indicativeAbsent')
      : timingAxis.status === 'BLOCKED'
        ? t('insights.timing.indicativeBlocked')
        : timingAxis.status === 'INSUFFICIENT'
          ? t('insights.timing.indicativeInsufficient')
          : timingAxis.status === 'UNAVAILABLE'
            ? t('insights.timing.indicativeUnavailable')
            : timingWindows.length === 0
              ? t('insights.timing.indicativeEmpty')
              : null;

  const eventsMessages: Record<Exclude<CareerInsightsViewModel['eventTimelineState'], 'WINDOWS_AVAILABLE'>, string> = {
    ABSENT: t('insights.timing.eventsAbsent'),
    UNAVAILABLE: t('insights.timing.eventsUnavailable'),
    SUPPRESSED: t('insights.timing.eventsSuppressed'),
    EXECUTED_EMPTY: t('insights.timing.eventsEmpty')
  };
  const eventsMessage = model.eventTimelineState === 'WINDOWS_AVAILABLE'
    ? null : eventsMessages[model.eventTimelineState];

  return <div className="space-y-5">
    <Panel title={t('insights.outlook.title')}>
      <div className="space-y-3">
        <dl className="divide-y divide-ca-border rounded-xl border border-ca-border">
          {outlookLines.map(line => (
            <div key={line.label} className="grid gap-1 p-3 sm:grid-cols-[11rem_1fr]">
              <dt className="text-xs font-semibold text-ca-text">{line.label}</dt>
              <dd className="text-sm text-ca-text-muted"><span className="font-medium text-ca-text">{line.value}</span> — {line.explanation}</dd>
            </div>
          ))}
        </dl>
        <div className="rounded-xl bg-ca-bg/50 p-4 space-y-1">
          <h3 className="text-sm font-semibold text-ca-text">{t('insights.outlook.natalContext')}</h3>
          <p className="text-sm text-ca-text-muted">{t('insights.outlook.natalStrength')}: {natalStrength} · {t('insights.outlook.natalConfidence')}: {natalConfidence}</p>
          {model.outlook.natalHeadline && <p className="text-sm text-ca-text-muted">{narrativeText(model.outlook.natalHeadline)}</p>}
        </div>
        {model.natalFoundationSummary && (
          <CareerNatalFoundationSection summary={model.natalFoundationSummary} />
        )}
        {model.outlook.p4Available && (model.outlook.p4Summary || model.outlook.p4Explanation) && <div className="space-y-2">
          <h3 className="text-sm font-semibold text-ca-text">{t('insights.outlook.explanation')}</h3>
          {model.outlook.p4Summary && <p className="text-sm text-ca-text-muted">{narrativeText(model.outlook.p4Summary)}</p>}
          {model.outlook.p4Explanation && <p className="text-sm text-ca-text-muted">{narrativeText(model.outlook.p4Explanation)}</p>}
          <p className="text-xs text-ca-text-muted">{t('insights.p4.explanatoryBoundary')}</p>
          {!model.outlook.p4SourcesSufficient && <p className="text-xs text-ca-text-muted">{t('insights.p4SourceLimitation')}</p>}
        </div>}
        <p className="text-xs text-ca-text-muted">{model.outlook.coverageComplete ? t('insights.outlook.coverageComplete') : t('insights.outlook.coverageNotComplete')}</p>
        {p4Limitations.length > 0 && <ul className="list-disc pl-5 text-xs text-ca-text-muted">{p4Limitations.map(code => <li key={code}>{t(`ui.integratedInterpretation.limitations.${code}`)}</li>)}</ul>}
      </div>
    </Panel>

    {model.narrativeProjection && <CareerNarrativeSection projection={model.narrativeProjection} mode="INSIGHTS" />}
    <Panel title={t('insights.strengths.title')}>
      {model.narrativeProjection && <CareerNarrativeFactors projection={model.narrativeProjection} direction="SUPPORT" themes={evidenceThemes} empty={model.strengths.factors.length ? '' : t('insights.strengths.empty')} />}
      <FactorList
        items={model.strengths.factors}
        showEmpty={!model.narrativeProjection}
        empty={t('insights.strengths.empty')}
        partial={t('insights.partialAssessment')}
        neutralSupport={t('insights.neutralSupportFinding')}
        neutralChallenge={t('insights.neutralChallengeFinding')}
        neutralExplanation={t('insights.neutralFindingExplanation')}
        unavailable={unavailable}
        suppressedLimitation={model.strengths.hasSuppressedFactors ? t('insights.strengths.suppressedLimitation') : undefined}
      />
      {model.manifestations.length > 0 && <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.strengths.natalManifestations')}</h3><ul className="list-disc pl-5 text-sm text-ca-text-muted">{model.manifestations.map((item, i) => <li key={i}>{narrativeText(item)}</li>)}</ul></div>}
    </Panel>

    <Panel title={t('insights.challenges.title')}>
      {model.narrativeProjection && <CareerNarrativeFactors projection={model.narrativeProjection} direction="CHALLENGE" themes={evidenceThemes} empty={model.challenges.factors.length ? '' : t('insights.challenges.empty')} />}
      <FactorList
        items={model.challenges.factors}
        showEmpty={!model.narrativeProjection}
        empty={t('insights.challenges.empty')}
        partial={t('insights.partialAssessment')}
        neutralSupport={t('insights.neutralSupportFinding')}
        neutralChallenge={t('insights.neutralChallengeFinding')}
        neutralExplanation={t('insights.neutralFindingExplanation')}
        unavailable={unavailable}
        suppressedLimitation={model.challenges.hasSuppressedFactors ? t('insights.challenges.suppressedLimitation') : undefined}
      />
      <div className="rounded-xl border border-ca-border bg-ca-bg/50 p-4 space-y-1">
        <h3 className="text-sm font-semibold text-ca-text">{t('insights.challenges.risk')}</h3>
        <p className="text-sm text-ca-text-muted">{model.riskAssessment ? t('insights.challenges.riskValue', { value: label('careerRiskAssessment', model.riskAssessment) }) : t('insights.challenges.riskUnavailable')}</p>
        <p className="text-xs text-ca-text-muted">{t('insights.challenges.riskBoundary')}</p>
      </div>
    </Panel>

    <Panel title={t('insights.direction.title')}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.direction.expression')}</h3>
          {model.expression.primaryStyle && <p className="text-sm text-ca-text-muted">{narrativeText(model.expression.primaryStyle)}</p>}
          {model.expression.leadershipPotential && <p className="text-sm text-ca-text-muted">{narrativeText(model.expression.leadershipPotential)}</p>}
          {model.expression.secondaryTraits.map((item, i) => <p key={i} className="text-sm text-ca-text-muted">{narrativeText(item)}</p>)}
          {model.expression.candidates.length > 0 ? <ul className="list-disc pl-5 text-sm text-ca-text-muted">{groupCareerExpressionPresentation(model.expression.candidates).map(item => <li key={item.expressionType}>{label('professionExpressionType', item.expressionType)} — {item.qualificationCounts.map(({ status, occurrenceCount }) => `${careerCandidateLabels(te, t, status).label + ' — ' + careerCandidateLabels(te, t, status).explanation}${item.qualificationCounts.length > 1 ? ` (${occurrenceCount})` : ''}`).join(' · ')}</li>)}</ul> : <p className="text-sm text-ca-text-muted">{model.expression.status === 'EXECUTED_NO_CANDIDATES' ? t('insights.direction.expressionEmpty') : t('insights.direction.unavailable')}</p>}
          {expressionQualified.length > 0 && <p className="text-xs text-ca-text-muted">{t('insights.direction.qualifiedCount', { count: expressionQualified.length })}</p>}
        </div>
        <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.direction.d10')}</h3>
          <p className="text-sm text-ca-text-muted">{t('insights.direction.d10Relationship', { value: label('divisionalRelationship', model.d10.relationship) })}</p>
          {d10AnalyticalOnly && <p className="text-xs text-amber-300">{t('ui.d10.retainedAnalysis')}</p>}
          {model.d10.analyticalQualification && <CareerD10AnalyticalDetails qualification={model.d10.analyticalQualification} />}
          {model.d10.statement && <p className="text-sm text-ca-text-muted">{narrativeText(model.d10.statement)}</p>}
        </div>
        <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.direction.professions')}</h3>
          {model.profession.candidates.length ? <ul className="space-y-2">
            {groupProfessionCandidates(model.profession.candidates).map(group => (
              <li key={group.key} className="rounded-xl border border-ca-border bg-ca-bg/50 p-3 space-y-1">
                <p className="text-sm font-semibold text-ca-text">{label('professionFamily', group.family)}{group.domain ? ` · ${label('professionDomain', group.domain)}` : ''}</p>
                {group.members.map(candidate => {
                  const d10Value = candidate.d10QualificationStatus ?? candidate.d10Status;
                  return <div key={candidate.candidateId} className="space-y-1">
                    <p className="text-xs text-ca-text-muted">{t('insights.direction.candidateD10')}: {d10Value ? label('professionCandidateStatus', d10Value) : t('insights.direction.d10QualificationUnavailable')}</p>
                    <p className="text-xs text-ca-text-muted">{t('insights.direction.rankingEligibility')}: {candidate.rankingEligibility === 'ELIGIBLE' ? t('insights.direction.rankingEligible') : t('insights.direction.rankingEligibilityNotEstablished')}</p>
                    <p className="text-xs text-ca-text-muted">{t('insights.direction.rankingResult')}: {candidate.rankingResult
                      ? t('insights.direction.rankResult', { rank: candidate.rankingResult.rank }) + (candidate.rankingResult.partial ? ` ${t('insights.direction.rankPartial')}` : '')
                      : t('insights.direction.rankingNotEstablished')}</p>
                    {candidate.rankingReasons?.filter(reason => !model.profession.rankingDiagnostics?.includes(reason)).map(reason =>
                      <p key={reason} className="text-xs text-ca-text-muted">{label('professionDiagnostic', reason)}</p>)}
                  </div>;
                })}
              </li>
            ))}
          </ul> : <p className="text-sm text-ca-text-muted">{t('insights.direction.unavailable')}</p>}
          {model.profession.classificationDiagnostics?.map(reason => <p key={reason} className="text-xs text-ca-text-muted">{label('professionDiagnostic', reason)}</p>)}
          <p className="text-xs text-ca-text-muted">{t('insights.direction.candidateAnalysis')}: {label('professionStatus', model.profession.status)}</p>
          <p className="text-xs text-ca-text-muted">{t('insights.direction.rankingStatus')}: {label('productAvailability', model.profession.rankingStatus)}</p>
          {model.profession.rankingStatus === 'UNAVAILABLE' && model.profession.rankingDiagnostics?.map(reason => <p key={reason} className="text-xs text-ca-text-muted">{label('professionDiagnostic', reason)}</p>)}
        </div>
        {model.natalPathways && <CareerNatalPathwaySection assessment={model.natalPathways} compact />}
        <div className="space-y-2"><h3 className="text-sm font-semibold text-ca-text">{t('insights.direction.pathways')}</h3>
          <p className="text-xs text-ca-text-muted">{t('ui.natalPathways.b05Title')} · {t('ui.natalPathways.b05Boundary')}</p>
          {pathways ? <>
            <p className="text-sm text-ca-text-muted">{pathways.verdict === 'NO_MODE_CANDIDATE' ? t('insights.direction.pathwayInconclusive') : label('careerPathwayVerdict', pathways.verdict)}</p>
            {pathways.statement && <p className="text-sm text-ca-text-muted">{narrativeText(pathways.statement)}</p>}
            <p className="text-xs text-ca-text-muted">{t('insights.direction.pathwayStatus')}: {label('careerPathwayStatus', pathways.status)}</p>
            <p className="text-xs text-ca-text-muted">{t('ui.natalPathways.b05Employment')}: {label('careerPathwayModeStatus', pathways.employment.status)} · {t('ui.natalPathways.b05Independent')}: {label('careerPathwayModeStatus', pathways.independent.status)}</p>
          </> : <p className="text-sm text-ca-text-muted">{t('insights.direction.unavailable')}</p>}
        </div>
      </div>
      <p className="text-xs text-ca-text-muted">{t('insights.direction.candidateBoundary')}</p>
    </Panel>

    <Panel title={t('insights.timing.title')}>
      <div className="space-y-3">
        <div><h3 className="text-sm font-semibold text-ca-text">{t('insights.timing.dasha')}</h3>
          <p className="text-xs text-ca-text-muted">{t('insights.timing.assessmentAvailability')}: {label('productAvailability', model.dasha.status)}</p>
          <p className="text-sm text-ca-text-muted">{model.dasha.currentActivation ? label('careerActivationState', model.dasha.currentActivation) : t('insights.timing.unavailable')}</p>
          {hierarchyAssessment && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 space-y-1">
              <p className="text-xs font-semibold text-ca-text">
                {t('insights.timing.hierarchyAssessment')}: {label('dashaHierarchyResolutionStatus', hierarchyAssessment.resolutionStatus)}
                {hierarchyAssessment.overallEffect
                  ? ` · ${label('activationEffect', hierarchyAssessment.overallEffect)}`
                  : ''}
              </p>
              <p className="text-xs text-ca-text-muted">{hierarchyPresentation.levels}</p>{hierarchyReason && <p className="text-xs text-ca-text-muted">{hierarchyReason}</p>}
            </div>
          )}
          {periods.length > 0 && <div className="grid gap-2 sm:grid-cols-3">{periods.map((p, i) => <div key={p.level + String(i)} className="rounded-xl border border-ca-border p-3 space-y-1"><p className="text-xs font-semibold text-ca-text">{t(`ui.dasha.levels.${p.level}`)} · {p.planet ? careerPlanet(t, p.planet) : t('ui.dasha.unknownPlanet')}</p><p className="text-xs text-ca-text-muted">{careerDateFormat(p.start, i18n.language, displayTimeZone, '—')} – {careerDateFormat(p.end, i18n.language, displayTimeZone, '—')}</p><p className="text-xs text-ca-text-muted">{label('productDirection', p.direction)} · {label('activationEffect', String(p.effect))}</p><p className="text-xs text-ca-text-muted">{p.statement ? narrativeText(p.statement) : label('activationEffect', String(p.effect))}</p><p className="text-xs text-ca-text-muted">{p.conditionAssessment ? label('careerConditionAssessment', p.conditionAssessment) : t('insights.timing.conditionNotAssessed')}</p></div>)}</div>}
        </div>
        <div><h3 className="text-sm font-semibold text-ca-text">{t('insights.timing.indicative')}</h3>
          {indicativeMessage ?? timingWindows.map((w, i) => <p key={i} className="text-sm text-ca-text-muted">{t(`ui.dasha.levels.${w.level}`)} · {w.planet ? careerPlanet(t, w.planet) : ''} · {w.dated && w.start && w.end ? `${careerDateFormat(w.start, i18n.language, displayTimeZone)} – ${careerDateFormat(w.end, i18n.language, displayTimeZone)}` : t('insights.timing.untimed')} · {label('productDirection', w.direction)}{w.effect ? ` · ${label('activationEffect', w.effect)}` : ''}</p>)}
        </div>
        <div><h3 className="text-sm font-semibold text-ca-text">{t('insights.timing.events')}</h3>
          {eventsMessage ?? eventWindows.map((w, i) => <p key={i} className="text-sm text-ca-text-muted">{label('careerGenericWindowType', w.genericType)} · {label('careerWindowTimingType', w.timing.type)}{w.timing.type === 'DASHA_PERIOD_WINDOW' && w.timing.start && w.timing.end ? ` · ${careerDateFormat(w.timing.start, i18n.language, displayTimeZone)} – ${careerDateFormat(w.timing.end, i18n.language, displayTimeZone)}` : ''}</p>)}
          {eventTimeline?.status === 'PARTIAL' && eventWindows.length > 0 && <p className="text-xs text-ca-text-muted">{t('ui.timeline.partialWindows')}</p>}
          {eventTimeline?.reasonCodes.map(code => <p key={code} className="text-xs text-ca-text-muted">{t(`ui.timeline.reasons.${code}`)}</p>)}
        </div>
        <div><h3 className="text-sm font-semibold text-ca-text">{t('insights.timing.transit')}</h3>
          {transit.status && <p className="text-xs text-ca-text-muted">{t('insights.timing.assessmentAvailability')}: {label('productAvailability', transit.status)}</p>}
          {!transit.present
            ? <p className="text-sm text-ca-text-muted">{t('insights.timing.transitAbsent')}</p>
            : transit.status === 'UNAVAILABLE'
              ? <p className="text-sm text-ca-text-muted">{t('insights.timing.transitUnavailable')}</p>
              : transitStatement || transitEffectLabel
                ? <p className="text-sm text-ca-text-muted">{transitStatement ?? ''}{transitStatement && transitEffectLabel ? ' · ' : ''}{transitEffectLabel ?? ''}</p>
                : <p className="text-sm text-ca-text-muted">{t('insights.timing.transitUnavailable')}</p>}
        </div>
        {model.axes && <p className="text-xs text-ca-text-muted">{t('ui.axes.sustainabilityNotAssessed')}</p>}
        <p className="text-xs text-ca-text-muted">{t('insights.timing.boundary')}</p>
      </div>
    </Panel>

    <nav aria-label={t('insights.navigation')} className="flex flex-wrap gap-3">
      <button type="button" onClick={onOpenDetailedAnalysis} className="rounded-xl border border-ca-border px-4 py-2 text-sm text-ca-text hover:bg-ca-surface-raised">{t('insights.openDetailed')}</button>
      <button type="button" onClick={onOpenTechnicalEvidence} className="rounded-xl border border-ca-border px-4 py-2 text-sm text-ca-text hover:bg-ca-surface-raised">{t('insights.openTechnical')}</button>
      {onOpenReasoning && <button type="button" onClick={onOpenReasoning} className="rounded-xl border border-ca-border px-4 py-2 text-sm text-ca-text hover:bg-ca-surface-raised">{t('ui.conclusion.traceReasoning')}</button>}
    </nav>
  </div>;
};
