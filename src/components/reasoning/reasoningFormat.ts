/**
 * Reasoning Presentation Formatters (P-UI-06)
 *
 * Pure presentation formatters. Does NOT mutate or calculate domain data.
 * Reconciles strictly over the canonical types from productAnalysisTypes.ts.
 */

import type {
  ProductConfidence,
  ProductDirection,
  ProductEvidenceRole,
  ProductAvailability,
  PromiseStrength,
  ConclusionStatus,
  ActivationEffect,
  TransitEffect
} from '../../product/analysis/productAnalysisTypes';
import i18n from '../../i18n/i18n';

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
  if (!confidence || confidence.toUpperCase() === 'UNAVAILABLE') return i18n.t('enums:productConfidence.UNAVAILABLE');
  switch (confidence) {
    case 'HIGH': return i18n.t('enums:productConfidence.HIGH');
    case 'MEDIUM': return i18n.t('enums:productConfidence.MEDIUM');
    case 'LOW': return i18n.t('enums:productConfidence.LOW');
    default: return i18n.t('enums:productConfidence.UNAVAILABLE');
  }
}

/**
 * Format ProductAvailability over REAL literals:
 * 'AVAILABLE' | 'UNAVAILABLE' | 'CONDITIONAL' | 'PARTIAL'
 */
export function formatAvailability(availability?: ProductAvailability | string): string {
  if (!availability || availability.toUpperCase() === 'UNAVAILABLE') return i18n.t('enums:dashaAvailability.UNAVAILABLE');
  switch (availability) {
    case 'AVAILABLE': return i18n.t('enums:dashaAvailability.AVAILABLE');
    case 'PARTIAL': return i18n.t('enums:dashaAvailability.PARTIAL');
    case 'CONDITIONAL': return i18n.t('enums:dashaAvailability.CONDITIONAL');
    default: return i18n.t('enums:dashaAvailability.UNAVAILABLE');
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
    default: return i18n.t('enums:productDirection.UNAVAILABLE');
  }
}

/**
 * Format ProductEvidenceRole over REAL seven roles:
 * 'PRIMARY' | 'SUPPORTING' | 'CHALLENGING' | 'MODIFIER' | 'REFINEMENT' | 'CONFLICTING' | 'NEUTRAL'
 */
export function formatEvidenceRole(role?: ProductEvidenceRole | string): string {
  if (!role || role.toUpperCase() === 'UNAVAILABLE') return i18n.t('enums:productEvidenceRole.UNAVAILABLE');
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
 * Format PromiseStrength over domain literals:
 * 'VERY_STRONG' | 'STRONG' | 'MODERATE' | 'WEAK' | 'VERY_WEAK' | 'UNAVAILABLE'
 */
export function formatPromiseStrength(strength?: PromiseStrength | string): string {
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
 * Format Varga relationship values:
 * 'CONFIRMS' | 'PARTIALLY_CONFIRMS' | 'MODIFIES' | 'CONFLICTS' | 'UNAVAILABLE'
 */
export function formatVargaRelationship(rel?: string): string {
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
    case 'NEUTRAL': return i18n.t('enums:productDirection.NEUTRAL');
    case 'AMPLIFIES': return i18n.t('enums:activationEffect.STRONGLY_SUPPORTS');
    case 'OBSTRUCTS': return i18n.t('enums:activationEffect.CONTRADICTS');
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
  if (!severity || severity.toUpperCase() === 'UNAVAILABLE') return i18n.t('enums:productConfidence.UNAVAILABLE');
  switch (severity) {
    case 'HIGH': return i18n.t('enums:qualificationSeverity.HIGH');
    case 'MEDIUM': return i18n.t('enums:qualificationSeverity.MEDIUM');
    case 'LOW': return i18n.t('enums:qualificationSeverity.LOW');
    default: return i18n.t('enums:productConfidence.UNAVAILABLE');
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
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400';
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
  return 'bg-slate-800/60 border-slate-700/80 text-slate-300';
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

/**
 * Tailwind styling helper for Varga Relationship badges
 */
export function getVargaRelationshipBadgeClass(rel?: string): string {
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
 * Tailwind styling helper for ProductAvailability badges
 */
export function getAvailabilityBadgeClass(availability?: ProductAvailability | string): string {
  switch (availability) {
    case 'AVAILABLE':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'PARTIAL':
      return 'bg-teal-950/60 border-teal-800/80 text-teal-300';
    case 'CONDITIONAL':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400';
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
