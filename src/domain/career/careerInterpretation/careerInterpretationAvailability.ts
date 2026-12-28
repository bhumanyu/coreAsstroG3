import type { CareerInterpretationInput, InterpretationAvailability } from './careerInterpretationTypes';

export interface CareerInterpretationAvailability {
  readonly overall: InterpretationAvailability;
  readonly foundation: InterpretationAvailability;
  readonly expression: InterpretationAvailability;
  readonly activation: InterpretationAvailability;
  readonly d10: InterpretationAvailability;
  readonly transit: InterpretationAvailability;
}

export function assessCareerInterpretationAvailability(input: CareerInterpretationInput): CareerInterpretationAvailability {
  const c11 = input.canonicalC11;
  const c8 = input.canonicalC8;
  const c9 = input.canonicalC9;
  const c10 = input.canonicalD10;
  const pressure = input.currentPressure ?? c11?.currentPressure;
  const foundation: InterpretationAvailability = !c11 ? 'UNAVAILABLE'
    : c11.natalStrength === 'UNDETERMINED' ? 'INSUFFICIENT'
    : c11.confidenceCoverage.status === 'INSUFFICIENT' ? 'INSUFFICIENT'
    : c11.confidenceCoverage.status === 'PARTIAL' ? 'PARTIAL' : 'AVAILABLE';
  const expression: InterpretationAvailability = !c8 ? 'UNAVAILABLE'
    : c8.status === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT'
    : c8.status === 'PARTIAL' || c8.expressions.length === 0 ||
      c8.expressions.some(e => e.qualificationStatus !== 'QUALIFIED') ? 'PARTIAL' : 'AVAILABLE';
  const activation: InterpretationAvailability = !c9 || c9.semanticStatus === 'UNAVAILABLE' ? 'UNAVAILABLE'
    : c9.semanticStatus === 'INSUFFICIENT' || c9.overallEffect === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT'
    : c9.semanticStatus === 'PARTIAL' || c9.overallEffect === null || c9.overallEffect === 'UNKNOWN'
      || [c9.md, c9.ad, c9.pd].some(p => p.assessment.completeness !== 'FULL') ? 'PARTIAL' : 'AVAILABLE';
  const d10: InterpretationAvailability = !c10 ? 'UNAVAILABLE'
    : c10.d10Effect === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT'
    : c10.availability === 'UNAVAILABLE' || c10.d10Effect === 'UNAVAILABLE' ? 'UNAVAILABLE'
    : c10.expressionQualifications.some(e => e.mappingStatus === 'UNMAPPED' || e.mappingStatus === 'AMBIGUOUS'
      || (e.dimensionCoverage !== undefined && e.dimensionCoverage.resolvedIndicatorCount < e.dimensionCoverage.configuredIndicatorCount)) ? 'PARTIAL' : 'AVAILABLE';
  const transit: InterpretationAvailability = pressure == null || pressure === 'UNKNOWN' ? 'UNAVAILABLE' : 'AVAILABLE';
  const overall: InterpretationAvailability = !c11 ? 'UNAVAILABLE'
    : c11.finalStatus === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT'
    : [foundation, expression, activation, d10, transit].every(a => a === 'AVAILABLE') ? 'AVAILABLE' : 'PARTIAL';
  return Object.freeze({ overall, foundation, expression, activation, d10, transit });
}
