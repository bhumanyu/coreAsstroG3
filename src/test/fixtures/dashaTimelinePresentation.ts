import { Planet } from '../../types';
import type { DashaTimingViewModel } from '../../product/dasha-timing';

export function makeTimelineFixture(): DashaTimingViewModel {
  const pd = { id: 'pd-mercury', planet: Planet.MERCURY, start: '2025-01-01', end: '2025-07-01', temporalRelation: 'CURRENT' as const };
  const ad = { id: 'ad-saturn', planet: Planet.SATURN, start: '2024-01-01', end: '2026-01-01', durationYears: 2, temporalRelation: 'CURRENT' as const, pratyantardashas: [pd] };
  const md = { id: 'md-jupiter', planet: Planet.JUPITER, start: '2020-01-01', end: '2036-01-01', durationYears: 16, index: 1, antardashas: [ad] };
  return { availability: 'AVAILABLE', asOf: '2025-06-01', evidence: [],
    current: { mahadasha: { level: 'MD', planet: md.planet, start: md.start, end: md.end }, antardasha: { level: 'AD', planet: ad.planet, start: ad.start, end: ad.end }, pratyantardasha: { level: 'PD', planet: pd.planet, start: pd.start, end: pd.end } },
    timeline: { availability: 'AVAILABLE', completeness: { status: 'COMPLETE' }, periods: [md, { id: 'md-mars', planet: Planet.MARS, start: '2036-01-01', end: '2043-01-01', antardashas: [{ id: 'ad-sun', planet: Planet.SUN, start: '2036-01-01', end: '2037-01-01', temporalRelation: 'FUTURE' }] }] }
  };
}
