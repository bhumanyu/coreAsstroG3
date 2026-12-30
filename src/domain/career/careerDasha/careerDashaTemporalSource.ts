import type { AnalysisTemporalState } from '../../../core/analysis/AnalysisTemporalState';
import type { Horoscope } from '../../../types';
import type { ActiveDashaInterpretation, DashaInterpretationReport } from '../../../engine/dashaInterpretation/dashaInterpretationTypes';

export type CareerDashaTemporalSource =
  | { readonly kind: 'CANONICAL'; readonly state: AnalysisTemporalState; readonly expectedAsOf?: string }
  | { readonly kind: 'LEGACY_COMPATIBILITY' };

export type CareerTemporalDiagnostic =
  | 'C9_TEMPORAL_LEGACY_FALLBACK'
  | 'C9_TEMPORAL_UNAVAILABLE'
  | 'C9_TEMPORAL_INVALID';

type Input = {
  readonly horoscope: Horoscope;
  readonly temporalSource?: CareerDashaTemporalSource;
  readonly dashaInterpretation?: Horoscope['dashaInterpretation'];
};
export interface ResolvedCareerTemporalSource {
  readonly report?: DashaInterpretationReport;
  readonly current?: ActiveDashaInterpretation;
  readonly asOf?: string;
  readonly canonical: boolean;
  readonly diagnostics: readonly CareerTemporalDiagnostic[];
}

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}
export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export function timestamp(value: unknown): number | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Resolve presence and source exactly once. Only the compatibility branch reads embedded data. */
export function resolveCareerTemporalSource(input: Input): ResolvedCareerTemporalSource {
  const explicit = hasOwn(input, 'temporalSource');
  const source = input.temporalSource;
  const canonical = explicit && source?.kind === 'CANONICAL';
  const diagnostics: CareerTemporalDiagnostic[] = [];
  const fail = (code: CareerTemporalDiagnostic, report?: DashaInterpretationReport): ResolvedCareerTemporalSource =>
    Object.freeze({ canonical, report, diagnostics: Object.freeze([...diagnostics, code]) });

  if (explicit && (!source || (source.kind !== 'CANONICAL' && source.kind !== 'LEGACY_COMPATIBILITY'))) {
    return fail('C9_TEMPORAL_INVALID');
  }
  let report: unknown;
  let asOf: string | undefined;
  if (source?.kind === 'CANONICAL') {
    if (hasOwn(input, 'dashaInterpretation') || !isRecord(source.state)) return fail('C9_TEMPORAL_INVALID');
    const time = timestamp(source.state.asOf);
    if (time === undefined || (source.expectedAsOf !== undefined && timestamp(source.expectedAsOf) !== time)) {
      return fail('C9_TEMPORAL_INVALID');
    }
    asOf = source.state.asOf;
    report = source.state.dashaInterpretation;
  } else {
    diagnostics.push('C9_TEMPORAL_LEGACY_FALLBACK');
    // Retained report-only API is itself a compatibility source; explicit absence never borrows.
    report = hasOwn(input, 'dashaInterpretation') ? input.dashaInterpretation : input.horoscope.dashaInterpretation;
  }

  if (report === undefined) return fail('C9_TEMPORAL_UNAVAILABLE');
  if (!isRecord(report)) return fail('C9_TEMPORAL_INVALID');
  const typed = report as unknown as DashaInterpretationReport;
  if (report.availability === 'UNAVAILABLE') return fail('C9_TEMPORAL_UNAVAILABLE', typed);
  if (report.availability !== undefined && report.availability !== 'AVAILABLE') return fail('C9_TEMPORAL_INVALID', typed);
  if (canonical && (!Array.isArray(report.mahadashas) || report.mahadashas.length === 0 ||
      !report.mahadashas.every(isRecord))) return fail('C9_TEMPORAL_INVALID', typed);
  if ((report.current !== undefined && !isRecord(report.current)) ||
      (report.activePeriods !== undefined && !isRecord(report.activePeriods))) {
    return fail('C9_TEMPORAL_INVALID', typed);
  }
  const current = typed.current ?? typed.activePeriods;
  if (!current) return fail('C9_TEMPORAL_UNAVAILABLE', typed);
  return Object.freeze({ canonical, report: typed, current, asOf, diagnostics: Object.freeze(diagnostics) });
}
