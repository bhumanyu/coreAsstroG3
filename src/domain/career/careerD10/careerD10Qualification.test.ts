import {
  describe,
  expect,
  it
} from 'vitest';

import {
  resolveCareerD10Qualification
} from './careerD10Qualification';

import {
  chartAvailable,
  chartStructureAvailable,
  dimensionEvidenceAvailable,
  hasNatalCareerPromise,
  getCanonicalD10Facts,
  getCanonicalD10FactDiagnostics,
  isD10DataAvailable,
  usableEvidenceAvailable,
  resolveD10PlanetDirection,
  resolveD10Direction,
  resolveD10DirectionAssessment,
  resolveD10Effect,
  resolveD10Strength,
  qualifyNatalCareerWithD10,
  evaluateDimensionQualification
} from './careerD10QualificationRules';

import type {
  CareerD10Context,
  CareerD10PlanetContext,
  CareerD10HouseContext
} from './careerD10QualificationTypes';

import type {
  CareerPlanetaryCondition
} from '../careerPlanetaryCondition';

import type {
  CareerDashaActivationEffect,
  CareerDashaActivationDirection,
  CareerDashaActivationStrength
} from '../careerDasha';

import type {
  CareerExpression
} from '../careerExpression';

import { Planet } from '../../../types';

// Helper to create empty expressions array for tests
const emptyExpressions: readonly CareerExpression[] = Object.freeze([]);

