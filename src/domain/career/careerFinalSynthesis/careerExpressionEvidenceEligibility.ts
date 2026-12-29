import type { CareerExpression } from '../careerExpression';
import type { EvidencePolarity, EvidenceStrength } from '../../interpretation/DomainInterpretationTypes';
import { UNRESOLVED_IDENTITY_SENTINEL } from '../../interpretation/DomainEvidence';

export type CareerExpressionEvidenceEligibility =
  | { readonly kind: 'EXCLUDED' }
  | { readonly kind: 'CONTEXTUAL' | 'ASSESSMENT'; readonly polarity: EvidencePolarity; readonly strength: EvidenceStrength };

/** Existing C8 mapper semantics. Structural candidate evidence is not an assessed manifestation. */
export function shouldExpressionEmitEvidence(expression: Pick<CareerExpression, 'direction' | 'strength'>): CareerExpressionEvidenceEligibility {
  if (!['SUPPORTED', 'CONDITIONAL', 'NEUTRAL', 'UNAVAILABLE'].includes(expression.direction)) {
    throw new Error(`Unexpected CareerExpressionDirection value: ${expression.direction}`);
  }
  if (expression.direction === 'UNAVAILABLE') return { kind: 'CONTEXTUAL', polarity: 'NEUTRAL', strength: 'WEAK' };
  if (!['STRONG', 'MODERATE', 'WEAK', 'UNAVAILABLE'].includes(expression.strength)) {
    throw new Error(`Unexpected CareerExpressionStrength value: ${expression.strength}`);
  }
  if (expression.strength === 'UNAVAILABLE') return { kind: 'EXCLUDED' };
  return {
    kind: 'ASSESSMENT',
    polarity: expression.direction === 'NEUTRAL' ? 'NEUTRAL' : 'SUPPORTING',
    strength: expression.strength
  };
}

/** Only real producer rows can be cited; declarations alone do not create evidence. */
export function expressionEvidenceIdentities(expression: CareerExpression): readonly string[] {
  if (shouldExpressionEmitEvidence(expression).kind === 'EXCLUDED') return [];
  return [...new Set(expression.evidence.map(row => typeof row.id === 'string' ? row.id.trim() : '').filter(id =>
    id.length > 0 && id !== UNRESOLVED_IDENTITY_SENTINEL
  ))].sort();
}
