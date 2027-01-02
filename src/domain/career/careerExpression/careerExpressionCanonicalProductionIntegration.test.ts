import { describe, expect, it } from 'vitest';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import { interpretCareerV2 } from '../CareerDomainInterpreterV2';
import { buildCareerIntegratedInterpretation } from '../careerInterpretation/careerIntegratedInterpretation';
import { buildCareerDashaAnalysis } from '../careerDasha/careerDashaIntegration';
import { buildCareerProfessionAnalysis } from '../careerProfession/careerProfessionEngine';
import { Planet } from '../../../types';
import type { InterpretationClaim } from '../careerInterpretation/careerInterpretationTypes';
import type {
  CareerExpressionAnalysisResult,
  CareerExpressionCanonicalCandidate
} from './careerExpressionTypes';
import type { CareerDashaCanonicalEvidence } from '../careerDasha/careerDashaCanonicalTypes';
import type { CareerDashaExpressionQualificationProvenance } from '../careerDasha/careerDashaActivationTypes';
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

const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
const options = optionsFor(horoscope);
const interpretation = interpretCareerV2(horoscope, options);
const conclusion = interpretation.conclusionData!;
const artifacts = conclusion.internalArtifacts!;
const canonicalC8 = artifacts.canonicalExpressionAnalysis!;
const p4 = conclusion.careerIntegratedInterpretation!;

