import { describe, it, expect, vi } from 'vitest';
import { calculateHoroscope } from '../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { Planet } from '../../types';
import type { Horoscope } from '../../types';
import type { AiEvidence } from '../types/aiContextTypes';
import { AI_CONTEXT_SCHEMA_VERSION } from '../types/aiTypes';
import {
  buildAiContext,
  buildAiContextEvidenceLookup,
  buildEvidenceFromDomainInterpretations,
  projectDomainEvidenceToAi,
  projectDashaEvidenceToAi,
  buildDashaEvidence,
  toAiConfidence
} from './aiContextFactory';
import type { CareerFinalSynthesisResult } from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerProfessionAnalysis } from '../../domain/career/careerProfession/careerProfessionTypes';
import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaCanonicalEvidence
} from '../../domain/career/careerDasha/careerDashaCanonicalTypes';
import { formatCanonicalDashaPeriodStatement } from '../../domain/career/careerDasha/careerDashaPeriodStatement';
import { assessCareerDashaPeriod } from '../../domain/career/careerDasha/careerDashaPeriodAssessment';
import type { CareerInternalArtifacts } from '../../domain/career/careerTypes';
import { buildLifeAnalysis } from '../../domain/synthesis';
import {
  DomainInterpretation,
  createDomainInterpretation,
  createDomainEvidence,
  createNatalPromise,
  createDashaActivation,
  createTransitTrigger,
  createDomainConclusion,
  mapPeriodToCanonicalEvidenceIds
} from '../../domain/interpretation';
import { createAiRequest } from '../api/createAiRequest';
import { YogaType, YogaCategory, YogaStrength, YogaStrengthLevel } from '../../engine/yoga/yogaTypes';
import {
  analyzeDashaInterpretation,
  analyzeActiveDasha
} from '../../engine/dashaInterpretation/dashaInterpretation';
import { interpretCareerV2 } from '../../domain/career/CareerDomainInterpreterV2';
import { interpretWealthV2 } from '../../domain/wealth/WealthDomainInterpreterV2';
import { resolveAnalysisTemporalState } from '../../core/analysis/resolveAnalysisTemporalState';
import { createAnalysisContext } from '../../core/analysis/analysisContextFactory';
import { mapMethodology, mapProductAnalysis } from '../../product/analysis/productAnalysisMapper';
import { buildLifeAnalysisViewModel } from '../../product/life-analysis/lifeAnalysisMapper';
import { projectCanonicalCareerC11 } from './careerIntelligenceProjection';
import type { DomainReasoningOptions } from '../../domain/reasoning/reasoningTypes';

function makeCanonicalDashaAnalysis(
  mdPlanet: Planet,
  adPlanet: Planet,
  pdPlanet: Planet
): CareerDashaCanonicalAnalysis {
  const period = (
    level: 'MD' | 'AD' | 'PD',
    planet: Planet,
    role: 'PRIMARY_DRIVER' | 'MODIFIER' | 'REFINEMENT'
  ) => ({
    level,
    assessment: assessCareerDashaPeriod({ level }),
    planet,
    role,
    semanticStatus: 'SUPPORTIVE' as const,
    effect: 'ACTIVATES' as const,
    direction: 'SUPPORT' as const,
    strength: 'STRONG' as const,
    statement: `C9 ${level} activates career.`,
    conditionAssessment: 'FULL' as const
  });

  return {
    semanticStatus: 'SUPPORTIVE',
    overallEffect: 'ACTIVATES',
    overallDirection: 'SUPPORT',
    overallStrength: 'STRONG',
    dominantLevel: 'MD',
    resolutionStatus: 'RESOLVED',
    md: period('MD', mdPlanet, 'PRIMARY_DRIVER'),
    ad: period('AD', adPlanet, 'MODIFIER'),
    pd: period('PD', pdPlanet, 'REFINEMENT'),
    evidence: [],
    rootEvidenceIds: [],
    statement: 'Canonical C9 career dasha analysis.'
  };
}

/** Explicit synthetic C9 occurrence ownership for adapter-consumer fixtures. */
function withDashaOccurrences(
  canonical: CareerDashaCanonicalAnalysis,
  rows: readonly { level: 'MD' | 'AD' | 'PD'; id: string; direction?: CareerDashaCanonicalEvidence['direction']; effect?: CareerDashaCanonicalEvidence['effect'] }[]
): CareerDashaCanonicalAnalysis {
  return {
    ...canonical,
    evidence: rows.map(({ level, id, direction, effect }): CareerDashaCanonicalEvidence => {
      const period = level === 'MD' ? canonical.md : level === 'AD' ? canonical.ad : canonical.pd;
      return {
        id, identityKey: id, level, periodIdentityScope: 'UNSCOPED',
        planet: period.planet, role: period.role, effect: effect ?? period.effect,
        direction: direction ?? period.direction, strength: period.strength,
        statement: period.statement, sourceIds: [],
        provenance: { source: 'C9_DASHA', activationLevel: level, natalRootIds: [] }
      };
    })
  };
}

