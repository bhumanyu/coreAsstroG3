import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../../i18n/i18n';
import type { DashaDomainTransitViewModel } from '../../../product/analysis/dashaViewModel';
import { TransitTimingSection } from '../TransitTimingSection';
import { resolveTransitPresentationState, resolveMissingStatementKey } from '../transitFormat';

const unavailable = { status: 'UNAVAILABLE', effect: 'UNAVAILABLE' } as const;
const effects = [
  ['TRIGGER', 'Trigger', 'A transit trigger was identified; no additional explanation was supplied.'],
  ['MODIFIER', 'Modifier', 'A transit modifier was identified; no additional explanation was supplied.'],
  ['CHALLENGE', 'Challenge', 'A challenging transit effect was identified; no additional explanation was supplied.'],
  ['NO_MATERIAL_TRIGGER', 'No Material Trigger', 'No material transit trigger was identified.'],
  ['UNKNOWN', 'Unknown', 'The transit effect is undetermined.'],
  ['INSUFFICIENT_DATA', 'Insufficient Data', 'There is insufficient information to assess the transit effect.'],
  ['UNAVAILABLE', 'Unavailable', 'The transit effect assessment is unavailable.']
] as const;
const statuses = [
  ['AVAILABLE', 'Available'],
  ['PARTIAL', 'Partial'],
  ['CONDITIONAL', 'Conditional'],
  ['UNAVAILABLE', 'Unavailable']
] as const;

beforeEach(async () => { await i18n.changeLanguage('en'); });

describe.each(statuses)('transit availability %s', (status, availabilityLabel) => {
  it.each(effects)('renders independent effect %s and accurate missing-statement copy', (effect, effectLabel, availableCopy) => {
    const career: DashaDomainTransitViewModel = Object.freeze({ status, effect });
    render(<TransitTimingSection transit={{ career, wealth: unavailable }} />);
    const card = within(screen.getByRole('region', { name: 'Career' }));
    const availability = card.getByLabelText(`Availability: ${availabilityLabel}`);
    expect(availability).toHaveTextContent(availabilityLabel);
    if (status === 'UNAVAILABLE') {
      expect(card.queryByLabelText(/^Effect:/)).toBeNull();
      expect(card.getByText('Transit timing data currently unavailable for Career.')).toBeInTheDocument();
    } else {
      const badge = card.getByLabelText(`Effect: ${effectLabel}`);
      expect(badge).toHaveTextContent(effectLabel);
      expect(badge.className).not.toBe(availability.className);
      const copy = status === 'PARTIAL' ? 'Transit timing information is partially available.'
        : status === 'CONDITIONAL' ? 'The transit timing assessment is conditional.' : availableCopy;
      expect(card.getByText(copy)).toHaveClass('italic');
    }
    expect(card.queryByText(/Transit trigger active/i)).toBeNull();
    expect(resolveTransitPresentationState(career)).toMatchObject({ status, effect });
  });
});

it.each(['UNRECOGNIZED_EFFECT', '__proto__', 'constructor', ''])('uses safe presentation for unknown effect %s', effect => {
  const career = { status: 'AVAILABLE', effect } as const;
  render(<TransitTimingSection transit={{ career, wealth: unavailable }} />);
  const card = within(screen.getByRole('region', { name: 'Career' }));
  expect(card.getByLabelText('Effect: Undetermined effect')).toBeInTheDocument();
  expect(card.getByText('The transit effect is undetermined.')).toBeInTheDocument();
  if (effect) expect(card.queryByText(effect)).toBeNull();
  expect(resolveTransitPresentationState(career).effect).toBe(effect);
});

it.each(['CAREER', 'WEALTH'] as const)('preserves independent domain statements and availability (%s available)', domain => {
  const available = { status: 'AVAILABLE', effect: 'NO_MATERIAL_TRIGGER', statement: 'Supplied domain statement.' } as const;
  render(<TransitTimingSection transit={domain === 'CAREER' ? { career: available, wealth: unavailable } : { career: unavailable, wealth: available }} />);
  const active = within(screen.getByRole('region', { name: domain === 'CAREER' ? 'Career' : 'Wealth' }));
  const inactive = within(screen.getByRole('region', { name: domain === 'CAREER' ? 'Wealth' : 'Career' }));
  expect(active.getByText(available.statement)).toBeInTheDocument();
  expect(active.queryByRole('group', { name: 'Provided context' })).toBeNull();
  expect(inactive.queryByRole('group', { name: 'Provided context' })).toBeNull();
  expect(active.queryByText('No material transit trigger was identified.')).toBeNull();
  expect(inactive.queryByText(available.statement)).toBeNull();
  expect(inactive.getByLabelText('Availability: Unavailable')).toBeInTheDocument();
});

