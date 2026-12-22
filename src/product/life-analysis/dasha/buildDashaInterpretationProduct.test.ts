import { describe, it, expect } from 'vitest';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { buildDashaInterpretationProduct } from './buildDashaInterpretationProduct';
import { mapActiveDasha } from './activeDashaMapper';
import { buildLifeAnalysisViewModel } from '../lifeAnalysisMapper';
import { runLifeAnalysisProduct } from '../lifeAnalysisProductService';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { STAGE1_GOLDEN_CAREER, STAGE1_GOLDEN_WEALTH } from '../../../integration/stage1/stage1GoldenFixture';
import { buildLifeAnalysis } from '../../../domain/synthesis';
import type { ActiveDashaInterpretation } from '../../../engine/dashaInterpretation/dashaInterpretationTypes';
import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaCanonicalEffect,
  CareerDashaCanonicalLevel,
  CareerDashaCanonicalPeriod
} from '../../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { ReasoningDirection, DomainStrength } from '../../../domain/reasoning/reasoningTypes';
import { Planet } from '../../../types';
import { assessCareerDashaPeriod } from '../../../domain/career/careerDasha/careerDashaPeriodAssessment';

function makeCanonicalCareerDasha(
  current: ActiveDashaInterpretation
): CareerDashaCanonicalAnalysis {
  const periodInputs = [
    { level: 'MD' as const, source: current.mahadasha, role: 'PRIMARY_DRIVER' as const, effect: 'CHALLENGES' as const, direction: 'CHALLENGE' as const },
    { level: 'AD' as const, source: current.antardasha, role: 'MODIFIER' as const, effect: 'DOES_NOT_ACTIVATE' as const, direction: 'NEUTRAL' as const },
    { level: 'PD' as const, source: current.pratyantardasha, role: 'REFINEMENT' as const, effect: 'ACTIVATES' as const, direction: 'SUPPORT' as const }
  ];
  const periods: CareerDashaCanonicalPeriod[] = periodInputs.map(({ level, source, role, effect, direction }) => ({
    level,
    assessment: assessCareerDashaPeriod({ level }),
    planet: source.planet,
    role,
    semanticStatus: effect === 'CHALLENGES' ? 'CHALLENGING' : effect === 'DOES_NOT_ACTIVATE' ? 'NEUTRAL' : 'SUPPORTIVE',
    effect,
    direction,
    strength: 'MODERATE' as const,
    statement: `${level} canonical career activation.`,
    conditionAssessment: 'PARTIAL' as const,
    afflictionAssessed: false,
    expressionAnalysisStatus: level === 'MD' ? 'FAILED' as const : 'EXECUTED' as const,
    diagnostics: level === 'MD'
      ? ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE' as const]
      : []
  }));
  const md = periods[0]!;
  const ad = periods[1]!;
  const pd = periods[2]!;
  const levels: readonly CareerDashaCanonicalLevel[] = ['MD', 'AD', 'PD'];
  const effects: readonly CareerDashaCanonicalEffect[] = [
    'CHALLENGES',
    'DOES_NOT_ACTIVATE',
    'ACTIVATES'
  ];
  const directions: readonly ReasoningDirection[] = ['CHALLENGE', 'NEUTRAL', 'SUPPORT'];
  const evidence = levels.map((level, index) => ({
    identityKey: `CAREER_DASHA:${level}:${periodInputs[index].source.planet}`,
    id: `CAREER_DASHA:${level}:${periodInputs[index].source.planet}:${effects[index]}`,
    level,
    periodIdentityScope: 'UNSCOPED' as const,
    planet: periodInputs[index].source.planet,
    role: periodInputs[index].role,
    effect: effects[index],
    direction: directions[index],
    strength: 'MODERATE' as DomainStrength,
    statement: `${level} canonical career activation.`,
    sourceIds: [`source-${level}`],
    provenance: {
      source: 'C9_DASHA' as const,
      activationLevel: level,
      ruleIds: [`rule-${level}`],
      natalRootIds: [`root-${level}`]
    },
    conditionAssessment: 'PARTIAL' as const
  }));

  return {
    semanticStatus: 'CHALLENGING',
    overallEffect: 'CHALLENGES',
    overallDirection: 'CHALLENGE',
    overallStrength: 'MODERATE',
    dominantLevel: 'MD',
    resolutionStatus: 'RESOLVED',
    md,
    ad,
    pd,
    evidence,
    rootEvidenceIds: ['root-MD', 'root-AD', 'root-PD'],
    statement: 'Canonical career Dasha analysis.'
  };
}

