import type { CareerExpressionCanonicalResult } from './careerExpression/careerExpressionTypes';
import { isEstablishingMechanismEvidence, normalizeCareerExpressionSources } from './careerExpression/careerExpressionSourceIntegrity';
import { CAREER_EXPRESSION_RULES } from './careerExpression/careerExpressionRules';
import { createExpressionEvidenceId } from './careerExpression/careerExpressionUtils';
import type { CareerMechanismCandidate } from './careerMechanism/careerMechanismTypes';
import { extractPlanetFromParticipantId, parseParticipantId } from './careerParticipantRoles/participantRoleUtils';
import type { CareerD10ExpressionSourceLink } from './careerD10/careerD10CanonicalTypes';

/** Upstream C8→C10 boundary. No reverse mapping or planet guesses.
 * Only the exact accepted establishing C7 evidence cited by C8 can link a D10 factor.
 * Refined evidence cannot establish a D1 connection.
 */
export function buildCareerD10ExpressionLinks(
  canonical: CareerExpressionCanonicalResult | null,
  mechanisms: readonly CareerMechanismCandidate[]
): readonly CareerD10ExpressionSourceLink[] {
  if (!canonical) return Object.freeze([]);
  const inventory = normalizeCareerExpressionSources(mechanisms);
  const byId = new Map(inventory.candidates.map(item => [item.candidateId, item]));
  const counts = new Map<string, number>();
  for (const row of canonical.expressions) counts.set(row.expressionId, (counts.get(row.expressionId) ?? 0) + 1);
  return Object.freeze([...canonical.expressions].sort((a, b) => a.expressionId.localeCompare(b.expressionId)).map(row => {
    const ids = [...new Set(row.sourceMechanismIds)].sort();
    const links: CareerD10ExpressionSourceLink['links'][number][] = [];
    let valid = !!row.expressionId && counts.get(row.expressionId) === 1 &&
      ids.length > 0 && ids.length === row.sourceMechanismIds.length && ids.every(id => byId.has(id));
    const established = new Set<string>();
    for (const item of row.evidence.filter(item => item.role === 'ESTABLISHING')) {
      const mechanism = byId.get(item.sourceMechanismId);
      if (!mechanism || !ids.includes(item.sourceMechanismId) || !item.evidenceId ||
        item.sourceEvidenceIds.length === 0 ||
        item.evidenceId !== createExpressionEvidenceId(item.ruleId, item.sourceMechanismId, item.sourceEvidenceIds) ||
        !CAREER_EXPRESSION_RULES.some(rule => rule.ruleId === item.ruleId &&
          rule.expressionType === row.expressionType && rule.mechanismTypes.includes(mechanism.mechanismType))) {
        valid = false;
        continue;
      }
      for (const evidenceId of item.sourceEvidenceIds) {
        const evidence = mechanism.evidence.find(value => value.evidenceId === evidenceId);
        if (!evidence || !mechanism.provenance.evidenceIds.includes(evidenceId)) {
          valid = false;
          continue;
        }
        if (!isEstablishingMechanismEvidence(mechanism, evidence)) continue;
        established.add(mechanism.candidateId);
        for (const participantId of evidence.participantIds) {
          const participant = parseParticipantId(participantId);
          if (!participant) { valid = false; continue; }
          links.push(Object.freeze({
            planet: extractPlanetFromParticipantId(participant),
            mechanismId: mechanism.candidateId,
            expressionEvidenceId: item.evidenceId,
            mechanismEvidenceId: evidence.evidenceId
          }));
        }
      }
    }
    valid = valid && ids.every(id => established.has(id)) && links.length > 0;
    const unique = [...new Map(links.map(link => [JSON.stringify(link), link])).entries()]
      .sort(([a], [b]) => a.localeCompare(b)).map(([, link]) => link);
    return Object.freeze({
      expressionId: row.expressionId, expressionType: row.expressionType,
      c8Status: row.qualificationStatus, sourceMechanismIds: Object.freeze(ids),
      links: Object.freeze(valid ? unique : []), valid
    });
  }));
}
