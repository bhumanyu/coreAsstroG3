import type { DomainEvidence } from '../../interpretation/DomainEvidence';
import type { CareerFinalSynthesisIntegrationInput } from './careerFinalSynthesisCanonicalTypes';
import type { CareerFinalSynthesisResult } from './careerFinalSynthesisTypes';
import { matchesCareerActivationPeriod } from '../careerEvents/careerTimingContinuity';

export type CareerFactorEligibility = 'QUALIFIED' | 'CONTEXTUAL' | 'UNAVAILABLE';

/**
 * Presentation eligibility only. No weights, confidence votes or new astrology.
 * C4 structural records already embody the producer's relevance/condition
 * methodology; C9 condition explanations additionally need exact period and
 * participant linkage. A neutral or unassessed row is never a directional factor.
 */
export function assessCareerFactorEligibility(
  row: DomainEvidence, input: CareerFinalSynthesisIntegrationInput, result: CareerFinalSynthesisResult
): CareerFactorEligibility {
  if (row.polarity === 'NEUTRAL' || row.source === 'D1') return 'CONTEXTUAL';
  if (!row.identityKey || !result.evidenceIntegrity?.resolvedIdentities.includes(row.identityKey) ||
      !row.ruleId || !result.ruleIds.includes(row.ruleId)) return 'UNAVAILABLE';
  if (row.source === 'C4_STRUCTURAL_REASONING' && row.phase === 'NATAL_PROMISE') {
    const records = input.natal.evidence.filter(item => item.identityKey === row.identityKey && item.ruleId === row.ruleId);
    return records.length === 1 && (records[0].direction === 'MIXED' || (records[0].direction === 'SUPPORT' && row.polarity === 'SUPPORTING') || (records[0].direction === 'CHALLENGE' && row.polarity === 'CHALLENGING'))
      ? 'QUALIFIED' : 'UNAVAILABLE';
  }
  if (row.source === 'DASHA' && row.phase === 'DASHA_ACTIVATION') {
    const matches = input.dasha.evidence.filter(item => item.identityKey === row.identityKey);
    if (matches.length !== 1) return 'UNAVAILABLE';
    const activation = matches[0];
    const period = [input.dasha.md, input.dasha.ad, input.dasha.pd]
      .find(item => matchesCareerActivationPeriod(activation, item));
    const reason = period?.reason;
    if (!period || !reason || reason.planet !== activation.planet ||
        !['PRIMARY','SUPPORTING','SECONDARY','CONDITIONAL'].includes(reason.relevance ?? '') ||
        !['DIRECT','CONDITIONAL_ASPECT'].includes(reason.activationEligibility ?? '') ||
        !activation.provenance.natalRootIds.some(id => result.evidenceIntegrity?.resolvedIdentities.includes(id))) return 'UNAVAILABLE';
    if (period.conditionAssessment !== 'FULL' || activation.conditionAssessment !== 'FULL') return 'CONTEXTUAL';
    const supportive = activation.direction === 'SUPPORT' &&
      (activation.effect === 'ACTIVATES' || activation.effect === 'PARTIALLY_ACTIVATES') &&
      (reason.condition === 'STRONG' || reason.condition === 'MODERATE');
    const challenging = activation.direction === 'CHALLENGE' && activation.effect === 'CHALLENGES' &&
      (reason.condition === 'WEAK' || reason.condition === 'AFFLICTED');
    return (row.polarity === 'SUPPORTING' && supportive) || (row.polarity === 'CHALLENGING' && challenging)
      ? 'QUALIFIED' : 'CONTEXTUAL';
  }
  if (row.source === 'D10' && row.phase === 'VARGA_CONFIRMATION' &&
      result.d10QualificationValidation?.status === 'VALID') {
    const records = input.d10?.evidence.filter(item => item.identityKey === row.identityKey) ?? [];
    if (records.length !== 1) return 'UNAVAILABLE';
    const item = records[0];
    return (item.direction === 'SUPPORT' && row.polarity === 'SUPPORTING') ||
      (item.direction === 'CHALLENGE' && row.polarity === 'CHALLENGING') ? 'QUALIFIED' : 'CONTEXTUAL';
  }
  // C8 is expression context; B-series, transit and legacy projections are not independent factors.
  return 'CONTEXTUAL';
}