it('keeps supplied unavailable-domain copy qualified by the availability notice', () => {
  render(<TransitTimingSection transit={{ career: { status: 'UNAVAILABLE', effect: 'TRIGGER', statement: 'Supplied limitation.' }, wealth: unavailable }} />);
  const card = within(screen.getByRole('region', { name: 'Career' }));
  const context = card.getByRole('group', { name: 'Provided context' });
  expect(context).toHaveClass('italic', 'text-ca-text-muted');
  expect(within(context).getByText('Supplied limitation.')).toBeInTheDocument();
  expect(within(context).getByText('Provided context')).toBeInTheDocument();
  expect(within(context).queryByText(/Transit timing data currently unavailable/)).toBeNull();
  expect(screen.getAllByText('Provided context')).toHaveLength(1);
  expect(card.getByText('Transit timing data currently unavailable for Career.')).toBeInTheDocument();
  expect(card.queryByLabelText(/^Effect:/)).toBeNull();
});

it('treats whitespace as missing, wraps long supplied statements and keeps responsive grid', () => {
  const statement = 'Supplied transit context '.repeat(30).trim() + 'x'.repeat(100);
  const { container } = render(<TransitTimingSection transit={{
    career: { status: 'PARTIAL', effect: 'UNKNOWN', statement },
    wealth: { status: 'AVAILABLE', effect: 'NO_MATERIAL_TRIGGER', statement: '   ' }
  }} />);
  expect(screen.getByText(statement)).toHaveClass('break-words', 'whitespace-pre-wrap');
  expect(screen.getByText('No material transit trigger was identified.')).toBeInTheDocument();
  const grid = container.querySelector('.grid-cols-1')!;
  expect(grid).toHaveClass('grid', 'md:grid-cols-2');
  expect(Array.from(grid.children)).toEqual([screen.getByRole('region', { name: 'Career' }), screen.getByRole('region', { name: 'Wealth' })]);
  expect(screen.getByText(/do not establish natal promise or guarantee outcomes/)).toBeInTheDocument();
});

it('localizes availability, effect and missing statement independently in Hindi', async () => {
  const previous = i18n.resolvedLanguage;
  try {
    await i18n.changeLanguage('hi');
    const career = { status: 'AVAILABLE', effect: 'NO_MATERIAL_TRIGGER' } as const;
    render(<TransitTimingSection transit={{ career, wealth: { status: 'CONDITIONAL', effect: 'MODIFIER' } }} />);
    const card = within(screen.getByRole('region', { name: i18n.t('enums:analysisDomain.CAREER') }));
    expect(card.getByLabelText(`उपलब्धता: ${i18n.t('enums:dashaAvailability.AVAILABLE')}`)).toBeInTheDocument();
    expect(card.getByLabelText('प्रभाव: कोई महत्वपूर्ण समय-संकेत नहीं')).toBeInTheDocument();
    expect(card.getByText('गोचर का कोई महत्वपूर्ण सक्रियकारी संकेत नहीं मिला।')).toBeInTheDocument();
    const wealth = within(screen.getByRole('region', { name: i18n.t('enums:analysisDomain.WEALTH') }));
    expect(wealth.getByLabelText('प्रभाव: संशोधक')).toBeInTheDocument();
    expect(wealth.getByText('गोचर समय का आकलन सशर्त है।')).toBeInTheDocument();
  } finally { await i18n.changeLanguage(previous || 'en'); }
});

it.each(['MALFORMED_STATUS', '__proto__', 'constructor'])('handles unknown runtime availability %s without exposing raw tokens', status => {
  const career = { status, effect: 'TRIGGER' } as DashaDomainTransitViewModel;
  expect(resolveMissingStatementKey(career)).toBe('sections.transit.missingStatement.generic');
  expect(resolveTransitPresentationState(career).status).toBe(status);
  render(<TransitTimingSection transit={{ career, wealth: unavailable }} />);
  const card = within(screen.getByRole('region', { name: 'Career' }));
  expect(card.getByLabelText('Availability: Undetermined')).toBeInTheDocument();
  expect(card.getByText('Transit timing information could not be assessed.')).toBeInTheDocument();
  expect(card.queryByText(status)).toBeNull();
  expect(card.queryByLabelText(/^Effect:/)).toBeNull();
});

it('keeps partial fallback copy identical while effect badges remain independent', () => {
  render(<TransitTimingSection transit={{
    career: { status: 'PARTIAL', effect: 'TRIGGER' },
    wealth: { status: 'PARTIAL', effect: 'NO_MATERIAL_TRIGGER' }
  }} />);
  const career = within(screen.getByRole('region', { name: 'Career' }));
  const wealth = within(screen.getByRole('region', { name: 'Wealth' }));
  expect(career.getByText('Transit timing information is partially available.')).toBeInTheDocument();
  expect(wealth.getByText('Transit timing information is partially available.')).toBeInTheDocument();
  expect(career.getByLabelText('Effect: Trigger')).toBeInTheDocument();
  expect(wealth.getByLabelText('Effect: No Material Trigger')).toBeInTheDocument();
});
