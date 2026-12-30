import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { KundaliChart } from './KundaliChart';
import { calculateHoroscope } from '../engine/astroEngine';
import { ChartType, type Chart } from '../types';
import { CANONICAL_BIRTH_DETAILS } from '../test/fixtures/canonicalChart';
import i18n from '../i18n/i18n';

describe('KundaliChart accessible aspect interaction', () => {
  it('supports keyboard toggle and deselect on real planet buttons', async () => {
    const user = userEvent.setup();
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);

    const mars = screen.getByRole('button', { name: 'Select Mars aspects' });
    mars.focus();
    await user.keyboard('{Enter}');
    expect(mars).toHaveAttribute('aria-pressed', 'true');

    await user.keyboard(' ');
    expect(mars).toHaveAttribute('aria-pressed', 'false');
  });

  it('uses localized aria-labels in English and Hindi', async () => {
    const previousLanguage = i18n.resolvedLanguage;
    try {
      const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
      await i18n.changeLanguage('en');
      const { rerender } = render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
      expect(screen.getByRole('button', { name: 'Select Sun aspects' })).toBeInTheDocument();

      await i18n.changeLanguage('hi');
      rerender(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
      expect(screen.getByRole('button', { name: 'सूर्य के पहलुओं का चयन करें' })).toBeInTheDocument();
    } finally {
      await i18n.changeLanguage(previousLanguage || 'en');
    }
  });

  it('clears selection on chart switch and preserves it on North/South layout switch', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const { rerender } = render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
    const mars = screen.getByRole('button', { name: 'Select Mars aspects' });
    fireEvent.click(mars);
    expect(mars).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'South Indian' }));
    expect(screen.getByRole('button', { name: 'Mars aspects selected' })).toHaveAttribute('aria-pressed', 'true');

    rerender(<KundaliChart chart={horoscope.charts[ChartType.D10]} />);
    expect(screen.queryByRole('button', { name: 'Mars aspects selected' })).not.toBeInTheDocument();
  });

  it('renders unavailable instead of assuming Aries', () => {
    const { container } = render(<KundaliChart chart={{ positions: {} } as Chart} />);
    expect(container.querySelector('svg')).toBeNull();
  });

  it('does not expose DEV-only selection or projection attributes', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const { container } = render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
    expect(container.querySelector('[data-aspect-status]')).toBeNull();
    expect(container.querySelector('[data-aspect-houses]')).toBeNull();
    expect(container.querySelector('[data-selected-planet]')).toBeNull();
  });

});
