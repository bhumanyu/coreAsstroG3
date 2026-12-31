import { journeyStateForStatus, combineJourneyStates } from '../wealthFormat';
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

describe('journey completeness', () => {
  it.each([['AVAILABLE','AVAILABLE'], ['PARTIAL','PARTIAL'], ['CONDITIONAL','PARTIAL'], ['CHALLENGED','AVAILABLE'], ['MIXED','AVAILABLE'], ['UNAVAILABLE','UNAVAILABLE'], ['INSUFFICIENT_DATA','UNAVAILABLE']] as const)('maps %s to %s', (status, expected) => {
    expect(journeyStateForStatus(status)).toBe(expected);
  });
  it('combines timing sources independently of lifecycle', () => {
    expect(combineJourneyStates(['AVAILABLE', 'UNAVAILABLE'])).toBe('PARTIAL');
    expect(combineJourneyStates(['AVAILABLE', 'AVAILABLE'])).toBe('AVAILABLE');
  });
});
