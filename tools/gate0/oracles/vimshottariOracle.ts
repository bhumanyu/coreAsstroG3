export type DashaLord =
  | 'KETU' | 'VENUS' | 'SUN' | 'MOON' | 'MARS'
  | 'RAHU' | 'JUPITER' | 'SATURN' | 'MERCURY';

export const ORACLE_SEQUENCE: readonly DashaLord[] = [
  'KETU', 'VENUS', 'SUN', 'MOON', 'MARS',
  'RAHU', 'JUPITER', 'SATURN', 'MERCURY'
];

export const ORACLE_YEARS: Readonly<Record<DashaLord, number>> = {
  KETU: 7, VENUS: 20, SUN: 6, MOON: 10, MARS: 7,
  RAHU: 18, JUPITER: 16, SATURN: 19, MERCURY: 17
};

export interface OraclePeriod {
  readonly id: string;
  readonly lord: DashaLord;
  readonly start: string;
  readonly end: string;
  readonly ancestorPath: readonly string[];
  readonly parentId: string | null;
}

export interface OracleTimeline {
  readonly startLord: DashaLord;
  readonly periods: readonly OraclePeriod[];
}

const DAY_MS = 86_400_000;
const YEAR_MS = 365.25 * DAY_MS;

function sequenceFrom(startLord: DashaLord): readonly DashaLord[] {
  const start = ORACLE_SEQUENCE.indexOf(startLord);
  return [...ORACLE_SEQUENCE.slice(start), ...ORACLE_SEQUENCE.slice(0, start)];
}

export function calculateIndependentOracleTimeline(
  birthIso: string,
  untilIso: string,
  startLord: DashaLord,
  birthBalanceFraction: number
): OracleTimeline {
  if (!Number.isFinite(birthBalanceFraction) || birthBalanceFraction <= 0 || birthBalanceFraction > 1) {
    throw new RangeError('birthBalanceFraction must be within (0, 1]');
  }
  const birthMs = Date.parse(birthIso);
  const untilMs = Date.parse(untilIso);
  if (!Number.isFinite(birthMs) || !Number.isFinite(untilMs) || untilMs <= birthMs) {
    throw new RangeError('Oracle requires a valid birth/until interval');
  }

  const periods: OraclePeriod[] = [];
  let cursor = birthMs;
  let first = true;
  for (const mdLord of sequenceFrom(startLord)) {
    if (cursor >= untilMs) break;
    const mdFullYears = ORACLE_YEARS[mdLord];
    const mdYears = first ? mdFullYears * birthBalanceFraction : mdFullYears;
    const mdEnd = Math.min(untilMs, cursor + mdYears * YEAR_MS);
    if (mdEnd <= cursor) break;
    const mdId = `MD:${mdLord}:${cursor}:${mdEnd}`;
    periods.push({
      id: mdId,
      lord: mdLord,
      start: new Date(cursor).toISOString(),
      end: new Date(mdEnd).toISOString(),
      ancestorPath: [mdLord],
      parentId: null
    });

    const mdDuration = mdEnd - cursor;
    let adCursor = cursor;
    for (const adLord of sequenceFrom(mdLord)) {
      if (adCursor >= mdEnd) break;
      const adDuration = mdDuration * ORACLE_YEARS[adLord] / 120;
      const adEnd = Math.min(mdEnd, adCursor + adDuration);
      if (adEnd <= adCursor) break;
      const adId = `AD:${mdLord}:${adLord}:${adCursor}:${adEnd}`;
      periods.push({
        id: adId,
        lord: adLord,
        start: new Date(adCursor).toISOString(),
        end: new Date(adEnd).toISOString(),
        ancestorPath: [mdLord, adLord],
        parentId: mdId
      });

      const adDurationActual = adEnd - adCursor;
      let pdCursor = adCursor;
      for (const pdLord of sequenceFrom(adLord)) {
        if (pdCursor >= adEnd) break;
        const pdDuration = adDurationActual * ORACLE_YEARS[pdLord] / 120;
        const pdEnd = Math.min(adEnd, pdCursor + pdDuration);
        if (pdEnd <= pdCursor) break;
        const pdId = `PD:${mdLord}:${adLord}:${pdLord}:${pdCursor}:${pdEnd}`;
        periods.push({
          id: pdId,
          lord: pdLord,
          start: new Date(pdCursor).toISOString(),
          end: new Date(pdEnd).toISOString(),
          ancestorPath: [mdLord, adLord, pdLord],
          parentId: adId
        });
        pdCursor = pdEnd;
      }
      adCursor = adEnd;
    }
    cursor = mdEnd;
    first = false;
  }
  return { startLord, periods };
}
