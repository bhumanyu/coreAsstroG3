import type { DashaTimingViewModel, DashaTimelinePeriodProduct, DashaTimelineSubPeriodProduct } from '../../product/dasha-timing';
import { getLocale } from '../../i18n/localeUtils';
import type { AppLanguage } from '../../i18n/config';

export type TimelinePeriod = DashaTimelinePeriodProduct | DashaTimelineSubPeriodProduct;
export type TimelineLevel = 'MD' | 'AD' | 'PD' | 'SOOKSHMA' | 'PRANA';
export type TimelineRelation = 'PAST' | 'CURRENT' | 'FUTURE';
export type PeriodIdentity = Pick<TimelinePeriod, 'planet' | 'start' | 'end'>;

export function isSamePeriod(period: PeriodIdentity, current?: PeriodIdentity): boolean {
  return !!current && period.planet === current.planet && period.start === current.start && period.end === current.end;
}

// Accept explicit ISO instants or calendar dates (UTC), never browser-local dates.
export function parseTimelineDate(value?: string): number {
  if (!value || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return NaN;
  const day = value.slice(0, 10);
  const calendar = new Date(day + 'T00:00:00Z');
  if (!Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0, 10) !== day) return NaN;
  return Date.parse(value);
}

export function createTimelineDateFormatter(language: AppLanguage, unavailable: string) {
  const formatter = new Intl.DateTimeFormat(getLocale(language), {
    timeZone: 'UTC', numberingSystem: 'latn', year: 'numeric', month: 'short', day: 'numeric'
  });
  return (value?: string) => {
    const instant = parseTimelineDate(value);
    return Number.isFinite(instant) ? formatter.format(instant) : unavailable;
  };
}

export function isCurrentPeriod(period: PeriodIdentity, current: PeriodIdentity | undefined, asOf?: string): boolean {
  const at = parseTimelineDate(asOf);
  const start = parseTimelineDate(period.start);
  const end = parseTimelineDate(period.end);
  return isSamePeriod(period, current) && Number.isFinite(at) && at >= start && at < end;
}

export function periodRelation(period: TimelinePeriod, level: TimelineLevel, asOf?: string): TimelineRelation | undefined {
  const at = parseTimelineDate(asOf);
  const start = parseTimelineDate(period.start);
  const end = parseTimelineDate(period.end);
  if (![at, start, end].every(Number.isFinite) || end <= start) return undefined;
  if (level !== 'MD') {
    const supplied = (period as DashaTimelineSubPeriodProduct).temporalRelation;
    // Preserve supplied relation, except an impossible CURRENT outside its exclusive interval.
    return supplied === 'CURRENT' && (at < start || at >= end) ? undefined : supplied;
  }
  return at < start ? 'FUTURE' : at >= end ? 'PAST' : 'CURRENT';
}

export function initialExpansion(viewModel: DashaTimingViewModel) {
  const md = viewModel.timeline.periods.find(period => isCurrentPeriod(period, viewModel.current?.mahadasha, viewModel.asOf));
  const ad = md?.antardashas?.find(period => isCurrentPeriod(period, viewModel.current?.antardasha, viewModel.asOf));
  return {
    expandedMahadashaIds: new Set(md?.id ? [md.id] : []),
    expandedAntardashaIds: new Set(ad?.id && md?.id ? [ad.id] : [])
  };
}

export function togglePeriodId(previous: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(previous);
  if (next.has(id)) next.delete(id); else next.add(id);
  return next;
}

export function suppliedChildren(period: TimelinePeriod, level: TimelineLevel): readonly TimelinePeriod[] {
  switch (level) {
    case 'MD': return (period as DashaTimelinePeriodProduct).antardashas ?? [];
    case 'AD': return (period as DashaTimelineSubPeriodProduct).pratyantardashas ?? [];
    case 'PD': return (period as DashaTimelineSubPeriodProduct).sookshmadashas ?? [];
    case 'SOOKSHMA': return (period as DashaTimelineSubPeriodProduct).pranadashas ?? [];
    default: return [];
  }
}

export const childLevel: Partial<Record<TimelineLevel, TimelineLevel>> = {
  MD: 'AD', AD: 'PD', PD: 'SOOKSHMA', SOOKSHMA: 'PRANA'
};

export function findSuppliedPeriod(periods: readonly TimelinePeriod[], id: string, level: TimelineLevel = 'MD'): { period: TimelinePeriod; level: TimelineLevel } | undefined {
  for (const period of periods) {
    if (period.id === id) return { period, level };
    const next = childLevel[level];
    if (next) {
      const found = findSuppliedPeriod(suppliedChildren(period, level), id, next);
      if (found) return found;
    }
  }
  return undefined;
}
