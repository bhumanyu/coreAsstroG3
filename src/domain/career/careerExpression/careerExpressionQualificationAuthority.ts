import type { CareerMechanism, CareerMechanismCandidate } from '../careerMechanism';
import type { CareerExpressionCandidate, CareerExpressionCanonicalProvenance } from './careerExpressionTypes';
import { CAREER_EXPRESSION_RULES } from './careerExpressionRules';
import {
  CAREER_EXPRESSION_QUALIFICATION_RULES,
  type CareerExpressionQualificationRuleContract
} from './careerExpressionQualificationRules';
import { isEstablishingMechanismEvidence, sourceFingerprint } from './careerExpressionSourceIntegrity';

/**
 * Internal producer contract, NOT a public/user input or a qualification producer.
 * C7 refinements, mapping IDs and C8 output claims are never authority.
 * No production producer or approved rule exists under the current freeze.
 */
export interface CareerExpressionQualificationAuthority {
  readonly resolvedMechanisms: readonly {
    readonly candidateId: string;
    readonly mechanism: CareerMechanism;
  }[];
  readonly assessments: readonly CareerExpressionQualificationAssessment[];
}

export interface CareerExpressionQualificationAssessment {
  readonly expressionId: string;
  readonly ruleId: string;
  readonly authorityReference: string;
  readonly identityKey?: string;
  readonly criteria: readonly {
    readonly criterionId: string;
    readonly result: 'SATISFIED' | 'NOT_SATISFIED' | 'UNRESOLVED';
    /** Scoped to a declared C7 candidate, not a globally unique evidence ID. */
    readonly evidence: readonly {
      readonly candidateId: string;
      readonly evidenceId: string;
    }[];
  }[];
}

export type CareerExpressionQualificationAuthorityDiagnostic =
  | 'C8_QUALIFICATION_RULE_UNAVAILABLE'
  | 'C8_QUALIFICATION_RULE_CONFLICT'
  | 'C8_QUALIFICATION_RULE_INVALID'
  | 'C8_QUALIFICATION_AUTHORITY_MISSING'
  | 'C8_QUALIFICATION_AUTHORITY_CONFLICT'
  | 'C8_QUALIFICATION_AUTHORITY_INVALID'
  | 'C8_QUALIFICATION_CRITERIA_UNRESOLVED'
  | 'C8_QUALIFICATION_CRITERIA_NOT_MET';

type Resolution =
  | { readonly status: 'QUALIFIED'; readonly rule: CareerExpressionQualificationRuleContract;
      readonly mechanismId: string; readonly identityKey?: string }
  | { readonly status: 'CANDIDATE' | 'UNRESOLVED'; readonly diagnostic: CareerExpressionQualificationAuthorityDiagnostic };

const unresolved = (diagnostic: CareerExpressionQualificationAuthorityDiagnostic): Resolution =>
  ({ status: 'UNRESOLVED', diagnostic });

const nonblank = (value: string): boolean => typeof value === 'string' && value.trim().length > 0;
const same = (left: unknown, right: unknown): boolean => sourceFingerprint(left) === sourceFingerprint(right);
const unique = (values: readonly string[]): boolean =>
  values.every(nonblank) && new Set(values).size === values.length;

function validRule(key: string, rule: CareerExpressionQualificationRuleContract): boolean {
  return nonblank(key) && key === rule.ruleId && nonblank(rule.authorityReference) &&
    !CAREER_EXPRESSION_RULES.some(mapping => mapping.ruleId === key) &&
    rule.requiredMechanismTypes.length > 0 && unique(rule.requiredMechanismTypes) &&
    CAREER_EXPRESSION_RULES.some(mapping => mapping.expressionType === rule.expressionType &&
      same(mapping.mechanismTypes, rule.requiredMechanismTypes)) &&
    ['SUPPORTED', 'CONDITIONAL', 'NEUTRAL'].includes(rule.direction) &&
    ['STRONG', 'MODERATE', 'WEAK'].includes(rule.strength) &&
    Array.isArray(rule.criteria) && unique(rule.criteria.map(criterion => criterion.criterionId)) &&
    rule.criteria.every(criterion =>
      criterion.kind === 'REQUIRED_SUPPORT' || criterion.kind === 'COUNTER_EVIDENCE_CLEARANCE') &&
    rule.criteria.some(criterion => criterion.kind === 'REQUIRED_SUPPORT') &&
    rule.criteria.some(criterion => criterion.kind === 'COUNTER_EVIDENCE_CLEARANCE');
}

/**
 * Evaluate an explicitly supplied authority after canonical C8 source continuity.
 * No astrology, score, tie-break, direction inference, or lookup in a later stage.
 * Matching one rule is insufficient unless every source and criterion is verified.
 */
