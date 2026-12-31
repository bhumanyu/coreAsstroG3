/**
 * Wealth Presentation Formatters (P-UI-05)
 *
 * Pure presentation formatters. Does NOT mutate or calculate domain data.
 * Reconciles strictly over the canonical types from productAnalysisTypes.ts.
 */

import type {
  ProductConfidence,
  ProductDirection,
  ProductEvidenceRole,
  PromiseStrength,
  ConclusionStatus,
  ActivationEffect,
  TransitEffect
} from '../../product/analysis/productAnalysisTypes';
import i18n from '../../i18n/i18n';

/**
 * Format free-form domain strength strings (e.g. 'STRONGLY_SUPPORTED', 'VERY_STRONG', 'UNAVAILABLE').
 * Normalizes snake_case into Title Case.
 * Partial/unavailable data: returns 'Unavailable', never 'Weak'.
 */
export function formatStrength(strength?: PromiseStrength | string): string {
  const key = strength?.trim().toUpperCase();
  if (!key || key === 'UNAVAILABLE') return i18n.t('enums:promiseStrength.UNAVAILABLE');
  if (key === 'VERY_STRONG') return i18n.t('enums:promiseStrength.VERY_STRONG');
  if (key === 'STRONG') return i18n.t('enums:promiseStrength.STRONG');
  if (key === 'MODERATE') return i18n.t('enums:promiseStrength.MODERATE');
  if (key === 'WEAK') return i18n.t('enums:promiseStrength.WEAK');
  if (key === 'VERY_WEAK') return i18n.t('enums:promiseStrength.VERY_WEAK');
  return i18n.t('enums:promiseStrength.UNAVAILABLE');
}

/**
 * Format ConclusionStatus over canonical literals:
 * 'STRONGLY_SUPPORTED' | 'SUPPORTED' | 'MIXED' | 'CHALLENGED' | 'UNAVAILABLE'
 */
export function formatConclusionStatus(status?: ConclusionStatus | string): string {
  if (!status || status.toUpperCase() === 'UNAVAILABLE') return i18n.t('enums:conclusionStatus.UNAVAILABLE');
  switch (status) {
    case 'STRONGLY_SUPPORTED': return i18n.t('enums:conclusionStatus.STRONGLY_SUPPORTED');
    case 'SUPPORTED': return i18n.t('enums:conclusionStatus.SUPPORTED');
    case 'MIXED': return i18n.t('enums:conclusionStatus.MIXED');
    case 'CHALLENGED': return i18n.t('enums:conclusionStatus.CHALLENGED');
    default: return i18n.t('enums:conclusionStatus.UNAVAILABLE');
  }
}

/**
 * Format ProductConfidence over REAL literals:
 * 'LOW' | 'MEDIUM' | 'HIGH' | 'UNAVAILABLE'
 */
export function formatConfidence(confidence?: ProductConfidence | string): string {
  if (!confidence || confidence.toUpperCase() === 'UNAVAILABLE') return i18n.t('common:notAvailable');
  switch (confidence) {
    case 'HIGH': return i18n.t('enums:productConfidence.HIGH');
    case 'MEDIUM': return i18n.t('enums:productConfidence.MEDIUM');
    case 'LOW': return i18n.t('enums:productConfidence.LOW');
    default: return i18n.t('common:notAvailable');
  }
}

/**
 * Format ProductDirection over REAL literals:
 * 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' | 'MIXED'
 */
export function formatDirection(direction?: ProductDirection | string): string {
  switch (direction?.trim().toUpperCase()) {
    case 'SUPPORT': return i18n.t('enums:productDirection.SUPPORT');
    case 'CHALLENGE': return i18n.t('enums:productDirection.CHALLENGE');
    case 'NEUTRAL': return i18n.t('enums:productDirection.NEUTRAL');
    case 'MIXED': return i18n.t('enums:productDirection.MIXED');
    default: return i18n.t('common:notAvailable');
  }
}

/**
 * Format ProductEvidenceRole over REAL seven roles:
 * 'PRIMARY' | 'SUPPORTING' | 'CHALLENGING' | 'MODIFIER' | 'REFINEMENT' | 'CONFLICTING' | 'NEUTRAL'
 */