describe('D03 — Life Analysis Active Dasha Product Layer', () => {
  const fixedAsOf = '2024-06-01T00:00:00.000Z';
  const outOfRangeAsOf = '2500-01-01T00:00:00.000Z';

  it('Test 1: returns status UNAVAILABLE and empty evidence when current is undefined/absent', () => {
    const product = buildDashaInterpretationProduct(undefined);

    expect(product.status).toBe('UNAVAILABLE');
    expect(product.evidence).toEqual([]);
    expect(product.mahadasha).toBeUndefined();
    expect(product.antardasha).toBeUndefined();
    expect(product.pratyantardasha).toBeUndefined();
    expect(product.pair).toBeUndefined();
  });

  it('Test 2: returns status AVAILABLE when active dasha interpretation is present', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current;

    expect(current).toBeDefined();
    const product = buildDashaInterpretationProduct(current);

    expect(product.status).toBe('AVAILABLE');
    expect(product.mahadasha).toBeDefined();
    expect(product.antardasha).toBeDefined();
    expect(product.pratyantardasha).toBeDefined();
  });

  it('Test 3: maps mahadasha planet, level, start, end, placement, ownedHouses, functionalRoles, and confidence accurately', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const product = buildDashaInterpretationProduct(current);

    const md = product.mahadasha!;
    expect(md.planet).toBe(current.mahadasha.planet);
    expect(md.level).toBe('MAHADASHA');
    expect(md.start).toBe(current.mahadasha.start);
    expect(md.end).toBe(current.mahadasha.end);
    expect(md.placement.house).toBe(current.mahadasha.natal.house);
    expect(md.placement.sign).toBe(current.mahadasha.natal.sign);
    expect(md.ownedHouses).toEqual(current.mahadasha.natal.ownedHouses);
    expect(md.functionalRoles).toEqual(current.mahadasha.natal.functionalRoles);
    expect(md.confidence).toBe(current.mahadasha.confidence);
    expect(md.castAspects).toEqual(current.mahadasha.natal.castAspects);
    expect(md.receivedAspects).toEqual(current.mahadasha.natal.receivedAspects);
    expect(md.yogaParticipation).toEqual(current.mahadasha.natal.yogaParticipation);
    if (current.mahadasha.natal.strength) {
      expect(md.strength?.totalRupa).toBe(current.mahadasha.natal.strength.totalRupa);
      expect(md.strength?.percentageOfMinimum).toBe(current.mahadasha.natal.strength.percentageOfMinimum);
    }
  });

  it('Test 4: maps antardasha planet, level, start, end, placement, ownedHouses, functionalRoles, and confidence accurately', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const product = buildDashaInterpretationProduct(current);

    const ad = product.antardasha!;
    expect(ad.planet).toBe(current.antardasha.planet);
    expect(ad.level).toBe('ANTARDASHA');
    expect(ad.start).toBe(current.antardasha.start);
    expect(ad.end).toBe(current.antardasha.end);
    expect(ad.placement.house).toBe(current.antardasha.natal.house);
    expect(ad.placement.sign).toBe(current.antardasha.natal.sign);
    expect(ad.ownedHouses).toEqual(current.antardasha.natal.ownedHouses);
    expect(ad.functionalRoles).toEqual(current.antardasha.natal.functionalRoles);
    expect(ad.confidence).toBe(current.antardasha.confidence);
    expect(ad.castAspects).toEqual(current.antardasha.natal.castAspects);
    expect(ad.receivedAspects).toEqual(current.antardasha.natal.receivedAspects);
    expect(ad.yogaParticipation).toEqual(current.antardasha.natal.yogaParticipation);
    if (current.antardasha.natal.strength) {
      expect(ad.strength?.totalRupa).toBe(current.antardasha.natal.strength.totalRupa);
      expect(ad.strength?.percentageOfMinimum).toBe(current.antardasha.natal.strength.percentageOfMinimum);
    }
  });

  it('Test 5: maps pratyantardasha planet, level, start, end, placement, ownedHouses, functionalRoles, and confidence accurately', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const product = buildDashaInterpretationProduct(current);

    const pd = product.pratyantardasha!;
    expect(pd.planet).toBe(current.pratyantardasha.planet);
    expect(pd.level).toBe('PRATYANTARDASHA');
    expect(pd.start).toBe(current.pratyantardasha.start);
    expect(pd.end).toBe(current.pratyantardasha.end);
    expect(pd.placement.house).toBe(current.pratyantardasha.natal.house);
    expect(pd.placement.sign).toBe(current.pratyantardasha.natal.sign);
    expect(pd.ownedHouses).toEqual(current.pratyantardasha.natal.ownedHouses);
    expect(pd.functionalRoles).toEqual(current.pratyantardasha.natal.functionalRoles);
    expect(pd.confidence).toBe(current.pratyantardasha.confidence);
    expect(pd.castAspects).toEqual(current.pratyantardasha.natal.castAspects);
    expect(pd.receivedAspects).toEqual(current.pratyantardasha.natal.receivedAspects);
    expect(pd.yogaParticipation).toEqual(current.pratyantardasha.natal.yogaParticipation);
    if (current.pratyantardasha.natal.strength) {
      expect(pd.strength?.totalRupa).toBe(current.pratyantardasha.natal.strength.totalRupa);
      expect(pd.strength?.percentageOfMinimum).toBe(current.pratyantardasha.natal.strength.percentageOfMinimum);
    }
  });

  it('Test 6: maps antardasha pair interpretation (mahadashaLord, antardashaLord, sharedHouses, combinedHouseSet, relationshipEvidence) when present', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const pair = current.antardasha.pairInterpretation;

    expect(pair).toBeDefined();
    const product = buildDashaInterpretationProduct(current);

    expect(product.pair).toBeDefined();
    expect(product.pair?.mahadashaLord).toBe(pair!.mahadashaLord);
    expect(product.pair?.antardashaLord).toBe(pair!.antardashaLord);
    expect(product.pair?.sharedHouses).toEqual(pair!.sharedHouses);
    expect(product.pair?.combinedHouseSet).toEqual(pair!.combinedHouseSet);
    expect(product.pair?.relationshipEvidence).toEqual(pair!.relationshipEvidence);
  });

  it('Test 7: handles missing pair interpretation cleanly without errors', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;

    const currentWithoutPair: ActiveDashaInterpretation = {
      ...current,
      antardasha: {
        ...current.antardasha,
        pairInterpretation: undefined
      }
    };

    const product = buildDashaInterpretationProduct(currentWithoutPair);
    expect(product.status).toBe('AVAILABLE');
    expect(product.pair).toBeUndefined();
  });

  it('Test 8: preserves top-level evidence, confidence, and timestamp at from engine ActiveDashaInterpretation', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const product = buildDashaInterpretationProduct(current);

    expect(product.evidence).toEqual(current.evidence);
    expect(product.confidence).toBe(current.confidence);
    expect(product.at).toBe(current.at);
  });

  it('projects canonical C9 per-level activations and omits the legacy Career domain verdict', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const canonicalDasha = makeCanonicalCareerDasha(current);
    const legacyCareer = {
      domain: 'CAREER',
      effect: 'SUPPORT' as const,
      confidence: 1,
      supportingEvidenceIds: ['legacy-support'],
      challengingEvidenceIds: [],
      neutralEvidenceIds: [],
      activatedHouses: [10],
      summary: 'Legacy career verdict must not be forwarded.'
    };
    const currentWithLegacyCareer = {
      ...current,
      mahadasha: {
        ...current.mahadasha,
        domainSynthesis: [...(current.mahadasha.domainSynthesis ?? []), legacyCareer]
      }
    };

    const product = buildDashaInterpretationProduct(currentWithLegacyCareer, canonicalDasha);

    expect(product.mahadasha?.canonicalCareerActivation).toMatchObject({
      level: 'MD',
      planet: current.mahadasha.planet,
      effect: 'CHALLENGES',
      direction: 'CHALLENGE',
      conditionAssessment: 'PARTIAL',
      expressionAnalysisStatus: 'FAILED',
      diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'],
      evidenceIds: [canonicalDasha.evidence[0].id],
      sourceIds: ['source-MD'],
      ruleIds: ['rule-MD']
    });
    expect(product.mahadasha?.domainSynthesis?.some((item) => item.domain === 'CAREER')).toBe(false);
    expect(product.mahadasha?.domainSynthesis?.some((item) => item.domain === 'WEALTH')).toBe(true);
    expect(product.antardasha?.canonicalCareerActivation?.effect).toBe('DOES_NOT_ACTIVATE');
    expect(product.pratyantardasha?.canonicalCareerActivation?.effect).toBe('ACTIVATES');
  });

  it('does not fallback to legacy Career domain synthesis without canonical C9 data', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const product = buildDashaInterpretationProduct(current);

    expect(product.mahadasha?.canonicalCareerActivation).toBeUndefined();
    expect(product.mahadasha?.domainSynthesis?.some((item) => item.domain === 'CAREER')).toBe(false);
  });

  it('Test 9: wires activeDasha into buildLifeAnalysisViewModel with status AVAILABLE when current dasha is present', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const analysis = buildLifeAnalysis([STAGE1_GOLDEN_CAREER, STAGE1_GOLDEN_WEALTH]);

    const viewModel = buildLifeAnalysisViewModel(
      analysis,
      STAGE1_GOLDEN_CAREER,
      STAGE1_GOLDEN_WEALTH,
      [],
      horoscope.dashaInterpretation?.current
    );

    expect(viewModel.activeDasha).toBeDefined();
    expect(viewModel.activeDasha?.status).toBe('AVAILABLE');
    expect(viewModel.activeDasha?.mahadasha?.planet).toBe(horoscope.dashaInterpretation?.current?.mahadasha.planet);
    expect(viewModel.activeDasha?.antardasha?.planet).toBe(horoscope.dashaInterpretation?.current?.antardasha.planet);
    expect(viewModel.activeDasha?.pratyantardasha?.planet).toBe(horoscope.dashaInterpretation?.current?.pratyantardasha.planet);
  });

  it('Test 10: leaves activeDasha undefined in buildLifeAnalysisViewModel when current dasha is absent / out of range', () => {
    const horoscopeOutOfRange = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: outOfRangeAsOf });
    const analysis = buildLifeAnalysis([STAGE1_GOLDEN_CAREER, STAGE1_GOLDEN_WEALTH]);

    const viewModel = buildLifeAnalysisViewModel(
      analysis,
      STAGE1_GOLDEN_CAREER,
      STAGE1_GOLDEN_WEALTH,
      [],
      horoscopeOutOfRange.dashaInterpretation?.current
    );

    expect(viewModel.activeDasha).toBeUndefined();
    expect(mapActiveDasha(horoscopeOutOfRange.dashaInterpretation?.current)).toBeUndefined();
  });

  it('Test 11: surfaces deterministic activeDasha across full runLifeAnalysisProduct pipeline matching horoscope.dashaInterpretation.current', async () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const context = createAnalysisContext({
      asOf: fixedAsOf,
      methodology: {
        zodiacSystem: 'SIDEREAL',
        houseSystem: 'WHOLE_SIGN',
        ayanamsa: 'LAHIRI',
        calculationEngine: 'ASTRO_CORE_V1',
        rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
        vargaRules: 'PARASHARA_D10_D2',
        dashaSystem: 'VIMSHOTTARI'
      }
    });
    const productState = await runLifeAnalysisProduct({
      horoscope,
      context,
      includeAiExplanation: false
    });

    expect(productState.status).toBe('READY');
    expect(productState.analysis?.activeDasha).toBeDefined();
    expect(productState.analysis?.activeDasha?.status).toBe('AVAILABLE');

    const expectedCurrent = horoscope.dashaInterpretation?.current!;
    const activeDashaVM = productState.analysis!.activeDasha!;

    expect(activeDashaVM.mahadasha?.planet).toBe(expectedCurrent.mahadasha.planet);
    expect(activeDashaVM.mahadasha?.start).toBe(expectedCurrent.mahadasha.start);
    expect(activeDashaVM.mahadasha?.end).toBe(expectedCurrent.mahadasha.end);

    expect(activeDashaVM.antardasha?.planet).toBe(expectedCurrent.antardasha.planet);
    expect(activeDashaVM.antardasha?.start).toBe(expectedCurrent.antardasha.start);
    expect(activeDashaVM.antardasha?.end).toBe(expectedCurrent.antardasha.end);

    expect(activeDashaVM.pratyantardasha?.planet).toBe(expectedCurrent.pratyantardasha.planet);
    expect(activeDashaVM.pratyantardasha?.start).toBe(expectedCurrent.pratyantardasha.start);
    expect(activeDashaVM.pratyantardasha?.end).toBe(expectedCurrent.pratyantardasha.end);

    expect(activeDashaVM.pair?.mahadashaLord).toBe(expectedCurrent.antardasha.pairInterpretation?.mahadashaLord);
    expect(activeDashaVM.pair?.antardashaLord).toBe(expectedCurrent.antardasha.pairInterpretation?.antardashaLord);
  });

  it('Test 12: fabrication regression - returns undefined for mahadasha/levels when natal activation is absent, never fabricating SUN/ARIES fallback', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;

    const currentWithMissingNatal: ActiveDashaInterpretation = {
      ...current,
      mahadasha: {
        ...current.mahadasha,
        natal: undefined as any
      },
      antardasha: {
        ...current.antardasha,
        natal: undefined as any
      },
      pratyantardasha: {
        ...current.pratyantardasha,
        natal: undefined as any
      }
    };

    const product = buildDashaInterpretationProduct(currentWithMissingNatal);

    expect(product.status).toBe('AVAILABLE');
    expect(product.mahadasha).toBeUndefined();
    expect(product.antardasha).toBeUndefined();
    expect(product.pratyantardasha).toBeUndefined();
  });

  it('emits C9_PERIOD_PLANET_MISMATCH diagnostic when canonical period planet differs from the activation planet', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const canonicalDasha = makeCanonicalCareerDasha(current);
    const mismatchedCanonical: CareerDashaCanonicalAnalysis = {
      ...canonicalDasha,
      md: {
        ...canonicalDasha.md,
        planet: canonicalDasha.md.planet === Planet.JUPITER ? Planet.SATURN : Planet.JUPITER
      }
    };

    const product = buildDashaInterpretationProduct(current, mismatchedCanonical);

    expect(product.diagnostics).toEqual([
      expect.objectContaining({
        code: 'C9_PERIOD_PLANET_MISMATCH',
        level: 'MD',
        activationPlanet: current.mahadasha.natal.planet,
        canonicalPlanet: mismatchedCanonical.md.planet
      })
    ]);
    // The mismatched canonical activation is still withheld from the period product.
    expect(product.mahadasha?.canonicalCareerActivation).toBeUndefined();
    // Matching AD/PD levels produce no diagnostics.
    expect(product.diagnostics).toHaveLength(1);
  });

  it('emits C9_PERIOD_MISSING when an engine period has no canonical C9 period', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const canonicalDasha = makeCanonicalCareerDasha(current);
    const missingCanonicalMd = {
      ...canonicalDasha,
      md: undefined
    } as unknown as CareerDashaCanonicalAnalysis;

    const product = buildDashaInterpretationProduct(current, missingCanonicalMd);

    expect(product.diagnostics).toEqual([
      expect.objectContaining({
        code: 'C9_PERIOD_MISSING',
        level: 'MD',
        activationPlanet: current.mahadasha.natal.planet
      })
    ]);
    expect(product.mahadasha?.canonicalCareerActivation).toBeUndefined();
  });

  it('emits ENGINE_PERIOD_MISSING when a canonical C9 period has no engine period', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const canonicalDasha = makeCanonicalCareerDasha(current);
    const missingEngineMd = {
      ...current,
      mahadasha: undefined
    } as unknown as ActiveDashaInterpretation;

    const product = buildDashaInterpretationProduct(missingEngineMd, canonicalDasha);

    expect(product.diagnostics).toEqual([
      expect.objectContaining({
        code: 'ENGINE_PERIOD_MISSING',
        level: 'MD',
        canonicalPlanet: canonicalDasha.md.planet
      })
    ]);
    expect(product.mahadasha).toBeUndefined();
  });

  it('emits no diagnostics when canonical planets match the activation planets', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const canonicalDasha = makeCanonicalCareerDasha(current);

    const product = buildDashaInterpretationProduct(current, canonicalDasha);

    expect(product.diagnostics).toBeUndefined();
  });

  it('projects a sanitized canonical activation statement free of raw enum tokens', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const current = horoscope.dashaInterpretation?.current!;
    const canonicalDasha = makeCanonicalCareerDasha(current);
    // Simulate the domain-layer diagnostic prose that embeds enum tokens.
    const enumLaden: CareerDashaCanonicalAnalysis = {
      ...canonicalDasha,
      md: {
        ...canonicalDasha.md,
        statement:
          'MD period for planet JUPITER. Role: PRIMARY_DRIVER. Effect: ACTIVATES. ' +
          'Direction: SUPPORT. Strength: STRONG. Evidence count: 5.'
      }
    };

    const product = buildDashaInterpretationProduct(current, enumLaden);
    const statement = product.mahadasha?.canonicalCareerActivation?.statement ?? '';

    expect(statement).not.toMatch(/[A-Z]+_[A-Z]+/);
    expect(statement).not.toContain('PRIMARY_DRIVER');
    expect(statement).toContain('MD period for planet');
    expect(statement).toContain('primary driver');
    // The domain artifact itself is left untouched.
    expect(enumLaden.md.statement).toContain('PRIMARY_DRIVER');
  });
});
