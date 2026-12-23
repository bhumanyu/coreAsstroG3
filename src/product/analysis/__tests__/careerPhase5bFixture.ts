import type { ProductAnalysis } from '../productAnalysisTypes';
import { createProductAnalysis } from './testHelpers';
import { GOLDEN_C11_BASELINE } from '../../../test/fixtures/careerGoldenBaseline';

/**
 * Projection-only scenario factory. The default helper chart is synthetic;
 * never treat it as the golden chart or as a date-validation fixture.
 */
export function createPhase5bProjectionScenario(overrides?: Partial<ProductAnalysis>) {
  return createProductAnalysis(overrides);
}

/** Reference expectations, not a ProductAnalysis or a chart calculation. */
export const phase5bGoldenReference = GOLDEN_C11_BASELINE;

/**
 * Shared input boundary for an actual captured production aggregate.
 * Do not fill missing canonical fields with synthetic defaults.
 * Capture and validation of the report chart are pending domain review.
 */
export function createPhase5bCanonicalFixture(captured: ProductAnalysis) {
  return {
    analysis: captured,
    chartIdentity: {
      analysisId: captured.analysisId,
      birth: captured.birth,
      asOf: captured.asOf,
      methodology: captured.methodology,
      chart: captured.chart
    },
    career: captured.career,
    dasha: captured.dasha,
    evidence: captured.career.evidence
  };
}

import {
  createGoldenAcceptanceProductionPipeline,
  type GoldenAcceptanceProductionResult
} from '../../../acceptance/goldenAcceptanceProductionHarness';

export function buildPhase5bProductionFixture() {
  const production = createGoldenAcceptanceProductionPipeline('CAREER').run() as GoldenAcceptanceProductionResult;
  return {
    ...createPhase5bCanonicalFixture(production.productAnalysis),
    production,
    canonicalCareer: production.career,
    goldenReference: phase5bGoldenReference
  };
}

/** Synthetic projection variants, not independent astronomical calculations. */
export function buildPhase5bScenarios(base: ProductAnalysis) {
  const career = base.career;
  return {
    A: base,
    B: createPhase5bProjectionScenario({
      ...base, career: { ...career, expression: { ...career.expression, analysisStatus: 'EXECUTED', candidates: [] } }
    }),
    C: createPhase5bProjectionScenario({
      ...base, career: { ...career, expression: { analysisStatus: 'ABSENT' } }
    }),
    D: createPhase5bProjectionScenario({
      ...base, career: { ...career, d10: { ...career.d10, relationship: 'UNAVAILABLE' } }
    }),
    E: createPhase5bProjectionScenario({
      ...base, career: { ...career, activation: { ...career.activation, dasha: {
        ...career.activation.dasha, currentActivation: 'UNKNOWN'
      } } }
    })
  };
}
