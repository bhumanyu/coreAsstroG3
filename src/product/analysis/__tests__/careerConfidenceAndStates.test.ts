import { describe, it, expect } from 'vitest';
import { selectCareerViewModel } from '../careerViewModel';
import { createProductAnalysis } from './testHelpers';
import { makePhase5bConfidenceMetadata, makePhase5bP4Interpretation } from './careerPhase5bFixture';
import type { ProductAnalysis } from '../productAnalysisTypes';
import type { ProductCareerIntegratedInterpretation } from '../careerIntegratedInterpretationViewModel';

/**
 * F-03 — confidence semantics.
 *
 * Four distinct confidence sources exist and must never be silently
 * substituted for one another:
 *
 * 1. Natal promise confidence — `career.promise.confidence` (C4–C8 natal
 *    promise layer). Used by `vm.promise.confidence`, `vm.hero.confidence`,
 *    and natal-promise contexts only.
 * 2. C11 integrated confidence — `career.synthesis.confidence` (final
 *    synthesis verdict confidence). Used by `vm.conclusion.confidence` when
 *    presenting the integrated outlook.
 * 3. Evidence coverage — `vm.confidenceCompleteness` (D01 unified projection;
 *    layer availability coverage, not a confidence verdict).
 * 4. P4 completeness — `vm.integratedInterpretation.availability` /
 *    `sourceStatus` / `sourcePresent` (explainability and source coverage of
 *    the P4 narrative, not a confidence score).
 */
describe('F-03 confidence semantics', () => {
  it('conclusion uses C11 synthesis confidence for the integrated outlook, never promise.confidence', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        promise: { ...base.career.promise, confidence: 'LOW' },
        synthesis: { ...base.career.synthesis, confidence: 'HIGH' }
      }
    });

    const vm = selectCareerViewModel(analysis);

    expect(vm.conclusion.confidence).toBe('HIGH');
    expect(vm.conclusion.confidenceSource).toBe('C11_SYNTHESIS');
    // Natal-promise contexts keep their own confidence untouched.
    expect(vm.promise.confidence).toBe('LOW');
    expect(vm.hero.confidence).toBe('LOW');
  });

  it('falls back to natal promise confidence only when no C11 confidence exists, and labels it', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        synthesis: { ...base.career.synthesis, confidence: undefined }
      }
    });

    const vm = selectCareerViewModel(analysis);

    expect(vm.conclusion.confidence).toBe('HIGH'); // promise.confidence
    expect(vm.conclusion.confidenceSource).toBe('NATAL_PROMISE');
    expect(vm.promise.confidence).toBe('HIGH');
  });

  it('marks the natal-promise fallback when the whole synthesis is absent', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: { ...base.career, synthesis: undefined }
    });

    const vm = selectCareerViewModel(analysis);

    expect(vm.conclusion.integratedSynthesisAvailable).toBe(false);
    expect(vm.conclusion.confidence).toBe(base.career.promise.confidence);
    expect(vm.conclusion.confidenceSource).toBe('NATAL_PROMISE');
  });

  it('never reports synthesis confidence on natal-promise surfaces', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        promise: { ...base.career.promise, confidence: 'LOW' },
        synthesis: { ...base.career.synthesis, confidence: 'HIGH' }
      }
    });

    const vm = selectCareerViewModel(analysis);

    expect(vm.promise.confidence).toBe('LOW');
    expect(vm.hero.confidence).toBe('LOW');
    expect(vm.conclusion.confidence).toBe('HIGH');
    expect(vm.conclusion.confidence).not.toBe(vm.promise.confidence);
  });

  it('F-03A: conclusion confidence is always derivable — NATAL_PROMISE is the only non-C11 path', () => {
    // `CareerPromiseProduct.confidence` is a required DTO field, so
    // `conclusion.confidence` can never be absent and `confidenceSource`
    // has no 'NONE' state. The labelled natal-promise fallback is the only
    // non-C11 path.
    const base = createProductAnalysis();
    const variants: ReadonlyArray<{
      name: string;
      career: ProductAnalysis['career'];
      expectedSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE';
    }> = [
      { name: 'C11 confidence present', career: base.career, expectedSource: 'C11_SYNTHESIS' },
      {
        name: 'C11 confidence absent, synthesis present',
        career: { ...base.career, synthesis: { ...base.career.synthesis, confidence: undefined } },
        expectedSource: 'NATAL_PROMISE'
      },
      {
        name: 'synthesis absent entirely',
        career: { ...base.career, synthesis: undefined },
        expectedSource: 'NATAL_PROMISE'
      }
    ];

    for (const variant of variants) {
      const vm = selectCareerViewModel(createProductAnalysis({ career: variant.career }));
      expect(vm.conclusion.confidence, variant.name).toBeDefined();
      expect(['LOW', 'MEDIUM', 'HIGH', 'UNAVAILABLE'], variant.name).toContain(vm.conclusion.confidence);
      expect(vm.conclusion.confidenceSource, variant.name).toBe(variant.expectedSource);
      // The fallback value is always the natal promise confidence.
      if (variant.expectedSource === 'NATAL_PROMISE') {
        expect(vm.conclusion.confidence, variant.name).toBe(vm.promise.confidence);
      }
    }
  });
});

