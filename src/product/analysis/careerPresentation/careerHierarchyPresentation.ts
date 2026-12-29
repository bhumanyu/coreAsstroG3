import type { CareerDashaViewModel } from '../careerViewModel';
import { careerFallback, type CareerTranslator } from './careerFallback';

type Hierarchy = NonNullable<CareerDashaViewModel['hierarchyAssessment']>;
/** Period presence is not hierarchy resolution. Explicit C9 diagnostic/rationale owns that result. */
export function careerHierarchyPresentation(
  t: CareerTranslator, hierarchy: Hierarchy | undefined,
  periods: readonly { readonly level: string; readonly planet?: string }[]
) {
  const levels = ['MD', 'AD', 'PD'] as const;
  const available = levels.filter(level => periods.some(period => period.level === level && Boolean(period.planet)));
  const missing = levels.filter(level => !available.includes(level));
  const label = (level: string) => careerFallback(t, 'career', 'ui.dasha.levels.' + level);
  const none = careerFallback(t, 'career', 'ui.axes.none');
  const diagnostics = [...new Set(hierarchy?.diagnosticCodes ?? [])].map(code =>
    careerFallback(t, 'career', 'ui.dasha.hierarchyReasons.' + code));
  return {
    levels: careerFallback(t, 'career', 'presentation.hierarchyLevels', {
      available: available.map(label).join(', ') || none, missing: missing.map(label).join(', ') || none
    }),
    reason: hierarchy ? diagnostics.length ? diagnostics.join(' · ') : hierarchy.rationale || hierarchy.statement : undefined
  };
}
