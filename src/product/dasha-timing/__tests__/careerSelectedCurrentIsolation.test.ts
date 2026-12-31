import { describe, it, expect, vi } from 'vitest';
import { createAppController } from '../../../app/AppController';
import { INITIAL_APP_STATE, type AppState } from '../../../app/AppState';
import { buildDashaTimingViewModel } from '../buildDashaTimingViewModel';
import { makeCareerDashaProjectionFixture } from './careerDashaProjectionFixture';

describe('E-04E selected/current isolation', () => {
  it('retains baseline A across selection B, C, and return to A', async () => {
    const { run, service, input, canonical } = await makeCareerDashaProjectionFixture();
    const initial = buildDashaTimingViewModel(input);
    const report = input.temporalState.dashaInterpretation!;
    const activeMd = report.mahadashas.find(m => m.periodId === canonical.canonical.md.periodId);
    const activeAd = activeMd?.antardashas.find(a => a.periodId === canonical.canonical.ad.periodId);
    if (!activeMd?.periodId || !activeAd?.periodId) throw new Error('Expected canonical active MD/AD');
    const pairs = report.mahadashas.slice(1).flatMap(md => md.antardashas.map(ad => ({ md, ad })))
      .filter(pair => pair.md.periodId && pair.ad.periodId && pair.ad.periodId !== activeAd.periodId);
    const b = pairs[0];
    const c = pairs.find(pair => pair.ad.planet === b.ad.planet && pair.ad.periodId !== b.ad.periodId);
    if (!c) throw new Error('Expected distinct real periods sharing a planet');
    for (const { md, ad } of [b, c, { md: activeMd, ad: activeAd }]) {
      const result = await service.selectPeriodForRun(run.snapshot, md.periodId!, ad.periodId!, false);
      expect(result.selectedPeriod?.status).toBe('OK');
      if (result.selectedPeriod?.status !== 'OK') throw new Error('Expected selected result');
      expect(result.selectedPeriod.synthesis.period.periodIdentity?.antardasha.periodId).toBe(ad.periodId);
      const selected = result.selectedPeriod.synthesis.career.canonicalDashaProjection;
      expect(selected).toBeDefined();
      expect(selected?.scope).toBe('SELECTED');
      expect(selected?.canonical.ad.periodId).toBe(ad.periodId);
      expect(selected?.timing.pratyantardasha).toBeUndefined();
      expect(selected?.timing.missingPratyantardasha).toBeDefined();
      expect(selected?.finalSynthesis).toBeUndefined();
      expect(result.career).toEqual(run.analysis.career);
      expect(result.wealth).toEqual(run.analysis.wealth);
      expect(result.dasha.current).toEqual(run.analysis.dasha.current);
      const vm = buildDashaTimingViewModel(input);
      expect(vm.canonicalCareerDasha).toBe(canonical);
      expect(vm.canonicalCareerDasha?.finalSynthesis).toBe(canonical.finalSynthesis);
      expect(vm.current).toEqual(initial.current);
      expect(vm.wealth).toEqual(initial.wealth);
      expect(vm.wealthHierarchy).toEqual(initial.wealthHierarchy);
    }
  });
  it('retries projection from exactly the retained run, without a second analysis', async () => {
    const { run, service, canonical } = await makeCareerDashaProjectionFixture();
    const analyze = vi.spyOn(service, 'analyzeRun').mockResolvedValue(run);
    let state: AppState = { ...INITIAL_APP_STATE };
    const project = vi.fn(buildDashaTimingViewModel).mockImplementationOnce(() => {
      throw new Error('Projection-only failure');
    });
    const controller = createAppController(update => {
      state = typeof update === 'function' ? update(state) : update;
    }, service, project);
    await controller.analyze(run.snapshot.birthDetails);
    expect(state.productAnalysis.analysis).toBe(run.analysis);
    expect(state.dashaTimingProjectionError).toBe('Projection-only failure');
    await controller.retryDashaTiming();
    expect(analyze).toHaveBeenCalledOnce();
    expect(project).toHaveBeenCalledTimes(2);
    expect(project.mock.calls[0][0].canonicalCareerDasha).toBe(canonical);
    expect(project.mock.calls[1][0].canonicalCareerDasha).toBe(canonical);
    expect(state.dashaTimingViewModel?.canonicalCareerDasha).toBe(canonical);
    expect(state.productAnalysis.analysis).toBe(run.analysis);
    analyze.mockRestore();
  });
});
