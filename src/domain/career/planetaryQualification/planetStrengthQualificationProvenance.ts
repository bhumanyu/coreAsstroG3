import { Planet } from '../../../types';
import type { PlanetFactorKind, PlanetStrengthProvenance } from './planetStrengthQualificationTypes';
import { PLANET_QUALIFICATION_RULES, RAHU_DIGNITY_CONVENTION } from './planetStrengthQualificationRules';

/** Detached immutable copy of canonical JSON-like source records. */
export function immutableCopy<T>(value: T): T {
  if (Array.isArray(value)) return Object.freeze(value.map(item => immutableCopy(item))) as T;
  if (value !== null && typeof value === 'object') {
    return Object.freeze(Object.fromEntries(Object.keys(value).sort().map(key =>
      [key, immutableCopy((value as Record<string, unknown>)[key])])) ) as T;
  }
  return value;
}

export function planetSource(planet: Planet, kind: PlanetFactorKind, path: string): PlanetStrengthProvenance {
  return Object.freeze({
    sourceId: `PQ_SOURCE:D1:${planet}:${encodeURIComponent(path)}`,
    planet, chart: 'D1', path, ruleId: PLANET_QUALIFICATION_RULES[kind], c11Eligible: false,
    ...(planet === Planet.RAHU && kind === 'DIGNITY' ? { convention: RAHU_DIGNITY_CONVENTION } : {})
  });
}
