import { describe, it, expect } from 'vitest';
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { CareerTimingCard } from '../../../components/dashaTiming/CareerTimingCard';
import i18n from '../../../i18n/i18n';
import { careerDashaPeriodLabels, careerDashaProjectionStateLabel, careerDashaTraceLabels } from '../careerDashaTimingPresentation';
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
  it('shows unavailable role/direction and insufficient evidence without adverse badge styling', async () => {
    const { canonical } = await makeCareerDashaProjectionFixture();
    const previous = i18n.language;
    try {
      await i18n.changeLanguage('en');
      const period = { ...canonical.timing.mahadasha!, role: undefined,
        direction: 'UNAVAILABLE' as const, effect: 'INSUFFICIENT_DATA' as const };
      // Historical timing DTO, not a manufactured canonical assessment.
      render(React.createElement(CareerTimingCard, {
        timing: { status: 'AVAILABLE', mahadasha: period },
        // Legacy-only card without a canonical state marker.
      }));
      const t = i18n.getFixedT('en', 'enums');
      expect(screen.getByText(t('activationEffect.INSUFFICIENT_DATA')).className).not.toContain('rose');
      expect(screen.getByText((text) => text.includes(t('productEvidenceRole.UNAVAILABLE')) &&
        text.includes(t('productDirection.UNAVAILABLE')))).toBeDefined();
    } finally { await i18n.changeLanguage(previous); }
  });
});

describe('E-04E review: canonical card states', () => {
  it.each(['UNAVAILABLE', 'INVALID', 'UNASSESSED', 'MISSING'] as const)(
    'shows %s without misleading legacy or canonical period rows', async state => {
      const { canonical } = await makeCareerDashaProjectionFixture();
      const previous = i18n.language;
      try {
        await i18n.changeLanguage('en');
        const diagnostics = ['C9_TEMPORAL_UNAVAILABLE'];
        render(React.createElement(CareerTimingCard, {
          canonical: state === 'MISSING' ? undefined : canonical,
          timing: canonical.timing,
          projectionState: { state, diagnostics }
        }));
        expect(screen.getByText(careerDashaProjectionStateLabel(state, 'en'))).toBeDefined();
        expect(screen.getByText(careerDashaTraceLabels('en').diagnostics)).toBeDefined();
        expect(screen.getByText(diagnostics[0])).toBeDefined();
        expect(screen.queryByText('MD • Mahadasha')).toBeNull();
        expect(screen.queryByText(i18n.getFixedT('en', 'dasha')('timing.hierarchicalSynthesis'))).toBeNull();
      } finally { cleanup(); await i18n.changeLanguage(previous); }
    }
  );

  it('uses role-specific TRIGGER copy in both languages', async () => {
    const { canonical } = await makeCareerDashaProjectionFixture();
    for (const language of ['en', 'hi']) {
      const t = i18n.getFixedT(language, 'enums');
      const labels = careerDashaPeriodLabels(t, { ...canonical.timing.mahadasha!, role: 'TRIGGER' }, language);
      expect(labels.role).toBe(language === 'en' ? 'Activation trigger' : 'सक्रियण का संकेतक');
      expect(labels.role).not.toBe(t('transitEffect.TRIGGER'));
    }
  });
});
