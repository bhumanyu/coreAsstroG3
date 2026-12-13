import { describe, it, expect } from 'vitest';
import { calculateHoroscope } from '../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { Planet, type Horoscope } from '../../types';
import { interpretWealthV2 } from './WealthDomainInterpreterV2';
import { createDomainEvidence } from '../interpretation/DomainEvidence';
import {
  assessWealthDashaLordRelationship,
  evaluateWealthReasoningHierarchy
} from './wealthReasoningHierarchy';
import { createAnalysisContext } from '../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../core/analysis/resolveAnalysisTemporalState';
import type { DomainReasoningOptions } from '../reasoning/reasoningTypes';
import { buildDashaPeriodId } from '../../engine/dasha/dashaPeriodIdentity';
import { assessDashaLordRelationship } from '../reasoning/dashaRelationshipAssessment';
import type {
  WealthDashaCanonicalPeriod,
  WealthDashaDimension,
  WealthDashaLegacyEvidence,
  WealthPerPlanetDashaAssessment,
  WealthPerPlanetDashaDimensionAssessment
} from './wealthDasha';

const testMethodology = {
  zodiacSystem: 'SIDEREAL',
  houseSystem: 'WHOLE_SIGN',
  ayanamsa: 'LAHIRI',
  calculationEngine: 'ASTRO_CORE_V1',
  rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
  vargaRules: 'PARASHARA_D10_D2',
  dashaSystem: 'VIMSHOTTARI'
};

function makeOptions(horoscope: Horoscope, asOf: string = '2024-06-01T00:00:00.000Z'): DomainReasoningOptions {
  const context = createAnalysisContext({ asOf, methodology: testMethodology });
  const temporalState = resolveAnalysisTemporalState(horoscope, context);
  return { context, temporalState };
}

function makePerPlanetAssessment(
  level: WealthDashaCanonicalPeriod['level'],
  planet: Planet,
  effect: WealthPerPlanetDashaDimensionAssessment['activationEffect'],
  parentPeriodId?: WealthDashaCanonicalPeriod['periodId']
): WealthPerPlanetDashaAssessment {
  const start = '2020-01-01T00:00:00.000Z';
  const end = level === 'MAHADASHA'
    ? '2036-01-01T00:00:00.000Z'
    : level === 'ANTARDASHA'
      ? '2022-01-01T00:00:00.000Z'
      : '2020-07-01T00:00:00.000Z';
  const period: WealthDashaCanonicalPeriod = {
    periodId: buildDashaPeriodId(level, planet, start, end),
    level,
    planet,
    start,
    end,
    ...(parentPeriodId !== undefined ? { parentPeriodId } : {})
  };
  const legacyEvidence: WealthDashaLegacyEvidence = {
    sourceRuleId: 'WEALTH_DASHA_TIMING_001',
    sourceEvidenceId: `SOURCE_${level}`,
    timing: {
      dashaLevel: level,
      planet,
      relevanceReason: 'Test source observation',
      houses: [2],
      relevanceType: 'WEALTH_LORD'
    }
  };
  const makeDimension = (dimension: WealthDashaDimension): WealthPerPlanetDashaDimensionAssessment => ({
    dimension,
    status: 'NOT_ASSESSED',
    linkageStatus: 'LINKED',
    roleStatus: 'NOT_ASSESSED',
    conditionStatus: 'NOT_ASSESSED',
    direction: 'UNAVAILABLE',
    activationEffect: effect,
    evidence: dimension === 'ACCUMULATION' ? [legacyEvidence] : [],
    diagnostics: []
  });
  return {
    domain: 'WEALTH',
    catalogueVersion: 'test',
    period,
    status: 'NOT_ASSESSED',
    linkageAssessment: {
      status: 'LINKED',
      candidates: [],
      diagnostics: []
    },
    dimensions: {
      ACCUMULATION: makeDimension('ACCUMULATION'),
      GAINS: makeDimension('GAINS'),
      FORTUNE: makeDimension('FORTUNE'),
      SPECULATION: makeDimension('SPECULATION')
    },
    legacyTimingEvidence: [legacyEvidence],
    diagnostics: []
  };
}

