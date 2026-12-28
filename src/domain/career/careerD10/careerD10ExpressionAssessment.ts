import type { CareerD10ExpressionSourceLink, CareerD10ExpressionAssessment, CareerD10AssessmentCoverage } from './careerD10CanonicalTypes';
import type { CareerD10Context, CareerD10QualificationEffect } from './careerD10QualificationTypes';
import { evaluateDimensionQualification, hasNatalCareerPromise, chartStructureAvailable } from './careerD10QualificationRules';
import { resolveCareerD10ModeFromExpressionType, resolveCareerD10MappingGranularity } from '../careerD10ModeMapping';

/** Source-linked assessment, not a C8 promotion, job inference, or independent vote in C11. */
export function assessCareerD10Expressions(
  sources: readonly CareerD10ExpressionSourceLink[],
  context: CareerD10Context
): readonly CareerD10ExpressionAssessment[] {
  const counts = new Map<string, number>();
  for (const row of sources) counts.set(row.expressionId, (counts.get(row.expressionId) ?? 0) + 1);
  return Object.freeze([...sources].sort((a, b) => a.expressionId.localeCompare(b.expressionId)).map(row => {
    const mapping = resolveCareerD10ModeFromExpressionType(row.expressionType);
    const base = { ...row, qualified: false, strength: 'UNDETERMINED' as const,
      direction: 'UNAVAILABLE' as const, effect: 'UNAVAILABLE' as const,
      coverage: Object.freeze({ resolvedIndicatorCount: 0, configuredIndicatorCount: 0 }),
      factors: Object.freeze([]) };
    const blocked = (reason: CareerD10ExpressionAssessment['reason'], status: 'UNAVAILABLE' | 'UNRESOLVED' = 'UNAVAILABLE'): CareerD10ExpressionAssessment =>
      Object.freeze({ ...base, reason, status });
    if (row.c8Status !== 'CANDIDATE' && row.c8Status !== 'QUALIFIED') return blocked('C8_NOT_ESTABLISHED', 'UNRESOLVED');
    if (!row.valid || counts.get(row.expressionId) !== 1 || !Array.isArray(row.sourceMechanismIds) ||
      !Array.isArray(row.links) || !row.sourceMechanismIds.length ||
      !row.links.length || row.links.some(link => !row.sourceMechanismIds.includes(link.mechanismId) ||
        !link.expressionEvidenceId || !link.mechanismEvidenceId) ||
      row.sourceMechanismIds.some(id => !row.links.some(link => link.mechanismId === id))) {
      return blocked('INVALID_SOURCE_LINK', 'UNRESOLVED');
    }
    if (!chartStructureAvailable(context)) return blocked('D10_UNAVAILABLE');
    if (!hasNatalCareerPromise(context.natalDirection, context.natalStrength)) return blocked('NO_NATAL_PROMISE');
    if (mapping.status !== 'RESOLVED') return blocked('UNMAPPED_MODE', 'UNRESOLVED');

    const mode = mapping.c10Mode;
    // Teaching→management is also a proxy, not a teaching-specific rule.
    const scope = resolveCareerD10MappingGranularity(row.expressionType);
    const evaluation = evaluateDimensionQualification(mode, context, new Set(row.links.map(link => link.planet)));
    const status = evaluation.direction === 'SUPPORT' ? 'SUPPORTED'
      : evaluation.direction === 'CHALLENGE' ? 'CHALLENGED'
      : evaluation.direction === 'MIXED' ? 'MIXED'
      : evaluation.direction === 'NEUTRAL' ? 'NEUTRAL' : 'UNAVAILABLE';
    const qualified = row.c8Status === 'QUALIFIED' && scope === 'EXPRESSION_TYPE' && evaluation.matched;
    const effect: CareerD10QualificationEffect = status === 'UNAVAILABLE' ? 'INSUFFICIENT_DATA'
      : status === 'NEUTRAL' ? 'INSUFFICIENT_DATA'
      : status === 'SUPPORTED' ? 'REINFORCES' : status === 'CHALLENGED' ? 'WEAKENS' : 'QUALIFIES';
    return Object.freeze({
      ...row, mode, scope, status, qualified, effect,
      direction: evaluation.direction, strength: evaluation.strength,
      coverage: evaluation.dimensionCoverage, factors: evaluation.factors,
      reason: status === 'UNAVAILABLE' ? 'NO_LINKED_INDICATOR' : 'ASSESSED'
    });
  }));
}

export function summarizeCareerD10Assessments(rows: readonly CareerD10ExpressionAssessment[]): CareerD10AssessmentCoverage {
  const count = (status: CareerD10ExpressionAssessment['status']) => rows.filter(row => row.status === status).length;
  const supported = count('SUPPORTED'), challenged = count('CHALLENGED'), mixed = count('MIXED'), neutral = count('NEUTRAL');
  return Object.freeze({
    total: rows.length, assessed: supported + challenged + mixed + neutral,
    qualified: rows.filter(row => row.qualified).length,
    supported, challenged, mixed, neutral, unavailable: count('UNAVAILABLE'), unresolved: count('UNRESOLVED')
  });
}
