import { describe, expect, it } from 'vitest';
import {
  createCareerPresentationStatus,
  getCareerPresentationSummary,
  type CareerPresentationStatusDescriptor
} from './careerPresentationStatus';

const descriptor = (overrides: Partial<CareerPresentationStatusDescriptor> = {}) =>
  createCareerPresentationStatus({
    source: 'B04',
    execution: 'RAN',
    coverage: 'COMPLETE',
    result: 'AVAILABLE',
    sourceCodes: [],
    ...overrides
  });

describe('Career presentation status descriptor', () => {
  it('preserves execution, coverage and result as independent dimensions', () => {
    const value = descriptor({ coverage: 'PARTIAL', result: 'AVAILABLE' });
    expect(value).toMatchObject({ execution: 'RAN', coverage: 'PARTIAL', result: 'AVAILABLE' });
    expect(getCareerPresentationSummary(value)).toBe('PARTIAL');
  });

  it('does not turn an executed empty result into unavailable', () => {
    const value = descriptor({ result: 'NO_CANDIDATES' });
    expect(getCareerPresentationSummary(value)).toBe('NO_CANDIDATES');
  });

  it('does not interpret absent execution as a negative conclusion', () => {
    const value = descriptor({
      execution: 'NOT_PROVIDED',
      coverage: 'UNAVAILABLE',
      result: 'SOURCE_UNAVAILABLE'
    });
    expect(getCareerPresentationSummary(value)).toBe('UNAVAILABLE');
    expect(value.result).not.toBe('QUALIFICATION_BLOCKED');
  });

  it('keeps explicit not-assessed distinct from insufficient coverage', () => {
    const sustainability = descriptor({
      source: 'B01',
      coverage: 'NOT_ASSESSED',
      result: 'NOT_ASSESSED'
    });
    expect(getCareerPresentationSummary(sustainability)).toBe('NOT_ASSESSED');
  });

  it('preserves source codes immutably without interpreting them', () => {
    const codes = ['NO_PROFESSION_FAMILY_CANDIDATES_AVAILABLE'];
    const value = descriptor({ sourceCodes: codes });
    codes.push('D1_NATAL_PROMISE_NOT_ESTABLISHED');
    expect(value.sourceCodes).toEqual(['NO_PROFESSION_FAMILY_CANDIDATES_AVAILABLE']);
    expect(Object.isFrozen(value)).toBe(true);
    expect(Object.isFrozen(value.sourceCodes)).toBe(true);
  });

  it('retains qualification-blocked as a result, not an execution failure', () => {
    const value = descriptor({ result: 'QUALIFICATION_BLOCKED' });
    expect(value.execution).toBe('RAN');
    expect(getCareerPresentationSummary(value)).toBe('QUALIFICATION_BLOCKED');
  });

  it('keeps explicit failed execution distinct', () => {
    const value = descriptor({
      execution: 'FAILED',
      coverage: 'UNAVAILABLE',
      result: 'FAILED'
    });
    expect(getCareerPresentationSummary(value)).toBe('FAILED');
  });
});
