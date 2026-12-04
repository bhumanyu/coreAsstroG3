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
  readonly birthBalanceFraction: number;
  readonly periods: readonly OraclePeriod[];
}

export interface OracleCaptureCase {
  readonly caseId: string;
  readonly birthDateTime: string;
  readonly until: string;
  readonly moonSiderealLongitude: number;
  readonly startLord: DashaLord;
  readonly birthBalanceFraction: number;
  readonly nakshatraBoundaryCase: boolean;
  readonly cutoffLevel?: 'MD' | 'AD' | 'PD';
  readonly timeline: OracleTimeline;
}

export function validateOracleCorpusCoverage(cases: readonly OracleCaptureCase[]): readonly string[] {
  const issues: string[] = [];
  const startLords = new Set(cases.map(caseItem => caseItem.startLord));
  for (const lord of ORACLE_SEQUENCE) {
    if (!startLords.has(lord)) issues.push(`ORACLE_ROTATION_MISSING:${lord}`);
  }
  const mdLords = new Set<string>();
  const adLords = new Set<string>();
  const pdLords = new Set<string>();
  for (const caseItem of cases) {
    for (const period of caseItem.timeline.periods) {
      if (period.ancestorPath.length === 1) mdLords.add(period.lord);
      if (period.ancestorPath.length === 2) adLords.add(period.lord);
      if (period.ancestorPath.length === 3) pdLords.add(period.lord);
    }
  }
  for (const lord of ORACLE_SEQUENCE) {
    if (!mdLords.has(lord)) issues.push(`ORACLE_MD_ROTATION_MISSING:${lord}`);
    if (!adLords.has(lord)) issues.push(`ORACLE_AD_ROTATION_MISSING:${lord}`);
    if (!pdLords.has(lord)) issues.push(`ORACLE_PD_ROTATION_MISSING:${lord}`);
  }
  if (!cases.some(caseItem => caseItem.nakshatraBoundaryCase
    && (caseItem.birthBalanceFraction <= 0.000001 || caseItem.birthBalanceFraction >= 0.999999))) {
    issues.push('ORACLE_BOUNDARY_FRACTION_MISSING');
  }
  if (!cases.some(caseItem => Math.abs(caseItem.birthBalanceFraction - 1) < 1e-9)) {
    issues.push('ORACLE_BALANCE_APPROX_ONE_MISSING');
  }
  if (!cases.some(caseItem =>
    caseItem.birthBalanceFraction < 0.000001
  )) {
    issues.push('ORACLE_BALANCE_APPROX_ZERO_MISSING');
  }
  for (const level of ['MD', 'AD', 'PD'] as const) {
    if (!cases.some(caseItem => caseItem.cutoffLevel === level)) {
      issues.push(`ORACLE_CUTOFF_MISSING:${level}`);
    }
  }
  return issues;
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
  moonSiderealLongitude: number
): OracleTimeline {
  if (!Number.isFinite(moonSiderealLongitude)) throw new RangeError('Moon longitude must be finite');
  const birthMs = Date.parse(birthIso);
  const untilMs = Date.parse(untilIso);
  if (!Number.isFinite(birthMs) || !Number.isFinite(untilMs) || untilMs <= birthMs) {
    throw new RangeError('Oracle requires a valid birth/until interval');
  }
  const span = 360 / 27;
  const normalized = ((moonSiderealLongitude % 360) + 360) % 360;
  const nakshatraIndex = Math.floor((normalized + 1e-12) / span);
  const startLord = ORACLE_SEQUENCE[nakshatraIndex % ORACLE_SEQUENCE.length];
  const offset = normalized - nakshatraIndex * span;
  const birthBalanceFraction = 1 - offset / span;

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
  return { startLord, birthBalanceFraction, periods };
}