describe('Wealth Reasoning Hierarchy (Golden Scenarios W1-W6 & CW-01 Validation)', () => {
  const canonicalHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, {
    asOf: '2024-06-01T00:00:00.000Z'
  });

  it('X1: CW-01 is executed unconditionally with options', () => {
    const result = interpretWealthV2(canonicalHoroscope, makeOptions(canonicalHoroscope));

    expect(result.domain).toBe('WEALTH');
    expect(result.reasoningVersion).toBe('CW-01');
    expect(result.reasoningTrace).toBeDefined();
    expect(result.reasoningTrace?.primaryPromise).toBeDefined();
    expect(result.conclusionData?.currentActivation).toBeDefined();
    expect(result.conclusionData?.currentPressure).toBeDefined();
    expect(result.conclusionData?.dashaDiagnostics).toBeDefined();
    expect(result.conclusionData?.dashaDiagnostics)
      .not.toContain('WEALTH_DASHA_LEGACY_COMPATIBILITY_BASELINE_USED');
  });

  it('X2: returns valid reasoning trace and CW-01 version on canonical chart', () => {
    const cw01Result = interpretWealthV2(canonicalHoroscope, makeOptions(canonicalHoroscope));

    expect(cw01Result.domain).toBe('WEALTH');
    expect(cw01Result.reasoningVersion).toBe('CW-01');
    expect(cw01Result.reasoningTrace).toBeDefined();
    expect(cw01Result.reasoningTrace?.primaryPromise).toBeDefined();
    expect(cw01Result.conclusionData?.currentActivation).toBeDefined();
    expect(cw01Result.conclusionData?.currentPressure).toBeDefined();
  });

  it('uses independent per-planet assessments and preserves MD/AD/PD source IDs', () => {
    const md = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'INSUFFICIENT_DATA');
    const ad = makePerPlanetAssessment('ANTARDASHA', Planet.SATURN, 'ACTIVATES', md.period.periodId);
    const pd = makePerPlanetAssessment('PRATYANTARDASHA', Planet.JUPITER, 'ACTIVATES', ad.period.periodId);
    const assessments = [md, ad, pd];
    const result = evaluateWealthReasoningHierarchy({
      evidence: [],
      dashaTimings: {
        md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['LEGACY_MD'] },
        ad: { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['LEGACY_AD'] },
        pd: { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['LEGACY_PD'] }
      },
      perPlanetDashaAssessments: assessments
    });

    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.md.evidenceIds)
      .toEqual(['SOURCE_MAHADASHA']);
    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.ad.evidenceIds)
      .toEqual(['SOURCE_ANTARDASHA']);
    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.pd.evidenceIds)
      .toEqual(['SOURCE_PRATYANTARDASHA']);
    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.finalEffect).toBeNull();
    expect(result.timingHierarchy.finalEffect).toBeNull();
    expect(result.currentActivation).toBe('INSUFFICIENT_DATA');
    expect(result.perPlanetDashaAssessments).toEqual(assessments);
  });

  it('derives MD/AD relationship from Wealth-owned planet positions only', () => {
    const md = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'INSUFFICIENT_DATA');
    const ad = makePerPlanetAssessment('ANTARDASHA', Planet.SATURN, 'INSUFFICIENT_DATA', md.period.periodId);
    const pd = makePerPlanetAssessment('PRATYANTARDASHA', Planet.JUPITER, 'INSUFFICIENT_DATA', ad.period.periodId);
    const assessments = [md, ad, pd];

    const relationshipEvaluation = assessWealthDashaLordRelationship(canonicalHoroscope, assessments);
    const relationship = relationshipEvaluation.assessment;
    expect(relationship).toBeDefined();
    expect(relationship?.mdPlanet).toBe(String(Planet.JUPITER));
    expect(relationship?.adPlanet).toBe(String(Planet.SATURN));
    expect(relationship?.sourceEvidenceIds).toEqual([]);
    expect(relationship?.completeness).toBe('COMPLETE');

    const result = evaluateWealthReasoningHierarchy({
      evidence: [],
      perPlanetDashaAssessments: assessments,
      relationshipAssessment: relationship
    });
    expect(result.timingHierarchy.relationshipAssessment?.mdPlanet).toBe(String(Planet.JUPITER));
    expect(result.timingHierarchy.relationshipAssessment?.adPlanet).toBe(String(Planet.SATURN));
  });

  it('keeps the non-dimensional summary unresolved when only dimensions have assessments', () => {
    const md = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'INSUFFICIENT_DATA');
    const ad = makePerPlanetAssessment('ANTARDASHA', Planet.SATURN, 'INSUFFICIENT_DATA', md.period.periodId);
    const pd = makePerPlanetAssessment('PRATYANTARDASHA', Planet.JUPITER, 'INSUFFICIENT_DATA', ad.period.periodId);
    const result = evaluateWealthReasoningHierarchy({
      evidence: [],
      dashaTimings: {
        md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['LEGACY_MD'] },
        ad: { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['LEGACY_AD'] },
        pd: { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['LEGACY_PD'] }
      },
      perPlanetDashaAssessments: [md, ad, pd]
    });

    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.finalEffect).toBeNull();
    expect(result.dimensionResults.GAINS.dashaHierarchy.finalEffect).toBeNull();
    expect(result.dimensionResults.FORTUNE.dashaHierarchy.finalEffect).toBeNull();
    expect(result.dimensionResults.SPECULATION.dashaHierarchy.finalEffect).toBeNull();
    expect(result.timingHierarchy.finalEffect).toBeNull();
    expect(result.currentActivation).toBe('INSUFFICIENT_DATA');
    expect(result.currentPressure).toBe('NONE');
  });

  it('keeps each dimension on its own assessment effects without cross-dimension activation', () => {
    const md = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'INSUFFICIENT_DATA');
    const ad = makePerPlanetAssessment(
      'ANTARDASHA',
      Planet.SATURN,
      'INSUFFICIENT_DATA',
      md.period.periodId
    );
    const pd = makePerPlanetAssessment(
      'PRATYANTARDASHA',
      Planet.MARS,
      'INSUFFICIENT_DATA',
      ad.period.periodId
    );
    const assessments: readonly WealthPerPlanetDashaAssessment[] = [
      {
        ...md,
        dimensions: {
          ...md.dimensions,
          ACCUMULATION: {
            ...md.dimensions.ACCUMULATION,
            activationEffect: 'CHALLENGES'
          }
        }
      },
      {
        ...ad,
        dimensions: {
          ...ad.dimensions,
          ACCUMULATION: {
            ...ad.dimensions.ACCUMULATION,
            activationEffect: 'ACTIVATES'
          }
        }
      },
      {
        ...pd,
        dimensions: {
          ...pd.dimensions,
          ACCUMULATION: {
            ...pd.dimensions.ACCUMULATION,
            activationEffect: 'ACTIVATES'
          }
        }
      }
    ];

    const result = evaluateWealthReasoningHierarchy({
      evidence: [],
      perPlanetDashaAssessments: assessments,
      relationshipAssessment: assessDashaLordRelationship({
        mdPlanet: String(Planet.JUPITER),
        adPlanet: String(Planet.SATURN),
        mdLordHouse: 1,
        adLordHouse: 5,
        positionCompleteness: 'COMPLETE',
        sourceEvidenceIds: []
      })
    });

    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.finalEffect)
      .toBe('PARTIALLY_ACTIVATES');
    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.md.evidenceIds)
      .toEqual(['SOURCE_MAHADASHA']);
    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.ad.evidenceIds)
      .toEqual(['SOURCE_ANTARDASHA']);
    for (const dimension of ['GAINS', 'FORTUNE', 'SPECULATION'] as const) {
      expect(result.dimensionResults[dimension].dashaHierarchy.md.effect)
        .toBe('INSUFFICIENT_DATA');
      expect(result.dimensionResults[dimension].dashaHierarchy.ad.effect)
        .toBe('INSUFFICIENT_DATA');
      expect(result.dimensionResults[dimension].dashaHierarchy.finalEffect).toBeNull();
      expect(result.dimensionResults[dimension].dashaHierarchy.md.evidenceIds).toEqual([]);
      expect(result.dimensionResults[dimension].dashaHierarchy.ad.evidenceIds).toEqual([]);
    }
  });

  it('marks omitted per-planet assessments when using the compatibility baseline', () => {
    const result = evaluateWealthReasoningHierarchy({ evidence: [] });
    expect(result.dashaDiagnostics)
      .toContain('WEALTH_DASHA_LEGACY_COMPATIBILITY_BASELINE_USED');
  });

  it('aggregates unavailable level assessments when the canonical assessment list is empty', () => {
    const result = evaluateWealthReasoningHierarchy({
      evidence: [],
      perPlanetDashaAssessments: []
    });

    expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_MAHADASHA_ASSESSMENT_UNAVAILABLE');
    expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_ANTARDASHA_ASSESSMENT_UNAVAILABLE');
    expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_PRATYANTARDASHA_ASSESSMENT_UNAVAILABLE');
    expect(result.dashaDiagnostics)
      .not.toContain('WEALTH_DASHA_LEGACY_COMPATIBILITY_BASELINE_USED');
  });

  it('rejects broken canonical identity chains and aggregates diagnostics', () => {
    const md = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'ACTIVATES');
    const unrelatedMd = makePerPlanetAssessment('MAHADASHA', Planet.SATURN, 'ACTIVATES');
    const ad = makePerPlanetAssessment('ANTARDASHA', Planet.MARS, 'ACTIVATES', unrelatedMd.period.periodId);
    const pd = makePerPlanetAssessment('PRATYANTARDASHA', Planet.VENUS, 'ACTIVATES', ad.period.periodId);
    const result = evaluateWealthReasoningHierarchy({
      evidence: [],
      perPlanetDashaAssessments: [md, ad, pd]
    });

    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.ad.effect).toBe('INSUFFICIENT_DATA');
    expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.pd.effect).toBe('INSUFFICIENT_DATA');
    expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_ASSESSMENT_IDENTITY_INVALID');
    expect(result.dashaDiagnostics).not.toContain('WEALTH_DASHA_MAHADASHA_ASSESSMENT_DUPLICATE');
  });

  it('invalidates AD and PD when duplicate MD assessments make the parent anchor ambiguous', () => {
    const mdA = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'ACTIVATES');
    const mdB = makePerPlanetAssessment('MAHADASHA', Planet.SATURN, 'ACTIVATES');
    const ad = makePerPlanetAssessment(
      'ANTARDASHA',
      Planet.MARS,
      'ACTIVATES',
      mdB.period.periodId
    );
    const pd = makePerPlanetAssessment(
      'PRATYANTARDASHA',
      Planet.VENUS,
      'ACTIVATES',
      ad.period.periodId
    );
    const result = evaluateWealthReasoningHierarchy({
      evidence: [],
      perPlanetDashaAssessments: [mdA, mdB, ad, pd]
    });

    expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_MAHADASHA_ASSESSMENT_DUPLICATE');
    expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_ASSESSMENT_IDENTITY_INVALID');
    for (const dimension of Object.values(result.dimensionResults)) {
      expect(dimension.dashaHierarchy.md.effect).toBe('INSUFFICIENT_DATA');
      expect(dimension.dashaHierarchy.ad.effect).toBe('INSUFFICIENT_DATA');
      expect(dimension.dashaHierarchy.pd.effect).toBe('INSUFFICIENT_DATA');
      expect(dimension.diagnostics.filter(
        diagnostic => diagnostic === 'WEALTH_DASHA_ASSESSMENT_IDENTITY_INVALID'
      )).toHaveLength(2);
    }
    expect(result.currentActivation).toBe('INSUFFICIENT_DATA');
  });

  it('invalidates AD and cascades to PD when no MD anchor is supplied', () => {
    const missingMd = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'ACTIVATES');
    const ad = makePerPlanetAssessment(
      'ANTARDASHA',
      Planet.SATURN,
      'ACTIVATES',
      missingMd.period.periodId
    );
    const pd = makePerPlanetAssessment(
      'PRATYANTARDASHA',
      Planet.MARS,
      'ACTIVATES',
      ad.period.periodId
    );
    const result = evaluateWealthReasoningHierarchy({
      evidence: [],
      perPlanetDashaAssessments: [ad, pd]
    });

    expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_MAHADASHA_ASSESSMENT_UNAVAILABLE');
    expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_ASSESSMENT_IDENTITY_INVALID');
    for (const dimension of Object.values(result.dimensionResults)) {
      expect(dimension.dashaHierarchy.md.effect).toBe('INSUFFICIENT_DATA');
      expect(dimension.dashaHierarchy.ad.effect).toBe('INSUFFICIENT_DATA');
      expect(dimension.dashaHierarchy.pd.effect).toBe('INSUFFICIENT_DATA');
      expect(dimension.diagnostics.filter(
        diagnostic => diagnostic === 'WEALTH_DASHA_ASSESSMENT_IDENTITY_INVALID'
      )).toHaveLength(2);
    }
    expect(result.currentActivation).toBe('INSUFFICIENT_DATA');
  });

  it.each(['period ID mismatch', 'missing AD parent identity'] as const)(
    'rejects a selected assessment with %s',
    issue => {
      const md = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'INSUFFICIENT_DATA');
      const wrongMdId = buildDashaPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        md.period.start!,
        md.period.end!
      );
      const selectedMd = issue === 'period ID mismatch'
        ? { ...md, period: { ...md.period, periodId: wrongMdId } }
        : md;
      const ad = makePerPlanetAssessment(
        'ANTARDASHA',
        Planet.SATURN,
        'ACTIVATES',
        issue === 'missing AD parent identity' ? undefined : selectedMd.period.periodId
      );
      const pd = makePerPlanetAssessment(
        'PRATYANTARDASHA',
        Planet.MARS,
        'ACTIVATES',
        ad.period.periodId
      );
      const result = evaluateWealthReasoningHierarchy({
        evidence: [],
        perPlanetDashaAssessments: [selectedMd, ad, pd]
      });

      expect(result.dashaDiagnostics).toContain('WEALTH_DASHA_ASSESSMENT_IDENTITY_INVALID');
      expect(result.dimensionResults.ACCUMULATION.dashaHierarchy.ad.effect)
        .toBe('INSUFFICIENT_DATA');
    }
  );

  it.each([
    ['MD only', { mdHouse: 3, adHouse: undefined }, 'PARTIAL'],
    ['AD only', { mdHouse: undefined, adHouse: 8 }, 'PARTIAL'],
    ['both absent', { mdHouse: undefined, adHouse: undefined }, 'UNAVAILABLE']
  ] as const)('reports %s positional completeness', (_label, houses, completeness) => {
    const md = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'INSUFFICIENT_DATA');
    const ad = makePerPlanetAssessment('ANTARDASHA', Planet.SATURN, 'INSUFFICIENT_DATA', md.period.periodId);
    const pd = makePerPlanetAssessment('PRATYANTARDASHA', Planet.MARS, 'INSUFFICIENT_DATA', ad.period.periodId);
    const horoscope: Horoscope = {
      ...canonicalHoroscope,
      planetFacts: {
        ...canonicalHoroscope.planetFacts,
        [Planet.JUPITER]: { ...canonicalHoroscope.planetFacts[Planet.JUPITER], house: houses.mdHouse },
        [Planet.SATURN]: { ...canonicalHoroscope.planetFacts[Planet.SATURN], house: houses.adHouse }
      }
    };

    const relationship = assessWealthDashaLordRelationship(horoscope, [md, ad, pd]).assessment;
    expect(relationship?.completeness).toBe(completeness);
  });

  it('reports duplicate relationship assessments and rejects out-of-range houses', () => {
    const md = makePerPlanetAssessment('MAHADASHA', Planet.JUPITER, 'INSUFFICIENT_DATA');
    const ad = makePerPlanetAssessment('ANTARDASHA', Planet.SATURN, 'INSUFFICIENT_DATA', md.period.periodId);
    const pd = makePerPlanetAssessment('PRATYANTARDASHA', Planet.MARS, 'INSUFFICIENT_DATA', ad.period.periodId);
    const duplicateMd = makePerPlanetAssessment('MAHADASHA', Planet.VENUS, 'INSUFFICIENT_DATA');
    const duplicateEvaluation = assessWealthDashaLordRelationship(
      canonicalHoroscope,
      [md, duplicateMd, ad, pd]
    );
    expect(duplicateEvaluation.assessment).toBeUndefined();
    expect(duplicateEvaluation.diagnostics).toContain('WEALTH_DASHA_MAHADASHA_ASSESSMENT_DUPLICATE');
    const duplicateAggregate = evaluateWealthReasoningHierarchy({
      evidence: [],
      perPlanetDashaAssessments: [md, duplicateMd, ad, pd],
      dashaDiagnostics: duplicateEvaluation.diagnostics
    });
    expect(duplicateAggregate.dashaDiagnostics)
      .toContain('WEALTH_DASHA_MAHADASHA_ASSESSMENT_DUPLICATE');

    const invalidHouseHoroscope: Horoscope = {
      ...canonicalHoroscope,
      planetFacts: {
        ...canonicalHoroscope.planetFacts,
        [Planet.JUPITER]: { ...canonicalHoroscope.planetFacts[Planet.JUPITER], house: 13 }
      }
    };
    const invalidHouseEvaluation = assessWealthDashaLordRelationship(
      invalidHouseHoroscope,
      [md, ad, pd]
    );
    expect(invalidHouseEvaluation.diagnostics).toContain('WEALTH_DASHA_MD_LORD_HOUSE_INVALID');
    expect(invalidHouseEvaluation.assessment?.completeness).toBe('PARTIAL');
  });

  it('W1: Strong 2H/2L + Strong 11H/11L + Supportive Jupiter yields STRONG/VERY_STRONG overall wealth', () => {
    const ev2H = createDomainEvidence({
      id: 'EV_2H_STRONG',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '2nd house of wealth accumulation is strong',
      polarity: 'SUPPORTING',
      strength: 'VERY_STRONG',
      priority: 95,
      ruleId: 'WEALTH_2H_STRONG_001',
      dimension: 'ACCUMULATION'
    });

    const ev11H = createDomainEvidence({
      id: 'EV_11H_STRONG',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '11th house of recurrent gains is strong',
      polarity: 'SUPPORTING',
      strength: 'VERY_STRONG',
      priority: 95,
      ruleId: 'WEALTH_11H_STRONG_001',
      dimension: 'GAINS'
    });

    const evJupiter = createDomainEvidence({
      id: 'EV_JUPITER_FORTUNE',
      sourceType: 'PLANET',
      domain: 'WEALTH',
      role: 'SECONDARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Jupiter karaka of fortune in auspicious 9th house',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 80,
      ruleId: 'WEALTH_JUPITER_RELEVANCE_001',
      dimension: 'FORTUNE'
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [ev2H, ev11H, evJupiter],
      dashaTimings: {
        md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 },
        ad: { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
        pd: { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      }
    });

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('VERY_STRONG');
    expect(result.finalStrength).toBe('VERY_STRONG');
    expect(result.dimensionResults.ACCUMULATION.natalDirection).toBe('SUPPORT');
    expect(result.dimensionResults.GAINS.natalDirection).toBe('SUPPORT');
  });

  it('W2: Weak speculation does NEVER dilute Accumulation or Gains (independent evaluation)', () => {
    const ev2H = createDomainEvidence({
      id: 'EV_2H_STRONG',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '2nd house strong',
      polarity: 'SUPPORTING',
      strength: 'VERY_STRONG',
      priority: 95,
      ruleId: 'WEALTH_2H_STRONG_001',
      dimension: 'ACCUMULATION'
    });

    const ev5HAfflicted = createDomainEvidence({
      id: 'EV_5H_AFFLICTED',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '5th house of speculation afflicted by Saturn and Rahu',
      polarity: 'CHALLENGING',
      strength: 'STRONG',
      priority: 85,
      ruleId: 'WEALTH_5H_AFFLICTION_001',
      dimension: 'SPECULATION'
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [ev2H, ev5HAfflicted]
    });

    // Accumulation dimension remains strong
    expect(result.dimensionResults.ACCUMULATION.natalDirection).toBe('SUPPORT');
    expect(result.dimensionResults.ACCUMULATION.natalStrength).toBe('VERY_STRONG');

    // Speculation dimension is challenged
    expect(result.dimensionResults.SPECULATION.natalDirection).toBe('CHALLENGE');
  });

  it('W3: D2 confirmation relationship is explicitly UNAVAILABLE', () => {
    const ev = createDomainEvidence({
      id: 'EV_2H',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '2nd house wealth statement',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [ev]
    });

    expect(result.vargaDirection).toBe('UNAVAILABLE');
  });

  it('W4: Challenging transit creates temporary pressure without erasing natal promise', () => {
    const ev2H = createDomainEvidence({
      id: 'EV_2H_STRONG',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '2nd house strong',
      polarity: 'SUPPORTING',
      strength: 'VERY_STRONG',
      priority: 95,
      ruleId: 'WEALTH_2H_STRONG_001',
      dimension: 'ACCUMULATION'
    });

    const transitChallenging = createDomainEvidence({
      id: 'EV_TRANSIT_RAHU',
      sourceType: 'TRANSIT',
      domain: 'WEALTH',
      role: 'TIMING',
      phase: 'TRANSIT_TRIGGER',
      source: 'TRANSIT',
      statement: 'Rahu transit in 2nd house creates temporary expenditure stress',
      polarity: 'CHALLENGING',
      strength: 'STRONG',
      priority: 60
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [ev2H, transitChallenging],
      transitEvidence: [transitChallenging]
    });

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.currentPressure).toBe('MODERATE');
  });

  it('W6: Traceability: all 4 dimensions produce independent reasoning results with resolvable evidence IDs', () => {
    const evAccum = createDomainEvidence({
      id: 'EV_ACC_1',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Accumulation promise',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      dimension: 'ACCUMULATION'
    });

    const evGains = createDomainEvidence({
      id: 'EV_GAINS_1',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Gains promise',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      dimension: 'GAINS'
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [evAccum, evGains]
    });

    expect(result.dimensionResults.ACCUMULATION.evidenceIds).toContain('EV_ACC_1');
    expect(result.dimensionResults.GAINS.evidenceIds).toContain('EV_GAINS_1');
    expect(result.reasoningTrace.primaryPromise).toHaveLength(2);
  });

  it('W7: Dimension evidenceIds are canonical (identityKey), not occurrence-level IDs', () => {
    const ev = createDomainEvidence({
      id: 'EV_JUPITER_WEALTH',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.JUPITER,
      house: 2,
      ruleId: 'TEST_RULE',
      statement: 'Jupiter supports wealth',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      dimension: 'ACCUMULATION'
    });

    const dup1 = createDomainEvidence({
      id: 'EV_JUPITER_WEALTH_DUP1',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.JUPITER,
      house: 2,
      ruleId: 'TEST_RULE',
      statement: 'Jupiter supports wealth',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      dimension: 'ACCUMULATION'
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [ev, dup1]
    });

    // Dimension evidenceIds should be canonical (identityKey), not occurrence IDs
    // The dimension should have exactly 1 canonical evidence ID (the identityKey)
    expect(result.dimensionResults.ACCUMULATION.evidenceIds).toHaveLength(1);
    // Dimension summaries use semantic IDs; the trace's evidenceId remains a representative occurrence.
    const canonicalEvidence = result.reasoningTrace.primaryPromise[0];
    expect(result.dimensionResults.ACCUMULATION.evidenceIds[0]).toBe(canonicalEvidence.identityKey);
    expect(canonicalEvidence.sourceIds).toContain(canonicalEvidence.evidenceId);
    expect(canonicalEvidence.evidenceId).not.toBe(canonicalEvidence.identityKey);
    // The occurrence IDs should be in sourceIds, not evidenceIds
    expect(canonicalEvidence.sourceIds).toContain('EV_JUPITER_WEALTH');
    expect(canonicalEvidence.sourceIds).toContain('EV_JUPITER_WEALTH_DUP1');
  });

  it('W8: Canonical evidence IDs vs occurrence-level source IDs for primary evidence', () => {
    // Create 3 evidence items with the same identity (same sourceType, ruleId, source, phase, planet)
    // but different occurrence IDs
    const ev1 = createDomainEvidence({
      id: 'EV_JUPITER_WEALTH_1',
      sourceType: 'PLANET',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.JUPITER,
      ruleId: 'WEALTH_JUPITER_RELEVANCE_001',
      statement: 'Jupiter supports wealth accumulation',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      dimension: 'ACCUMULATION'
    });

    const ev2 = createDomainEvidence({
      id: 'EV_JUPITER_WEALTH_2',
      sourceType: 'PLANET',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.JUPITER,
      ruleId: 'WEALTH_JUPITER_RELEVANCE_001',
      statement: 'Jupiter supports wealth accumulation',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      dimension: 'ACCUMULATION'
    });

    const ev3 = createDomainEvidence({
      id: 'EV_JUPITER_WEALTH_3',
      sourceType: 'PLANET',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.JUPITER,
      ruleId: 'WEALTH_JUPITER_RELEVANCE_001',
      statement: 'Jupiter supports wealth accumulation',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      dimension: 'ACCUMULATION'
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [ev1, ev2, ev3]
    });

    // Canonical evidence IDs should be deduplicated to 1 (the identityKey)
    expect(result.primaryEvidenceIds).toHaveLength(1);
    // Occurrence-level source IDs should contain all 3 occurrence IDs
    expect(result.primarySourceIds).toHaveLength(3);

    // Summary IDs are semantic; the trace's evidenceId remains a representative occurrence.
    const canonicalEvidence = result.reasoningTrace.primaryPromise[0];
    expect(result.primaryEvidenceIds[0]).toBe(canonicalEvidence.identityKey);
    expect(canonicalEvidence.sourceIds).toContain(canonicalEvidence.evidenceId);
    expect(canonicalEvidence.evidenceId).not.toBe(canonicalEvidence.identityKey);

    // The source IDs should match the occurrence IDs
    expect(result.primarySourceIds).toEqual(canonicalEvidence.sourceIds);
    expect(result.primarySourceIds).toContain('EV_JUPITER_WEALTH_1');
    expect(result.primarySourceIds).toContain('EV_JUPITER_WEALTH_2');
    expect(result.primarySourceIds).toContain('EV_JUPITER_WEALTH_3');
  });

  it('P0: two occurrences sharing identityKey merge into one canonical record with occurrenceCount=2', () => {
    const ev1 = createDomainEvidence({
      id: 'WEALTH_2H_OCCURRENCE_1',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '2nd house strong - occurrence 1',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'WEALTH_2H_STRONG_001',
      dimension: 'ACCUMULATION',
      identityKey: 'WEALTH_2H_SEMANTIC'
    });

    const ev2 = createDomainEvidence({
      id: 'WEALTH_2H_OCCURRENCE_2',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '2nd house strong - occurrence 2',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'WEALTH_2H_STRONG_001',
      dimension: 'ACCUMULATION',
      identityKey: 'WEALTH_2H_SEMANTIC'
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [ev1, ev2]
    });

    // Canonical evidence IDs should be deduplicated to 1 (the identityKey)
    expect(result.primaryEvidenceIds).toHaveLength(1);
    expect(result.primaryEvidenceIds[0]).toBe('WEALTH_2H_SEMANTIC');

    // Occurrence-level source IDs should contain both occurrence IDs
    expect(result.primarySourceIds).toHaveLength(2);
    expect(result.primarySourceIds).toContain('WEALTH_2H_OCCURRENCE_1');
    expect(result.primarySourceIds).toContain('WEALTH_2H_OCCURRENCE_2');

    // Verify the canonical record in the reasoning trace
    const canonicalEvidence = result.reasoningTrace.primaryPromise[0];
    expect(canonicalEvidence.identityKey).toBe('WEALTH_2H_SEMANTIC');
    expect(canonicalEvidence.occurrenceCount).toBe(2);
    expect(canonicalEvidence.sourceIds).toEqual(['WEALTH_2H_OCCURRENCE_1', 'WEALTH_2H_OCCURRENCE_2']);
    // representativeOccurrenceId is sorted-first from sourceIds
    expect(canonicalEvidence.sourceIds[0]).toBe('WEALTH_2H_OCCURRENCE_1');
  });

  it('derives identity from both planet and HOUSE_n for repeated structural occurrences of one fact', () => {
    const first = createDomainEvidence({
      id: 'WEALTH_MOON_HOUSE_2_OCCURRENCE_1',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.MOON,
      house: 2,
      statement: 'Moon affliction of the 2nd-house wealth factor.',
      polarity: 'CHALLENGING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'WEALTH_2H_LORD_AFFLICTION_001',
      dimension: 'ACCUMULATION'
    });
    const second = createDomainEvidence({
      ...first,
      id: 'WEALTH_MOON_HOUSE_2_OCCURRENCE_2',
      statement: 'Repeated source record for the same Moon/2nd-house fact.'
    });

    const result = evaluateWealthReasoningHierarchy({ evidence: [first, second] });
    const canonicalEvidence = result.reasoningTrace.primaryPromise[0];

    expect(first.id).not.toBe(second.id);
    expect(canonicalEvidence.identityKey).toContain('MOON');
    expect(canonicalEvidence.identityKey).toContain('HOUSE_2');
    expect(canonicalEvidence.occurrenceCount).toBe(2);
    expect(canonicalEvidence.sourceIds).toEqual([
      'WEALTH_MOON_HOUSE_2_OCCURRENCE_1',
      'WEALTH_MOON_HOUSE_2_OCCURRENCE_2'
    ]);
  });

  it('P0: mapped relatedEvidenceIds and rootEvidenceIds survive canonicalization end-to-end', () => {
    const rootEvidence = createDomainEvidence({
      id: 'WEALTH_ROOT_OCCURRENCE',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Canonical root evidence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'WEALTH_ROOT_FACT_001',
      dimension: 'ACCUMULATION',
      identityKey: 'WEALTH_ROOT_SEMANTIC'
    });

    const derivedEvidence = createDomainEvidence({
      id: 'WEALTH_DERIVED_OCCURRENCE',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Derived evidence with root link',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'WEALTH_DERIVED_RULE_001',
      dimension: 'ACCUMULATION',
      identityKey: 'WEALTH_DERIVED_SEMANTIC',
      rootEvidenceIds: ['WEALTH_ROOT_SEMANTIC'],
      relatedEvidenceIds: ['WEALTH_ROOT_SEMANTIC']
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [rootEvidence, derivedEvidence]
    });

    // Both evidence should be present in primaryEvidenceIds
    expect(result.primaryEvidenceIds).toHaveLength(2);
    expect(result.primaryEvidenceIds).toContain('WEALTH_ROOT_SEMANTIC');
    expect(result.primaryEvidenceIds).toContain('WEALTH_DERIVED_SEMANTIC');

    // Verify the canonical derived evidence preserves relatedEvidenceIds and rootEvidenceIds
    const canonicalDerived = result.reasoningTrace.primaryPromise.find(
      (e) => e.identityKey === 'WEALTH_DERIVED_SEMANTIC'
    );
    expect(canonicalDerived).toBeDefined();
    expect(canonicalDerived?.rootEvidenceIds).toEqual(['WEALTH_ROOT_SEMANTIC']);
    expect(canonicalDerived?.relatedEvidenceIds).toEqual(['WEALTH_ROOT_SEMANTIC']);
  });

  it('P0: multi-occurrence merge into linked roots preserves relationships', () => {
    const rootEvidence = createDomainEvidence({
      id: 'WEALTH_ROOT_OCCURRENCE',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Canonical root evidence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'WEALTH_ROOT_FACT_001',
      dimension: 'ACCUMULATION',
      identityKey: 'WEALTH_ROOT_SEMANTIC'
    });

    const derivedOccurrence1 = createDomainEvidence({
      id: 'WEALTH_DERIVED_OCCURRENCE_1',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Derived evidence occurrence 1',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'WEALTH_DERIVED_RULE_001',
      dimension: 'ACCUMULATION',
      identityKey: 'WEALTH_DERIVED_SEMANTIC',
      rootEvidenceIds: ['WEALTH_ROOT_SEMANTIC'],
      relatedEvidenceIds: ['WEALTH_ROOT_SEMANTIC']
    });

    const derivedOccurrence2 = createDomainEvidence({
      id: 'WEALTH_DERIVED_OCCURRENCE_2',
      sourceType: 'HOUSE',
      domain: 'WEALTH',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Derived evidence occurrence 2',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'WEALTH_DERIVED_RULE_001',
      dimension: 'ACCUMULATION',
      identityKey: 'WEALTH_DERIVED_SEMANTIC',
      rootEvidenceIds: ['WEALTH_ROOT_SEMANTIC'],
      relatedEvidenceIds: ['WEALTH_ROOT_SEMANTIC']
    });

    const result = evaluateWealthReasoningHierarchy({
      evidence: [rootEvidence, derivedOccurrence1, derivedOccurrence2]
    });

    // Canonical evidence IDs should be deduplicated to 2 (root + derived)
    expect(result.primaryEvidenceIds).toHaveLength(2);
    expect(result.primaryEvidenceIds).toContain('WEALTH_ROOT_SEMANTIC');
    expect(result.primaryEvidenceIds).toContain('WEALTH_DERIVED_SEMANTIC');

    // Occurrence-level source IDs should contain all 3 occurrence IDs
    expect(result.primarySourceIds).toHaveLength(3);
    expect(result.primarySourceIds).toContain('WEALTH_ROOT_OCCURRENCE');
    expect(result.primarySourceIds).toContain('WEALTH_DERIVED_OCCURRENCE_1');
    expect(result.primarySourceIds).toContain('WEALTH_DERIVED_OCCURRENCE_2');

    // Verify the canonical derived evidence preserves relationships and occurrenceCount
    const canonicalDerived = result.reasoningTrace.primaryPromise.find(
      (e) => e.identityKey === 'WEALTH_DERIVED_SEMANTIC'
    );
    expect(canonicalDerived).toBeDefined();
    expect(canonicalDerived?.occurrenceCount).toBe(2);
    expect(canonicalDerived?.rootEvidenceIds).toEqual(['WEALTH_ROOT_SEMANTIC']);
    expect(canonicalDerived?.sourceIds).toEqual(['WEALTH_DERIVED_OCCURRENCE_1', 'WEALTH_DERIVED_OCCURRENCE_2']);
  });
});
