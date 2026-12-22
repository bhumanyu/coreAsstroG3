import type { LimitationCode } from '../../domain/career/careerInterpretation/careerInterpretationTypes';

export function formatCareerLimitation(code: LimitationCode): string {
  switch (code) {
    case 'NATAL_ASSESSMENT_PARTIAL':
      return 'Natal career evidence is incomplete.';
    case 'EXPRESSION_ASSESSMENT_INCOMPLETE':
      return 'Career expression qualification is incomplete.';
    case 'DASHA_ACTIVATION_INCOMPLETE':
      return 'Current Dasha activation could not be fully established.';
    case 'D10_UNAVAILABLE':
      return 'D10 qualification is unavailable.';
    case 'D10_ASSESSMENT_PARTIAL':
      return 'D10 qualification is partial.';
    case 'TRANSIT_UNAVAILABLE':
      return 'Transit assessment is unavailable.';
    case 'C11_EVIDENCE_INCOMPLETE':
      return 'Some canonical career evidence is incomplete.';
    case 'EVIDENCE_CLASSIFICATION_CONFLICT':
      return 'Some supporting evidence has unresolved classification conflicts.';
    case 'SOURCE_PROVENANCE_INCOMPLETE':
      return 'Some source provenance could not be fully resolved.';
    default: {
      const exhaustive: never = code;
      return exhaustive;
    }
  }
}

export function formatCareerInterpretationAvailability(
  availability: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' | 'INSUFFICIENT'
): string {
  switch (availability) {
    case 'AVAILABLE': return 'Complete assessment';
    case 'PARTIAL': return 'Partial assessment';
    case 'UNAVAILABLE': return 'Assessment unavailable';
    case 'INSUFFICIENT': return 'Insufficient evidence';
  }
}
