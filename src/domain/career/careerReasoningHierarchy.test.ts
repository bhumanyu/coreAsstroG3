import { describe, it, expect, vi } from 'vitest';
import * as DashaHierarchy from '../reasoning/dashaHierarchy';
import { calculateHoroscope } from '../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { Planet, type Horoscope } from '../../types';
import { interpretCareerV2 } from './CareerDomainInterpreterV2';
import { createDomainEvidence } from '../interpretation/DomainEvidence';
import {
  deriveDashaTimingConfidence,
  evaluateCareerReasoningHierarchy
} from './careerReasoningHierarchy';
import { createVargaConfirmation } from '../interpretation/VargaConfirmation';
import { createAnalysisContext } from '../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../core/analysis/resolveAnalysisTemporalState';
import type { DomainReasoningOptions } from '../reasoning/reasoningTypes';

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

describe('Career Reasoning Hierarchy (Golden Scenarios C1-C7 & CW-01 Validation)', () => {
  const canonicalHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, {
    asOf: '2024-06-01T00:00:00.000Z'
  });

  describe('Historical CW-01 confidence helper (not used in canonical projection)', () => {
    it('does not assign full confidence when planet context is unresolved', () => {
      expect(deriveDashaTimingConfidence('FULL', false, [], [], 'ACTIVATES')).toBe(0);
    });

    it('does not assign full confidence without linked evidence or resolved effect', () => {
      const evidence = [{
        id: 'dasha-evidence',
        provenance: { natalRootIds: ['natal-root'] as const }
      }];
      const natalEvidence = [{ identityKey: 'natal-root' }];
      expect(deriveDashaTimingConfidence('FULL', true, [], natalEvidence, 'ACTIVATES')).toBe(0);
      expect(deriveDashaTimingConfidence('FULL', true, evidence, natalEvidence, 'INSUFFICIENT_DATA')).toBe(0);
      expect(deriveDashaTimingConfidence('FULL', true, evidence, natalEvidence, 'UNKNOWN')).toBe(0);
    });

    it('allows full confidence for a fully assessed level with linked evidence and resolved effect', () => {
      expect(deriveDashaTimingConfidence(
        'FULL',
        true,
        [{
          id: 'dasha-evidence',
          provenance: { natalRootIds: ['unmatched-root', 'natal-root'] as const }
        }],
        [{ identityKey: 'natal-root' }],
        'ACTIVATES'
      )).toBe(1);
    });

    it('assigns no confidence when resolved activation evidence has empty natal roots', () => {
      const evidence = [{
        id: 'dasha-evidence',
        provenance: { natalRootIds: [] as const }
      }];

      expect(deriveDashaTimingConfidence('FULL', true, evidence, [{ identityKey: 'natal-root' }], 'ACTIVATES')).toBe(0);
      expect(deriveDashaTimingConfidence('PARTIAL', true, evidence, [{ identityKey: 'natal-root' }], 'ACTIVATES')).toBe(0);
    });

    describe('Transit availability', () => {
      it('marks transit direction unavailable when there is no transit input', () => {
        const result = evaluateCareerReasoningHierarchy({ evidence: [] });

        expect(result.transitDirection).toBe('UNAVAILABLE');
      });

      it('marks present neutral-only transit evidence as neutral', () => {
        const neutralTransit = createDomainEvidence({
          id: 'EV_TRANSIT_NEUTRAL',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Transit evidence is present without a directional polarity',
          polarity: 'NEUTRAL',
          strength: 'MODERATE',
          priority: 50
        });

        const result = evaluateCareerReasoningHierarchy({
          evidence: [],
          transitEvidence: [neutralTransit]
        });

        expect(result.transitDirection).toBe('NEUTRAL');
      });

      it('marks transit evidence with both polarities as mixed', () => {
        const supportiveTransit = createDomainEvidence({
          id: 'EV_TRANSIT_SUPPORT',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Supportive transit evidence',
          polarity: 'SUPPORTING',
          strength: 'MODERATE',
          priority: 50
        });
        const challengingTransit = createDomainEvidence({
          id: 'EV_TRANSIT_CHALLENGE',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Challenging transit evidence',
          polarity: 'CHALLENGING',
          strength: 'MODERATE',
          priority: 50
        });

        const result = evaluateCareerReasoningHierarchy({
          evidence: [],
          transitEvidence: [supportiveTransit, challengingTransit]
        });

        expect(result.transitDirection).toBe('MIXED');
      });
    });

    it('applies the evidence and effect gate to a partial condition assessment', () => {
      const evidence = [{
        id: 'dasha-evidence',
        provenance: { natalRootIds: ['natal-root'] as const }
      }];
      const natalEvidence = [{ identityKey: 'natal-root' }];
      expect(deriveDashaTimingConfidence('PARTIAL', true, [], natalEvidence, 'ACTIVATES')).toBe(0);
      expect(deriveDashaTimingConfidence('PARTIAL', true, evidence, natalEvidence, 'INSUFFICIENT_DATA')).toBe(0);
      expect(deriveDashaTimingConfidence('PARTIAL', true, evidence, natalEvidence, 'UNKNOWN')).toBe(0);
      expect(deriveDashaTimingConfidence('PARTIAL', true, evidence, natalEvidence, 'ACTIVATES')).toBe(0.5);
    });

    it('rejects dasha evidence whose natal root identity does not resolve', () => {
      expect(deriveDashaTimingConfidence(
        'FULL',
        true,
        [{
          id: 'dasha-evidence',
          provenance: { natalRootIds: ['missing-root'] as const }
        }],
        [{ identityKey: 'natal-root' }],
        'ACTIVATES'
      )).toBe(0);
    });

    it('assigns no confidence when condition assessment is unavailable', () => {
      expect(deriveDashaTimingConfidence('UNAVAILABLE', true, [], [], 'ACTIVATES')).toBe(0);
      expect(deriveDashaTimingConfidence(undefined, true, [], [], 'ACTIVATES')).toBe(0);
    });
  });

  it('X1: CW-01 is executed unconditionally with options', () => {
    const result = interpretCareerV2(canonicalHoroscope, makeOptions(canonicalHoroscope));

    expect(result.domain).toBe('CAREER');
    expect(result.reasoningVersion).toBe('CW-01');
    expect(result.reasoningTrace).toBeDefined();
    expect(result.reasoningTrace?.primaryPromise).toBeDefined();
    expect(result.conclusionData?.currentActivation).toBeDefined();
    expect(result.conclusionData?.currentPressure).toBeDefined();
  });

  it('X2: returns valid reasoning trace and CW-01 version on canonical chart', () => {
    const cw01Result = interpretCareerV2(canonicalHoroscope, makeOptions(canonicalHoroscope));

    expect(cw01Result.domain).toBe('CAREER');
    expect(cw01Result.reasoningVersion).toBe('CW-01');
    expect(cw01Result.reasoningTrace).toBeDefined();
    expect(cw01Result.reasoningTrace?.primaryPromise).toBeDefined();
    expect(cw01Result.conclusionData?.currentActivation).toBeDefined();
    expect(cw01Result.conclusionData?.currentPressure).toBeDefined();
  });

  it('C1: Strong 10H + Strong 10L + D10 Confirms + Active Dasha yields STRONG/VERY_STRONG', () => {
    const ev10H = createDomainEvidence({
      id: 'EV_10H_STRONG',
      sourceType: 'HOUSE',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '10th house is exceptionally strong with auspicious kendra lordship',
      polarity: 'SUPPORTING',
      strength: 'VERY_STRONG',
      priority: 95,
      ruleId: 'CAREER_10H_STRONG_001'
    });

    const ev10L = createDomainEvidence({
      id: 'EV_10L_DIGNITY',
      sourceType: 'LORDSHIP',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '10th lord Sun is exalted in 10th house',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 90,
      ruleId: 'CAREER_10L_DIGNITY_001'
    });

    const d10Conf = createVargaConfirmation({
      domain: 'CAREER',
      varga: 'D10',
      relationship: 'CONFIRMS',
      strength: 'STRONG',
      confidence: 'HIGH',
      statement: 'D10 confirms executive prominence',
      evidenceIds: ['EV_10H_STRONG']
    });

    const result = evaluateCareerReasoningHierarchy({
      evidence: [ev10H, ev10L],
      d10Confirmation: d10Conf,
      dashaTimings: {
        md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 },
        ad: { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
        pd: { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      }
    });

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('VERY_STRONG');
    expect(result.finalStrength).toBe('VERY_STRONG');
    expect(result.currentActivation).toBe('STRONG');
    expect(result.dasha.finalEffect).toBe('ACTIVATES');
  });

  describe('CW-01E E-01: canonical own-property presence contract', () => {
    const legacyInput = {
      evidence: [],
      dashaTimings: {
        md: { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 0.4 },
        ad: { level: 'AD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['AD_1'], confidence: 0.5 },
        pd: { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 0.7 }
      }
    } as const;

    it('omitted canonical property retains existing direct-call compatibility resolution', () => {
      const spy = vi.spyOn(DashaHierarchy, 'resolveDashaHierarchy');
      try {
        expect(Object.prototype.hasOwnProperty.call(legacyInput, 'canonicalDashaAnalysis')).toBe(false);
        const result = evaluateCareerReasoningHierarchy(legacyInput);
        expect(spy).toHaveBeenCalledOnce();
        expect(spy.mock.calls[0][4]).toEqual({ compatibilityBaseline: true });
        expect(result.canonicalDashaHierarchy).toBeUndefined();
        expect(result.dasha.finalEffect).toBe('DOES_NOT_ACTIVATE');
        expect(result.dasha.diagnosticCodes).toContain('DASHA_HIERARCHY_COMPATIBILITY_BASELINE');
        // Historical confidence is passed through only on the legacy path.
        expect(result.dasha.md.confidence).toBe(0.4);
      } finally {
        spy.mockRestore();
      }
    });

    it('present valid canonical analysis projects exact hierarchy without resolver or numeric confidence', () => {
      const interpretation = interpretCareerV2(canonicalHoroscope, makeOptions(canonicalHoroscope));
      const canonical = interpretation.conclusionData?.internalArtifacts?.canonicalDashaAnalysis;
      if (!canonical?.hierarchy) throw new Error('Expected canonical C9 hierarchy from fixture');
      const input = { ...legacyInput, canonicalDashaAnalysis: canonical };
      const spy = vi.spyOn(DashaHierarchy, 'resolveDashaHierarchy');
      try {
        expect(Object.prototype.hasOwnProperty.call(input, 'canonicalDashaAnalysis')).toBe(true);
        const result = evaluateCareerReasoningHierarchy(input);
        expect(spy).not.toHaveBeenCalled();
        expect(result.canonicalDashaHierarchy).toBe(canonical.hierarchy);
        expect(result.dasha).toBe(result.timingHierarchy);
        expect(result.dasha.finalEffect).toBe(canonical.hierarchy.overallEffect);
        expect(result.dasha.resolutionStatus).toBe(canonical.hierarchy.resolutionStatus);
        expect(result.dasha.dominantLevel).toBe(canonical.hierarchy.dominantLevel);
        for (const key of ['md', 'ad', 'pd'] as const) {
          expect(result.dasha[key].effect).toBe(canonical.hierarchy[key].effect);
          expect(result.dasha[key].evidenceIds).toEqual(
            canonical.hierarchy[key].evidence.map((item: { readonly id: string }) => item.id)
          );
          expect(result.dasha[key]).not.toHaveProperty('confidence');
        }
        // Alter only legacy confidence inputs; the entire canonical result stays identical.
        const changed = evaluateCareerReasoningHierarchy({
          ...input,
          dashaTimings: {
            md: { ...legacyInput.dashaTimings.md, confidence: 1 },
            ad: { ...legacyInput.dashaTimings.ad, confidence: 0 },
            pd: { ...legacyInput.dashaTimings.pd, confidence: 0 }
          }
        });
        expect(changed).toEqual(result);
        expect(spy).not.toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    });

    it('present undefined canonical analysis stays unavailable, never resolving legacy timings', () => {
      const input = { ...legacyInput, canonicalDashaAnalysis: undefined };
      const spy = vi.spyOn(DashaHierarchy, 'resolveDashaHierarchy');
      try {
        expect(Object.prototype.hasOwnProperty.call(input, 'canonicalDashaAnalysis')).toBe(true);
        const result = evaluateCareerReasoningHierarchy(input);
        expect(spy).not.toHaveBeenCalled();
        expect(result.canonicalDashaHierarchy).toBeUndefined();
        expect(result.timingHierarchy).toBe(result.dasha);
        expect(result.dasha.finalEffect).toBeNull();
        expect(result.dasha.resolutionStatus).toBe('UNAVAILABLE');
        expect(result.dasha.dominantLevel).toBe('NONE');
        for (const level of [result.dasha.md, result.dasha.ad, result.dasha.pd]) {
          expect(level.effect).toBe('INSUFFICIENT_DATA');
          expect(level.evidenceIds).toEqual([]);
          expect(level).not.toHaveProperty('confidence');
        }
        expect(result.dasha.diagnosticCodes).not.toContain('DASHA_HIERARCHY_COMPATIBILITY_BASELINE');
      } finally {
        spy.mockRestore();
      }
    });
  });

  it('uses the strict resolver when legacy Dasha compatibility is disabled', () => {
    const result = evaluateCareerReasoningHierarchy({
      evidence: [],
      dashaTimings: {
        md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'] },
        ad: { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'] },
        pd: { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'] }
      },
      useLegacyDashaCompatibility: false
    });

    expect(result.dasha.finalEffect).toBeNull();
    expect(result.dasha.resolutionStatus).toBe('NOT_ASSESSED');
    expect(result.dasha.diagnosticCodes).not.toContain('DASHA_HIERARCHY_COMPATIBILITY_BASELINE');
  });

  it('C2: D10 Conflicts qualifies conclusion strength but NEVER erases D1 natal promise', () => {
    const ev10H = createDomainEvidence({
      id: 'EV_10H_STRONG',
      sourceType: 'HOUSE',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '10th house is strong',
      polarity: 'SUPPORTING',
      strength: 'VERY_STRONG',
      priority: 95,
      ruleId: 'CAREER_10H_STRONG_001'
    });

    const d10Conf = createVargaConfirmation({
      domain: 'CAREER',
      varga: 'D10',
      relationship: 'CONFLICTS',
      strength: 'STRONG',
      confidence: 'HIGH',
      statement: 'D10 presents structural misalignment',
      evidenceIds: ['EV_10H_STRONG']
    });

    const result = evaluateCareerReasoningHierarchy({
      evidence: [ev10H],
      d10Confirmation: d10Conf
    });

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('VERY_STRONG');
    // D10 conflict qualifies final strength from VERY_STRONG to STRONG
    expect(result.finalStrength).toBe('STRONG');
  });

  it('C3: Active Dasha cannot manufacture a strong natal promise out of afflicted 10H/10L', () => {
    const evAfflicted = createDomainEvidence({
      id: 'EV_10H_AFFLICTED',
      sourceType: 'HOUSE',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '10th house and lord afflicted in 8th house',
      polarity: 'CHALLENGING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'CAREER_10H_AFFLICTION_001'
    });

    const result = evaluateCareerReasoningHierarchy({
      evidence: [evAfflicted],
      dashaTimings: {
        md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 },
        ad: { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
        pd: { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      }
    });

    expect(result.natalDirection).toBe('CHALLENGE');
    expect(result.natalStrength).toBe('VERY_WEAK');
    expect(result.finalStrength).toBe('VERY_WEAK');
  });

  it('C4: Challenging transit creates temporary pressure without erasing natal promise', () => {
    const ev10H = createDomainEvidence({
      id: 'EV_10H_STRONG',
      sourceType: 'HOUSE',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '10th house is strong',
      polarity: 'SUPPORTING',
      strength: 'VERY_STRONG',
      priority: 95,
      ruleId: 'CAREER_10H_STRONG_001'
    });

    const transitChallenging = createDomainEvidence({
      id: 'EV_TRANSIT_SATURN',
      sourceType: 'TRANSIT',
      domain: 'CAREER',
      role: 'TIMING',
      phase: 'TRANSIT_TRIGGER',
      source: 'TRANSIT',
      statement: 'Saturn transit over 10th house creates friction',
      polarity: 'CHALLENGING',
      strength: 'STRONG',
      priority: 60
    });

    const result = evaluateCareerReasoningHierarchy({
      evidence: [ev10H, transitChallenging],
      transitEvidence: [transitChallenging]
    });

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('VERY_STRONG');
    expect(result.finalStrength).toBe('VERY_STRONG');
    expect(result.currentPressure).toBe('MODERATE');
  });

  it('C5: Strong natal + MD CHALLENGES + AD CHALLENGES + transit CHALLENGE reflects timing challenge in finalStrength and HIGH pressure', () => {
    const ev10H = createDomainEvidence({
      id: 'EV_10H_STRONG',
      sourceType: 'HOUSE',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '10th house is strong',
      polarity: 'SUPPORTING',
      strength: 'VERY_STRONG',
      priority: 95,
      ruleId: 'CAREER_10H_STRONG_001'
    });

    const transitChallenging = createDomainEvidence({
      id: 'EV_TRANSIT_SATURN',
      sourceType: 'TRANSIT',
      domain: 'CAREER',
      role: 'TIMING',
      phase: 'TRANSIT_TRIGGER',
      source: 'TRANSIT',
      statement: 'Saturn transit over 10th house creates friction',
      polarity: 'CHALLENGING',
      strength: 'STRONG',
      priority: 60
    });

    const result = evaluateCareerReasoningHierarchy({
      evidence: [ev10H, transitChallenging],
      dashaTimings: {
        md: { level: 'MD', effect: 'CHALLENGES', evidenceIds: ['MD_CHAL'], confidence: 1 },
        ad: { level: 'AD', effect: 'CHALLENGES', evidenceIds: ['AD_CHAL'], confidence: 1 }
      },
      transitEvidence: [transitChallenging]
    });

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('VERY_STRONG');
    // Strong natal + challenging Dasha downgrades final strength to STRONG
    expect(result.finalStrength).toBe('STRONG');
    // Compounded dasha challenge + transit challenge yields HIGH pressure
    expect(result.currentPressure).toBe('HIGH');
    expect(result.currentActivation).toBe('LOW');
  });

  describe('Dasha Precedence Matrix (MD > AD > PD)', () => {
    const ev10H = createDomainEvidence({
      id: 'EV_10H_STRONG',
      sourceType: 'HOUSE',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '10th house is strong',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95,
      ruleId: 'CAREER_10H_STRONG_001'
    });

    it('MD ACTIVATES + AD CHALLENGES yields PARTIALLY_ACTIVATES; AD cannot completely override MD', () => {
      const result = evaluateCareerReasoningHierarchy({
        evidence: [ev10H],
        dashaTimings: {
          md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 },
          ad: { level: 'AD', effect: 'CHALLENGES', evidenceIds: ['AD_1'], confidence: 1 }
        }
      });

      expect(result.dasha.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(result.dasha.dominantLevel).toBe('MD');
      expect(result.currentActivation).toBe('MODERATE');
    });

    it('MD CHALLENGES + AD ACTIVATES yields PARTIALLY_ACTIVATES / partial mitigation, never ACTIVATES', () => {
      const result = evaluateCareerReasoningHierarchy({
        evidence: [ev10H],
        dashaTimings: {
          md: { level: 'MD', effect: 'CHALLENGES', evidenceIds: ['MD_1'], confidence: 1 },
          ad: { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 }
        }
      });

      expect(result.dasha.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(result.dasha.dominantLevel).toBe('MD');
      expect(result.currentActivation).toBe('MODERATE');
    });

    it('currentActivation follows the MD/AD/PD aggregate, not the MD level alone', () => {
      // MD alone resolves to full activation.
      const mdOnly = evaluateCareerReasoningHierarchy({
        evidence: [ev10H],
        dashaTimings: {
          md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 }
        }
      });
      expect(mdOnly.dasha.finalEffect).toBe('ACTIVATES');
      expect(mdOnly.currentActivation).toBe('STRONG');

      // AD/PD evidence shifts the aggregate: MD+AD activation with a
      // challenging PD yields PARTIALLY_ACTIVATES, so currentActivation
      // must follow the aggregate rather than the MD level alone.
      const aggregated = evaluateCareerReasoningHierarchy({
        evidence: [ev10H],
        dashaTimings: {
          md: { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 },
          ad: { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
          pd: { level: 'PD', effect: 'CHALLENGES', evidenceIds: ['PD_1'], confidence: 1 }
        }
      });
      expect(aggregated.dasha.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(aggregated.dasha.dominantLevel).toBe('AD');
      expect(aggregated.currentActivation).toBe('MODERATE');
    });
  });

  describe('Manifestation Gating & Independence Resolution', () => {
    it('qualifies manifestation prose when support has only one independent source', () => {
      const supporting = createDomainEvidence({
        id: 'EV_LEADERSHIP_SINGLE',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'SECONDARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Sun supports leadership',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 70,
        ruleId: 'CAREER_SUN_RELEVANCE_001',
        planet: Planet.SUN
      });

      const result = evaluateCareerReasoningHierarchy({ evidence: [supporting] });
      const leadership = result.manifestations.find((m) => m.mode === 'LEADERSHIP');

      expect(leadership?.statement).toMatch(/^Limited independent corroboration:/);
    });

    it('qualifies manifestation prose when matching counter-evidence is present', () => {
      const supporting = createDomainEvidence({
        id: 'EV_LEADERSHIP_SUPPORT',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'SECONDARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Sun supports leadership',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 70,
        ruleId: 'CAREER_SUN_RELEVANCE_001',
        planet: Planet.SUN
      });
      const challenging = createDomainEvidence({
        id: 'EV_LEADERSHIP_CHALLENGE',
        sourceType: 'HOUSE',
        domain: 'CAREER',
        role: 'SECONDARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Career factors challenge leadership',
        polarity: 'CHALLENGING',
        strength: 'MODERATE',
        priority: 60,
        ruleId: 'CAREER_SUN_RELEVANCE_001'
      });

      const result = evaluateCareerReasoningHierarchy({ evidence: [supporting, challenging] });
      const leadership = result.manifestations.find((m) => m.mode === 'LEADERSHIP');

      expect(leadership?.statement).toMatch(/^Counter-evidence is present: Limited independent corroboration:/);
    });

    it('Independence gating: 3 duplicate evidence items sharing the same key yield PARTIALLY_SUPPORTED, not SUPPORTED', () => {
      // 3 items with identical independence key (same sourceType, base ruleId, source, phase, planet)
      const ev1 = createDomainEvidence({
        id: 'EV_SUN_1',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'SECONDARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Sun has strong dignity in natal chart',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 70,
        ruleId: 'CAREER_SUN_RELEVANCE_001',
        planet: Planet.SUN
      });

      const ev2 = createDomainEvidence({
        id: 'EV_SUN_2',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'SECONDARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Sun shows high Shadbala strength',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 70,
        ruleId: 'CAREER_SUN_RELEVANCE_001:SUN',
        planet: Planet.SUN
      });

      const ev3 = createDomainEvidence({
        id: 'EV_SUN_3',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'SECONDARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Sun governs authority and executive presence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 70,
        ruleId: 'CAREER_SUN_RELEVANCE_001',
        planet: Planet.SUN
      });

      const duplicateResult = evaluateCareerReasoningHierarchy({
        evidence: [ev1, ev2, ev3]
      });

      const leadership = duplicateResult.manifestations.find((m) => m.mode === 'LEADERSHIP');
      expect(leadership).toBeDefined();
      expect(leadership?.status).toBe('PARTIALLY_SUPPORTED');
      expect(leadership?.status).not.toBe('SUPPORTED');
      // Confidence should not inflate to VERY_HIGH or HIGH without independent factors
      expect(leadership?.confidence).toBe('MODERATE');
    });

    it('Independence gating: 1 primary/strong factor + 1 genuinely independent supporting factor yields SUPPORTED', () => {
      const primaryEv = createDomainEvidence({
        id: 'EV_10H_STRONG',
        sourceType: 'HOUSE',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: '10th house is strong with auspicious occupants',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 95,
        ruleId: 'CAREER_10H_STRONG_001',
        house: 10
      });

      const independentSupportingEv = createDomainEvidence({
        id: 'EV_SUN_KARAKA',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'SECONDARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Sun is well-placed natural karaka for authority',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 70,
        ruleId: 'CAREER_SUN_RELEVANCE_001',
        planet: Planet.SUN
      });

      const corroboratedResult = evaluateCareerReasoningHierarchy({
        evidence: [primaryEv, independentSupportingEv]
      });

      const leadership = corroboratedResult.manifestations.find((m) => m.mode === 'LEADERSHIP');
      expect(leadership).toBeDefined();
      expect(leadership?.status).toBe('SUPPORTED');
      expect(leadership?.confidence).toBe('HIGH');
    });

    it('Deterministic horoscope independence evaluation using canonical birth details', () => {
      const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, {
        asOf: '2024-06-01T00:00:00.000Z'
      });
      const result = interpretCareerV2(horoscope, makeOptions(horoscope));

      expect(result.manifestations).toBeDefined();
      expect(result.manifestations.length).toBe(7);

      for (const m of result.manifestations) {
        expect(['SUPPORTED', 'PARTIALLY_SUPPORTED', 'INSUFFICIENT_DATA']).toContain(m.status);
        expect(['VERY_HIGH', 'HIGH', 'MODERATE', 'LOW', 'VERY_LOW']).toContain(m.confidence);
        expect(m.statement.length).toBeGreaterThan(0);
      }
    });

    it('contains only the 7 canonical manifestation modes', () => {
      const result = evaluateCareerReasoningHierarchy({
        evidence: []
      });

      const modes = result.manifestations.map((m) => m.mode);
      expect(modes).toEqual([
        'LEADERSHIP',
        'MANAGEMENT',
        'TECHNICAL_SPECIALIZATION',
        'SERVICE_EMPLOYMENT',
        'AUTHORITY',
        'INDEPENDENT_WORK',
        'BUSINESS_ENTREPRENEURSHIP'
      ]);
      expect(modes).not.toContain('EMPLOYMENT');
      expect(modes).not.toContain('ENTREPRENEURSHIP');
    });
  });

  it('C7: Reasoning trace contains resolvable evidence ids', () => {
    const ev = createDomainEvidence({
      id: 'EV_TEST_TRACE',
      sourceType: 'HOUSE',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      statement: '10th house statement',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95
    });

    const result = evaluateCareerReasoningHierarchy({
      evidence: [ev]
    });

    expect(result.reasoningTrace.primaryPromise).toHaveLength(1);
    expect(result.reasoningTrace.primaryPromise[0].evidenceId).toBe('EV_TEST_TRACE');
  });

  it('C8: Canonical evidence IDs vs occurrence-level source IDs for primary evidence', () => {
    // Create 3 evidence items with the same identity (same sourceType, ruleId, source, phase, planet)
    // but different occurrence IDs
    const ev1 = createDomainEvidence({
      id: 'EV_SUN_CAREER_1',
      sourceType: 'PLANET',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.SUN,
      ruleId: 'CAREER_SUN_RELEVANCE_001',
      statement: 'Sun supports career prominence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95
    });

    const ev2 = createDomainEvidence({
      id: 'EV_SUN_CAREER_2',
      sourceType: 'PLANET',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.SUN,
      ruleId: 'CAREER_SUN_RELEVANCE_001',
      statement: 'Sun supports career prominence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95
    });

    const ev3 = createDomainEvidence({
      id: 'EV_SUN_CAREER_3',
      sourceType: 'PLANET',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'D1',
      planet: Planet.SUN,
      ruleId: 'CAREER_SUN_RELEVANCE_001',
      statement: 'Sun supports career prominence',
      polarity: 'SUPPORTING',
      strength: 'STRONG',
      priority: 95
    });

    const result = evaluateCareerReasoningHierarchy({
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
    expect(result.primarySourceIds).toContain('EV_SUN_CAREER_1');
    expect(result.primarySourceIds).toContain('EV_SUN_CAREER_2');
    expect(result.primarySourceIds).toContain('EV_SUN_CAREER_3');
  });
});

