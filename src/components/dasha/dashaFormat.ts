/**
 * Dasha Presentation Formatters (P-UI-07)
 *
 * Pure presentation formatters. Does NOT mutate or calculate domain data.
 * Reconciles strictly over the canonical types from productAnalysisTypes.ts.
 */

import type {
  ProductAvailability,
  ProductDirection,
  ProductEvidenceRole,
  ProductDashaPeriod,
  TransitEffect
} from '../../product/analysis/productAnalysisTypes';
import i18n from '../../i18n/i18n';
import { enumLabel } from '../../i18n/enumLabels';

/**
 * Format ProductAvailability over all 4 canonical literals:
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
    default: return i18n.t('common:notAvailable');
  }
}

/**
 * Format ProductEvidenceRole over REAL 7 roles:
 * 'PRIMARY' | 'SUPPORTING' | 'CHALLENGING' | 'MODIFIER' | 'REFINEMENT' | 'CONFLICTING' | 'NEUTRAL'
 */
export function formatRole(role?: ProductEvidenceRole | string): string {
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
 * Format ProductDashaPeriod level: 'MD' | 'AD' | 'PD'
 */
export function formatDashaLevel(level?: ProductDashaPeriod['level'] | string): string {
  if (!level) return i18n.t('common:notAvailable');
  switch (level) {
    case 'MD': return i18n.t('enums:dashaLevel.MD');
    case 'AD': return i18n.t('enums:dashaLevel.AD');
    case 'PD': return i18n.t('enums:dashaLevel.PD');
    default: return i18n.t('common:notAvailable');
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

/**
 * CSS badge class for ProductAvailability
 */
export function getAvailabilityBadgeClass(availability?: ProductAvailability | string): string {
  switch (availability) {
    case 'AVAILABLE':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'PARTIAL':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    case 'CONDITIONAL':
      return 'bg-blue-950/60 border-blue-800/80 text-blue-300';
    case 'UNAVAILABLE':
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400';
  }
}

/**
 * CSS badge class for ProductDirection
 */
export function getDirectionBadgeClass(direction?: ProductDirection | string): string {
  switch (direction) {
    case 'SUPPORT':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'CHALLENGE':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    case 'MIXED':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    case 'NEUTRAL':
      return 'bg-slate-800/60 border-slate-700/80 text-slate-300';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400';
  }
}

/**
 * CSS badge class for ProductEvidenceRole
 */
export function getRoleBadgeClass(role?: ProductEvidenceRole | string): string {
  switch (role) {
    case 'PRIMARY':
      return 'bg-indigo-950/60 border-indigo-800/80 text-indigo-300';
    case 'SUPPORTING':
      return 'bg-emerald-950/60 border-emerald-800/80 text-emerald-300';
    case 'CHALLENGING':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    case 'MODIFIER':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    case 'REFINEMENT':
      return 'bg-sky-950/60 border-sky-800/80 text-sky-300';
    case 'CONFLICTING':
      return 'bg-purple-950/60 border-purple-800/80 text-purple-300';
    case 'NEUTRAL':
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400';
  }
}

/**
 * CSS badge class for Severity
 */
export function getSeverityBadgeClass(severity?: 'LOW' | 'MEDIUM' | 'HIGH' | string): string {
  switch (severity) {
    case 'HIGH':
      return 'bg-rose-950/60 border-rose-800/80 text-rose-300';
    case 'MEDIUM':
      return 'bg-amber-950/60 border-amber-800/80 text-amber-300';
    case 'LOW':
      return 'bg-slate-800/60 border-slate-700/80 text-slate-300';
    default:
      return 'bg-slate-800/60 border-slate-700/80 text-slate-400';
  }
}

/** Display the supplied calendar date in UTC; never infer a date from the clock. */
export function formatDashaDate(value?: string | null): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)) return i18n.t('common:notAvailable');
  const day = value.slice(0, 10);
  const calendar = new Date(day + 'T00:00:00Z');
  const date = new Date(value);
  if (!Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0, 10) !== day || !Number.isFinite(date.getTime())) return i18n.t('common:notAvailable');
  return new Intl.DateTimeFormat(i18n.resolvedLanguage || 'en', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }).format(date);
}

/** Effects are open strings on the product contract; only translated values are displayed. */
export function formatDashaEffect(effect?: string): string {
  if (!effect || !/^[A-Z_]+$/.test(effect)) return i18n.t('common:notAvailable');
  const label = enumLabel(key => i18n.t(`enums:${key}`), 'activationEffect', effect);
  return label === effect ? formatDirection(effect) : label;
}
