import { describe, it, expect } from 'vitest';
import { Planet } from '../../../types';
import { synthesizeCareerFinal } from './careerFinalSynthesis';
import type {
  CareerFinalSynthesisInput,
  CareerWealthFinalSynthesis
} from './careerWealthFinalSynthesisTypes';
import type { CareerDashaSynthesis } from '../../career/careerDasha/careerDashaSynthesisTypes';
import type { CareerTimingSynthesis } from '../../timing/careerWealthTiming/careerWealthTimingTypes';
import type { CareerManifestationSynthesis } from '../../career/manifestation/careerManifestationSynthesisTypes';
import { createDomainEvidence } from '../../interpretation/DomainEvidence';
import { createMockCareerDashaSynthesis } from '../../timing/careerWealthTiming/__testUtils__/mockDasha';

describe('synthesizeCareerFinal (CW-05)', () => {
  it('enforces natal ceiling: weak natal cannot be elevated to strong despite supportive dasha and timing', () => {
    const mockDasha: CareerDashaSynthesis = createMockCareerDashaSynthesis({
      combinedEffect: 'SUPPORTS',
      combinedConfidence: 'HIGH',
      combinedScore: 2.0,
      mdPlanet: Planet.JUPITER,
      adPlanet: Planet.SUN,
      pdPlanet: Planet.MARS,
      factors: [
        {
          id: 'D-1',
          planet: Planet.JUPITER,
          period: 'MD',
          category: 'FUNCTIONAL_ROLE',
          direction: 'SUPPORT',
          weight: 2.0,
          statement: 'Jupiter supports career',
          evidenceIds: ['E-JUP']
        }
      ]
    });

    const mockTiming: CareerTimingSynthesis = {
      natalPromise: 'STRONG',
      dashaEffect: 'SUPPORTS',
      transitEffect: 'SUPPORTS',
      overallEffect: 'ACTIVATES',
      confidence: 0.85,
      factors: [
        {
          id: 'T-1',
          planet: Planet.JUPITER,
          category: 'CAREER_HOUSE_TRANSIT',
          direction: 'SUPPORT',
          weight: 1.5,
          statement: 'Jupiter transits 10th house',
          natalEvidenceIds: ['E-10H']
        }
      ],
      summary: 'Transits support career'
    };

    const mockManifestations: CareerManifestationSynthesis[] = [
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
            id: 'M-1',
            mode: 'LEADERSHIP',
            direction: 'SUPPORT',
            weight: 2.5,
            source: 'NATAL',
            statement: 'Leadership supported',
            evidenceIds: ['E-LEAD']
          }
        ],
        summary: 'Strong leadership manifestation'
      }
    ];

    const input: CareerFinalSynthesisInput = {
      natalPromise: 'WEAK',
      dashaSynthesis: mockDasha,
      timingSynthesis: mockTiming,
      manifestationSynthesis: mockManifestations,
      d10Relationship: 'CONFIRMS'
    };

    const result: CareerWealthFinalSynthesis = synthesizeCareerFinal(input);

    expect(result.domain).toBe('CAREER');
    expect(result.reasoningVersion).toBe('CW-05');
    // Guardrail: Weak natal ceiling caps final status at CHALLENGED
    expect(result.status).toBe('CHALLENGED');
    expect(result.primaryPromise).toBe('WEAK');
    expect(result.dashaEffect).toBe('SUPPORTS');
    expect(result.timingEffect).toBe('ACTIVATES');
    expect(result.divisionalEffect).toBe('CONFIRMS');
    expect(result.ruleIds).toContain('CW-05-CAREER-SYNTHESIS');
    expect(result.ruleIds).toContain('D-1');
    expect(result.ruleIds).toContain('T-1');
    expect(result.ruleIds).toContain('M-1');
    expect(result.evidenceIds).toContain('E-JUP');
    expect(result.evidenceIds).toContain('E-10H');
    expect(result.evidenceIds).toContain('E-LEAD');
  });

  it('produces VERY_STRONG / STRONG when natal promise is strong and secondary layers align', () => {
    const mockDasha: CareerDashaSynthesis = createMockCareerDashaSynthesis({
      combinedEffect: 'SUPPORTS',
      combinedConfidence: 'HIGH',
      combinedScore: 2.0,
      mdPlanet: Planet.JUPITER,
      adPlanet: Planet.SUN,
      pdPlanet: Planet.MARS,
      factors: [
        {
          id: 'D-1',
          planet: Planet.JUPITER,
          period: 'MD',
          category: 'FUNCTIONAL_ROLE',
          direction: 'SUPPORT',
          weight: 2.0,
          statement: 'Jupiter functional role',
          evidenceIds: ['E-JUP-1']
        }
      ]
    });

    const mockTiming: CareerTimingSynthesis = {
      natalPromise: 'STRONG',
      dashaEffect: 'SUPPORTS',
      transitEffect: 'SUPPORTS',
      overallEffect: 'ACTIVATES',
      confidence: 0.9,
      factors: [
        {
          id: 'T-1',
          planet: Planet.SATURN,
          category: 'CAREER_HOUSE_TRANSIT',
          direction: 'SUPPORT',
          weight: 1.5,
          statement: 'Saturn 10H transit',
          natalEvidenceIds: ['E-SAT-1']
        }
      ],
      summary: 'Timing activates'
    };

    const mockManifestations: CareerManifestationSynthesis[] = [
      {
        reasoningVersion: 'CW-04',
        mode: 'MANAGEMENT',
        status: 'STRONGLY_SUPPORTED',
        confidence: 'HIGH',
        natalSupport: 'SUPPORT',
        dashaSupport: 'SUPPORT',
        transitSupport: 'NEUTRAL',
        d10Support: 'SUPPORT',
        factors: [],
        summary: 'Management supported'
      },
      {
        reasoningVersion: 'CW-04',
        mode: 'LEADERSHIP',
        status: 'STRONGLY_SUPPORTED',
        confidence: 'HIGH',
        natalSupport: 'SUPPORT',
        dashaSupport: 'SUPPORT',
        transitSupport: 'NEUTRAL',
        d10Support: 'SUPPORT',
        factors: [],
        summary: 'Leadership supported'
      }
    ];

    const input: CareerFinalSynthesisInput = {
      natalPromise: 'VERY_STRONG',
      natalEvidenceIds: ['NATAL-1', 'NATAL-2'],
      dashaSynthesis: mockDasha,
      timingSynthesis: mockTiming,
      manifestationSynthesis: mockManifestations,
      d10Synthesis: [
        createDomainEvidence({
          id: 'D10-1',
          ruleId: 'D10-R-1',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          statement: 'D10 confirms dignity',
          priority: 1
        })
      ],
      d10Relationship: 'CONFIRMS'
    };

    const result = synthesizeCareerFinal(input);

    expect(result.status).toBe('VERY_STRONG');
    expect(result.confidence).toBe('HIGH');
    expect(result.strongestAreas).toContain('MANAGEMENT');
  });

  it('returns INSUFFICIENT_DATA when natal promise is UNDETERMINED and no manifestations exist', () => {
    const input: CareerFinalSynthesisInput = {
      natalPromise: 'UNDETERMINED',
      d10Relationship: 'UNAVAILABLE'
    };

    const result = synthesizeCareerFinal(input);

    expect(result.status).toBe('INSUFFICIENT_DATA');
    expect(result.confidence).toBe('LOW');
  });

  it('returns an immutable frozen object', () => {
    const input: CareerFinalSynthesisInput = {
      natalPromise: 'STRONG',
      d10Relationship: 'CONFIRMS'
    };

    const result = synthesizeCareerFinal(input);

    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.manifestationSummary)).toBe(true);
    expect(Object.isFrozen(result.strongestAreas)).toBe(true);
    expect(Object.isFrozen(result.keySupport)).toBe(true);
    expect(Object.isFrozen(result.ruleIds)).toBe(true);
    expect(Object.isFrozen(result.evidenceIds)).toBe(true);
  });

  describe('CW-05 Multi-Axis Semantics & Deterministic Matrices', () => {
    it('populates all orthogonal axes deterministically and maps effects correctly', () => {
      const mockDasha: CareerDashaSynthesis = createMockCareerDashaSynthesis({
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'HIGH',
        combinedScore: 2.0,
        mdPlanet: Planet.JUPITER,
        adPlanet: Planet.SUN,
        pdPlanet: Planet.MARS,
        factors: [
          {
            id: 'D-FACT-1',
            planet: Planet.JUPITER,
            period: 'MD',
            category: 'FUNCTIONAL_ROLE',
            direction: 'SUPPORT',
            weight: 2.0,
            statement: 'Jupiter functional benefic',
            evidenceIds: ['E-JUP-1']
          }
        ]
      });

      const mockTiming: CareerTimingSynthesis = {
        natalPromise: 'STRONG',
        dashaEffect: 'SUPPORTS',
        transitEffect: 'SUPPORTS',
        overallEffect: 'ACTIVATES',
        confidence: 0.9,
        factors: [
          {
            id: 'T-FACT-1',
            planet: Planet.SATURN,
            category: 'CAREER_HOUSE_TRANSIT',
            direction: 'SUPPORT',
            weight: 1.5,
            statement: 'Saturn transit 10H',
            natalEvidenceIds: ['E-SAT-1']
          }
        ],
        summary: 'Timing activates'
      };

      const mockManifestations: CareerManifestationSynthesis[] = [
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
              id: 'M-FACT-1',
              mode: 'LEADERSHIP',
              direction: 'SUPPORT',
              weight: 2.0,
              source: 'NATAL',
              statement: 'Leadership backed',
              evidenceIds: ['E-LEAD-1']
            }
          ],
          summary: 'Strong leadership'
        }
      ];

      const input: CareerFinalSynthesisInput = {
        natalPromise: 'STRONG',
        dashaSynthesis: mockDasha,
        timingSynthesis: mockTiming,
        manifestationSynthesis: mockManifestations,
        d10Synthesis: [
          createDomainEvidence({
            id: 'D10-EV-1',
            ruleId: 'D10-R-1',
            sourceType: 'VARGA',
            domain: 'CAREER',
            role: 'CONFIRMATION',
            phase: 'VARGA_CONFIRMATION',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'D10 confirms career dignity',
            priority: 1
          })
        ],
        d10Relationship: 'CONFIRMS',
        natalEvidenceIds: ['NATAL-EV-1', 'NATAL-EV-2'],
        natalRuleIds: ['NATAL-RULE-1']
      };

      const result = synthesizeCareerFinal(input);

      // Verify all 6 axes are populated
      expect(result.promiseStatus).toBe('STRONG');
      expect(result.activationStatus).toBe('SUPPORT');
      expect(result.timingStatus).toBe('SUPPORT');
      expect(result.divisionalStatus).toBe('CONFIRMS');
      expect(result.manifestationStatus).toBe('STRONG');
      expect(result.finalStatus).toBe('STRONG');

      // Verify full provenance aggregation
      expect(result.natalEvidenceIds).toEqual(['NATAL-EV-1', 'NATAL-EV-2']);
      expect(result.natalRuleIds).toEqual(['NATAL-RULE-1']);
      expect(result.dashaFactors).toHaveLength(1);
      expect(result.dashaFactors![0].id).toBe('D-FACT-1');
      expect(result.timingFactors).toHaveLength(1);
      expect(result.timingFactors![0].id).toBe('T-FACT-1');
      expect(result.manifestationFactors).toHaveLength(1);
      expect(result.manifestationFactors![0].id).toBe('M-FACT-1');
      expect(result.d10Evidence).toHaveLength(1);
      expect(result.d10Evidence![0].id).toBe('D10-EV-1');

      // Aggregate rule IDs and evidence IDs
      expect(result.evidenceIds).toContain('NATAL-EV-1');
      expect(result.evidenceIds).toContain('E-JUP-1');
      expect(result.evidenceIds).toContain('E-SAT-1');
      expect(result.evidenceIds).toContain('E-LEAD-1');
      expect(result.evidenceIds).toContain('D10-EV-1');

      expect(result.ruleIds).toContain('CW-05-CAREER-SYNTHESIS');
      expect(result.ruleIds).toContain('NATAL-RULE-1');
      expect(result.ruleIds).toContain('D-FACT-1');
      expect(result.ruleIds).toContain('T-FACT-1');
      expect(result.ruleIds).toContain('M-FACT-1');
      expect(result.ruleIds).toContain('D10-R-1');
    });

    it('enforces D10 conflict structural downgrade from VERY_STRONG/STRONG down to MODERATE', () => {
      const input: CareerFinalSynthesisInput = {
        natalPromise: 'STRONG',
        d10Relationship: 'CONFLICTS'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.divisionalStatus).toBe('CONFLICTS');
      // D10 conflict downgrades candidate status from STRONG to MODERATE
      expect(result.status).toBe('MODERATE');
      expect(result.finalStatus).toBe('MODERATE');
      expect(result.confidence).toBe('LOW');
    });

    it('enforces Dasha CHALLENGES structural downgrade', () => {
      const mockDasha: CareerDashaSynthesis = createMockCareerDashaSynthesis({
        combinedEffect: 'CHALLENGES',
        combinedConfidence: 'HIGH',
        combinedScore: -2.0,
        mdPlanet: Planet.SATURN,
        adPlanet: Planet.RAHU,
        pdPlanet: Planet.KETU
      });

      const input: CareerFinalSynthesisInput = {
        natalPromise: 'STRONG',
        dashaSynthesis: mockDasha,
        d10Relationship: 'CONFIRMS'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.activationStatus).toBe('CHALLENGE');
      // Dasha challenge downgrades status from STRONG to MODERATE
      expect(result.status).toBe('MODERATE');
      expect(result.finalStatus).toBe('MODERATE');
    });

    it('ensures transit challenge acts as timing modifier only and does not fabricate or erase promise', () => {
      const mockTiming: CareerTimingSynthesis = {
        natalPromise: 'STRONG',
        dashaEffect: 'DOES_NOT_ACTIVATE',
        transitEffect: 'CHALLENGES',
        overallEffect: 'CHALLENGES',
        confidence: 0.7,
        factors: [],
        summary: 'Transit challenge'
      };

      const input: CareerFinalSynthesisInput = {
        natalPromise: 'STRONG',
        timingSynthesis: mockTiming,
        d10Relationship: 'CONFIRMS'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.timingStatus).toBe('CHALLENGE');
      expect(result.promiseStatus).toBe('STRONG');
      // Transit challenge lowers confidence but preserves candidate status within natal ceiling
      expect(result.confidence).toBe('MEDIUM');
    });

    it('enforces natal ceiling for all status values', () => {
      const statuses: ('VERY_STRONG' | 'STRONG' | 'MODERATE' | 'WEAK' | 'UNDETERMINED')[] = [
        'VERY_STRONG',
        'STRONG',
        'MODERATE',
        'WEAK',
        'UNDETERMINED'
      ];

      for (const promise of statuses) {
        const result = synthesizeCareerFinal({
          natalPromise: promise,
          d10Relationship: 'CONFIRMS'
        });

        expect(result.promiseStatus).toBe(
          promise === 'VERY_STRONG'
            ? 'VERY_STRONG'
            : promise === 'STRONG'
            ? 'STRONG'
            : promise === 'MODERATE'
            ? 'MODERATE'
            : promise === 'WEAK'
            ? 'CHALLENGED'
            : 'INSUFFICIENT_DATA'
        );
      }
    });
  });

  describe('CW-05B Activation & Hierarchy Tests', () => {
    it('combined SUPPORTS + HIGH confidence + high combinedScore => activationStatus SUPPORT, activationConfidence HIGH, activationStrength reflects the score', () => {
      const dasha = createMockCareerDashaSynthesis({
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'HIGH',
        combinedScore: 3.5,
        mdEffect: 'SUPPORTS',
        adEffect: 'SUPPORTS',
        pdEffect: 'SUPPORTS'
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        d10Relationship: 'CONFIRMS'
      });

      expect(result.activationStatus).toBe('SUPPORT');
      expect(result.activationConfidence).toBe('HIGH');
      expect(result.activationStrength).toBe(3.5);
      expect(result.activationHierarchy).toBeDefined();
      expect(result.activationHierarchy?.md).toEqual({ effect: 'SUPPORTS', role: 'PRIMARY' });
      expect(result.activationHierarchy?.ad).toEqual({ effect: 'SUPPORTS', role: 'MODIFIER' });
      expect(result.activationHierarchy?.pd).toEqual({ effect: 'SUPPORTS', role: 'REFINEMENT' });
      expect(result.activationSummary).toBeDefined();
      expect(typeof result.activationSummary).toBe('string');
    });

    it('combined SUPPORTS + LOW confidence + low combinedScore => activationStatus SUPPORT but activationConfidence LOW', () => {
      const dasha = createMockCareerDashaSynthesis({
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'LOW',
        combinedScore: 0.5,
        mdEffect: 'SUPPORTS',
        adEffect: 'SUPPORTS',
        pdEffect: 'SUPPORTS'
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        d10Relationship: 'CONFIRMS'
      });

      expect(result.activationStatus).toBe('SUPPORT');
      expect(result.activationConfidence).toBe('LOW');
      expect(result.activationStrength).toBe(0.5);
    });

    it('MD SUPPORT + AD SUPPORT + PD CHALLENGE => carries correct hierarchy and activationSummary mentions PD qualification', () => {
      const dasha = createMockCareerDashaSynthesis({
        mdPlanet: Planet.JUPITER,
        adPlanet: Planet.SUN,
        pdPlanet: Planet.MARS,
        mdEffect: 'SUPPORTS',
        adEffect: 'SUPPORTS',
        pdEffect: 'CHALLENGES',
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'MEDIUM',
        combinedScore: 2.0
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        d10Relationship: 'CONFIRMS'
      });

      expect(result.activationHierarchy).toEqual({
        md: { effect: 'SUPPORTS', role: 'PRIMARY' },
        ad: { effect: 'SUPPORTS', role: 'MODIFIER' },
        pd: { effect: 'CHALLENGES', role: 'REFINEMENT' }
      });
      expect(result.activationSummary).toContain('MD Jupiter provides primary SUPPORT');
      expect(result.activationSummary).toContain('AD Sun reinforces support');
      expect(result.activationSummary).toContain('PD Mars introduces short-term CHALLENGE qualification');
    });

    it('MD CHALLENGE + AD SUPPORT + PD SUPPORT => carries correct hierarchy and summary', () => {
      const dasha = createMockCareerDashaSynthesis({
        mdPlanet: Planet.SATURN,
        adPlanet: Planet.JUPITER,
        pdPlanet: Planet.SUN,
        mdEffect: 'CHALLENGES',
        adEffect: 'SUPPORTS',
        pdEffect: 'SUPPORTS',
        combinedEffect: 'CHALLENGES',
        combinedConfidence: 'HIGH',
        combinedScore: -1.5
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        d10Relationship: 'CONFIRMS'
      });

      expect(result.activationHierarchy).toEqual({
        md: { effect: 'CHALLENGES', role: 'PRIMARY' },
        ad: { effect: 'SUPPORTS', role: 'MODIFIER' },
        pd: { effect: 'SUPPORTS', role: 'REFINEMENT' }
      });
      expect(result.activationSummary).toContain('MD Saturn provides primary CHALLENGE');
      expect(result.activationSummary).toContain('AD Jupiter provides modifying SUPPORT');
      expect(result.activationSummary).toContain('PD Sun provides short-term SUPPORT trigger');
    });

    it('MD SUPPORT + AD CHALLENGE + PD SUPPORT => carries correct hierarchy and summary', () => {
      const dasha = createMockCareerDashaSynthesis({
        mdPlanet: Planet.JUPITER,
        adPlanet: Planet.SATURN,
        pdPlanet: Planet.SUN,
        mdEffect: 'SUPPORTS',
        adEffect: 'CHALLENGES',
        pdEffect: 'SUPPORTS',
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'MEDIUM',
        combinedScore: 1.0
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        d10Relationship: 'CONFIRMS'
      });

      expect(result.activationHierarchy).toEqual({
        md: { effect: 'SUPPORTS', role: 'PRIMARY' },
        ad: { effect: 'CHALLENGES', role: 'MODIFIER' },
        pd: { effect: 'SUPPORTS', role: 'REFINEMENT' }
      });
      expect(result.activationSummary).toContain('MD Jupiter provides primary SUPPORT');
      expect(result.activationSummary).toContain('AD Saturn introduces modifying CHALLENGE');
      expect(result.activationSummary).toContain('PD Sun provides short-term SUPPORT trigger');
    });
  });

  describe('CW-05C Dasha Activation Guardrail Integration', () => {
    it('derives activation status, confidence, strength, and hierarchy from guardrail', () => {
      const dasha = createMockCareerDashaSynthesis({
        mdPlanet: Planet.JUPITER,
        adPlanet: Planet.SUN,
        pdPlanet: Planet.MARS,
        mdEffect: 'SUPPORTS',
        adEffect: 'SUPPORTS',
        pdEffect: 'SUPPORTS',
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'HIGH',
        combinedScore: 2.5
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        d10Relationship: 'CONFIRMS'
      });

      expect(result.activationStatus).toBe('SUPPORT');
      expect(result.activationConfidence).toBe('HIGH');
      expect(result.activationStrength).toBe(2.5);
      expect(result.dashaEffect).toBe('SUPPORTS');
      expect(result.activationHierarchy).toEqual({
        md: { effect: 'SUPPORTS', role: 'PRIMARY' },
        ad: { effect: 'SUPPORTS', role: 'MODIFIER' },
        pd: { effect: 'SUPPORTS', role: 'REFINEMENT' }
      });
      expect(result.activationSummary).toContain('MD Jupiter provides primary SUPPORT');
    });

    it('preserves genuine CHALLENGE activation and applies final-status downgrade', () => {
      const dasha = createMockCareerDashaSynthesis({
        mdPlanet: Planet.SATURN,
        adPlanet: Planet.RAHU,
        pdPlanet: Planet.MARS,
        mdEffect: 'CHALLENGES',
        adEffect: 'CHALLENGES',
        pdEffect: 'CHALLENGES',
        combinedEffect: 'CHALLENGES',
        combinedConfidence: 'HIGH',
        combinedScore: -2.0
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        d10Relationship: 'CONFIRMS'
      });

      expect(result.activationStatus).toBe('CHALLENGE');
      expect(result.dashaEffect).toBe('CHALLENGES');
      // Dasha challenge downgrades STRONG candidate to MODERATE
      expect(result.finalStatus).toBe('MODERATE');
    });

    it('critical contradiction test: recomputes CHALLENGE from canonical MD/AD/PD despite inconsistent combinedEffect SUPPORTS', () => {
      const dasha = createMockCareerDashaSynthesis({
        mdPlanet: Planet.SATURN,
        adPlanet: Planet.MARS,
        pdPlanet: Planet.RAHU,
        mdEffect: 'CHALLENGES',
        adEffect: 'CHALLENGES',
        pdEffect: 'CHALLENGES',
        combinedEffect: 'SUPPORTS' // Stale / inconsistent combined effect
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        d10Relationship: 'CONFIRMS'
      });

      // Guardrail recomputes to CHALLENGE based on canonical resolver
      expect(result.activationStatus).toBe('CHALLENGE');
      expect(result.dashaEffect).toBe('CHALLENGES');
      expect(result.activationSummary).toContain('CW-05 recomputed the activation');
      // Downgrade applies because activationStatus is genuinely CHALLENGE
      expect(result.finalStatus).toBe('MODERATE');
    });
  });

  describe('CW-05D Final Confidence Integration & Two-Axis Independence', () => {
    it('(a) STRONG natal + Dasha CHALLENGE + D10 CONFLICTS + high-quality coverage yields a qualified finalStatus with MEDIUM/HIGH confidence', () => {
      const mockDasha: CareerDashaSynthesis = createMockCareerDashaSynthesis({
        combinedEffect: 'CHALLENGES',
        combinedConfidence: 'HIGH',
        combinedScore: -2.0,
        mdPlanet: Planet.SATURN,
        adPlanet: Planet.RAHU,
        pdPlanet: Planet.KETU,
        mdEffect: 'CHALLENGES',
        adEffect: 'CHALLENGES',
        pdEffect: 'CHALLENGES',
        factors: [
          {
            id: 'D-CHALLENGE-1',
            planet: Planet.SATURN,
            period: 'MD',
            category: 'FUNCTIONAL_ROLE',
            direction: 'CHALLENGE',
            weight: 2.0,
            statement: 'Saturn functional challenge',
            evidenceIds: ['E-SAT-D']
          }
        ]
      });

      const mockTiming: CareerTimingSynthesis = {
        natalPromise: 'STRONG',
        dashaEffect: 'CHALLENGES',
        transitEffect: 'SUPPORTS',
        overallEffect: 'MODIFIES',
        confidence: 0.85,
        factors: [
          {
            id: 'T-FACT-1',
            planet: Planet.JUPITER,
            category: 'CAREER_HOUSE_TRANSIT',
            direction: 'SUPPORT',
            weight: 1.5,
            statement: 'Jupiter transit',
            natalEvidenceIds: ['E-JUP-T']
          }
        ],
        summary: 'Timing mixed'
      };

      const mockManifestations: CareerManifestationSynthesis[] = [
        {
          reasoningVersion: 'CW-04',
          mode: 'LEADERSHIP',
          status: 'STRONGLY_SUPPORTED',
          confidence: 'HIGH',
          natalSupport: 'SUPPORT',
          dashaSupport: 'CHALLENGE',
          transitSupport: 'SUPPORT',
          d10Support: 'CHALLENGE',
          factors: [],
          summary: 'Manifestation'
        }
      ];

      const input: CareerFinalSynthesisInput = {
        natalPromise: 'STRONG',
        natalEvidenceIds: ['NATAL-1', 'NATAL-2'],
        dashaSynthesis: mockDasha,
        timingSynthesis: mockTiming,
        manifestationSynthesis: mockManifestations,
        d10Synthesis: [
          createDomainEvidence({
            id: 'D10-1',
            ruleId: 'D10-R-1',
            sourceType: 'VARGA',
            domain: 'CAREER',
            role: 'CONFIRMATION',
            phase: 'VARGA_CONFIRMATION',
            polarity: 'CHALLENGING',
            strength: 'STRONG',
            statement: 'D10 conflicts',
            priority: 1
          })
        ],
        d10Relationship: 'CONFLICTS'
      };

      const result = synthesizeCareerFinal(input);

      // Both D10 conflict and Dasha challenge downgrade STRONG -> MODERATE / MIXED
      expect(result.finalStatus).toBe('MIXED');
      // Confidence is determined on its own axis (medium because of divisional contradiction)
      expect(result.confidence).toBe('MEDIUM');
      expect(result.confidenceBreakdown).toBeDefined();
      expect(result.confidenceBreakdown?.contradictionLevel).toBe('MEDIUM');
    });

    it('(b) WEAK natal + strong supportive secondaries yields CHALLENGED finalStatus with HIGH confidence', () => {
      const mockDasha: CareerDashaSynthesis = createMockCareerDashaSynthesis({
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'HIGH',
        combinedScore: 2.5,
        mdPlanet: Planet.JUPITER,
        adPlanet: Planet.SUN,
        pdPlanet: Planet.MARS,
        mdEffect: 'SUPPORTS',
        adEffect: 'SUPPORTS',
        pdEffect: 'SUPPORTS',
        factors: [
          {
            id: 'D-SUPP-1',
            planet: Planet.JUPITER,
            period: 'MD',
            category: 'FUNCTIONAL_ROLE',
            direction: 'SUPPORT',
            weight: 2.0,
            statement: 'Jupiter support',
            evidenceIds: ['E-JUP']
          }
        ]
      });

      const mockTiming: CareerTimingSynthesis = {
        natalPromise: 'WEAK',
        dashaEffect: 'SUPPORTS',
        transitEffect: 'SUPPORTS',
        overallEffect: 'ACTIVATES',
        confidence: 0.9,
        factors: [
          {
            id: 'T-1',
            planet: Planet.JUPITER,
            category: 'CAREER_HOUSE_TRANSIT',
            direction: 'SUPPORT',
            weight: 1.5,
            statement: 'Jupiter transit',
            natalEvidenceIds: ['E-10H']
          }
        ],
        summary: 'Timing activates'
      };

      const mockManifestations: CareerManifestationSynthesis[] = [
        {
          reasoningVersion: 'CW-04',
          mode: 'LEADERSHIP',
          status: 'STRONGLY_SUPPORTED',
          confidence: 'HIGH',
          natalSupport: 'SUPPORT',
          dashaSupport: 'SUPPORT',
          transitSupport: 'SUPPORT',
          d10Support: 'SUPPORT',
          factors: [],
          summary: 'Manifestation strong'
        }
      ];

      const input: CareerFinalSynthesisInput = {
        natalPromise: 'WEAK',
        natalEvidenceIds: ['NATAL-1', 'NATAL-2'],
        dashaSynthesis: mockDasha,
        timingSynthesis: mockTiming,
        manifestationSynthesis: mockManifestations,
        d10Synthesis: [
          createDomainEvidence({
            id: 'D10-1',
            ruleId: 'D10-R-1',
            sourceType: 'VARGA',
            domain: 'CAREER',
            role: 'CONFIRMATION',
            phase: 'VARGA_CONFIRMATION',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'D10 confirms',
            priority: 1
          })
        ],
        d10Relationship: 'CONFIRMS'
      };

      const result = synthesizeCareerFinal(input);

      // Weak natal ceiling forces CHALLENGED
      expect(result.finalStatus).toBe('CHALLENGED');
      // High-quality multi-source evidence ensures HIGH confidence in the conclusion
      expect(result.confidence).toBe('HIGH');
      expect(result.confidenceBreakdown?.final).toBe('HIGH');
    });

    it('(c) Dasha consistency failure caps confidence but leaves activationStatus unchanged', () => {
      const mockDasha: CareerDashaSynthesis = createMockCareerDashaSynthesis({
        combinedEffect: 'SUPPORTS', // Stale effect inconsistent with CHALLENGING sub-periods
        combinedConfidence: 'HIGH',
        combinedScore: -2.0,
        mdPlanet: Planet.SATURN,
        adPlanet: Planet.MARS,
        pdPlanet: Planet.RAHU,
        mdEffect: 'CHALLENGES',
        adEffect: 'CHALLENGES',
        pdEffect: 'CHALLENGES',
        factors: [
          {
            id: 'D-1',
            planet: Planet.SATURN,
            period: 'MD',
            category: 'FUNCTIONAL_ROLE',
            direction: 'CHALLENGE',
            weight: 2.0,
            statement: 'Saturn challenge',
            evidenceIds: ['E-SAT']
          }
        ]
      });

      const mockTiming: CareerTimingSynthesis = {
        natalPromise: 'STRONG',
        dashaEffect: 'CHALLENGES',
        transitEffect: 'SUPPORTS',
        overallEffect: 'MODIFIES',
        confidence: 0.9,
        factors: [
          {
            id: 'T-1',
            planet: Planet.JUPITER,
            category: 'CAREER_HOUSE_TRANSIT',
            direction: 'SUPPORT',
            weight: 1.5,
            statement: 'Jupiter transit',
            natalEvidenceIds: ['E-10H']
          }
        ],
        summary: 'Timing mixed'
      };

      const mockManifestations: CareerManifestationSynthesis[] = [
        {
          reasoningVersion: 'CW-04',
          mode: 'LEADERSHIP',
          status: 'STRONGLY_SUPPORTED',
          confidence: 'HIGH',
          natalSupport: 'SUPPORT',
          dashaSupport: 'CHALLENGE',
          transitSupport: 'SUPPORT',
          d10Support: 'SUPPORT',
          factors: [],
          summary: 'Manifestation strong'
        }
      ];

      const input: CareerFinalSynthesisInput = {
        natalPromise: 'STRONG',
        natalEvidenceIds: ['NATAL-1', 'NATAL-2'],
        dashaSynthesis: mockDasha,
        timingSynthesis: mockTiming,
        manifestationSynthesis: mockManifestations,
        d10Synthesis: [
          createDomainEvidence({
            id: 'D10-1',
            ruleId: 'D10-R-1',
            sourceType: 'VARGA',
            domain: 'CAREER',
            role: 'CONFIRMATION',
            phase: 'VARGA_CONFIRMATION',
            polarity: 'SUPPORTING',
            strength: 'STRONG',
            statement: 'D10 confirms',
            priority: 1
          })
        ],
        d10Relationship: 'CONFIRMS'
      };

      const result = synthesizeCareerFinal(input);

      // Activation status is recomputed to CHALLENGE
      expect(result.activationStatus).toBe('CHALLENGE');
      // Consistency failure caps confidence to MEDIUM
      expect(result.confidenceBreakdown?.consistencyCapApplied).toBe(true);
      expect(result.confidence).toBe('MEDIUM');
    });

    it('(d) counts Dasha synthesis with empty factors but non-INSUFFICIENT_DATA combined effect as an evidence source', () => {
      const mockDashaWithoutFactors: CareerDashaSynthesis = createMockCareerDashaSynthesis({
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'HIGH',
        combinedScore: 2.0,
        mdPlanet: Planet.JUPITER,
        adPlanet: Planet.SUN,
        pdPlanet: Planet.MARS,
        mdEffect: 'SUPPORTS',
        adEffect: 'SUPPORTS',
        pdEffect: 'SUPPORTS',
        factors: [] // empty factor array
      });

      const mockTimingWithoutFactors: CareerTimingSynthesis = {
        natalPromise: 'STRONG',
        dashaEffect: 'SUPPORTS',
        transitEffect: 'SUPPORTS',
        overallEffect: 'ACTIVATES',
        confidence: 0.9,
        factors: [], // empty factor array
        summary: 'Timing activates'
      };

      const input: CareerFinalSynthesisInput = {
        natalPromise: 'STRONG',
        natalEvidenceIds: ['NATAL-1', 'NATAL-2'],
        dashaSynthesis: mockDashaWithoutFactors,
        timingSynthesis: mockTimingWithoutFactors,
        manifestationSynthesis: [],
        d10Relationship: 'CONFIRMS'
      };

      const result = synthesizeCareerFinal(input);

      // Natal (1) + Dasha (1) + Timing (1) = 3 sources
      expect(result.confidenceBreakdown).toBeDefined();
      expect(result.confidenceBreakdown?.evidenceCoverage).toBe('MEDIUM'); // 3 sources => MEDIUM coverage
      expect(result.confidence).toBe('HIGH');
    });
  });

  describe('CW-05E Guardrail-Resolved Evidence Counting', () => {
    const baseTiming: CareerTimingSynthesis = {
      natalPromise: 'STRONG',
      dashaEffect: 'SUPPORTS',
      transitEffect: 'SUPPORTS',
      overallEffect: 'ACTIVATES',
      confidence: 0.9,
      factors: [],
      summary: 'Timing activates'
    };

    const baseD10 = [
      createDomainEvidence({
        id: 'D10-1',
        ruleId: 'D10-R-1',
        sourceType: 'VARGA',
        domain: 'CAREER',
        role: 'CONFIRMATION',
        phase: 'VARGA_CONFIRMATION',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        statement: 'D10 confirms',
        priority: 1
      })
    ];

    it('does not count Dasha as an evidence source when the flattened combinedEffect is stale', () => {
      // combinedEffect claims SUPPORTS, but canonical MD/AD/PD recompute to
      // INSUFFICIENT_DATA — the guardrail-resolved effect is authoritative.
      const dasha = createMockCareerDashaSynthesis({
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'HIGH',
        combinedScore: 2.0,
        mdEffect: 'INSUFFICIENT_DATA',
        adEffect: 'INSUFFICIENT_DATA',
        pdEffect: 'INSUFFICIENT_DATA'
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        natalEvidenceIds: ['NATAL-1'],
        dashaSynthesis: dasha,
        timingSynthesis: baseTiming,
        d10Synthesis: baseD10,
        d10Relationship: 'CONFIRMS',
        manifestationSynthesis: []
      });

      expect(result.dashaEffect).toBe('INSUFFICIENT_DATA');
      expect(result.activationStatus).toBe('INSUFFICIENT_DATA');
      // Natal (1) + Timing (1) + D10 (1) = 3 sources; Dasha must NOT add a
      // fourth source from the stale flattened value (which would yield HIGH).
      expect(result.confidenceBreakdown?.evidenceCoverage).toBe('MEDIUM');
    });

    it('counts Dasha as an evidence source when the guardrail recomputes a resolved effect despite an INSUFFICIENT_DATA flattened value', () => {
      const dasha = createMockCareerDashaSynthesis({
        combinedEffect: 'INSUFFICIENT_DATA', // stale flattened value
        combinedConfidence: 'HIGH',
        combinedScore: 2.0,
        mdEffect: 'SUPPORTS',
        adEffect: 'SUPPORTS',
        pdEffect: 'SUPPORTS'
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        natalEvidenceIds: ['NATAL-1'],
        dashaSynthesis: dasha,
        timingSynthesis: baseTiming,
        d10Synthesis: baseD10,
        d10Relationship: 'CONFIRMS',
        manifestationSynthesis: []
      });

      expect(result.dashaEffect).not.toBe('INSUFFICIENT_DATA');
      // Natal (1) + Dasha (1) + Timing (1) + D10 (1) = 4 sources => HIGH coverage
      expect(result.confidenceBreakdown?.evidenceCoverage).toBe('HIGH');
    });
  });

  describe('CW-05 diagnostic code propagation', () => {
    it('surfaces both dasha inconsistency diagnostic codes on the final synthesis result', () => {
      const dasha = createMockCareerDashaSynthesis({
        mdEffect: 'CHALLENGES',
        adEffect: 'CHALLENGES',
        pdEffect: 'CHALLENGES',
        combinedEffect: 'SUPPORTS', // stale flattened value -> CW05_DASHA_EFFECT_INCONSISTENT
        combinedConfidence: 'HIGH',
        combinedScore: -2.0
      });

      // Intentionally testing runtime-corruption of hierarchy roles
      const corruptedDasha = {
        ...dasha,
        combined: {
          ...dasha.combined,
          hierarchy: {
            mdRole: 'MODIFIER',
            adRole: 'PRIMARY',
            pdRole: 'REFINEMENT'
          }
        }
      } as unknown as CareerDashaSynthesis;

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: corruptedDasha,
        manifestationSynthesis: []
      });

      expect(result.diagnosticCodes).toContain('CW05_DASHA_EFFECT_INCONSISTENT');
      expect(result.diagnosticCodes).toContain('CW05_DASHA_HIERARCHY_ROLES_INCONSISTENT');
      expect(Object.isFrozen(result.diagnosticCodes)).toBe(true);
      // Structured diagnostic metadata only — never leaks into the summary
      expect(result.summary).not.toContain('CW05_DASHA');
    });

    it('yields an empty frozen diagnosticCodes array when the dasha guardrail is consistent', () => {
      const dasha = createMockCareerDashaSynthesis({
        mdEffect: 'SUPPORTS',
        adEffect: 'SUPPORTS',
        pdEffect: 'SUPPORTS',
        combinedEffect: 'SUPPORTS',
        combinedConfidence: 'HIGH',
        combinedScore: 2.0
      });

      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        dashaSynthesis: dasha,
        manifestationSynthesis: []
      });

      // No diagnostics: the field is absent (absent ≡ empty for consumers,
      // and keeps serialized golden output byte-identical).
      expect(result.diagnosticCodes ?? []).toEqual([]);
    });

    it('yields no diagnosticCodes when no dasha synthesis is supplied', () => {
      const result = synthesizeCareerFinal({
        natalPromise: 'STRONG',
        manifestationSynthesis: []
      });

      expect(result.diagnosticCodes ?? []).toEqual([]);
    });
  });
});