/**
 * F-03B — headline provenance.
 *
 * `CareerConclusionViewModel.headlineSource` records whether the conclusion
 * headline came from the C11 synthesis or fell back to the natal promise.
 * Contract: the five-section Insights UI must not render a
 * 'NATAL_PROMISE'-sourced headline as the integrated verdict.
 */
describe('F-03B headline provenance', () => {
  it('labels a C11 synthesis headline as C11_SYNTHESIS', () => {
    const vm = selectCareerViewModel(createProductAnalysis());

    expect(vm.conclusion.headline).toBe('Strong Career Outlook');
    expect(vm.conclusion.headlineSource).toBe('C11_SYNTHESIS');
  });

  it('labels the natal-promise fallback headline even when C11 confidence is present', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        synthesis: { ...base.career.synthesis, headline: undefined }
      }
    });

    const vm = selectCareerViewModel(analysis);

    expect(vm.conclusion.headline).toBe('Executive Trajectory');
    expect(vm.conclusion.headlineSource).toBe('NATAL_PROMISE');
    // Headline and confidence provenance are independent signals.
    expect(vm.conclusion.confidenceSource).toBe('C11_SYNTHESIS');
  });

  it('labels a natal-promise headline when the synthesis is absent', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: { ...base.career, synthesis: undefined }
    });

    const vm = selectCareerViewModel(analysis);

    expect(vm.conclusion.headline).toBe('Executive Trajectory');
    expect(vm.conclusion.headlineSource).toBe('NATAL_PROMISE');
    expect(vm.conclusion.integratedSynthesisAvailable).toBe(false);
  });
});

/**
 * F-03C — conclusion.statement provenance (pinning).
 *
 * `CareerConclusionViewModel.statement` is `buildUserFacingAssessment(...).summary`
 * over `career.synthesis` fields ONLY (`finalStatus`, `natalDirection`,
 * `natalStrength`, `dashaDirection`, `timingStatus`, `confidence`). It never
 * reads `career.promise.*`, so it is always C11-synthesis-derived — or fully
 * "not assessed" when the synthesis is absent. Unlike `headline`, it has no
 * natal-promise fallback and therefore needs no `statementSource` gate.
 */
