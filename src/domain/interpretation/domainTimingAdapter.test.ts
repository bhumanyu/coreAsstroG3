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
  const makeEvidence = (period: CareerDashaCanonicalPeriod, id: string, direction: CareerDashaCanonicalEvidence['direction'] = 'SUPPORT'): CareerDashaCanonicalEvidence => ({
    id,
    identityKey: `semantic:${id}`,
    periodIdentityScope: 'CANONICAL',
    level: period.level,
    periodId: period.periodId,
    ...(period.parentPeriodId !== undefined ? { parentPeriodId: period.parentPeriodId } : {}),
    planet: period.planet,
    role: period.role,
    effect: period.effect,
    direction,
    strength: period.strength,
    statement: period.statement,
    sourceIds: ['actual-upstream-occurrence'],
    provenance: { source: 'C9_DASHA', activationLevel: period.level, ruleIds: ['approved-existing-rule'], natalRootIds: [] }
  });
  const makeOccurrence = (record: CareerDashaCanonicalEvidence, id = record.id, polarity: DomainEvidence['polarity'] = 'SUPPORTING'): DomainEvidence =>
    createDomainEvidence({
      id, identityKey: record.identityKey, domain: 'CAREER', sourceType: 'PLANET',
      source: 'DASHA', phase: 'DASHA_ACTIVATION', role: 'TIMING',
      polarity, strength: 'STRONG', statement: record.statement,
      timing: { period: record.level, level: record.level, planet: record.planet }
    });
  const md = makePeriod('MD');
  const ad = makePeriod('AD');
  const pd: CareerDashaCanonicalPeriod = {
    ...makePeriod('PD'), effect: 'PARTIALLY_ACTIVATES', direction: 'MIXED', semanticStatus: 'MIXED'
  };
  const mdEvidence = makeEvidence(md, 'C9-md');
  const pdEvidence = makeEvidence(pd, 'C9-pd', 'MIXED');
  const canonical: CareerDashaCanonicalAnalysis = {
    md, ad, pd,
    evidence: [mdEvidence, pdEvidence],
    overallEffect: null, semanticStatus: 'PARTIAL', overallDirection: 'UNAVAILABLE',
    overallStrength: 'UNDETERMINED', resolutionStatus: 'NOT_ASSESSED', dominantLevel: 'NONE',
    rootEvidenceIds: [], diagnosticCodes: ['unresolved-hierarchy'], statement: 'Unresolved hierarchy'
  };
  const ledger = [
    makeOccurrence(mdEvidence),
    makeOccurrence(pdEvidence, 'C9-pd:SUPPORTING'),
    makeOccurrence(pdEvidence, 'C9-pd:CHALLENGING', 'CHALLENGING')
  ];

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
    expect(current.timing.mahadasha).toMatchObject({
      period: md.level, periodId: md.periodId, planet: md.planet,
      start: md.start, end: md.end, effect: md.effect, direction: md.direction,
      strength: md.strength, role: md.role, semanticStatus: md.semanticStatus,
      assessment: md.assessment, expressionEvidenceCount: md.expressionEvidenceCount,
      diagnostics: md.diagnostics, canonicalEvidenceIds: ['C9-md'], evidenceIds: ['C9-md']
    });
    expect(current.timing.pratyantardasha).toMatchObject({
      periodId: pdId, parentPeriodId: adId, canonicalEvidenceIds: ['C9-pd'],
      evidenceIds: ['C9-pd:CHALLENGING', 'C9-pd:SUPPORTING'], traceability: 'RESOLVED'
    });
    expect(current.timing.antardasha?.evidenceIds).toEqual([]);
    expect(current.timing.antardasha?.traceability).toBe('DEGRADED');
    expect(deriveCareerTimingEffect(current.timing)).toBe('UNAVAILABLE');
    expect(deriveCareerTimingEffect({ status: 'AVAILABLE', mahadasha: current.timing.mahadasha })).toBe('UNAVAILABLE');
    expect(deriveCareerTimingEffect({ ...current.timing, canonicalOverallDirection: 'MIXED' })).toBe('MIXED');
    expect(JSON.stringify(input)).toBe(before);
  });

  it('does not attach same-planet other-period or unowned ledger evidence', () => {
    const other = makeEvidence({ ...pd, periodId: otherPdId }, 'C9-other-pd');
    const unowned = makeEvidence(pd, 'unowned');
    const projection = projectCareerDashaProduct({
      scope: 'CURRENT',
      canonical: { ...canonical, evidence: [...canonical.evidence, other] },
      evidence: [...ledger, makeOccurrence(other), makeOccurrence(unowned)]
    });
    expect(projection.timing.pratyantardasha?.evidenceIds).toEqual(['C9-pd:CHALLENGING', 'C9-pd:SUPPORTING']);
    expect(projection.timing.pratyantardasha?.traceability).toBe('DEGRADED');
  });

  it('quarantines duplicate and mismatched occurrences without altering the verdict', () => {
    const projection = projectCareerDashaProduct({
      scope: 'SELECTED', canonical,
      evidence: [ledger[0], ledger[0], { ...ledger[1], timing: { period: 'AD', level: 'AD', planet: Planet.SATURN } }, ledger[2]]
    });
    expect(projection.timing.mahadasha?.evidenceIds).toEqual([]);
    expect(projection.timing.mahadasha?.traceability).toBe('DEGRADED');
    expect(projection.timing.pratyantardasha?.evidenceIds).toEqual(['C9-pd:CHALLENGING']);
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
    expect(view.timing.pratyantardasha?.evidenceIds).toEqual(['C9-pd:CHALLENGING', 'C9-pd:SUPPORTING']);

    const invalidLedger = projectCareerDashaProduct({
      scope: 'CURRENT', canonical,
      evidence: [{ ...ledger[0], id: 'unrelated-actual-occurrence' }, ...ledger.slice(1)]
    });
    expect(invalidLedger.timing.mahadasha?.evidenceIds).toEqual([]);
    expect(invalidLedger.timing.mahadasha?.canonicalEvidenceIds).toEqual(['C9-md']);
  });

  it('preserves an absent PD and unavailable/undetermined values without synthesizing identities', () => {
    const { periodId: _id, parentPeriodId: _parent, planet: _planet, start: _start, end: _end, ...missing } = pd;
    const projection = projectCareerDashaProduct({
      scope: 'CURRENT',
      canonical: {
        ...canonical, evidence: [mdEvidence],
        pd: { ...missing, effect: 'INSUFFICIENT_DATA', direction: 'UNAVAILABLE', strength: 'UNDETERMINED', semanticStatus: 'UNAVAILABLE' }
      },
      evidence: ledger
    });
    expect(projection.timing.pratyantardasha).toMatchObject({
      effect: 'INSUFFICIENT_DATA', direction: 'UNAVAILABLE', strength: 'UNDETERMINED',
      semanticStatus: 'UNAVAILABLE', evidenceIds: [], canonicalEvidenceIds: []
    });
    expect(projection.timing.pratyantardasha?.planet).toBeUndefined();
    expect(projection.timing.pratyantardasha).not.toHaveProperty('periodId');
    expect(projection.timing.pratyantardasha).not.toHaveProperty('parentPeriodId');
    expect(projection.timing.pratyantardasha).not.toHaveProperty('start');
    expect(projection.timing.pratyantardasha).not.toHaveProperty('end');
  });
});
