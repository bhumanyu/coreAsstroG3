import { describe, it, expect } from 'vitest';
import i18n from '../../../i18n/i18n';
import { careerDashaPeriodLabels, careerDashaProjectionStateLabel } from '../careerDashaTimingPresentation';
import { classifyCareerDashaProjectionState } from '../buildDashaTimingViewModel';
import { coverageCases, makeCareerDashaProjectionFixture } from './careerDashaProjectionFixture';

describe('E-04E localization parity', () => {
  it('renders distinct labels for the same seven semantic states in both locales', async () => {
    const { canonical } = await makeCareerDashaProjectionFixture();
    const states = coverageCases();
    for (const lng of ['en', 'hi']) {
      const labels = states.map(([state, value]) => {
        expect(classifyCareerDashaProjectionState(value)).toBe(state);
        return careerDashaProjectionStateLabel(state, lng);
      });
      expect(new Set(labels).size).toBe(7);
      expect(labels.every(Boolean)).toBe(true);
      const period = { ...canonical.timing.mahadasha!, role: undefined, direction: 'UNAVAILABLE' as const };
      const presentation = careerDashaPeriodLabels(i18n.getFixedT(lng, 'enums'), period);
      expect(presentation.direction).toBe(i18n.getFixedT(lng, 'enums')('productDirection.UNAVAILABLE'));
      expect(presentation.role).toBe(i18n.getFixedT(lng, 'enums')('productEvidenceRole.UNAVAILABLE'));
      expect(presentation.role).not.toBe(i18n.getFixedT(lng, 'enums')('productEvidenceRole.NEUTRAL'));
    }
  });
});
