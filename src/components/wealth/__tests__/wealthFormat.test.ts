import { describe, expect, it } from 'vitest';
import { formatConfidence, formatDirection } from '../wealthFormat';

describe('Wealth direction formatter', () => {
  it('normalizes casing and whitespace and fails closed for unavailable values', () => {
    expect(formatDirection('  sUpPoRt  ')).toBe('Supporting');
    expect(formatDirection('UNAVAILABLE')).toBe('Not available');
    expect(formatDirection(undefined)).toBe('Not available');
    expect(formatDirection('')).toBe('Not available');
    expect(formatDirection('UNKNOWN_DIRECTION')).toBe('Not available');
  });
});

describe('Wealth confidence formatter', () => {
  it('formats UNAVAILABLE without exposing the enum key', () => {
    expect(formatConfidence('UNAVAILABLE')).toBe('Not available');
  });
});
