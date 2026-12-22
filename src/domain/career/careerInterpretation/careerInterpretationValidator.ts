import type { CareerInterpretationContext } from './careerInterpretationContext';
import { validateCareerInterpretationClaims } from './careerInterpretationClaims';
import { enforceCareerInterpretationLimitations } from './careerInterpretationLimitations';
import { composeCareerIntegratedNarrative } from './careerInterpretationNarrative';
import { resolveCareerInterpretationRelationships } from './careerInterpretationRelationships';
import { CAREER_INTERPRETATION_VERSION } from './careerInterpretationTypes';
import type { CareerIntegratedInterpretationResult, CareerInterpretationDiagnosticCode } from './careerInterpretationTypes';

export interface CareerInterpretationValidationResult {
  readonly valid: boolean;
  readonly diagnostics: readonly CareerInterpretationDiagnosticCode[];
}
const equal = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Final boundary: validate against the original canonical context, not the proposed result. */
export function validateCareerIntegratedInterpretation(
  context: CareerInterpretationContext, result: CareerIntegratedInterpretationResult
): CareerInterpretationValidationResult {
  const diagnostics = new Set<CareerInterpretationDiagnosticCode>();
  if (result.schemaVersion !== 'CAREER_INTERPRETATION_V1' || result.interpretationVersion !== CAREER_INTERPRETATION_VERSION
    || result.availability !== context.availability.overall) diagnostics.add('P4_CANONICAL_SOURCE_INVALID');
  if (result.canonicalConclusion !== context.canonicalConclusion
    || !equal(result.foundation, context.foundation)) diagnostics.add('P4_NATAL_AUTHORITY_PROTECTED');
  if (result.expression !== context.expression || result.activation !== context.activation
    || result.d10 !== context.d10 || result.transit !== context.transit
    || !equal(result.evidenceReferences, context.evidenceReferences)) diagnostics.add('P4_CANONICAL_SOURCE_INVALID');
  const expectedRelationships = resolveCareerInterpretationRelationships(context).relationships;
  if (!equal(result.relationships, expectedRelationships)) diagnostics.add('P4_RELATIONSHIP_NOT_ESTABLISHED');
  const checked = validateCareerInterpretationClaims(context, expectedRelationships, result.claims);
  if (checked.rejectedClaimIds.length) checked.diagnostics.forEach(d => diagnostics.add(d));
  const limited = enforceCareerInterpretationLimitations(context, expectedRelationships, checked.claims);
  if (limited.suppressedClaimIds.length) diagnostics.add('P4_NARRATIVE_CLAIM_REJECTED');
  for (const limitation of limited.limitations) {
    if (!result.limitations.some(l => l.code === limitation.code
      && l.affectedAssessment === limitation.affectedAssessment
      && limitation.preventsClaims.every(id => l.preventsClaims.includes(id)))) diagnostics.add('P4_CANONICAL_SOURCE_INVALID');
  }
  const blocked = new Set(result.limitations.flatMap(l => l.preventsClaims));
  if (result.claims.some(c => c.status === 'ESTABLISHED' && blocked.has(c.id))) diagnostics.add('P4_NARRATIVE_CLAIM_REJECTED');
  const expectedNarrative = composeCareerIntegratedNarrative({
    context, claims: result.claims, relationships: expectedRelationships, limitations: result.limitations
  });
  if (!equal(result.narrative, expectedNarrative.narrative)
    || expectedNarrative.diagnostics.includes('P4_NARRATIVE_CONTRADICTION')) diagnostics.add('P4_NARRATIVE_CONTRADICTION');
  if (context.canonicalConclusion && !result.claims.some(c => c.kind === 'OVERALL_CONCLUSION'
    && c.statementCode === 'OVERALL_CANONICAL')) diagnostics.add('P4_CLAIM_SOURCE_UNRESOLVED');
  if (!context.canonicalConclusion && result.claims.length) diagnostics.add('P4_C11_UNAVAILABLE');
  return Object.freeze({ valid: diagnostics.size === 0, diagnostics: Object.freeze([...diagnostics].sort()) });
}
