import type {
  CareerExpressionCanonicalDirection,
  CareerExpressionCanonicalStrength,
  CareerExpressionType
} from './careerExpressionTypes';
import type { CareerMechanismType } from '../careerMechanism';

/**
 * P4-06-FIX-02 canonical C8 qualification authority.
 *
 * Presence in this registry is the sole authority for a rule to emit QUALIFIED.
 * CAREER_EXPRESSION_RULES remains candidate-discovery only.
 */
export interface CareerExpressionQualificationRuleContract {
  readonly ruleId: string;
  readonly expressionType: CareerExpressionType;
  readonly requiredMechanismTypes: readonly CareerMechanismType[];
  readonly direction: Exclude<CareerExpressionCanonicalDirection, 'UNAVAILABLE'>;
  readonly strength: Exclude<CareerExpressionCanonicalStrength, 'UNAVAILABLE'>;
  readonly authorityReference: string;
}

/**
 * No independently authorized C8 qualification rules exist in the audited
 * production contracts. Empty is deliberate: mapped expressions remain CANDIDATE.
 *
 * Additions require a durable source reference and semantic-freeze coverage.
 */
export const CAREER_EXPRESSION_QUALIFICATION_RULES: Readonly<
  Record<string, CareerExpressionQualificationRuleContract>
> = Object.freeze({});

export function getCareerExpressionQualificationRule(
  ruleId: string
): CareerExpressionQualificationRuleContract | undefined {
  return CAREER_EXPRESSION_QUALIFICATION_RULES[ruleId];
}
