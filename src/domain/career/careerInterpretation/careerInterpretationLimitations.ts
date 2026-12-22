import type { CareerInterpretationContext } from './careerInterpretationContext';
import type {
  InterpretationClaim, InterpretationLimitation, InterpretationReference,
  InterpretationRelationship, InterpretationSource, LimitationCode
} from './careerInterpretationTypes';

export interface CareerInterpretationLimitationResult {
  readonly limitations: readonly InterpretationLimitation[];
  readonly claims: readonly InterpretationClaim[];
  readonly suppressedClaimIds: readonly string[];
}

const ORDER: readonly LimitationCode[] = [
  'NATAL_ASSESSMENT_PARTIAL', 'EXPRESSION_ASSESSMENT_INCOMPLETE',
  'DASHA_ACTIVATION_INCOMPLETE', 'D10_UNAVAILABLE', 'D10_ASSESSMENT_PARTIAL',
  'TRANSIT_UNAVAILABLE', 'C11_EVIDENCE_INCOMPLETE',
  'EVIDENCE_CLASSIFICATION_CONFLICT', 'SOURCE_PROVENANCE_INCOMPLETE'
];
const ref = (source: InterpretationSource, field: string): InterpretationReference =>
  Object.freeze({ source, field });
const unique = (values: Iterable<string>): readonly string[] => Object.freeze([...new Set(values)].sort());

interface PendingLimitation {
  readonly code: LimitationCode;
  readonly source: InterpretationSource;
  readonly refs: readonly InterpretationReference[];
  readonly keys: readonly string[];
  readonly blocks: (claim: InterpretationClaim) => boolean;
}

/**
 * Derive limitations from canonical availability, integrity and provenance only.
 * A limitation is never a negative assessment. The C11 conclusion is preserved.
 * Scope prevention to actual claim IDs, not generic statement codes shared by
 * unrelated assessments.
 */