describe('AI Context Factory', () => {
  const horoscope = calculateHoroscope(
    CANONICAL_BIRTH_DETAILS,
    undefined,
    CANONICAL_BIRTH_DETAILS.dateTimeStr
  );

  function makeDomainOptions(asOf?: string): DomainReasoningOptions {
    const context = createAnalysisContext({
      asOf: asOf || CANONICAL_BIRTH_DETAILS.dateTimeStr,
      methodology: mapMethodology(CANONICAL_BIRTH_DETAILS)
    });
    const temporalState = resolveAnalysisTemporalState(horoscope, context);
    return { context, temporalState };
  }

  describe('evidence identity lookup', () => {
    const makeEvidence = (id: string, identityKey: string, statement: string): AiEvidence => ({
      id,
      source: 'CAREER',
      effect: 'SUPPORT',
      strength: 'STRONG',
      statement,
      identityKey
    });

    it('resolves both occurrence id and identity key to the same evidence object', () => {
      const evidence = makeEvidence('occurrence-a', 'identity-a', 'Evidence A');
      const lookup = buildAiContextEvidenceLookup([evidence]);

      expect(lookup.get('occurrence-a')).toBe(evidence);
      expect(lookup.get('identity-a')).toBe(evidence);
    });

    it('uses the last evidence item for a duplicate identity key while preserving occurrence lookups', () => {
      const first = makeEvidence('occurrence-a', 'shared-identity', 'First');
      const second = makeEvidence('occurrence-b', 'shared-identity', 'Second');
      const lookup = buildAiContextEvidenceLookup([first, second]);

      expect(lookup.get('shared-identity')).toBe(second);
      expect(lookup.get('occurrence-a')).toBe(first);
      expect(lookup.get('occurrence-b')).toBe(second);
    });

    it('keeps distinct evidence occurrences isolated', () => {
      const first = makeEvidence('occurrence-a', 'identity-a', 'First');
      const second = makeEvidence('occurrence-b', 'identity-b', 'Second');
      const lookup = buildAiContextEvidenceLookup([first, second]);

      expect(lookup.get('occurrence-a')?.statement).toBe('First');
      expect(lookup.get('identity-a')?.statement).toBe('First');
      expect(lookup.get('occurrence-b')?.statement).toBe('Second');
      expect(lookup.get('identity-b')?.statement).toBe('Second');
      expect(lookup.get('identity-a')).not.toBe(lookup.get('identity-b'));
    });
  });

  const analysisContext = createAnalysisContext({
    asOf: CANONICAL_BIRTH_DETAILS.dateTimeStr,
    methodology: mapMethodology(CANONICAL_BIRTH_DETAILS)
  });
  const temporalState = resolveAnalysisTemporalState(horoscope, analysisContext);
  const career = interpretCareerV2(horoscope, { context: analysisContext, temporalState });
  const wealth = interpretWealthV2(horoscope, { context: analysisContext, temporalState });
  const context = buildAiContext(horoscope, {
    domainInterpretations: [career, wealth],
    temporalState
  });

  it('uses C9 hierarchy effects and preserves partial condition assessment in AI timing facts', () => {
    const baseDasha = career.conclusionData?.internalArtifacts?.canonicalDashaAnalysis;
    if (!baseDasha) {
      throw new Error('Expected canonical C9 dasha analysis from the career interpreter.');
    }

    const interpretation: DomainInterpretation = {
      ...career,
      conclusionData: {
        ...career.conclusionData,
        internalArtifacts: {
          ...career.conclusionData?.internalArtifacts,
          canonicalDashaAnalysis: {
            ...baseDasha,
            md: {
              ...baseDasha.md,
              planet: Planet.SATURN,
              effect: 'CHALLENGES',
              conditionAssessment: 'PARTIAL'
            },
            ad: {
              ...baseDasha.ad,
              planet: Planet.MERCURY,
              effect: 'ACTIVATES',
              conditionAssessment: 'FULL'
            },
            pd: {
              ...baseDasha.pd,
              planet: Planet.VENUS,
              effect: 'ACTIVATES',
              conditionAssessment: 'FULL'
            }
          }
        }
      }
    };
    const aiContext = buildAiContext(horoscope, {
      domainInterpretations: [interpretation],
      temporalState
    });

    expect(aiContext.career?.timing?.hierarchy?.primary.effect).toBe('CHALLENGES');
    expect(aiContext.career?.timing?.hierarchy?.primary.conditionAssessment).toBe('PARTIAL');
  });

  it.each([
    {
      name: 'D1 unavailable with D10 support',
      c11: {
        finalStatus: 'INSUFFICIENT_DATA',
        finalDirection: 'UNAVAILABLE',
        finalStrength: 'UNDETERMINED',
        natalDirection: 'UNAVAILABLE',
        natalStrength: 'UNDETERMINED',
        d10Direction: 'SUPPORT'
      },
      professionStatus: 'INSUFFICIENT_DATA',
      expectedNatalDirection: 'UNAVAILABLE',
      expectedFinalStatus: 'INSUFFICIENT_DATA'
    },
    {
      name: 'MIXED promise with available ranking',
      c11: {
        finalStatus: 'MIXED',
        natalDirection: 'MIXED',
        natalStrength: 'MIXED',
        finalDirection: 'MIXED'
      },
      professionStatus: 'PARTIAL',
      rankingStatus: 'AVAILABLE',
      expectedNatalDirection: 'MIXED',
      expectedFinalStatus: 'MIXED'
    },
    {
      name: 'SUPPORT with partial profession status',
      c11: {
        finalStatus: 'SUPPORTED',
        natalDirection: 'SUPPORT',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG'
      },
      professionStatus: 'PARTIAL',
      expectedNatalDirection: 'SUPPORT',
      expectedFinalStatus: 'SUPPORTED'
    },
    {
      name: 'SUPPORT with unavailable ranking',
      c11: {
        finalStatus: 'SUPPORTED',
        natalDirection: 'SUPPORT',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG'
      },
      professionStatus: 'PARTIAL',
      rankingStatus: 'UNAVAILABLE',
      expectedNatalDirection: 'SUPPORT',
      expectedFinalStatus: 'SUPPORTED'
    },
    {
      name: 'partial C9 with supported C11',
      c11: {
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        natalDirection: 'SUPPORT'
      },
      dashaAssessment: 'PARTIAL',
      expectedNatalDirection: 'SUPPORT',
      expectedFinalStatus: 'SUPPORTED'
    },
    {
      name: 'sustainability remains not assessed',
      c11: {
        finalStatus: 'SUPPORTED',
        finalStrength: 'STRONG',
        finalDirection: 'SUPPORT',
        natalDirection: 'SUPPORT'
      },
      sustainabilityNotAssessed: true,
      expectedNatalDirection: 'SUPPORT',
      expectedFinalStatus: 'SUPPORTED'
    },
    {
      name: 'supported C11 with zero profession candidates',
      c11: {
        finalStatus: 'SUPPORTED',
        finalStrength: 'STRONG',
        finalDirection: 'SUPPORT',
        natalDirection: 'SUPPORT'
      },
      professionStatus: 'INSUFFICIENT_DATA',
      zeroCandidates: true,
      expectedNatalDirection: 'SUPPORT',
      expectedFinalStatus: 'SUPPORTED'
    }
  ] as const)(
    'C-20 full-context projection does not upgrade $name',
    ({
      c11: c11Overrides,
      professionStatus,
      rankingStatus,
      dashaAssessment,
      sustainabilityNotAssessed,
      zeroCandidates,
      expectedNatalDirection,
      expectedFinalStatus
    }) => {
      const baseC11 = career.conclusionData?.canonicalCareerFinalSynthesis;
      const baseProfession = career.conclusionData?.careerProfessionAnalysis;
      if (!baseC11 || !baseProfession) {
        throw new Error('Full-context C-20 test requires canonical C11 and profession analysis.');
      }

      const interpretation: DomainInterpretation = {
        ...career,
        conclusionData: {
          ...career.conclusionData,
          canonicalCareerFinalSynthesis: {
            ...baseC11,
            ...c11Overrides
          } as CareerFinalSynthesisResult,
          careerProfessionAnalysis: {
            ...baseProfession,
            ...(professionStatus ? { status: professionStatus } : {}),
            ...(zeroCandidates ? { candidates: [] } : {}),
            ...(rankingStatus && baseProfession.ranking
              ? { ranking: { ...baseProfession.ranking, status: rankingStatus } }
              : {})
          } as CareerProfessionAnalysis,
          ...(dashaAssessment
            ? {
                canonicalDashaAnalysis: {
                  ...career.conclusionData.canonicalDashaAnalysis,
                  hierarchy: {
                    ...career.conclusionData.canonicalDashaAnalysis?.hierarchy,
                    conditionAssessment: dashaAssessment
                  }
                }
              }
            : {}),
          ...(sustainabilityNotAssessed && career.conclusionData.careerAnalyticalAxes
            ? {
                careerAnalyticalAxes: {
                  ...career.conclusionData.careerAnalyticalAxes,
                  sustainability: {
                    ...career.conclusionData.careerAnalyticalAxes.sustainability,
                    result: {
                      assessment: 'NOT_ASSESSED',
                      requiredEvidenceFamily: 'CAREER_SUSTAINABILITY'
                    }
                  }
                }
              }
            : {})
        }
      };

      const fullContext = buildAiContext(horoscope, {
        domainInterpretations: [interpretation],
        temporalState
      });
      const careerFact = fullContext.career;
      expect(careerFact?.canonicalC11?.natalDirection).toBe(expectedNatalDirection);
      expect(careerFact?.canonicalC11?.finalStatus).toBe(expectedFinalStatus);
      if (professionStatus) {
        expect(careerFact?.profession.status).toBe(professionStatus);
        expect(careerFact?.profession.availability).toBe('AVAILABLE');
        if (professionStatus === 'PARTIAL' || professionStatus === 'INSUFFICIENT_DATA') {
          expect(['COMPLETE', 'SUPPORTED', 'STRONG']).not.toContain(careerFact?.profession.status);
        }
      }
      if (rankingStatus) {
        expect(careerFact?.profession.status).toBe(professionStatus);
      }
      if (zeroCandidates) {
        expect(careerFact?.profession.candidates).toEqual([]);
      }
    }
  );

  it.each([
    ['VERY_HIGH', 'HIGH'],
    ['HIGH', 'HIGH'],
    ['MEDIUM', 'MEDIUM'],
    ['MODERATE', 'MEDIUM'],
    ['LOW', 'LOW']
  ] as const)('maps %s domain confidence to %s for AI', (input, expected) => {
    expect(toAiConfidence(input)).toBe(expected);
  });

  it.each(['HIGH', 'MEDIUM', 'LOW'] as const)(
    'supports the declared divisional and life-theme producer confidence %s',
    confidence => {
      expect(toAiConfidence(confidence)).toBe(confidence);
    }
  );

  it('rejects confidence values outside the supported domain vocabulary', () => {
    expect(() => toAiConfidence('UNDETERMINED')).toThrow(
      'Unsupported confidence at AI boundary: UNDETERMINED'
    );
    expect(() => toAiConfidence('VERY_LOW')).toThrow(
      'Unsupported confidence at AI boundary: VERY_LOW'
    );
  });

  it('normalizes MODERATE from the Career domain conclusion to MEDIUM', () => {
    const moderateCareer: DomainInterpretation = {
      ...career,
      conclusion: {
        ...career.conclusion,
        confidence: 'MODERATE'
      }
    };
    const moderateContext = buildAiContext(horoscope, {
      domainInterpretations: [moderateCareer],
      temporalState
    });

    expect(moderateContext.career?.confidence).toBe('MEDIUM');
    expect(moderateContext.domainInterpretations?.[0].conclusion.confidence).toBe('MEDIUM');
  });

  it('projects C11 diagnostics to the AI domain interpretation boundary', () => {
    const careerWithC11Diagnostics = createDomainInterpretation({
      ...career,
      diagnostics: [
        {
          code: 'C11_DUPLICATE_EXPRESSION_MODE',
          severity: 'ERROR',
          message: 'Contradictory duplicate manifestation mode.'
        },
        {
          code: 'C11_UNRESOLVED_EVIDENCE_IDENTITY_KEY',
          severity: 'WARNING',
          message: 'An expression evidence identity key did not resolve.'
        }
      ]
    });

    const context = buildAiContext(horoscope, {
      domainInterpretations: [careerWithC11Diagnostics],
      temporalState
    });
    const careerProjection = context.domainInterpretations?.find(item => item.domain === 'CAREER');

    expect(careerProjection?.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'C11_DUPLICATE_EXPRESSION_MODE', severity: 'ERROR' }),
      expect.objectContaining({ code: 'C11_UNRESOLVED_EVIDENCE_IDENTITY_KEY', severity: 'WARNING' })
    ]));
  });

  it('omits unsupported optional confidence values from divisional and life-theme facts', () => {
    const d9 = horoscope.divisionalInterpretation?.d9;
    const d10 = horoscope.divisionalInterpretation?.d10;
    if (!d9 || !d10) throw new Error('Confidence projection test requires D9 and D10 fixtures.');

    const horoscopeWithUnsupportedConfidence = {
      ...horoscope,
      divisionalInterpretation: {
        ...horoscope.divisionalInterpretation,
        d9: { ...d9, confidence: undefined },
        d10: { ...d10, confidence: 'UNDETERMINED' }
      },
      lifeThemes: {
        ...horoscope.lifeThemes,
        themes: [{
          theme: 'TEST_THEME',
          effect: 'SUPPORT',
          confidence: 'UNDETERMINED',
          evidenceCount: 1
        }]
      }
    } as unknown as Horoscope;

    const contextWithUnsupportedConfidence = buildAiContext(horoscopeWithUnsupportedConfidence, {
      domainInterpretations: [career, wealth],
      temporalState
    });

    expect(contextWithUnsupportedConfidence.divisional.d9).not.toHaveProperty('confidence');
    expect(contextWithUnsupportedConfidence.divisional.d10).not.toHaveProperty('confidence');
    expect(contextWithUnsupportedConfidence.lifeThemes[0]).not.toHaveProperty('confidence');
  });

  it('isolates legacy Career synthesis while keeping Wealth D2 unavailable in final synthesis facts', () => {
    const careerSynthesis = career.conclusionData?.careerFinalSynthesis;
    const wealthSynthesis = wealth.conclusionData?.wealthFinalSynthesis;
    expect(careerSynthesis).toBeDefined();
    expect(wealthSynthesis).toBeDefined();

    expect(context.career?.finalSynthesis).toBeUndefined();

    expect(context.wealth?.finalSynthesis?.divisionalStatus).toBe('UNAVAILABLE');
    expect(context.wealth?.finalSynthesis?.divisionalEffect).toBe('UNAVAILABLE');
    expect(context.wealth?.finalSynthesis?.d2AvailabilityReason).toContain('D2 calculation');
    for (const [dimension, projection] of Object.entries(context.wealth?.finalSynthesis?.dimensions ?? {})) {
      expect(projection?.divisionalStatus, dimension).toBe('UNAVAILABLE');
      expect(projection?.divisionalEffect, dimension).toBe('UNAVAILABLE');
    }
  });

  it('should include correct schema version and source engine metadata', () => {
    expect(context.schemaVersion).toBe(AI_CONTEXT_SCHEMA_VERSION);
    expect(context.schemaVersion).toBe('1.1.0');
    expect(context.source).toEqual({
      engine: 'CORE_ASTRO',
      deterministic: true,
      astrologySystem: 'VEDIC'
    });
  });

  it('never exposes MODERATE in an AI confidence field', () => {
    const moderateConfidencePaths: string[] = [];
    const visit = (value: unknown, path: string): void => {
      if (Array.isArray(value)) {
        value.forEach((item, index) => visit(item, `${path}[${index}]`));
      } else if (value !== null && typeof value === 'object') {
        for (const [key, nestedValue] of Object.entries(value)) {
          const nestedPath = path ? `${path}.${key}` : key;
          if (key.toLowerCase().includes('confidence') && nestedValue === 'MODERATE') {
            moderateConfidencePaths.push(nestedPath);
          }
          visit(nestedValue, nestedPath);
        }
      }
    };

    visit(context, '');
    expect(moderateConfidencePaths).toEqual([]);
  });

  it('should include canonical methodology configuration', () => {
    expect(context.methodology).toEqual({
      zodiac: 'SIDEREAL',
      ayanamsa: 'LAHIRI',
      houseSystem: 'WHOLE_SIGN',
      dashaSystem: 'VIMSHOTTARI',
      aspectSystem: 'PARASHARI'
    });
  });

  it('should project ascendant sign matching rasiChart.ascendantSign', () => {
    expect(context.ascendant.sign).toBe(horoscope.rasiChart.ascendantSign);
    expect(context.ascendant.lord).toBeDefined();
  });

  it('should project exactly 9 planets in standard Vedic sequence', () => {
    expect(context.planets).toHaveLength(9);
    expect(context.planets.map((p) => p.planet)).toEqual([
      Planet.SUN,
      Planet.MOON,
      Planet.MARS,
      Planet.MERCURY,
      Planet.JUPITER,
      Planet.VENUS,
      Planet.SATURN,
      Planet.RAHU,
      Planet.KETU
    ]);
  });

  it('should project exactly 12 house summaries', () => {
    expect(context.houses).toHaveLength(12);
    for (let h = 1; h <= 12; h++) {
      const houseFact = context.houses.find((hf) => hf.house === h);
      expect(houseFact).toBeDefined();
      expect(houseFact?.sign).toBeDefined();
      expect(houseFact?.lord).toBeDefined();
      expect(Array.isArray(houseFact?.occupants)).toBe(true);
      expect(Array.isArray(houseFact?.aspectingPlanets)).toBe(true);
    }
  });

  it('should project yoga assessment status and strength from engine output', () => {
    for (const yoga of horoscope.yogas?.yogas || []) {
      const projected = context.yogas.find(
        (y) => y.type === String(yoga.type)
      );

      expect(projected).toBeDefined();

      const expectedStatus =
        yoga.assessment?.finalStatus ||
        yoga.finalStatus ||
        'UNKNOWN';

      expect(projected?.status).toBe(expectedStatus);

      if (yoga.assessment?.strength) {
        expect(projected?.strength).toBe(
          yoga.assessment.strength
        );
      }
    }
  });

  it('should project exactly 12 life theme facts', () => {
    expect(context.lifeThemes).toHaveLength(12);
    for (const theme of context.lifeThemes) {
      expect(typeof theme.theme).toBe('string');
      expect(['SUPPORT', 'CHALLENGE', 'NEUTRAL', 'MIXED', 'UNKNOWN']).toContain(theme.effect);
      expect(['HIGH', 'MEDIUM', 'LOW']).toContain(theme.confidence);
      expect(typeof theme.evidenceCount).toBe('number');
    }
  });

  it('should project career and wealth facts with valid status and factors', () => {
    expect(context.career).toBeDefined();
    expect(context.career?.status).toBeDefined();
    expect(['STRONGLY_SUPPORTED', 'SUPPORTED', 'NEUTRAL', 'MIXED', 'CHALLENGED', 'LIMITED_EVIDENCE']).toContain(
      context.career?.status
    );
    expect(['HIGH', 'MEDIUM', 'LOW']).toContain(context.career?.confidence);
    expect(Array.isArray(context.career?.supportingFactors)).toBe(true);
    expect(Array.isArray(context.career?.challengingFactors)).toBe(true);
    expect(['STRONG', 'SUPPORTED', 'MIXED', 'ADVERSE', 'UNAVAILABLE']).toContain(
      context.career?.natalPromise
    );
    expect(['CONFIRMS', 'PARTIALLY_CONFIRMS', 'MODIFIES', 'CONFLICTS', 'UNAVAILABLE']).toContain(
      context.career?.d10Relationship
    );
    expect(context.career?.natalPromise).toBe(
      horoscope.themeInterpretationV2?.career?.careerNatalPromise.status
    );
    // d10Relationship projects the canonical career interpretation's D10 confirmation.
    // The legacy theme evaluator (vargaConfirmationStatus) uses a coarser D1-vs-D10
    // model and may legitimately diverge from the canonical C10 qualification.
    expect(context.career?.d10Relationship).toBe(
      career.vargaConfirmations.find((v) => v.varga === 'D10')?.relationship
    );
    expect([
      'CONFIRMS', 'PARTIALLY_CONFIRMS', 'MODIFIES', 'CONFLICTS', 'UNAVAILABLE'
    ]).toContain(
      horoscope.themeInterpretationV2?.career?.metadata.vargaConfirmationStatus
    );

    expect(context.wealth).toBeDefined();
    expect(context.wealth?.status).toBeDefined();
    expect(['VERY_STRONG', 'STRONGLY_SUPPORTED', 'SUPPORTED', 'NEUTRAL', 'MIXED', 'CHALLENGED', 'LIMITED_EVIDENCE']).toContain(
      context.wealth?.status
    );
    expect(['HIGH', 'MEDIUM', 'LOW']).toContain(context.wealth?.confidence);
    expect(Array.isArray(context.wealth?.supportingFactors)).toBe(true);
    expect(Array.isArray(context.wealth?.challengingFactors)).toBe(true);
    expect(context.wealth?.status).toBe(wealth.conclusion.strength);
    expect(context.wealth?.subthemes).toBeDefined();
    expect(context.wealth?.subthemes).toEqual([]);
  });

  it('should project divisional facts for D9 and D10', () => {
    expect(context.divisional.d9).toBeDefined();
    expect(context.divisional.d9.status).toBe('AVAILABLE');
    expect(context.divisional.d10).toBeDefined();
    expect(context.divisional.d10.status).toBe('AVAILABLE');
    expect(context.divisional.d2?.status).toBe('UNAVAILABLE');
    expect(context.divisional.d2?.reason).toContain('independent validation');
  });

  it('should project vimshottari dasha facts with periods', () => {
    expect(context.dasha.system).toBe('VIMSHOTTARI');
    expect(context.dasha.periods.length).toBeGreaterThan(0);
  });

  it('should project active dasha periods when available from temporalState and omit when absent', () => {
    const horoscopeWithActive = {
      ...horoscope,
      dashaInterpretation: {
        ...horoscope.dashaInterpretation,
        current: {
          mahadasha: { planet: Planet.MARS },
          antardasha: { planet: Planet.JUPITER },
          pratyantardasha: { planet: Planet.SATURN }
        }
      }
    } as any;
    const activeContext = buildAiContext(horoscopeWithActive, {
      temporalState: {
        dashaInterpretation: horoscopeWithActive.dashaInterpretation
      } as any
    });
    expect(activeContext.dasha.active).toBeDefined();
    expect(activeContext.dasha.active?.mahadasha).toBe(Planet.MARS);
    expect(activeContext.dasha.active?.antardasha).toBe(Planet.JUPITER);
    expect(activeContext.dasha.active?.pratyantardasha).toBe(Planet.SATURN);

    // Legacy low-level caller without temporalState: omits active dasha, never falls back to embedded horoscope
    const legacyContext = buildAiContext(horoscopeWithActive);
    expect(legacyContext.dasha.active).toBeUndefined();
    expect(legacyContext.dasha.interpretation).toBeUndefined();
    expect(legacyContext.dasha.periods).toHaveLength(0);
  });

  it('should project career and wealth evidence items with matching engine IDs and enriched metadata', () => {
    const careerEvidence = horoscope.themeInterpretationV2?.career?.evidence || [];
    const wealthEvidence = horoscope.themeInterpretationV2?.wealth?.evidence || [];

    expect(careerEvidence.length).toBeGreaterThan(0);
    expect(wealthEvidence.length).toBeGreaterThan(0);

    const contextEvidenceIds = new Set(context.evidence.map((e) => e.id));

    // P2-11C Gate 5: Canonical evidence uses different ID namespace (CAREER_STRUCTURAL_*, CAREER_DASHA:*, etc.)
    // Verify that context.evidence is populated with canonical evidence
    expect(context.evidence.length).toBeGreaterThan(0);

    // Verify evidence has proper metadata structure
    const careerContextEvidence = context.evidence.filter(e => e.id.startsWith('CAREER_'));
    const wealthContextEvidence = context.evidence.filter(e => e.id.startsWith('WEALTH_'));

    expect(careerContextEvidence.length).toBeGreaterThan(0);
    expect(wealthContextEvidence.length).toBeGreaterThan(0);

    // Validate metadata fields on a sample of evidence
    const sampleCareer = careerContextEvidence[0];
    expect(sampleCareer).toBeDefined();
    expect(sampleCareer.statement).toBeTruthy();
    if (sampleCareer.priority !== undefined) {
      expect(['PRIMARY', 'SECONDARY', 'CONFIRMATORY', 'TIMING']).toContain(sampleCareer.priority);
    }
  });

  it('should expose hierarchy-level traceability signal (Finding 2)', () => {
    // Use the STAGE1 golden fixture or create a test case with known hierarchy
    // For now, remove vacuous guards and document that this test needs a fixture
    // that produces an AVAILABLE timing hierarchy
    if (context.career?.timing?.hierarchy) {
      expect(context.career.timing.hierarchy.traceability).toBeDefined();
      expect(['RESOLVED', 'DEGRADED']).toContain(context.career.timing.hierarchy.traceability);
    }

    if (context.wealth?.timing?.hierarchy) {
      expect(context.wealth.timing.hierarchy.traceability).toBeDefined();
      expect(['RESOLVED', 'DEGRADED']).toContain(context.wealth.timing.hierarchy.traceability);
    }
  });

  it('should expose RESOLVED hierarchy-level traceability when all periods have canonical evidence (Finding 2)', () => {
    // Construct a domain interpretation with career dasha synthesis that produces an AVAILABLE hierarchy
    // Using timingActivations (legacy path) which is simpler and doesn't require careerDashaSynthesis
    const careerWithTiming = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      conclusionData: {
        internalArtifacts: {
          canonicalDashaAnalysis: withDashaOccurrences(makeCanonicalDashaAnalysis(Planet.JUPITER, Planet.VENUS, Planet.MARS), [
            { level: 'MD', id: 'CAREER_DASHA:MD_JUPITER' },
            { level: 'AD', id: 'CAREER_DASHA:AD_VENUS' },
            { level: 'PD', id: 'CAREER_DASHA:PD_MARS' }
          ])
        } as CareerInternalArtifacts
      },
      evidence: [
        // MD canonical evidence
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:MD_JUPITER',
            identityKey: 'CAREER_DASHA:MD_JUPITER',
            domain: 'CAREER',
            ruleId: 'CAREER_DASHA_TIMING_001',
            sourceType: 'DASHA',
            role: 'TIMING',
            strength: 'STRONG',
            polarity: 'SUPPORTING',
            statement: 'Jupiter Mahadasha activates career timing'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: { period: 'MD', level: 'MD', planet: Planet.JUPITER }
        } as any,
        // AD canonical evidence
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:AD_VENUS',
            identityKey: 'CAREER_DASHA:AD_VENUS',
            domain: 'CAREER',
            ruleId: 'CAREER_DASHA_TIMING_001',
            sourceType: 'DASHA',
            role: 'TIMING',
            strength: 'STRONG',
            polarity: 'SUPPORTING',
            statement: 'Venus Antardasha activates career timing'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: { period: 'AD', level: 'AD', planet: Planet.VENUS }
        } as any,
        // PD canonical evidence
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:PD_MARS',
            identityKey: 'CAREER_DASHA:PD_MARS',
            domain: 'CAREER',
            ruleId: 'CAREER_DASHA_TIMING_001',
            sourceType: 'DASHA',
            role: 'TIMING',
            strength: 'STRONG',
            polarity: 'SUPPORTING',
            statement: 'Mars Pratyantardasha activates career timing'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: { period: 'PD', level: 'PD', planet: Planet.MARS }
        } as any
      ],
      timingActivations: [
        {
          period: 'MD',
          planet: Planet.JUPITER,
          effect: 'ACTIVATES',
          evidenceIds: ['CAREER_DASHA:MD_JUPITER']
        } as any,
        {
          period: 'AD',
          planet: Planet.VENUS,
          effect: 'ACTIVATES',
          evidenceIds: ['CAREER_DASHA:AD_VENUS']
        } as any,
        {
          period: 'PD',
          planet: Planet.MARS,
          effect: 'ACTIVATES',
          evidenceIds: ['CAREER_DASHA:PD_MARS']
        } as any
      ]
    });

    const ctxWithHierarchy = buildAiContext(horoscope, {
      domainInterpretations: [careerWithTiming]
    });

    // Assert hierarchy exists
    expect(ctxWithHierarchy.career?.timing?.hierarchy).toBeDefined();

    // Assert traceability is RESOLVED because all three periods have canonical evidence
    expect(ctxWithHierarchy.career!.timing!.hierarchy!.traceability).toBe('RESOLVED');
    expect(ctxWithHierarchy.career!.timing!.hierarchy!.evidenceIds).toEqual(expect.arrayContaining([
      'CAREER_DASHA:MD_JUPITER',
      'CAREER_DASHA:AD_VENUS',
      'CAREER_DASHA:PD_MARS'
    ]));
  });

  it('should expose DEGRADED hierarchy-level traceability when PD lacks canonical evidence (Finding 2)', () => {
    // Construct a domain interpretation where MD and AD have canonical evidence but PD does not
    const careerWithMixedEvidence = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      conclusionData: {
        internalArtifacts: {
          canonicalDashaAnalysis: withDashaOccurrences(makeCanonicalDashaAnalysis(Planet.JUPITER, Planet.VENUS, Planet.MARS), [
            { level: 'MD', id: 'CAREER_DASHA:MD_JUPITER' },
            { level: 'AD', id: 'CAREER_DASHA:AD_VENUS' },
            { level: 'PD', id: 'CAREER_DASHA:PD_MARS' }
          ])
        } as CareerInternalArtifacts
      },
      evidence: [
        // MD canonical evidence
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:MD_JUPITER',
            identityKey: 'CAREER_DASHA:MD_JUPITER',
            domain: 'CAREER',
            ruleId: 'CAREER_DASHA_TIMING_001',
            sourceType: 'DASHA',
            role: 'TIMING',
            strength: 'STRONG',
            polarity: 'SUPPORTING',
            statement: 'Jupiter Mahadasha activates career timing'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: { period: 'MD', level: 'MD', planet: Planet.JUPITER }
        } as any,
        // AD canonical evidence
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:AD_VENUS',
            identityKey: 'CAREER_DASHA:AD_VENUS',
            domain: 'CAREER',
            ruleId: 'CAREER_DASHA_TIMING_001',
            sourceType: 'DASHA',
            role: 'TIMING',
            strength: 'STRONG',
            polarity: 'SUPPORTING',
            statement: 'Venus Antardasha activates career timing'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: { period: 'AD', level: 'AD', planet: Planet.VENUS }
        } as any
        // PD canonical evidence is intentionally missing to create DEGRADED traceability
      ],
      timingActivations: [
        {
          period: 'MD',
          planet: Planet.JUPITER,
          effect: 'ACTIVATES',
          evidenceIds: ['CAREER_DASHA:MD_JUPITER']
        } as any,
        {
          period: 'AD',
          planet: Planet.VENUS,
          effect: 'ACTIVATES',
          evidenceIds: ['CAREER_DASHA:AD_VENUS']
        } as any,
        {
          period: 'PD',
          planet: Planet.MARS,
          effect: 'ACTIVATES',
          evidenceIds: [] // No canonical evidence for PD
        } as any
      ]
    });

    const ctxWithMixedHierarchy = buildAiContext(horoscope, {
      domainInterpretations: [careerWithMixedEvidence]
    });

    // Assert hierarchy exists
    expect(ctxWithMixedHierarchy.career?.timing?.hierarchy).toBeDefined();

    // Assert traceability is DEGRADED because PD lacks canonical evidence
    expect(ctxWithMixedHierarchy.career!.timing!.hierarchy!.traceability).toBe('DEGRADED');
    expect(ctxWithMixedHierarchy.career!.timing!.mahadasha?.evidenceIds).toEqual(['CAREER_DASHA:MD_JUPITER']);
    expect(ctxWithMixedHierarchy.career!.timing!.antardasha?.evidenceIds).toEqual(['CAREER_DASHA:AD_VENUS']);
    expect(ctxWithMixedHierarchy.career!.timing!.pratyantardasha?.evidenceIds).toEqual([]);
    expect(ctxWithMixedHierarchy.career!.timing!.hierarchy!.evidenceIds).toEqual(expect.arrayContaining([
      'CAREER_DASHA:MD_JUPITER',
      'CAREER_DASHA:AD_VENUS'
    ]));
  });

  it('projects canonical C9 period facts to career timing without CW-09 verdict data', () => {
    const baseDasha = makeCanonicalDashaAnalysis(Planet.JUPITER, Planet.VENUS, Planet.MARS);
    const canonicalEvidence: CareerDashaCanonicalEvidence[] = [
      {
        identityKey: 'CAREER_DASHA:MD:JUPITER',
        id: 'CAREER_DASHA:MD:JUPITER:SUPPORT',
        level: 'MD',
        periodIdentityScope: 'UNSCOPED',
        planet: Planet.JUPITER,
        role: 'PRIMARY_DRIVER',
        effect: 'ACTIVATES',
        direction: 'SUPPORT',
        strength: 'STRONG',
        statement: 'Raw diagnostic MD prose: PRIMARY_DRIVER ACTIVATES.',
        sourceIds: ['source-md'],
        provenance: {
          source: 'C9_DASHA',
          activationLevel: 'MD',
          ruleIds: ['rule-md'],
          natalRootIds: ['root-md']
        },
        conditionAssessment: 'FULL',
        expressionAnalysisStatus: 'FAILED',
        diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE']
      }
    ];
    const canonicalDasha: CareerDashaCanonicalAnalysis = {
      ...baseDasha,
      md: {
        ...baseDasha.md,
        role: 'PRIMARY_DRIVER',
        effect: 'ACTIVATES',
        direction: 'SUPPORT',
        conditionAssessment: 'FULL',
        expressionAnalysisStatus: 'FAILED',
        diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE']
      },
      evidence: canonicalEvidence
    };
    const careerInterpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Career timing available.', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:MD:JUPITER:SUPPORT',
            identityKey: 'CAREER_DASHA:MD:JUPITER',
            domain: 'CAREER',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Canonical MD evidence'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: { period: 'MD', level: 'MD', planet: Planet.JUPITER }
        } as any
      ],
      conclusionData: {
        internalArtifacts: { canonicalDashaAnalysis: canonicalDasha } as CareerInternalArtifacts,
        careerTimingSynthesis: {
          natalPromise: 'STRONG', transitEffect: 'SUPPORTS',
          dashaEffect: 'STRONGLY_SUPPORTS', overallEffect: 'ACTIVATES', confidence: 0.99,
          factors: [{
            id: 'LEGACY_TRANSIT', planet: Planet.SATURN, category: 'CAREER_HOUSE_TRANSIT',
            direction: 'SUPPORT', weight: 9.9, statement: 'Legacy weighted statement',
            dashaEvidenceIds: ['CW09_ONLY']
          }],
          summary: 'Legacy CW-09 verdict: ACTIVATES'
        },
        careerDashaSynthesis: {
          md: {
            planet: Planet.SATURN,
            effect: 'SUPPORTS',
            factors: [{
              id: 'CW09_ONLY',
              period: 'MD',
              planet: Planet.SATURN,
              category: 'HOUSE_OWNERSHIP',
              direction: 'SUPPORT',
              weight: 4.2,
              statement: '4.2 support vs 1.0 challenge'
            }]
          },
          ad: { planet: Planet.VENUS, effect: 'NEUTRAL', factors: [] },
          pd: { planet: Planet.MARS, effect: 'NEUTRAL', factors: [] },
          combined: {
            md: {
              planet: Planet.SATURN,
              effect: 'SUPPORTS',
              factors: [{
                id: 'CW09_ONLY',
                period: 'MD',
                planet: Planet.SATURN,
                category: 'HOUSE_OWNERSHIP',
                direction: 'SUPPORT',
                weight: 4.2,
                statement: '4.2 support vs 1.0 challenge'
              }]
            },
            ad: { planet: Planet.VENUS, effect: 'NEUTRAL', factors: [] },
            pd: { planet: Planet.MARS, effect: 'NEUTRAL', factors: [] },
            hierarchy: {
              mdRole: 'PRIMARY_DRIVER',
              adRole: 'MODIFIER',
              pdRole: 'TRIGGER',
              combinedEffect: 'SUPPORTS'
            }
          },
          factors: [],
          summary: 'CW-09 reconciliation-only summary'
        }
      }
    });

    const aiContext = buildAiContext(horoscope, {
      domainInterpretations: [careerInterpretation]
    });
    const career = aiContext.career!;
    const md = career.timing?.mahadasha;
    const careerDashaPeriods = [
      career.timing?.mahadasha,
      career.timing?.antardasha,
      career.timing?.pratyantardasha
    ].filter((period) => period !== undefined);

    expect(md).toMatchObject({
      effect: 'ACTIVATES',
      direction: 'SUPPORT',
      conditionAssessment: 'FULL',
      expressionAnalysisStatus: 'FAILED',
      diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'],
      evidenceIds: ['CAREER_DASHA:MD:JUPITER:SUPPORT']
    });
    expect(md?.statement).toBe(
      formatCanonicalDashaPeriodStatement(canonicalDasha.md, canonicalEvidence.length)
    );
    expect(md?.statement).not.toMatch(/PRIMARY_DRIVER|DOES_NOT_ACTIVATE|ACTIVATES|CHALLENGES/);
    expect(career).not.toHaveProperty('dashaSynthesis');
    expect(career.timing).not.toHaveProperty('dashaSynthesis');
    expect(career.timing).not.toHaveProperty('timingSynthesis');
    for (const period of careerDashaPeriods) {
      expect(period).not.toHaveProperty('weight');
    }
    expect(JSON.stringify(careerDashaPeriods)).not.toMatch(/\d+\.\d+ support|vs \d+\.\d+ challenge/);

    const collectUserFacingProse = (value: unknown, key = ''): string[] => {
      if (typeof value === 'string') {
        return /^(statement|summary|reason|description)$/i.test(key) || /Factors$/.test(key)
          ? [value]
          : [];
      }
      if (Array.isArray(value)) {
        return value.flatMap((item) => collectUserFacingProse(item, key));
      }
      if (value && typeof value === 'object') {
        return Object.entries(value).flatMap(([childKey, childValue]) =>
          collectUserFacingProse(childValue, childKey)
        );
      }
      return [];
    };
    const prose = collectUserFacingProse(career).join(' ');
    expect(prose).not.toMatch(/PRIMARY_DRIVER|DOES_NOT_ACTIVATE|ACTIVATES|CHALLENGES/);
    expect(prose).not.toMatch(/\d+\.\d+ support|vs \d+\.\d+ challenge/);
  });

  it('preserves MD/AD/PD evidence across a mixed-availability career hierarchy', () => {
    const baseDasha = withDashaOccurrences(makeCanonicalDashaAnalysis(Planet.JUPITER, Planet.VENUS, Planet.MARS), [
      { level: 'MD', id: 'CAREER_DASHA:MD_JUPITER_MIXED' },
      { level: 'PD', id: 'CAREER_DASHA:PD_MARS_MIXED', direction: 'CHALLENGE', effect: 'CHALLENGES' }
    ]);
    const careerWithPartialAvailability = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      conclusionData: {
        internalArtifacts: {
          canonicalDashaAnalysis: {
            ...baseDasha,
            md: { ...baseDasha.md, effect: 'ACTIVATES' },
            ad: { ...baseDasha.ad, effect: 'INSUFFICIENT_DATA' },
            pd: { ...baseDasha.pd, effect: 'CHALLENGES' }
          }
        } as CareerInternalArtifacts
      },
      evidence: [
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:MD_JUPITER_MIXED',
            identityKey: 'CAREER_DASHA:MD_JUPITER_MIXED',
            domain: 'CAREER',
            ruleId: 'CAREER_DASHA_TIMING_001',
            sourceType: 'DASHA',
            role: 'TIMING',
            strength: 'STRONG',
            polarity: 'SUPPORTING',
            statement: 'Jupiter Mahadasha activates career timing'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: { period: 'MD', level: 'MD', planet: Planet.JUPITER }
        } as any,
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:PD_MARS_MIXED',
            identityKey: 'CAREER_DASHA:PD_MARS_MIXED',
            domain: 'CAREER',
            ruleId: 'CAREER_DASHA_TIMING_001',
            sourceType: 'DASHA',
            role: 'TIMING',
            strength: 'STRONG',
            polarity: 'CHALLENGING',
            statement: 'Mars Pratyantardasha challenges career timing'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: { period: 'PD', level: 'PD', planet: Planet.MARS }
        } as any
      ]
    });

    const contextWithPartialAvailability = buildAiContext(horoscope, {
      domainInterpretations: [careerWithPartialAvailability]
    });
    const timing = contextWithPartialAvailability.career?.timing;

    expect(timing?.status).toBe('AVAILABLE');
    expect(timing?.hierarchy?.primary.effect).toBe('ACTIVATES');
    expect(timing?.mahadasha?.evidenceIds).toEqual(['CAREER_DASHA:MD_JUPITER_MIXED']);
    expect(timing?.antardasha?.effect).toBe('INSUFFICIENT_DATA');
    expect(timing?.antardasha?.evidenceIds).toEqual([]);
    expect(timing?.antardasha?.traceability).toBe('DEGRADED');
    expect(timing?.hierarchy?.modifier.effect).toBe('INSUFFICIENT_DATA');
    expect(timing?.pratyantardasha?.effect).toBe('CHALLENGES');
    expect(timing?.pratyantardasha?.evidenceIds).toEqual(['CAREER_DASHA:PD_MARS_MIXED']);
    expect(timing?.hierarchy?.trigger.effect).toBe('CHALLENGES');
    expect(timing?.hierarchy?.traceability).toBe('DEGRADED');
    expect(timing?.hierarchy?.evidenceIds).toEqual(expect.arrayContaining([
      'CAREER_DASHA:MD_JUPITER_MIXED',
      'CAREER_DASHA:PD_MARS_MIXED'
    ]));
    expect(timing?.hierarchy?.evidenceIds).not.toContain('CAREER_DASHA:AD_VENUS_MIXED');
  });

  it('should throw an error on conflicting evidence ID with different payload', () => {
    const conflictingCareer = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: ['test-conflict-id'], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        createDomainEvidence({
          id: 'test-conflict-id',
          ruleId: 'RULE_A',
          sourceType: 'HOUSE',
          role: 'PRIMARY',
          strength: 'STRONG',
          polarity: 'SUPPORTING',
          statement: 'Statement A'
        }),
        createDomainEvidence({
          id: 'test-conflict-id',
          ruleId: 'RULE_B',
          sourceType: 'HOUSE',
          role: 'SECONDARY',
          strength: 'WEAK',
          polarity: 'CHALLENGING',
          statement: 'Statement B (Conflicting)'
        })
      ]
    });

    expect(() =>
      buildAiContext(horoscope, { domainInterpretations: [conflictingCareer] })
    ).toThrowError(/Cannot build AiContext: conflicting evidence id test-conflict-id/);
  });

  it('should deduplicate identical evidence items silently', () => {
    const identicalItem = createDomainEvidence({
      id: 'test-identical-id',
      ruleId: 'RULE_A',
      sourceType: 'HOUSE',
      role: 'PRIMARY',
      strength: 'STRONG',
      polarity: 'SUPPORTING',
      statement: 'Statement A'
    });
    const duplicateCareer = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: ['test-identical-id'], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [identicalItem, identicalItem]
    });

    const ctx = buildAiContext(horoscope, { domainInterpretations: [duplicateCareer] });
    const matches = ctx.evidence.filter((e) => e.id === 'test-identical-id');
    expect(matches).toHaveLength(1);
  });

  it('should project evidence items with normalized sources, effects, and strengths without fabricated certainty', () => {
    expect(context.evidence).toBeDefined();
    for (const ev of context.evidence) {
      expect([
        'PLANET',
        'HOUSE',
        'YOGA',
        'FUNCTIONAL_ROLE',
        'STRENGTH',
        'DASHA',
        'D9',
        'D10',
        'CAREER',
        'WEALTH',
        'LIFE_THEME',
        'ASPECT',
        'D2',
        'TRANSIT',
        'UNKNOWN'
      ]).toContain(ev.source);
      expect(['SUPPORT', 'CHALLENGE', 'NEUTRAL', 'MIXED', 'UNKNOWN']).toContain(ev.effect);
      expect(['STRONG', 'MODERATE', 'WEAK', 'UNKNOWN']).toContain(ev.strength);
    }
  });

  it('should project vargaEvidence relationship accurately from engine evidence', () => {
    const simulatedVargaCareer = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: ['test-varga-id'], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'D10 test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'test-varga-id',
            ruleId: 'RULE_VARGA_TEST',
            sourceType: 'VARGA',
            role: 'CONFIRMATION',
            strength: 'STRONG',
            polarity: 'SUPPORTING',
            statement: 'D10 confirmation statement'
          }),
          varga: 'D10',
          vargaRelationship: 'CONFIRMS'
        } as any
      ]
    });

    const simContext = buildAiContext(horoscope, {
      domainInterpretations: [simulatedVargaCareer]
    });
    const simProjected = simContext.evidence.find((e) => e.id === 'test-varga-id');
    expect(simProjected).toBeDefined();
    expect(simProjected?.varga).toBe('D10');
    expect(simProjected?.vargaRelationship).toBe('CONFIRMS');
  });

  it('should project timing evidence with all timing fields accurately from engine evidence', () => {
    const simulatedTimingCareer = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: ['test-timing-id'], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Timing test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'test-timing-id',
            ruleId: 'RULE_TIMING_TEST',
            sourceType: 'DASHA',
            role: 'TIMING',
            strength: 'STRONG',
            polarity: 'SUPPORTING',
            statement: 'Timing test statement'
          }),
          dashaLevel: 'MAHADASHA',
          timingPlanet: Planet.JUPITER,
          timingReason: 'Career timing lord',
          timingRelevanceType: 'CAREER_LORD',
          timingHouses: [10, 11]
        } as any
      ]
    });

    const simContext = buildAiContext(horoscope, {
      domainInterpretations: [simulatedTimingCareer]
    });
    const simProjected = simContext.evidence.find((e) => e.id === 'test-timing-id');
    expect(simProjected).toBeDefined();
    expect(simProjected?.dashaLevel).toBe('MAHADASHA');
    expect(simProjected?.timingPlanet).toBe(Planet.JUPITER);
    expect(simProjected?.timingReason).toBe('Career timing lord');
    expect(simProjected?.timingRelevanceType).toBe('CAREER_LORD');
    expect(simProjected?.timingHouses).toEqual([10, 11]);
  });

  it('should project planet facts without synthetic NORMAL fallbacks when fact properties are missing', () => {
    for (const planetFact of context.planets) {
      if (planetFact.dignity !== undefined) {
        expect(typeof planetFact.dignity).toBe('string');
      }
      if (planetFact.state !== undefined) {
        expect(typeof planetFact.state).toBe('string');
      }
    }
  });

  it('should be a pure, deterministic factory producing equal output for identical input', () => {
    const context2 = buildAiContext(horoscope, {
      domainInterpretations: [career, wealth],
      temporalState
    });
    expect(context).toEqual(context2);
  });

  it('should create an immutable AI request with createAiRequest helper', () => {
    const customId = 'test-request-123';
    const request = createAiRequest('CAREER_ANALYSIS', context, 'STRUCTURED', customId);

    expect(request.requestId).toBe(customId);
    expect(request.schemaVersion).toBe('1.1.0');
    expect(request.task).toBe('CAREER_ANALYSIS');
    expect(request.context).toBe(context);
    expect(request.responseFormat).toBe('STRUCTURED');
    expect(Object.isFrozen(request)).toBe(true);
  });

  it('should fail fast when a mandatory planet fact is unavailable', () => {
    const brokenHoroscope = {
      ...horoscope,
      planetFacts: {
        ...horoscope.planetFacts,
        [Planet.MARS]: {
          ...horoscope.planetFacts?.[Planet.MARS],
          sign: undefined
        }
      }
    } as any;
    expect(() => buildAiContext(brokenHoroscope)).toThrow(/missing sign for/);
  });

  it('should fail fast when a mandatory planet house is unavailable', () => {
    const brokenHoroscope = {
      ...horoscope,
      planetFacts: {
        ...horoscope.planetFacts,
        [Planet.MARS]: {
          ...horoscope.planetFacts?.[Planet.MARS],
          house: undefined
        }
      }
    } as any;
    expect(() => buildAiContext(brokenHoroscope)).toThrow(/missing house for/);
  });

  it('should fail fast when a mandatory house lord is unavailable', () => {
    const brokenHoroscope = {
      ...horoscope,
      houseInterpretation: {
        ...horoscope.houseInterpretation,
        houses: {
          ...horoscope.houseInterpretation?.houses,
          2: {
            ...horoscope.houseInterpretation?.houses?.[2],
            lord: {
              ...horoscope.houseInterpretation?.houses?.[2]?.lord,
              planet: undefined
            }
          }
        }
      },
      houseAnalysis: {
        ...horoscope.houseAnalysis,
        houses: {
          ...horoscope.houseAnalysis?.houses,
          2: {
            ...horoscope.houseAnalysis?.houses?.[2],
            lord: undefined
          }
        }
      },
      houseLordship: {
        ...horoscope.houseLordship,
        houseLords: {
          ...horoscope.houseLordship?.houseLords,
          2: undefined
        }
      }
    } as any;
    expect(() => buildAiContext(brokenHoroscope)).toThrow(/missing lord for house/);
  });

  it('should project enriched domain interpretations for AI including vargas, conflicts, and manifestations', () => {
    const aiContext = buildAiContext(horoscope, {
      domainInterpretations: [career, wealth],
      temporalState
    });
    expect(aiContext.domainInterpretations).toBeDefined();
    expect(aiContext.domainInterpretations?.length).toBeGreaterThanOrEqual(2);

    const careerDomain = aiContext.domainInterpretations?.find((d) => d.domain === 'CAREER');
    expect(careerDomain).toBeDefined();
    expect(careerDomain?.natalPromise).toBeDefined();
    expect(careerDomain?.dashaActivation).toBeDefined();
    expect(careerDomain?.transitTrigger).toBeDefined();
    expect(careerDomain?.conclusion).toBeDefined();
    expect(careerDomain?.vargaConfirmations).toBeDefined();
    expect(careerDomain?.conflicts).toBeDefined();
    expect(careerDomain?.manifestations).toBeDefined();
    expect(careerDomain?.manifestations.length).toBeGreaterThan(0);

    const wealthDomain = aiContext.domainInterpretations?.find((d) => d.domain === 'WEALTH');
    expect(wealthDomain).toBeDefined();
    expect(wealthDomain?.manifestations.length).toBeGreaterThan(0);
  });

  it('should project DomainEvidence to AiEvidence preserving ID, polarity, strength, and source', () => {
    const domainEvidence = createDomainEvidence({
      id: 'CUSTOM_CAREER_EVID_1',
      sourceType: 'HOUSE',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      statement: '10th lord strong in kendra',
      ruleId: 'RULE_10L_KENDRA',
      planet: Planet.JUPITER,
      house: 10,
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE'
    });

    const aiEvidence = projectDomainEvidenceToAi(domainEvidence);
    expect(aiEvidence.id).toBe('CUSTOM_CAREER_EVID_1');
    expect(aiEvidence.source).toBe('HOUSE');
    expect(aiEvidence.effect).toBe('SUPPORT');
    expect(aiEvidence.strength).toBe('STRONG');
    expect(aiEvidence.statement).toBe('10th lord strong in kendra');
    expect(aiEvidence.ruleId).toBe('RULE_10L_KENDRA');
    expect(aiEvidence.identityKey).toBe('CW-CAREER-NATAL-D1-RULE_10L_KENDRA-JUPITER-HOUSE_10');
    expect(aiEvidence.priority).toBe('PRIMARY');
    expect(aiEvidence.dimension).toBe('NATAL_STRUCTURE');
  });

  it('should guarantee invariant: every context.domainInterpretations[].evidence[].id exists in context.evidence', () => {
    const aiContext = buildAiContext(horoscope);
    const contextEvidenceIds = new Set(aiContext.evidence.map((e) => e.id));

    expect(aiContext.domainInterpretations).toBeDefined();
    for (const domainInterp of aiContext.domainInterpretations!) {
      for (const ev of domainInterp.evidence) {
        expect(contextEvidenceIds.has(ev.id)).toBe(true);
      }
    }
  });

  it('should use precomputed domain interpretations when supplied (precomputed-wins test)', () => {
    const distinctiveId = 'DISTINCTIVE_PRECOMPUTED_EVIDENCE_999';
    const customCareer = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({
        strength: 'VERY_STRONG',
        supportingEvidenceIds: [distinctiveId],
        challengingEvidenceIds: []
      }),
      dashaActivation: createDashaActivation({
        effect: 'ACTIVATES',
        evidenceIds: []
      }),
      transitTrigger: createTransitTrigger({
        effect: 'TRIGGER',
        evidenceIds: []
      }),
      conclusion: createDomainConclusion({
        statement: 'Precomputed career interpretation statement.',
        confidence: 'HIGH'
      }),
      evidence: [
        createDomainEvidence({
          id: distinctiveId,
          sourceType: 'PLANET',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          statement: 'Precomputed distinctive planetary evidence'
        })
      ]
    });

    const aiContext = buildAiContext(horoscope, {
      domainInterpretations: [customCareer]
    });

    const foundInContext = aiContext.evidence.find((e) => e.id === distinctiveId);
    expect(foundInContext).toBeDefined();
    expect(foundInContext?.statement).toBe('Precomputed distinctive planetary evidence');
    expect(aiContext.domainInterpretations?.some((d) => d.domain === 'CAREER')).toBe(true);
  });

  it('should throw error when conflicting evidence with same ID but different contents is supplied', () => {
    const duplicateId = 'DUP_EVIDENCE_CONFLICT';
    const interp1 = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test 1', confidence: 'HIGH' }),
      evidence: [
        createDomainEvidence({
          id: duplicateId,
          sourceType: 'HOUSE',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          statement: 'Statement version A'
        })
      ]
    });

    const interp2 = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test 2', confidence: 'HIGH' }),
      evidence: [
        createDomainEvidence({
          id: duplicateId,
          sourceType: 'HOUSE',
          polarity: 'CHALLENGING',
          strength: 'WEAK',
          statement: 'Statement version B'
        })
      ]
    });

    expect(() => buildEvidenceFromDomainInterpretations([interp1, interp2])).toThrow(
      /conflicting evidence id DUP_EVIDENCE_CONFLICT/
    );
  });

  describe('D04 Dasha Context & Evidence Projection', () => {
    it('should project rich dasha interpretation facts when active dasha interpretation is present', () => {
      expect(context.dasha.interpretation).toBeDefined();
      expect(context.dasha.interpretation?.status).toBe('AVAILABLE');

      const md = context.dasha.interpretation?.mahadasha;
      expect(md).toBeDefined();
      expect(md?.level).toBe('MAHADASHA');
      expect(md?.planet).toBeDefined();
      expect(md?.placement.house).toBeGreaterThanOrEqual(1);
      expect(md?.placement.sign).toBeDefined();
      expect(Array.isArray(md?.ownedHouses)).toBe(true);
      expect(Array.isArray(md?.functionalRoles)).toBe(true);
      expect(md?.strength).toBeDefined();
      expect(md?.confidence).toBeDefined();
      expect(Array.isArray(md?.evidenceIds)).toBe(true);

      const ad = context.dasha.interpretation?.antardasha;
      expect(ad).toBeDefined();
      expect(ad?.level).toBe('ANTARDASHA');
      expect(ad?.planet).toBeDefined();

      const pd = context.dasha.interpretation?.pratyantardasha;
      expect(pd).toBeDefined();
      expect(pd?.level).toBe('PRATYANTARDASHA');
      expect(pd?.planet).toBeDefined();

      const pair = context.dasha.interpretation?.pair;
      expect(pair).toBeDefined();
      expect(pair?.mahadashaLord).toBe(md?.planet);
      expect(pair?.antardashaLord).toBe(ad?.planet);
      expect(Array.isArray(pair?.sharedHouses)).toBe(true);
      expect(Array.isArray(pair?.combinedHouseSet)).toBe(true);
      expect(Array.isArray(pair?.relationshipEvidenceIds)).toBe(true);
    });

    it('should bind all dasha interpretation evidence into context.evidence and ensure resolution', () => {
      const contextEvidenceIds = new Set(context.evidence.map((e) => e.id));
      const interp = context.dasha.interpretation;
      expect(interp).toBeDefined();

      for (const evId of interp!.evidenceIds) {
        expect(contextEvidenceIds.has(evId)).toBe(true);
      }
      if (interp!.mahadasha) {
        for (const evId of interp!.mahadasha.evidenceIds) {
          expect(contextEvidenceIds.has(evId)).toBe(true);
        }
      }
      if (interp!.antardasha) {
        for (const evId of interp!.antardasha.evidenceIds) {
          expect(contextEvidenceIds.has(evId)).toBe(true);
        }
      }
      if (interp!.pratyantardasha) {
        for (const evId of interp!.pratyantardasha.evidenceIds) {
          expect(contextEvidenceIds.has(evId)).toBe(true);
        }
      }
      if (interp!.pair) {
        for (const evId of interp!.pair.relationshipEvidenceIds) {
          expect(contextEvidenceIds.has(evId)).toBe(true);
        }
      }
    });

    it('should synthesize deterministic evidence IDs identically for equal inputs and distinctly for different inputs', () => {
      const ev1 = {
        level: 'MAHADASHA' as const,
        ruleId: 'D-MD-01',
        statement: 'Jupiter in 9th house brings expansion',
        planets: [Planet.JUPITER],
        houses: [9],
        effect: 'SUPPORT' as const,
        type: 'HOUSE_PLACEMENT' as const,
        source: 'DASHA_MAHADASHA'
      };

      const ev1Duplicate = {
        level: 'MAHADASHA' as const,
        ruleId: 'D-MD-01',
        statement: 'Jupiter in 9th house brings expansion',
        planets: [Planet.JUPITER],
        houses: [9],
        effect: 'SUPPORT' as const,
        type: 'HOUSE_PLACEMENT' as const,
        source: 'DASHA_MAHADASHA'
      };

      const ev2Different = {
        level: 'ANTARDASHA' as const,
        ruleId: 'D-AD-01',
        statement: 'Saturn transit delay',
        planets: [Planet.SATURN],
        houses: [10],
        effect: 'CHALLENGE' as const,
        type: 'HOUSE_PLACEMENT' as const,
        source: 'DASHA_ANTARDASHA'
      };

      const projected1 = projectDashaEvidenceToAi(ev1);
      const projected1Dup = projectDashaEvidenceToAi(ev1Duplicate);
      const projected2 = projectDashaEvidenceToAi(ev2Different);

      expect(projected1.id).toBe(projected1Dup.id);
      expect(projected1.id).toBe('DASHA:MAHADASHA:D-MD-01:JUPITER:9:SUPPORT');
      expect(projected1.id).not.toBe(projected2.id);
      expect(projected1.source).toBe('DASHA');
      expect(projected1.priority).toBe('TIMING');
      expect(projected1.dimension).toBe('TIMING');
      expect(projected1.dashaLevel).toBe('MAHADASHA');
      expect(projected1.timingPlanet).toBe(Planet.JUPITER);
    });

    it('should handle gracefully missing periods without fabricating fallback data', () => {
      const partialHoroscope = {
        ...horoscope,
        dashaInterpretation: {
          status: 'AVAILABLE',
          at: '2026-08-22',
          confidence: 'HIGH',
          evidence: [],
          activePeriods: {
            mahadasha: {
              planet: Planet.SUN,
              level: 'MAHADASHA',
              start: '2020-01-01',
              end: '2026-01-01',
              natal: {
                planet: Planet.SUN,
                placement: { house: 1, sign: 'ARIES' },
                ownedHouses: [5],
                functionalRoles: ['TRIKONA_LORD'],
                evidence: []
              }
            }
            // antardasha and pratyantardasha are missing
          },
          current: {
            status: 'AVAILABLE',
            at: '2026-08-22',
            confidence: 'HIGH',
            evidence: [],
            mahadasha: {
              planet: Planet.SUN,
              level: 'MAHADASHA',
              start: '2020-01-01',
              end: '2026-01-01',
              natal: {
                planet: Planet.SUN,
                placement: { house: 1, sign: 'ARIES' },
                ownedHouses: [5],
                functionalRoles: ['TRIKONA_LORD'],
                evidence: []
              }
            }
            // antardasha, pratyantardasha, pairInterpretation omitted
          }
        }
      } as any;

      const partialContext = buildAiContext(partialHoroscope, {
        temporalState: {
          dashaInterpretation: partialHoroscope.dashaInterpretation
        } as any
      });
      expect(partialContext.dasha.interpretation).toBeDefined();
      expect(partialContext.dasha.interpretation?.mahadasha).toBeDefined();
      expect(partialContext.dasha.interpretation?.mahadasha?.planet).toBe(Planet.SUN);
      expect(partialContext.dasha.interpretation?.antardasha).toBeUndefined();
      expect(partialContext.dasha.interpretation?.pratyantardasha).toBeUndefined();
      expect(partialContext.dasha.interpretation?.pair).toBeUndefined();
    });

    it('should map Career CW-04 manifestationSynthesis with full fidelity as passthrough', () => {
      const customCareerInterpretation: DomainInterpretation = createDomainInterpretation({
        domain: 'CAREER',
        natalPromise: createNatalPromise({
          strength: 'STRONG',
          statement: 'Natal promise is strong.'
        }),
        dashaActivation: createDashaActivation({
          effect: 'ACTIVATES',
          statement: 'Sun activates 10th house.'
        }),
        transitTrigger: createTransitTrigger({
          effect: 'TRIGGER',
          statement: 'Jupiter triggers career growth.'
        }),
        vargaConfirmations: [
          {
            varga: 'D10',
            domain: 'CAREER',
            relationship: 'CONFIRMS',
            strength: 'STRONG',
            confidence: 'HIGH',
            evidenceIds: [],
            statement: 'D10 confirms leadership capability.'
          }
        ],
        manifestations: [],
        conflicts: [],
        conclusion: createDomainConclusion({
          domain: 'CAREER',
          strength: 'STRONG',
          confidence: 'HIGH',
          statement: 'Career leadership is strongly supported.'
        }),
        conclusionData: {
          careerManifestationSynthesis: [
            {
              reasoningVersion: 'CW-04',
              mode: 'LEADERSHIP',
              status: 'STRONGLY_SUPPORTED',
              confidence: 'HIGH',
              natalSupport: 'SUPPORT',
              dashaSupport: 'SUPPORT',
              transitSupport: 'SUPPORT',
              d10Support: 'SUPPORT',
              factors: [
                {
                  id: 'NATAL_LEADERSHIP_1',
                  mode: 'LEADERSHIP',
                  direction: 'SUPPORT',
                  weight: 2.0,
                  source: 'NATAL',
                  statement: 'Sun placed in 10th house with high digbala.',
                  evidenceIds: ['EV_NAT_SUN_10']
                },
                {
                  id: 'DASHA_LEADERSHIP_1',
                  mode: 'LEADERSHIP',
                  direction: 'SUPPORT',
                  weight: 1.5,
                  source: 'DASHA',
                  statement: 'Sun MD activates authority.',
                  dashaEvidenceIds: ['D_SUN_MD']
                },
                {
                  id: 'TRANSIT_LEADERSHIP_1',
                  mode: 'LEADERSHIP',
                  direction: 'SUPPORT',
                  weight: 1.0,
                  source: 'TRANSIT',
                  statement: 'Jupiter transit supports 10th house.',
                  transitEvidenceIds: ['TR_JUP_10']
                },
                {
                  id: 'D10_LEADERSHIP_1',
                  mode: 'LEADERSHIP',
                  direction: 'SUPPORT',
                  weight: 1.5,
                  source: 'D10',
                  statement: 'Sun strong in D10 career chart.'
                }
              ],
              summary: 'Executive leadership is strongly supported across all four analytical dimensions.'
            }
          ]
        }
      });

      const aiContext = buildAiContext(horoscope, {
        domainInterpretations: [customCareerInterpretation]
      });

      const careerFact = aiContext.career;
      expect(careerFact).toBeDefined();
      expect(careerFact?.manifestationSynthesis).toBeDefined();
      expect(careerFact?.manifestationSynthesis).toHaveLength(1);

      const leadership = careerFact?.manifestationSynthesis?.[0];
      expect(leadership?.reasoningVersion).toBe('CW-04');
      expect(leadership?.mode).toBe('LEADERSHIP');
      expect(leadership?.status).toBe('STRONGLY_SUPPORTED');
      expect(leadership?.confidence).toBe('HIGH');
      expect(leadership?.natalSupport).toBe('SUPPORT');
      expect(leadership?.dashaSupport).toBe('SUPPORT');
      expect(leadership?.transitSupport).toBe('SUPPORT');
      expect(leadership?.d10Support).toBe('SUPPORT');
      expect(leadership?.summary).toBe('Executive leadership is strongly supported across all four analytical dimensions.');

      expect(leadership?.factors).toHaveLength(4);
      const natalFactor = leadership?.factors.find((f) => f.id === 'NATAL_LEADERSHIP_1');
      expect(natalFactor).toEqual({
        id: 'NATAL_LEADERSHIP_1',
        mode: 'LEADERSHIP',
        direction: 'SUPPORT',
        weight: 2.0,
        source: 'NATAL',
        statement: 'Sun placed in 10th house with high digbala.',
        evidenceIds: ['EV_NAT_SUN_10']
      });

      const dashaFactor = leadership?.factors.find((f) => f.id === 'DASHA_LEADERSHIP_1');
      expect(dashaFactor?.dashaEvidenceIds).toEqual(['D_SUN_MD']);

      const transitFactor = leadership?.factors.find((f) => f.id === 'TRANSIT_LEADERSHIP_1');
      expect(transitFactor?.transitEvidenceIds).toEqual(['TR_JUP_10']);
    });

    it('should map Wealth CW-04 manifestationSynthesis with all 4 dimensions surviving and SPECULATION isolated', () => {
      const customWealthInterpretation: DomainInterpretation = createDomainInterpretation({
        domain: 'WEALTH',
        natalPromise: createNatalPromise({
          strength: 'STRONG',
          statement: 'Natal wealth promise is solid.'
        }),
        dashaActivation: createDashaActivation({
          domain: 'WEALTH',
          effect: 'ACTIVATES',
          statement: 'Jupiter activates 2nd house.'
        }),
        transitTrigger: createTransitTrigger({
          domain: 'WEALTH',
          effect: 'TRIGGER',
          statement: 'Jupiter triggers wealth expansion.'
        }),
        vargaConfirmations: [
          {
            varga: 'D2',
            domain: 'WEALTH',
            relationship: 'CONFIRMS',
            strength: 'STRONG',
            confidence: 'HIGH',
            evidenceIds: [],
            statement: 'D2 confirms wealth capacity.'
          }
        ],
        manifestations: [],
        conflicts: [],
        conclusion: createDomainConclusion({
          domain: 'WEALTH',
          strength: 'STRONG',
          confidence: 'HIGH',
          statement: 'Wealth generation is supported.'
        }),
        conclusionData: {
          wealthManifestationSynthesis: {
            reasoningVersion: 'CW-04',
            dimensions: {
              ACCUMULATION: {
                reasoningVersion: 'CW-04',
                dimension: 'ACCUMULATION',
                status: 'STRONGLY_SUPPORTED',
                confidence: 'HIGH',
                natalSupport: 'SUPPORT',
                dashaSupport: 'SUPPORT',
                transitSupport: 'SUPPORT',
                d2Support: 'SUPPORT',
                factors: [
                  {
                    id: 'W_NAT_ACC_1',
                    dimension: 'ACCUMULATION',
                    direction: 'SUPPORT',
                    weight: 2.0,
                    source: 'NATAL',
                    statement: 'Lord of 2nd exalted.',
                    evidenceIds: ['EV_W_2']
                  }
                ],
                summary: 'Asset accumulation is strongly supported.'
              },
              GAINS: {
                reasoningVersion: 'CW-04',
                dimension: 'GAINS',
                status: 'SUPPORTED',
                confidence: 'MEDIUM',
                natalSupport: 'SUPPORT',
                dashaSupport: 'SUPPORT',
                transitSupport: 'NEUTRAL',
                d2Support: 'NEUTRAL',
                factors: [
                  {
                    id: 'W_NAT_GAINS_1',
                    dimension: 'GAINS',
                    direction: 'SUPPORT',
                    weight: 1.5,
                    source: 'NATAL',
                    statement: '11th house strong.',
                    evidenceIds: ['EV_W_11']
                  }
                ],
                summary: 'Revenue gains are supported.'
              },
              FORTUNE: {
                reasoningVersion: 'CW-04',
                dimension: 'FORTUNE',
                status: 'MIXED',
                confidence: 'MEDIUM',
                natalSupport: 'SUPPORT',
                dashaSupport: 'CHALLENGE',
                transitSupport: 'NEUTRAL',
                d2Support: 'NEUTRAL',
                factors: [
                  {
                    id: 'W_NAT_FORT_1',
                    dimension: 'FORTUNE',
                    direction: 'SUPPORT',
                    weight: 1.0,
                    source: 'NATAL',
                    statement: '9th lord well-aspected.'
                  }
                ],
                summary: 'Long-term fortune faces mixed timing.'
              },
              SPECULATION: {
                reasoningVersion: 'CW-04',
                dimension: 'SPECULATION',
                status: 'INSUFFICIENT_DATA',
                confidence: 'LOW',
                natalSupport: 'NEUTRAL',
                dashaSupport: 'CHALLENGE',
                transitSupport: 'CHALLENGE',
                d2Support: 'NEUTRAL',
                factors: [
                  {
                    id: 'W_TR_SPEC_1',
                    dimension: 'SPECULATION',
                    direction: 'CHALLENGE',
                    weight: 1.0,
                    source: 'TRANSIT',
                    statement: 'Saturn transiting 5th house restricts speculation.',
                    transitEvidenceIds: ['TR_SAT_5']
                  }
                ],
                summary: 'Speculative ventures lack natal foundation.'
              }
            },
            summary: 'Wealth synthesis across all four dimensions.'
          }
        }
      });

      const aiContext = buildAiContext(horoscope, {
        domainInterpretations: [customWealthInterpretation]
      });

      const wealthFact = aiContext.wealth;
      expect(wealthFact).toBeDefined();
      expect(wealthFact?.manifestationSynthesis).toBeDefined();
      expect(wealthFact?.manifestationSynthesis?.reasoningVersion).toBe('CW-04');
      expect(wealthFact?.manifestationSynthesis?.summary).toBe('Wealth synthesis across all four dimensions.');

      const dims = wealthFact?.manifestationSynthesis?.dimensions;
      expect(dims).toBeDefined();
      expect(dims?.ACCUMULATION).toBeDefined();
      expect(dims?.GAINS).toBeDefined();
      expect(dims?.FORTUNE).toBeDefined();
      expect(dims?.SPECULATION).toBeDefined();

      expect(dims?.ACCUMULATION?.status).toBe('STRONGLY_SUPPORTED');
      expect(dims?.ACCUMULATION?.natalSupport).toBe('SUPPORT');
      expect(dims?.ACCUMULATION?.d2Support).toBe('UNAVAILABLE');
      expect(dims?.ACCUMULATION?.factors[0].evidenceIds).toEqual(['EV_W_2']);

      expect(dims?.GAINS?.status).toBe('SUPPORTED');
      expect(dims?.FORTUNE?.status).toBe('MIXED');

      // SPECULATION is isolated from ACCUMULATION and GAINS
      expect(dims?.SPECULATION?.status).toBe('INSUFFICIENT_DATA');
      expect(dims?.SPECULATION?.natalSupport).toBe('NEUTRAL');
      expect(dims?.SPECULATION?.factors[0].transitEvidenceIds).toEqual(['TR_SAT_5']);
    });

    it('does not project legacy Career synthesis as an AI conclusion', () => {
      const customCareerInterpretation: DomainInterpretation = createDomainInterpretation({
        domain: 'CAREER',
        natalPromise: createNatalPromise({ strength: 'STRONG' }),
        dashaActivation: createDashaActivation({ effect: 'ACTIVATES' }),
        transitTrigger: createTransitTrigger({ effect: 'TRIGGER' }),
        conclusion: createDomainConclusion({ statement: 'Career strong', confidence: 'HIGH' }),
        evidence: [],
        conclusionData: {
          careerFinalSynthesis: {
            reasoningVersion: 'CW-05',
            domain: 'CAREER',
            status: 'STRONG',
            finalStatus: 'STRONG',
            promiseStatus: 'STRONG',
            activationStatus: 'SUPPORT',
            activationConfidence: 'HIGH',
            activationStrength: 2.75,
            activationSummary: 'MD Jupiter provides primary SUPPORT; AD Sun reinforces support; PD Mars introduces short-term CHALLENGE qualification',
            activationHierarchy: {
              md: { effect: 'SUPPORTS', role: 'PRIMARY' },
              ad: { effect: 'SUPPORTS', role: 'MODIFIER' },
              pd: { effect: 'CHALLENGES', role: 'REFINEMENT' }
            },
            timingStatus: 'SUPPORT',
            divisionalStatus: 'CONFIRMS',
            manifestationStatus: 'STRONG',
            confidence: 'HIGH',
            primaryPromise: 'STRONG',
            primaryStrength: 2.5,
            manifestationSummary: [],
            strongestAreas: ['LEADERSHIP'],
            challengedAreas: [],
            dashaEffect: 'SUPPORTS',
            timingEffect: 'ACTIVATES',
            divisionalEffect: 'CONFIRMS',
            keySupport: ['Jupiter 10H'],
            keyChallenges: [],
            summary: 'Career final synthesis',
            ruleIds: ['CW-05-CAREER-SYNTHESIS'],
            evidenceIds: ['EV-1']
          }
        }
      });

      const aiContext = buildAiContext(horoscope, {
        domainInterpretations: [customCareerInterpretation]
      });

      const finalSyn = aiContext.career?.finalSynthesis;
      expect(customCareerInterpretation.conclusionData?.careerFinalSynthesis).toBeDefined();
      expect(aiContext.career?.canonicalC11).toBeUndefined();
      expect(finalSyn).toBeUndefined();
    });

    it('does not emit a Career conclusion when C11 is malformed despite legacy synthesis', () => {
      const malformedCareer = createDomainInterpretation({
        ...career,
        conclusionData: {
          ...career.conclusionData,
          canonicalCareerFinalSynthesis: {
            reasoningVersion: 'C11',
            domain: 'CAREER'
          } as unknown as CareerFinalSynthesisResult
        }
      });

      expect(malformedCareer.conclusionData?.careerFinalSynthesis).toBeDefined();
      const malformedContext = buildAiContext(horoscope, {
        domainInterpretations: [malformedCareer, wealth],
        temporalState
      });

      expect(malformedContext.career?.canonicalC11).toBeUndefined();
      expect(malformedContext.career?.finalSynthesis).toBeUndefined();
      expect(malformedContext.career?.status).toBe('LIMITED_EVIDENCE');
    });

    it('preserves non-conclusion Career facts when C11 is absent without emitting either conclusion channel', () => {
      const careerWithoutC11 = createDomainInterpretation({
        ...career,
        conclusionData: {
          ...career.conclusionData,
          canonicalCareerFinalSynthesis: undefined
        }
      });
      expect(careerWithoutC11.conclusionData?.careerFinalSynthesis).toBeDefined();

      const contextWithoutC11 = buildAiContext(horoscope, {
        domainInterpretations: [careerWithoutC11, wealth],
        temporalState
      });

      expect(contextWithoutC11.career?.canonicalC11).toBeUndefined();
      expect(contextWithoutC11.career?.finalSynthesis).toBeUndefined();
      expect(contextWithoutC11.career?.profession).toEqual(context.career?.profession);
      expect(contextWithoutC11.career?.profession).toBeDefined();
      expect(contextWithoutC11.career?.timing).toEqual(context.career?.timing);
      expect(contextWithoutC11.career?.timing).toBeDefined();
      expect(contextWithoutC11.career?.manifestationSynthesis).toEqual(context.career?.manifestationSynthesis);
      expect(contextWithoutC11.career?.manifestationSynthesis).toBeDefined();
    });

    it('keeps canonical Career conclusions unchanged when compatibility synthesis contradicts them across projections', () => {
      const canonicalC11 = career.conclusionData?.canonicalCareerFinalSynthesis;
      const legacySynthesis = career.conclusionData?.careerFinalSynthesis;
      if (!canonicalC11 || !legacySynthesis) {
        throw new Error('Expected canonical and compatibility Career synthesis for this projection test.');
      }

      const contradictoryStatus = canonicalC11.finalStatus === 'CHALLENGED' ? 'SUPPORTED' : 'CHALLENGED';
      // Deliberately injected contradictory fixture: proves adapters ignore a legacy
      // field when one is manually supplied. Not evidence that a production
      // Wealth-to-Career projection path exists.
      const contradictoryLegacy = Object.freeze({
        ...legacySynthesis,
        status: contradictoryStatus,
        finalStatus: contradictoryStatus,
        promiseStatus: contradictoryStatus,
        primaryPromise: 'VERY_WEAK' as const,
        primaryStrength: 'VERY_WEAK' as const
      });
      const careerWithContradictoryLegacy = createDomainInterpretation({
        ...career,
        conclusionData: {
          ...career.conclusionData,
          careerFinalSynthesis: contradictoryLegacy
        }
      });

      const projectedCanonical = projectCanonicalCareerC11(careerWithContradictoryLegacy);
      expect(projectedCanonical?.finalStatus).toBe(canonicalC11.finalStatus);
      expect(projectedCanonical?.finalDirection).toBe(canonicalC11.finalDirection);
      expect(projectedCanonical?.finalStrength).toBe(canonicalC11.finalStrength);

      const baseLifeAnalysis = buildLifeAnalysis([career, wealth]);
      const baseLifeViewModel = buildLifeAnalysisViewModel(baseLifeAnalysis, career, wealth, []);
      const conflictingLifeAnalysis = buildLifeAnalysis([careerWithContradictoryLegacy, wealth]);
      const conflictingLifeViewModel = buildLifeAnalysisViewModel(
        conflictingLifeAnalysis,
        careerWithContradictoryLegacy,
        wealth,
        []
      );
      expect(conflictingLifeViewModel.overall).toEqual(baseLifeViewModel.overall);
      expect(conflictingLifeViewModel.domains).toEqual(baseLifeViewModel.domains);
      expect(conflictingLifeViewModel.careerDetail?.canonicalFinalSynthesis).toBe(canonicalC11);
      expect(conflictingLifeViewModel.careerDetail?.finalSynthesis).toBe(contradictoryLegacy);

      const baseProduct = mapProductAnalysis({
        birthDetails: CANONICAL_BIRTH_DETAILS,
        horoscope,
        lifeAnalysisViewModel: baseLifeViewModel,
        context: analysisContext,
        domainInterpretations: [career, wealth],
        temporalState
      });
      const conflictingProduct = mapProductAnalysis({
        birthDetails: CANONICAL_BIRTH_DETAILS,
        horoscope,
        lifeAnalysisViewModel: conflictingLifeViewModel,
        context: analysisContext,
        domainInterpretations: [careerWithContradictoryLegacy, wealth],
        temporalState
      });
      expect(conflictingProduct.career.status).toBe(baseProduct.career.status);
      expect(conflictingProduct.career.promise.strength).toBe(baseProduct.career.promise.strength);
      expect(conflictingProduct.career.promise.strength).toBe(canonicalC11.natalStrength);

      const baseAiContext = buildAiContext(horoscope, {
        domainInterpretations: [career, wealth],
        temporalState
      });
      const conflictingAiContext = buildAiContext(horoscope, {
        domainInterpretations: [careerWithContradictoryLegacy, wealth],
        temporalState
      });
      expect(conflictingAiContext.career?.canonicalC11).toEqual(baseAiContext.career?.canonicalC11);
      expect(conflictingAiContext.career?.finalSynthesis).toBeUndefined();
    });

    it('does not project legacy career strength or natal promise as canonical C11 values', () => {
      const legacyCareer = createDomainInterpretation({
        domain: 'CAREER',
        natalPromise: createNatalPromise({ strength: 'STRONG' }),
        dashaActivation: createDashaActivation({ effect: 'ACTIVATES' }),
        transitTrigger: createTransitTrigger({ effect: 'TRIGGER' }),
        conclusion: createDomainConclusion({
          statement: 'Legacy career conclusion',
          strength: 'STRONG',
          confidence: 'HIGH'
        }),
        evidence: []
      });

      const context = buildAiContext(horoscope, {
        domainInterpretations: [legacyCareer]
      });

      expect(context.career?.canonicalC11).toBeUndefined();
      expect(context.career?.status).toBe('LIMITED_EVIDENCE');
      expect(context.career?.confidence).toBeUndefined();
      expect(context.career?.natalPromise).toBe('UNAVAILABLE');
      expect(context.career?.status).not.toBe('STRONG');
      expect(context.career?.natalPromise).not.toBe('STRONG');
      expect(context.career?.finalSynthesis).toBeUndefined();
    });

    it('should not throw conflicting evidence id when Pratyantardasha lord participates in multiple same-type yogas', () => {
      // Reproduce scenario where Pratyantardasha lord (e.g. SUN) participates in multiple same-type yogas (e.g. RAJA_YOGA)
      const canonicalYogaId1 = 'RAJA_YOGA|CATEGORY=RAJA|PLANETS=JUPITER,SUN|HOUSES=1,5';
      const canonicalYogaId2 = 'RAJA_YOGA|CATEGORY=RAJA|PLANETS=MARS,SUN|HOUSES=1,9';

      const pdYogaEvidence1 = {
        ruleId: `DASHA_LORD_YOGA:${canonicalYogaId1}`,
        type: 'YOGA' as const,
        level: 'PRATYANTARDASHA' as const,
        planets: [Planet.SUN],
        houses: [1, 5],
        statement: 'Dasha lord SUN participates in RAJA_YOGA yoga (status: STRONG).',
        effect: 'NEUTRAL' as const,
        source: 'Yoga Engine'
      };

      const pdYogaEvidence2 = {
        ruleId: `DASHA_LORD_YOGA:${canonicalYogaId2}`,
        type: 'YOGA' as const,
        level: 'PRATYANTARDASHA' as const,
        planets: [Planet.SUN],
        houses: [1, 9],
        statement: 'Dasha lord SUN participates in RAJA_YOGA yoga (status: PRESENT).',
        effect: 'NEUTRAL' as const,
        source: 'Yoga Engine'
      };

      const currentWithMultipleYogas = {
        ...horoscope.dashaInterpretation!.current!,
        evidence: (horoscope.dashaInterpretation!.current!.evidence || [])
          .filter((e: any) => e.level !== 'PRATYANTARDASHA')
          .concat([pdYogaEvidence1, pdYogaEvidence2]),
        pratyantardasha: {
          ...horoscope.dashaInterpretation!.current!.pratyantardasha!,
          planet: Planet.SUN,
          evidence: [pdYogaEvidence1, pdYogaEvidence2],
          natal: {
            ...horoscope.dashaInterpretation!.current!.pratyantardasha!.natal,
            planet: Planet.SUN,
            yogaParticipation: [
              {
                yogaType: 'RAJA_YOGA' as any,
                yogaId: canonicalYogaId1,
                finalStatus: 'STRONG' as const,
                relationship: 'PLANET' as const,
                houses: [1, 5]
              },
              {
                yogaType: 'RAJA_YOGA' as any,
                yogaId: canonicalYogaId2,
                finalStatus: 'PRESENT' as const,
                relationship: 'PLANET' as const,
                houses: [1, 9]
              }
            ],
            evidence: [pdYogaEvidence1, pdYogaEvidence2]
          }
        }
      };

      // 1. Direct buildDashaEvidence verification
      expect(() => buildDashaEvidence(currentWithMultipleYogas as any)).not.toThrow();
      const dashaEvidence = buildDashaEvidence(currentWithMultipleYogas as any);
      const yogaEvs = dashaEvidence.filter(
        e => e.dashaLevel === 'PRATYANTARDASHA' && e.id.includes('DASHA_LORD_YOGA')
      );
      expect(yogaEvs.length).toBe(2);
      expect(yogaEvs[0].id).not.toBe(yogaEvs[1].id);

      // 2. End-to-end buildAiContext verification
      const horoscopeWithPdYogas = {
        ...horoscope,
        dashaInterpretation: {
          ...horoscope.dashaInterpretation!,
          current: currentWithMultipleYogas as any
        }
      };

      let aiCtx: any;
      expect(() => {
        aiCtx = buildAiContext(horoscopeWithPdYogas, {
          temporalState: {
            dashaInterpretation: horoscopeWithPdYogas.dashaInterpretation
          } as any
        });
      }).not.toThrow();

      const contextYogaEvs = aiCtx.evidence.filter(
        (e: any) => e.dashaLevel === 'PRATYANTARDASHA' && e.id.includes('DASHA_LORD_YOGA')
      );
      expect(contextYogaEvs.length).toBe(2);
      expect(contextYogaEvs[0].id).not.toBe(contextYogaEvs[1].id);
    });

    it('preserves fail-loud invariant when genuinely conflicting evidence IDs are encountered', () => {
      const conflictingEvidence1 = {
        ruleId: 'CONFLICTING_RULE',
        type: 'YOGA' as const,
        level: 'PRATYANTARDASHA' as const,
        planets: [Planet.SUN],
        houses: [1],
        statement: 'Statement A',
        effect: 'NEUTRAL' as const,
        source: 'Yoga Engine'
      };
      const conflictingEvidence2 = {
        ruleId: 'CONFLICTING_RULE',
        type: 'YOGA' as const,
        level: 'PRATYANTARDASHA' as const,
        planets: [Planet.SUN],
        houses: [1],
        statement: 'Statement B (conflicting)',
        effect: 'NEUTRAL' as const,
        source: 'Yoga Engine'
      };
      const currentConflicting = {
        ...horoscope.dashaInterpretation!.current!,
        pratyantardasha: {
          ...horoscope.dashaInterpretation!.current!.pratyantardasha!,
          natal: {
            ...horoscope.dashaInterpretation!.current!.pratyantardasha!.natal,
            evidence: [conflictingEvidence1, conflictingEvidence2]
          }
        }
      };

      expect(() => buildDashaEvidence(currentConflicting as any)).toThrow(
        /Cannot build AiContext: conflicting evidence id/
      );
    });

    it('full-path integration regression: yoga engine -> dasha interpretation -> dasha evidence -> AI-context projection', () => {
      const activeDate = CANONICAL_BIRTH_DETAILS.dateTimeStr;
      const initialActive = analyzeActiveDasha(
        {
          vimshottari: horoscope.vimshottari,
          planetInterpretation: horoscope.planetInterpretation,
          houseInterpretation: horoscope.houseInterpretation,
          functionalRoles: horoscope.functionalRoles,
          natalGrahaDrishti: (horoscope.natalGrahaDrishti ?? { aspects: [] }) as any,
          yogas: { yogas: [] },
          planetAnalysis: horoscope.planetAnalysis,
          planetaryStrength: horoscope.planetaryStrength
        },
        activeDate
      )!;
      expect(initialActive).not.toBeNull();
      const mdLord = initialActive.mahadasha.planet;
      const otherPlanet = mdLord === Planet.JUPITER ? Planet.SUN : Planet.JUPITER;

      // Two same-fingerprint RAJA_YOGA records with conflicting finalStatus and strength
      const sameFingerprintYoga1 = {
        type: YogaType.RAJA_YOGA,
        category: YogaCategory.RAJA,
        strength: YogaStrength.STRONG,
        planets: [mdLord, otherPlanet],
        houses: [1, 5],
        evidence: [
          { ruleId: 'rajaKendraTrikonaRule', evidenceType: 'FORMATION' as const }
        ] as any,
        assessment: {
          formationPresent: true,
          strength: YogaStrengthLevel.VERY_STRONG,
          finalStatus: 'STRONG' as const,
          confidence: 'HIGH' as const,
          supportingFactors: [],
          weakeningFactors: [],
          cancellationFactors: []
        }
      };

      const sameFingerprintYoga2 = {
        type: YogaType.RAJA_YOGA,
        category: YogaCategory.RAJA,
        strength: YogaStrength.STRONG,
        planets: [otherPlanet, mdLord], // reversed order produces same canonical id
        houses: [5, 1], // reversed houses produce same canonical id
        evidence: [
          { ruleId: 'rajaBhangaCombustionRule', evidenceType: 'CANCELLATION' as const }
        ] as any,
        assessment: {
          formationPresent: false,
          strength: YogaStrengthLevel.MODERATE,
          finalStatus: 'CANCELLED' as const,
          confidence: 'HIGH' as const,
          supportingFactors: [],
          weakeningFactors: [],
          cancellationFactors: []
        }
      };

      const dashaInput = {
        vimshottari: horoscope.vimshottari,
        planetInterpretation: horoscope.planetInterpretation,
        houseInterpretation: horoscope.houseInterpretation,
        functionalRoles: horoscope.functionalRoles,
        natalGrahaDrishti: (horoscope.natalGrahaDrishti ?? { aspects: [] }) as any,
        yogas: { yogas: [sameFingerprintYoga1, sameFingerprintYoga2] },
        planetAnalysis: horoscope.planetAnalysis,
        planetaryStrength: horoscope.planetaryStrength
      };

      const dashaReport = analyzeDashaInterpretation(dashaInput);
      const activeDasha = analyzeActiveDasha(dashaInput, activeDate)!;
      expect(activeDasha).not.toBeNull();

      const fullHoroscope = {
        ...horoscope,
        yogas: { yogas: [sameFingerprintYoga1, sameFingerprintYoga2] },
        dashaInterpretation: {
          ...dashaReport,
          current: activeDasha
        }
      };

      // 1. Direct buildDashaEvidence does not throw conflicting-evidence-id
      expect(() => buildDashaEvidence(activeDasha)).not.toThrow();

      // 2. buildAiContext does not throw conflicting-evidence-id
      let aiContext: any;
      expect(() => {
        aiContext = buildAiContext(fullHoroscope, {
          temporalState: {
            dashaInterpretation: fullHoroscope.dashaInterpretation
          } as any
        });
      }).not.toThrow();

      // 3. Merged yoga participation verification in AI Context and Active Dasha
      expect(activeDasha.mahadasha.natal.yogaParticipation.length).toBe(1);
      const mdYogaPart = aiContext.dasha?.interpretation?.mahadasha?.yogaParticipation;
      expect(mdYogaPart).toBeDefined();
      expect(mdYogaPart.length).toBe(1);

      const mergedYoga = mdYogaPart[0];
      // Option-A contract: cancellation-dominant status, highest intrinsic strength
      expect(mergedYoga.finalStatus).toBe('CANCELLED');
      expect(mergedYoga.strength).toBe(YogaStrengthLevel.VERY_STRONG);

      // Provenance retention: contributingRuleIds unioned, deduped, and sorted in structured provenance
      const expectedRuleIds = ['rajaBhangaCombustionRule', 'rajaKendraTrikonaRule'].sort();
      expect(mergedYoga.provenance).toBeDefined();
      expect(mergedYoga.provenance?.contributingRuleIds).toEqual(expectedRuleIds);
      expect(mergedYoga.provenance?.formationRuleIds).toEqual(['rajaKendraTrikonaRule']);
      expect(mergedYoga.provenance?.cancellationRuleIds).toEqual(['rajaBhangaCombustionRule']);

      // 4. Emitted AI evidence: exactly 1 merged evidence per participating dasha level (no duplicate conflicting IDs)
      const mdYogaEvs = aiContext.evidence.filter(
        (e: any) => e.source === 'DASHA' && e.dashaLevel === 'MAHADASHA' && e.ruleId?.startsWith('DASHA_LORD_YOGA')
      );
      expect(mdYogaEvs.length).toBe(1);
      expect(mdYogaEvs[0].statement).toContain('(status: CANCELLED)');
      expect(mdYogaEvs[0].derivedFromIds).toEqual(expectedRuleIds);

      // Verify every projected dasha yoga evidence item has the merged provenance
      const allDashaYogaEvs = aiContext.evidence.filter(
        (e: any) => e.source === 'DASHA' && e.ruleId?.startsWith('DASHA_LORD_YOGA')
      );
      expect(allDashaYogaEvs.length).toBeGreaterThanOrEqual(1);
      for (const ev of allDashaYogaEvs) {
        expect(ev.statement).toContain('(status: CANCELLED)');
        expect(ev.derivedFromIds).toEqual(expectedRuleIds);
      }
    });

    it('should scope hierarchy evidenceIds to period and planet (Finding 2)', () => {
      const customCareerInterpretation = createDomainInterpretation({
        domain: 'CAREER',
        natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
        dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
        transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
        conclusion: createDomainConclusion({ statement: 'Career active', confidence: 'HIGH' }),
        evidence: [
          {
            ...createDomainEvidence({
              id: 'CAREER_DASHA:MD:JUPITER:SUPPORT',
              identityKey: 'CAREER_DASHA:MD:JUPITER:SUPPORT',
              domain: 'CAREER',
              sourceType: 'DASHA',
              polarity: 'SUPPORTING',
              strength: 'STRONG',
              statement: 'Jupiter Mahadasha activates career'
            }),
            source: 'DASHA',
            phase: 'DASHA_ACTIVATION',
            timing: {
              period: 'MD', level: 'MD',
              planet: Planet.JUPITER
            }
          } as any,
          {
            ...createDomainEvidence({
              id: 'CAREER_DASHA:AD:SATURN:SUPPORT',
              identityKey: 'CAREER_DASHA:AD:SATURN:SUPPORT',
              domain: 'CAREER',
              sourceType: 'DASHA',
              polarity: 'SUPPORTING',
              strength: 'STRONG',
              statement: 'Saturn Antardasha modifies career'
            }),
            source: 'DASHA',
            phase: 'DASHA_ACTIVATION',
            timing: {
              period: 'AD', level: 'AD',
              planet: Planet.SATURN
            }
          } as any,
          {
            ...createDomainEvidence({
              id: 'CAREER_DASHA:PD:MARS:SUPPORT',
              identityKey: 'CAREER_DASHA:PD:MARS:SUPPORT',
              domain: 'CAREER',
              sourceType: 'DASHA',
              polarity: 'SUPPORTING',
              strength: 'STRONG',
              statement: 'Mars Pratyantardasha triggers career'
            }),
            source: 'DASHA',
            phase: 'DASHA_ACTIVATION',
            timing: {
              period: 'PD', level: 'PD',
              planet: Planet.MARS
            }
          } as any,
          {
            ...createDomainEvidence({
              id: 'CAREER_DASHA:MD:VENUS:SUPPORT',
              sourceType: 'DASHA',
              polarity: 'SUPPORTING',
              strength: 'STRONG',
              statement: 'Venus Mahadasha - unrelated period'
            }),
            source: 'DASHA',
            phase: 'DASHA_ACTIVATION',
            timing: {
              period: 'MD', level: 'MD',
              planet: Planet.VENUS
            }
          } as any
        ],
        conclusionData: {
          internalArtifacts: {
            canonicalDashaAnalysis: withDashaOccurrences(makeCanonicalDashaAnalysis(Planet.JUPITER, Planet.SATURN, Planet.MARS), [
              { level: 'MD', id: 'CAREER_DASHA:MD:JUPITER:SUPPORT' },
              { level: 'AD', id: 'CAREER_DASHA:AD:SATURN:SUPPORT' },
              { level: 'PD', id: 'CAREER_DASHA:PD:MARS:SUPPORT' }
            ])
          } as CareerInternalArtifacts,
          careerDashaSynthesis: {
            md: {
              planet: Planet.JUPITER,
              effect: 'SUPPORTS',
              factors: [{ id: 'F_MD', period: 'MD', planet: Planet.JUPITER, category: 'TEST', direction: 'SUPPORT', weight: 1.0, statement: 'Test' }],
              summary: 'MD summary'
            },
            ad: {
              planet: Planet.SATURN,
              effect: 'SUPPORTS',
              factors: [{ id: 'F_AD', period: 'AD', planet: Planet.SATURN, category: 'TEST', direction: 'SUPPORT', weight: 1.0, statement: 'Test' }],
              summary: 'AD summary'
            },
            pd: {
              planet: Planet.MARS,
              effect: 'NEUTRAL',
              factors: [{ id: 'F_PD', period: 'PD', planet: Planet.MARS, category: 'TEST', direction: 'NEUTRAL', weight: 1.0, statement: 'Test' }],
              summary: 'PD summary'
            },
            combined: {
              md: {
                planet: Planet.JUPITER,
                effect: 'SUPPORTS',
                factors: [{ id: 'F_MD', period: 'MD', planet: Planet.JUPITER, category: 'TEST', direction: 'SUPPORT', weight: 1.0, statement: 'Test' }]
              },
              ad: {
                planet: Planet.SATURN,
                effect: 'SUPPORTS',
                factors: [{ id: 'F_AD', period: 'AD', planet: Planet.SATURN, category: 'TEST', direction: 'SUPPORT', weight: 1.0, statement: 'Test' }]
              },
              pd: {
                planet: Planet.MARS,
                effect: 'NEUTRAL',
                factors: [{ id: 'F_PD', period: 'PD', planet: Planet.MARS, category: 'TEST', direction: 'NEUTRAL', weight: 1.0, statement: 'Test' }]
              },
              combinedEffect: 'SUPPORTS',
              hierarchy: {
                mdRole: 'PRIMARY_DRIVER',
                adRole: 'MODIFIER',
                pdRole: 'TRIGGER',
                combinedEffect: 'SUPPORTS'
              }
            },
            asOf: '2024-01-01T00:00:00.000Z'
          }
        }
      });

      const aiContext = buildAiContext(horoscope, {
        domainInterpretations: [customCareerInterpretation]
      });

      const hierarchyEvidenceIds = aiContext.career?.timing?.hierarchy?.evidenceIds ?? [];

      // Should include MD (Jupiter), AD (Saturn), and PD (Mars) evidence
      expect(hierarchyEvidenceIds).toContain('CAREER_DASHA:MD:JUPITER:SUPPORT');
      expect(hierarchyEvidenceIds).toContain('CAREER_DASHA:AD:SATURN:SUPPORT');
      expect(hierarchyEvidenceIds).toContain('CAREER_DASHA:PD:MARS:SUPPORT');

      // Should NOT include unrelated Venus MD evidence
      expect(hierarchyEvidenceIds).not.toContain('CAREER_DASHA:MD:VENUS:SUPPORT');

      // Verify the helper function behavior independently
      const mdResult = mapPeriodToCanonicalEvidenceIds(customCareerInterpretation, 'MD', Planet.JUPITER);
      expect(mdResult.evidenceIds).toEqual(['CAREER_DASHA:MD:JUPITER:SUPPORT']);
      expect(mdResult.traceability).toBe('RESOLVED');

      const venusResult = mapPeriodToCanonicalEvidenceIds(customCareerInterpretation, 'MD', Planet.VENUS);
      expect(venusResult.evidenceIds).toEqual(['CAREER_DASHA:MD:VENUS:SUPPORT']);
      expect(venusResult.traceability).toBe('RESOLVED');

      const unknownResult = mapPeriodToCanonicalEvidenceIds(customCareerInterpretation, 'MD', Planet.MERCURY);
      expect(unknownResult.evidenceIds).toEqual([]);
      expect(unknownResult.traceability).toBe('DEGRADED');
    });
  });

  // P2-11F Gate F: Career Profession Analysis AI Context Projection Test
  describe('P2-11F Gate F: Career Profession Analysis AI Context Projection', () => {
    it('when careerProfessionAnalysis is present, AI context reflects it without re-invoking engine', async () => {
      // Build a career interpretation with profession analysis already computed
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Verify profession analysis is present in conclusionData
      expect(v2.conclusionData?.careerProfessionAnalysis).toBeDefined();

      // Spy on buildCareerProfessionAnalysis to ensure it's not called during AI context building
      // Install spy AFTER interpretCareerV2 completes, since that legitimately calls buildCareerProfessionAnalysis
      const professionEngine = await import('../../domain/career/careerProfession/careerProfessionEngine');
      const professionSpy = vi.spyOn(professionEngine, 'buildCareerProfessionAnalysis');

      // Build AI context with the pre-computed profession analysis
      const aiContext = buildAiContext(horoscope, {
        domainInterpretations: [v2],
        temporalState
      });

      // Verify profession fact is present in AI context
      expect(aiContext.career?.profession).toBeDefined();
      expect(aiContext.career?.profession?.availability).toBe('AVAILABLE');
      expect(aiContext.career?.profession?.status).toBeDefined();
      expect(Array.isArray(aiContext.career?.profession?.candidates)).toBe(true);
      expect(aiContext.career?.profession?.candidates.map(
        (candidate: { readonly candidateId: string }) => candidate.candidateId
      )).toEqual(v2.conclusionData?.careerProfessionAnalysis?.candidates.map(
        (candidate: { readonly candidateId: string }) => candidate.candidateId
      ));
      expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBeDefined();

      // Assert buildCareerProfessionAnalysis was NOT called during AI context building
      // (it should use the pre-computed analysis from the options)
      expect(professionSpy).not.toHaveBeenCalled();

      // Cleanup
      professionSpy.mockRestore();
    });

    it('when careerProfessionAnalysis is absent, AI context reflects UNAVAILABLE status', () => {
      // Create a career interpretation without careerProfessionAnalysis in conclusionData
      const careerWithoutProfessionAnalysis = {
        ...career,
        conclusionData: {
          ...career.conclusionData,
          careerProfessionAnalysis: undefined
        }
      };

      // Build AI context without pre-computed profession analysis
      const aiContext = buildAiContext(horoscope, {
        domainInterpretations: [careerWithoutProfessionAnalysis],
        temporalState
      });

      // Verify profession fact is present but UNAVAILABLE
      expect(aiContext.career?.profession).toBeDefined();
      expect(aiContext.career?.profession?.availability).toBe('UNAVAILABLE');
      expect(aiContext.career?.profession?.status).toBe('INSUFFICIENT_DATA');
      expect(aiContext.career?.profession?.candidates).toEqual([]);
    });
  });
});