describe('F-03C statement provenance', () => {
  it('derives conclusion.statement from career.synthesis fields even when headlineSource is NATAL_PROMISE', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        promise: {
          ...base.career.promise,
          status: 'SUPPORTED',
          strength: 'STRONG',
          statement: 'Promise-layer statement sentinel.'
        },
        synthesis: {
          ...base.career.synthesis,
          // Mixed provenance: no C11 headline, so the conclusion headline
          // falls back to the natal promise — but the statement must still
          // track the C11 synthesis fields, not the promise layer.
          headline: undefined,
          finalStatus: 'CHALLENGED',
          natalDirection: 'CHALLENGE',
          natalStrength: 'WEAK',
          dashaDirection: 'CHALLENGE',
          timingStatus: 'NOT_ACTIVE',
          confidence: 'LOW'
        }
      }
    });

    const vm = selectCareerViewModel(analysis);

    expect(vm.conclusion.headlineSource).toBe('NATAL_PROMISE');
    expect(vm.conclusion.statement).toBeDefined();
    // The statement never surfaces promise-layer prose.
    expect(vm.conclusion.statement).not.toContain('Promise-layer statement sentinel');
    // It reflects the C11 synthesis classifications, not promise.status/strength.
    expect(vm.conclusion.statement).toContain('Challenging outlook');
    expect(vm.conclusion.statement).toContain('Limited foundation with challenging indications');
    expect(vm.conclusion.statement).not.toContain('Strong foundation');
    expect(vm.conclusion.statement).not.toContain('Supportive outlook');
  });

  it('keeps conclusion.statement synthesis-derived (all not-assessed) when synthesis is absent', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        promise: {
          ...base.career.promise,
          statement: 'Promise-layer statement sentinel.'
        },
        synthesis: undefined
      }
    });

    const vm = selectCareerViewModel(analysis);

    expect(vm.conclusion.headlineSource).toBe('NATAL_PROMISE');
    expect(vm.conclusion.statement).toBeDefined();
    expect(vm.conclusion.statement).not.toContain('Promise-layer statement sentinel');
    expect(vm.conclusion.statement).toContain('Not assessed');
  });
});

/**
 * F-04 — C11/P4 four-state UI distinction.
 *
 * The projection exposes four independent states on
 * `CareerViewModel.interpretationStates`:
 *
 * - verdictExists: a C11 final verdict exists (synthesis.finalStatus).
 * - coverageComplete: C11 confidence coverage is COMPLETE.
 * - p4Explainable: P4 availability is 'AVAILABLE'.
 * - p4SourcesSufficient: all five canonical P4 sources are present.
 */