export function formatEvidenceRole(role?: ProductEvidenceRole | string): string {
  if (!role || role.toUpperCase() === 'UNAVAILABLE') return i18n.t('common:notAvailable');
  switch (role) {
    case 'PRIMARY': return i18n.t('enums:productEvidenceRole.PRIMARY');
    case 'SUPPORTING': return i18n.t('enums:productEvidenceRole.SUPPORTING');
    case 'CHALLENGING': return i18n.t('enums:productEvidenceRole.CHALLENGING');
    case 'MODIFIER': return i18n.t('enums:productEvidenceRole.MODIFIER');
    case 'REFINEMENT': return i18n.t('enums:productEvidenceRole.REFINEMENT');
    case 'CONFLICTING': return i18n.t('enums:productEvidenceRole.CONFLICTING');
    case 'NEUTRAL': return i18n.t('enums:productEvidenceRole.NEUTRAL');
    default: return i18n.t('enums:productEvidenceRole.UNAVAILABLE');
  }
}

/**
 * Format D2 relationship values:
 * 'CONFIRMS' | 'PARTIALLY_CONFIRMS' | 'MODIFIES' | 'CONFLICTS' | 'UNAVAILABLE'
 */
export function formatD2Relationship(rel?: string): string {
  if (!rel || rel.toUpperCase() === 'UNAVAILABLE') return i18n.t('enums:divisionalRelationship.UNAVAILABLE');
  switch (rel) {
    case 'CONFIRMS': return i18n.t('enums:divisionalRelationship.CONFIRMS');
    case 'PARTIALLY_CONFIRMS': return i18n.t('enums:divisionalRelationship.PARTIALLY_CONFIRMS');
    case 'MODIFIES': return i18n.t('enums:divisionalRelationship.MODIFIES');
    case 'CONFLICTS': return i18n.t('enums:divisionalRelationship.CONFLICTS');
    default: return i18n.t('enums:divisionalRelationship.UNAVAILABLE');
  }
}

/**
 * Format ActivationEffect values:
 * 'ACTIVATES' | 'CHALLENGES' | 'SUPPORTS' | 'NEUTRAL' | 'AMPLIFIES' | 'OBSTRUCTS' | 'UNAVAILABLE'
 */
export function formatActivationEffect(effect?: ActivationEffect | string): string {
  if (!effect || effect.toUpperCase() === 'UNAVAILABLE') return i18n.t('enums:activationEffect.UNAVAILABLE');
  switch (effect) {
    case 'ACTIVATES': return i18n.t('enums:activationEffect.ACTIVATES');
    case 'CHALLENGES': return i18n.t('enums:activationEffect.CHALLENGES');
    case 'SUPPORTS': return i18n.t('enums:activationEffect.SUPPORTS');
    case 'NEUTRAL': return i18n.t('enums:activationEffect.NEUTRAL');
    case 'AMPLIFIES': return i18n.t('enums:activationEffect.AMPLIFIES');
    case 'OBSTRUCTS': return i18n.t('enums:activationEffect.OBSTRUCTS');
    default: return i18n.t('enums:activationEffect.UNAVAILABLE');
  }
}

/**
 * Format TransitEffect values:
 * 'TRIGGER' | 'MODIFIER' | 'CHALLENGE' | 'NO_MATERIAL_TRIGGER' | 'UNKNOWN' | 'INSUFFICIENT_DATA' | 'UNAVAILABLE'
 */
export function formatTransitEffect(effect?: TransitEffect | string): string {
  if (!effect || effect.toUpperCase() === 'UNAVAILABLE') return i18n.t('enums:transitEffect.UNAVAILABLE');
  switch (effect) {
    case 'TRIGGER': return i18n.t('enums:transitEffect.TRIGGER');
    case 'MODIFIER': return i18n.t('enums:transitEffect.MODIFIER');
    case 'CHALLENGE': return i18n.t('enums:transitEffect.CHALLENGE');
    case 'NO_MATERIAL_TRIGGER': return i18n.t('enums:transitEffect.NO_MATERIAL_TRIGGER');
    case 'UNKNOWN': return i18n.t('enums:transitEffect.UNKNOWN');
    case 'INSUFFICIENT_DATA': return i18n.t('enums:transitEffect.INSUFFICIENT_DATA');
    default: return i18n.t('enums:transitEffect.UNAVAILABLE');
  }
}

/**
 * Format qualification severity: 'LOW' | 'MEDIUM' | 'HIGH'
 */
