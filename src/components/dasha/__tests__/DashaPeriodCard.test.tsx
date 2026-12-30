import React from 'react';
import { render, screen } from '@testing-library/react';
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
  expect(screen.getByText('evidence-1')).toBeInTheDocument();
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
