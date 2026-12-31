import { describe, expect, it } from 'vitest';
import {
  buildNormalizedCareerTiming,
  projectCareerDashaProduct,
  deriveCareerTimingEffect,
  buildNormalizedWealthTiming,
  mapPeriodToCanonicalEvidenceIds
} from './domainTimingAdapter';
import {
  createDomainInterpretation,
  createDomainEvidence,
  createNatalPromise,
  createDashaActivation,
  createTransitTrigger,
  createDomainConclusion
} from './index';
import { Planet } from '../../types';
import { resolveSemanticIdentity, tryResolveSemanticIdentity, UNRESOLVED_IDENTITY_SENTINEL } from './DomainEvidence';
import type { DomainEvidence } from './DomainEvidence';
import type { CareerDashaCanonicalAnalysis, CareerDashaCanonicalEvidence, CareerDashaCanonicalPeriod } from '../career/careerDasha/careerDashaCanonicalTypes';
import { assessCareerDashaPeriod } from '../career/careerDasha/careerDashaPeriodAssessment';
import type { CareerInternalArtifacts } from '../career/careerTypes';
import { makeC9MapperFixtureRecord, mapC9FixtureEvidence } from '../../test/fixtures/careerDashaMapperFixture';
import type { CareerTimingProduct } from '../../product/life-analysis/lifeAnalysisTypes';

