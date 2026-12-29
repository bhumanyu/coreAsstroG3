import { careerNarrativeReasonKey } from '../../../domain/career/careerFinalSynthesis/careerNarrativeReasons';
import { validateCareerNarrativeParams, type CareerNarrativeClaim } from '../../../domain/career/careerFinalSynthesis/careerNarrativeProjection';
import { careerNarrativeParticipant, careerPlanet } from './careerTerminology';
import { careerFallback, type CareerTranslator } from './careerFallback';

/** Localized rendering of a typed claim. Never interpolate raw producer prose. */
export function renderCareerNarrativeClaim(claim: CareerNarrativeClaim, translate: CareerTranslator): string {
  const t = (key: string, params?: Record<string, unknown>) => careerFallback(translate, 'career', key, params);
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
      switch (params.family) {
        case 'NATAL_RELATIONSHIP':
          return t('narrative.reason.NATAL_RELATIONSHIP', { relationship: label('relationship', params.relationshipType),
            participantA: careerNarrativeParticipant(translate, params.participants[0]), participantB: careerNarrativeParticipant(translate, params.participants[1]), direction });
        case 'DASHA_PERIOD':
          return t('narrative.reason.DASHA_PERIOD', { planet: careerPlanet(translate, params.planet), level: label('period', params.level), direction });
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
      return t('narrative.templates.chartFact', { planet: careerPlanet(translate, claim.templateParams.planet), house: claim.templateParams.house });
    default:
      return t('narrative.unavailable');
  }
}


/** Catalogued diagnostic text; unregistered reasons fail closed. */
export function careerDiagnosticNarrative(t: CareerTranslator, family: 'ui.dasha.hierarchyReasons' | 'ui.timeline.reasons' | 'ui.integratedInterpretation.limitations', code: string): string {
  return careerFallback(t, 'career', family + '.' + code);
}