export function formatSeverity(severity?: 'LOW' | 'MEDIUM' | 'HIGH' | string): string {
  if (!severity || severity.toUpperCase() === 'UNAVAILABLE') return i18n.t('common:notAvailable');
  switch (severity) {
    case 'HIGH': return i18n.t('enums:qualificationSeverity.HIGH');
    case 'MEDIUM': return i18n.t('enums:qualificationSeverity.MEDIUM');
    case 'LOW': return i18n.t('enums:qualificationSeverity.LOW');
    default: return i18n.t('common:notAvailable');
  }
}

/** Descriptive propensity labels only; never a financial risk grade. */
export function formatSpeculativeRiskLevel(level?: string): string {
  switch ((level ?? '').toUpperCase()) {
    case 'VERY_STRONG': return i18n.t('enums:promiseStrength.VERY_STRONG');
    case 'STRONG': return i18n.t('enums:promiseStrength.STRONG');
    case 'MODERATE': return i18n.t('enums:promiseStrength.MODERATE');
    case 'MIXED': return i18n.t('enums:conclusionStatus.MIXED');
    case 'CHALLENGED': return i18n.t('enums:conclusionStatus.CHALLENGED');
    default: return i18n.t('enums:careerAxisStatus.INSUFFICIENT');
  }
}

/**
 * Tailwind styling helper for ConclusionStatus badges
 */
export function getConclusionStatusBadgeClass(status?: ConclusionStatus | string): string {
  switch (status) {
    case 'STRONGLY_SUPPORTED':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'SUPPORTED':
      return 'bg-teal-950/60 border-teal-800/80 text-teal-300';
    case 'MIXED':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    case 'CHALLENGED':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400 light:bg-slate-100 light:border-slate-200 light:text-slate-500';
  }
}

/**
 * Tailwind styling helper for PromiseStrength badges
 */
export function getPromiseStrengthBadgeClass(strength?: PromiseStrength | string): string {
  const upper = strength?.toUpperCase();
  if (upper === 'VERY_STRONG' || upper === 'STRONG') {
    return 'bg-indigo-950/60 border-indigo-800/80 text-indigo-300';
  }
  if (upper === 'MODERATE') {
    return 'bg-blue-950/60 border-blue-800/80 text-blue-300';
  }
  if (upper === 'WEAK' || upper === 'VERY_WEAK') {
    return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
  }
  return 'bg-slate-800/60 border-slate-700/80 text-slate-300 light:bg-slate-100 light:border-slate-200 light:text-slate-700';
}

/**
 * Tailwind styling helper for Direction badges
 */
export function getDirectionBadgeClass(direction?: ProductDirection | string): string {
  switch (direction) {
    case 'SUPPORT':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'CHALLENGE':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    case 'MIXED':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-300 light:bg-slate-100 light:border-slate-200 light:text-slate-700';
  }
}

/**
 * Tailwind styling helper for Severity badges
 */
export function getSeverityBadgeClass(severity?: 'LOW' | 'MEDIUM' | 'HIGH' | string): string {
  switch (severity) {
    case 'HIGH':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    case 'MEDIUM':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    case 'LOW':
      return 'bg-blue-950/60 border-blue-800/80 text-blue-300';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-300 light:bg-slate-100 light:border-slate-200 light:text-slate-700';
  }
}

/**
 * Tailwind styling helper for D2 Relationship badges
 */
export function getD2RelationshipBadgeClass(rel?: string): string {
  switch (rel) {
    case 'CONFIRMS':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'PARTIALLY_CONFIRMS':
      return 'bg-teal-950/60 border-teal-800/80 text-teal-300';
    case 'MODIFIES':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    case 'CONFLICTS':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400 light:bg-slate-100 light:border-slate-200 light:text-slate-500';
  }
}

/**
 * Tailwind styling helper for Evidence Role badges
 */
export function getEvidenceRoleBadgeClass(role?: ProductEvidenceRole | string): string {
  switch (role) {
    case 'PRIMARY':
      return 'bg-purple-950/60 border-purple-800/80 text-purple-300';
    case 'SUPPORTING':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'CHALLENGING':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    case 'MODIFIER':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    case 'REFINEMENT':
      return 'bg-cyan-950/60 border-cyan-800/80 text-cyan-300';
    case 'CONFLICTING':
      return 'bg-orange-950/60 border-orange-800/80 text-orange-300';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-300 light:bg-slate-100 light:border-slate-200 light:text-slate-700';
  }
}

/**
 * Tailwind styling helper for Speculative Risk badges
 */
