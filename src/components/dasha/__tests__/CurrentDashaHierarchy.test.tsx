import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../../i18n/i18n';
import type { DashaPeriodViewModel } from '../../../product/analysis/dashaViewModel';
import { formatDashaDate } from '../dashaFormat';
import { CurrentDashaHierarchy } from '../CurrentDashaHierarchy';

const periods: DashaPeriodViewModel[] = [
  { level: 'MD', planet: 'Jupiter', start: '2020-01-01', end: '2036-01-01', role: 'PRIMARY', direction: 'NEUTRAL', statement: null, available: true },
  { level: 'AD', planet: 'Saturn', start: '2024-01-01', end: '2026-01-01', role: 'MODIFIER', direction: 'CHALLENGE', statement: null, available: true },
  { level: 'PD', planet: 'Mercury', start: '2025-01-01', end: '2025-06-01', role: 'REFINEMENT', direction: 'NEUTRAL', statement: null, available: true }
];

describe('current hierarchy presentation', () => {
  beforeEach(async () => { await i18n.changeLanguage('en'); });
  it('nests MD, AD and PD in canonical level order', () => {
    render(<CurrentDashaHierarchy hierarchy={[periods[2], periods[0], periods[1]]} availability="AVAILABLE" />);
    const md = screen.getByTestId('dasha-level-MD');
    const ad = within(md).getByTestId('dasha-level-AD');
    const pd = within(ad).getByTestId('dasha-level-PD');
    expect(within(md).getByText('Jupiter')).toBeInTheDocument();
    expect(within(ad).getByText('Saturn')).toBeInTheDocument();
    expect(within(pd).getByText('Mercury')).toBeInTheDocument();
  });
  it.each([
    { present: ['MD', 'AD'] },
    { present: ['MD', 'PD'] },
    { present: ['AD', 'PD'] },
    { present: ['MD'] },
    { present: ['AD'] },
    { present: ['PD'] }
  ])('retains actual periods and neutral placeholders for $present', ({ present }) => {
    render(<CurrentDashaHierarchy hierarchy={periods.filter(period => present.includes(period.level))} availability="PARTIAL" />);
    const region = screen.getByRole('region', { name: 'Current Dasha Hierarchy' });
    const md = within(region).getByRole('group', { name: 'Mahadasha (MD)' });
    const ad = within(md).getByRole('group', { name: 'Antardasha (AD)' });
    const pd = within(ad).getByRole('group', { name: 'Pratyantardasha (PD)' });
    const groups = { MD: md, AD: ad, PD: pd };
    for (const period of periods) {
      const ownContent = groups[period.level].firstElementChild as HTMLElement;
      if (present.includes(period.level)) {
        expect(within(ownContent).getByText(period.planet!)).toBeInTheDocument();
        expect(within(ownContent).getByText(formatDashaDate(period.start))).toBeInTheDocument();
        expect(within(ownContent).getByText(formatDashaDate(period.end))).toBeInTheDocument();
      } else {
        expect(within(ownContent).getByText('Period not available')).toBeInTheDocument();
        expect(ownContent.className).not.toMatch(/rose|danger/);
      }
    }
    expect(screen.getAllByText('Period not available')).toHaveLength(3 - present.length);
    expect(screen.getByText('Partial')).toBeInTheDocument();
  });
  it('shows an unavailable state when no periods exist', () => {
    render(<CurrentDashaHierarchy hierarchy={[]} availability="UNAVAILABLE" />);
    expect(screen.queryByTestId('dasha-level-MD')).toBeNull();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
  });
});
