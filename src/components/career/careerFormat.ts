/**
 * Career Presentation Formatters (P-UI-04)
 *
 * Pure presentation formatters. Does NOT mutate or calculate domain data.
 * Reconciles strictly over the canonical types from productAnalysisTypes.ts.
 */

import type {
  ProductConfidence,
  ProductDirection,
  ProductEvidenceRole,
  PromiseStrength,
  ActivationEffect,
  TransitEffect
} from '../../product/analysis/productAnalysisTypes';
import i18n from '../../i18n/i18n';
import {
  isPresentationSafeText,
  isLocaleAvailableNarrative
} from '../../product/analysis/careerInsightsViewModel';

/**
 * Three-outcome result of the narrative locale/safety gate:
 * - `available`: presentation-safe narrative rendered in the active locale.
 * - `locale-unavailable`: a real producer narrative exists but is not
 *   available in `language` (e.g. English-only prose under `hi`); callers
 *   render `fallbackText` and may preserve `sourceText` inside a
 *   technical/details area with an explicit language label.
 * - `absent`: nothing displayable was supplied (missing, empty, or carrying
 *   raw enum tokens); callers keep their existing generic fallback path.
 */
export type CareerNarrativeResolution =
  | { readonly kind: 'available'; readonly text: string }
  | { readonly kind: 'locale-unavailable'; readonly fallbackText: string; readonly sourceText: string }
  | { readonly kind: 'absent' };

/**
 * Locale/safety gate for producer narrative rendered outside the Insights
 * view model (Detailed Analysis sections). Mirrors the Insights `narrativeText`
 * policy: text is returned only when it is presentation-safe (no raw enum
 * tokens) and locale-available for the active UI language; otherwise the
 * caller shows localized fallback copy — never the raw producer string.
 */
export function resolveCareerNarrative(
  value: string | null | undefined,
  language: string
): CareerNarrativeResolution {
  if (!isPresentationSafeText(value)) return { kind: 'absent' };
  if (isLocaleAvailableNarrative(value, language)) {
    return { kind: 'available', text: value };
  }
  const baseLanguage = language.trim().toLowerCase().split(/[-_]/, 1)[0] || 'en';
  return {
    kind: 'locale-unavailable',
    fallbackText: i18n.t('career:presentation.narrativeNotAvailableInLanguage', { lng: baseLanguage }),
    sourceText: value
  };
}

/**
 * Display text for producer narrative: the narrative itself when available
 * in `language`, the localized not-available-in-language fallback when a
 * narrative exists but is not locale-available, and `undefined` only when no
 * displayable narrative was supplied — so absent and untranslated narrative
 * stay distinguishable to callers.
 */
export function careerNarrativeText(
  value: string | null | undefined,
  language: string
): string | undefined {
  const resolution = resolveCareerNarrative(value, language);
  if (resolution.kind === 'absent') return undefined;
  return resolution.kind === 'available' ? resolution.text : resolution.fallbackText;
}

/**
 * Original producer text for the locale-unavailable case only. Sections with
 * a technical/details area use this to preserve the source narrative with an
 * explicit language label; returns `undefined` for available or absent input.
 */
export function careerNarrativeOriginalText(
  value: string | null | undefined,
  language: string
): string | undefined {
  const resolution = resolveCareerNarrative(value, language);
  return resolution.kind === 'locale-unavailable' ? resolution.sourceText : undefined;
}

/**
 * Format free-form domain strength strings (e.g. 'STRONGLY_SUPPORTED', 'VERY_STRONG', 'UNAVAILABLE').
 * Normalizes snake_case into Title Case.
 * Partial/unavailable data: returns 'Unavailable', never 'Weak'.
 */