/** Neutral styling for chart propensity states; colors must not imply financial risk. */
export function getSpeculativeRiskBadgeClass(_status?: string): string {
  return 'bg-slate-800/60 border-slate-700/80 text-slate-300 light:bg-slate-100 light:border-slate-200 light:text-slate-700';
}

export type WealthJourneyState = 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE';

/** Completeness only: a challenging or mixed assessed finding is still available. */
export function journeyStateForStatus(status?: string): WealthJourneyState {
  switch (status) {
    case 'PARTIAL': case 'CONDITIONAL': case 'CONDITIONALLY_SUPPORTED':
    case 'PARTIALLY_CONFIRMS': return 'PARTIAL';
    case 'AVAILABLE': case 'STRONGLY_SUPPORTED': case 'SUPPORTED': case 'STRONG':
    case 'VERY_STRONG': case 'MODERATE': case 'WEAK': case 'VERY_WEAK':
    case 'MIXED': case 'CHALLENGED': case 'LOW': case 'MEDIUM': case 'HIGH':
    case 'CONFIRMS': case 'MODIFIES': case 'CONFLICTS': return 'AVAILABLE';
    default: return 'UNAVAILABLE';
  }
}
export function combineJourneyStates(states: readonly WealthJourneyState[]): WealthJourneyState {
  if (!states.length || states.every(state => state === 'UNAVAILABLE')) return 'UNAVAILABLE';
  return states.every(state => state === 'AVAILABLE') ? 'AVAILABLE' : 'PARTIAL';
}

/** Conservative script gate: unlike Career, mixed Latin/Devanagari prose is withheld. */
export function wealthNarrativeText(value: string | null | undefined, language: string): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  if (/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/.test(value) ||
      /^(?:[A-Z][A-Z0-9]*|[A-Z0-9]+(?:[-:][A-Z0-9]+)+)$/.test(value.trim())) return undefined;
  // Reject embedded technical identifiers, including namespaced keys, rule IDs
  // and standalone canonical enum tokens, without rejecting ordinary D1/D2 prose.
  if (/\b(?:AVAILABLE|UNAVAILABLE|INSUFFICIENT_DATA|PARTIAL|CONDITIONAL|BLOCKED|CHALLENGED|MIXED|SUPPORTED|TRIGGER|MODIFIER|UNKNOWN)\b/.test(value) ||
      /\b(?:ruleId|evidenceId|candidateId|sourceId|[a-z][a-z0-9_-]*:[a-z][a-z0-9_.-]+)\b/i.test(value) ||
      /\b(?:ev|rule|evidence|candidate|occurrence|mechanism|root|semantic)[_-][a-z0-9_-]+\b/i.test(value)) return undefined;
  const locale = language.trim().toLowerCase().split(/[-_]/, 1)[0];
  const hasLatin = /\p{Script=Latin}/u.test(value);
  const hasDevanagari = /[\u0900-\u097f]/.test(value);
  if (hasLatin && hasDevanagari) return undefined;
  if (locale === 'en' && !hasDevanagari || locale === 'hi' && hasDevanagari) return value;
  return undefined;
}

/** Distinguish absent prose from supplied prose withheld at the presentation boundary. */
export function wealthNarrativeFallback(value: string | null | undefined): string {
  return value?.trim() ? 'presentation.narrativeUnavailable' : 'dimension.statementUnavailable';
}

/** Availability qualifies missing copy; it never upgrades the independent effect. */
export function wealthTransitMissingKey(transit: { readonly status: string; readonly effect: string }): string {
  switch (transit.status) {
    case 'UNAVAILABLE': return 'ui.transit.unavailable';
    case 'PARTIAL': return 'ui.transit.missing.partial';
    case 'CONDITIONAL': return 'ui.transit.missing.conditional';
    case 'AVAILABLE':
      switch (transit.effect) {
        case 'TRIGGER': return 'ui.transit.missing.trigger';
        case 'MODIFIER': return 'ui.transit.missing.modifier';
        case 'CHALLENGE': return 'ui.transit.missing.challenge';
        case 'NO_MATERIAL_TRIGGER': return 'ui.transit.missing.noMaterial';
        case 'INSUFFICIENT_DATA': return 'ui.transit.missing.insufficient';
        case 'UNAVAILABLE': return 'ui.transit.missing.effectUnavailable';
        default: return 'ui.transit.missing.unknown';
      }
    default: return 'ui.transit.missing.generic';
  }
}
