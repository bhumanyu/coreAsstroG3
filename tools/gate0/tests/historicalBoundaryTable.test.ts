import { describe, expect, it } from 'vitest';
import {
  assertHistoricalBoundaryTableIntegrity,
  HISTORICAL_BOUNDARY_TABLE
} from '../lib/historicalBoundaryTable.ts';
import type { HistoricalBoundaryRow } from '../lib/historicalBoundaryTable.ts';

describe('frozen historical boundary table', () => {
  it('accepts the provenance table and rejects duplicate IDs', () => {
    expect(() => assertHistoricalBoundaryTableIntegrity(HISTORICAL_BOUNDARY_TABLE)).not.toThrow();

    const duplicated = [...HISTORICAL_BOUNDARY_TABLE];
    duplicated[1] = duplicated[0];
    expect(() => assertHistoricalBoundaryTableIntegrity(duplicated)).toThrow(/integrity check/);
  });

  it('rejects reordered rows and edited longitudes', () => {
    const reordered: HistoricalBoundaryRow[] = [...HISTORICAL_BOUNDARY_TABLE];
    [reordered[0], reordered[1]] = [reordered[1], reordered[0]];
    expect(() => assertHistoricalBoundaryTableIntegrity(reordered)).toThrow(/integrity check/);

    const editedLongitude: HistoricalBoundaryRow[] = [...HISTORICAL_BOUNDARY_TABLE];
    editedLongitude[0] = [editedLongitude[0][0], '30.000001'];
    expect(() => assertHistoricalBoundaryTableIntegrity(editedLongitude)).toThrow(/integrity check/);
  });
});