describe('domainTimingAdapter - Period Traceability (Finding 1)', () => {
  it('returns RESOLVED with matching canonical evidence IDs for MD period', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:MD:JUPITER:SUPPORT',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Jupiter Mahadasha activates career'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    expect(result.evidenceIds).toEqual(['CAREER_DASHA:MD:JUPITER:SUPPORT']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('returns RESOLVED with matching canonical evidence IDs for AD period', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:AD:SATURN:SUPPORT',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Saturn Antardasha modifies career'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'AD',
            planet: Planet.SATURN
          }
        } as any
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'AD', Planet.SATURN, []);

    expect(result.evidenceIds).toEqual(['CAREER_DASHA:AD:SATURN:SUPPORT']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('returns RESOLVED with matching canonical evidence IDs for PD period', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:PD:MARS:SUPPORT',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Mars Pratyantardasha triggers career'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'PD',
            planet: Planet.MARS
          }
        } as any
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'PD', Planet.MARS, []);

    expect(result.evidenceIds).toEqual(['CAREER_DASHA:PD:MARS:SUPPORT']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('returns DEGRADED when canonical evidence is absent for the period', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:MD:JUPITER:SUPPORT',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Jupiter Mahadasha activates career'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any
      ]
    });

    // Request AD but only MD exists
    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'AD', Planet.SATURN, []);

    expect(result.evidenceIds).toEqual([]);
    expect(result.traceability).toBe('DEGRADED');
  });

  it('returns DEGRADED when no DASHA evidence exists at all', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        createDomainEvidence({
          id: 'NATAL_EVIDENCE',
          sourceType: 'PLANET',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          statement: 'Natal evidence only'
        })
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    expect(result.evidenceIds).toEqual([]);
    expect(result.traceability).toBe('DEGRADED');
  });

  it('returns DEGRADED when interpretation is undefined', () => {
    const result = mapPeriodToCanonicalEvidenceIds(undefined, 'MD', Planet.JUPITER, []);

    expect(result.evidenceIds).toEqual([]);
    expect(result.traceability).toBe('DEGRADED');
  });

  it('buildNormalizedCareerTiming includes traceability status on each period', () => {
    const makeCanonicalPeriod = (
      level: 'MD' | 'AD' | 'PD',
      planet: Planet,
      role: CareerDashaCanonicalPeriod['role']
    ): CareerDashaCanonicalPeriod => ({
      level,
      assessment: assessCareerDashaPeriod({ level }),
      planet,
      role,
      semanticStatus: 'CHALLENGING',
      effect: 'CHALLENGES',
      direction: 'CHALLENGE',
      strength: 'WEAK',
      statement: `C9 ${level} challenges career.`,
      conditionAssessment: level === 'MD' ? 'PARTIAL' : level === 'AD' ? 'FULL' : 'UNAVAILABLE',
      afflictionAssessed: level === 'AD'
    });
    const canonicalDashaAnalysis: CareerDashaCanonicalAnalysis = {
      semanticStatus: 'CHALLENGING',
      overallEffect: 'CHALLENGES',
      overallDirection: 'CHALLENGE',
      overallStrength: 'WEAK',
      dominantLevel: 'MD',
      resolutionStatus: 'RESOLVED',
      md: makeCanonicalPeriod('MD', Planet.JUPITER, 'PRIMARY_DRIVER'),
      ad: makeCanonicalPeriod('AD', Planet.SATURN, 'MODIFIER'),
      pd: makeCanonicalPeriod('PD', Planet.MARS, 'REFINEMENT'),
      evidence: [],
      rootEvidenceIds: [],
      statement: 'C9 career dasha analysis.'
    };
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:MD:JUPITER:SUPPORT',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Jupiter Mahadasha'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any,
        {
          ...createDomainEvidence({
            id: 'CAREER_DASHA:AD:SATURN:SUPPORT',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Saturn Antardasha'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'AD',
            planet: Planet.SATURN
          }
        } as any
      ],
      conclusionData: {
        careerDashaSynthesis: {
          md: {
            planet: Planet.JUPITER,
            effect: 'SUPPORTS',
            factors: [{ id: 'FACTOR_1', period: 'MD', planet: Planet.JUPITER, category: 'TEST', direction: 'SUPPORT', weight: 1.0, statement: 'Test' }],
            summary: 'MD summary'
          },
          ad: {
            planet: Planet.SATURN,
            effect: 'SUPPORTS',
            factors: [{ id: 'FACTOR_2', period: 'AD', planet: Planet.SATURN, category: 'TEST', direction: 'SUPPORT', weight: 1.0, statement: 'Test' }],
            summary: 'AD summary'
          },
          pd: {
            planet: Planet.MARS,
            effect: 'NEUTRAL',
            factors: [{ id: 'FACTOR_3', period: 'PD', planet: Planet.MARS, category: 'TEST', direction: 'NEUTRAL', weight: 1.0, statement: 'Test' }],
            summary: 'PD summary'
          },
          combined: {
            md: {
              planet: Planet.JUPITER,
              effect: 'SUPPORTS',
              factors: [{ id: 'FACTOR_1', period: 'MD', planet: Planet.JUPITER, category: 'TEST', direction: 'SUPPORT', weight: 1.0, statement: 'Test' }]
            },
            ad: {
              planet: Planet.SATURN,
              effect: 'SUPPORTS',
              factors: [{ id: 'FACTOR_2', period: 'AD', planet: Planet.SATURN, category: 'TEST', direction: 'SUPPORT', weight: 1.0, statement: 'Test' }]
            },
            pd: {
              planet: Planet.MARS,
              effect: 'NEUTRAL',
              factors: [{ id: 'FACTOR_3', period: 'PD', planet: Planet.MARS, category: 'TEST', direction: 'NEUTRAL', weight: 1.0, statement: 'Test' }]
            },
            combinedEffect: 'SUPPORTS'
          },
          asOf: '2024-01-01T00:00:00.000Z'
        },
        internalArtifacts: {
          canonicalDashaAnalysis
        } as CareerInternalArtifacts
      }
    });

    expect(interpretation.conclusionData?.careerDashaSynthesis?.md.effect).toBe('SUPPORTS');
    const timing = buildNormalizedCareerTiming(interpretation);

    expect(timing).toBeDefined();
    expect(timing?.status).toBe('AVAILABLE');
    // Ledger rows tagged with level/planet are not proof of a C9 occurrence.
    expect(timing?.mahadasha?.traceability).toBe('DEGRADED');
    expect(timing?.antardasha?.traceability).toBe('DEGRADED');
    expect(timing?.mahadasha?.evidenceIds).toEqual([]);
    expect(timing?.antardasha?.evidenceIds).toEqual([]);
    expect(timing?.pratyantardasha?.traceability).toBe('DEGRADED'); // No PD evidence
    expect(timing?.mahadasha?.effect).toBe('CHALLENGES');
    expect(timing?.mahadasha?.statement).toBe(
      'MD period for planet Jupiter. Role: primary driver. Effect: challenges. ' +
      'Direction: challenge. Strength: weak. Evidence count: 0. ' +
      'Affliction was not assessed; no affliction-based challenge is inferred.'
    );
    expect(timing?.mahadasha?.effect).not.toBe('ACTIVATES');
    expect(timing?.mahadasha).toMatchObject({ conditionAssessment: 'PARTIAL', afflictionAssessed: false });
    expect(timing?.antardasha).toMatchObject({ conditionAssessment: 'FULL', afflictionAssessed: true });
    expect(timing?.pratyantardasha).toMatchObject({ conditionAssessment: 'UNAVAILABLE', afflictionAssessed: false });
    // Evidence array is empty for every level → no tally is projected.
    expect(timing?.mahadasha?.evidenceTally).toBeUndefined();
    expect(timing?.antardasha?.evidenceTally).toBeUndefined();
    expect(timing?.pratyantardasha?.evidenceTally).toBeUndefined();

    const internalArtifacts = interpretation.conclusionData?.internalArtifacts ?? {};
    const { canonicalDashaAnalysis: _removed, ...internalArtifactsWithoutDasha } = internalArtifacts;
    const interpretationWithoutCanonicalDasha = {
      ...interpretation,
      conclusionData: {
        ...interpretation.conclusionData,
        internalArtifacts: internalArtifactsWithoutDasha
      }
    } as typeof interpretation;
    const timingWithoutCanonicalDasha = buildNormalizedCareerTiming(interpretationWithoutCanonicalDasha);

    expect(timingWithoutCanonicalDasha).toMatchObject({ status: 'UNAVAILABLE' });
    expect(timingWithoutCanonicalDasha).not.toHaveProperty('mahadasha');
    expect(timingWithoutCanonicalDasha).not.toHaveProperty('antardasha');
    expect(timingWithoutCanonicalDasha).not.toHaveProperty('pratyantardasha');
  });

  it('buildNormalizedCareerTiming projects per-level evidence tally counts from canonical C9 evidence', () => {
    const levelStatus = {
      MD: {
        expressionAnalysisStatus: 'EXECUTED' as const,
        diagnostics: ['C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE' as const]
      },
      AD: {
        expressionAnalysisStatus: 'PARTIAL' as const,
        diagnostics: ['C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT' as const]
      },
      PD: {
        expressionAnalysisStatus: 'UNAVAILABLE' as const,
        diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE' as const]
      }
    } as const;
    const makePeriod = (level: 'MD' | 'AD' | 'PD'): CareerDashaCanonicalPeriod => ({
      level,
      assessment: assessCareerDashaPeriod({ level }),
      planet: level === 'MD' ? Planet.JUPITER : level === 'AD' ? Planet.SATURN : Planet.MARS,
      role: level === 'MD' ? 'PRIMARY_DRIVER' : level === 'AD' ? 'MODIFIER' : 'REFINEMENT',
      semanticStatus: 'SUPPORTIVE',
      effect: 'ACTIVATES',
      direction: 'SUPPORT',
      strength: 'STRONG',
      statement: `${level} period.`,
      afflictionAssessed: true,
      ...levelStatus[level]
    });
    const makeEvidence = (
      level: 'MD' | 'AD' | 'PD',
      suffix: string,
      direction: CareerDashaCanonicalEvidence['direction']
    ): CareerDashaCanonicalEvidence => ({
      identityKey: `CAREER_DASHA:${level}:${suffix}`,
      id: `CAREER_DASHA:${level}:${suffix}`,
      level,
      periodIdentityScope: 'UNSCOPED' as const,
      planet: level === 'MD' ? Planet.JUPITER : level === 'AD' ? Planet.SATURN : Planet.MARS,
      role: 'PRIMARY_DRIVER',
      effect: 'ACTIVATES',
      direction,
      strength: 'MODERATE',
      statement: `${level} evidence ${suffix}.`,
      sourceIds: [`src-${level}-${suffix}`],
      provenance: {
        source: 'C9_DASHA',
        activationLevel: level,
        ruleIds: [`rule-${level}-${suffix}`],
        natalRootIds: [`root-${level}-${suffix}`]
      }
    });
    const canonicalDashaAnalysis: CareerDashaCanonicalAnalysis = {
      semanticStatus: 'SUPPORTIVE',
      overallEffect: 'ACTIVATES',
      overallDirection: 'SUPPORT',
      overallStrength: 'STRONG',
      dominantLevel: 'MD',
      resolutionStatus: 'RESOLVED',
      md: makePeriod('MD'),
      ad: makePeriod('AD'),
      pd: makePeriod('PD'),
      evidence: [
        makeEvidence('MD', 's1', 'SUPPORT'),
        makeEvidence('MD', 's2', 'SUPPORT'),
        makeEvidence('MD', 'c1', 'CHALLENGE'),
        makeEvidence('MD', 'n1', 'NEUTRAL'),
        makeEvidence('MD', 'm1', 'MIXED'),
        makeEvidence('MD', 'u1', 'UNAVAILABLE'),
        makeEvidence('AD', 'm1', 'MIXED'),
        makeEvidence('AD', 'u1', 'UNAVAILABLE')
      ],
      rootEvidenceIds: [],
      statement: 'C9 career dasha analysis.'
    };
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [],
      conclusionData: {
        internalArtifacts: {
          canonicalDashaAnalysis
        } as CareerInternalArtifacts
      }
    });

    const timing = buildNormalizedCareerTiming(interpretation);

    // MIXED/UNAVAILABLE evidence items are not counted in any bucket.
    expect(timing?.mahadasha?.evidenceTally).toEqual({
      supportingCount: 2,
      challengingCount: 1,
      neutralCount: 1
    });
    // MIXED/UNAVAILABLE-only evidence and zero records both project no tally.
    expect(timing?.antardasha?.evidenceTally).toBeUndefined();
    expect(timing?.pratyantardasha?.evidenceTally).toBeUndefined();
    // The tally never alters the predicate-driven period verdict.
    expect(timing?.mahadasha?.effect).toBe('ACTIVATES');
    expect(timing?.mahadasha?.statement).toContain('MD period for planet Jupiter');
    expect(timing?.mahadasha).toMatchObject({
      expressionAnalysisStatus: 'EXECUTED',
      diagnostics: ['C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE']
    });
    expect(timing?.antardasha).toMatchObject({
      expressionAnalysisStatus: 'PARTIAL',
      diagnostics: ['C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT']
    });
    expect(timing?.pratyantardasha).toMatchObject({
      expressionAnalysisStatus: 'UNAVAILABLE',
      diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE']
    });
  });

  it('buildNormalizedWealthTiming includes traceability status on each period', () => {
    const interpretation = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'WEALTH_DASHA:MD:JUPITER:SUPPORT',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Jupiter Mahadasha'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any
      ],
      periodTimingActivations: [
        {
          period: 'MD',
          planet: Planet.JUPITER,
          effect: 'ACTIVATES',
          dimensions: {
            accumulation: 'ACTIVATES',
            gains: 'ACTIVATES',
            fortune: 'ACTIVATES',
            speculation: 'ACTIVATES'
          },
          evidenceIds: [],
          statement: 'MD period'
        },
        {
          period: 'AD',
          planet: Planet.SATURN,
          effect: 'CHALLENGES',
          dimensions: {
            accumulation: 'CHALLENGES',
            gains: 'CHALLENGES',
            fortune: 'CHALLENGES',
            speculation: 'CHALLENGES'
          },
          evidenceIds: [],
          statement: 'AD period'
        },
        {
          period: 'PD',
          planet: Planet.MARS,
          effect: 'DOES_NOT_ACTIVATE',
          dimensions: {
            accumulation: 'DOES_NOT_ACTIVATE',
            gains: 'DOES_NOT_ACTIVATE',
            fortune: 'DOES_NOT_ACTIVATE',
            speculation: 'DOES_NOT_ACTIVATE'
          },
          evidenceIds: [],
          statement: 'PD period'
        }
      ]
    });

    const interpretationWithCareerAssessmentMetadata = {
      ...interpretation,
      periodTimingActivations: interpretation.periodTimingActivations?.map(period => ({
        ...period,
        conditionAssessment: 'PARTIAL',
        afflictionAssessed: false
      }))
    } as typeof interpretation;
    const timing = buildNormalizedWealthTiming(interpretationWithCareerAssessmentMetadata);

    expect(timing).toBeDefined();
    expect(timing?.status).toBe('AVAILABLE');
    expect(timing?.mahadasha?.traceability).toBe('RESOLVED');
    expect(timing?.antardasha?.traceability).toBe('DEGRADED'); // No AD evidence
    expect(timing?.pratyantardasha?.traceability).toBe('DEGRADED'); // No PD evidence
    for (const period of [timing?.mahadasha, timing?.antardasha, timing?.pratyantardasha]) {
      expect(period).not.toHaveProperty('conditionAssessment');
      expect(period).not.toHaveProperty('afflictionAssessed');
    }
  });
});

