import { describe, it, expect, vi } from 'vitest';
import * as compatibility from '../../life-analysis/dashaCareerHierarchy';
import * as utils from '../../life-analysis/dashaHierarchyUtils';
import { mapCanonicalCareerPeriods } from '../../analysis/productAnalysisMapper';
import { buildDashaTimingViewModel } from '../buildDashaTimingViewModel';
import { makeCareerDashaProjectionFixture } from './careerDashaProjectionFixture';

describe('E-04E Career consumer parity', () => {
  it('preserves every E-04B field and matches ProductAnalysis without another resolver', async () => {
    const { input, canonical, run } = await makeCareerDashaProjectionFixture();
    const legacy = vi.spyOn(compatibility, 'synthesizeCareerDashaHierarchy');
    const combine = vi.spyOn(utils, 'combineTimingHierarchy');
    try {
      const timing = buildDashaTimingViewModel({ ...input, wealthTiming: undefined,
        careerTiming: { ...input.careerTiming, timingActivations: input.careerTiming.timingActivations?.map(row => ({ ...row, effect: row.effect === 'CHALLENGES' ? 'ACTIVATES' as const : 'CHALLENGES' as const })) } });
      expect(timing.canonicalCareerDasha).toBe(canonical);
      expect(timing.career).toBe(canonical.timing);
      expect(timing.careerHierarchy).toBeUndefined();
      expect(legacy).not.toHaveBeenCalled();
      expect(combine).not.toHaveBeenCalled();
      const actual = run.analysis.career.activation.dasha.periods;
      const projected = mapCanonicalCareerPeriods(canonical.timing);
      expect(actual).toHaveLength(projected.length);
      for (const row of projected) {
        const owner = actual.find(x => x.level === row.level);
        expect(owner).toMatchObject({
          periodId: row.periodId,
          planet: row.planet, role: row.role, canonicalRole: row.canonicalRole, effect: row.effect, direction: row.direction,
          strength: row.strength, assessment: row.assessment, semanticStatus: row.semanticStatus,
          canonicalEvidenceIds: row.canonicalEvidenceIds, evidenceOccurrenceIds: row.evidenceOccurrenceIds,
          diagnostics: row.diagnostics
        });
        expect(owner?.parentPeriodId).toBe(row.parentPeriodId);
        expect(owner?.start).toBe(row.start);
        expect(owner?.end).toBe(row.end);
      }
      expect(timing.canonicalCareerDasha?.canonical.hierarchy).toBe(canonical.canonical.hierarchy);
      expect(run.analysis.career.activation.dasha.canonicalOverallEffect).toBe(canonical.canonical.overallEffect);
    } finally { legacy.mockRestore(); combine.mockRestore(); }
  });
});
