import { describe, it, expect } from 'vitest';
import { buildDashaTimingViewModel } from '../buildDashaTimingViewModel';
import { makeCareerDashaProjectionFixture } from './careerDashaProjectionFixture';

describe('E-04E C11 continuity', () => {
  it('preserves exact C11 conclusion, confidence, and reasons when the carrier is present or missing', async () => {
    const { input, canonical, run } = await makeCareerDashaProjectionFixture();
    const original = canonical.finalSynthesis;
    const serialized = JSON.stringify(original);
    const product = JSON.stringify(run.analysis.career);
    for (const value of [canonical, undefined]) {
      const vm = buildDashaTimingViewModel({ ...input, canonicalCareerDasha: value });
      expect(vm.canonicalCareerDasha?.finalSynthesis).toBe(value ? original : undefined);
      expect(JSON.stringify(original)).toBe(serialized);
      expect(JSON.stringify(run.analysis.career)).toBe(product);
    }
  });
});
