import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import i18n from '../../../i18n/i18n';
import { CareerInsights } from '../../../components/career/CareerInsights';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { G02_CHALLENGING_DASHA, GOLDEN_TEST_METHODOLOGY } from '../../../domain/career/__tests__/golden/goldenCareerFixtures';
import { BOKARO_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createProductAnalysisService, type ProductAnalysisRun } from '../productAnalysisService';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';

describe('PR-145 BOKARO G02 canonical producer integration', () => {
  let run: ProductAnalysisRun;
  beforeAll(async () => {
    const context = createAnalysisContext({
      asOf: G02_CHALLENGING_DASHA.asOf,
      methodology: GOLDEN_TEST_METHODOLOGY
    });
    // Default service dependencies: actual horoscope, temporal state, both
    // interpreters, life-analysis projection and ProductAnalysis mapper.
    // No test DTO or period/evidence relationship is constructed here.
    run = await createProductAnalysisService().analyzeRun(BOKARO_BIRTH_DETAILS, {
      context, includeAiExplanation: false
    });
    expect(run.analysis.status).not.toBe('ERROR');
    expect(run.snapshot.pipelineState?.temporalState).toBeDefined();
  }, 120000);

  function canonical() {
    const career = run.snapshot.pipelineState?.career;
    const dasha = career?.conclusionData?.internalArtifacts?.canonicalDashaAnalysis;
    if (!career || !dasha?.hierarchy) throw new Error('G02 missing real C9 producer hierarchy');
    return { career, dasha, hierarchy: dasha.hierarchy };
  }

  function project(language = 'en', analysis = run.analysis) {
    const vm = selectCareerViewModel(analysis, resolveUserFacingCopy(language));
    return { vm, model: selectCareerInsightsViewModel(analysis, vm, { language }) };
  }

  it('preserves emitted canonical period-row occurrence IDs across the timing adapter and product mapper', () => {
    const { career, dasha } = canonical();
    const timing = run.snapshot.pipelineState?.analysis?.careerDetail?.timing;
    const product = run.analysis.career;
    const { vm } = project();
    for (const level of ['MD', 'AD', 'PD'] as const) {
      const emitted = career.evidence.filter(e => e.source === 'DASHA' && e.phase === 'DASHA_ACTIVATION' && e.timing?.level === level);
      expect(emitted.length, level).toBeGreaterThan(0);
      const expected = emitted.map(e => e.id).sort((a, b) => a.localeCompare(b));
      const canonicalRows = dasha.evidence.filter(e => e.level === level);
      for (const row of canonicalRows) {
        // Aggregate C9 row identity is distinct from hierarchy evidence IDs.
        expect(emitted.some(e => e.id === row.id ||
          e.id === row.id + ':SUPPORTING' || e.id === row.id + ':CHALLENGING')).toBe(true);
      }
      const lifePeriod = level === 'MD' ? timing?.mahadasha : level === 'AD' ? timing?.antardasha : timing?.pratyantardasha;
      expect(lifePeriod?.evidenceIds).toEqual(expected);
      expect(product.activation.dasha.periods.find(p => p.level === level)?.evidenceIds).toEqual(expected);
      expect(vm.dasha.periods.find(p => p.level === level)?.evidenceIds).toEqual(expected);
      for (const id of expected) {
        expect(product.evidence.some(e => e.id === id)).toBe(true);
        expect(vm.evidence.some(e => e.id === id)).toBe(true);
      }
    }
  });

  it('requires the actual hierarchy occurrences to survive the production path verbatim', () => {
    const { hierarchy } = canonical();
    const product = run.analysis.career;
    for (const level of ['MD', 'AD', 'PD'] as const) {
      const activation = level === 'MD' ? hierarchy.md : level === 'AD' ? hierarchy.ad : hierarchy.pd;
      const ids = activation.evidence.map(e => e.id);
      expect(ids.length, level).toBeGreaterThan(0);
      const period = product.activation.dasha.periods.find(p => p.level === level);
      expect(period, level).toBeDefined();
      for (const id of ids) {
        expect.soft(product.evidence.some(e => e.id === id), level + ' missing occurrence ' + id).toBe(true);
        expect.soft(period?.evidenceIds.includes(id), level + ' missing link ' + id).toBe(true);
        for (const other of product.activation.dasha.periods.filter(p => p.level !== level)) {
          const otherActivation = other.level === 'MD' ? hierarchy.md : other.level === 'AD' ? hierarchy.ad : hierarchy.pd;
          if (!otherActivation.evidence.some(e => e.id === id)) {
            expect.soft(other.evidenceIds).not.toContain(id);
          }
        }
      }
    }
  });

  function adverseId() {
    const { dasha, hierarchy } = canonical();
    const adverse = hierarchy.md.evidence.find(e => e.role === 'PLANETARY_CONDITION' && /weak condition/i.test(e.statement));
    if (!adverse) throw new Error('G02 missing adverse MD occurrence');
    expect(dasha.md.conditionAssessment).toBe('FULL');
    expect(['WEAK', 'AFFLICTED']).toContain(dasha.md.reason?.condition);
    expect(adverse.direction).toBe('CHALLENGE');
    return adverse.id;
  }

  it('requires the actual adverse MD occurrence to reach the selector without manual linkage', () => {
    const id = adverseId();
    const { model } = project();
    const factor = model.challenges.factors.find(f => f.evidence.id === id);
    expect(factor).toBeDefined();
    expect(factor).toMatchObject({ eligibility: 'DISPLAYABLE', neutralCopy: false });
    expect(factor?.evidence.explanation.text).toContain('weak condition');
  });

  it.each(['en', 'hi'])('renders the real authorized adverse factor in %s with locale-safe copy', async language => {
    await i18n.changeLanguage(language);
    const id = adverseId();
    const { model } = project(language);
    const factor = model.challenges.factors.find(f => f.evidence.id === id);
    expect(factor).toBeDefined();
    expect(factor?.neutralCopy).toBe(false);
    if (!factor) throw new Error('G02 adverse hierarchy occurrence did not reach Insights: ' + id);
    const { container } = render(<CareerInsights model={model} onOpenDetailedAnalysis={() => undefined} onOpenTechnicalEvidence={() => undefined} />);
    const titles = screen.getAllByText(factor.evidence.title.text, { exact: true });
    const card = titles.map(t => t.closest('li')).find(li => li?.textContent?.includes(language === 'hi' ? 'अनुपलब्ध' : factor.evidence.explanation.text));
    expect(card).toBeDefined();
    if (language === 'hi') {
      expect(factor.evidence.title.text).toMatch(/[\u0900-\u097f]/);
      expect(factor.evidence.explanation.localeAvailable).toBe(false);
      expect(card).not.toHaveTextContent(factor.evidence.explanation.text);
      expect(card).toHaveTextContent('अनुपलब्ध');
    } else {
      expect(factor.evidence.explanation.localeAvailable).toBe(true);
      expect(card).toHaveTextContent(factor.evidence.explanation.text);
    }
    expect(container.textContent).not.toContain(id);
    for (const diagnostic of model.suppressionDiagnostics) {
      expect(container.textContent).not.toContain(diagnostic.reason);
      expect(container.textContent).not.toContain(diagnostic.evidenceId);
    }
  });

  it('keeps first-wins occurrence identity, existing source suppression and C11/P4 authority', () => {
    const { vm, model } = project();
    const ids = vm.evidence.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const visible = [...model.strengths.factors, ...model.challenges.factors].map(f => f.evidence.id);
    expect(new Set(visible).size).toBe(visible.length);
    expect(visible.every(id => ids.includes(id))).toBe(true);
    expect(model.outlook.finalStatus).toBe(run.analysis.career.synthesis?.finalStatus);
    expect(model.outlook.confidence).toBe(run.analysis.career.synthesis?.confidence);
    expect(model.outlook.p4Explainable).toBe(vm.interpretationStates.p4Explainable);
    expect(model.outlook.p4SourcesSufficient).toBe(vm.interpretationStates.p4SourcesSufficient);
    expect(model.outlook).not.toHaveProperty('headline');
    const timeline = vm.eventTimeline;
    if (!timeline) expect(model.eventTimelineState).toBe('ABSENT');
    else if (timeline.status === 'UNAVAILABLE') expect(model.eventTimelineState).toBe('UNAVAILABLE');
  });
});
