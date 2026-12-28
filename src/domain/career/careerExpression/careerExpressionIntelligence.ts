import type { CareerMechanismCandidate } from '../careerMechanism';
import type {
  CareerExpressionCanonicalResult, CareerExpressionIntelligence,
  CareerExpressionSemanticGroup, CareerExpressionType
} from './careerExpressionTypes';
import { isConsumableCareerExpression, isEstablishingMechanismEvidence } from './careerExpressionSourceIntegrity';

const dimensions = Object.freeze({
  AUTHORITY_EXPRESSION: 'RESPONSIBILITY', LEADERSHIP_EXPRESSION: 'RESPONSIBILITY',
  TEACHING_EXPRESSION: 'WORK_FUNCTION', RESEARCH_WORK: 'WORK_FUNCTION',
  COMMUNICATION_WORK: 'WORK_FUNCTION', WRITING_WORK: 'WORK_FUNCTION',
  INNOVATION_WORK: 'WORK_FUNCTION', SERVICE_WORK: 'WORK_FUNCTION',
  ANALYTICAL_SPECIALIZED_WORK: 'WORK_FUNCTION', FINANCIAL_WORK: 'DOMAIN_CONTEXT',
  INSURANCE_WORK: 'DOMAIN_CONTEXT', TAXATION_WORK: 'DOMAIN_CONTEXT',
  COMPLIANCE_WORK: 'WORK_FUNCTION', CRISIS_MANAGEMENT_WORK: 'WORK_FUNCTION',
  INSTITUTIONAL_WORK_EXPRESSION: 'WORK_ENVIRONMENT',
  ISOLATED_WORK_EXPRESSION: 'WORK_ENVIRONMENT',
  FOREIGN_WORK_EXPRESSION: 'WORK_ENVIRONMENT', REMOTE_WORK_EXPRESSION: 'WORK_ENVIRONMENT'
} as const satisfies Record<CareerExpressionType, CareerExpressionSemanticGroup['dimension']>);

function unique<T extends string>(items: readonly T[]): readonly T[] {
  return Object.freeze([...new Set(items)].sort());
}

/** Presentation taxonomy only: research/analysis, crisis response and service
 * are functions; isolated/institutional/remote describe context. None imply
 * employment arrangement, sector, job title, capacity or favorable outcome.
 * Roots are exact source references, not counts of independent support.
 */
export function buildCareerExpressionIntelligence(
  result: CareerExpressionCanonicalResult,
  mechanisms: readonly CareerMechanismCandidate[],
  rejectedExpressionIds: readonly string[] = [],
  diagnostics: readonly string[] = []
): CareerExpressionIntelligence {
  const byId = new Map(mechanisms.map(item => [item.candidateId, item]));
  const groups = new Map<CareerExpressionType, CareerExpressionSemanticGroup['members'][number][]>();
  for (const expression of result.expressions) {
    const consumable = isConsumableCareerExpression(expression);
    const sources = consumable ? unique(expression.sourceMechanismIds).flatMap(candidateId => {
      const mechanism = byId.get(candidateId);
      if (!mechanism) return [];
      const linkedIds = new Set(expression.evidence.filter(item => item.sourceMechanismId === candidateId)
        .flatMap(item => item.sourceEvidenceIds));
      const linked = mechanism.evidence.filter(item => linkedIds.has(item.evidenceId));
      const establishing = linked.filter(item => isEstablishingMechanismEvidence(mechanism, item));
      return [Object.freeze({
        candidateId,
        patternIds: unique(establishing.flatMap(item => item.patternId ? [item.patternId] : [])),
        establishingEvidenceIds: unique(establishing.map(item => item.evidenceId)),
        establishingRelationshipIds: unique(establishing.flatMap(item => item.relationshipIds)),
        refiningEvidenceIds: unique(linked.filter(item => item.role === 'REFINING').map(item => item.evidenceId))
      })];
    }) : [];
    const member = Object.freeze({
      expressionId: expression.expressionId,
      qualificationStatus: expression.qualificationStatus,
      blockers: unique(expression.trace.filter(code => code !== 'C8_EXPRESSION_CANDIDATE_RESOLVED' && code !== 'C8_QUALIFICATION_AUTHORITY_VERIFIED')),
      sourceDiagnostics: Object.freeze((result.sourceDiagnostics ?? []).filter(item =>
        expression.sourceMechanismIds.includes(item.candidateId) || expression.expressionId === item.candidateId)),
      mappingRuleIds: consumable ? unique(expression.evidence.map(item => item.ruleId)) : Object.freeze([]),
      sources: Object.freeze(sources)
    });
    const group = groups.get(expression.expressionType) ?? [];
    group.push(member);
    groups.set(expression.expressionType, group);
  }
  const qualifiedCount = result.expressions.filter(item => item.qualificationStatus === 'QUALIFIED').length;
  return Object.freeze({
    discoveryCoverage: result.status,
    qualificationAvailability: qualifiedCount === 0 ? 'UNAVAILABLE'
      : qualifiedCount === result.expressions.length && rejectedExpressionIds.length === 0 ? 'AVAILABLE' : 'PARTIAL',
    unmappedMechanismTypes: unique(result.unmappedMechanismTypes),
    missingInputs: unique(result.missingInputs),
    rejectedExpressionIds: unique(rejectedExpressionIds),
    diagnostics: unique([...diagnostics, ...(result.sourceDiagnostics ?? []).map(item => item.code)]),
    groups: Object.freeze([...groups].sort(([a], [b]) => a.localeCompare(b)).map(([expressionType, members]) => Object.freeze({
      expressionType,
      dimension: dimensions[expressionType],
      expressionIds: unique(members.map(item => item.expressionId)),
      qualificationStatuses: unique(members.map(item => item.qualificationStatus)),
      members: Object.freeze([...members].sort((a, b) => a.expressionId.localeCompare(b.expressionId)))
    })))
  });
}
