import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import type { CareerD10Context } from './careerD10QualificationTypes';
import type { CareerD10ExpressionSourceLink } from './careerD10CanonicalTypes';
import { assessCareerD10Expressions, summarizeCareerD10Assessments } from './careerD10ExpressionAssessment';
import { evaluateDimensionQualification } from './careerD10QualificationRules';
import { resolveCareerD10Qualification } from './careerD10Qualification';

const context: CareerD10Context = {
  natalDirection: 'SUPPORT', natalStrength: 'STRONG', natalPrimarySupport: 3, natalPrimaryChallenge: 1,
  d10Available: true, expressions: [],
  d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.SUN,
    lordCondition: 'STRONG', tenants: [Planet.SUN, Planet.MARS], tenantConditions: ['STRONG', 'AFFLICTED'] }],
  d10Planets: [
    { planet: Planet.SUN, condition: 'STRONG', d10House: 10, natalHouse: 1, relatedHouses: [10] },
    { planet: Planet.MARS, condition: 'AFFLICTED', d10House: 10, natalHouse: 6, relatedHouses: [10] }
  ]
};

const source = (expressionId: string, planet: Planet, overrides: Partial<CareerD10ExpressionSourceLink> = {}): CareerD10ExpressionSourceLink => ({
  expressionId, expressionType: 'LEADERSHIP_EXPRESSION', c8Status: 'CANDIDATE',
  sourceMechanismIds: [`mechanism:${expressionId}`], valid: true,
  links: [{ planet, mechanismId: `mechanism:${expressionId}`, expressionEvidenceId: `c8:${expressionId}`, mechanismEvidenceId: `c7:${expressionId}` }],
  ...overrides
});

describe('CAREER-FIX-05 source-linked D10', () => {
  it('deduplicates lord, tenant and planet; each factor retains its own direction', () => {
    const result = evaluateDimensionQualification('LEADERSHIP', context);
    expect(result.factors).toHaveLength(2);
    expect(result.dimensionCoverage.resolvedIndicatorCount).toBe(2);
    expect(result.direction).toBe('MIXED');
    expect(result.factors.map(f => [f.planet, f.direction])).toEqual([[Planet.MARS, 'CHALLENGE'], [Planet.SUN, 'SUPPORT']]);
    const sunOnly = evaluateDimensionQualification('LEADERSHIP', context, new Set([Planet.SUN]));
    expect(sunOnly.strength).toBe('STRONG');
    expect(sunOnly.factors).toHaveLength(1);
  });

  it('same mode does not borrow another expression’s planet or promote a C8 candidate', () => {
    const rows = assessCareerD10Expressions([
      source('sun', Planet.SUN), source('mars', Planet.MARS), source('mercury', Planet.MERCURY)
    ], context);
    expect(rows.map(row => [row.expressionId, row.status, row.qualified])).toEqual([
      ['mars', 'CHALLENGED', false], ['mercury', 'UNAVAILABLE', false], ['sun', 'SUPPORTED', false]
    ]);
    expect(rows[0].effect).toBe('WEAKENS');
    expect(rows[2].effect).toBe('REINFORCES');
    expect(summarizeCareerD10Assessments(rows)).toEqual({
      total: 3, assessed: 2, qualified: 0, supported: 1, challenged: 1, mixed: 0, neutral: 0, unavailable: 1, unresolved: 0
    });
    expect(assessCareerD10Expressions([source('sun', Planet.SUN), source('mercury', Planet.MERCURY), source('mars', Planet.MARS)], context)).toEqual(rows);
  });

  it('retains exact qualified scope, but never upgrades a many-to-one mode', () => {
    const rows = assessCareerD10Expressions([
      source('exact', Planet.SUN, { c8Status: 'QUALIFIED' }),
      source('proxy', Planet.MARS, { c8Status: 'QUALIFIED', expressionType: 'RESEARCH_WORK' })
    ], context);
    expect(rows[0]).toMatchObject({ status: 'SUPPORTED', qualified: true, scope: 'EXPRESSION_TYPE' });
    expect(rows[1]).toMatchObject({ status: 'CHALLENGED', qualified: false, scope: 'MODE' });
  });

  it('distinguishes neutral observed evidence from unavailable D10', () => {
    const neutral: CareerD10Context = { ...context,
      d10Houses: [{ ...context.d10Houses[0], lordCondition: 'MODERATE', tenants: [], tenantConditions: [] }],
      d10Planets: [{ ...context.d10Planets[0], condition: 'MODERATE' }]
    };
    const row = source('a', Planet.SUN);
    expect(assessCareerD10Expressions([row], neutral)[0]).toMatchObject({ status: 'NEUTRAL', qualified: false });
    expect(assessCareerD10Expressions([row], { ...context, d10Available: false })[0]).toMatchObject({
      status: 'UNAVAILABLE', reason: 'D10_UNAVAILABLE', factors: []
    });
  });

  it('fails closed on invalid, duplicate and diagnostic links; no D10-only expression or natal promise', () => {
    const row = source('a', Planet.SUN);
    expect(assessCareerD10Expressions([source('a', Planet.SUN, { links: [] })], context)[0]).toMatchObject({
      status: 'UNRESOLVED', reason: 'INVALID_SOURCE_LINK', factors: []
    });
    expect(assessCareerD10Expressions([row, row], context).every(item => item.status === 'UNRESOLVED')).toBe(true);
    expect(assessCareerD10Expressions([source('a', Planet.SUN, { c8Status: 'UNRESOLVED' })], context)[0].status).toBe('UNRESOLVED');
    expect(assessCareerD10Expressions([], context)).toEqual([]);
    expect(assessCareerD10Expressions([row], { ...context, natalDirection: 'UNAVAILABLE' })[0].reason).toBe('NO_NATAL_PROMISE');
    expect(resolveCareerD10Qualification(context).expressionQualifications).toEqual([]);
  });

  it('preserves chart-wide effect and distinguishes it from expression direction', () => {
    const result = resolveCareerD10Qualification(context);
    expect(result.d10Direction).toBe('MIXED');
    expect(result.natalPromisePreserved).toBe(true);
    expect(assessCareerD10Expressions([source('sun', Planet.SUN)], context)[0].direction).toBe('SUPPORT');
  });
});
