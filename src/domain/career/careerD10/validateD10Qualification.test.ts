import { describe, it, expect } from 'vitest';
import { validateD10Qualification } from './validateD10Qualification';

const VALID_ITEM = Object.freeze({
  identityKey: 'CAREER_D10:D10_DIRECTION:PRIMARY',
  d10Strength: 'STRONG',
  sourceIds: Object.freeze(['CAREER_D10_QUAL:DIRECTION']),
  provenance: Object.freeze({
    ruleIds: Object.freeze(['P2-08-RULE-01'])
  })
});

function validQualification(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    availability: 'AVAILABLE',
    relationship: 'REINFORCES',
    d10Direction: 'SUPPORT',
    d10Effect: 'REINFORCES',
    d10Strength: 'STRONG',
    evidence: [VALID_ITEM],
    ...overrides
  };
}

describe('validateD10Qualification', () => {
  it('accepts a well-formed AVAILABLE qualification', () => {
    expect(validateD10Qualification(validQualification())).toEqual({
      status: 'VALID',
      invalidFields: []
    });
  });

  it('maps a self-declared UNAVAILABLE record to UNAVAILABLE, not MALFORMED', () => {
    const result = validateD10Qualification(validQualification({
      availability: 'UNAVAILABLE',
      d10Effect: 'UNAVAILABLE',
      d10Direction: 'UNAVAILABLE',
      d10Strength: 'UNDETERMINED'
    }));
    expect(result.status).toBe('UNAVAILABLE');
  });

  it('treats INSUFFICIENT_DATA effects as VALID — field-level insufficiency is carried by the enum values, not the shape', () => {
    const result = validateD10Qualification(validQualification({
      d10Effect: 'INSUFFICIENT_DATA',
      d10Direction: 'UNDETERMINED',
      d10Strength: 'UNDETERMINED'
    }));
    expect(result.status).toBe('VALID');
  });

  it.each([null, undefined])('returns MISSING for %s input', (input) => {
    expect(validateD10Qualification(input).status).toBe('MISSING');
  });

  it.each(['qualification', 42, true, [validQualification()]])(
    'returns MALFORMED for non-object input %s',
    (input) => {
      expect(validateD10Qualification(input).status).toBe('MALFORMED');
    }
  );

  it.each([null, 'item', 42, true, [VALID_ITEM]])(
    'rejects non-object evidence item %s',
    (item) => {
      const result = validateD10Qualification(validQualification({ evidence: [item] }));
      expect(result.status).toBe('MALFORMED');
      expect(result.invalidFields).toContain('evidence[0]');
    }
  );

  it('rejects an empty identityKey', () => {
    const result = validateD10Qualification(validQualification({
      evidence: [{ ...VALID_ITEM, identityKey: '' }]
    }));
    expect(result.status).toBe('MALFORMED');
    expect(result.invalidFields).toContain('evidence[0]');
  });

  it('rejects a whitespace-only identityKey', () => {
    const result = validateD10Qualification(validQualification({
      evidence: [{ ...VALID_ITEM, identityKey: '   ' }]
    }));
    expect(result.status).toBe('MALFORMED');
    expect(result.invalidFields).toContain('evidence[0]');
  });

  it('rejects blank entries in sourceIds', () => {
    for (const sourceIds of [[''], ['  '], ['valid-id', '']]) {
      const result = validateD10Qualification(validQualification({
        evidence: [{ ...VALID_ITEM, sourceIds }]
      }));
      expect(result.status).toBe('MALFORMED');
      expect(result.invalidFields).toContain('evidence[0]');
    }
  });

  it('rejects non-array sourceIds', () => {
    const result = validateD10Qualification(validQualification({
      evidence: [{ ...VALID_ITEM, sourceIds: 'CAREER_D10_QUAL:DIRECTION' }]
    }));
    expect(result.status).toBe('MALFORMED');
    expect(result.invalidFields).toContain('evidence[0]');
  });

  it('rejects blank entries in provenance.ruleIds', () => {
    for (const ruleIds of [[''], ['  '], ['valid-rule', '']]) {
      const result = validateD10Qualification(validQualification({
        evidence: [{
          ...VALID_ITEM,
          provenance: { ruleIds }
        }]
      }));
      expect(result.status).toBe('MALFORMED');
      expect(result.invalidFields).toContain('evidence[0]');
    }
  });

  it('rejects missing or non-object provenance', () => {
    for (const provenance of [undefined, null, 'x', 42, [VALID_ITEM]]) {
      const result = validateD10Qualification(validQualification({
        evidence: [{ ...VALID_ITEM, provenance }]
      }));
      expect(result.status).toBe('MALFORMED');
      expect(result.invalidFields).toContain('evidence[0]');
    }
  });

  it('rejects an out-of-enum d10Strength on an evidence item', () => {
    const result = validateD10Qualification(validQualification({
      evidence: [{ ...VALID_ITEM, d10Strength: 'ENUMERATED_BUT_INVALID' }]
    }));
    expect(result.status).toBe('MALFORMED');
    expect(result.invalidFields).toContain('evidence[0]');
  });

  it('reports top-level contract violations alongside evidence violations', () => {
    const result = validateD10Qualification({
      availability: 'AVAILABLE',
      relationship: 'NOT_A_RELATIONSHIP',
      evidence: 'not-an-array'
    });
    expect(result.status).toBe('MALFORMED');
    expect(result.invalidFields).toEqual(expect.arrayContaining([
      'relationship', 'd10Direction', 'd10Effect', 'd10Strength', 'evidence'
    ]));
  });
});
