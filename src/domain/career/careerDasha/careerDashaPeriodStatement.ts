import type { CareerDashaCanonicalPeriod } from './careerDashaCanonicalTypes';
import type { Planet } from '../../../types';
import type {
  CareerDashaActivationDiagnosticTrace,
  CareerDashaActivationEligibility,
  CareerDashaExpressionAnalysisStatus
} from './careerDashaActivationTypes';
import type { CareerPlanetRelevance } from '../careerPlanetaryRelevance';
import type { CareerPlanetaryCondition } from '../careerPlanetaryCondition';

const humanizeToken = (value: string | undefined): string =>
  value ? value.toLowerCase().replace(/_/g, ' ') : 'unavailable';

const planetLabel = (planet: Planet | string | undefined): string => {
  if (!planet) return 'an unspecified planet';
  const lower = String(planet).toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

/**
 * Composes a human-readable statement for a canonical C9 dasha period.
 *
 * The domain-layer `period.statement` is diagnostic prose that embeds raw
 * enum tokens (e.g. "Role: PRIMARY_DRIVER. Effect: ACTIVATES."). This
 * projection rebuilds equivalent content with readable labels so the text is
 * safe to surface in product/UI and AI-context boundaries. The canonical
 * period object itself is left untouched.
 */
export function formatCanonicalDashaPeriodStatement(
  period: CareerDashaCanonicalPeriod,
  evidenceCount?: number
): string {
  if (!period.planet) {
    return 'No current Dasha period available.';
  }
  const parts = [
    `${period.level} period for planet ${planetLabel(period.planet)}.`,
    `Role: ${humanizeToken(period.role)}.`,
    `Effect: ${humanizeToken(period.effect)}.`,
    `Direction: ${humanizeToken(period.direction)}.`,
    `Strength: ${humanizeToken(period.strength)}.`
  ];
  if (typeof evidenceCount === 'number') {
    parts.push(`Evidence count: ${evidenceCount}.`);
  }
  if (period.afflictionAssessed === false) {
    parts.push('Affliction was not assessed; no affliction-based challenge is inferred.');
  }
  return parts.join(' ');
}

/**
 * Deterministic reason codes for a canonical C9 dasha period verdict.
 *
 * The reason is always selected from the recorded C9 context fields
 * (relevance, condition, expression analysis status, career-promise and
 * planet-level activation flags) — never inferred from the effect string
 * alone. Missing evidence stays missing: unresolved context, unusable
 * condition, and absent career promise each get their own code rather than
 * being collapsed into a negative verdict.
 */
export type CareerDashaPeriodReasonCode =
  | 'PERIOD_UNAVAILABLE'
  | 'NO_CAREER_PROMISE'
  | 'NOT_CAREER_RELEVANT'
  | 'CONDITION_UNRESOLVED'
  | 'QUALIFIED_ASPECT_SUPPORT'
  | 'CONDITION_CHALLENGES'
  | 'DIRECT_SUPPORT'
  | 'MIXED_DIRECTION'
  | 'RELEVANT_NO_EXPRESSION';

/**
 * Structured reason descriptor carried on the canonical period and projected
 * through the product/view-model layers. Enum fields stay as raw tokens so
 * localized renderers can translate them; `planet` stays a raw token as well.
 */
export interface CareerDashaPeriodReason {
  readonly code: CareerDashaPeriodReasonCode;
  readonly planet?: string;
  readonly relevance?: CareerPlanetRelevance;
  readonly condition?: CareerPlanetaryCondition;
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
  readonly activationEligibility?: CareerDashaActivationEligibility;
}

type DiagnosticLevelTrace = CareerDashaActivationDiagnosticTrace['levels'][number];

/**
 * Selects the deterministic reason for a C9 period verdict from the recorded
 * diagnostic trace level entry (the same C9 result fields that produced the
 * verdict). Returns undefined when no trace entry exists — callers must not
 * fabricate a reason.
 */
export function resolveCareerDashaPeriodReason(
  trace: DiagnosticLevelTrace | undefined
): CareerDashaPeriodReason | undefined {
  if (!trace) {
    return undefined;
  }

  const base = {
    planet: trace.planet,
    relevance: trace.relevance,
    condition: trace.condition,
    expressionAnalysisStatus: trace.expressionAnalysisStatus,
    activationEligibility: trace.activationEligibility
  } as const;

  if (trace.contextResolved === false || !trace.planet) {
    return Object.freeze({ code: 'PERIOD_UNAVAILABLE' as const });
  }
  // An assessed planet without career relevance is NOT_CAREER_RELEVANT
  // regardless of whether a natal career promise exists — relevance is the
  // primary gate, and this keeps it distinct from PERIOD_UNAVAILABLE.
  if (trace.isRelevant !== true) {
    return Object.freeze({ code: 'NOT_CAREER_RELEVANT' as const, ...base });
  }
  if (trace.hasCareerPromise === false) {
    return Object.freeze({ code: 'NO_CAREER_PROMISE' as const, ...base });
  }
  if (
    trace.condition === 'UNAVAILABLE' ||
    trace.condition === 'INSUFFICIENT_DATA'
  ) {
    return Object.freeze({ code: 'CONDITION_UNRESOLVED' as const, ...base });
  }
  if (trace.activationEligibility === 'CONDITIONAL_ASPECT') {
    return Object.freeze({ code: 'QUALIFIED_ASPECT_SUPPORT' as const, ...base });
  }
  if (trace.planetChallenges === true || trace.direction === 'CHALLENGE') {
    return Object.freeze({ code: 'CONDITION_CHALLENGES' as const, ...base });
  }
  if (trace.planetActivates === true || trace.direction === 'SUPPORT') {
    return Object.freeze({ code: 'DIRECT_SUPPORT' as const, ...base });
  }
  if (trace.direction === 'MIXED') {
    return Object.freeze({ code: 'MIXED_DIRECTION' as const, ...base });
  }
  return Object.freeze({ code: 'RELEVANT_NO_EXPRESSION' as const, ...base });
}

/**
 * English rendering of a resolved period reason. Localized renderers should
 * use the structured `CareerDashaPeriodReason` fields instead of this string.
 */
export function formatCareerDashaPeriodReason(
  reason: CareerDashaPeriodReason
): string {
  const planet = planetLabel(reason.planet);
  const relevance = reason.relevance ?? 'UNAVAILABLE';
  const condition = reason.condition ?? 'UNAVAILABLE';
  switch (reason.code) {
    case 'PERIOD_UNAVAILABLE':
      return 'No usable period context was resolved for this level; activation cannot be assessed.';
    case 'NO_CAREER_PROMISE':
      return `${planet} has ${relevance} career relevance and ${condition} condition, but no career promise is established in the natal structure, so this period cannot activate career.`;
    case 'NOT_CAREER_RELEVANT':
      return `${planet} is not established as career-relevant; its natal dignity and condition are facts about the planet and do not independently establish career activation.`;
    case 'CONDITION_UNRESOLVED':
      return `${planet} has ${relevance} career relevance, but its condition could not be assessed; missing condition evidence is not treated as negative evidence.`;
    case 'QUALIFIED_ASPECT_SUPPORT':
      return `${planet} has ${relevance} career relevance and ${condition} condition; expression analysis produced no career expression, so activation is supported through a qualified career-house aspect.`;
    case 'CONDITION_CHALLENGES':
      return `${planet} has ${relevance} career relevance but ${condition} condition, which challenges the career promise during this period.`;
    case 'DIRECT_SUPPORT':
      return `${planet} has ${relevance} career relevance and ${condition} condition supporting the established career promise.`;
    case 'MIXED_DIRECTION':
      return `${planet} has ${relevance} career relevance and ${condition} condition, producing mixed career signals during this period.`;
    case 'RELEVANT_NO_EXPRESSION':
      return `${planet} has ${relevance} career relevance and ${condition} condition, but no supported career expression was established.`;
  }
}
