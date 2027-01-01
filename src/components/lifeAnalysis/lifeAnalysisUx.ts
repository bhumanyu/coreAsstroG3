import i18n from '../../i18n/i18n';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
/**
 * Presentation-only UX helpers for Life Domain Analysis.
 * Strictly presentational formatting and color badge class mappings.
 * Contains NO astrology calculations or domain synthesis logic.
 */

/** Known presentation tokens are independent of translation availability. */
export const LIFE_ANALYSIS_KNOWN_VALUES: ReadonlySet<string> = new Set(
  'READY COMPLETE PARTIAL INSUFFICIENT_DATA UNAVAILABLE UNKNOWN STRONGLY_SUPPORTED SUPPORTED CONDITIONALLY_SUPPORTED MIXED CHALLENGED LIMITED STRONG VERY_STRONG MODERATE MEDIUM HIGH VERY_HIGH LOW VERY_LOW WEAK VERY_WEAK SUPPORT CHALLENGE NEUTRAL CONDITIONAL AVAILABLE CONFIRMS PARTIALLY_CONFIRMS MODIFIES CONFLICTS ACTIVATES PARTIALLY_ACTIVATES DOES_NOT_ACTIVATE TRIGGER MODIFIER NO_MATERIAL_TRIGGER PRIMARY SECONDARY CONFIRMATION TIMING SUPPORTING CHALLENGING CONFLICTING DASHA TRANSIT MD AD PD MAHADASHA ANTARDASHA PRATYANTARDASHA DOMAIN_VS_TIMING LEADERSHIP INDEPENDENT_ENTERPRISE VALID INVALID BLOCKED FULL NONE ERROR LOADING UNDETERMINED'.split(' ')
);

export function formatEnum(value: string | undefined | null, language = i18n.language, knownValues: ReadonlySet<string> = LIFE_ANALYSIS_KNOWN_VALUES): string {
  const copy = resolveUserFacingCopy(language);
  if (value == null || value.trim() === '') return copy.notAvailable;
  const code = value.trim();
  const base = language.trim().toLowerCase().split(/[-_]/)[0];
  const t = (key: string) => i18n.t('reports:lifeAnalysis.presentation.' + key, { lng: language });
  if (!knownValues.has(code)) return t('unknownValue');
  const key = 'lifeAnalysis.presentation.labels.' + code;
  const localized = i18n.getResource(base, 'reports', key);
  return typeof localized === 'string' && localized.trim() ? localized : t('translationMissing');
}

/**
 * Classifies an astrological effect / status string into a high-level tone.
 */
export function getEffectTone(
  effect: string | undefined | null
): 'positive' | 'warning' | 'negative' | 'neutral' {
  if (!effect) return 'neutral';
  const normalized = effect.toUpperCase();

  switch (normalized) {
    case 'STRONGLY_SUPPORTED':
    case 'SUPPORTED':
    case 'SUPPORT':
    case 'TRIGGER':
    case 'CONFIRMS':
    case 'CONFIRMED':
    case 'VERY_HIGH':
    case 'HIGH':
    case 'VERY_STRONG':
    case 'STRONG':
    case 'COMPLETE':
      return 'positive';

    case 'MIXED':
    case 'MODIFIES':
    case 'MODIFIER':
    case 'MODERATE':
    case 'PARTIAL':
      return 'warning';

    case 'CHALLENGED':
    case 'CHALLENGE':
    case 'CONFLICTS':
    case 'CONFLICTING':
    case 'LIMITED':
    case 'WEAK':
    case 'LOW':
    case 'VERY_LOW':
      return 'negative';

    default:
      return 'neutral';
  }
}

/**
 * Returns Tailwind badge classes for timing and directional effects (SUPPORT, CHALLENGE, etc.).
 */
export function getEffectBadgeClass(effect: string | undefined | null): string {
  const tone = getEffectTone(effect);
  switch (tone) {
    case 'positive':
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'negative':
      return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    case 'warning':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    case 'neutral':
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}

/**
 * Returns Tailwind badge classes for overall/domain synthesis status.
 */
export function getStatusBadgeClass(status: string | undefined | null): string {
  if (!status) return 'bg-slate-800 text-slate-300 border-slate-700';
  const normalized = status.toUpperCase();

  switch (normalized) {
    case 'STRONGLY_SUPPORTED':
      return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
    case 'SUPPORTED':
      return 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30';
    case 'MIXED':
      return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
    case 'CHALLENGED':
    case 'LIMITED':
      return 'bg-rose-500/10 text-rose-300 border-rose-500/30';
    default:
      return 'bg-slate-800 text-slate-300 border-slate-700';
  }
}

/**
 * Returns Tailwind badge classes for divisional varga validation relationships (CONFIRMS, MODIFIES, CONFLICTS).
 */
export function getVargaBadgeClass(relationship: string | undefined | null): string {
  if (!relationship) return 'bg-slate-800 text-slate-400 border-slate-700';
  const normalized = relationship.toUpperCase();

  switch (normalized) {
    case 'CONFIRMS':
    case 'CONFIRMED':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'MODIFIES':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'CONFLICTS':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}

/**
 * Returns Tailwind badge classes for cross-domain conflict severity levels.
 */
export function getSeverityBadgeClass(severity: string | undefined | null): string {
  if (!severity) return 'bg-slate-800 text-slate-400 border-slate-700';
  const normalized = severity.toUpperCase();

  switch (normalized) {
    case 'HIGH':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'MEDIUM':
    case 'MODERATE':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'LOW':
      return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}

/**
 * Returns text color styling for classical wealth dimensions.
 */
export function getWealthDimensionColor(status: string | undefined | null): string {
  if (!status) return 'text-slate-400';
  const normalized = status.toUpperCase();

  switch (normalized) {
    case 'STRONGLY_SUPPORTED':
      return 'text-emerald-400';
    case 'SUPPORTED':
      return 'text-indigo-400';
    case 'MIXED':
      return 'text-amber-400';
    case 'CHALLENGED':
    case 'LIMITED':
      return 'text-rose-400';
    default:
      return 'text-slate-400';
  }
}

/**
 * Returns badge styling for synthesis confidence levels.
 */
export function getConfidenceBadgeClass(confidence: string | undefined | null): string {
  if (!confidence) return 'bg-slate-800 text-slate-400 border-slate-700';
  const normalized = confidence.toUpperCase();

  switch (normalized) {
    case 'VERY_HIGH':
    case 'HIGH':
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'MODERATE':
      return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
    case 'LOW':
    case 'VERY_LOW':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}