describe('careerD10QualificationRules', () => {
  it('B03: golden matrix covers positive, conflicting, unavailable D10 without NEUTRAL promise promotion', () => {
    const baseContext: CareerD10Context = {
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      natalPrimarySupport: 5,
      natalPrimaryChallenge: 0,
      d10Available: true,
      d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
      d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
      expressions: emptyExpressions
    };

    const positive = resolveCareerD10Qualification(baseContext);
    expect(positive).toMatchObject({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      d10Effect: 'REINFORCES',
      d10Direction: 'SUPPORT',
      d10Strength: 'VERY_STRONG',
      qualifiedDirection: 'SUPPORT',
      qualifiedStrength: 'VERY_STRONG',
      natalPromisePreserved: true
    });
    expect(positive.diagnostics?.some(item => item.code === 'D10_FACT_CONDITION_CONFLICT')).toBe(false);

    const conflicting = resolveCareerD10Qualification({
      ...baseContext,
      d10Planets: [
        { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
        { planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] }
      ]
    });
    expect(conflicting).toMatchObject({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      d10Effect: 'UNAVAILABLE',
      d10Direction: 'UNAVAILABLE',
      d10Strength: 'UNDETERMINED',
      qualifiedDirection: 'SUPPORT',
      qualifiedStrength: 'STRONG',
      natalPromisePreserved: true
    });
    expect(conflicting.diagnostics?.some(item => item.code === 'D10_FACT_CONDITION_CONFLICT')).toBe(true);

    const unavailable = resolveCareerD10Qualification({
      ...baseContext,
      d10Available: false,
      d10Houses: [],
      d10Planets: []
    });
    expect(unavailable).toMatchObject({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      d10Effect: 'UNAVAILABLE',
      d10Direction: 'UNAVAILABLE',
      d10Strength: 'UNDETERMINED',
      qualifiedDirection: 'SUPPORT',
      qualifiedStrength: 'STRONG',
      natalPromisePreserved: true
    });

    // Helper-level contract only: production rejects NEUTRAL natal promise before this helper.
    expect(resolveD10Effect('NEUTRAL', 'SUPPORT', baseContext)).toBe('QUALIFIES');
    const neutralProductionContext = { ...baseContext, natalDirection: 'NEUTRAL' as const };
    expect(resolveCareerD10Qualification(neutralProductionContext)).toMatchObject({
      natalDirection: 'NEUTRAL',
      d10Effect: 'INSUFFICIENT_DATA',
      d10Direction: 'UNDETERMINED',
      d10Strength: 'UNDETERMINED',
      qualifiedDirection: 'UNDETERMINED',
      natalPromisePreserved: true
    });
  });

  it('keeps canonical planet precedence and reports differing lord condition', () => {
    const result = resolveCareerD10Qualification({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      natalPrimarySupport: 5,
      natalPrimaryChallenge: 0,
      d10Available: true,
      d10Houses: [{
        house: 10,
        role: 'PRIMARY',
        occupied: true,
        lord: Planet.MERCURY,
        lordCondition: 'WEAK',
        tenants: [],
        tenantConditions: []
      }],
      d10Planets: [{
        planet: Planet.MERCURY,
        condition: 'STRONG',
        d10House: 10,
        natalHouse: 1,
        relatedHouses: [10]
      }],
      expressions: emptyExpressions
    });

    expect(result.d10Direction).toBe('SUPPORT');
    expect(result.diagnostics).toContainEqual({
      code: 'D10_FACT_CONDITION_CONFLICT',
      planet: Planet.MERCURY,
      house: 10,
      canonicalSource: 'planet',
      canonicalCondition: 'STRONG',
      conflictingSource: 'lord',
      conflictingCondition: 'WEAK'
    });
  });

  it('reports lord/planet and same-source conflicts regardless of input order', () => {
    const baseContext: CareerD10Context = {
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      natalPrimarySupport: 5,
      natalPrimaryChallenge: 0,
      d10Available: true,
      d10Houses: [{
        house: 10,
        role: 'PRIMARY',
        occupied: true,
        lord: Planet.MERCURY,
        lordCondition: 'WEAK',
        tenants: [],
        tenantConditions: []
      }],
      d10Planets: [{
        planet: Planet.MERCURY,
        condition: 'STRONG',
        d10House: 10,
        natalHouse: 1,
        relatedHouses: [10]
      }],
      expressions: emptyExpressions
    };

    const result = resolveCareerD10Qualification(baseContext);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: 'D10_FACT_CONDITION_CONFLICT',
      canonicalSource: 'planet',
      canonicalCondition: 'STRONG',
      conflictingSource: 'lord',
      conflictingCondition: 'WEAK'
    }));

    for (const conditions of [
      ['WEAK', 'STRONG'],
      ['STRONG', 'WEAK']
    ] as const) {
      const sameSourceResult = resolveCareerD10Qualification({
        ...baseContext,
        d10Houses: [],
        d10Planets: conditions.map(condition => ({
          planet: Planet.MERCURY,
          condition,
          d10House: 10,
          natalHouse: 1,
          relatedHouses: [10]
        }))
      });
      expect(sameSourceResult.diagnostics).toContainEqual(expect.objectContaining({
        code: 'D10_FACT_CONDITION_CONFLICT',
        canonicalSource: 'planet',
        conflictingSource: 'planet'
      }));
    }
  });

  it('canonicalizes same-source condition conflicts to INSUFFICIENT_DATA independent of input order', () => {
    const makeContext = (conditions: readonly ('WEAK' | 'STRONG')[]): CareerD10Context => ({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      natalPrimarySupport: 5,
      natalPrimaryChallenge: 0,
      d10Available: true,
      d10Houses: [],
      d10Planets: conditions.map(condition => ({
        planet: Planet.MERCURY,
        condition,
        d10House: 10,
        natalHouse: 1,
        relatedHouses: [10]
      })),
      expressions: emptyExpressions
    });

    const first = makeContext(['WEAK', 'STRONG']);
    const permuted = makeContext(['STRONG', 'WEAK']);

    expect(getCanonicalD10Facts(first)).toEqual(getCanonicalD10Facts(permuted));
    expect(getCanonicalD10Facts(first)[0].condition).toBe('INSUFFICIENT_DATA');
    expect(getCanonicalD10FactDiagnostics(first)).toEqual(getCanonicalD10FactDiagnostics(permuted));
    expect(getCanonicalD10FactDiagnostics(first)[0]).toMatchObject({
      canonicalCondition: 'INSUFFICIENT_DATA',
      conflictingSource: 'planet',
      conflictingConditions: ['STRONG', 'WEAK']
    });
  });

  it('does not use same-source conflicting indicators to force a dimension direction', () => {
    const context: CareerD10Context = {
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      natalPrimarySupport: 5,
      natalPrimaryChallenge: 0,
      d10Available: true,
      d10Houses: [
        { house: 10, role: 'PRIMARY', occupied: false, lord: Planet.SATURN, lordCondition: 'UNAVAILABLE', tenants: [], tenantConditions: [] },
        { house: 11, role: 'SUPPORTING', occupied: false, lord: Planet.VENUS, lordCondition: 'UNAVAILABLE', tenants: [], tenantConditions: [] }
      ],
      d10Planets: [
        { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
        { planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] },
        { planet: Planet.JUPITER, condition: 'WEAK', d10House: 11, natalHouse: 1, relatedHouses: [11] }
      ],
      expressions: emptyExpressions
    };

    const result = evaluateDimensionQualification('LEADERSHIP', context);

    expect(result.dimensionCoverage).toEqual({
      resolvedIndicatorCount: 1,
      configuredIndicatorCount: 6
    });
    expect(result).toMatchObject({
      matched: false,
      direction: 'UNAVAILABLE',
      sourceIds: []
    });
  });

  describe('hasNatalCareerPromise', () => {
    it('returns false for UNAVAILABLE natal direction', () => {
      expect(hasNatalCareerPromise('UNAVAILABLE', 'STRONG')).toBe(false);
    });

    it('returns false for NEUTRAL natal direction', () => {
      expect(hasNatalCareerPromise('NEUTRAL', 'STRONG')).toBe(false);
    });

    it('returns false for UNDETERMINED natal strength', () => {
      expect(hasNatalCareerPromise('SUPPORT', 'UNDETERMINED')).toBe(false);
    });

    it('returns true for SUPPORT natal direction', () => {
      expect(hasNatalCareerPromise('SUPPORT', 'STRONG')).toBe(true);
    });

    it('returns true for MIXED natal direction', () => {
      expect(hasNatalCareerPromise('MIXED', 'MODERATE')).toBe(true);
    });

    it('returns true for CHALLENGE natal direction (CHALLENGE is an established state)', () => {
      expect(hasNatalCareerPromise('CHALLENGE', 'WEAK')).toBe(true);
    });
  });

  describe('isD10DataAvailable', () => {
    it('returns false when d10Available is false', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: false,
        d10Houses: [],
        d10Planets: [],
        expressions: emptyExpressions
      };
      expect(isD10DataAvailable(context)).toBe(false);
    });

    it('returns false when d10Houses is empty', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      expect(isD10DataAvailable(context)).toBe(false);
    });

    it('returns false when d10Planets is empty', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [],
        expressions: emptyExpressions
      };
      expect(isD10DataAvailable(context)).toBe(false);
    });

    it('returns true when all D10 data is present', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      expect(isD10DataAvailable(context)).toBe(true);
    });

    it('keeps chart structure available when all conditions are unavailable', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'UNAVAILABLE', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      expect(chartStructureAvailable(context)).toBe(true);
      expect(chartAvailable(context)).toBe(true);
      expect(isD10DataAvailable(context)).toBe(true);
      expect(usableEvidenceAvailable(context)).toBe(false);
      expect(resolveD10Direction(context)).toBe('UNAVAILABLE');
    });

    it('keeps chart available when positions exist but every condition is INSUFFICIENT_DATA', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          {
            house: 10,
            role: 'PRIMARY',
            occupied: true,
            lord: Planet.SUN,
            lordCondition: 'INSUFFICIENT_DATA',
            tenants: [],
            tenantConditions: []
          }
        ],
        d10Planets: [
          {
            planet: Planet.SUN,
            condition: 'INSUFFICIENT_DATA',
            d10House: 10,
            natalHouse: 1,
            relatedHouses: [10]
          }
        ],
        expressions: emptyExpressions
      };

      expect(chartStructureAvailable(context)).toBe(true);
      expect(resolveD10Direction(context)).toBe('UNAVAILABLE');
    });
  });

  describe('resolveD10PlanetDirection', () => {
    it('returns UNAVAILABLE for UNAVAILABLE condition', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'UNAVAILABLE',
        d10House: 10,
        natalHouse: 1,
        relatedHouses: [10]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('UNAVAILABLE');
    });

    it('returns CHALLENGE for AFFLICTED condition in PRIMARY house', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'AFFLICTED',
        d10House: 10,
        natalHouse: 1,
        relatedHouses: [10]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('CHALLENGE');
    });

    it('returns CHALLENGE for WEAK condition in PRIMARY house', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'WEAK',
        d10House: 10,
        natalHouse: 1,
        relatedHouses: [10]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('CHALLENGE');
    });

    it('returns SUPPORT for STRONG condition in PRIMARY house', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'STRONG',
        d10House: 10,
        natalHouse: 1,
        relatedHouses: [10]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('SUPPORT');
    });

    it('returns NEUTRAL for MODERATE condition in PRIMARY house', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'MODERATE',
        d10House: 10,
        natalHouse: 1,
        relatedHouses: [10]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('NEUTRAL');
    });

    it('CHALLENGE in SUPPORTING house becomes NEUTRAL (house moderates)', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'WEAK',
        d10House: 6,
        natalHouse: 1,
        relatedHouses: [6]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('NEUTRAL');
    });

    it('SUPPORT in SUPPORTING house remains SUPPORT', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'STRONG',
        d10House: 6,
        natalHouse: 1,
        relatedHouses: [6]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('SUPPORT');
    });

    it('MODERATE in SUPPORTING house becomes SUPPORT (house amplifies)', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'MODERATE',
        d10House: 6,
        natalHouse: 1,
        relatedHouses: [6]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('SUPPORT');
    });

    it('SUPPORT in CHALLENGING house becomes NEUTRAL (house moderates)', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'STRONG',
        d10House: 8,
        natalHouse: 1,
        relatedHouses: [8]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('NEUTRAL');
    });

    it('CHALLENGE in CHALLENGING house remains CHALLENGE', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'WEAK',
        d10House: 8,
        natalHouse: 1,
        relatedHouses: [8]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('CHALLENGE');
    });

    it('MODERATE in CHALLENGING house becomes CHALLENGE (house amplifies)', () => {
      const planetContext: CareerD10PlanetContext = {
        planet: Planet.SUN,
        condition: 'MODERATE',
        d10House: 8,
        natalHouse: 1,
        relatedHouses: [8]
      };
      expect(resolveD10PlanetDirection(planetContext)).toBe('CHALLENGE');
    });

    it.each([
      ['PRIMARY', 10, 'NEUTRAL'],
      ['SUPPORTING', 6, 'SUPPORT'],
      ['CHALLENGING', 8, 'CHALLENGE']
    ] as const)(
      'pins the versioned MODERATE mapping for %s role',
      (_role, house, expected) => {
        expect(resolveD10PlanetDirection({
          planet: Planet.SUN,
          condition: 'MODERATE',
          d10House: house,
          natalHouse: 1,
          relatedHouses: [house]
        })).toBe(expected);
      }
    );
  });

  describe('resolveD10Direction', () => {
    it('returns UNAVAILABLE when D10 data is unavailable', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: false,
        d10Houses: [],
        d10Planets: [],
        expressions: emptyExpressions
      };
      expect(resolveD10Direction(context)).toBe('UNAVAILABLE');
    });

    it('does not resolve all-missing evidence as NEUTRAL', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'UNAVAILABLE', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'INSUFFICIENT_DATA', d10House: 10, natalHouse: 1, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };

      expect(resolveD10DirectionAssessment(context)).toEqual({
        direction: 'UNAVAILABLE',
        evaluatedTiers: []
      });
    });

    it('resolves assessed no-direction evidence to NEUTRAL', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'NEUTRAL', tenants: [], tenantConditions: [] },
          { house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MOON, lordCondition: 'NEUTRAL', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'NEUTRAL', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MOON, condition: 'NEUTRAL', d10House: 6, natalHouse: 4, relatedHouses: [6] }
        ],
        expressions: emptyExpressions
      };

      expect(resolveD10DirectionAssessment(context)).toEqual({
        direction: 'NEUTRAL',
        evaluatedTiers: ['PRIMARY', 'SECONDARY']
      });
    });

    it('records assessed secondary-neutral evidence when primary evidence is missing', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'UNAVAILABLE', tenants: [], tenantConditions: [] },
          { house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MOON, lordCondition: 'NEUTRAL', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'UNAVAILABLE', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MOON, condition: 'NEUTRAL', d10House: 6, natalHouse: 4, relatedHouses: [6] }
        ],
        expressions: emptyExpressions
      };

      expect(resolveD10DirectionAssessment(context)).toEqual({
        direction: 'NEUTRAL',
        evaluatedTiers: ['SECONDARY']
      });
    });

    it('PRIMARY evidence overrides SECONDARY/MODIFIER (hierarchical)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          // Multiple SECONDARY/MODIFIER challenges should not override PRIMARY support
          { planet: Planet.MOON, condition: 'WEAK', d10House: 8, natalHouse: 4, relatedHouses: [8] },
          { planet: Planet.MARS, condition: 'WEAK', d10House: 12, natalHouse: 1, relatedHouses: [12] },
          { planet: Planet.JUPITER, condition: 'WEAK', d10House: 5, natalHouse: 9, relatedHouses: [5] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Direction(context)).toBe('SUPPORT');
    });

    it('PRIMARY CHALLENGE overrides SECONDARY/MODIFIER support (hierarchical)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          // Multiple SECONDARY/MODIFIER supports should not override PRIMARY challenge
          { planet: Planet.MOON, condition: 'STRONG', d10House: 6, natalHouse: 4, relatedHouses: [6] },
          { planet: Planet.MARS, condition: 'STRONG', d10House: 2, natalHouse: 1, relatedHouses: [2] },
          { planet: Planet.JUPITER, condition: 'STRONG', d10House: 5, natalHouse: 9, relatedHouses: [5] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Direction(context)).toBe('CHALLENGE');
    });

    it('SECONDARY evidence used when PRIMARY is NEUTRAL (hierarchical)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'MODERATE', tenants: [], tenantConditions: [] },
          { house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MOON, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'MODERATE', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MOON, condition: 'STRONG', d10House: 6, natalHouse: 4, relatedHouses: [6] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Direction(context)).toBe('SUPPORT');
    });

    it('MODIFIER evidence used when PRIMARY and SECONDARY are NEUTRAL (hierarchical)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'MODERATE', tenants: [], tenantConditions: [] },
          { house: 5, role: 'NEUTRAL', occupied: true, lord: Planet.JUPITER, lordCondition: 'MODERATE', tenants: [Planet.MARS], tenantConditions: ['STRONG'] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'MODERATE', d10House: 10, natalHouse: 1, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Direction(context)).toBe('SUPPORT');
    });

    it('returns NEUTRAL when all levels are NEUTRAL', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'MODERATE', tenants: [], tenantConditions: [] },
          { house: 5, role: 'NEUTRAL', occupied: true, lord: Planet.JUPITER, lordCondition: 'MODERATE', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'MODERATE', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.JUPITER, condition: 'MODERATE', d10House: 5, natalHouse: 9, relatedHouses: [5] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Direction(context)).toBe('NEUTRAL');
    });

    it('PRIMARY returns MIXED when equal support and challenge evidence', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] },
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.MOON, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MOON, condition: 'WEAK', d10House: 10, natalHouse: 4, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Direction(context)).toBe('MIXED');
    });

    it('no double counting: 10th lord in d10Planets at same house counts once', () => {
      // Context where SUN is both the 10th lord AND appears in d10Planets at d10House: 10
      const contextWithDuplicate: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };

      // Context expressing the same fact once (only as lord, plus a different planet to satisfy d10Planets requirement)
      const contextWithoutDuplicate: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.MOON, condition: 'MODERATE', d10House: 6, natalHouse: 4, relatedHouses: [6] }
        ],
        expressions: emptyExpressions
      };

      const directionWithDuplicate = resolveD10Direction(contextWithDuplicate);
      const directionWithoutDuplicate = resolveD10Direction(contextWithoutDuplicate);
      const strengthWithDuplicate = resolveD10Strength('STRONG', directionWithDuplicate, contextWithDuplicate);
      const strengthWithoutDuplicate = resolveD10Strength('STRONG', directionWithoutDuplicate, contextWithoutDuplicate);

      // Both should produce the same result since the duplicate is deduped
      expect(directionWithDuplicate).toBe('SUPPORT');
      expect(directionWithoutDuplicate).toBe('SUPPORT');
      expect(strengthWithDuplicate).toBe(strengthWithoutDuplicate);
    });

    it('adversarial duplicate test: duplicate counting would change MIXED → SUPPORT', () => {
      // Test where duplicate Sun facts would flip the result from MIXED to SUPPORT
      // With deduplication: Sun STRONG + Moon WEAK → MIXED
      // Without deduplication (if Sun counted twice): Sun STRONG + Sun STRONG + Moon WEAK → SUPPORT

      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] },
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.MOON, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MOON, condition: 'WEAK', d10House: 10, natalHouse: 4, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };

      const direction = resolveD10Direction(context);

      // With proper deduplication, this should be MIXED (1 STRONG, 1 WEAK)
      // If Sun were counted twice (lord + planet), it would be SUPPORT (2 STRONG, 1 WEAK)
      expect(direction).toBe('MIXED');
    });

    it('tenant and planet position are distinct evidence types', () => {
      // Test that tenant (MODIFIER) and planet position (PRIMARY) are not deduplicated
      // Moon as tenant of house 10 (MODIFIER) should be separate from Moon as planet in house 10 (PRIMARY)

      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [Planet.MOON], tenantConditions: ['STRONG'] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MOON, condition: 'STRONG', d10House: 10, natalHouse: 4, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };

      const direction = resolveD10Direction(context);

      // Moon appears twice: once as tenant (MODIFIER), once as planet (PRIMARY)
      // Since they have different roles, they should both count
      // Primary: Sun STRONG, Moon STRONG → SUPPORT
      // The tenant Moon is MODIFIER and should not override PRIMARY
      expect(direction).toBe('SUPPORT');
    });

    it('modifier tenants cannot flip decisive PRIMARY direction', () => {
      // PRIMARY 10L STRONG + several WEAK tenants stays SUPPORT-directed
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [Planet.MOON, Planet.MARS], tenantConditions: ['WEAK', 'WEAK'] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };
      // Tenants are MODIFIER evidence, should not override PRIMARY support
      expect(resolveD10Direction(context)).toBe('SUPPORT');
    });


  });

  describe('resolveD10Effect', () => {
    it('returns UNAVAILABLE when D10 data is unavailable', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: false,
        d10Houses: [],
        d10Planets: [],
        expressions: emptyExpressions
      };
      expect(resolveD10Effect('SUPPORT', 'SUPPORT', context)).toBe('UNAVAILABLE');
    });

    it('returns INSUFFICIENT_DATA when natal direction is UNAVAILABLE', () => {
      const context: CareerD10Context = {
        natalDirection: 'UNAVAILABLE',
        natalStrength: 'UNDETERMINED',
        natalPrimarySupport: 0,
        natalPrimaryChallenge: 0,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      expect(resolveD10Effect('UNAVAILABLE', 'SUPPORT', context)).toBe('INSUFFICIENT_DATA');
    });

    it('returns REINFORCES when natal SUPPORT and D10 SUPPORT', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      expect(resolveD10Effect('SUPPORT', 'SUPPORT', context)).toBe('REINFORCES');
    });

    it('returns WEAKENS when natal SUPPORT and D10 CHALLENGE', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      expect(resolveD10Effect('SUPPORT', 'CHALLENGE', context)).toBe('WEAKENS');
    });

    it('returns QUALIFIES when natal CHALLENGE and D10 SUPPORT (preserves natal)', () => {
      const context: CareerD10Context = {
        natalDirection: 'CHALLENGE',
        natalStrength: 'WEAK',
        natalPrimarySupport: 2,
        natalPrimaryChallenge: 5,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      expect(resolveD10Effect('CHALLENGE', 'SUPPORT', context)).toBe('QUALIFIES');
    });

    it('returns CONFLICTS when natal CHALLENGE and D10 CHALLENGE', () => {
      const context: CareerD10Context = {
        natalDirection: 'CHALLENGE',
        natalStrength: 'WEAK',
        natalPrimarySupport: 2,
        natalPrimaryChallenge: 5,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      expect(resolveD10Effect('CHALLENGE', 'CHALLENGE', context)).toBe('CONFLICTS');
    });

    it('helper-only: returns QUALIFIES for NEUTRAL and D10 SUPPORT', () => {
      const context: CareerD10Context = {
        natalDirection: 'NEUTRAL',
        natalStrength: 'MODERATE',
        natalPrimarySupport: 3,
        natalPrimaryChallenge: 3,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      expect(resolveD10Effect('NEUTRAL', 'SUPPORT', context)).toBe('QUALIFIES');
    });
  });

  describe('resolveD10Strength', () => {
    it('returns UNDETERMINED when D10 data is unavailable', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: false,
        d10Houses: [],
        d10Planets: [],
        expressions: emptyExpressions
      };
      expect(resolveD10Strength('STRONG', 'SUPPORT', context)).toBe('UNDETERMINED');
    });

    it('returns VERY_STRONG when PRIMARY house lord is STRONG and outweighs weak', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Strength('STRONG', 'SUPPORT', context)).toBe('VERY_STRONG');
    });

    it('returns VERY_STRONG when PRIMARY house lord is STRONG with some weak present', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] },
          { house: 8, role: 'CHALLENGING', occupied: true, lord: Planet.MARS, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MARS, condition: 'WEAK', d10House: 8, natalHouse: 1, relatedHouses: [8] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Strength('STRONG', 'SUPPORT', context)).toBe('VERY_STRONG');
    });

    it('returns STRONG when multiple SUPPORTING houses are STRONG', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MOON, lordCondition: 'STRONG', tenants: [], tenantConditions: [] },
          { house: 2, role: 'SUPPORTING', occupied: true, lord: Planet.MARS, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.MOON, condition: 'STRONG', d10House: 6, natalHouse: 4, relatedHouses: [6] },
          { planet: Planet.MARS, condition: 'STRONG', d10House: 2, natalHouse: 1, relatedHouses: [2] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Strength('STRONG', 'SUPPORT', context)).toBe('STRONG');
    });

    it('returns MODERATE when single SUPPORTING house is STRONG (deduped lord+planet)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MOON, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.MOON, condition: 'STRONG', d10House: 6, natalHouse: 4, relatedHouses: [6] }
        ],
        expressions: emptyExpressions
      };
      // With deduplication, this counts as one STRONG secondary evidence, which yields MODERATE
      expect(resolveD10Strength('STRONG', 'SUPPORT', context)).toBe('MODERATE');
    });

    it('returns VERY_WEAK when PRIMARY house lord is WEAK and outweighs strong', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Strength('STRONG', 'CHALLENGE', context)).toBe('VERY_WEAK');
    });

    it('returns VERY_WEAK when PRIMARY house lord is WEAK with some strong present', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'WEAK', tenants: [], tenantConditions: [] },
          { house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MARS, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MARS, condition: 'STRONG', d10House: 6, natalHouse: 1, relatedHouses: [6] }
        ],
        expressions: emptyExpressions
      };
      expect(resolveD10Strength('STRONG', 'CHALLENGE', context)).toBe('VERY_WEAK');
    });
  });

  describe('qualifyNatalCareerWithD10', () => {
    it('returns UNAVAILABLE when natal direction is UNAVAILABLE', () => {
      const context: CareerD10Context = {
        natalDirection: 'UNAVAILABLE',
        natalStrength: 'UNDETERMINED',
        natalPrimarySupport: 0,
        natalPrimaryChallenge: 0,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      const result = qualifyNatalCareerWithD10('UNAVAILABLE', 'UNDETERMINED', 'SUPPORT', 'STRONG', context);
      expect(result.qualifiedDirection).toBe('UNAVAILABLE');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('preserves natal when D10 data is unavailable', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: false,
        d10Houses: [],
        d10Planets: [],
        expressions: emptyExpressions
      };
      const result = qualifyNatalCareerWithD10('SUPPORT', 'STRONG', 'UNAVAILABLE', 'UNDETERMINED', context);
      expect(result.qualifiedDirection).toBe('SUPPORT');
      expect(result.qualifiedStrength).toBe('STRONG');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('preserves CHALLENGE when natal is CHALLENGE regardless of D10 SUPPORT', () => {
      const context: CareerD10Context = {
        natalDirection: 'CHALLENGE',
        natalStrength: 'WEAK',
        natalPrimarySupport: 2,
        natalPrimaryChallenge: 5,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      const result = qualifyNatalCareerWithD10('CHALLENGE', 'WEAK', 'SUPPORT', 'STRONG', context);
      expect(result.qualifiedDirection).toBe('CHALLENGE');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('returns SUPPORT when natal SUPPORT and D10 SUPPORT', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      const result = qualifyNatalCareerWithD10('SUPPORT', 'STRONG', 'SUPPORT', 'STRONG', context);
      expect(result.qualifiedDirection).toBe('SUPPORT');
      expect(result.qualifiedStrength).toBe('STRONG');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('returns MIXED when natal SUPPORT and D10 CHALLENGE', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      const result = qualifyNatalCareerWithD10('SUPPORT', 'STRONG', 'CHALLENGE', 'WEAK', context);
      expect(result.qualifiedDirection).toBe('MIXED');
      // qualifiedStrength is derived via weakenCareerStrength(STRONG, WEAK) = WEAK
      expect(result.qualifiedStrength).toBe('WEAK');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('does not assign raw d10Strength for CHALLENGE (uses qualifiedStrength derivation)', () => {
      const context: CareerD10Context = {
        natalDirection: 'CHALLENGE',
        natalStrength: 'WEAK',
        natalPrimarySupport: 2,
        natalPrimaryChallenge: 5,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };
      const result = qualifyNatalCareerWithD10('CHALLENGE', 'WEAK', 'SUPPORT', 'VERY_STRONG', context);
      // qualifiedStrength should not be VERY_STRONG (the raw d10Strength)
      // It should be derived via weakenCareerStrength from natal WEAK + D10 VERY_STRONG
      expect(result.qualifiedStrength).not.toBe('VERY_STRONG');
      expect(result.qualifiedDirection).toBe('CHALLENGE');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('qualifiedStrength integration test: CHALLENGE/WEAK + strong D10 does not become VERY_STRONG', () => {
      const context: CareerD10Context = {
        natalDirection: 'CHALLENGE',
        natalStrength: 'WEAK',
        natalPrimarySupport: 2,
        natalPrimaryChallenge: 5,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      // natal is CHALLENGE/WEAK, D10 is VERY_STRONG
      // qualifiedStrength should reflect the qualified CHALLENGE state, not the raw D10 strength
      expect(result.natalStrength).toBe('WEAK');
      expect(result.d10Strength).toBe('VERY_STRONG');
      expect(result.d10Effect).toBe('QUALIFIES');
      expect(result.qualifiedDirection).toBe('CHALLENGE');
      expect(result.qualifiedStrength).not.toBe('VERY_STRONG');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('qualifiedStrength integration test: SUPPORT/STRONG + D10 STRONG promotes to STRONG', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      // natal is SUPPORT/STRONG, D10 is VERY_STRONG
      // qualifiedStrength should be promoted via promoteCareerStrength
      expect(result.natalStrength).toBe('STRONG');
      expect(result.d10Strength).toBe('VERY_STRONG');
      expect(result.d10Effect).toBe('REINFORCES');
      expect(result.qualifiedDirection).toBe('SUPPORT');
      expect(result.qualifiedStrength).toBe('VERY_STRONG');
      expect(result.natalPromisePreserved).toBe(true);
    });
  });
});

describe('resolveCareerD10Qualification', () => {
  describe('golden scenarios', () => {
    it('scenario 1: NEUTRAL with strong D10 is rejected by the production no-promise gate', () => {
      const context: CareerD10Context = {
        natalDirection: 'NEUTRAL',
        natalStrength: 'STRONG',
        natalPrimarySupport: 3,
        natalPrimaryChallenge: 3,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(resolveD10Effect('NEUTRAL', 'SUPPORT', context)).toBe('QUALIFIES');
      expect(result.d10Effect).toBe('INSUFFICIENT_DATA');
      expect(result.d10Direction).toBe('UNDETERMINED');
      expect(result.d10Strength).toBe('UNDETERMINED');
      expect(result.qualifiedDirection).toBe('UNDETERMINED');
      expect(result.qualifiedStrength).toBe('UNDETERMINED');
      expect(result.natalPromisePreserved).toBe(true);
      expect(result.evidence).toContainEqual(expect.objectContaining({
        source: 'C10_D10_NATAL_PROMISE_CHECK'
      }));
    });

    it('scenario 2: natal CHALLENGE + D10 SUPPORT preserves CHALLENGE', () => {
      const context: CareerD10Context = {
        natalDirection: 'CHALLENGE',
        natalStrength: 'WEAK',
        natalPrimarySupport: 2,
        natalPrimaryChallenge: 5,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.natalDirection).toBe('CHALLENGE');
      expect(result.qualifiedDirection).toBe('CHALLENGE');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('scenario 3: D10 cannot rewrite C9 (dashaEffect retained while d10Effect differs)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerDashaActivationDirection,
        dashaStrength: 'STRONG' as CareerDashaActivationStrength,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.dashaEffect).toBe('ACTIVATES');
      expect(result.dashaDirection).toBe('SUPPORT');
      expect(result.d10Effect).toBe('WEAKENS');
      expect(result.d10Direction).toBe('CHALLENGE');
      expect(result.dashaPreserved).toBe(true);
    });

    it('scenario 4: D10 cannot create a C8 expression (expressionQualifications is empty)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.expressionQualifications).toEqual([]);
      expect(result.expressionQualifications.length).toBe(0);
    });

    it('scenario 5: deterministic output (same input produces same output)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result1 = resolveCareerD10Qualification(context);
      const result2 = resolveCareerD10Qualification(context);

      expect(result1).toEqual(result2);
    });

    it('scenario 6: frozen output (Object.isFrozen returns true)', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.evidence)).toBe(true);
      expect(Object.isFrozen(result.expressionQualifications)).toBe(true);
    });
  });

  describe('invariant assertions', () => {
    it('C10-INV-03: natalDirection is preserved unchanged from context', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.natalDirection).toBe(context.natalDirection);
    });

    it('C10-INV-03: natalStrength is preserved unchanged from context', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.natalStrength).toBe(context.natalStrength);
    });

    it('C10-INV-10: dashaEffect is preserved when provided', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerDashaActivationDirection,
        dashaStrength: 'STRONG' as CareerDashaActivationStrength,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.dashaEffect).toBe(context.dashaEffect);
      expect(result.dashaDirection).toBe(context.dashaDirection);
      expect(result.dashaPreserved).toBe(true);
    });

    it('C10-INV-10: dashaEffect is UNAVAILABLE when not provided', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.dashaEffect).toBe('UNAVAILABLE');
      expect(result.dashaDirection).toBe('UNAVAILABLE');
      expect(result.dashaPreserved).toBe(false);
    });

    it('C10-INV-03: qualifiedDirection is a VIEW, not a replacement of natalDirection', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'WEAK', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'WEAK', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.qualifiedDirection).toBe('MIXED');
      expect(result.natalDirection).not.toBe(result.qualifiedDirection);
    });

    it('C10-INV-03: D10 cannot create promise where none exists', () => {
      const context: CareerD10Context = {
        natalDirection: 'NEUTRAL',
        natalStrength: 'STRONG',
        natalPrimarySupport: 3,
        natalPrimaryChallenge: 3,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.d10Effect).toBe('INSUFFICIENT_DATA');
      expect(result.d10Direction).toBe('UNDETERMINED');
      expect(result.qualifiedDirection).toBe('UNDETERMINED');
    });
  });

  describe('edge cases', () => {
    it('handles UNAVAILABLE natal direction', () => {
      const context: CareerD10Context = {
        natalDirection: 'UNAVAILABLE',
        natalStrength: 'UNDETERMINED',
        natalPrimarySupport: 0,
        natalPrimaryChallenge: 0,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.d10Effect).toBe('UNAVAILABLE');
      expect(result.qualifiedDirection).toBe('UNAVAILABLE');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('handles missing D10 data gracefully', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: false,
        d10Houses: [],
        d10Planets: [],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.d10Effect).toBe('UNAVAILABLE');
      expect(result.qualifiedDirection).toBe('SUPPORT');
      expect(result.qualifiedStrength).toBe('STRONG');
      expect(result.natalPromisePreserved).toBe(true);
    });

    it('handles MIXED natal direction with D10 SUPPORT', () => {
      const context: CareerD10Context = {
        natalDirection: 'MIXED',
        natalStrength: 'MODERATE',
        natalPrimarySupport: 4,
        natalPrimaryChallenge: 4,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.d10Effect).toBe('QUALIFIES');
      expect(result.qualifiedDirection).toBe('SUPPORT');
      expect(result.natalPromisePreserved).toBe(true);
    });
  });

  describe('golden invariants (P2-08C spec §39)', () => {
    it('INV-01: no C8 expression → INSUFFICIENT_DATA', () => {
      // When there is no natal career promise, D10 cannot qualify
      const context: CareerD10Context = {
        natalDirection: 'NEUTRAL',
        natalStrength: 'MODERATE',
        natalPrimarySupport: 3,
        natalPrimaryChallenge: 3,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.d10Effect).toBe('INSUFFICIENT_DATA');
      expect(result.qualifiedDirection).toBe('UNDETERMINED');
      expect(result.qualifiedStrength).toBe('UNDETERMINED');
    });

    it('INV-05: missing D10 → INSUFFICIENT_DATA (not CHALLENGE)', () => {
      // When D10 data is unavailable, result is INSUFFICIENT_DATA, not CHALLENGE
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: false,
        d10Houses: [],
        d10Planets: [],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      expect(result.d10Effect).toBe('UNAVAILABLE');
      expect(result.qualifiedDirection).toBe('SUPPORT'); // Preserves natal
      expect(result.qualifiedStrength).toBe('STRONG'); // Preserves natal
    });

    it('INV-14: input immutability (clone+toEqual)', () => {
      const originalContext: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      // Deep clone context
      const contextClone = JSON.parse(JSON.stringify(originalContext));

      const result = resolveCareerD10Qualification(originalContext);

      // Context should be unchanged
      expect(originalContext).toEqual(contextClone);
    });

    it('INV-15: determinism incl. JSON.stringify', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result1 = resolveCareerD10Qualification(context);
      const result2 = resolveCareerD10Qualification(context);

      // Same input should produce same output
      expect(JSON.stringify(result1)).toBe(JSON.stringify(result2));
    });

    it('INV-16: deep freeze', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = resolveCareerD10Qualification(context);

      // Result should be frozen
      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.evidence)).toBe(true);
      expect(Object.isFrozen(result.expressionQualifications)).toBe(true);
    });

    it('INV-18: input-order invariance', () => {
      // Create two contexts with same data but different house/planet order
      const context1: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] },
          { house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MOON, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
          { planet: Planet.MOON, condition: 'STRONG', d10House: 6, natalHouse: 4, relatedHouses: [6] }
        ],
        expressions: emptyExpressions
      };

      const context2: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MOON, lordCondition: 'STRONG', tenants: [], tenantConditions: [] },
          { house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.MOON, condition: 'STRONG', d10House: 6, natalHouse: 4, relatedHouses: [6] },
          { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }
        ],
        expressions: emptyExpressions
      };

      const result1 = resolveCareerD10Qualification(context1);
      const result2 = resolveCareerD10Qualification(context2);

      // Results should be identical despite different input order
      expect(JSON.stringify(result1)).toBe(JSON.stringify(result2));
    });

    it('dimension qualification: LEADERSHIP with 10H Sun STRONG', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
        expressions: emptyExpressions
      };

      const result = evaluateDimensionQualification('LEADERSHIP', context);

      expect(result.matched).toBe(true);
      expect(result.direction).toBe('SUPPORT');
      expect(result.strength).toBe('VERY_STRONG');
      expect(result.dimensionCoverage).toEqual({
        resolvedIndicatorCount: 1,
        configuredIndicatorCount: 6
      });

      const fullyCoveredContext: CareerD10Context = {
        ...context,
        d10Planets: [Planet.SUN, Planet.MARS, Planet.JUPITER].flatMap(planet =>
          [10, 11].map(d10House => ({
            planet,
            condition: 'STRONG' as const,
            d10House,
            natalHouse: 1,
            relatedHouses: [d10House]
          }))
        )
      };
      expect(evaluateDimensionQualification('LEADERSHIP', fullyCoveredContext).dimensionCoverage)
        .toEqual({ resolvedIndicatorCount: 6, configuredIndicatorCount: 6 });
    });

    it('requires dimension-matched usable evidence and preserves natal direction otherwise', () => {
      const expression: CareerExpression = {
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: [],
        supportingEvidenceIds: ['leadership-evidence'],
        statement: 'Leadership is supported.',
        conditional: false
      };
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 1, role: 'NEUTRAL', occupied: true, lord: Planet.VENUS, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.VENUS, condition: 'STRONG', d10House: 1, natalHouse: 1, relatedHouses: [1] }
        ],
        expressions: [expression]
      };

      expect(chartAvailable(context)).toBe(true);
      expect(isD10DataAvailable(context)).toBe(true);
      expect(dimensionEvidenceAvailable('LEADERSHIP', context)).toBe(false);
      expect(evaluateDimensionQualification('LEADERSHIP', context)).toMatchObject({
        matched: false,
        direction: 'UNAVAILABLE',
        dimensionCoverage: {
          resolvedIndicatorCount: 0,
          configuredIndicatorCount: 6
        }
      });

      const result = resolveCareerD10Qualification(context);
      expect(result.natalPromisePreserved).toBe(true);
      expect(result.qualifiedDirection).toBe('SUPPORT');
      expect(result.expressionQualifications[0]).toMatchObject({
        qualified: false,
        direction: 'SUPPORT',
        effect: 'INSUFFICIENT_DATA'
      });
    });

    it('dimension qualification: TECHNICAL with 6H Mercury STRONG', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.MERCURY, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.MERCURY, condition: 'STRONG', d10House: 6, natalHouse: 3, relatedHouses: [6] }],
        expressions: emptyExpressions
      };

      const result = evaluateDimensionQualification('TECHNICAL_SPECIALIZATION', context);

      expect(result.matched).toBe(true);
      expect(result.direction).toBe('SUPPORT');
      // Mercury is both lord and planet in 6H, so it counts as 2 strong indicators → VERY_STRONG
      expect(result.strength).toBe('VERY_STRONG');
    });

    it('dimension qualification: EMPLOYMENT with 6H Saturn STRONG', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [{ house: 6, role: 'SUPPORTING', occupied: true, lord: Planet.SATURN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
        d10Planets: [{ planet: Planet.SATURN, condition: 'STRONG', d10House: 6, natalHouse: 10, relatedHouses: [6] }],
        expressions: emptyExpressions
      };

      const result = evaluateDimensionQualification('SERVICE_EMPLOYMENT', context);

      expect(result.matched).toBe(true);
      expect(result.direction).toBe('SUPPORT');
      // Saturn is both lord and planet in 6H, so it counts as 2 strong indicators → VERY_STRONG
      expect(result.strength).toBe('VERY_STRONG');
    });

    it('dimension qualification: INDEPENDENT_WORK distinct from BUSINESS_ENTREPRENEURSHIP', () => {
      // INDEPENDENT_WORK uses 3H/11H, BUSINESS_ENTREPRENEURSHIP uses 3H/5H/7H/10H/11H
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: true,
        d10Houses: [
          { house: 3, role: 'NEUTRAL', occupied: true, lord: Planet.MERCURY, lordCondition: 'STRONG', tenants: [], tenantConditions: [] },
          { house: 11, role: 'SUPPORTING', occupied: true, lord: Planet.JUPITER, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }
        ],
        d10Planets: [
          { planet: Planet.MERCURY, condition: 'STRONG', d10House: 3, natalHouse: 6, relatedHouses: [3] },
          { planet: Planet.JUPITER, condition: 'STRONG', d10House: 11, natalHouse: 9, relatedHouses: [11] }
        ],
        expressions: emptyExpressions
      };

      const independentResult = evaluateDimensionQualification('INDEPENDENT_WORK', context);
      const businessResult = evaluateDimensionQualification('BUSINESS_ENTREPRENEURSHIP', context);

      // Both should match since they share 3H/11H
      expect(independentResult.matched).toBe(true);
      expect(businessResult.matched).toBe(true);
    });

    it('dimension qualification: no match when D10 unavailable', () => {
      const context: CareerD10Context = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        natalPrimarySupport: 5,
        natalPrimaryChallenge: 2,
        d10Available: false,
        d10Houses: [],
        d10Planets: [],
        expressions: emptyExpressions
      };

      const result = evaluateDimensionQualification('LEADERSHIP', context);

      expect(result.matched).toBe(false);
      expect(result.direction).toBe('UNAVAILABLE');
      expect(result.strength).toBe('UNDETERMINED');
    });
  });
});

