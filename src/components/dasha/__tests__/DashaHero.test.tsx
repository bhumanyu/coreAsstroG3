import React from 'react';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import i18n from '../../../i18n/i18n';
import type { DashaHeroViewModel } from '../../../product/analysis/dashaViewModel';
import { DashaHero } from '../DashaHero';
import { dashaWarningKey } from '../dashaWarnings';

const approvedWarningCodes = [
  'ANALYSIS_FAILED',
  'CAREER_EVIDENCE_IDENTITY_CONFLICT',
  'C11_DUPLICATE_EXPRESSION_MODE',
  'C11_UNRESOLVED_EVIDENCE_IDENTITY_KEY',
  'WEALTH_EVIDENCE_RULE_FAILED',
  'CW05_DASHA_EFFECT_INCONSISTENT',
  'CW05_DASHA_HIERARCHY_ROLES_INCONSISTENT'
] as const;

const baseHero: DashaHeroViewModel = {
  availability: 'AVAILABLE',
  status: 'READY',
  asOf: '2026-06-01',
  currentPeriodLabel: 'Jupiter',
  mdPlanet: 'Jupiter',
  adPlanet: 'Saturn',
  pdPlanet: 'Mercury'
};

const heroWithWarning = (code: string, message = 'Raw diagnostic detail'): DashaHeroViewModel => ({
  ...baseHero,
  warnings: [{ code, message }]
});

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const localizedWarning = (code: string) => i18n.t(`dasha:warnings.${code}`);

it('shows approved labels and generic fallback, with raw codes, messages and summary only in collapsed technical details', async () => {
  const previous = i18n.resolvedLanguage;
  const hero: DashaHeroViewModel = {
    ...baseHero,
    summary: 'Mahadasha: JUPITER',
    warnings: [
      { code: 'UNKNOWN_INTERNAL', message: 'Internal diagnostic secret terminology' },
      { code: 'WEALTH_EVIDENCE_RULE_FAILED', message: 'Raw rule failure' }
    ]
  };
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

it.each(approvedWarningCodes)('renders the localized label for approved warning %s in English and Hindi', async code => {
  const previous = i18n.resolvedLanguage;
  try {
    expect(dashaWarningKey({ code })).toBe(`warnings.${code}`);
    await i18n.changeLanguage('en');
    const view = render(<DashaHero hero={heroWithWarning(code)} />);
    expect(screen.getByText(localizedWarning(code))).toBeInTheDocument();

    await i18n.changeLanguage('hi');
    view.rerender(<DashaHero hero={heroWithWarning(code)} />);
    expect(screen.getByText(localizedWarning(code))).toBeInTheDocument();
  } finally {
    await i18n.changeLanguage(previous || 'en');
  }
});

it('keeps technical warning text out of primary copy until the details disclosure expands', async () => {
  const previous = i18n.resolvedLanguage;
  const code = 'WEALTH_EVIDENCE_RULE_FAILED';
  const message = 'Internal stack trace RULE_WEALTH_V2 evidenceId=ev_secret_payload';
  const messagePattern = new RegExp(escapeRegExp(message));
  try {
    await i18n.changeLanguage('en');
    const { container } = render(<DashaHero hero={heroWithWarning(code, message)} />);
    const summary = screen.getByText('Technical analysis details');
    const details = summary.closest('details') as HTMLElement;
    const primaryWarnings = container.querySelector('ul') as HTMLElement;

    expect(details).not.toHaveAttribute('open');
    expect(within(primaryWarnings).getByText(localizedWarning(code))).toBeInTheDocument();
    expect(within(primaryWarnings).queryByText(code)).not.toBeInTheDocument();
    expect(within(primaryWarnings).queryByText(messagePattern)).not.toBeInTheDocument();

    const rawMatches = screen.getAllByText(messagePattern);
    expect(rawMatches.length).toBeGreaterThan(0);
    for (const match of rawMatches) {
      expect(match.closest('details')).toBe(details);
      expect(match).not.toBeVisible();
    }
    expect(within(details).getByText(code)).not.toBeVisible();

    fireEvent.click(summary);
    expect(details).toHaveAttribute('open');
    expect(within(details).getByText(messagePattern)).toBeVisible();

    fireEvent.click(summary);
    expect(details).not.toHaveAttribute('open');
  } finally {
    await i18n.changeLanguage(previous || 'en');
  }
});

it('exposes technical details as a localized keyboard-operable disclosure', async () => {
  const user = userEvent.setup();
  const previous = i18n.resolvedLanguage;
  const hero: DashaHeroViewModel = {
    ...heroWithWarning('WEALTH_EVIDENCE_RULE_FAILED', 'Internal diagnostic payload'),
    summary: 'Internal pipeline summary'
  };
  try {
    await i18n.changeLanguage('en');
    const view = render(<DashaHero hero={hero} />);
    let summary = screen.getByText('Technical analysis details');
    let details = summary.closest('details') as HTMLElement;

    expect(summary.tagName).toBe('SUMMARY');
    expect(summary.tabIndex).toBe(0);
    expect(summary).toHaveAccessibleName('Technical analysis details');
    expect(summary).not.toHaveAccessibleName('Details');
    await user.tab();
    expect(summary).toHaveFocus();
    expect(details).not.toHaveAttribute('open');

    fireEvent.click(summary);
    expect(details).toHaveAttribute('open');
    fireEvent.click(summary);
    expect(details).not.toHaveAttribute('open');

    await i18n.changeLanguage('hi');
    view.rerender(<DashaHero hero={hero} />);
    summary = screen.getByText('तकनीकी विश्लेषण विवरण');
    expect(summary).toHaveAccessibleName('तकनीकी विश्लेषण विवरण');
    expect(summary).not.toHaveAccessibleName('Details');
  } finally {
    await i18n.changeLanguage(previous || 'en');
  }
});

it('fails closed for unapproved warning codes', () => {
  expect(dashaWarningKey({ code: '__proto__' })).toBe('warnings.generic');
  expect(dashaWarningKey({ code: 'CW05_DASHA_EFFECT_INCONSISTENT' })).toBe('warnings.CW05_DASHA_EFFECT_INCONSISTENT');
});
