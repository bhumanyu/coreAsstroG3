import { describe, it, expect } from 'vitest';
import { Planet } from '../../../types';
import { resolveCareerTransitEffect } from './careerTransitRules';
import { synthesizeCareerTiming } from './careerTransitSynthesis';
import type { CareerTransitSynthesis } from './careerWealthTimingTypes';

describe('CW-03 Career Timing Synthesis Core Principles', () => {
  const mockSupportsTransit: CareerTransitSynthesis = {
    transitEffect: 'SUPPORTS',
    confidence: 0.85,
    factors: [],
    summary: 'Supportive transit'
  };

  const mockChallengesTransit: CareerTransitSynthesis = {
    transitEffect: 'CHALLENGES',
    confidence: 0.85,
    factors: [],
    summary: 'Challenging transit'
  };

  it('Spec Case 1: STRONG natal promise + Dasha SUPPORTS + Transit SUPPORTS -> ACTIVATES', () => {
    const effect = resolveCareerTransitEffect('STRONG', 'SUPPORTS', mockSupportsTransit);
    expect(effect).toBe('ACTIVATES');
  });

  it('Spec Case 2: STRONG natal promise + Dasha SUPPORTS + Transit CHALLENGES -> MODIFIES', () => {
    const effect = resolveCareerTransitEffect('STRONG', 'SUPPORTS', mockChallengesTransit);
    expect(effect).toBe('MODIFIES');
  });

  it('Spec Case 3: MIXED natal promise + Dasha SUPPORTS + Transit SUPPORTS -> MODIFIES (Ceiling Rule)', () => {
    const effect = resolveCareerTransitEffect('MIXED', 'SUPPORTS', mockSupportsTransit);
    expect(effect).toBe('MODIFIES');
  });

  it('Spec Case 4: WEAK natal promise + Dasha SUPPORTS + Transit SUPPORTS -> DOES_NOT_ACTIVATE (Ceiling Rule)', () => {
    const effect = resolveCareerTransitEffect('WEAK', 'SUPPORTS', mockSupportsTransit);
    expect(effect).toBe('DOES_NOT_ACTIVATE');
  });

  it('Spec Case 5: Dasha CHALLENGES + Transit SUPPORTS -> MODIFIES', () => {
    const effect = resolveCareerTransitEffect('STRONG', 'CHALLENGES', mockSupportsTransit);
    expect(effect).toBe('MODIFIES');
  });

  it('Spec Case 6: Dasha SUPPORTS + Transit CHALLENGES -> MODIFIES', () => {
    const effect = resolveCareerTransitEffect('STRONG', 'SUPPORTS', mockChallengesTransit);
    expect(effect).toBe('MODIFIES');
  });

  describe('Concern 12: Direct-Primary Activation Matrix', () => {
    it('WEAK / SUPPORT / SUPPORT / true -> DOES_NOT_ACTIVATE', () => {
      const effect = resolveCareerTransitEffect('WEAK', 'SUPPORTS', {
        transitEffect: 'SUPPORTS',
        hasDirectPrimaryActivation: true
      });
      expect(effect).toBe('DOES_NOT_ACTIVATE');
    });

    it('MIXED / SUPPORT / SUPPORT / true -> MODIFIES', () => {
      const effect = resolveCareerTransitEffect('MIXED', 'SUPPORTS', {
        transitEffect: 'SUPPORTS',
        hasDirectPrimaryActivation: true
      });
      expect(effect).toBe('MODIFIES');
    });

    it('STRONG / NEUTRAL / SUPPORT / false -> MODIFIES', () => {
      const effect = resolveCareerTransitEffect('STRONG', 'NEUTRAL', {
        transitEffect: 'SUPPORTS',
        hasDirectPrimaryActivation: false
      });
      expect(effect).toBe('MODIFIES');
    });

    it('STRONG / NEUTRAL / SUPPORT / true -> ACTIVATES', () => {
      const effect = resolveCareerTransitEffect('STRONG', 'NEUTRAL', {
        transitEffect: 'SUPPORTS',
        hasDirectPrimaryActivation: true
      });
      expect(effect).toBe('ACTIVATES');
    });

    it('STRONG / SUPPORT / CHALLENGE / true -> MODIFIES', () => {
      const effect = resolveCareerTransitEffect('STRONG', 'SUPPORTS', {
        transitEffect: 'CHALLENGES',
        hasDirectPrimaryActivation: true
      });
      expect(effect).toBe('MODIFIES');
    });

    it('STRONG / CHALLENGE / SUPPORT / true -> MODIFIES', () => {
      const effect = resolveCareerTransitEffect('STRONG', 'CHALLENGES', {
        transitEffect: 'SUPPORTS',
        hasDirectPrimaryActivation: true
      });
      expect(effect).toBe('MODIFIES');
    });

    it('STRONG / CHALLENGE / CHALLENGE / true -> CHALLENGES', () => {
      const effect = resolveCareerTransitEffect('STRONG', 'CHALLENGES', {
        transitEffect: 'CHALLENGES',
        hasDirectPrimaryActivation: true
      });
      expect(effect).toBe('CHALLENGES');
    });
  });

  it('projects transit facts without a synthetic combined verdict or confidence', () => {
    const timing = synthesizeCareerTiming('STRONG', mockSupportsTransit);
    expect(timing).toEqual({
      natalPromise: 'STRONG', transitEffect: 'SUPPORTS',
      factors: mockSupportsTransit.factors,
      summary: 'Natal career promise is STRONG. Current transit effect is SUPPORTS.'
    });
    expect(timing.factors).toBe(mockSupportsTransit.factors);
    for (const key of ['dashaEffect', 'overallEffect', 'confidence']) {
      expect(timing).not.toHaveProperty(key);
    }
    expect(Object.isFrozen(timing)).toBe(true);
  });
});
