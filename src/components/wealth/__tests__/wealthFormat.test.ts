import { wealthNarrativeText, wealthNarrativeFallback } from '../wealthFormat';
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

it('WB-T06 applies the narrative locale and technical-token boundary', () => {
  expect(wealthNarrativeText('Supplied explanation.', 'en')).toBe('Supplied explanation.');
  expect(wealthNarrativeText('Supplied explanation.', 'hi')).toBeUndefined();
  expect(wealthNarrativeText('धन का संकेत।', 'hi-IN')).toBe('धन का संकेत।');
  expect(wealthNarrativeText('Rule WEALTH_INTERNAL_ID applies.', 'en')).toBeUndefined();
  expect(wealthNarrativeText('UNAVAILABLE', 'en')).toBeUndefined();
  expect(wealthNarrativeFallback('Supplied explanation.')).toBe('presentation.narrativeUnavailable');
  expect(wealthNarrativeFallback(undefined)).toBe('dimension.statementUnavailable');
});

it.each(['en', 'hi'] as const)('R-07 rejects mixed scripts and technical identifiers in %s', language => {
  for (const text of ['Wealth संकेत', 'धन का संकेत RULE_INTERNAL_ID', 'Rule ev_wealth_01 applies.', 'Status UNAVAILABLE.', 'wealth:internal.key']) {
    expect(wealthNarrativeText(text, language)).toBeUndefined();
  }
});
