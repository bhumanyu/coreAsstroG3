import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import i18n from '../../../i18n/i18n';
import type { DashaPeriodViewModel } from '../../../product/analysis/dashaViewModel';
import { DashaPeriodCard } from '../DashaPeriodCard';
import { formatDashaDate, formatDashaLevel } from '../dashaFormat';

const period: DashaPeriodViewModel = { level: 'MD', planet: 'Jupiter', start: null, end: null,
  role: 'PRIMARY', direction: 'NEUTRAL', statement: 'Supplied statement', available: true, effect: 'ACTIVATES', evidenceIds: ['evidence-1'] };
beforeEach(async () => { await i18n.changeLanguage('en'); });

it('renders missing dates safely and preserves independent role, direction and evidence', () => {
  render(<DashaPeriodCard period={period} />);
  expect(screen.getAllByText('Not available')).toHaveLength(2);
  expect(screen.getByText('Primary Driver')).toBeInTheDocument();
  expect(screen.getByText('Neutral')).toBeInTheDocument();
  expect(screen.getByText('Supplied statement')).toBeInTheDocument();
  const evidence = screen.getByText('evidence-1');
  expect(evidence.closest('details')).not.toHaveAttribute('open');
  expect(screen.getByText('Evidence references (1)')).toBeInTheDocument();
  expect(screen.getByText('Role:').closest('.sr-only')).toBeTruthy();
  expect(screen.getByText('Direction:').closest('.sr-only')).toBeTruthy();
  expect(screen.getByText('Effect:').closest('.sr-only')).toBeTruthy();
});
it('handles challenging direction and missing evidence without fabricating references', () => {
  render(<DashaPeriodCard period={{ ...period, direction: 'CHALLENGE', evidenceIds: undefined }} />);
  expect(screen.getByText('Challenging')).toBeInTheDocument();
  expect(screen.getByText('No evidence references supplied')).toBeInTheDocument();
});
it('localizes title-case planet names and date fallbacks in Hindi', async () => {
  try {
    await i18n.changeLanguage('hi');
    render(<DashaPeriodCard period={period} />);
    expect(screen.getByText('बृहस्पति')).toBeInTheDocument();
    expect(screen.queryByText('Jupiter')).toBeNull();
    expect(formatDashaDate('invalid')).toBe(i18n.t('common:notAvailable'));
    expect(formatDashaLevel()).toBe(i18n.t('common:notAvailable'));
  } finally { await i18n.changeLanguage('en'); }
});
it('rejects invalid calendar dates rather than displaying raw input', () => {
  expect(formatDashaDate('2026-02-30')).toBe('Not available');
  expect(formatDashaDate('bad')).toBe('Not available');
  expect(formatDashaDate('2026-04-01')).toBe('Apr 1, 2026');
});

it.each(['INTERNAL_UNKNOWN_EFFECT', '__proto__', 'unexpected effect'])('fails closed for unexpected effect %s', effect => {
  render(<DashaPeriodCard period={{ ...period, start: '2026-01-01', end: '2026-02-01', effect }} />);
  expect(screen.queryByText(effect)).toBeNull();
  expect(screen.getByText('Not available')).toBeInTheDocument();
});
it('localizes compact evidence count and retains IDs in a disclosure', async () => {
  const previous = i18n.resolvedLanguage;
  try {
    await i18n.changeLanguage('en');
    const { rerender } = render(<DashaPeriodCard period={{ ...period, evidenceIds: ['id-a', 'id-b'] }} />);
    const summary = screen.getByText('Evidence references (2)');
    expect(summary.closest('details')).not.toHaveAttribute('open');
    fireEvent.click(summary);
    expect(summary.closest('details')).toHaveAttribute('open');
    await i18n.changeLanguage('hi');
    rerender(<DashaPeriodCard period={{ ...period, evidenceIds: ['id-a', 'id-b'] }} />);
    expect(screen.getByText('साक्ष्य संदर्भ (2)')).toBeInTheDocument();
    expect(screen.getByText('id-a').closest('details')).toBeTruthy();
  } finally { await i18n.changeLanguage(previous || 'en'); }
});

it('exposes evidence IDs through a localized keyboard-operable disclosure', async () => {
  const user = userEvent.setup();
  const previous = i18n.resolvedLanguage;
  const evidenceIds = ['ev-secret-alpha', 'ev-secret-beta'];
  const periodWithEvidence: DashaPeriodViewModel = {
    ...period,
    start: '2026-01-01',
    end: '2026-02-01',
    evidenceIds
  };
  try {
    await i18n.changeLanguage('en');
    const view = render(<DashaPeriodCard period={periodWithEvidence} />);
    let summary = screen.getByText('Evidence references (2)');
    let details = summary.closest('details') as HTMLElement;

    expect(summary.tagName).toBe('SUMMARY');
    expect(summary.tabIndex).toBe(0);
    expect(summary).toHaveAccessibleName('Evidence references (2)');
    expect(summary).not.toHaveAccessibleName('Details');
    await user.tab();
    expect(summary).toHaveFocus();
    expect(details).not.toHaveAttribute('open');

    for (const evidenceId of evidenceIds) {
      const entry = within(details).getByText(evidenceId);
      expect(entry.closest('details')).toBe(details);
      expect(entry).not.toBeVisible();
    }

    fireEvent.click(summary);
    expect(details).toHaveAttribute('open');
    for (const evidenceId of evidenceIds) {
      expect(within(details).getByText(evidenceId)).toBeVisible();
    }
    fireEvent.click(summary);
    expect(details).not.toHaveAttribute('open');

    await i18n.changeLanguage('hi');
    view.rerender(<DashaPeriodCard period={periodWithEvidence} />);
    summary = screen.getByText('साक्ष्य संदर्भ (2)');
    expect(summary).toHaveAccessibleName('साक्ष्य संदर्भ (2)');
    expect(summary).not.toHaveAccessibleName('Details');
  } finally {
    await i18n.changeLanguage(previous || 'en');
  }
});
