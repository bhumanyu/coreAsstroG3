import { buildCareerInterpretationContext } from './careerInterpretationContext';
import { resolveCareerInterpretationRelationships } from './careerInterpretationRelationships';
import { buildCareerInterpretationClaims } from './careerInterpretationClaims';
import { enforceCareerInterpretationLimitations } from './careerInterpretationLimitations';
import { composeCareerIntegratedNarrative } from './careerInterpretationNarrative';
import { validateCareerIntegratedInterpretation } from './careerInterpretationValidator';
import { CAREER_INTERPRETATION_VERSION } from './careerInterpretationTypes';
import type { CareerIntegratedInterpretationResult, CareerInterpretationInput, CareerInterpretationDiagnosticCode } from './careerInterpretationTypes';

const diagnosticsOf = (...groups: readonly (readonly CareerInterpretationDiagnosticCode[])[]) =>
  Object.freeze([...new Set(groups.flat())].sort());

/** Fail closed without calling the failed pipeline again or inventing a verdict. */
export function buildSafePartialInterpretation(
  input: CareerInterpretationInput,
  diagnostics: readonly CareerInterpretationDiagnosticCode[] = []
): CareerIntegratedInterpretationResult {
  const c11 = input.canonicalC11;
  const headline = 'Integrated Career interpretation is unavailable; the canonical conclusion is unchanged.';
  return Object.freeze({
    schemaVersion: 'CAREER_INTERPRETATION_V1', interpretationVersion: CAREER_INTERPRETATION_VERSION,
    availability: c11 ? 'PARTIAL' : 'UNAVAILABLE', canonicalConclusion: c11,
    foundation: c11 ? Object.freeze({ natalDirection: c11.natalDirection, natalStrength: c11.natalStrength }) : null,
    expression: input.canonicalC8 ?? null, activation: input.canonicalC9 ?? null,
    d10: input.canonicalD10 ?? null, transit: input.currentPressure ?? c11?.currentPressure ?? null,
    relationships: Object.freeze([]), claims: Object.freeze([]),
    evidenceReferences: Object.freeze([...(input.accounting ?? [])]), limitations: Object.freeze([]),
    narrative: Object.freeze({ headline, summary: headline, sections: Object.freeze([]),
      overallExplanation: '', limitations: Object.freeze(['Integrated interpretation could not be validated.']) }),
    diagnostics: diagnosticsOf(input.sourceDiagnostics ?? [], diagnostics, ['P4_DETERMINISTIC_FALLBACK_USED'],
      c11 ? [] : ['P4_C11_UNAVAILABLE'])
  });
}

/** Pure additive projection. No feedback into canonical reasoning or temporal state. */
export function buildCareerIntegratedInterpretation(input: CareerInterpretationInput): CareerIntegratedInterpretationResult {
  try {
    const context = buildCareerInterpretationContext(input);
    const relationships = resolveCareerInterpretationRelationships(context);
    const claims = buildCareerInterpretationClaims(context, relationships.relationships);
    const limited = enforceCareerInterpretationLimitations(context, relationships.relationships, claims.claims);
    const narrative = composeCareerIntegratedNarrative({
      context, relationships: relationships.relationships, claims: limited.claims, limitations: limited.limitations
    });
    const result: CareerIntegratedInterpretationResult = Object.freeze({
      schemaVersion: 'CAREER_INTERPRETATION_V1', interpretationVersion: CAREER_INTERPRETATION_VERSION,
      availability: context.availability.overall, canonicalConclusion: context.canonicalConclusion,
      foundation: context.foundation, expression: context.expression, activation: context.activation,
      d10: context.d10, transit: context.transit, evidenceReferences: context.evidenceReferences,
      relationships: relationships.relationships, claims: limited.claims, limitations: limited.limitations,
      narrative: narrative.narrative, diagnostics: diagnosticsOf(relationships.diagnostics, claims.diagnostics,
        input.sourceDiagnostics ?? [], narrative.diagnostics, limited.suppressedClaimIds.length ? ['P4_NARRATIVE_CLAIM_REJECTED'] : [])
    });
    const checked = validateCareerIntegratedInterpretation(context, result);
    return checked.valid ? result : buildSafePartialInterpretation(input, diagnosticsOf(result.diagnostics, checked.diagnostics));
  } catch {
    return buildSafePartialInterpretation(input, ['P4_CANONICAL_SOURCE_INVALID']);
  }
}