describe('P4-06-FIX-02 canonical C8 production integration', () => {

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

describe('P4-06-FIX-02 C9 canonicalExpression production wiring', () => {
  const dasha = artifacts.canonicalDashaAnalysis;
  const expressionTrace = dasha.hierarchy?.diagnosticTrace?.expressionTrace;

  // Rebuild C9 with the exact production inputs, once with the canonical C8
  // channel populated (post-wiring behavior) and once without it (pre-wiring
  // legacy-only behavior). Same natal/expression/dasha inputs on both sides.
  const dashaWithCanonical = buildCareerDashaAnalysis({
    horoscope,
    natal: artifacts.natal,
    expression: artifacts.expression,
    canonicalExpression: canonicalC8,
    mechanismCandidates: artifacts.mechanismCandidates,
    temporalSource: { kind: 'CANONICAL', state: options.temporalState, expectedAsOf: options.context.asOf }
  });

  const dashaLegacyOnly = buildCareerDashaAnalysis({
    horoscope,
    natal: artifacts.natal,
    expression: artifacts.expression,
    temporalSource: { kind: 'CANONICAL', state: options.temporalState, expectedAsOf: options.context.asOf }
  });

  const qualificationStatuses = dasha.evidence.flatMap(
    (item: CareerDashaCanonicalEvidence) => item.provenance.expressionQualificationStatuses ?? []
  );
  const canonicalStatusById = new Map(
    canonicalC8.expressions.map(
      (expression: CareerExpressionCanonicalCandidate) => [expression.expressionId, expression.qualificationStatus]
    )
  );

  it('C9W-001 — production C9 consumed the canonical C8 expression channel', () => {
    expect(expressionTrace?.source).toBe('CANONICAL_EXPRESSION_MECHANISMS');
    expect(expressionTrace?.inputComposition).toEqual(
      expect.arrayContaining(['CANONICAL_EXPRESSION', 'LEGACY_EXPRESSION'])
    );
    // The production analysis is identical to the same-inputs rebuild above.
    expect(dasha).toEqual(dashaWithCanonical);
  });

  it('C9W-002 — every surfaced C9 qualification status matches canonical C8', () => {
    // 261B: all canonical expressions now attribute to JUPITER (bc577e54
    // pair-attribution), which is not a current Dasha lord at this asOf, so no
    // period evidence carries statuses; the invariant still holds vacuously
    // and is exercised non-vacuously in C9W-004/C9W-005.
    for (const status of qualificationStatuses) {
      expect(canonicalStatusById.has(status.expressionId)).toBe(true);
      expect(status.qualificationStatus).toBe(canonicalStatusById.get(status.expressionId));
    }
    // The legacy-only channel carries no qualification provenance at all.
    expect(
      dashaLegacyOnly.evidence.every(
        item => (item.provenance.expressionQualificationStatuses ?? []).length === 0
      )
    ).toBe(true);
  });

  it('C9W-003 — CANDIDATE expressions never promote activation', () => {
    // With the qualification registry empty, no canonical expression may
    // surface as QUALIFIED through the C9 provenance channel.
    expect(
      qualificationStatuses.every(
        (status: CareerDashaExpressionQualificationProvenance) => status.qualificationStatus !== 'QUALIFIED'
      )
    ).toBe(true);
    expect(
      canonicalC8.expressions.every(
        (expression: CareerExpressionCanonicalCandidate) => expression.qualificationStatus !== 'QUALIFIED'
      )
    ).toBe(true);

    // Candidate qualification is report-only metadata: every verdict field is
    // identical between the canonical-channel run and the legacy-only run.
    // 261B: the canonical channel may add the report-only
    // C9_EXPRESSION_CANDIDATE_ONLY diagnostic, so assessments are compared
    // with diagnostics stripped (same contract as C9W-005).
    for (const level of ['md', 'ad', 'pd'] as const) {
      expect(dashaWithCanonical[level].effect).toBe(dashaLegacyOnly[level].effect);
      expect(dashaWithCanonical[level].direction).toBe(dashaLegacyOnly[level].direction);
      expect(dashaWithCanonical[level].strength).toBe(dashaLegacyOnly[level].strength);
      expect(dashaWithCanonical[level].semanticStatus).toBe(dashaLegacyOnly[level].semanticStatus);
      const { diagnostics: canonicalDiagnostics, ...canonicalAssessment } = dashaWithCanonical[level].assessment;
      const { diagnostics: legacyDiagnostics, ...legacyAssessment } = dashaLegacyOnly[level].assessment;
      expect(canonicalAssessment).toEqual(legacyAssessment);
      const unexpectedDiagnostics = (canonicalDiagnostics ?? []).filter(
        code => code !== 'C9_EXPRESSION_CANDIDATE_ONLY' && !(legacyDiagnostics ?? []).includes(code)
      );
      const droppedDiagnostics = (legacyDiagnostics ?? []).filter(
        code => !(canonicalDiagnostics ?? []).includes(code)
      );
      expect(unexpectedDiagnostics).toEqual([]);
      expect(droppedDiagnostics).toEqual([]);
      expect(dashaWithCanonical[level].role).toBe(dashaLegacyOnly[level].role);
    }
    expect(dashaWithCanonical.overallEffect).toBe(dashaLegacyOnly.overallEffect);
    expect(dashaWithCanonical.overallDirection).toBe(dashaLegacyOnly.overallDirection);
    expect(dashaWithCanonical.overallStrength).toBe(dashaLegacyOnly.overallStrength);
    expect(dashaWithCanonical.semanticStatus).toBe(dashaLegacyOnly.semanticStatus);
    expect(dashaWithCanonical.resolutionStatus).toBe(dashaLegacyOnly.resolutionStatus);
    expect(dashaWithCanonical.dominantLevel).toBe(dashaLegacyOnly.dominantLevel);
  });
});

describe('C9 canonical qualification statuses on an expression-bearing period', () => {
  // All canonical expressions on this chart attribute to JUPITER. Re-run the real
  // pipeline at an asOf inside a Jupiter-ruled Dasha period so the qualification
  // provenance actually reaches C9 period evidence.
  type VimshottariPeriod = {
    planet: Planet;
    start: string;
    end: string;
    antardashas?: VimshottariPeriod[];
    pratyantardashas?: VimshottariPeriod[];
  };
  const vimshottari = horoscope.vimshottari as { mahadashas?: VimshottariPeriod[] } | undefined;
  const jupiterMahadasha = vimshottari?.mahadashas?.find(
    (period: VimshottariPeriod) => period.planet === Planet.JUPITER
  );
  const jupiterAntardasha = jupiterMahadasha?.antardashas?.[0];
  const jupiterPratyantardasha = jupiterAntardasha?.pratyantardashas?.[0];
  const jupiterAnchor = jupiterPratyantardasha ?? jupiterAntardasha ?? jupiterMahadasha;
  const jupiterAsOf = jupiterAnchor
    ? new Date(
        new Date(jupiterAnchor.start).getTime() +
        (new Date(jupiterAnchor.end).getTime() - new Date(jupiterAnchor.start).getTime()) / 2
      ).toISOString()
    : undefined;

  const jupiterContext = createAnalysisContext({
    methodology: testMethodology,
    asOf: jupiterAsOf
  });
  const jupiterOptions: DomainReasoningOptions = Object.freeze({
    context: jupiterContext,
    temporalState: resolveAnalysisTemporalState(horoscope, jupiterContext)
  });
  const jupiterInterpretation = interpretCareerV2(horoscope, jupiterOptions);
  const jupiterArtifacts = jupiterInterpretation.conclusionData!.internalArtifacts!;
  const jupiterCanonicalC8 = jupiterArtifacts.canonicalExpressionAnalysis!;
  const jupiterDasha = jupiterArtifacts.canonicalDashaAnalysis;

  const jupiterDashaWithCanonical = buildCareerDashaAnalysis({
    horoscope,
    natal: jupiterArtifacts.natal,
    expression: jupiterArtifacts.expression,
    canonicalExpression: jupiterCanonicalC8,
    mechanismCandidates: jupiterArtifacts.mechanismCandidates,
    temporalSource: { kind: 'CANONICAL', state: jupiterOptions.temporalState, expectedAsOf: jupiterOptions.context.asOf }
  });

  const jupiterDashaLegacyOnly = buildCareerDashaAnalysis({
    horoscope,
    natal: jupiterArtifacts.natal,
    expression: jupiterArtifacts.expression,
    temporalSource: { kind: 'CANONICAL', state: jupiterOptions.temporalState, expectedAsOf: jupiterOptions.context.asOf }
  });

  const jupiterMdEvidence = jupiterDasha.evidence.filter(
    (item: CareerDashaCanonicalEvidence) => item.level === 'MD'
  );
  const jupiterQualificationStatuses = jupiterMdEvidence.flatMap(
    (item: CareerDashaCanonicalEvidence) => item.provenance.expressionQualificationStatuses ?? []
  );
  const jupiterStatusById = new Map(
    jupiterCanonicalC8.expressions.map(
      (expression: CareerExpressionCanonicalCandidate) => [expression.expressionId, expression.qualificationStatus]
    )
  );

  it('C9W-004 — C9 period evidence carries canonical C8 qualification statuses', () => {
    expect(jupiterAsOf).toBeDefined();
    expect(jupiterDasha.md.planet).toBe(Planet.JUPITER);
    expect(jupiterQualificationStatuses.length).toBeGreaterThan(0);
    for (const status of jupiterQualificationStatuses) {
      expect(jupiterStatusById.has(status.expressionId)).toBe(true);
      expect(status.qualificationStatus).toBe(jupiterStatusById.get(status.expressionId));
      expect(status.qualificationStatus).toBe('CANDIDATE');
    }
    // Every canonical expression attributed to JUPITER is represented.
    expect(new Set(jupiterQualificationStatuses.map(
      (status: CareerDashaExpressionQualificationProvenance) => status.expressionId
    ))).toEqual(
      new Set(jupiterCanonicalC8.expressions.map(
        (expression: CareerExpressionCanonicalCandidate) => expression.expressionId
      ))
    );
    // The same-inputs rebuild is identical to the production artifact.
    expect(jupiterDasha).toEqual(jupiterDashaWithCanonical);
  });

  it('C9W-005 — CANDIDATE qualification never promotes Jupiter-period activation', () => {
    // No surfaced status may be QUALIFIED while the authority registry is empty.
    expect(
      jupiterQualificationStatuses.every(
        (status: CareerDashaExpressionQualificationProvenance) => status.qualificationStatus !== 'QUALIFIED'
      )
    ).toBe(true);
    // C9_EXPRESSION_CANDIDATE_ONLY, when emitted, is report-only: every verdict
    // field is identical between the canonical-channel and legacy-only runs.
    for (const level of ['md', 'ad', 'pd'] as const) {
      expect(jupiterDashaWithCanonical[level].effect).toBe(jupiterDashaLegacyOnly[level].effect);
      expect(jupiterDashaWithCanonical[level].direction).toBe(jupiterDashaLegacyOnly[level].direction);
      expect(jupiterDashaWithCanonical[level].strength).toBe(jupiterDashaLegacyOnly[level].strength);
      expect(jupiterDashaWithCanonical[level].semanticStatus).toBe(jupiterDashaLegacyOnly[level].semanticStatus);
      expect(jupiterDashaWithCanonical[level].role).toBe(jupiterDashaLegacyOnly[level].role);
      // Assessment completeness/coverage are verdict fields; only the
      // report-only diagnostic set may differ, and solely by
      // C9_EXPRESSION_CANDIDATE_ONLY.
      const { diagnostics: canonicalDiagnostics, ...canonicalAssessment } = jupiterDashaWithCanonical[level].assessment;
      const { diagnostics: legacyDiagnostics, ...legacyAssessment } = jupiterDashaLegacyOnly[level].assessment;
      expect(canonicalAssessment).toEqual(legacyAssessment);
      const unexpectedDiagnostics = (canonicalDiagnostics ?? []).filter(
        code => code !== 'C9_EXPRESSION_CANDIDATE_ONLY' && !(legacyDiagnostics ?? []).includes(code)
      );
      const droppedDiagnostics = (legacyDiagnostics ?? []).filter(
        code => !(canonicalDiagnostics ?? []).includes(code)
      );
      expect(unexpectedDiagnostics).toEqual([]);
      expect(droppedDiagnostics).toEqual([]);
    }
    expect(jupiterDashaWithCanonical.overallEffect).toBe(jupiterDashaLegacyOnly.overallEffect);
    expect(jupiterDashaWithCanonical.overallDirection).toBe(jupiterDashaLegacyOnly.overallDirection);
    expect(jupiterDashaWithCanonical.overallStrength).toBe(jupiterDashaLegacyOnly.overallStrength);
    expect(jupiterDashaWithCanonical.semanticStatus).toBe(jupiterDashaLegacyOnly.semanticStatus);
    expect(jupiterDashaWithCanonical.resolutionStatus).toBe(jupiterDashaLegacyOnly.resolutionStatus);
    expect(jupiterDashaWithCanonical.dominantLevel).toBe(jupiterDashaLegacyOnly.dominantLevel);
    // The report-only candidate diagnostic is emitted on the Jupiter MD period…
    expect(jupiterDashaWithCanonical.md.assessment.diagnostics ?? []).toContain(
      'C9_EXPRESSION_CANDIDATE_ONLY'
    );
    // …yet it changes no verdict field (asserted per-level above).
    expect(
      jupiterDashaLegacyOnly.evidence
        .filter((item: CareerDashaCanonicalEvidence) => item.level === 'MD')
        .every((item: CareerDashaCanonicalEvidence) =>
          (item.provenance.expressionQualificationStatuses ?? []).length === 0
        )
    ).toBe(true);
  });
});

describe('B04 canonical-C8 vs legacy fallback parity', () => {
  it('B04-PR-001 — profession analysis cannot diverge between canonical and legacy expression inputs', () => {
    // The canonical builder preserves every CareerExpressionCandidate field and
    // only adds qualification metadata. Reconstructing the legacy resolver shape
    // by stripping those added fields yields the same candidate set the legacy
    // fallback would consume for identical inputs.
    const legacyEquivalent: CareerExpressionAnalysisResult = Object.freeze({
      expressions: Object.freeze(
        canonicalC8.expressions.map((candidate: CareerExpressionCanonicalCandidate) => {
          const {
            qualificationStatus: _qualificationStatus,
            direction: _direction,
            strength: _strength,
            qualification: _qualification,
            trace: _trace,
            ...base
          } = candidate;
          return base;
        })
      ),
      status: canonicalC8.status,
      sourceMechanismIds: canonicalC8.sourceMechanismIds,
      missingInputs: canonicalC8.missingInputs,
      unmappedMechanismTypes: canonicalC8.unmappedMechanismTypes,
      provenance: canonicalC8.provenance
    });

    const sharedInput = {
      mechanisms: artifacts.mechanismCandidates,
      careerD10CanonicalAnalysis: artifacts.canonicalD10Analysis,
      domainEvidence: interpretation.evidence,
      natalPromiseDirection: conclusion.canonicalCareerFinalSynthesis!.natalDirection
    };

    const viaCanonical = buildCareerProfessionAnalysis({
      ...sharedInput,
      expressions: canonicalC8
    });
    const viaLegacy = buildCareerProfessionAnalysis({
      ...sharedInput,
      expressions: legacyEquivalent
    });

    expect(viaLegacy).toEqual(viaCanonical);

    // Production additionally supplies 10H/10L foundations, so the stored
    // analysis is not expected to deep-equal the foundation-less rebuilds
    // above; assert only that the canonical-fed candidate set is what
    // production consumed.
    const production = conclusion.careerProfessionAnalysis;
    expect(production).toBeDefined();
    expect(production!.stageCounts.inputExpressions).toBe(canonicalC8.expressions.length);
  });
});
