import type { CareerMechanismType } from '../careerMechanism/careerMechanismTypes';
import type { CareerNatalPathwayMode } from './careerNatalPathwayTypes';

export interface CareerNatalPathwayDiscoveryRule {
  readonly mode: CareerNatalPathwayMode;
  readonly mechanismTypes: readonly CareerMechanismType[];
  readonly discoveryScope: 'CURRENT_PRODUCER' | 'FUTURE_EXPLICIT_PRODUCER' | 'NO_PRODUCER';
}

/**
 * Source vocabulary routing, NOT astrological qualification rules.
 * The only current C7 producers of relevant terms are CAREER_HOUSE_NETWORK
 * (SERVICE_EMPLOYMENT) and the 12/10 dusthana family (INSTITUTIONAL_WORK).
 * Future explicit C7 mechanisms may be displayed as hypotheses/context
 * when their complete source linkage is verified; their vocabulary alone
 * does not establish an arrangement or approve a new C7 rule.
 */
export const CAREER_NATAL_PATHWAY_DISCOVERY_RULES: readonly CareerNatalPathwayDiscoveryRule[] = Object.freeze(
  ([
    { mode: 'EMPLOYMENT_SERVICE', mechanismTypes: ['SERVICE_EMPLOYMENT'], discoveryScope: 'CURRENT_PRODUCER' },
    { mode: 'CORPORATE_EMPLOYMENT', mechanismTypes: [], discoveryScope: 'NO_PRODUCER' },
    { mode: 'INSTITUTIONAL_WORK', mechanismTypes: ['INSTITUTIONAL_WORK', 'INSTITUTIONAL_SERVICE', 'INSTITUTIONAL_BASE'], discoveryScope: 'CURRENT_PRODUCER' },
    { mode: 'INDEPENDENT_PRACTICE', mechanismTypes: ['SELF_DIRECTION'], discoveryScope: 'FUTURE_EXPLICIT_PRODUCER' },
    { mode: 'CONSULTING', mechanismTypes: ['CONSULTING'], discoveryScope: 'FUTURE_EXPLICIT_PRODUCER' },
    { mode: 'PARTNERSHIP', mechanismTypes: ['PARTNERSHIP'], discoveryScope: 'FUTURE_EXPLICIT_PRODUCER' },
    { mode: 'BUSINESS_ACTIVITY', mechanismTypes: ['BUSINESS', 'ENTREPRENEURIAL_EFFORT'], discoveryScope: 'FUTURE_EXPLICIT_PRODUCER' },
    { mode: 'BUSINESS_OWNERSHIP', mechanismTypes: [], discoveryScope: 'NO_PRODUCER' },
    { mode: 'HYBRID', mechanismTypes: [], discoveryScope: 'NO_PRODUCER' }
  ] as const satisfies readonly CareerNatalPathwayDiscoveryRule[]).map(rule =>
    Object.freeze({ ...rule, mechanismTypes: Object.freeze([...rule.mechanismTypes]) }))
);

/**
 * Approval boundary. The repository has no approved natal arrangement
 * qualification policy. A future version must define required and opposing
 * evidence, validated rules, fixtures and a durable owner approval receipt.
 * No caller may use this catalogue to qualify or rank a pathway.
 */
export const CAREER_NATAL_PATHWAY_QUALIFICATION_RULES: readonly never[] = Object.freeze([] as const);
