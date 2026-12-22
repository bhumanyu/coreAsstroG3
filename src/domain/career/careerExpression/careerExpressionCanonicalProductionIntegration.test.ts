import { describe, expect, it } from 'vitest';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import { interpretCareerV2 } from '../CareerDomainInterpreterV2';
import { buildCareerIntegratedInterpretation } from '../careerInterpretation/careerIntegratedInterpretation';
import type { InterpretationClaim } from '../careerInterpretation/careerInterpretationTypes';
import type { CareerExpressionCanonicalCandidate } from './careerExpressionTypes';
import type { DomainReasoningOptions } from '../../reasoning/reasoningTypes';

const testMethodology = {
  zodiacSystem: 'SIDEREAL',
  houseSystem: 'WHOLE_SIGN',
  ayanamsa: 'LAHIRI',
  calculationEngine: 'ASTRO_CORE_V1',
  rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
  vargaRules: 'PARASHARA_D10_D2',
  dashaSystem: 'VIMSHOTTARI'
};

function optionsFor(horoscope: ReturnType<typeof calculateHoroscope>): DomainReasoningOptions {
  const context = createAnalysisContext({ methodology: testMethodology });
  return Object.freeze({
    context,
    temporalState: resolveAnalysisTemporalState(horoscope, context)
  });
}

describe('P4-06-FIX-02 canonical C8 production integration', () => {
  const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
  const interpretation = interpretCareerV2(horoscope, optionsFor(horoscope));
  const conclusion = interpretation.conclusionData!;
  const artifacts = conclusion.internalArtifacts!;
  const canonicalC8 = artifacts.canonicalExpressionAnalysis!;
  const p4 = conclusion.careerIntegratedInterpretation!;

  it('C8I-001 — production exposes the canonical C8 producer result', () => {
    expect(canonicalC8).toBeDefined();
    expect(canonicalC8).toHaveProperty('expressions');
    for (const expression of canonicalC8.expressions) {
      expect(expression).toHaveProperty('qualificationStatus');
      expect(expression).toHaveProperty('qualification');
      expect(expression).toHaveProperty('trace');
    }
  });

  it('C8I-002 — one canonical C8 object is reused rather than recomputed', () => {
    expect(artifacts.canonicalExpression).toBe(canonicalC8);
    expect(p4.expression).toBe(canonicalC8);
  });

  it('C8I-003 — Phase 4 receives the validated canonical C8 artifact', () => {
    expect(p4.expression).toBe(canonicalC8);
    expect(p4.expression).not.toBeNull();
  });

  it('C8I-004 — candidate-only canonical C8 is distinct from unavailable C8', () => {
    expect(canonicalC8).not.toBeNull();
    expect(['COMPLETE', 'PARTIAL', 'INSUFFICIENT_DATA']).toContain(canonicalC8.status);
    for (const expression of canonicalC8.expressions) {
      expect(['CANDIDATE', 'UNRESOLVED', 'NOT_APPLICABLE']).toContain(expression.qualificationStatus);
    }
  });

  it('C8I-005 — the legacy expression compatibility result remains a separate artifact', () => {
    expect(artifacts.expression).toBeDefined();
    expect(artifacts.expression).not.toBe(canonicalC8);
  });

  it('C8I-006 — existing C9 result is the same object projected into Phase 4', () => {
    expect(p4.activation).toBe(artifacts.canonicalDashaAnalysis);
  });

  it('C8I-007 — existing C10 result is the same object projected into Phase 4', () => {
    expect(p4.d10).toBe(artifacts.canonicalD10Analysis);
  });

  it('C8I-008 — canonical C11 remains the same authoritative object', () => {
    expect(p4.canonicalConclusion).toBe(conclusion.canonicalCareerFinalSynthesis);
    expect(artifacts.canonicalCareerFinalSynthesis).toBe(conclusion.canonicalCareerFinalSynthesis);
  });

  it('C8I-009 — isolated C8 producer failure can surface null plus diagnostic without changing C11', () => {
    const degraded = buildCareerIntegratedInterpretation({
      canonicalC11: conclusion.canonicalCareerFinalSynthesis!,
      canonicalC8: null,
      canonicalC9: artifacts.canonicalDashaAnalysis,
      canonicalD10: artifacts.canonicalD10Analysis,
      currentPressure: conclusion.canonicalCareerFinalSynthesis!.currentPressure,
      accounting: p4.evidenceReferences,
      sourceDiagnostics: Object.freeze(['P4_CANONICAL_SOURCE_INVALID'])
    });
    expect(degraded.canonicalConclusion).toBe(conclusion.canonicalCareerFinalSynthesis);
    expect(degraded.expression).toBeNull();
    expect(degraded.diagnostics).toContain('P4_CANONICAL_SOURCE_INVALID');
  });

  it('C8I-010 — candidate-only C8 cannot create an established Phase 4 expression claim', () => {
    const establishedExpressionClaims = p4.claims.filter(
      (claim: InterpretationClaim) => claim.kind === 'EXPRESSION' && claim.status === 'ESTABLISHED'
    );
    expect(establishedExpressionClaims).toEqual([]);
  });

  it('C8I-011 — no qualified Phase 4 expression is fabricated while the authority registry is empty', () => {
    expect(canonicalC8.expressions.some(
      (item: CareerExpressionCanonicalCandidate) => item.qualificationStatus === 'QUALIFIED'
    )).toBe(false);
  });

  it('C8I-012 — Phase 4 evidence accounting remains deterministic and immutable', () => {
    const before = JSON.stringify(p4.evidenceReferences);
    expect(Object.isFrozen(p4.evidenceReferences)).toBe(true);
    expect(JSON.stringify(conclusion.careerIntegratedInterpretation!.evidenceReferences)).toBe(before);
  });
});
