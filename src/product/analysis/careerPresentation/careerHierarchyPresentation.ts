import type { CareerDashaViewModel } from '../careerViewModel';
import { careerFallback, type CareerTranslator } from './careerFallback';
import type { i18n } from 'i18next';

type Hierarchy = NonNullable<CareerDashaViewModel['hierarchyAssessment']>;
/** Period presence is not hierarchy resolution. Explicit C9 diagnostic/rationale owns that result. */
export function careerHierarchyPresentation(
  t: CareerTranslator, hierarchy: Hierarchy | undefined,
  periods: readonly { readonly level: string; readonly planet?: string }[],
  instance?: i18n
) {
  const levels = ['MD', 'AD', 'PD'] as const;
  const available = levels.filter(level => periods.some(period => period.level === level && Boolean(period.planet)));
  const missing = levels.filter(level => !available.includes(level));
  const label = (level: string) => careerFallback(t, 'career', 'ui.dasha.levels.' + level);
  const none = careerFallback(t, 'career', 'ui.axes.none');
  const diagnostics = [...new Set(hierarchy?.diagnosticCodes ?? [])].map(code =>
    careerFallback(t, 'career', 'ui.dasha.hierarchyReasons.' + code));
  const rationaleKey = hierarchy?.rationale?.trim();
  const translatedRationale = rationaleKey && instance?.exists(rationaleKey, {
    ns: 'career', lng: instance.resolvedLanguage ?? instance.language, fallbackLng: false
  }) ? t(rationaleKey) : undefined;
  const localizedDiagnostic = diagnostics.length ? diagnostics.join(' · ') : careerFallback(
    t, 'career', 'presentation.unavailable'
  );
  return {
    levels: careerFallback(t, 'career', 'presentation.hierarchyLevels', {
      available: available.map(label).join(', ') || none, missing: missing.map(label).join(', ') || none
    }),
    reason: hierarchy ? diagnostics.length ? diagnostics.join(' · ') : translatedRationale || localizedDiagnostic : undefined
  };
}