describe('B03-PR4 4G: NEUTRAL-branch reachability boundary', () => {
  const reachableContext: CareerD10Context = {
    natalDirection: 'SUPPORT',
    natalStrength: 'STRONG',
    natalPrimarySupport: 5,
    natalPrimaryChallenge: 0,
    d10Available: true,
    d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN, lordCondition: 'STRONG', tenants: [], tenantConditions: [] }],
    d10Planets: [{ planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] }],
    expressions: emptyExpressions
  };

  it('NEUTRAL natal branches in resolveD10Effect/qualifyNatalCareerWithD10 are helper-level only and unreachable via the production resolver', () => {
    // Helper-level contract (documented owner decision, see careerD10QualificationRules.ts):
    // the NEUTRAL natal-direction branches exist for direct helper callers only.
    expect(resolveD10Effect('NEUTRAL', 'SUPPORT', reachableContext)).toBe('QUALIFIES');
    expect(resolveD10Effect('NEUTRAL', 'CHALLENGE', reachableContext)).toBe('CONFLICTS');

    // Production reachability boundary: hasNatalCareerPromise rejects NEUTRAL before
    // resolveD10Effect or qualifyNatalCareerWithD10 are ever invoked.
    const productionResult = resolveCareerD10Qualification({
      ...reachableContext,
      natalDirection: 'NEUTRAL',
      natalStrength: 'UNDETERMINED'
    });
    expect(productionResult.d10Effect).toBe('INSUFFICIENT_DATA');
    expect(productionResult.d10Direction).toBe('UNDETERMINED');
    expect(productionResult.qualifiedDirection).toBe('UNDETERMINED');
    expect(productionResult.natalPromisePreserved).toBe(true);
  });
});
