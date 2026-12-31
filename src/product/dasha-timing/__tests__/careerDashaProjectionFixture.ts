import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { ProductAnalysisService } from '../../analysis/productAnalysisService';
import { runLifeAnalysisProduct } from '../../life-analysis/lifeAnalysisProductService';
import type { CareerDashaProjectionFacts } from '../buildDashaTimingViewModel';

/** Real retained pipeline output; no generated test occurrence IDs or fabricated C9. */
export async function makeCareerDashaProjectionFixture() {
  const service = new ProductAnalysisService({ calculateHoroscope, runPipeline: runLifeAnalysisProduct });
  const run = await service.analyzeRun(CANONICAL_BIRTH_DETAILS, {
    asOf: new Date('2024-06-01T00:00:00.000Z'), includeAiExplanation: false
  });
  const pipeline = run.snapshot.pipelineState;
  const canonical = pipeline?.analysis?.careerDetail?.canonicalDashaProjection;
  if (!pipeline?.temporalState || !pipeline.career || !pipeline.wealth || !canonical || !canonical.finalSynthesis) {
    throw new Error('Expected real Career/Wealth snapshot with C9 and C11');
  }
  const input = {
    temporalState: pipeline.temporalState,
    horoscope: run.snapshot.horoscope,
    canonicalCareerDasha: canonical,
    careerTiming: pipeline.career,
    wealthTiming: pipeline.wealth
  };
  return { run, service, pipeline, canonical, input };
}

/** Declarative truth-table inputs to the presentation classifier, not fabricated C9 analyses.
 * Overlapping true flags explicitly prove precedence. */
export function coverageCases() {
  const full: CareerDashaProjectionFacts = {
    invalid: false, missing: false, unavailable: false, unassessed: false,
    partial: false, hasCanonicalEvidence: true
  };
  return [
    ['INVALID', { ...full, invalid: true, missing: true, unavailable: true, unassessed: true, partial: true }],
    ['MISSING', { ...full, missing: true, unavailable: true, unassessed: true, partial: true }],
    ['UNAVAILABLE', { ...full, unavailable: true, unassessed: true, partial: true }],
    ['UNASSESSED', { ...full, unassessed: true, partial: true, hasCanonicalEvidence: false }],
    ['PARTIALLY_RESOLVED', { ...full, partial: true, hasCanonicalEvidence: false }],
    ['ASSESSED_EMPTY', { ...full, hasCanonicalEvidence: false }],
    ['ASSESSED_AVAILABLE', full]
  ] as const;
}
