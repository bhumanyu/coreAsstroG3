import React from 'react';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { expect, it } from 'vitest';
import i18n from '../../../i18n/i18n';
import type { DashaHeroViewModel } from '../../../product/analysis/dashaViewModel';
import { DashaHero } from '../DashaHero';
import { dashaWarningKey } from '../dashaWarnings';

const hero: DashaHeroViewModel = { availability: 'AVAILABLE', status: 'READY', asOf: '2026-06-01', currentPeriodLabel: 'Jupiter', mdPlanet: 'Jupiter', adPlanet: 'Saturn', pdPlanet: 'Mercury',
  summary: 'Mahadasha: JUPITER', warnings: [{ code: 'UNKNOWN_INTERNAL', message: 'Internal diagnostic secret terminology' }, { code: 'WEALTH_EVIDENCE_RULE_FAILED', message: 'Raw rule failure' }] };
it('shows approved labels and generic fallback, with raw codes, messages and summary only in collapsed technical details', async () => {
  const previous = i18n.resolvedLanguage;
  try {
    await i18n.changeLanguage('en');
    const { rerender, container } = render(<DashaHero hero={hero} />);
    expect(screen.getByText('Some analysis details require additional review.')).toBeInTheDocument();
    expect(screen.getByText('Some wealth evidence could not be assessed.')).toBeInTheDocument();
    expect(screen.getByText('2 notices')).toBeInTheDocument();
    const disclosure = container.querySelector('details')!;
    expect(disclosure).not.toHaveAttribute('open');
    expect(within(disclosure).getByText('UNKNOWN_INTERNAL')).toBeInTheDocument();
    expect(within(disclosure).getByText(/Internal diagnostic secret terminology/)).toBeInTheDocument();
    expect(within(disclosure).getByText('Mahadasha: JUPITER')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Technical analysis details'));
    expect(disclosure).toHaveAttribute('open');
    await i18n.changeLanguage('hi');
    rerender(<DashaHero hero={hero} />);
    expect(screen.getByText('विश्लेषण के कुछ विवरणों की अतिरिक्त समीक्षा आवश्यक है।')).toBeInTheDocument();
    expect(screen.getByText('धन संबंधी कुछ साक्ष्यों का आकलन नहीं हो सका।')).toBeInTheDocument();
  } finally { await i18n.changeLanguage(previous || 'en'); }
});
it('fails closed for unapproved warning codes', () => {
  expect(dashaWarningKey({ code: '__proto__' })).toBe('warnings.generic');
  expect(dashaWarningKey({ code: 'CW05_DASHA_EFFECT_INCONSISTENT' })).toBe('warnings.CW05_DASHA_EFFECT_INCONSISTENT');
});
