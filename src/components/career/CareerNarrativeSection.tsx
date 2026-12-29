import { careerScopedStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { type CareerNarrativeProjection } from '../../domain/career/careerFinalSynthesis/careerNarrativeProjection';

import { renderCareerNarrativeClaim } from '../../product/analysis/careerPresentation/careerNarrativeTemplates';
import { careerEvidenceThemes, careerConflictNotices, type CareerEvidenceTheme } from '../../product/analysis/careerPresentation/careerEvidenceThemes';
import { careerFallback, careerTranslation } from '../../product/analysis/careerPresentation/careerFallback';
import { CareerTraceReferences } from './CareerTraceReferences';
export { renderCareerNarrativeClaim };
export function CareerNarrativeSection({ projection, mode = 'FINDINGS' }: {
  projection: CareerNarrativeProjection; mode?: 'INSIGHTS' | 'FINDINGS' | 'TECHNICAL';
}) {
  const { t, i18n } = useTranslation('career');
  const translate = careerTranslation(t, i18n);
  const technical = mode === 'TECHNICAL';
  const claims = projection.claims.filter(claim => mode !== 'INSIGHTS' ||
    claim.claimType === 'QUALIFIED_CONCLUSION' || claim.claimType === 'LIMITATION');
  return <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-3">
    <h2 className="text-base font-semibold text-ca-text">{t('narrative.title')}</h2>
    <ul className="space-y-2 text-sm text-ca-text-muted">
      {(technical ? claims.map(claim => ({ key: claim.claimId, members: [claim], count: 1 })) : careerConflictNotices(claims)).map(({ key, members, count }) => <li key={key} data-career-claim-id={members[0].claimId} className="space-y-1">
        <p>{renderCareerNarrativeClaim(members[0], translate)} {count > 1 && <span className="text-xs">({t('presentation.conflictCount', { count })})</span>}</p>
        {technical && members.map(claim => <details key={claim.claimId} className="text-xs min-w-0">
          <summary className="cursor-pointer focus-visible:outline focus-visible:outline-2">{t('narrative.trace')}</summary>
          <CareerTraceReferences label={t('presentation.trace')} ids={[claim.claimId, claim.claimType, claim.reasonCode, claim.status]} />
          <CareerTraceReferences label={t('narrative.identityIds')} ids={claim.evidenceIdentityIds} />
          <CareerTraceReferences label={t('narrative.occurrenceIds')} ids={claim.evidenceOccurrenceIds} />
          <CareerTraceReferences label={t('narrative.ruleIds')} ids={claim.ruleIds} />
          <CareerTraceReferences label={t(claim.templateKey === 'chartFact' ? 'narrative.chartFactAssessmentRefs' : 'narrative.assessmentRefs')} ids={claim.assessmentRefs} />
        </details>)}
      </li>)}
    </ul>
    {technical && <details className="space-y-2 text-xs text-ca-text-muted">
      <summary>{t('narrative.coverageTitle')}</summary>
      {projection.coverage.map(scope => <div key={scope.scope}>{careerScopedStatusLabel(t, 'narrativeScope', scope.scope)}: {careerScopedStatusLabel(t, 'evidenceCoverage', scope.state)} · {scope.qualifiedCount}/{scope.candidateCount} <CareerTraceReferences label={t('presentation.trace')} ids={[scope.reasonCode, ...(scope.confidenceAvailability ? [scope.confidenceAvailability] : []), ...scope.excludedIdentityIds]} /></div>)}
      <h3>{t('narrative.groupsTitle')}</h3>
      {projection.groups.map(group => <div key={group.semanticKey} className="break-all border-t border-ca-border py-1">
        <p>{careerScopedStatusLabel(t, 'narrativeScope', group.reasonCode)} · {careerScopedStatusLabel(t, 'narrativeDirection', group.direction)} · {careerScopedStatusLabel(t, 'evidenceQualification', group.qualification)}</p>
        <CareerTraceReferences label={t('presentation.trace')} ids={[group.reasonCode, group.direction, group.qualification, ...group.conflictCodes]} />
        <CareerTraceReferences label={t('narrative.identityIds')} ids={group.evidenceIdentityIds} />
        <CareerTraceReferences label={t('narrative.occurrenceIds')} ids={group.evidenceOccurrenceIds} />
        <CareerTraceReferences label={t('narrative.ruleIds')} ids={group.ruleIds} />
        <CareerTraceReferences label={t('narrative.sourceIds')} ids={group.sourceEvidenceIds} />
      </div>)}
    </details>}
  </section>;
}

export function CareerNarrativeFactors({ projection, direction, empty, themes: suppliedThemes }: {
  projection: CareerNarrativeProjection; direction: 'SUPPORT' | 'CHALLENGE'; empty: string; themes?: readonly CareerEvidenceTheme[];
}) {
  const { t, i18n } = useTranslation('career');
  const translate = careerTranslation(t, i18n);
  const themes = (suppliedThemes ?? careerEvidenceThemes(projection)).map(theme => ({
    theme: theme.theme, members: direction === 'SUPPORT' ? theme.supporting : theme.counter
  })).filter(theme => theme.members.length);
  return themes.length ? <div className="space-y-2 text-sm text-ca-text-muted">{themes.map(({ theme, members }) =>
    <details key={theme} className="rounded-lg border border-ca-border p-3 min-w-0">
      <summary className="cursor-pointer font-medium text-ca-text focus-visible:outline focus-visible:outline-2">
        {careerFallback(t, 'career', 'presentation.theme.' + theme)} · {t('presentation.members', { count: members.length })}
      </summary>
      <ul className="list-disc pl-5 pt-2 space-y-2">{members.map(member =>
        <li key={member.key}>
          <ul className="list-disc pl-5 space-y-1">{member.claims.map(claim =>
            <li key={claim.claimId}>{renderCareerNarrativeClaim(claim, translate)}</li>)}</ul>
        </li>)}</ul>
    </details>)}</div> : empty ? <p className="text-sm text-ca-text-muted">{empty}</p> : null;
}
