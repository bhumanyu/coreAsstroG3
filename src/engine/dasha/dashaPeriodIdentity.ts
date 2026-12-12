/**
 * Canonical Dasha Period Identity (producer-side metadata).
 *
 * Defines the versioned, deterministic period-ID format emitted by the
 * Vimshottari producer at the MD/AD/PD boundary-computation pass, plus the
 * diagnostic type attached when emitted IDs collide.
 *
 * ID format: DASHA:V1:{LEVEL}:{PLANET}:{startISO}:{endISO}
 * - Deterministic: derived solely from level, planet, and ISO boundaries.
 * - Versioned: the V1 segment allows future format evolution.
 * - Human-readable: planet and UTC instants are embedded verbatim.
 *
 * Sookshma and Prana periods intentionally carry no periodId: they are lazy
 * on-demand helpers computed by computeSookshmas/computePranas outside the
 * timeline boundary pass, so no canonical identity is emitted for them.
 */

import { Planet } from '../../types';

export type DashaPeriodLevel = 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';

export interface CanonicalDashaPeriodIdentity {
  readonly periodId: string;
  readonly level: DashaPeriodLevel;
  readonly planet: Planet;
  readonly start: string;             // ISO-8601 instant
  readonly end: string;               // ISO-8601 instant
  readonly parentPeriodId?: string;   // absent for MAHADASHA
}

export const DASHA_PERIOD_ID_VERSION = 'V1';
export const DASHA_PERIOD_ID_PREFIX = `DASHA:${DASHA_PERIOD_ID_VERSION}`;

/**
 * Diagnostic code attached (never thrown) when two emitted periods share a
 * periodId. Collisions indicate a producer defect; the timeline remains usable.
 */
export const DASHA_ID_COLLISION_CODE = 'DASHA_ID_COLLISION' as const;

export interface DashaPeriodIdentityDiagnostic {
  readonly code: typeof DASHA_ID_COLLISION_CODE;
  readonly periodId: string;
  readonly level: DashaPeriodLevel;
  readonly occurrences: number;
}

/**
 * Builds a canonical period ID from identity components. start/end must be
 * ISO-8601 instants (as produced by Date.prototype.toISOString()).
 */
export function buildDashaPeriodId(
  level: DashaPeriodLevel,
  planet: Planet,
  start: string,
  end: string
): string {
  return `${DASHA_PERIOD_ID_PREFIX}:${level}:${planet}:${start}:${end}`;
}

export interface PeriodIdBearing {
  readonly periodId?: string;
  readonly level: DashaPeriodLevel;
}

/**
 * Validates uniqueness of emitted periodId values. Returns one diagnostic per
 * duplicated ID; an empty array means all IDs are unique.
 */
export function collectDashaPeriodIdDiagnostics(
  periods: readonly PeriodIdBearing[]
): readonly DashaPeriodIdentityDiagnostic[] {
  const counts = new Map<string, { level: DashaPeriodLevel; occurrences: number }>();
  for (const period of periods) {
    if (typeof period.periodId !== 'string' || period.periodId.length === 0) {
      continue;
    }
    const entry = counts.get(period.periodId);
    if (entry) {
      entry.occurrences += 1;
    } else {
      counts.set(period.periodId, { level: period.level, occurrences: 1 });
    }
  }
  const diagnostics: DashaPeriodIdentityDiagnostic[] = [];
  for (const [periodId, entry] of counts) {
    if (entry.occurrences > 1) {
      diagnostics.push(Object.freeze({
        code: DASHA_ID_COLLISION_CODE,
        periodId,
        level: entry.level,
        occurrences: entry.occurrences
      }));
    }
  }
  return Object.freeze(diagnostics);
}