describe('normalizeTimingActivationEffect', () => {
  it('should return exact matches for known values', async () => {
    const { normalizeTimingActivationEffect } = await import('./aiContextFactory');

    expect(normalizeTimingActivationEffect('ACTIVATES')).toBe('ACTIVATES');
    expect(normalizeTimingActivationEffect('PARTIALLY_ACTIVATES')).toBe('PARTIALLY_ACTIVATES');
    expect(normalizeTimingActivationEffect('DOES_NOT_ACTIVATE')).toBe('DOES_NOT_ACTIVATE');
    expect(normalizeTimingActivationEffect('CHALLENGES')).toBe('CHALLENGES');
    expect(normalizeTimingActivationEffect('STRONGLY_SUPPORTS')).toBe('STRONGLY_SUPPORTS');
    expect(normalizeTimingActivationEffect('SUPPORTS')).toBe('SUPPORTS');
    expect(normalizeTimingActivationEffect('CONTRADICTS')).toBe('CONTRADICTS');
    expect(normalizeTimingActivationEffect('UNKNOWN')).toBe('UNKNOWN');
    expect(normalizeTimingActivationEffect('INSUFFICIENT_DATA')).toBe('INSUFFICIENT_DATA');
  });

  it('should fuzzy-match confident free-form strings to ACTIVATES', async () => {
    const { normalizeTimingActivationEffect } = await import('./aiContextFactory');

    expect(normalizeTimingActivationEffect('activate')).toBe('ACTIVATES');
    expect(normalizeTimingActivationEffect('active')).toBe('ACTIVATES');
    expect(normalizeTimingActivationEffect('strong activation')).toBe('ACTIVATES');
    expect(normalizeTimingActivationEffect('yes')).toBe('ACTIVATES');
  });

  it('should fuzzy-match partial strings to PARTIALLY_ACTIVATES', async () => {
    const { normalizeTimingActivationEffect } = await import('./aiContextFactory');

    expect(normalizeTimingActivationEffect('partial')).toBe('PARTIALLY_ACTIVATES');
    expect(normalizeTimingActivationEffect('some activation')).toBe('PARTIALLY_ACTIVATES');
    expect(normalizeTimingActivationEffect('moderate')).toBe('PARTIALLY_ACTIVATES');
    expect(normalizeTimingActivationEffect('mixed')).toBe('PARTIALLY_ACTIVATES');
  });

  it('should fuzzy-match challenge strings to CHALLENGES', async () => {
    const { normalizeTimingActivationEffect } = await import('./aiContextFactory');

    expect(normalizeTimingActivationEffect('challenge')).toBe('CHALLENGES');
    expect(normalizeTimingActivationEffect('weak')).toBe('CHALLENGES');
    expect(normalizeTimingActivationEffect('negative')).toBe('CHALLENGES');
    expect(normalizeTimingActivationEffect('no')).toBe('CHALLENGES');
  });

  it('should fuzzy-match inactive strings to DOES_NOT_ACTIVATE', async () => {
    const { normalizeTimingActivationEffect } = await import('./aiContextFactory');

    expect(normalizeTimingActivationEffect('inactive')).toBe('DOES_NOT_ACTIVATE');
    expect(normalizeTimingActivationEffect('not activate')).toBe('DOES_NOT_ACTIVATE');
    expect(normalizeTimingActivationEffect('none')).toBe('DOES_NOT_ACTIVATE');
  });

  it('should return UNKNOWN for unrecognized strings', async () => {
    const { normalizeTimingActivationEffect } = await import('./aiContextFactory');

    expect(normalizeTimingActivationEffect('random text')).toBe('UNKNOWN');
    expect(normalizeTimingActivationEffect('foo bar')).toBe('UNKNOWN');
    expect(normalizeTimingActivationEffect('')).toBe('UNKNOWN');
  });

  it('should return UNKNOWN for non-string inputs', async () => {
    const { normalizeTimingActivationEffect } = await import('./aiContextFactory');

    expect(normalizeTimingActivationEffect(null)).toBe('UNKNOWN');
    expect(normalizeTimingActivationEffect(undefined)).toBe('UNKNOWN');
    expect(normalizeTimingActivationEffect(123)).toBe('UNKNOWN');
    expect(normalizeTimingActivationEffect({})).toBe('UNKNOWN');
  });
});
