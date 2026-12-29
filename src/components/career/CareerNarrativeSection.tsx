import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { careerNarrativeReasonKey, validateCareerNarrativeReason, type CareerNarrativeParticipant } from '../../domain/career/careerFinalSynthesis/careerNarrativeReasons';
import { validateCareerNarrativeParams, type CareerNarrativeClaim, type CareerNarrativeProjection } from '../../domain/career/careerFinalSynthesis/careerNarrativeProjection';

/** Localized rendering of a typed claim. Never interpolate raw producer prose. */
export function renderCareerNarrativeClaim(claim: CareerNarrativeClaim, t: TFunction): string {
  const label = (family: string, value: string) => t('narrative.labels.' + family + '.' + value);
  if (claim.status !== 'READY' || ![claim.evidenceIdentityIds, claim.evidenceOccurrenceIds, claim.ruleIds, claim.assessmentRefs].every(ids => Array.isArray(ids) && ids.every(id => typeof id === 'string' && id.trim().length > 0)) || !validateCareerNarrativeParams(claim.templateKey, claim.templateParams)) return t('narrative.unavailable');
  if ([...claim.evidenceIdentityIds, ...claim.evidenceOccurrenceIds, ...claim.ruleIds].some(id => id.startsWith('D10_CHART_FACT:'))) return t('narrative.unavailable');
  switch (claim.templateKey) {
    case 'natal':
      if (claim.claimType !== 'QUALIFIED_CONCLUSION' || !claim.evidenceIdentityIds.length || !claim.assessmentRefs.includes('C11:NATAL')) return t('narrative.unavailable');
      return t('narrative.templates.natal', { direction: label('direction', claim.templateParams.direction), strength: label('strength', claim.templateParams.strength) });
    case 'integrated':
      if (claim.claimType !== 'QUALIFIED_CONCLUSION' || !claim.evidenceIdentityIds.length || !claim.assessmentRefs.includes('C11:INTEGRATED')) return t('narrative.unavailable');
      return t('narrative.templates.integrated', {
        status: label('status', claim.templateParams.status), direction: label('direction', claim.templateParams.direction),
        strength: label('strength', claim.templateParams.strength), confidence: label('confidence', claim.templateParams.confidence)
      });
    case 'traditional':
      if (claim.claimType !== 'TRADITIONAL_INTERPRETATION' || !claim.ruleIds.length || !claim.evidenceIdentityIds.length || !claim.evidenceOccurrenceIds.length) return t('narrative.unavailable');
      return t('narrative.templates.traditional', { scope: label('scope', claim.templateParams.scope), direction: label('direction', claim.templateParams.direction) });
    case 'reason': {
      const params = claim.templateParams;
      if (claim.claimType !== 'TRADITIONAL_INTERPRETATION' || claim.reasonCode !== 'CANONICAL_RULE_INDICATION' ||
          !claim.evidenceOccurrenceIds.length || !claim.evidenceIdentityIds.includes(params.identityId) || JSON.stringify(claim.ruleIds) !== JSON.stringify(params.ruleIds) ||
          claim.claimId !== 'RULE:'+careerNarrativeReasonKey(params) || !claim.assessmentRefs.some(ref => ref.startsWith('SEMANTIC_GROUP:'))) return t('narrative.unavailable');
      const direction = label('direction', params.direction);
      const participant = (item: CareerNarrativeParticipant) => {
        const base = item.planet ? t('narrative.participant.lord', { planet: label('planet', item.planet), house: item.house }) :
          t('narrative.participant.house', { house: item.house });
        const role = item.role ? t('narrative.participant.role', { role: label('lordRole', item.role) }) : '';
        const placement = item.placementHouse !== undefined ? t('narrative.participant.placement', { house: item.placementHouse }) : '';
        return [base, role, placement].filter(Boolean).join(' ');
      };
      switch (params.family) {
        case 'NATAL_RELATIONSHIP':
          return t('narrative.reason.NATAL_RELATIONSHIP', { relationship: label('relationship', params.relationshipType),
            participantA: participant(params.participants[0]), participantB: participant(params.participants[1]), direction });
        case 'DASHA_PERIOD':
          return t('narrative.reason.DASHA_PERIOD', { planet: label('planet', params.planet), level: label('period', params.level), direction });
        case 'D10_ASSESSMENT':
          return t('narrative.reason.D10_ASSESSMENT', { assessment: label('d10Assessment', params.assessment), direction });
        case 'CANONICAL_RULE':
          return t('narrative.reason.CANONICAL_RULE', { scope: label('scope', params.scope), direction,
            rules: params.ruleIds.join(', '), identity: params.identityId });
        default:
          return t('narrative.unavailable');
      }
    }
    case 'limitation':
      if (claim.claimType !== 'LIMITATION' || !claim.assessmentRefs.includes('COVERAGE:'+claim.templateParams.scope)) return t('narrative.unavailable');
      return t('narrative.templates.limitation', { scope: label('scope', claim.templateParams.scope), state: label('coverage', claim.templateParams.state) });
    case 'conflict':
      if (claim.claimType !== 'LIMITATION' || !claim.assessmentRefs.some(ref => ref.startsWith('SEMANTIC_GROUP:'))) return t('narrative.unavailable');
      return t('narrative.templates.conflict', { scope: label('scope', claim.templateParams.scope) });
    case 'chartFact':
      if (claim.claimType !== 'CHART_FACT' || claim.evidenceIdentityIds.length || claim.evidenceOccurrenceIds.length || claim.ruleIds.length || claim.assessmentRefs.length !== 2 || !claim.assessmentRefs.includes('D10_CHART_FACT:PLANET:'+claim.templateParams.planet) || !claim.assessmentRefs.includes('D10_CHART_FACT:HOUSE:'+claim.templateParams.house)) return t('narrative.unavailable');
      return t('narrative.templates.chartFact', { planet: label('planet', claim.templateParams.planet), house: claim.templateParams.house });
    default:
      return t('narrative.unavailable');
  }
}

