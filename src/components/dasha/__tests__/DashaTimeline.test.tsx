import React from 'react';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashaTimeline } from '../DashaTimeline';
import { createTimelineDateFormatter, isSamePeriod, isCurrentPeriod, periodRelation } from '../dashaTimelineUtils';
import { makeTimelineFixture } from '../../../test/fixtures/dashaTimelinePresentation';
import i18n from '../../../i18n/i18n';

beforeEach(async () => { await i18n.changeLanguage('en'); });

describe('canonical timeline presentation', () => {
  it('initially expands current MD and AD, marks current periods, and supports keyboard toggles and local inspection', async () => {
    const user = userEvent.setup();
    render(<DashaTimeline viewModel={makeTimelineFixture()} />);
    const region = screen.getByRole('region', { name: 'Dasha timeline' });
    const md = within(region).getByRole('button', { name: 'Mahadasha — Jupiter' });
    const ad = within(region).getByRole('button', { name: 'Antardasha — Saturn' });
    const pd = within(region).getByRole('button', { name: 'Pratyantardasha — Mercury' });
    for (const button of [md, ad, pd]) expect(button).toHaveAttribute('aria-current', 'true');
    const collapse = within(region).getByRole('button', { name: 'Collapse Antardasha — Saturn' });
    expect(collapse).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(collapse.getAttribute('aria-controls')!)).toBeInTheDocument();
    collapse.focus();
    await user.keyboard('{Enter}');
    expect(within(region).queryByRole('button', { name: 'Pratyantardasha — Mercury' })).toBeNull();
    await user.keyboard(' ');
    expect(within(region).getByRole('button', { name: 'Pratyantardasha — Mercury' })).toBeInTheDocument();
    await user.click(md);
    const details = within(region).getByRole('region', { name: 'Timeline period details' });
    expect(within(details).getByText('16 years')).toBeInTheDocument();
    expect(within(details).getByText('Yes')).toBeInTheDocument();
    fireEvent.click(within(details).getByRole('button', { name: 'Clear timeline selection' }));
    expect(within(region).queryByRole('region', { name: 'Timeline period details' })).toBeNull();
  });
  it('does not invent children, duration, or index, or invoke the lower-level computer', () => {
    const vm = makeTimelineFixture();
    const computeSookshmas = vi.fn();
    const computePranas = vi.fn();
    render(<DashaTimeline viewModel={{ ...vm, timeline: { ...vm.timeline, subPeriodComputer: { computeSookshmas, computePranas } } }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Expand Mahadasha — Mars' }));
    expect(screen.getByText('Pratyantardasha periods are not available.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Antardasha — Sun' }));
    const details = screen.getByRole('region', { name: 'Timeline period details' });
    expect(within(details).queryByText('Supplied duration')).toBeNull();
    expect(computeSookshmas).not.toHaveBeenCalled();
    expect(computePranas).not.toHaveBeenCalled();
  });
  it('resets local selection and expansion when analysis identity changes', () => {
    const vm = makeTimelineFixture();
    const { rerender } = render(<DashaTimeline key="analysis-a" viewModel={vm} />);
    fireEvent.click(screen.getByRole('button', { name: 'Expand Mahadasha — Mars' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mahadasha — Mars' }));
    rerender(<DashaTimeline key="analysis-b" viewModel={vm} />);
    expect(screen.getByRole('button', { name: 'Expand Mahadasha — Mars' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('region', { name: 'Timeline period details' })).toBeNull();
  });
  it.each([
    ['UNREQUESTED', 'Timeline coverage has not been requested.'],
    ['COMPLETE', 'The requested timeline horizon is covered.'],
    ['TRUNCATED', 'The timeline ends before the requested horizon.'],
    ['INVALID_HORIZON', 'The requested timeline horizon is invalid.'],
    ['INVALID_TIMELINE', 'The supplied timeline is incomplete or invalid.']
  ] as const)('renders distinct completeness notice %s', (status, notice) => {
    const vm = makeTimelineFixture();
    render(<DashaTimeline viewModel={{ ...vm, timeline: { ...vm.timeline, completeness: { status } } }} />);
    expect(screen.getByText(notice)).toBeInTheDocument();
    if (status.startsWith('INVALID')) expect(screen.queryByRole('button', { name: 'Mahadasha — Jupiter' })).toBeNull();
    else expect(screen.getByRole('button', { name: 'Mahadasha — Jupiter' })).toBeInTheDocument();
  });
  it('renders missing, partial, unavailable and retrying states without fabricated rows', () => {
    const vm = makeTimelineFixture();
    const retry = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(<DashaTimeline />);
    expect(screen.getByText('No timing projection is available.')).toBeInTheDocument();
    rerender(<DashaTimeline viewModel={{ ...vm, availability: 'PARTIAL' }} />);
    expect(screen.getByText('Some timing details are unavailable; showing supplied periods.')).toBeInTheDocument();
    rerender(<DashaTimeline viewModel={{ ...vm, timeline: { ...vm.timeline, periods: [] } }} />);
    expect(screen.getByText('Timeline periods are unavailable.')).toBeInTheDocument();
    rerender(<DashaTimeline projectionStatus="ERROR" onRetry={retry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry timeline projection' }));
    expect(retry).toHaveBeenCalledOnce();
    rerender(<DashaTimeline projectionStatus="RETRYING" onRetry={retry} />);
    expect(screen.getByRole('button', { name: 'Retry timeline projection' })).toBeDisabled();
  });
  it('localizes period labels and temporal relations in Hindi', async () => {
    const previous = i18n.resolvedLanguage;
    try {
      await i18n.changeLanguage('hi');
      render(<DashaTimeline viewModel={makeTimelineFixture()} />);
      expect(screen.getByRole('button', { name: 'महादशा — बृहस्पति' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'प्रत्यंतर्दशा — बुध' })).toBeInTheDocument();
      expect(screen.getAllByText('वर्तमान').length).toBeGreaterThan(0);
    } finally { await i18n.changeLanguage(previous || 'en'); }
  });
  it('honors the exact exclusive end boundary and rejects malformed dates', () => {
    const vm = makeTimelineFixture();
    const md = vm.timeline.periods[0];
    expect(isSamePeriod(md, vm.current?.mahadasha)).toBe(true);
    expect(isCurrentPeriod(md, vm.current?.mahadasha, md.start)).toBe(true);
    expect(isCurrentPeriod(md, vm.current?.mahadasha, md.end)).toBe(false);
    expect(periodRelation(md, 'MD', md.end)).toBe('PAST');
    const ad = md.antardashas![0];
    expect(isCurrentPeriod(ad, vm.current?.antardasha, ad.end)).toBe(false);
    expect(periodRelation(ad, 'AD', ad.end)).not.toBe('CURRENT');
    const format = createTimelineDateFormatter('en', 'Not available');
    expect(format('2026-02-30')).toBe('Not available');
    expect(format('bad')).toBe('Not available');
    expect(format('2026-01-01T00:00:00+05:30')).toBe(format('2025-12-31'));
  });
});
