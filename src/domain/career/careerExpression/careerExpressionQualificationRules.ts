import type {
  CareerExpressionCanonicalDirection,
  CareerExpressionCanonicalStrength,
  CareerExpressionType
} from './careerExpressionTypes';
import type { CareerMechanismType } from '../careerMechanism';

/**
 * P4-06-FIX-02 canonical C8 qualification authority.
 *
 * Presence in this registry is necessary but not sufficient to emit QUALIFIED.
 * FIX-03C additionally requires resolved C7 identity and evidence-backed criterion assessments.
 * CAREER_EXPRESSION_RULES remains candidate-discovery only.
 */
export interface CareerExpressionQualificationRuleContract {
  readonly ruleId: string;
  readonly expressionType: CareerExpressionType;
  readonly requiredMechanismTypes: readonly CareerMechanismType[];
  readonly direction: Exclude<CareerExpressionCanonicalDirection, 'UNAVAILABLE'>;
  readonly strength: Exclude<CareerExpressionCanonicalStrength, 'UNAVAILABLE'>;
  readonly authorityReference: string;
  /** Approved criterion IDs and their explicit roles; never inferred from mapping evidence. */
  readonly criteria: readonly {
    readonly criterionId: string;
    readonly kind: 'REQUIRED_SUPPORT' | 'COUNTER_EVIDENCE_CLEARANCE';
  }[];
}

/**
 * Phase 1 qualification authority ruling (recorded 2026-12-23):
 *
 * The domain contract docs were audited for authorized C8 qualification rule
 * sources: specs/P4-06-FIX-02-CANONICAL-C8-QUALIFICATION.md (rule audit),
 * docs/PR-3A-C9-contract-inventory.md, docs/career/phase2/P2-08A-MECHANISM-EXPRESSION.md,
 * docs/career/phase2/P2-08B-DASHA-ACTIVATION.md, and
 * docs/career/audit/CAREER-RULE-AUDIT-REGISTER.md.
 *
 * Ruling: NO authorized C8 qualification rule source exists. CAREER_EXPRESSION_RULES
 * is candidate-discovery/mapping provenance only; a mapping rule ID is never a
 * qualification rule ID. P2-07A pattern QUALIFIED is unreachable pending its own
 * methodology freeze and governs C7 patterns, not C8 expressions.
 *
 * Consequence: QUALIFIED is unreachable by design on the production path. Every
 * resolved expression remains CANDIDATE (or UNRESOLVED on continuity failure)
 * until a separately approved rule is registered here with a durable
 * authorityReference and semantic-freeze coverage. Product/UI copy was verified
 * to render qualificationStatus as a neutral enum label only; nothing implies
 * qualification is pending.
 */
export const CAREER_EXPRESSION_QUALIFICATION_RULES: Readonly<
  Record<string, CareerExpressionQualificationRuleContract>
> = Object.freeze({});

export function getCareerExpressionQualificationRule(
  ruleId: string
): CareerExpressionQualificationRuleContract | undefined {
  return Object.prototype.hasOwnProperty.call(CAREER_EXPRESSION_QUALIFICATION_RULES, ruleId)
    ? CAREER_EXPRESSION_QUALIFICATION_RULES[ruleId] : undefined;
}
