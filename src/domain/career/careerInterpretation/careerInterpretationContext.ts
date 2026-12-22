import type { CareerInterpretationInput, CareerIntegratedInterpretationResult } from './careerInterpretationTypes';
import { assessCareerInterpretationAvailability } from './careerInterpretationAvailability';
import type { CareerInterpretationAvailability } from './careerInterpretationAvailability';

export interface CareerInterpretationContext extends Pick<CareerIntegratedInterpretationResult,
  'canonicalConclusion' | 'foundation' | 'expression' | 'activation' | 'd10' | 'transit' | 'evidenceReferences'> {
  readonly availability: CareerInterpretationAvailability;
  readonly classificationConflicts: NonNullable<CareerInterpretationInput['classificationConflicts']>;
}

/** Copy projection-owned containers only; canonical producer results remain authoritative and untouched. */
export function buildCareerInterpretationContext(input: CareerInterpretationInput): CareerInterpretationContext {
  const c11 = input.canonicalC11;
  return Object.freeze({
    canonicalConclusion: c11,
    foundation: c11 ? Object.freeze({ natalDirection: c11.natalDirection, natalStrength: c11.natalStrength }) : null,
    expression: input.canonicalC8 ?? null,
    activation: input.canonicalC9 ?? null,
    d10: input.canonicalD10 ?? null,
    transit: input.currentPressure ?? c11?.currentPressure ?? null,
    evidenceReferences: Object.freeze([...(input.accounting ?? [])]),
    classificationConflicts: Object.freeze([...(input.classificationConflicts ?? [])]),
    availability: assessCareerInterpretationAvailability(input)
  });
}