export function resolveCareerExpressionQualification(
  expression: CareerExpressionCandidate,
  mechanisms: readonly CareerMechanismCandidate[],
  provenance: CareerExpressionCanonicalProvenance,
  authority?: CareerExpressionQualificationAuthority
): Resolution {
  const matching = Object.entries(CAREER_EXPRESSION_QUALIFICATION_RULES)
    .filter(([, rule]) => rule.expressionType === expression.expressionType &&
      rule.requiredMechanismTypes.every(type => expression.mechanismTypes.includes(type)));
  if (matching.length === 0) return { status: 'CANDIDATE', diagnostic: 'C8_QUALIFICATION_RULE_UNAVAILABLE' };
  if (matching.length !== 1) return unresolved('C8_QUALIFICATION_RULE_CONFLICT');
  const [key, rule] = matching[0];
  if (!validRule(key, rule) || !same(rule.requiredMechanismTypes, expression.mechanismTypes)) {
    return unresolved('C8_QUALIFICATION_RULE_INVALID');
  }
  if (expression.status !== 'CANDIDATE') return unresolved('C8_QUALIFICATION_AUTHORITY_INVALID');
  if (!authority) return unresolved('C8_QUALIFICATION_AUTHORITY_MISSING');

  const assessments = authority.assessments.filter(item => item.expressionId === expression.expressionId);
  if (assessments.length === 0) return unresolved('C8_QUALIFICATION_AUTHORITY_MISSING');
  if (assessments.length !== 1) {
    return unresolved('C8_QUALIFICATION_AUTHORITY_CONFLICT');
  }
  const assessment = assessments[0];
  if (assessment.ruleId !== key || assessment.authorityReference !== rule.authorityReference ||
      (assessment.identityKey !== undefined && !nonblank(assessment.identityKey))) {
    return unresolved('C8_QUALIFICATION_AUTHORITY_INVALID');
  }

  const sourceById = new Map(mechanisms.map(source => [source.candidateId, source] as const));
  const resolvedByCandidate = new Map<string, CareerMechanism>();
  for (const candidateId of expression.sourceMechanismIds) {
    const source = sourceById.get(candidateId);
    const records = authority.resolvedMechanisms.filter(item => item.candidateId === candidateId);
    if (!source || records.length === 0) return unresolved('C8_QUALIFICATION_AUTHORITY_MISSING');
    if (records.length !== 1) {
      return unresolved('C8_QUALIFICATION_AUTHORITY_CONFLICT');
    }
    const mechanism = records[0].mechanism;
    if (!nonblank(mechanism.mechanismId) || sourceById.has(mechanism.mechanismId) ||
        mechanism.status !== 'QUALIFIED' || mechanism.patternId !== source.patternId ||
        mechanism.mechanismType !== source.mechanismType || mechanism.pathway !== source.pathway ||
        !same(mechanism.provenance, source.provenance) || !same(mechanism.evidence, source.evidence) ||
        !same(mechanism.participants, source.provenance.participantIds) ||
        !unique(mechanism.evidence.map(item => item.evidenceId))) {
      return unresolved('C8_QUALIFICATION_AUTHORITY_INVALID');
    }
    // A resolved ID has one owner and payload in the entire supplied inventory.
    const sameId = authority.resolvedMechanisms.filter(item => item.mechanism.mechanismId === mechanism.mechanismId);
    if (sameId.length !== 1) {
      return unresolved('C8_QUALIFICATION_AUTHORITY_CONFLICT');
    }
    resolvedByCandidate.set(candidateId, mechanism);
  }

  if (!unique(assessment.criteria.map(item => item.criterionId)) ||
      !same(assessment.criteria.map(item => item.criterionId), rule.criteria.map(item => item.criterionId))) {
    return unresolved('C8_QUALIFICATION_CRITERIA_UNRESOLVED');
  }
  for (const criterion of assessment.criteria) {
    if (!['SATISFIED', 'NOT_SATISFIED', 'UNRESOLVED'].includes(criterion.result) ||
        criterion.evidence.length === 0 ||
        new Set(criterion.evidence.map(sourceFingerprint)).size !== criterion.evidence.length) {
      return unresolved('C8_QUALIFICATION_CRITERIA_UNRESOLVED');
    }
    for (const ref of criterion.evidence) {
      const source = sourceById.get(ref.candidateId);
      const resolved = resolvedByCandidate.get(ref.candidateId);
      const evidence = source?.evidence.find(item => item.evidenceId === ref.evidenceId);
      if (!source || !resolved || !evidence ||
          !expression.evidence.some(item => item.sourceMechanismId === ref.candidateId &&
            item.sourceEvidenceIds.includes(ref.evidenceId)) ||
          !resolved.provenance.evidenceIds.includes(ref.evidenceId)) {
        return unresolved('C8_QUALIFICATION_AUTHORITY_INVALID');
      }
    }
    const definition = rule.criteria.find(item => item.criterionId === criterion.criterionId)!;
    if (definition.kind === 'REQUIRED_SUPPORT' && criterion.result === 'SATISFIED' &&
        !criterion.evidence.some(ref => {
          const source = sourceById.get(ref.candidateId)!;
          return source.evidence.some(item => item.evidenceId === ref.evidenceId &&
            isEstablishingMechanismEvidence(source, item) && expression.evidence.some(mapped =>
              mapped.role === 'ESTABLISHING' && mapped.sourceMechanismId === ref.candidateId &&
              mapped.sourceEvidenceIds.includes(ref.evidenceId)));
        })) {
      return unresolved('C8_QUALIFICATION_AUTHORITY_INVALID');
    }
  }
  if (assessment.criteria.some(item => item.result === 'UNRESOLVED')) {
    return unresolved('C8_QUALIFICATION_CRITERIA_UNRESOLVED');
  }
  if (assessment.criteria.some(item => item.result === 'NOT_SATISFIED')) {
    return { status: 'CANDIDATE', diagnostic: 'C8_QUALIFICATION_CRITERIA_NOT_MET' };
  }
  const anchor = resolvedByCandidate.get(provenance.candidateId);
  if (!anchor) return unresolved('C8_QUALIFICATION_AUTHORITY_MISSING');
  return {
    status: 'QUALIFIED', rule, mechanismId: anchor.mechanismId,
    ...(assessment.identityKey === undefined ? {} : { identityKey: assessment.identityKey })
  };
}
