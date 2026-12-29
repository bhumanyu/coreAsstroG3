import { describe, expect, it } from 'vitest';
import { BOKARO_BIRTH_DETAILS, VAISHALI_BIRTH_DETAILS, VARUN_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createProductAnalysisService } from '../productAnalysisService';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import type { CareerConclusionData } from '../../../domain/career/careerTypes';

describe('FIX-08 production wiring on existing repository charts (not methodology validation)', () => {
  it.each([
    { id: 'existing-chart-a', birth: BOKARO_BIRTH_DETAILS, asOf: '2040-01-01T00:00:00.000Z' },
    { id: 'existing-chart-b', birth: VARUN_BIRTH_DETAILS, asOf: '2026-01-01T00:00:00.000Z' },
    { id: 'existing-chart-c', birth: VAISHALI_BIRTH_DETAILS, asOf: '2026-01-01T00:00:00.000Z' }
  ])('$id distinguishes producer absence from qualification and preserves retained windows', async ({ birth, asOf }) => {
    const run = await createProductAnalysisService().analyzeRun(birth, {
      asOf, includeAiExplanation: false, includeSelectedPeriodAiExplanation: false
    });
    const conclusion = run.snapshot.pipelineState?.career?.conclusionData as CareerConclusionData;
    const producer = conclusion.careerEvents!;
    const timeline = conclusion.careerEventTimeline!;
    expect(producer).toBeDefined();
    expect(timeline).toBeDefined();
    expect(timeline.eventCandidates).toEqual([]);
    expect(timeline.taxonomy.every(rule => !rule.releaseEnabled)).toBe(true);
    expect(timeline.diagnostics).toEqual(expect.arrayContaining([...(producer.diagnostics ?? [])]));
    if (producer.events.length === 0) {
      expect(timeline.diagnostics).toContain('NO_P2_09B_SOURCE_WINDOWS_AVAILABLE');
      expect(producer.diagnostics?.length).toBeGreaterThan(0);
      expect(timeline.status).toBe('UNAVAILABLE');
    }
    const view = selectCareerViewModel(run.analysis);
    const insights = selectCareerInsightsViewModel(run.analysis, view);
    expect(insights.eventTimeline?.genericWindows.length).toBe(timeline.genericWindows.length);
    expect(timeline.observedOutcomeReportIds).toEqual([]);

  });
});