describe('domainTimingAdapter - Semantic Identity Resolution (P2-11D)', () => {
  it('resolveSemanticIdentity returns identityKey when present', () => {
    const evidence = createDomainEvidence({
      id: 'OCCURRENCE_ID_123',
      sourceType: 'DASHA',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      statement: 'Test evidence',
      identityKey: 'SEMANTIC_KEY_ABC'
    });

    const identity = resolveSemanticIdentity(evidence);
    expect(identity).toBe('SEMANTIC_KEY_ABC');
  });

  it('resolveSemanticIdentity falls back to id when identityKey is absent', () => {
    const evidence = createDomainEvidence({
      id: 'OCCURRENCE_ID_123',
      sourceType: 'DASHA',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      statement: 'Test evidence'
    });

    const identity = resolveSemanticIdentity(evidence);
    expect(identity).toBe('OCCURRENCE_ID_123');
  });

  it('resolveSemanticIdentity falls back to id when identityKey is empty string', () => {
    const evidence = createDomainEvidence({
      id: 'OCCURRENCE_ID_123',
      sourceType: 'DASHA',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      statement: 'Test evidence',
      identityKey: ''
    });

    const identity = resolveSemanticIdentity(evidence);
    expect(identity).toBe('OCCURRENCE_ID_123');
  });

  it('resolveSemanticIdentity falls back to id when identityKey is whitespace-only (RAW object literal)', () => {
    // Use RAW DomainEvidence object literal, not createDomainEvidence factory,
    // to exercise the problematic input path (factory drops falsy identityKey)
    const evidence: DomainEvidence = {
      id: 'OCCURRENCE_ID_456',
      sourceType: 'DASHA',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Test evidence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 1,
      relatedEvidenceIds: [],
      identityKey: '   ' // Whitespace-only
    };

    const identity = resolveSemanticIdentity(evidence);
    expect(identity).toBe('OCCURRENCE_ID_456');
  });

  it('resolveSemanticIdentity falls back to id when identityKey is empty string (RAW object literal)', () => {
    // Use RAW DomainEvidence object literal, not createDomainEvidence factory,
    // to exercise the problematic input path (factory drops falsy identityKey)
    const evidence: DomainEvidence = {
      id: 'OCCURRENCE_ID_789',
      sourceType: 'DASHA',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Test evidence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 1,
      relatedEvidenceIds: [],
      identityKey: '' // Empty string
    };

    const identity = resolveSemanticIdentity(evidence);
    expect(identity).toBe('OCCURRENCE_ID_789');
  });

  it('mapPeriodToCanonicalEvidenceIds returns the emitted occurrence ID when identityKey is present', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'OCCURRENCE_ID_123',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Jupiter Mahadasha activates career',
            identityKey: 'SEMANTIC_KEY_ABC'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    expect(result.evidenceIds).toEqual(['OCCURRENCE_ID_123']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('mapPeriodToCanonicalEvidenceIds falls back to occurrence id when identityKey absent', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'OCCURRENCE_ID_456',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Saturn Antardasha modifies career'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'AD',
            planet: Planet.SATURN
          }
        } as any
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'AD', Planet.SATURN, []);

    expect(result.evidenceIds).toEqual(['OCCURRENCE_ID_456']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('mapPeriodToCanonicalEvidenceIds handles mixed identityKey presence (some with, some without)', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'OCC_1',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Evidence with identityKey',
            identityKey: 'SEM_1'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any,
        {
          ...createDomainEvidence({
            id: 'OCC_2',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Evidence without identityKey'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    // Sorted deterministically by semantic identity
    expect(result.evidenceIds).toEqual(['OCC_1', 'OCC_2']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('resolveSemanticIdentity returns unresolved marker when both id and identityKey are empty/whitespace (RAW object literal)', () => {
    // Use RAW DomainEvidence object literal to exercise the edge case
    const evidence: DomainEvidence = {
      id: '', // Empty id
      sourceType: 'DASHA',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Test evidence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 1,
      relatedEvidenceIds: [],
      identityKey: '   ' // Whitespace-only identityKey
    };

    const identity = resolveSemanticIdentity(evidence);
    expect(identity).toBe(UNRESOLVED_IDENTITY_SENTINEL);
  });

  it('resolveSemanticIdentity returns unresolved marker when id is empty string and identityKey is undefined (RAW object literal)', () => {
    // Use RAW DomainEvidence object literal to exercise the edge case
    const evidence: DomainEvidence = {
      id: '', // Empty id
      sourceType: 'DASHA',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Test evidence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 1,
      relatedEvidenceIds: [],
      identityKey: undefined
    };

    const identity = resolveSemanticIdentity(evidence);
    expect(identity).toBe(UNRESOLVED_IDENTITY_SENTINEL);
  });

  it('invalid evidence (blank id and blank identityKey) does not produce RESOLVED traceability', () => {
    // Regression test: ensure that invalid evidence cannot produce RESOLVED traceability
    // Even if RAW DomainEvidence with empty id bypasses factory validation,
    // the adapter must filter out unresolved markers and return DEGRADED
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'VALID_EVIDENCE',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Valid evidence'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any,
        {
          // RAW DomainEvidence with empty id - bypasses factory validation
          id: '',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'DASHA_ACTIVATION',
          source: 'D1',
          statement: 'Invalid evidence with empty id',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: [],
          identityKey: undefined,
          timing: {
            period: 'MD',
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as DomainEvidence
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    // Should only include the valid evidence ID, filter out unresolved marker
    expect(result.evidenceIds).toEqual(['VALID_EVIDENCE']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('createDomainEvidence throws error when id is empty string', () => {
    // Regression test: factory validation rejects empty id
    expect(() => {
      createDomainEvidence({
        id: '',
        sourceType: 'DASHA',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        statement: 'Test evidence'
      });
    }).toThrow('createDomainEvidence: id must be non-empty');
  });

  it('createDomainEvidence throws error when id is whitespace-only', () => {
    // Regression test: factory validation rejects whitespace-only id
    expect(() => {
      createDomainEvidence({
        id: '   ',
        sourceType: 'DASHA',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        statement: 'Test evidence'
      });
    }).toThrow('createDomainEvidence: id must be non-empty');
  });

  it('mapPeriodToCanonicalEvidenceIds produces deterministic output (sorted by occurrence ID)', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'OCC_Z',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Third evidence',
            identityKey: 'SEM_C'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any,
        {
          ...createDomainEvidence({
            id: 'OCC_A',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'First evidence',
            identityKey: 'SEM_A'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any,
        {
          ...createDomainEvidence({
            id: 'OCC_M',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Second evidence',
            identityKey: 'SEM_B'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    // Sorted deterministically by emitted occurrence ID
    expect(result.evidenceIds).toEqual(['OCC_A', 'OCC_M', 'OCC_Z']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('downstream resolution: references the emitted DomainEvidence ID when id !== identityKey', () => {
    // Hierarchy references must resolve directly to an emitted DomainEvidence record.
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'OCCURRENCE_UNIQUE_ID_ABC', // Occurrence ID
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Jupiter Mahadasha activates career',
            identityKey: 'SEMANTIC_FACT_JUPITER_MD' // Semantic identity key
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    expect(result.evidenceIds).toEqual(['OCCURRENCE_UNIQUE_ID_ABC']);
    expect(result.traceability).toBe('RESOLVED');

    expect(result.evidenceIds[0]).not.toBe('SEMANTIC_FACT_JUPITER_MD');
  });

  it('valid + invalid matching evidence yields only emitted occurrence IDs with RESOLVED traceability (Finding 2a)', () => {
    // Regression test: when matching evidence includes both valid and invalid (sentinel-resolving) items,
    // only the valid semantic IDs should be returned with RESOLVED traceability
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          ...createDomainEvidence({
            id: 'VALID_EVIDENCE_1',
            sourceType: 'DASHA',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'Valid Jupiter MD evidence',
            identityKey: 'SEMANTIC_JUPITER_MD'
          }),
          source: 'DASHA',
          phase: 'DASHA_ACTIVATION',
          timing: {
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as any,
        {
          // RAW DomainEvidence with empty id - bypasses factory validation, resolves to sentinel
          id: '',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'DASHA_ACTIVATION',
          source: 'D1',
          statement: 'Invalid evidence with empty id',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: [],
          identityKey: undefined,
          timing: {
            period: 'MD',
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as DomainEvidence
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    // Should only include the valid emitted occurrence ID, not an invalid reference.
    expect(result.evidenceIds).toEqual(['VALID_EVIDENCE_1']);
    expect(result.traceability).toBe('RESOLVED');
  });

  it('invalid-only matching evidence yields empty evidenceIds with DEGRADED traceability (Finding 2b)', () => {
    // Regression test: when all matching evidence resolves to the sentinel, return empty evidenceIds
    // with DEGRADED traceability (not RESOLVED)
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', supportingEvidenceIds: [], challengingEvidenceIds: [] }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', evidenceIds: [] }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', evidenceIds: [] }),
      conclusion: createDomainConclusion({ statement: 'Test', confidence: 'HIGH' }),
      evidence: [
        {
          // RAW DomainEvidence with empty id - bypasses factory validation, resolves to sentinel
          id: '',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'DASHA_ACTIVATION',
          source: 'D1',
          statement: 'Invalid evidence 1 with empty id',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: [],
          identityKey: undefined,
          timing: {
            period: 'MD',
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as DomainEvidence,
        {
          // RAW DomainEvidence with whitespace-only identityKey - resolves to sentinel
          id: 'SOME_ID',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'DASHA_ACTIVATION',
          source: 'D1',
          statement: 'Invalid evidence 2 with whitespace identityKey',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: [],
          identityKey: '   ', // Whitespace-only
          timing: {
            period: 'MD',
            level: 'MD',
            planet: Planet.JUPITER
          }
        } as DomainEvidence
      ]
    });

    const result = mapPeriodToCanonicalEvidenceIds(interpretation, 'MD', Planet.JUPITER, []);

    // Should return empty evidenceIds with DEGRADED traceability
    expect(result.evidenceIds).toEqual([]);
    expect(result.traceability).toBe('DEGRADED');
  });

  it('tryResolveSemanticIdentity returns null when BOTH id and identityKey are the sentinel (Finding 3)', () => {
    // Use RAW DomainEvidence object literal to bypass createDomainEvidence validation
    // and test that tryResolveSemanticIdentity returns null when BOTH are the sentinel
    const evidence: DomainEvidence = {
      id: '__UNRESOLVED_IDENTITY__',
      sourceType: 'DASHA',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Test evidence with sentinel in both id and identityKey',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 1,
      relatedEvidenceIds: [],
      identityKey: '__UNRESOLVED_IDENTITY__'
    };

    const identity = tryResolveSemanticIdentity(evidence);
    // Both are the sentinel, so return null
    expect(identity).toBeNull();
  });

  it('tryResolveSemanticIdentity rejects sentinel in identityKey but falls back to valid id (Finding 3)', () => {
    // Use RAW DomainEvidence object literal to bypass createDomainEvidence validation
    // and test that tryResolveSemanticIdentity rejects the sentinel in identityKey
    // but falls back to the valid id (only returns null when BOTH are invalid)
    const evidence: DomainEvidence = {
      id: 'valid-id',
      sourceType: 'DASHA',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Test evidence with sentinel identityKey',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 1,
      relatedEvidenceIds: [],
      identityKey: '__UNRESOLVED_IDENTITY__'
    };

    const identity = tryResolveSemanticIdentity(evidence);
    // Sentinel in identityKey is rejected, but valid id is returned
    expect(identity).toBe('valid-id');
  });

  it('tryResolveSemanticIdentity rejects sentinel in id but falls back to valid identityKey (Finding 3)', () => {
    // Use RAW DomainEvidence object literal to bypass createDomainEvidence validation
    // and test that tryResolveSemanticIdentity rejects the sentinel in id but falls back to valid identityKey
    const evidence: DomainEvidence = {
      id: '__UNRESOLVED_IDENTITY__',
      sourceType: 'DASHA',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Test evidence with sentinel id but valid identityKey',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 1,
      relatedEvidenceIds: [],
      identityKey: 'valid-identity-key'
    };

    const identity = tryResolveSemanticIdentity(evidence);
    // Sentinel in id is rejected, but valid identityKey is returned
    expect(identity).toBe('valid-identity-key');
  });

  it('resolveSemanticIdentity rejects the sentinel string as invalid (Finding 3)', () => {
    // Use RAW DomainEvidence object literal to bypass createDomainEvidence validation
    // and test that resolveSemanticIdentity rejects the sentinel (does not return it as valid)
    const evidence: DomainEvidence = {
      id: '__UNRESOLVED_IDENTITY__',
      sourceType: 'DASHA',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: 'Test evidence with sentinel id',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 1,
      relatedEvidenceIds: [],
      identityKey: '__UNRESOLVED_IDENTITY__'
    };

    const identity = resolveSemanticIdentity(evidence);
    // Sentinel should be rejected; since both id and identityKey are the sentinel,
    // it returns the sentinel to signal failure (but the sentinel is not treated as valid)
    expect(identity).toBe(UNRESOLVED_IDENTITY_SENTINEL);
  });

  it('createDomainEvidence throws error when id is the sentinel string (Finding 3)', () => {
    // Regression test: factory validation rejects the sentinel string in id
    expect(() => {
      createDomainEvidence({
        id: '__UNRESOLVED_IDENTITY__',
        sourceType: 'DASHA',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        statement: 'Test evidence'
      });
    }).toThrow('createDomainEvidence: id cannot be the sentinel');
  });

  it('createDomainEvidence throws error when identityKey is the sentinel string (Finding 3)', () => {
    // Regression test: factory validation rejects the sentinel string in identityKey
    expect(() => {
      createDomainEvidence({
        id: 'valid-id',
        sourceType: 'DASHA',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        statement: 'Test evidence',
        identityKey: '__UNRESOLVED_IDENTITY__'
      });
    }).toThrow('createDomainEvidence: identityKey cannot be the sentinel');
  });
});

describe('E-04B canonical product projection', () => {
  // Synthetic producer records. IDs here are fixture inputs, never generated
  // by the adapter. No private birth data or second Dasha calculation.
  const mdId = 'DASHA:V1:MAHADASHA:JUPITER:2020-01-01T00:00:00.000Z:2036-01-01T00:00:00.000Z' as NonNullable<CareerDashaCanonicalPeriod['periodId']>;
  const adId = 'DASHA:V1:ANTARDASHA:SATURN:2025-01-01T00:00:00.000Z:2027-01-01T00:00:00.000Z' as NonNullable<CareerDashaCanonicalPeriod['periodId']>;
  const pdId = 'DASHA:V1:PRATYANTARDASHA:MARS:2026-01-01T00:00:00.000Z:2026-03-01T00:00:00.000Z' as NonNullable<CareerDashaCanonicalPeriod['periodId']>;
  const otherPdId = 'DASHA:V1:PRATYANTARDASHA:MARS:2026-06-01T00:00:00.000Z:2026-08-01T00:00:00.000Z' as NonNullable<CareerDashaCanonicalPeriod['periodId']>;
  const makePeriod = (level: 'MD' | 'AD' | 'PD'): CareerDashaCanonicalPeriod => ({
    level,
    assessment: assessCareerDashaPeriod({ level }),
    planet: level === 'MD' ? Planet.JUPITER : level === 'AD' ? Planet.SATURN : Planet.MARS,
    periodId: level === 'MD' ? mdId : level === 'AD' ? adId : pdId,
    ...(level === 'AD' ? { parentPeriodId: mdId } : level === 'PD' ? { parentPeriodId: adId } : {}),
    role: level === 'MD' ? 'PRIMARY_DRIVER' : level === 'AD' ? 'MODIFIER' : 'REFINEMENT',
    start: level === 'MD' ? '2020-01-01T00:00:00.000Z' : level === 'AD' ? '2025-01-01T00:00:00.000Z' : '2026-01-01T00:00:00.000Z',
    end: level === 'MD' ? '2036-01-01T00:00:00.000Z' : level === 'AD' ? '2027-01-01T00:00:00.000Z' : '2026-03-01T00:00:00.000Z',
    effect: 'ACTIVATES',
    direction: 'SUPPORT',
    strength: 'STRONG',
    semanticStatus: 'SUPPORTIVE',
    statement: 'Canonical period diagnostic',
    expressionEvidenceCount: 1,
    expressionAnalysisStatus: 'PARTIAL',
    conditionAssessment: 'PARTIAL',
    diagnostics: ['C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT']
  });
  const md = makePeriod('MD');
  const ad = makePeriod('AD');
  const pd: CareerDashaCanonicalPeriod = {
    ...makePeriod('PD'), effect: 'PARTIALLY_ACTIVATES', direction: 'MIXED', semanticStatus: 'MIXED'
  };
  const mdEvidence = makeC9MapperFixtureRecord(md);
  const pdEvidence = makeC9MapperFixtureRecord(pd);
  const canonical: CareerDashaCanonicalAnalysis = {
    md, ad, pd,
    evidence: [mdEvidence, pdEvidence],
    overallEffect: null, semanticStatus: 'UNAVAILABLE', overallDirection: 'UNAVAILABLE',
    overallStrength: 'UNDETERMINED', resolutionStatus: 'NOT_ASSESSED', dominantLevel: 'NONE',
    rootEvidenceIds: [], diagnosticCodes: ['unresolved-hierarchy'], statement: 'Unresolved hierarchy'
  };
  const ledger = mapC9FixtureEvidence(canonical).evidence;
  const mdLedger = ledger.filter(row => row.timing?.level === 'MD');
  const pdLedger = ledger.filter(row => row.timing?.level === 'PD');
  const ids = (rows: readonly DomainEvidence[]) => rows.map(row => row.id).sort((a, b) => a.localeCompare(b));

  it('copies independent period dimensions, keeps null hierarchy and exact identities, and never uses scope or C11 to calculate', () => {
    const finalSynthesis = { dashaEffect: 'ACTIVATES' } as import('../career/careerFinalSynthesis/careerFinalSynthesisTypes').CareerFinalSynthesisResult;
    const input = { canonical, finalSynthesis, evidence: ledger, asOf: '2026-02-01T00:00:00.000Z' };
    const before = JSON.stringify(input);
    const current = projectCareerDashaProduct({ ...input, scope: 'CURRENT' });
    const selected = projectCareerDashaProduct({ ...input, scope: 'SELECTED' });
    expect(current.canonical).toBe(canonical);
    expect(current.finalSynthesis).toBe(finalSynthesis);
    expect(current.canonical.overallEffect).toBeNull();
    expect(selected.timing).toEqual(current.timing);
    const { scope: currentScope, ...currentFields } = current;
    const { scope: selectedScope, ...selectedFields } = selected;
    expect(currentScope).toBe('CURRENT');
    expect(selectedScope).toBe('SELECTED');
    expect(selectedFields).toEqual(currentFields);
    expect(selected.canonical).toBe(current.canonical);
    expect(current.timing.mahadasha).toMatchObject({
      period: md.level, periodId: md.periodId, planet: md.planet,
      start: md.start, end: md.end, effect: md.effect, direction: md.direction,
      strength: md.strength, role: md.role, semanticStatus: md.semanticStatus,
      assessment: md.assessment, expressionEvidenceCount: md.expressionEvidenceCount,
      diagnostics: md.diagnostics, canonicalEvidenceIds: [mdEvidence.id], evidenceIds: ids(mdLedger)
    });
    expect(current.timing.pratyantardasha).toMatchObject({
      periodId: pdId, parentPeriodId: adId, canonicalEvidenceIds: [pdEvidence.id],
      evidenceIds: ids(pdLedger), traceability: 'RESOLVED'
    });
    expect(current.timing.antardasha?.evidenceIds).toEqual([]);
    expect(current.timing.antardasha?.traceability).toBe('DEGRADED');
    expect(deriveCareerTimingEffect(current.timing)).toBe('UNAVAILABLE');
    expect(deriveCareerTimingEffect({ status: 'AVAILABLE', mahadasha: current.timing.mahadasha })).toBe('UNAVAILABLE');
    expect(deriveCareerTimingEffect({ ...current.timing, canonicalOverallDirection: 'MIXED' })).toBe('MIXED');
    expect(JSON.stringify(input)).toBe(before);
  });

  it('does not attach same-planet other-period or unowned ledger evidence', () => {
    const other = makeC9MapperFixtureRecord({ ...pd, periodId: otherPdId, start: '2026-06-01T00:00:00.000Z', end: '2026-08-01T00:00:00.000Z' });
    const otherLedger = mapC9FixtureEvidence({ ...canonical, evidence: [other] }).evidence;
    const unowned = makeC9MapperFixtureRecord({ ...ad, planet: Planet.VENUS });
    const unownedLedger = mapC9FixtureEvidence({ ...canonical, evidence: [unowned] }).evidence;
    const projection = projectCareerDashaProduct({
      scope: 'CURRENT',
      canonical: { ...canonical, evidence: [...canonical.evidence, other] },
      evidence: [...ledger, ...otherLedger, ...unownedLedger]
    });
    expect(projection.timing.pratyantardasha?.evidenceIds).toEqual(ids(pdLedger));
    expect(projection.timing.pratyantardasha?.traceability).toBe('DEGRADED');
  });

  it('quarantines duplicate and mismatched occurrences without altering the verdict', () => {
    const projection = projectCareerDashaProduct({
      scope: 'SELECTED', canonical,
      evidence: [...mdLedger, ...mdLedger, { ...pdLedger[0], timing: { period: 'AD', level: 'AD', planet: Planet.SATURN } }, pdLedger[1]]
    });
    expect(projection.timing.mahadasha?.evidenceIds).toEqual([]);
    expect(projection.timing.mahadasha?.traceability).toBe('DEGRADED');
    expect(projection.timing.pratyantardasha?.evidenceIds).toEqual([]); // Incomplete MIXED pairs are quarantined atomically.
    expect(projection.timing.pratyantardasha?.effect).toBe(pd.effect);
    expect(projection.timing.pratyantardasha?.traceability).toBe('DEGRADED');
  });

  it('rejects duplicate C9 identities and false mapper references while retaining diagnostic coverage', () => {
    const bad = { ...mdEvidence, id: 'C9-other-owner' };
    const view = projectCareerDashaProduct({
      scope: 'CURRENT',
      canonical: { ...canonical, evidence: [...canonical.evidence, bad] },
      evidence: ledger
    });
    expect(view.timing.mahadasha?.canonicalEvidenceIds).toEqual([]);
    expect(view.timing.mahadasha?.evidenceIds).toEqual([]);
    expect(view.timing.mahadasha?.traceability).toBe('DEGRADED');
    expect(view.timing.mahadasha?.diagnostics).toEqual(md.diagnostics);
    expect(view.timing.mahadasha?.assessment).toBe(md.assessment);
    expect(view.timing.pratyantardasha?.evidenceIds).toEqual(ids(pdLedger));

    const invalidLedger = projectCareerDashaProduct({
      scope: 'CURRENT', canonical,
      evidence: [{ ...mdLedger[0], id: 'unrelated-actual-occurrence' }, ...pdLedger]
    });
    expect(invalidLedger.timing.mahadasha?.evidenceIds).toEqual([]);
    expect(invalidLedger.timing.mahadasha?.canonicalEvidenceIds).toEqual([mdEvidence.id]);
  });


  it.each([
    ['SUPPORT', 'ACTIVATES', ['SUPPORTING']],
    ['CHALLENGE', 'CHALLENGES', ['CHALLENGING']],
    ['NEUTRAL', 'DOES_NOT_ACTIVATE', ['NEUTRAL']],
    ['MIXED', 'PARTIALLY_ACTIVATES', ['CHALLENGING', 'SUPPORTING']]
  ] as const)('accepts precisely the real mapper output for %s', (direction, effect, polarities) => {
    const period = { ...md, direction, effect };
    const record = makeC9MapperFixtureRecord(period);
    const analysis = { ...canonical, md: period, evidence: [record] };
    const emitted = mapC9FixtureEvidence(analysis);
    expect(emitted.contradictoryEvidence).toEqual([]);
    expect(emitted.evidence.map(row => row.polarity).sort()).toEqual([...polarities].sort());
    expect(emitted.evidence.every(row => row.identityKey === record.identityKey)).toBe(true);
    const result = projectCareerDashaProduct({ scope: 'CURRENT', canonical: analysis, evidence: emitted.evidence });
    expect(result.timing.mahadasha?.evidenceIds).toEqual(ids(emitted.evidence));
    expect(result.timing.mahadasha?.traceability).toBe('RESOLVED');
    expect(result.timing.mahadasha?.direction).toBe(direction);
  });

  it.each(['', ' ', UNRESOLVED_IDENTITY_SENTINEL, 'wrong-occurrence', undefined])(
    'rejects missing/malformed occurrence ID %s without filling it',
    id => {
      const result = projectCareerDashaProduct({
        scope: 'CURRENT', canonical,
        // Corrupt the actual mapper output at the adapter boundary.
        evidence: [{ ...mdLedger[0], id: id as string }, ...pdLedger]
      });
      expect(result.timing.mahadasha?.evidenceIds).toEqual([]);
      expect(result.timing.mahadasha?.traceability).toBe('DEGRADED');
      expect(result.timing.mahadasha?.effect).toBe(md.effect);
      expect(result.timing.pratyantardasha?.evidenceIds).toEqual(ids(pdLedger));
    }
  );

  it.each(['SUPPORTING', 'CHALLENGING'] as const)('quarantines an incomplete MIXED pair with only %s', polarity => {
    const result = projectCareerDashaProduct({
      scope: 'SELECTED', canonical, evidence: [...mdLedger, ...pdLedger.filter(row => row.polarity === polarity)]
    });
    expect(result.timing.pratyantardasha?.evidenceIds).toEqual([]);
    expect(result.timing.pratyantardasha?.traceability).toBe('DEGRADED');
    expect(result.timing.pratyantardasha?.direction).toBe('MIXED');
    expect(result.timing.mahadasha?.evidenceIds).toEqual(ids(mdLedger));
  });

  it('rejects a duplicate emitted ID across records and both owners of a canonical occurrence collision', () => {
    const adRecord = makeC9MapperFixtureRecord(ad);
    const analysis = { ...canonical, evidence: [...canonical.evidence, adRecord] };
    const actualLedger = mapC9FixtureEvidence(analysis).evidence;
    const duplicate = actualLedger.map(row =>
      row.identityKey === adRecord.identityKey ? { ...row, id: mdLedger[0].id } : row
    );
    const result = projectCareerDashaProduct({ scope: 'CURRENT', canonical: analysis, evidence: duplicate });
    expect(result.timing.mahadasha?.evidenceIds).toEqual([]);
    expect(result.timing.antardasha?.evidenceIds).toEqual([]);
    expect(result.timing.mahadasha?.traceability).toBe('DEGRADED');
    expect(result.timing.antardasha?.traceability).toBe('DEGRADED');
    expect(result.timing.pratyantardasha?.evidenceIds).toEqual(ids(pdLedger));

    const duplicateCanonical = projectCareerDashaProduct({
      scope: 'CURRENT', canonical: { ...analysis, evidence: [...canonical.evidence, { ...adRecord, id: mdEvidence.id }] },
      evidence: actualLedger
    });
    expect(duplicateCanonical.timing.mahadasha?.canonicalEvidenceIds).toEqual([]);
    expect(duplicateCanonical.timing.antardasha?.canonicalEvidenceIds).toEqual([]);
    expect(duplicateCanonical.timing.mahadasha?.evidenceIds).toEqual([]);
    expect(duplicateCanonical.timing.antardasha?.evidenceIds).toEqual([]);

    // A malformed C9 assembly claims one MIXED child ID as its ordinary
    // AD ID. Even with only one matching ledger row, neither claim wins.
    const conflicting = { ...adRecord, id: pdLedger[0].id };
    const collidingAnalysis = { ...canonical, evidence: [...canonical.evidence, conflicting] };
    const collision = projectCareerDashaProduct({ scope: 'CURRENT', canonical: collidingAnalysis, evidence: ledger });
    expect(collision.timing.antardasha?.evidenceIds).toEqual([]);
    expect(collision.timing.pratyantardasha?.evidenceIds).toEqual([]);
    expect(collision.timing.antardasha?.traceability).toBe('DEGRADED');
    expect(collision.timing.pratyantardasha?.traceability).toBe('DEGRADED');
    expect(collision.timing.mahadasha?.evidenceIds).toEqual(ids(mdLedger));
    // The actual canonical mapper also rejects the malformed graph.
    expect(() => mapC9FixtureEvidence(collidingAnalysis)).toThrow();
  });

  it('does not attach a real emitted foreign-period occurrence to a same-planet PD', () => {
    const otherPeriod = { ...pd, periodId: otherPdId, start: '2026-06-01T00:00:00.000Z', end: '2026-08-01T00:00:00.000Z' };
    const other = makeC9MapperFixtureRecord(otherPeriod);
    const foreign = mapC9FixtureEvidence({ ...canonical, pd: otherPeriod, evidence: [other] }).evidence;
    const result = projectCareerDashaProduct({ scope: 'SELECTED', canonical, evidence: [...mdLedger, ...foreign] });
    expect(result.timing.pratyantardasha?.evidenceIds).toEqual([]);
    expect(result.timing.pratyantardasha?.traceability).toBe('DEGRADED');
    expect(result.timing.pratyantardasha?.periodId).toBe(pdId);
  });

  const { periodId: _id, parentPeriodId: _parent, planet: _planet, start: _start, end: _end, ...missingSlot } = pd;
  const missingPd: CareerDashaCanonicalPeriod = {
    ...missingSlot,
    effect: 'INSUFFICIENT_DATA', direction: 'UNAVAILABLE', strength: 'UNDETERMINED',
    semanticStatus: 'UNAVAILABLE',
    assessment: assessCareerDashaPeriod({ level: 'PD' }),
    conditionAssessment: 'UNAVAILABLE', expressionAnalysisStatus: 'UNAVAILABLE',
    reason: { code: 'PERIOD_UNAVAILABLE' },
    diagnostics: ['C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE', 'C9_SEMANTIC_REQUIRED_ANALYSIS_UNAVAILABLE']
  };

  it('omits a genuinely missing PD node in both scopes and preserves its source diagnostics separately', () => {
    const analysis = { ...canonical, pd: missingPd, evidence: [mdEvidence] };
    const input = { canonical: analysis, evidence: mdLedger };
    const selected = projectCareerDashaProduct({ scope: 'SELECTED', ...input });
    const current = projectCareerDashaProduct({ scope: 'CURRENT', ...input });
    const baseline = projectCareerDashaProduct({ scope: 'CURRENT', canonical, evidence: ledger });
    expect(selected.timing).not.toHaveProperty('pratyantardasha');
    expect(selected.timing.missingPratyantardasha).toEqual({
      semanticStatus: missingPd.semanticStatus, assessment: missingPd.assessment,
      diagnostics: missingPd.diagnostics, reason: missingPd.reason
    });
    expect(selected.timing.missingPratyantardasha).not.toHaveProperty('planet');
    expect(selected.timing.missingPratyantardasha).not.toHaveProperty('periodId');
    expect(selected.timing.missingPratyantardasha).not.toHaveProperty('parentPeriodId');
    expect(selected.timing.missingPratyantardasha).not.toHaveProperty('start');
    expect(selected.timing.missingPratyantardasha).not.toHaveProperty('end');
    expect(selected.canonical.pd).toBe(missingPd);
    expect(selected.timing.mahadasha).toEqual(baseline.timing.mahadasha);
    expect(selected.timing.antardasha).toEqual(baseline.timing.antardasha);
    expect(selected.timing).toEqual(current.timing);
    const invalid = projectCareerDashaProduct({
      ...input, scope: 'SELECTED',
      canonical: { ...analysis, pd: { ...missingPd, diagnostics: ['C9_TEMPORAL_PERIOD_INVALID'] } }
    });
    expect(invalid.timing.pratyantardasha?.diagnostics).toEqual(['C9_TEMPORAL_PERIOD_INVALID']);
    expect(invalid.timing.missingPratyantardasha).toBeUndefined();
  });

  it('keeps seven assessment and data states independently readable', () => {
    const full = { ...ad.assessment, completeness: 'FULL' as const,
      sourceCoverage: { relevance: 'FULL' as const, condition: 'FULL' as const, expression: 'FULL' as const, linkage: 'FULL' as const } };
    const project = (analysis: CareerDashaCanonicalAnalysis) =>
      projectCareerDashaProduct({ scope: 'CURRENT', canonical: analysis, evidence: mapC9FixtureEvidence(analysis).evidence });
    // A present but unassessed planet is not an assessed empty result.
    const unassessed = project({ ...canonical, evidence: [mdEvidence], ad: {
      ...ad, effect: 'UNKNOWN', direction: 'UNAVAILABLE', strength: 'UNDETERMINED',
      semanticStatus: 'PARTIAL', assessment: assessCareerDashaPeriod({ level: 'AD', conditionAssessment: 'FULL' })
    } });
    expect(unassessed.timing.antardasha).toMatchObject({ planet: ad.planet, effect: 'UNKNOWN', semanticStatus: 'PARTIAL', assessment: { completeness: 'PARTIAL' } });
    const empty = project({ ...canonical, evidence: [mdEvidence], ad: {
      ...ad, effect: 'DOES_NOT_ACTIVATE', direction: 'NEUTRAL', semanticStatus: 'NEUTRAL', assessment: full
    } });
    expect(empty.timing.antardasha).toMatchObject({ effect: 'DOES_NOT_ACTIVATE', semanticStatus: 'NEUTRAL', assessment: { completeness: 'FULL' }, evidenceIds: [] });
    const unavailable = project({ ...canonical, evidence: [mdEvidence], ad: {
      ...ad, effect: 'INSUFFICIENT_DATA', direction: 'UNAVAILABLE', strength: 'UNDETERMINED', semanticStatus: 'UNAVAILABLE',
      assessment: assessCareerDashaPeriod({ level: 'AD' })
    } });
    expect(unavailable.timing.antardasha).toMatchObject({ planet: ad.planet, semanticStatus: 'UNAVAILABLE', assessment: { completeness: 'UNAVAILABLE' } });
    const missing = project({ ...canonical, pd: missingPd, evidence: [mdEvidence] });
    expect(missing.timing.pratyantardasha).toBeUndefined();
    expect(missing.timing.missingPratyantardasha?.assessment.completeness).toBe('UNAVAILABLE');
    const partial = project(canonical);
    // Available per-level evidence does not resolve the canonical hierarchy.
    expect(partial.timing).toMatchObject({ canonicalOverallEffect: null, canonicalSemanticStatus: 'UNAVAILABLE', canonicalResolutionStatus: 'NOT_ASSESSED' });
    expect(partial.timing.mahadasha?.effect).toBe('ACTIVATES');
    const partialCoverage = project({ ...canonical, overallEffect: 'PARTIALLY_ACTIVATES', overallDirection: 'MIXED', semanticStatus: 'PARTIAL', resolutionStatus: 'RESOLVED' });
    expect(partialCoverage.timing).toMatchObject({ canonicalResolutionStatus: 'RESOLVED', canonicalSemanticStatus: 'PARTIAL' });
    const resolved = project({ ...canonical, overallEffect: 'PARTIALLY_ACTIVATES', overallDirection: 'MIXED', semanticStatus: 'MIXED', resolutionStatus: 'RESOLVED', dominantLevel: 'MD' });
    expect(resolved.timing).toMatchObject({ canonicalOverallEffect: 'PARTIALLY_ACTIVATES', canonicalResolutionStatus: 'RESOLVED', canonicalOverallDirection: 'MIXED' });
    const absent = buildNormalizedCareerTiming(createDomainInterpretation({
      domain: 'CAREER', natalPromise: createNatalPromise({ strength: 'UNDETERMINED' }),
      conclusion: createDomainConclusion({ statement: 'Historical snapshot' }),
      evidence: [], conclusionData: {}
    }));
    expect(absent?.status).toBe('UNAVAILABLE');
    expect(absent?.canonicalResolutionStatus).toBeUndefined();
    expect(absent?.canonicalSemanticStatus).toBeUndefined();
    expect(absent?.mahadasha).toBeUndefined();
    expect(deriveCareerTimingEffect(absent)).toBe('UNAVAILABLE');
    // The historical overall availability is intentionally coarse; these
    // records remain distinct through their original semantic/coverage fields.
    for (const view of [unassessed, empty, unavailable, missing, partial, resolved]) {
      expect(view.timing.status).toBe('AVAILABLE');
    }
  });

  it('does not synthesize a neutral direction from pre-E-04B serialized timing DTOs', () => {
    const historical: CareerTimingProduct = JSON.parse(JSON.stringify({
      status: 'AVAILABLE',
      mahadasha: { period: 'MD', planet: Planet.JUPITER, effect: 'ACTIVATES', evidenceIds: [] },
      antardasha: { period: 'AD', planet: Planet.SATURN, effect: 'DOES_NOT_ACTIVATE', evidenceIds: [] }
    }));
    expect(historical).not.toHaveProperty('canonicalOverallDirection');
    expect(deriveCareerTimingEffect(historical)).toBe('UNAVAILABLE');
    expect(deriveCareerTimingEffect(historical)).not.toBe('NEUTRAL');
    expect(deriveCareerTimingEffect({ ...historical, canonicalOverallDirection: 'NEUTRAL' })).toBe('NEUTRAL');
  });
});
