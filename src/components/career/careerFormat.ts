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

/**
 * Format free-form domain strength strings (e.g. 'STRONGLY_SUPPORTED', 'VERY_STRONG', 'UNAVAILABLE').
 * Normalizes snake_case into Title Case.
 * Partial/unavailable data: returns 'Unavailable', never 'Weak'.
 */
export function formatStrength(strength?: PromiseStrength | string): string {
  if (!strength || strength.toUpperCase() === 'UNAVAILABLE') {
    return 'Unavailable';
  }
  return strength
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Format ProductConfidence over REAL literals:
 * 'LOW' | 'MEDIUM' | 'HIGH' | 'UNAVAILABLE'
 */
export function formatConfidence(confidence?: ProductConfidence | string): string {
  if (!confidence || confidence.toUpperCase() === 'UNAVAILABLE') {
    return 'Unavailable';
  }
  switch (confidence) {
    case 'HIGH':
      return 'High Confidence';
    case 'MEDIUM':
      return 'Medium Confidence';
    case 'LOW':
      return 'Low Confidence';
    default:
      return 'Unavailable';
  }
}

/**
 * Format ProductDirection over REAL literals:
 * 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' | 'MIXED'
 */
export function formatDirection(direction?: ProductDirection | string): string {
  switch (direction?.trim().toUpperCase()) {
    case 'SUPPORT':
      return 'Supporting';
    case 'CHALLENGE':
      return 'Challenging';
    case 'NEUTRAL':
      return 'Neutral';
    case 'MIXED':
      return 'Mixed';
    case 'UNAVAILABLE':
      return 'Unavailable';
    default:
      return 'Unavailable';
  }
}

/**
 * Format ProductEvidenceRole over REAL seven roles:
 * 'PRIMARY' | 'SUPPORTING' | 'CHALLENGING' | 'MODIFIER' | 'REFINEMENT' | 'CONFLICTING' | 'NEUTRAL'
 */
export function formatEvidenceRole(role?: ProductEvidenceRole | string): string {
  if (!role || role.toUpperCase() === 'UNAVAILABLE') {
    return 'Unavailable';
  }
  switch (role) {
    case 'PRIMARY':
      return 'Primary Driver';
    case 'SUPPORTING':
      return 'Supporting';
    case 'CHALLENGING':
      return 'Challenging';
    case 'MODIFIER':
      return 'Modifier';
    case 'REFINEMENT':
      return 'Refinement';
    case 'CONFLICTING':
      return 'Conflicting';
    case 'NEUTRAL':
      return 'Contextual';
    default:
      return 'Unavailable';
  }
}

/**
 * Format D10 relationship values:
 * 'CONFIRMS' | 'PARTIALLY_CONFIRMS' | 'MODIFIES' | 'CONFLICTS' | 'UNAVAILABLE'
 */
export function formatD10Relationship(rel?: string): string {
  if (!rel || rel.toUpperCase() === 'UNAVAILABLE') {
    return 'Unavailable';
  }
  switch (rel) {
    case 'CONFIRMS':
      return 'Confirms';
    case 'PARTIALLY_CONFIRMS':
      return 'Partially Confirms';
    case 'MODIFIES':
      return 'Modifies';
    case 'CONFLICTS':
      return 'Conflicts';
    default:
      return 'Unavailable';
  }
}

/**
 * Format ActivationEffect values:
 * 'ACTIVATES' | 'CHALLENGES' | 'SUPPORTS' | 'NEUTRAL' | 'AMPLIFIES' | 'OBSTRUCTS' | 'UNAVAILABLE'
 */
export function formatActivationEffect(effect?: ActivationEffect | string): string {
  if (!effect || effect.toUpperCase() === 'UNAVAILABLE') {
    return 'Unavailable';
  }
  switch (effect) {
    case 'ACTIVATES':
      return 'Activates';
    case 'CHALLENGES':
      return 'Challenges';
    case 'SUPPORTS':
      return 'Supports';
    case 'NEUTRAL':
      return 'Neutral';
    case 'AMPLIFIES':
      return 'Amplifies';
    case 'OBSTRUCTS':
      return 'Obstructs';
    default:
      return 'Unavailable';
  }
}

/**
 * Format TransitEffect values:
 * 'TRIGGER' | 'MODIFIER' | 'CHALLENGE' | 'NO_MATERIAL_TRIGGER' | 'UNKNOWN' | 'INSUFFICIENT_DATA' | 'UNAVAILABLE'
 */
export function formatTransitEffect(effect?: TransitEffect | string): string {
  if (!effect || effect.toUpperCase() === 'UNAVAILABLE') {
    return 'Unavailable';
  }
  switch (effect) {
    case 'TRIGGER':
      return 'Trigger';
    case 'MODIFIER':
      return 'Modifier';
    case 'CHALLENGE':
      return 'Challenge';
    case 'NO_MATERIAL_TRIGGER':
      return 'No Material Trigger';
    case 'UNKNOWN':
      return 'Unknown';
    case 'INSUFFICIENT_DATA':
      return 'Insufficient Data';
    default:
      return 'Unavailable';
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
 */
export function formatCurrentActivation(value?: string): string {
  const trimmed = value?.trim();
  switch (trimmed?.toUpperCase()) {
    case 'ACTIVE':
      return 'Active';
    case 'PARTIALLY_ACTIVE':
      return 'Partially active';
    case 'INACTIVE':
      return 'Inactive';
    case 'STRONG':
      return 'Strong';
    case 'MODERATE':
      return 'Moderate';
    case 'LOW':
      return 'Low';
    case 'INSUFFICIENT_DATA':
      return 'Insufficient data';
    case 'UNKNOWN':
      return 'Unknown';
    case 'UNAVAILABLE':
    case undefined:
      return 'Unavailable';
    default:
      return trimmed || 'Unavailable';
  }
}

/**
 * Format qualification severity: 'LOW' | 'MEDIUM' | 'HIGH'
 */
export function formatSeverity(severity?: 'LOW' | 'MEDIUM' | 'HIGH' | string): string {
  if (!severity || severity.toUpperCase() === 'UNAVAILABLE') {
    return 'Unavailable';
  }
  switch (severity) {
    case 'HIGH':
      return 'High Severity';
    case 'MEDIUM':
      return 'Moderate';
    case 'LOW':
      return 'Low Impact';
    default:
      return 'Unavailable';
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