export function formatStrength(strength?: PromiseStrength | string): string {
  const key = strength?.trim().toUpperCase();
  if (!key || key === 'UNAVAILABLE') return i18n.t('enums:promiseStrength.UNAVAILABLE');
  if (key === 'STRONGLY_SUPPORTED') return i18n.t('enums:conclusionStatus.STRONGLY_SUPPORTED');
  if (key === 'VERY_STRONG') return i18n.t('enums:promiseStrength.VERY_STRONG');
  if (key === 'STRONG') return i18n.t('enums:promiseStrength.STRONG');
  if (key === 'MODERATE') return i18n.t('enums:promiseStrength.MODERATE');
  if (key === 'WEAK') return i18n.t('enums:promiseStrength.WEAK');
  if (key === 'VERY_WEAK') return i18n.t('enums:promiseStrength.VERY_WEAK');
  return i18n.t('enums:promiseStrength.UNAVAILABLE');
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
 * Format D10 relationship values:
 * 'CONFIRMS' | 'PARTIALLY_CONFIRMS' | 'MODIFIES' | 'CONFLICTS' | 'UNAVAILABLE'
 */
export function formatD10Relationship(rel?: string): string {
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
 * Format the `currentActivation` value that can reach
 * `ProductAnalysis.career.activation.dasha.currentActivation`.
 *
 * Vocabulary finding: two enum vocabularies can arrive at this boundary.
 * - The canonical pipeline emits the legacy C11 timing-status vocabulary
 *   ('ACTIVE' | 'PARTIALLY_ACTIVE' | 'INACTIVE' | 'LOW' | 'UNKNOWN') via
 *   `CareerConclusionData.currentActivation` (mapC11TimingStatusToActivation).
 * - The CW-01 hierarchy vocabulary ('STRONG' | 'MODERATE' | 'LOW' |
 *   'INSUFFICIENT_DATA') is retained on `CareerConclusionData` for
 *   compatibility and passes through the product mapper unchanged.
 * - `detail.timing.currentActivation` is an untyped free-form string and is
 *   preferred by the mapper when present, so arbitrary legacy prose can also
 *   reach this field; unrecognized non-empty values are returned verbatim.
 *
 * NOTE: this formatter is a raw label mapper — its verbatim fallback is not
 * a presentation boundary. UI callers must go through
 * `resolveCurrentActivationPresentation`, which never exposes that path.
 */
export function formatCurrentActivation(value?: string, language?: string): string {
  const t = (key: string) => i18n.t(key, { lng: language ?? i18n.language });
  const trimmed = value?.trim();
  switch (trimmed?.toUpperCase()) {
    case 'ACTIVE': return t('enums:currentActivation.ACTIVE');
    case 'PARTIALLY_ACTIVE': return t('enums:currentActivation.PARTIALLY_ACTIVE');
    case 'INACTIVE': return t('enums:currentActivation.INACTIVE');
    case 'LOW': return t('enums:currentActivation.LOW');
    case 'STRONG': return t('enums:promiseStrength.STRONG');
    case 'MODERATE': return t('enums:promiseStrength.MODERATE');
    case 'INSUFFICIENT_DATA': return t('enums:currentActivation.INSUFFICIENT_DATA');
    case 'UNKNOWN': return t('enums:transitEffect.UNKNOWN');
    case 'UNAVAILABLE':
    case undefined:
      return t('common:notAvailable');
    default:
      return trimmed || t('common:notAvailable');
  }
}

/**
 * Enum tokens `formatCurrentActivation` can localize. Any other non-empty
 * value is producer prose and must pass the narrative locale gate.
 */
const CURRENT_ACTIVATION_TOKENS: ReadonlySet<string> = new Set([
  'ACTIVE', 'PARTIALLY_ACTIVE', 'INACTIVE', 'LOW', 'STRONG', 'MODERATE',
  'INSUFFICIENT_DATA', 'UNKNOWN', 'UNAVAILABLE'
]);

/**
 * Single presentation boundary for `currentActivation`. Known enum tokens
 * (any casing, surrounding whitespace tolerated) resolve to their localized
 * label; every other non-empty value is treated as producer prose and routed
 * through the narrative safety/locale gate — so raw enum-like strings and
 * unsafe tokens can never reach the UI through this path. Returns `undefined`
 * when nothing displayable exists (missing, empty, or unsafe input).
 */
export function resolveCurrentActivationPresentation(
  value: string | null | undefined,
  language: string
): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (CURRENT_ACTIVATION_TOKENS.has(trimmed.toUpperCase())) {
    return formatCurrentActivation(trimmed, language);
  }
  return careerNarrativeText(trimmed, language);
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
      return 'bg-slate-800/60 border-slate-700/80 text-slate-300';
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
      return 'bg-slate-800/60 border-slate-700/80 text-slate-300';
  }
}

/**
 * Tailwind styling helper for D10 Relationship badges
 */
export function getD10RelationshipBadgeClass(rel?: string): string {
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
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400';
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
      return 'bg-slate-800/60 border-slate-700/80 text-slate-300';
  }
}
