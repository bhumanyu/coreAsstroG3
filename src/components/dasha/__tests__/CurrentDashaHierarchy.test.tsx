import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../../i18n/i18n';
import type { DashaPeriodViewModel } from '../../../product/analysis/dashaViewModel';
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
  it.each([1, 2])('shows missing levels without adverse styling (%i supplied)', count => {
    render(<CurrentDashaHierarchy hierarchy={periods.slice(0, count)} availability="PARTIAL" />);
    expect(screen.getAllByText('Period not available')).toHaveLength(3-count);
    expect(screen.getByText('Partial')).toBeInTheDocument();
    screen.getAllByText('Period not available').forEach(node => expect(node.parentElement?.className).not.toMatch(/rose|danger/));
  });
  it('shows an unavailable state when no periods exist', () => {
    render(<CurrentDashaHierarchy hierarchy={[]} availability="UNAVAILABLE" />);
    expect(screen.queryByTestId('dasha-level-MD')).toBeNull();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
  });
});
