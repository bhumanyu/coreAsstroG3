import { D10_AVAILABILITY, D10_RELATIONSHIPS } from './careerD10CanonicalTypes';
import { D10_DIRECTIONS, D10_EFFECTS, D10_STRENGTHS } from './careerD10QualificationTypes';

export interface D10QualificationValidation {
  readonly status: 'VALID' | 'MISSING' | 'MALFORMED' | 'UNAVAILABLE';
  readonly invalidFields: readonly string[];
}

const contracts = {
  availability: D10_AVAILABILITY,
  relationship: D10_RELATIONSHIPS,
  d10Direction: D10_DIRECTIONS,
  d10Effect: D10_EFFECTS,
  d10Strength: D10_STRENGTHS
};

function result(status: D10QualificationValidation['status'], invalidFields: string[] = []): D10QualificationValidation {
  return Object.freeze({ status, invalidFields: Object.freeze(invalidFields) });
}

function strings(value: unknown): boolean {
  return Array.isArray(value) && value.every(id => typeof id === 'string');
}

/** Check the C10 classification and evidence fields read at the C11 adapter boundary. */
export function validateD10Qualification(input: unknown): D10QualificationValidation {
  if (input == null) return result('MISSING');
  if (typeof input !== 'object' || Array.isArray(input)) return result('MALFORMED', ['qualification']);

  const record = input as Record<string, unknown>;
  const invalid = Object.entries(contracts)
    .filter(([field, values]) => !values.some(value => value === record[field]))
    .map(([field]) => field);
  if (!Array.isArray(record.evidence)) {
    invalid.push('evidence');
  } else {
    for (const [index, item] of record.evidence.entries()) {
      if (typeof item?.identityKey !== 'string' || !D10_STRENGTHS.includes(item.d10Strength)
          || !strings(item.sourceIds) || !strings(item.provenance?.ruleIds)) {
        invalid.push(`evidence[${index}]`);
      }
    }
  }
  if (invalid.length) return result('MALFORMED', invalid);
  return result(record.availability === 'UNAVAILABLE' || record.d10Effect === 'UNAVAILABLE'
    ? 'UNAVAILABLE' : 'VALID');
}
