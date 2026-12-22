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

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Array of non-empty strings; blank or whitespace-only entries are rejected. */
function strings(value: unknown): boolean {
  return Array.isArray(value) && value.every(isNonEmptyString);
}

function isEvidenceRecord(item: unknown): item is Record<string, unknown> {
  return typeof item === 'object' && item !== null && !Array.isArray(item);
}

/**
 * Check the C10 classification and evidence fields read at the C11 adapter boundary.
 *
 * Status contract:
 * - `MISSING`: input is null/undefined — the qualification record was never produced.
 * - `MALFORMED`: input or any nested field violates the canonical shape.
 * - `UNAVAILABLE`: shape is valid but the record self-declares unavailable data
 *   (`availability === 'UNAVAILABLE'` or `d10Effect === 'UNAVAILABLE'`).
 * - `VALID`: shape is valid and the record declares usable data.
 *
 * Note on `INSUFFICIENT_DATA`: canonical D10 analyses that carry an
 * `INSUFFICIENT_DATA` effect still satisfy the enum contracts above, so they
 * validate as `VALID` — the field-level insufficiency is carried by
 * `d10Effect`/`d10Strength` themselves and is handled downstream by the C11
 * adapter (which maps non-`VALID` statuses to `UNAVAILABLE`). `VALID` here
 * means "well-formed", not "sufficient"; only a structurally self-declared
 * `UNAVAILABLE` record maps to the `UNAVAILABLE` status.
 */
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
      const provenance = isEvidenceRecord(item) && isEvidenceRecord(item.provenance)
        ? item.provenance
        : undefined;
      if (!isEvidenceRecord(item)
          || !isNonEmptyString(item.identityKey)
          || !D10_STRENGTHS.some(value => value === item.d10Strength)
          || !strings(item.sourceIds)
          || !strings(provenance?.ruleIds)) {
        invalid.push(`evidence[${index}]`);
      }
    }
  }
  if (invalid.length) return result('MALFORMED', invalid);
  return result(record.availability === 'UNAVAILABLE' || record.d10Effect === 'UNAVAILABLE'
    ? 'UNAVAILABLE' : 'VALID');
}
