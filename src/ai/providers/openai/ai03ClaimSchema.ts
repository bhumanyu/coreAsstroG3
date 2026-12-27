// JSON Schema cannot express uniqueness of one property across array items.
// Enforce claimId uniqueness in the response parser and AI-02 validator.
export const AI03_CLAIM_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['schemaVersion', 'claims'],
  properties: {
    schemaVersion: { type: 'string', enum: ['AI-02-v1'] },
    claims: { type: 'array', items: {
      type: 'object', additionalProperties: false,
      required: ['kind', 'claimId', 'targetId'],
      properties: {
        kind: { type: 'string', enum: ['CANONICAL', 'FINDING', 'RELATIONSHIP', 'RULE'] },
        claimId: { type: 'string' }, targetId: { type: 'string' }
      }
    } }
  }
} as const;
