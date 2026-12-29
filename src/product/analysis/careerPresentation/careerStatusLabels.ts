import { formatClassificationLabel, resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';
import { ENUM_LABEL_KEYS, type EnumLabelFamily } from '../../../i18n/enumLabels';
import { careerFallback, type CareerTranslator } from './careerFallback';

/** Reuse the exhaustive, typed application enum registry rather than fork it. */
export { type EnumLabelFamily };
export const CAREER_STATUS_LABEL_KEYS = ENUM_LABEL_KEYS;
export function hasCareerStatusLabel(family: EnumLabelFamily, value: string | null | undefined): boolean {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(CAREER_STATUS_LABEL_KEYS[family] ?? {}, value);
}
export function careerStatusLabel(t: CareerTranslator, family: EnumLabelFamily, value: string | null | undefined): string {
  const key = hasCareerStatusLabel(family, value) ? (CAREER_STATUS_LABEL_KEYS[family] as Record<string, string>)[value!] : 'presentation.unavailable';
  return careerFallback(t, 'enums', key);
}
export function careerStatusLabelWithFallback(t: CareerTranslator, family: EnumLabelFamily, fallback: EnumLabelFamily, value: string | null | undefined): string {
  return careerStatusLabel(t, hasCareerStatusLabel(family, value) ? family : fallback, value);
}

/** Existing user-facing classification vocabulary is retained for the legacy
 * Dasha/Transit explanatory cards; unknown values stay not-assessed. */
export function careerClassificationLabel(value: string | undefined, language: string): string {
  return formatClassificationLabel(value ?? 'UNAVAILABLE', resolveUserFacingCopy(language));
}

/** Existing scoped resource families retain their specific wording rather than
 * coercing unrelated status dimensions into a generic availability label. */
export const CAREER_SCOPED_STATUS_PREFIXES = {
  d10Value: 'ui.d10.values.',
  natalPathwayStatus: 'ui.natalPathways.statuses.',
  natalPathwayMode: 'ui.natalPathways.modes.',
  natalPathwayCoverage: 'ui.natalPathways.coverage.',
  natalPathwayRole: 'ui.natalPathways.roles.',
  natalPathwayPatternStatus: 'ui.natalPathways.patternStatuses.',
  evidenceCoverage: 'presentation.coverage.',
  evidenceQualification: 'presentation.evidenceQualification.',
  narrativeScope: 'narrative.labels.scope.',
  narrativeDirection: 'narrative.labels.direction.'
} as const;
export function careerScopedStatusLabel(t: CareerTranslator, family: keyof typeof CAREER_SCOPED_STATUS_PREFIXES, value: string): string {
  return careerFallback(t, 'career', CAREER_SCOPED_STATUS_PREFIXES[family] + value);
}