export function CareerNarrativeSection({ projection, mode = 'FINDINGS' }: {
  projection: CareerNarrativeProjection; mode?: 'INSIGHTS' | 'FINDINGS' | 'TECHNICAL';
}) {
  const { t } = useTranslation('career');
  const technical = mode === 'TECHNICAL';
  const claims = projection.claims.filter(claim => mode !== 'INSIGHTS' ||
    claim.claimType === 'QUALIFIED_CONCLUSION' || claim.claimType === 'LIMITATION');
  return <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5 space-y-3">
    <h2 className="text-base font-semibold text-ca-text">{t('narrative.title')}</h2>
    <ul className="space-y-2 text-sm text-ca-text-muted">
      {claims.map(claim => <li key={claim.claimId} data-career-claim-id={claim.claimId} className="space-y-1">
        <p>{renderCareerNarrativeClaim(claim, t)}</p>
        {technical && <details className="text-xs break-all">
          <summary>{t('narrative.trace')}</summary>
          <p>{claim.claimId} · {claim.claimType} · {claim.reasonCode} · {claim.status}</p>
          <p>{t('narrative.identityIds')}: {claim.evidenceIdentityIds.join(', ') || '—'}</p>
          <p>{t('narrative.occurrenceIds')}: {claim.evidenceOccurrenceIds.join(', ') || '—'}</p>
          <p>{t('narrative.ruleIds')}: {claim.ruleIds.join(', ') || '—'}</p>
          <p>{t(claim.templateKey === 'chartFact' ? 'narrative.chartFactAssessmentRefs' : 'narrative.assessmentRefs')}: {claim.assessmentRefs.join(', ') || '—'}</p>
        </details>}
      </li>)}
    </ul>
    {technical && <details className="space-y-2 text-xs text-ca-text-muted">
      <summary>{t('narrative.coverageTitle')}</summary>
      {projection.coverage.map(scope => <p key={scope.scope}>{scope.scope}: {scope.state} · {scope.qualifiedCount}/{scope.candidateCount} · {scope.reasonCode} · {scope.confidenceAvailability ?? '—'} · {scope.excludedIdentityIds.join(', ')}</p>)}
      <h3>{t('narrative.groupsTitle')}</h3>
      {projection.groups.map(group => <div key={group.semanticKey} className="break-all border-t border-ca-border py-1">
        <p>{group.reasonCode} · {group.direction} · {group.qualification} · {group.conflictCodes.join(', ')}</p>
        <p>{t('narrative.identityIds')}: {group.evidenceIdentityIds.join(', ')}</p>
        <p>{t('narrative.occurrenceIds')}: {group.evidenceOccurrenceIds.join(', ')}</p>
        <p>{t('narrative.ruleIds')}: {group.ruleIds.join(', ')}</p>
        <p>{t('narrative.sourceIds')}: {group.sourceEvidenceIds.join(', ')}</p>
      </div>)}
    </details>}
  </section>;
}

export function CareerNarrativeFactors({ projection, direction, empty }: {
  projection: CareerNarrativeProjection; direction: 'SUPPORT' | 'CHALLENGE'; empty: string;
}) {
  const { t } = useTranslation('career');
  // Deduplication and reference union happen in the domain projection by
  // semantic reason key. Scope summaries are not explanatory factors.
  const claims = projection.claims.filter(claim => claim.templateKey === 'reason' && claim.status === 'READY' &&
    validateCareerNarrativeReason(claim.templateParams) && claim.templateParams.direction === direction);
  return claims.length ? <ul className="list-disc pl-5 space-y-1 text-sm text-ca-text-muted">{claims.map(claim =>
    <li key={claim.claimId}>{renderCareerNarrativeClaim(claim, t)}</li>)}</ul>
    : <p className="text-sm text-ca-text-muted">{empty}</p>;
}
