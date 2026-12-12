import { describe, it, expect } from 'vitest';
import { calculateVimshottari } from './vimshottari';
import type { VimshottariTimeline } from './vimshottari';
import {
  asCanonicalDashaPeriodId,
  buildDashaPeriodId,
  collectDashaPeriodIdDiagnostics,
  DASHA_ID_COLLISION_CODE,
  isCanonicalDashaPeriodId
} from './dashaPeriodIdentity';
import { Planet } from '../../types';

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const PERIOD_ID = /^DASHA:V1:(MAHADASHA|ANTARDASHA|PRATYANTARDASHA):[A-Z]+:\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z:\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function flattenIds(timeline: VimshottariTimeline): string[] {
  const ids: string[] = [];
  for (const md of timeline.mahadashas) {
    ids.push(md.periodId!);
    for (const ad of md.antardashas) {
      ids.push(ad.periodId!);
      for (const pd of ad.pratyantardashas) {
        ids.push(pd.periodId!);
      }
    }
  }
  return ids;
}

describe('Canonical Dasha Period Identity', () => {
  const birthIso = '1990-01-01T00:00:00.000Z';

  it('emits deterministic IDs: same input produces identical IDs across runs', () => {
    const input = { birthDateTime: birthIso, moonSiderealLongitude: 312.5 };
    const first = calculateVimshottari(input);
    const second = calculateVimshottari(input);
    expect(flattenIds(second)).toEqual(flattenIds(first));
    expect(JSON.stringify(second.mahadashas)).toBe(JSON.stringify(first.mahadashas));
  });

  it('produces IDs in the versioned DASHA:V1 format with ISO timestamps', () => {
    const timeline = calculateVimshottari({
      birthDateTime: birthIso,
      moonSiderealLongitude: 312.5
    });
    // Use a non-clipped Mahadasha: mahadashas[0] is the partial birth-lord MD
    // whose canonical boundaries precede birth, so its periodId intentionally
    // differs from the emitted start/end (canonical-period identity).
    const md = timeline.mahadashas[1];
    const ad = md.antardashas[0];
    const pd = ad.pratyantardashas[0];

    expect(md.periodId).toBe(
      `DASHA:V1:MAHADASHA:${md.planet}:${md.start}:${md.end}`
    );
    expect(ad.periodId).toBe(
      `DASHA:V1:ANTARDASHA:${ad.planet}:${ad.start}:${ad.end}`
    );
    expect(pd.periodId).toBe(
      `DASHA:V1:PRATYANTARDASHA:${pd.planet}:${pd.start}:${pd.end}`
    );

    for (const id of flattenIds(timeline)) {
      expect(id).toMatch(PERIOD_ID);
      // ISO-based, not locale-formatted: embedded instants parse as UTC.
      expect(id).toContain('T');
      expect(id).toContain('Z');
      expect(id).not.toMatch(/[a-z]{3},|\//);
    }
    expect(md.start).toMatch(ISO_INSTANT);
    expect(md.end).toMatch(ISO_INSTANT);
  });

  it('links AD parentPeriodId to its MD periodId and PD parentPeriodId to its AD periodId', () => {
    const timeline = calculateVimshottari({
      birthDateTime: birthIso,
      moonSiderealLongitude: 312.5
    });
    for (const md of timeline.mahadashas) {
      expect(md.periodId).toBeDefined();
      expect(md).not.toHaveProperty('parentPeriodId');
      for (const ad of md.antardashas) {
        expect(ad.parentPeriodId).toBe(md.periodId);
        for (const pd of ad.pratyantardashas) {
          expect(pd.parentPeriodId).toBe(ad.periodId);
        }
      }
    }
  });

  it('emits unique periodIds across the entire generated timeline', () => {
    for (const input of [
      { birthDateTime: '1990-01-01T00:00:00.000Z', moonSiderealLongitude: 312.5 },
      { birthDateTime: '1985-06-15T12:30:00.000Z', moonSiderealLongitude: 45.25 },
      { birthDateTime: '2000-02-29T23:59:59.999Z', moonSiderealLongitude: 200 },
      { birthDateTime: birthIso, moonSiderealLongitude: 0, until: '1995-01-01T00:00:00.000Z' }
    ]) {
      const timeline = calculateVimshottari(input);
      const ids = flattenIds(timeline);
      expect(new Set(ids).size).toBe(ids.length);
      expect(timeline.periodIdDiagnostics ?? []).toEqual([]);
    }
  });

  it('buildDashaPeriodId is a pure function of level, planet, and boundaries', () => {
    const id = buildDashaPeriodId('MAHADASHA', Planet.SUN, '2000-01-01T00:00:00.000Z', '2006-01-01T00:00:00.000Z');
    expect(id).toBe('DASHA:V1:MAHADASHA:SUN:2000-01-01T00:00:00.000Z:2006-01-01T00:00:00.000Z');
  });

  it('leaves period boundaries unchanged (pre-change regression)', () => {
    // Mahadasha boundaries captured before periodId was introduced.
    const cases: ReadonlyArray<{
      birth: string;
      longitude: number;
      mahadashas: ReadonlyArray<readonly [string, string, string]>;
    }> = [
      {
        birth: '1990-01-01T00:00:00.000Z',
        longitude: 312.5,
        mahadashas: [
          ['RAHU', '1990-01-01T00:00:00.000Z', '2000-02-16T03:45:00.000Z'],
          ['JUPITER', '2000-02-16T03:45:00.000Z', '2016-02-16T03:45:00.000Z'],
          ['SATURN', '2016-02-16T03:45:00.000Z', '2035-02-15T21:45:00.000Z'],
          ['MERCURY', '2035-02-15T21:45:00.000Z', '2052-02-16T03:45:00.000Z'],
          ['KETU', '2052-02-16T03:45:00.000Z', '2059-02-15T21:45:00.000Z'],
          ['VENUS', '2059-02-15T21:45:00.000Z', '2079-02-15T21:45:00.000Z'],
          ['SUN', '2079-02-15T21:45:00.000Z', '2085-02-15T09:45:00.000Z'],
          ['MOON', '2085-02-15T09:45:00.000Z', '2095-02-15T21:45:00.000Z'],
          ['MARS', '2095-02-15T21:45:00.000Z', '2102-02-16T15:45:00.000Z'],
          ['RAHU', '2102-02-16T15:45:00.000Z', '2110-01-02T00:00:00.000Z']
        ]
      },
      {
        birth: '1985-06-15T12:30:00.000Z',
        longitude: 45.25,
        mahadashas: [
          ['MOON', '1985-06-15T12:30:00.000Z', '1991-07-08T20:22:30.000Z'],
          ['MARS', '1991-07-08T20:22:30.000Z', '1998-07-08T14:22:30.000Z'],
          ['RAHU', '1998-07-08T14:22:30.000Z', '2016-07-08T02:22:30.000Z'],
          ['JUPITER', '2016-07-08T02:22:30.000Z', '2032-07-08T02:22:30.000Z'],
          ['SATURN', '2032-07-08T02:22:30.000Z', '2051-07-08T20:22:30.000Z'],
          ['MERCURY', '2051-07-08T20:22:30.000Z', '2068-07-08T02:22:30.000Z'],
          ['KETU', '2068-07-08T02:22:30.000Z', '2075-07-08T20:22:30.000Z'],
          ['VENUS', '2075-07-08T20:22:30.000Z', '2095-07-08T20:22:30.000Z'],
          ['SUN', '2095-07-08T20:22:30.000Z', '2101-07-09T08:22:30.000Z'],
          ['MOON', '2101-07-09T08:22:30.000Z', '2105-06-16T12:30:00.000Z']
        ]
      },
      {
        birth: '2000-02-29T23:59:59.999Z',
        longitude: 200,
        mahadashas: [
          ['JUPITER', '2000-02-29T23:59:59.999Z', '2016-02-29T23:59:59.999Z'],
          ['SATURN', '2016-02-29T23:59:59.999Z', '2035-03-01T17:59:59.999Z'],
          ['MERCURY', '2035-03-01T17:59:59.999Z', '2052-02-29T23:59:59.999Z'],
          ['KETU', '2052-02-29T23:59:59.999Z', '2059-03-01T17:59:59.999Z'],
          ['VENUS', '2059-03-01T17:59:59.999Z', '2079-03-01T17:59:59.999Z'],
          ['SUN', '2079-03-01T17:59:59.999Z', '2085-03-01T05:59:59.999Z'],
          ['MOON', '2085-03-01T05:59:59.999Z', '2095-03-01T17:59:59.999Z'],
          ['MARS', '2095-03-01T17:59:59.999Z', '2102-03-02T11:59:59.999Z'],
          ['RAHU', '2102-03-02T11:59:59.999Z', '2120-03-01T23:59:59.999Z']
        ]
      }
    ];

    for (const c of cases) {
      const timeline = calculateVimshottari({
        birthDateTime: c.birth,
        moonSiderealLongitude: c.longitude
      });
      expect(timeline.mahadashas.map(md => [md.planet, md.start, md.end] as const))
        .toEqual(c.mahadashas);
    }
  });

  it('leaves AD/PD boundaries unchanged within the first Mahadasha (pre-change regression)', () => {
    const timeline = calculateVimshottari({
      birthDateTime: '1990-01-01T00:00:00.000Z',
      moonSiderealLongitude: 312.5
    });
    const firstMd = timeline.mahadashas[0];
    // Serialized as "LEVEL planet start end" lines matching the pre-change snapshot.
    const lines: string[] = [`MD ${firstMd.planet} ${firstMd.start} ${firstMd.end}`];
    for (const ad of firstMd.antardashas) {
      lines.push(`AD ${ad.planet} ${ad.start} ${ad.end}`);
      for (const pd of ad.pratyantardashas) {
        lines.push(`PD ${pd.planet} ${pd.start} ${pd.end}`);
      }
    }
    const expected = [
      'MD RAHU 1990-01-01T00:00:00.000Z 2000-02-16T03:45:00.000Z',
      'AD SATURN 1990-01-01T00:00:00.000Z 1990-01-28T09:27:00.000Z',
      'PD JUPITER 1990-01-01T00:00:00.000Z 1990-01-28T09:27:00.000Z',
      'AD MERCURY 1990-01-28T09:27:00.000Z 1992-08-16T18:45:00.000Z',
      'PD MERCURY 1990-01-28T09:27:00.000Z 1990-06-09T08:10:03.000Z',
      'PD KETU 1990-06-09T08:10:03.000Z 1990-08-02T16:06:36.000Z',
      'PD VENUS 1990-08-02T16:06:36.000Z 1991-01-04T21:39:36.000Z',
      'PD SUN 1991-01-04T21:39:36.000Z 1991-02-20T11:19:30.000Z',
      'PD MOON 1991-02-20T11:19:30.000Z 1991-05-09T02:06:00.000Z',
      'PD MARS 1991-05-09T02:06:00.000Z 1991-07-02T10:02:33.000Z',
      'PD RAHU 1991-07-02T10:02:33.000Z 1991-11-19T03:02:15.000Z',
      'PD JUPITER 1991-11-19T03:02:15.000Z 1992-03-22T07:28:39.000Z',
      'PD SATURN 1992-03-22T07:28:39.000Z 1992-08-16T18:45:00.000Z',
      'AD KETU 1992-08-16T18:45:00.000Z 1993-09-04T07:03:00.000Z',
      'PD KETU 1992-08-16T18:45:00.000Z 1992-09-08T03:40:03.000Z',
      'PD VENUS 1992-09-08T03:40:03.000Z 1992-11-11T01:43:03.000Z',
      'PD SUN 1992-11-11T01:43:03.000Z 1992-11-30T05:55:57.000Z',
      'PD MOON 1992-11-30T05:55:57.000Z 1993-01-01T04:57:27.000Z',
      'PD MARS 1993-01-01T04:57:27.000Z 1993-01-23T13:52:30.000Z',
      'PD RAHU 1993-01-23T13:52:30.000Z 1993-03-22T02:31:12.000Z',
      'PD JUPITER 1993-03-22T02:31:12.000Z 1993-05-12T05:45:36.000Z',
      'PD SATURN 1993-05-12T05:45:36.000Z 1993-07-11T23:06:27.000Z',
      'PD MERCURY 1993-07-11T23:06:27.000Z 1993-09-04T07:03:00.000Z',
      'AD VENUS 1993-09-04T07:03:00.000Z 1996-09-04T01:03:00.000Z',
      'PD VENUS 1993-09-04T07:03:00.000Z 1994-03-05T22:03:00.000Z',
      'PD SUN 1994-03-05T22:03:00.000Z 1994-04-29T16:57:00.000Z',
      'PD MOON 1994-04-29T16:57:00.000Z 1994-07-30T00:27:00.000Z',
      'PD MARS 1994-07-30T00:27:00.000Z 1994-10-01T22:30:00.000Z',
      'PD RAHU 1994-10-01T22:30:00.000Z 1995-03-15T07:12:00.000Z',
      'PD JUPITER 1995-03-15T07:12:00.000Z 1995-08-08T09:36:00.000Z',
      'PD SATURN 1995-08-08T09:36:00.000Z 1996-01-28T21:27:00.000Z',
      'PD MERCURY 1996-01-28T21:27:00.000Z 1996-07-02T03:00:00.000Z',
      'PD KETU 1996-07-02T03:00:00.000Z 1996-09-04T01:03:00.000Z',
      'AD SUN 1996-09-04T01:03:00.000Z 1997-07-29T18:27:00.000Z',
      'PD SUN 1996-09-04T01:03:00.000Z 1996-09-20T11:31:12.000Z',
      'PD MOON 1996-09-20T11:31:12.000Z 1996-10-17T20:58:12.000Z',
      'PD MARS 1996-10-17T20:58:12.000Z 1996-11-06T01:11:06.000Z',
      'PD RAHU 1996-11-06T01:11:06.000Z 1996-12-25T08:35:42.000Z',
      'PD JUPITER 1996-12-25T08:35:42.000Z 1997-02-07T04:30:54.000Z',
      'PD SATURN 1997-02-07T04:30:54.000Z 1997-03-31T05:40:12.000Z',
      'PD MERCURY 1997-03-31T05:40:12.000Z 1997-05-16T19:20:06.000Z',
      'PD KETU 1997-05-16T19:20:06.000Z 1997-06-04T23:33:00.000Z',
      'PD VENUS 1997-06-04T23:33:00.000Z 1997-07-29T18:27:00.000Z',
      'AD MOON 1997-07-29T18:27:00.000Z 1999-01-28T15:27:00.000Z',
      'PD MOON 1997-07-29T18:27:00.000Z 1997-09-13T10:12:00.000Z',
      'PD MARS 1997-09-13T10:12:00.000Z 1997-10-15T09:13:30.000Z',
      'PD RAHU 1997-10-15T09:13:30.000Z 1998-01-05T13:34:30.000Z',
      'PD JUPITER 1998-01-05T13:34:30.000Z 1998-03-19T14:46:30.000Z',
      'PD SATURN 1998-03-19T14:46:30.000Z 1998-06-14T08:42:00.000Z',
      'PD MERCURY 1998-06-14T08:42:00.000Z 1998-08-30T23:28:30.000Z',
      'PD KETU 1998-08-30T23:28:30.000Z 1998-10-01T22:30:00.000Z',
      'PD VENUS 1998-10-01T22:30:00.000Z 1999-01-01T06:00:00.000Z',
      'PD SUN 1999-01-01T06:00:00.000Z 1999-01-28T15:27:00.000Z',
      'AD MARS 1999-01-28T15:27:00.000Z 2000-02-16T03:45:00.000Z',
      'PD MARS 1999-01-28T15:27:00.000Z 1999-02-20T00:22:03.000Z',
      'PD RAHU 1999-02-20T00:22:03.000Z 1999-04-18T13:00:45.000Z',
      'PD JUPITER 1999-04-18T13:00:45.000Z 1999-06-08T16:15:09.000Z',
      'PD SATURN 1999-06-08T16:15:09.000Z 1999-08-08T09:36:00.000Z',
      'PD MERCURY 1999-08-08T09:36:00.000Z 1999-10-01T17:32:33.000Z',
      'PD KETU 1999-10-01T17:32:33.000Z 1999-10-24T02:27:36.000Z',
      'PD VENUS 1999-10-24T02:27:36.000Z 1999-12-27T00:30:36.000Z',
      'PD SUN 1999-12-27T00:30:36.000Z 2000-01-15T04:43:30.000Z',
      'PD MOON 2000-01-15T04:43:30.000Z 2000-02-16T03:45:00.000Z'
    ];
    expect(lines).toEqual(expected);
  });

  it('attaches a diagnostic code on periodId collisions rather than throwing', () => {
    const mdId = buildDashaPeriodId(
      'MAHADASHA', Planet.SUN, '2000-01-01T00:00:00.000Z', '2010-01-01T00:00:00.000Z'
    );
    const duplicated = buildDashaPeriodId(
      'ANTARDASHA', Planet.SUN, '2000-01-01T00:00:00.000Z', '2001-01-01T00:00:00.000Z'
    );
    const diagnostics = collectDashaPeriodIdDiagnostics([
      { periodId: mdId, level: 'MAHADASHA' },
      { periodId: duplicated, level: 'ANTARDASHA', parentPeriodId: mdId },
      { periodId: duplicated, level: 'ANTARDASHA', parentPeriodId: mdId }
    ]);
    expect(diagnostics).toEqual([
      {
        code: DASHA_ID_COLLISION_CODE,
        periodId: duplicated,
        level: 'ANTARDASHA',
        occurrences: 2
      }
    ]);
    expect(collectDashaPeriodIdDiagnostics([])).toEqual([]);
  });

  it('mints canonical-period IDs: full and horizon-clipped timelines share periodIds', () => {
    const input = { birthDateTime: birthIso, moonSiderealLongitude: 312.5 };
    const full = calculateVimshottari(input);

    // Clip the horizon mid-way through the first AD of the second Mahadasha.
    const anchorMd = full.mahadashas[1];
    const anchorAd = anchorMd.antardashas[0];
    const until = new Date(
      (Date.parse(anchorAd.start) + Date.parse(anchorAd.end)) / 2
    ).toISOString();
    const clipped = calculateVimshottari({ ...input, until });

    const clippedMd = clipped.mahadashas[clipped.mahadashas.length - 1];
    expect(clippedMd.planet).toBe(anchorMd.planet);
    // Canonical-period identity: the horizon-clipped MD keeps the same
    // periodId as the unclipped canonical period even though its emitted
    // end is the horizon.
    expect(clippedMd.end).toBe(until);
    expect(clippedMd.periodId).toBe(anchorMd.periodId);

    // The same underlying AD keeps the same canonical periodId even though
    // its emitted interval is clipped at the horizon.
    const clippedAd = clippedMd.antardashas.find(ad => ad.periodId === anchorAd.periodId);
    expect(clippedAd).toBeDefined();
    expect(clippedAd!.end).toBe(until);
    expect(clippedAd!.parentPeriodId).toBe(anchorMd.periodId);
    // Proof of canonical (not emitted-interval) semantics: the ID differs
    // from one minted on the clipped emitted boundaries.
    expect(clippedAd!.periodId).not.toBe(buildDashaPeriodId(
      'ANTARDASHA', clippedAd!.planet, clippedAd!.start, clippedAd!.end
    ));
  });

  it('reports DASHA_ID_MISSING for missing or empty periodIds', () => {
    const diagnostics = collectDashaPeriodIdDiagnostics([
      { periodId: undefined, level: 'MAHADASHA' },
      { periodId: '  ', level: 'MAHADASHA' },
      { periodId: buildDashaPeriodId('ANTARDASHA', Planet.SUN, '2000-01-01T00:00:00.000Z', '2001-01-01T00:00:00.000Z'), level: 'ANTARDASHA' }
    ]);
    expect(diagnostics).toContainEqual({
      code: 'DASHA_ID_MISSING',
      level: 'MAHADASHA',
      occurrences: 2
    });
    expect(diagnostics).toContainEqual({
      code: 'DASHA_PARENT_ID_MISMATCH',
      level: 'ANTARDASHA',
      expectedParentLevel: 'MAHADASHA',
      reason: 'MISSING_PARENT',
      periodId: expect.any(String)
    });
  });

  it('reports parent-reference mismatches and same-ID-different-level collisions', () => {
    const mdId = buildDashaPeriodId('MAHADASHA', Planet.SUN, '2000-01-01T00:00:00.000Z', '2010-01-01T00:00:00.000Z');
    const adId = buildDashaPeriodId('ANTARDASHA', Planet.MOON, '2000-01-01T00:00:00.000Z', '2002-01-01T00:00:00.000Z');
    const diagnostics = collectDashaPeriodIdDiagnostics([
      { periodId: mdId, level: 'MAHADASHA' },
      // parentPeriodId points at an AD-level id, not an emitted MD id.
      { periodId: adId, level: 'ANTARDASHA', parentPeriodId: adId },
      // Same canonical string emitted at two different levels.
      { periodId: mdId, level: 'PRATYANTARDASHA', parentPeriodId: mdId }
    ]);
    expect(diagnostics).toContainEqual({
      code: 'DASHA_ID_LEVEL_COLLISION',
      periodId: mdId,
      levels: ['MAHADASHA', 'PRATYANTARDASHA'],
      occurrences: 2
    });
    expect(diagnostics).toContainEqual({
      code: 'DASHA_PARENT_ID_MISMATCH',
      level: 'ANTARDASHA',
      expectedParentLevel: 'MAHADASHA',
      reason: 'UNMATCHED_PARENT',
      periodId: adId,
      parentPeriodId: adId
    });
    expect(diagnostics).toContainEqual({
      code: 'DASHA_PARENT_ID_MISMATCH',
      level: 'PRATYANTARDASHA',
      expectedParentLevel: 'ANTARDASHA',
      reason: 'UNMATCHED_PARENT',
      periodId: mdId,
      parentPeriodId: mdId
    });
  });

  describe('clipped-level canonical identity', () => {
    const birth = '1990-01-01T00:00:00.000Z';
    const input = { birthDateTime: birth, moonSiderealLongitude: 312.5 };

    /** periodId format: DASHA:V1:{LEVEL}:{PLANET}:{startISO}:{endISO} */
    function canonicalBounds(periodId: string): { start: string; end: string } {
      // ISO instants are the only timestamp-shaped segments in the ID.
      const instants = periodId.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z/g) ?? [];
      const [start, end] = instants;
      if (!start || !end) throw new Error(`periodId missing canonical bounds: ${periodId}`);
      return { start, end };
    }

    it('mints the first MD periodId from canonical boundaries preceding birth', () => {
      const timeline = calculateVimshottari(input);
      const firstMd = timeline.mahadashas[0];
      // Emitted interval is birth-clipped; the ID identifies the canonical period.
      expect(firstMd.start).toBe(birth);
      const bounds = canonicalBounds(firstMd.periodId);
      expect(Date.parse(bounds.start)).toBeLessThan(Date.parse(birth));
      expect(bounds.end).toBe(firstMd.end);
    });

    it('mints the first AD periodId from canonical boundaries preceding birth', () => {
      const timeline = calculateVimshottari(input);
      const firstAd = timeline.mahadashas[0].antardashas[0];
      expect(firstAd.start).toBe(birth);
      const bounds = canonicalBounds(firstAd.periodId);
      expect(Date.parse(bounds.start)).toBeLessThan(Date.parse(birth));
      expect(firstAd.parentPeriodId).toBe(timeline.mahadashas[0].periodId);
    });

    it('mints the first PD periodId from canonical boundaries preceding birth', () => {
      const timeline = calculateVimshottari(input);
      const firstPd = timeline.mahadashas[0].antardashas[0].pratyantardashas[0];
      expect(firstPd.start).toBe(birth);
      const bounds = canonicalBounds(firstPd.periodId);
      expect(Date.parse(bounds.start)).toBeLessThan(Date.parse(birth));
      expect(firstPd.parentPeriodId).toBe(
        timeline.mahadashas[0].antardashas[0].periodId
      );
    });

    it('keeps canonical parent IDs resolving on horizon-clipped final MD/AD/PD', () => {
      const full = calculateVimshottari(input);
      const anchorMd = full.mahadashas[1];
      const anchorAd = anchorMd.antardashas[0];
      const until = new Date(
        (Date.parse(anchorAd.start) + Date.parse(anchorAd.end)) / 2
      ).toISOString();
      const clipped = calculateVimshottari({ ...input, until });

      const lastMd = clipped.mahadashas[clipped.mahadashas.length - 1];
      const lastAd = lastMd.antardashas[lastMd.antardashas.length - 1];
      const lastPd = lastAd.pratyantardashas[lastAd.pratyantardashas.length - 1];

      // Every emitted tail interval is clipped at the horizon while each
      // periodId still carries the unclipped canonical end.
      for (const node of [lastMd, lastAd, lastPd]) {
        expect(node.end).toBe(until);
        expect(Date.parse(canonicalBounds(node.periodId).end))
          .toBeGreaterThan(Date.parse(until));
      }

      // Parent chains still resolve to canonical parent periodIds after clipping.
      expect(lastAd.parentPeriodId).toBe(lastMd.periodId);
      expect(lastPd.parentPeriodId).toBe(lastAd.periodId);
      expect(lastMd.periodId).toBe(anchorMd.periodId);
      expect(lastAd.periodId).toBe(anchorAd.periodId);
      // The clipped AD's canonical parent is the same MD identity as in the
      // full timeline — clipping never rewrites parent references.
      expect(lastAd.parentPeriodId).toBe(anchorMd.periodId);
      const anchorPd = anchorAd.pratyantardashas.find(
        pd => pd.periodId === lastPd.periodId
      );
      expect(anchorPd).toBeDefined();
      expect(anchorPd!.parentPeriodId).toBe(anchorAd.periodId);
    });

    it('preserves periodIds for birth-clipped and interior periods across horizons', () => {
      const full = calculateVimshottari(input);
      const until = new Date(
        (Date.parse(full.mahadashas[0].start) +
          Date.parse(full.mahadashas[0].end)) / 2
      ).toISOString();
      const clipped = calculateVimshottari({ ...input, until });

      // Birth-clipped first MD/AD/PD keep identical periodIds in both timelines.
      expect(clipped.mahadashas[0].periodId).toBe(full.mahadashas[0].periodId);
      expect(clipped.mahadashas[0].antardashas[0].periodId)
        .toBe(full.mahadashas[0].antardashas[0].periodId);
      expect(clipped.mahadashas[0].antardashas[0].pratyantardashas[0].periodId)
        .toBe(full.mahadashas[0].antardashas[0].pratyantardashas[0].periodId);

      // Every clipped-timeline periodId resolves to a node in the full timeline.
      const fullIds = new Set(flattenIds(full));
      for (const id of flattenIds(clipped)) {
        expect(fullIds.has(id)).toBe(true);
      }
    });
  });

  describe('isCanonicalDashaPeriodId full-format validation', () => {
    const validId = buildDashaPeriodId(
      'MAHADASHA', Planet.SUN, '2000-01-01T00:00:00.000Z', '2006-01-01T00:00:00.000Z'
    );

    it('accepts a minted canonical ID and narrows it via asCanonicalDashaPeriodId', () => {
      expect(isCanonicalDashaPeriodId(validId)).toBe(true);
      expect(asCanonicalDashaPeriodId(validId)).toBe(validId);
      // Equivalent instants with explicit offsets remain valid; the ID is
      // never normalized.
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:ANTARDASHA:VENUS:2020-01-01T05:30:00+05:30:2022-01-01T05:30:00+05:30'
      )).toBe(true);
    });

    it('rejects non-strings, legacy resolver IDs, and prefix-only values', () => {
      expect(isCanonicalDashaPeriodId(undefined)).toBe(false);
      expect(isCanonicalDashaPeriodId(null)).toBe(false);
      expect(isCanonicalDashaPeriodId(42)).toBe(false);
      expect(isCanonicalDashaPeriodId('v2|VIMSHOTTARI|md|SUN|2000-01-01T00:00:00.000Z|2006-01-01T00:00:00.000Z')).toBe(false);
      expect(isCanonicalDashaPeriodId('DASHA:V1:')).toBe(false);
      expect(isCanonicalDashaPeriodId('DASHA:V1:INVALID')).toBe(false);
      expect(isCanonicalDashaPeriodId('DASHA:V2:MAHADASHA:SUN:2000-01-01T00:00:00.000Z:2006-01-01T00:00:00.000Z')).toBe(false);
    });

    it('rejects unsupported levels and unknown planets', () => {
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:SOOKSHMA:KETU:2000-01-01T00:00:00.000Z:2006-01-01T00:00:00.000Z'
      )).toBe(false);
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:MAHADASHA:PLUTO:2000-01-01T00:00:00.000Z:2006-01-01T00:00:00.000Z'
      )).toBe(false);
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:MAHADASHA::2000-01-01T00:00:00.000Z:2006-01-01T00:00:00.000Z'
      )).toBe(false);
    });

    it('rejects malformed or missing timestamps', () => {
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:MAHADASHA:SUN:not-a-date:2006-01-01T00:00:00.000Z'
      )).toBe(false);
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:MAHADASHA:SUN:2000-01-01:2006-01-01'
      )).toBe(false);
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:MAHADASHA:SUN:2000-13-01T00:00:00.000Z:2006-01-01T00:00:00.000Z'
      )).toBe(false);
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:MAHADASHA:SUN:2000-01-01T00:00:00.000Z'
      )).toBe(false);
      // Trailing segments are not silently ignored.
      expect(isCanonicalDashaPeriodId(`${validId}:extra`)).toBe(false);
    });

    it('rejects start >= end', () => {
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:MAHADASHA:SUN:2006-01-01T00:00:00.000Z:2000-01-01T00:00:00.000Z'
      )).toBe(false);
      expect(isCanonicalDashaPeriodId(
        'DASHA:V1:MAHADASHA:SUN:2000-01-01T00:00:00.000Z:2000-01-01T00:00:00.000Z'
      )).toBe(false);
    });
  });
});