describe('F-04 C11/P4 four-state distinction', () => {
  function p4(overrides: Partial<ProductCareerIntegratedInterpretation> = {}): ProductCareerIntegratedInterpretation {
    return makePhase5bP4Interpretation({
      availability: 'AVAILABLE',
      sourcePresent: Object.freeze({ c11: true, c8: true, c9: true, c10: true, transit: true }),
      sourceStatus: Object.freeze({ c11: 'COMPLETE' as const, c8: 'COMPLETE' as const, c9: 'RESOLVED' as const, c10: 'AVAILABLE' as const, transit: null }),
      ...overrides
    });
  }

  function analysisWith(input: {
    verdict?: boolean;
    coverage?: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT' | 'UNAVAILABLE' | 'BLOCKED' | 'NOT_APPLICABLE';
    p4?: ProductCareerIntegratedInterpretation;
  }): ProductAnalysis {
    const base = createProductAnalysis();
    return createProductAnalysis({
      career: {
        ...base.career,
        synthesis: input.verdict === false
          ? { ...base.career.synthesis, finalStatus: undefined }
          : base.career.synthesis,
        integratedInterpretation: input.p4
      },
      confidenceMetadata: input.coverage
        ? makePhase5bConfidenceMetadata(input.coverage, 'MEDIUM')
        : undefined
    });
  }

  it('reports all four states independently for a fully populated analysis', () => {
    const vm = selectCareerViewModel(analysisWith({ verdict: true, coverage: 'COMPLETE', p4: p4() }));
    expect(vm.interpretationStates).toEqual({
      verdictExists: true,
      coverageComplete: true,
      p4Explainable: true,
      p4SourcesSufficient: true
    });
  });

  it('keeps verdict, coverage, explainability and source sufficiency separable', () => {
    const combos: ReadonlyArray<{
      name: string;
      verdict: boolean;
      coverage?: 'COMPLETE' | 'PARTIAL';
      p4?: ProductCareerIntegratedInterpretation;
      expected: {
        verdictExists: boolean;
        coverageComplete: boolean;
        p4Explainable: boolean;
        p4SourcesSufficient: boolean;
      };
    }> = [
      {
        name: 'verdict only — no coverage metadata, no P4',
        verdict: true,
        expected: { verdictExists: true, coverageComplete: false, p4Explainable: false, p4SourcesSufficient: false }
      },
      {
        name: 'coverage complete without verdict or P4',
        verdict: false,
        coverage: 'COMPLETE',
        expected: { verdictExists: false, coverageComplete: true, p4Explainable: false, p4SourcesSufficient: false }
      },
      {
        name: 'P4 explainable with partial coverage and insufficient sources',
        verdict: true,
        coverage: 'PARTIAL',
        p4: p4({
          availability: 'AVAILABLE',
          sourcePresent: Object.freeze({ c11: true, c8: true, c9: false, c10: false, transit: false }),
          sourceStatus: Object.freeze({ c11: 'PARTIAL' as const, c8: 'PARTIAL' as const, c9: null, c10: null, transit: null })
        }),
        expected: { verdictExists: true, coverageComplete: false, p4Explainable: true, p4SourcesSufficient: false }
      },
      {
        name: 'P4 present but not explainable, sources sufficient',
        verdict: true,
        coverage: 'COMPLETE',
        p4: p4({ availability: 'PARTIAL' }),
        expected: { verdictExists: true, coverageComplete: true, p4Explainable: false, p4SourcesSufficient: true }
      },
      {
        name: 'verdict absent, coverage partial, P4 unavailable',
        verdict: false,
        coverage: 'PARTIAL',
        p4: p4({ availability: 'UNAVAILABLE' }),
        expected: { verdictExists: false, coverageComplete: false, p4Explainable: false, p4SourcesSufficient: true }
      },
      {
        name: 'no verdict, no metadata coverage, P4 explainable/sufficient and reporting C11 coverage COMPLETE',
        verdict: false,
        p4: p4(),
        expected: { verdictExists: false, coverageComplete: true, p4Explainable: true, p4SourcesSufficient: true }
      }
    ];

    for (const combo of combos) {
      const vm = selectCareerViewModel(analysisWith({
        verdict: combo.verdict,
        coverage: combo.coverage,
        p4: combo.p4
      }));
      expect(vm.interpretationStates, combo.name).toEqual(combo.expected);
    }
  });

  it('derives coverageComplete from P4 sourceStatus.c11 when canonical metadata is absent', () => {
    const vm = selectCareerViewModel(analysisWith({
      verdict: true,
      p4: p4({
        sourcePresent: Object.freeze({ c11: true, c8: true, c9: true, c10: true, transit: false }),
        sourceStatus: Object.freeze({ c11: 'COMPLETE' as const, c8: null, c9: null, c10: null, transit: null })
      })
    }));
    expect(vm.interpretationStates.coverageComplete).toBe(true);
    expect(vm.interpretationStates.p4SourcesSufficient).toBe(false);
  });

  it('prefers DOMAIN_CANONICAL confidence metadata over the P4 coverage proxy', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        integratedInterpretation: p4({
          sourceStatus: Object.freeze({ c11: 'COMPLETE' as const, c8: null, c9: null, c10: null, transit: null })
        })
      },
      confidenceMetadata: makePhase5bConfidenceMetadata('PARTIAL', 'LOW')
    });
    const vm = selectCareerViewModel(analysis);
    expect(vm.interpretationStates.coverageComplete).toBe(false);
  });

  it('reports p4SourcesSufficient=false when any canonical P4 source is absent', () => {
    const vm = selectCareerViewModel(analysisWith({
      verdict: true,
      p4: p4({
        sourcePresent: Object.freeze({ c11: true, c8: true, c9: true, c10: true, transit: false })
      })
    }));
    expect(vm.interpretationStates.p4SourcesSufficient).toBe(false);
    expect(vm.interpretationStates.p4Explainable).toBe(true);
  });
});
