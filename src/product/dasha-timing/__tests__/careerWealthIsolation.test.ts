import { describe, it, expect, vi } from 'vitest';
import * as wealthHierarchy from '../../life-analysis/dashaWealthHierarchy';
import { getWealthPeriodTimingActivations, buildNormalizedWealthTiming } from '../../../domain/interpretation/domainTimingAdapter';
import { indexDashaPeriodActivations } from '../../life-analysis/dashaHierarchyUtils';
import { buildDashaTimingViewModel } from '../buildDashaTimingViewModel';
import { makeCareerDashaProjectionFixture } from './careerDashaProjectionFixture';

describe('E-04E Wealth isolation', () => {
  it('preserves the existing four-dimension Wealth contract independently', async () => {
    const { input, canonical } = await makeCareerDashaProjectionFixture();
    const { md, ad, pd } = indexDashaPeriodActivations(getWealthPeriodTimingActivations(input.wealthTiming));
    if (!md || !ad || !pd) throw new Error('Expected real three-level Wealth input');
    const expected = wealthHierarchy.synthesizeWealthDashaHierarchy(md, ad, pd);
    const spy = vi.spyOn(wealthHierarchy, 'synthesizeWealthDashaHierarchy');
    try {
      const withCareer = buildDashaTimingViewModel(input);
      const withoutCareer = buildDashaTimingViewModel({ ...input, canonicalCareerDasha: undefined, careerTiming: undefined });
      expect(spy).toHaveBeenCalledTimes(2);
      expect(withCareer.wealthHierarchy).toEqual(expected);
      expect(withoutCareer.wealthHierarchy).toEqual(expected);
      expect(withCareer.wealth).toEqual(buildNormalizedWealthTiming(input.wealthTiming, input.temporalState.asOf));
      expect(withoutCareer.wealth).toEqual(withCareer.wealth);
      const withoutWealth = buildDashaTimingViewModel({ ...input, wealthTiming: undefined });
      expect(withoutWealth.canonicalCareerDasha).toBe(canonical);
      expect(withoutWealth.wealthHierarchy).toBeUndefined();
      expect(withoutWealth.wealth).toBeUndefined();
    } finally { spy.mockRestore(); }
  });
});
