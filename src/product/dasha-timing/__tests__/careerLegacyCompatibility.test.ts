import { describe, it, expect, vi } from 'vitest';
import * as legacy from '../../life-analysis/dashaCareerHierarchy';
import { buildDashaTimingViewModel } from '../buildDashaTimingViewModel';
import { makeCareerDashaProjectionFixture } from './careerDashaProjectionFixture';

describe('E-04E historical DTO compatibility', () => {
  it('retains historical data without inventing canonical identity or hierarchy', async () => {
    const { input, canonical } = await makeCareerDashaProjectionFixture();
    const historical = { status: 'AVAILABLE' as const, mahadasha: { effect: 'CHALLENGES' as const, evidenceIds: [] } };
    const spy = vi.spyOn(legacy, 'synthesizeCareerDashaHierarchy');
    try {
      const old = buildDashaTimingViewModel({ ...input, canonicalCareerDasha: undefined, careerTiming: historical });
      expect(old.canonicalCareerDasha).toBeUndefined();
      expect(old.careerDashaState?.state).toBe('MISSING');
      expect(old.careerHierarchy).toBeUndefined();
      expect(old.career).toBe(historical);
      expect(old.career?.mahadasha?.periodId).toBeUndefined();
      const current = buildDashaTimingViewModel({ ...input, careerTiming: historical });
      expect(current.career).toBe(canonical.timing);
      expect(current.canonicalCareerDasha).toBe(canonical);
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
});
