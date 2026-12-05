import { describe, it, expect } from 'vitest';
import { resolveDashaHierarchy } from './dashaHierarchy';

describe('CW-01 Dasha Hierarchy (MD > AD > PD Invariants)', () => {
  it('Rule A: MD CHALLENGES + AD ACTIVATES must NOT become full ACTIVATES', () => {
    const result = resolveDashaHierarchy(
      { level: 'MD', effect: 'CHALLENGES', evidenceIds: ['MD_1'], confidence: 1 },
      { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
      { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
    );

    expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
    expect(result.dominantLevel).toBe('MD');
  });

  it('Rule B: MD ACTIVATES + AD CHALLENGES -> PARTIALLY_ACTIVATES', () => {
    const result = resolveDashaHierarchy(
      { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 },
      { level: 'AD', effect: 'CHALLENGES', evidenceIds: ['AD_1'], confidence: 1 },
      { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
    );

    expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
    expect(result.dominantLevel).toBe('MD');
  });

  it('Rule C: PD may only refine an already supportive MD+AD', () => {
    const resultChallengingPD = resolveDashaHierarchy(
      { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 },
      { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
      { level: 'PD', effect: 'CHALLENGES', evidenceIds: ['PD_1'], confidence: 1 }
    );

    expect(resultChallengingPD.finalEffect).toBe('PARTIALLY_ACTIVATES');
    expect(resultChallengingPD.dominantLevel).toBe('AD');

    const resultSupportivePD = resolveDashaHierarchy(
      { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['MD_1'], confidence: 1 },
      { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
      { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
    );

    expect(resultSupportivePD.finalEffect).toBe('ACTIVATES');
    expect(resultSupportivePD.dominantLevel).toBe('MD');
  });

  it('MD and AD both CHALLENGES yields CHALLENGES', () => {
    const result = resolveDashaHierarchy(
      { level: 'MD', effect: 'CHALLENGES', evidenceIds: ['MD_1'], confidence: 1 },
      { level: 'AD', effect: 'CHALLENGES', evidenceIds: ['AD_1'], confidence: 1 },
      { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
    );

    expect(result.finalEffect).toBe('CHALLENGES');
    expect(result.dominantLevel).toBe('MD');
  });

  describe('non-activating MD semantics (CW-01 invariant: MD governs; AD modifies; PD refines)', () => {
    it('MD DOES_NOT_ACTIVATE + AD CHALLENGES + PD ACTIVATES -> CHALLENGES (AD dominant)', () => {
      const result = resolveDashaHierarchy(
        { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 },
        { level: 'AD', effect: 'CHALLENGES', evidenceIds: ['AD_1'], confidence: 1 },
        { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      );

      expect(result.finalEffect).toBe('CHALLENGES');
      expect(result.dominantLevel).toBe('AD');
    });

    it('MD DOES_NOT_ACTIVATE + AD CHALLENGES + PD PARTIALLY_ACTIVATES -> CHALLENGES (AD dominant)', () => {
      const result = resolveDashaHierarchy(
        { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 },
        { level: 'AD', effect: 'CHALLENGES', evidenceIds: ['AD_1'], confidence: 1 },
        { level: 'PD', effect: 'PARTIALLY_ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      );

      expect(result.finalEffect).toBe('CHALLENGES');
      expect(result.dominantLevel).toBe('AD');
    });

    it('MD DOES_NOT_ACTIVATE + neutral AD + supportive PD remains DOES_NOT_ACTIVATE', () => {
      const result = resolveDashaHierarchy(
        { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 },
        { level: 'AD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['AD_1'], confidence: 1 },
        { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      );

      expect(result.finalEffect).toBe('DOES_NOT_ACTIVATE');
      expect(result.dominantLevel).toBe('MD');
    });

    it('MD DOES_NOT_ACTIVATE + AD INSUFFICIENT_DATA + PD ACTIVATES remains governed by MD', () => {
      const result = resolveDashaHierarchy(
        { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 },
        { level: 'AD', effect: 'INSUFFICIENT_DATA', evidenceIds: ['AD_1'], confidence: 1 },
        { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      );

      expect(result.finalEffect).toBe('DOES_NOT_ACTIVATE');
      expect(result.dominantLevel).toBe('MD');
    });

    it('MD DOES_NOT_ACTIVATE + AD SUPPORTS + PD ACTIVATES -> PARTIALLY_ACTIVATES (MD remains governing)', () => {
      const result = resolveDashaHierarchy(
        { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 },
        { level: 'AD', effect: 'SUPPORTS', evidenceIds: ['AD_1'], confidence: 1 },
        { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      );

      expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(result.dominantLevel).toBe('MD');
      expect(result.md.evidenceIds).toEqual(['MD_1']);
      expect(result.ad.evidenceIds).toEqual(['AD_1']);
      expect(result.pd.evidenceIds).toEqual(['PD_1']);
    });

    it('MD DOES_NOT_ACTIVATE + AD ACTIVATES + PD ACTIVATES cannot become full ACTIVATES', () => {
      const result = resolveDashaHierarchy(
        { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 },
        { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
        { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
      );

      expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(result.dominantLevel).toBe('MD');
    });

    it('MD DOES_NOT_ACTIVATE + AD ACTIVATES + PD CHALLENGES -> PARTIALLY_ACTIVATES (bounded AD refinement)', () => {
      const result = resolveDashaHierarchy(
        { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 },
        { level: 'AD', effect: 'ACTIVATES', evidenceIds: ['AD_1'], confidence: 1 },
        { level: 'PD', effect: 'CHALLENGES', evidenceIds: ['PD_1'], confidence: 1 }
      );

      expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(result.dominantLevel).toBe('MD');
    });

    it('MD DOES_NOT_ACTIVATE + all neutral -> DOES_NOT_ACTIVATE (MD dominant)', () => {
      const result = resolveDashaHierarchy(
        { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 },
        { level: 'AD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['AD_1'], confidence: 1 },
        { level: 'PD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['PD_1'], confidence: 1 }
      );

      expect(result.finalEffect).toBe('DOES_NOT_ACTIVATE');
      expect(result.dominantLevel).toBe('MD');
    });
  });
});
