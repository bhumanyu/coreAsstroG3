import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KundaliChart } from '../KundaliChart';
import { calculateHoroscope } from '../../engine/astroEngine';
import { ChartType, type Chart } from '../../types';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';

describe('KundaliChart aspect integration', () => {
  it('updates projection on chart switch but not layout switch', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const { container, rerender } = render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
    const houses = () => container.querySelector('[data-aspect-houses]')?.getAttribute('data-aspect-houses');
    const d1 = houses();
    expect(d1).toBeDefined();
    fireEvent.click(screen.getAllByRole('button')[1]!);
    expect(houses()).toBe(d1);
    rerender(<KundaliChart chart={horoscope.charts[ChartType.D10]} />);
    expect(houses()).not.toBe(d1);
  });

  it('renders unavailable instead of assuming Aries', () => {
    const { container } = render(<KundaliChart chart={{ positions: {} } as Chart} />);
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector('[data-aspect-houses]')).toBeNull();
  });
});
