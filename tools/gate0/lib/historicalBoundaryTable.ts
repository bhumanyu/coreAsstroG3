import { createHash } from 'node:crypto';

export type HistoricalBoundaryRow = readonly [id: string, longitude: string];

export const HISTORICAL_BOUNDARY_TABLE_SHA256 =
  '1c31315b1b4e89a86768015b5d7e6ab9cfdc6b83b43ef63a428e703eca7127ad';

// Frozen pre-fix evidence from boundary-vectors.v1.json; do not regenerate or edit.
export const HISTORICAL_BOUNDARY_TABLE = [
  ['PADA-BOUNDARY-10', '30'], ['PADA-BOUNDARY-11', '33.333333'], ['PADA-BOUNDARY-12', '36.666667'],
  ['PADA-BOUNDARY-22', '70'], ['PADA-BOUNDARY-23', '73.333333'], ['PADA-BOUNDARY-24', '76.666667'],
  ['PADA-BOUNDARY-34', '110'], ['PADA-BOUNDARY-35', '113.333333'], ['PADA-BOUNDARY-36', '116.666667'],
  ['PADA-BOUNDARY-46', '150'], ['PADA-BOUNDARY-47', '153.333333'], ['PADA-BOUNDARY-48', '156.666667'],
  ['PADA-BOUNDARY-58', '190'], ['PADA-BOUNDARY-59', '193.333333'], ['PADA-BOUNDARY-60', '196.666667'],
  ['PADA-BOUNDARY-70', '230'], ['PADA-BOUNDARY-71', '233.333333'], ['PADA-BOUNDARY-72', '236.666667'],
  ['PADA-BOUNDARY-82', '270'], ['PADA-BOUNDARY-83', '273.333333'], ['PADA-BOUNDARY-84', '276.666667'],
  ['PADA-BOUNDARY-94', '310'], ['PADA-BOUNDARY-95', '313.333333'], ['PADA-BOUNDARY-96', '316.666667'],
  ['PADA-BOUNDARY-106', '350'], ['PADA-BOUNDARY-107', '353.333333'], ['PADA-BOUNDARY-108', '356.666667']
] as const satisfies readonly HistoricalBoundaryRow[];

export function assertHistoricalBoundaryTableIntegrity(
  rows: readonly HistoricalBoundaryRow[]
): void {
  const ids = rows.map(([id]) => id);
  const idSet = new Set(ids);
  const expectedIds = Array.from(
    { length: 27 },
    (_, index) => `PADA-BOUNDARY-${10 + Math.floor(index / 3) * 12 + index % 3}`
  );
  const hash = createHash('sha256')
    .update(JSON.stringify(rows), 'utf8')
    .digest('hex');

  if (
    rows.length !== 27
    || idSet.size !== 27
    || ids.some(id => !/^PADA-BOUNDARY-\d+$/.test(id))
    || expectedIds.some(id => !idSet.has(id))
    || hash !== HISTORICAL_BOUNDARY_TABLE_SHA256
  ) {
    throw new Error('The frozen historical boundary table failed its 27-ID, sequence, or SHA-256 integrity check.');
  }
}