export function resolveCareerInterpretationLimitations(
  context: CareerInterpretationContext,
  relationships: readonly InterpretationRelationship[],
  claims: readonly InterpretationClaim[]
): readonly InterpretationLimitation[] {
  const pending: PendingLimitation[] = [];
  const c11 = context.canonicalConclusion;
  const c8 = context.expression;
  const c9 = context.activation;
  const c10 = context.d10;
  const a = context.availability;
  const relationshipIndex = new Map(relationships.map(r => [r.id, r]));
  const conclusion = (claim: InterpretationClaim) => claim.kind === 'OVERALL_CONCLUSION';
  const sourceClaim = (claim: InterpretationClaim, source: InterpretationSource) =>
    claim.canonicalSourceReferences.some(r => r.source === source)
    || claim.relationshipIds.some(id => relationshipIndex.get(id)?.sourceAssessment === source);
  const evidenceClaim = (claim: InterpretationClaim) => !conclusion(claim)
    && claim.kind !== 'FOUNDATION' && claim.kind !== 'LIMITATION'
    && claim.evidenceIdentityKeys.length > 0;
  const add = (code: LimitationCode, source: InterpretationSource,
    refs: readonly InterpretationReference[], blocks: PendingLimitation['blocks'],
    keys: readonly string[] = []) => pending.push({ code, source, refs, blocks, keys });

  if (a.foundation !== 'AVAILABLE') {
    add('NATAL_ASSESSMENT_PARTIAL', 'C11', c11 ? [ref('C11', 'natalDirection'), ref('C11', 'natalStrength')] : [],
      claim => claim.kind === 'FOUNDATION' || claim.relationshipIds.includes('NATAL_FINAL'));
  }
  if (a.expression !== 'AVAILABLE') {
    add('EXPRESSION_ASSESSMENT_INCOMPLETE', 'C8', c8 ? [ref('C8', 'status'), ref('C8', 'expressions')] : [],
      claim => sourceClaim(claim, 'C8') && (a.expression !== 'PARTIAL'
        || !claim.relationshipIds.some(id => {
          const relation = relationshipIndex.get(id);
          return relation?.kind === 'REFINES' || relation?.kind === 'ACTIVATES' || relation?.kind === 'CHALLENGES';
        })));
  }
  if (a.activation !== 'AVAILABLE') {
    add('DASHA_ACTIVATION_INCOMPLETE', 'C9', c9 ? [ref('C9', 'semanticStatus'), ref('C9', 'overallEffect')] : [],
      claim => sourceClaim(claim, 'C9'));
  }
  // The explicit insufficient-data effect takes precedence over binary availability.
  if (!c10 || c10.d10Effect === 'UNAVAILABLE'
    || (c10.availability === 'UNAVAILABLE' && c10.d10Effect !== 'INSUFFICIENT_DATA')) {
    add('D10_UNAVAILABLE', 'C10', c10 ? [ref('C10', 'availability'), ref('C10', 'd10Effect')] : [],
      claim => sourceClaim(claim, 'C10'));
  } else if (a.d10 !== 'AVAILABLE' || c10.d10Effect === 'INSUFFICIENT_DATA') {
    add('D10_ASSESSMENT_PARTIAL', 'C10', [ref('C10', 'availability'), ref('C10', 'd10Effect')],
      claim => sourceClaim(claim, 'C10'));
  }
  if (a.transit !== 'AVAILABLE' || context.transit === null || context.transit === 'UNKNOWN') {
    add('TRANSIT_UNAVAILABLE', 'TRANSIT', context.transit === null ? [] : [ref('TRANSIT', 'currentPressure')],
      claim => sourceClaim(claim, 'TRANSIT') || claim.relationshipIds.includes('TRANSIT_CONTEXT'));
  }

  const integrity = c11?.evidenceIntegrity;
  const badC11 = new Set<string>([
    ...(integrity?.unresolvedIds ?? []), ...(integrity?.duplicateIds ?? []),
    ...(integrity?.malformedIds.filter((id): id is string => typeof id === 'string') ?? [])
  ]);
  if (c11 && (integrity?.complete !== true)) {
    add('C11_EVIDENCE_INCOMPLETE', 'C11', [ref('C11', 'evidenceIds'), ...(integrity ? [ref('C11', 'evidenceIntegrity')] : [])],
      claim => evidenceClaim(claim) && (claim.evidenceIdentityKeys.some(id => badC11.has(id))
        || (sourceClaim(claim, 'C11') && claim.evidenceIdentityKeys.some(id => c11.evidenceIds.includes(id)
          && !integrity?.resolvedIdentities.includes(id)))), unique(badC11));
  }

  const conflicts = new Set(context.classificationConflicts.map(c => c.identityKey));
  if (conflicts.size) {
    add('EVIDENCE_CLASSIFICATION_CONFLICT', 'C11', [],
      claim => evidenceClaim(claim) && claim.evidenceIdentityKeys.some(id => conflicts.has(id)), unique(conflicts));
  }

  // Reuse Phase 3 accounting; never reconstruct or merge identities here.
  const accounting = new Map<string, typeof context.evidenceReferences[number]>();
  const badKeys = new Set<string>();
  const owners = new Map<string, string>();
  for (const row of context.evidenceReferences) {
    if (!row.identityKey || accounting.has(row.identityKey) || row.occurrenceCount !== row.sourceIds.length
      || !row.sourceIds.length || new Set(row.sourceIds).size !== row.sourceIds.length) badKeys.add(row.identityKey);
    accounting.set(row.identityKey, row);
    for (const occurrence of row.sourceIds) {
      const owner = owners.get(occurrence);
      if (!occurrence || (owner !== undefined && owner !== row.identityKey)) {
        badKeys.add(row.identityKey);
        if (owner !== undefined) badKeys.add(owner);
      }
      owners.set(occurrence, row.identityKey);
    }
  }
  const incompleteProvenance = (claim: InterpretationClaim) => evidenceClaim(claim)
    && (claim.evidenceIdentityKeys.some(id => !accounting.has(id) || badKeys.has(id))
      || claim.occurrenceIds.length === 0
      || claim.occurrenceIds.some(id => !claim.evidenceIdentityKeys.includes(owners.get(id) ?? ''))
      || claim.evidenceIdentityKeys.some(id => !claim.occurrenceIds.some(occ => accounting.get(id)?.sourceIds.includes(occ))));
  const provenanceClaims = claims.filter(incompleteProvenance);
  if (badKeys.size || provenanceClaims.length) {
    add('SOURCE_PROVENANCE_INCOMPLETE', 'C11', [], incompleteProvenance,
      unique([...badKeys, ...provenanceClaims.flatMap(claim => claim.evidenceIdentityKeys)]));
  }

  return Object.freeze(ORDER.flatMap(code => pending.filter(p => p.code === code).map(p => Object.freeze({
    code: p.code, affectedAssessment: p.source, explanationCode: p.code,
    canonicalSourceReferences: Object.freeze([...p.refs]), evidenceIdentityKeys: unique(p.keys),
    preventsClaims: unique(claims.filter(claim => claim.status === 'ESTABLISHED'
      && !conclusion(claim) && claim.kind !== 'LIMITATION' && p.blocks(claim)).map(claim => claim.id))
  }))));
}

/** Mandatory gate before narrative composition. Preserve unrelated claims and C11. */
export function applyCareerInterpretationLimitations(
  claims: readonly InterpretationClaim[],
  limitations: readonly InterpretationLimitation[]
): CareerInterpretationLimitationResult {
  const blocked = new Set(limitations.flatMap(l => l.preventsClaims));
  const suppressed = claims.filter(c => c.status === 'ESTABLISHED' && c.kind !== 'OVERALL_CONCLUSION'
    && c.kind !== 'LIMITATION' && blocked.has(c.id));
  const ids = new Set(suppressed.map(c => c.id));
  return Object.freeze({
    limitations: Object.freeze([...limitations]),
    claims: Object.freeze(claims.filter(c => !ids.has(c.id))),
    suppressedClaimIds: unique(ids)
  });
}

export function enforceCareerInterpretationLimitations(
  context: CareerInterpretationContext,
  relationships: readonly InterpretationRelationship[],
  claims: readonly InterpretationClaim[]
): CareerInterpretationLimitationResult {
  return applyCareerInterpretationLimitations(claims,
    resolveCareerInterpretationLimitations(context, relationships, claims));
}
