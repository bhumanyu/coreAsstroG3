import type { CareerInterpretationContext } from './careerInterpretationContext';
import type {
  CareerInterpretationDiagnosticCode, ClaimKind, ClaimStatus,
  InterpretationClaim, InterpretationReference, InterpretationRelationship,
  LimitationCode, RelationshipKind
} from './careerInterpretationTypes';

export interface CareerInterpretationClaimsResult {
  readonly claims: readonly InterpretationClaim[];
  readonly diagnostics: readonly CareerInterpretationDiagnosticCode[];
}
export interface CareerInterpretationClaimValidationResult {
  readonly claims: readonly InterpretationClaim[];
  readonly rejectedClaimIds: readonly string[];
  readonly diagnostics: readonly CareerInterpretationDiagnosticCode[];
}

const REF_FIELDS = Object.freeze({
  C11: new Set(['finalStatus', 'finalDirection', 'finalStrength', 'confidence', 'natalDirection',
    'natalStrength', 'timingStatus', 'currentPressure', 'evidenceIds', 'evidenceIntegrity']),
  C8: new Set(['status', 'expressions']),
  C9: new Set(['semanticStatus', 'overallEffect', 'overallDirection', 'overallStrength', 'resolutionStatus',
    'evidence', 'md', 'ad', 'pd']),
  C10: new Set(['availability', 'd10Effect', 'relationship', 'natalPromisePreserved', 'evidence']),
  TRANSIT: new Set(['currentPressure'])
});

/** Canonical references are narrow paths, not arbitrary object traversal. */
function resolvesReference(context: CareerInterpretationContext, reference: InterpretationReference): boolean {
  if (!reference || typeof reference.field !== 'string') return false;
  const root = reference.field.split('.')[0];
  switch (reference.source) {
    case 'C11': return context.canonicalConclusion !== null && REF_FIELDS.C11.has(root)
      && reference.field === root;
    case 'C8': return context.expression !== null && REF_FIELDS.C8.has(root)
      && (reference.field === root || /^expressions\.\d+\.(qualificationStatus|qualification|sourceMechanismIds|evidence)$/.test(reference.field)
        && Number(reference.field.split('.')[1]) < context.expression.expressions.length);
    case 'C9': return context.activation !== null && REF_FIELDS.C9.has(root)
      && (reference.field === root || /^(md|ad|pd)\.(effect|semanticStatus|assessment)$/.test(reference.field));
    case 'C10': return context.d10 !== null && REF_FIELDS.C10.has(root) && reference.field === root;
    case 'TRANSIT': return context.transit !== null && REF_FIELDS.TRANSIT.has(root) && reference.field === root;
    default: return false;
  }
}
const ref = (source: InterpretationReference['source'], field: string): InterpretationReference =>
  Object.freeze({ source, field });
function distinct(values: readonly string[]): readonly string[] {
  return Object.freeze([...new Set(values)].sort());
}
function buildClaim(
  id: string, kind: ClaimKind, status: ClaimStatus, statementCode: string,
  references: readonly InterpretationReference[], relationships: readonly InterpretationRelationship[],
  parameters: Record<string, string | number | boolean>, limitationCodes: readonly LimitationCode[] = [],
  extraEvidenceKeys: readonly string[] = []
): InterpretationClaim {
  return Object.freeze({
    id, kind, status, statementCode,
    canonicalSourceReferences: Object.freeze([...references]),
    evidenceIdentityKeys: distinct([...extraEvidenceKeys, ...relationships.flatMap(r => r.evidenceIdentityKeys)]),
    occurrenceIds: distinct(relationships.flatMap(r => r.occurrenceIds)),
    relationshipIds: Object.freeze(relationships.map(r => r.id)),
    limitationCodes: distinct([...limitationCodes, ...relationships.flatMap(r => r.limitations)]) as readonly LimitationCode[],
    parameters: Object.freeze({ ...parameters })
  });
}

/**
 * Validate independently: a malformed claim never removes unrelated valid claims.
 * C11-owned conclusion claims may cite the canonical C11 verdict itself without
 * raw evidence IDs; producer evidence-backed claims must have resolvable identities.
 */
export function validateCareerInterpretationClaims(
  context: CareerInterpretationContext,
  relationships: readonly InterpretationRelationship[],
  claims: readonly InterpretationClaim[]
): CareerInterpretationClaimValidationResult {
  const diagnostics = new Set<CareerInterpretationDiagnosticCode>();
  const accepted: InterpretationClaim[] = [];
  const rejected: string[] = [];
  const relationshipIndex = new Map(relationships.map(r => [r.id, r]));
  const accounting = new Map(context.evidenceReferences.map(r => [r.identityKey, r]));
  const canonicalEvidence = new Set([
    ...(context.canonicalConclusion?.evidenceIds ?? []),
    ...(context.activation?.evidence.map(e => e.identityKey) ?? []),
    ...(context.d10?.evidence.map(e => e.identityKey) ?? [])
  ]);
  const c11 = context.canonicalConclusion;
  const seen = new Set<string>();
  for (const claim of claims) {
    let invalid = false;
    const fail = (code: CareerInterpretationDiagnosticCode) => {
      diagnostics.add(code);
      invalid = true;
    };
    if (!claim.id || seen.has(claim.id)) fail('P4_CLAIM_SOURCE_UNRESOLVED');
    seen.add(claim.id);
    if (!claim.canonicalSourceReferences.length
      || claim.canonicalSourceReferences.some(r => !resolvesReference(context, r))) {
      fail('P4_CLAIM_SOURCE_UNRESOLVED');
    }
    const linked = claim.relationshipIds.map(id => relationshipIndex.get(id));
    if (linked.some(r => !r)) fail('P4_RELATIONSHIP_NOT_ESTABLISHED');
    if (claim.status === 'ESTABLISHED'
      && linked.some(r => r && (r.kind === 'INCOMPLETE' || r.kind === 'UNAVAILABLE' || r.kind === 'DOES_NOT_ESTABLISH'))) {
      fail('P4_RELATIONSHIP_NOT_ESTABLISHED');
    }
    if (claim.status === 'ESTABLISHED' && claim.kind !== 'OVERALL_CONCLUSION'
      && (claim.kind === 'SUPPORT' || claim.kind === 'CHALLENGE' || claim.kind === 'ACTIVATION'
        || claim.kind === 'EXPRESSION' || claim.kind === 'QUALIFICATION')
      && claim.relationshipIds.length === 0) fail('P4_RELATIONSHIP_NOT_ESTABLISHED');
    const conclusionOnly = (claim.kind === 'OVERALL_CONCLUSION' || claim.kind === 'FOUNDATION')
      && claim.canonicalSourceReferences.every(r => r.source === 'C11');
    if (claim.status === 'ESTABLISHED' && claim.evidenceIdentityKeys.length === 0 && !conclusionOnly
      && claim.kind !== 'TIMING') fail('P4_EVIDENCE_IDENTITY_UNRESOLVED');

    for (const identity of claim.evidenceIdentityKeys) {
      if (!canonicalEvidence.has(identity) && !accounting.has(identity)) {
        fail('P4_EVIDENCE_IDENTITY_UNRESOLVED');
      }
    }
    const linkedIdentities = new Set(linked.flatMap(r => r?.evidenceIdentityKeys ?? []));
    if (claim.relationshipIds.length && claim.evidenceIdentityKeys.some(id => !linkedIdentities.has(id))
      && !conclusionOnly) fail('P4_EVIDENCE_IDENTITY_UNRESOLVED');
    const accountedOccurrences = new Set(claim.evidenceIdentityKeys.flatMap(id => accounting.get(id)?.sourceIds ?? []));
    if (claim.occurrenceIds.some(id => !accountedOccurrences.has(id))) fail('P4_OCCURRENCE_REFERENCE_INVALID');
    if (claim.status === 'ESTABLISHED' && claim.kind === 'OVERALL_CONCLUSION'
      && (!c11 || claim.parameters.finalStatus !== c11.finalStatus || claim.parameters.finalDirection !== c11.finalDirection
        || claim.parameters.finalStrength !== c11.finalStrength)) fail('P4_NATAL_AUTHORITY_PROTECTED');
    if (claim.kind === 'FOUNDATION' && c11
      && (claim.parameters.natalDirection !== c11.natalDirection || claim.parameters.natalStrength !== c11.natalStrength)) {
      fail('P4_NATAL_AUTHORITY_PROTECTED');
    }
    if (claim.status === 'ESTABLISHED' && claim.kind === 'QUALIFICATION'
      && linked.some(r => r?.sourceAssessment === 'C10' && r.kind !== 'QUALIFIES' && r.kind !== 'CHALLENGES')) {
      fail('P4_D10_QUALIFICATION_ONLY');
    }
    if (!invalid) accepted.push(claim);
    else rejected.push(claim.id);
  }
  return Object.freeze({
    claims: Object.freeze(accepted), rejectedClaimIds: Object.freeze(rejected),
    diagnostics: Object.freeze([...diagnostics])
  });
}

/** Build only authorized claims from C11 and the already-classified P4-02 relationships. */
export function buildCareerInterpretationClaims(
  context: CareerInterpretationContext,
  relationships: readonly InterpretationRelationship[]
): CareerInterpretationClaimsResult {
  const c11 = context.canonicalConclusion;
  if (!c11) return Object.freeze({ claims: Object.freeze([]), diagnostics: Object.freeze(['P4_C11_UNAVAILABLE' as const]) });
  const proposed: InterpretationClaim[] = [];
  const byId = new Map(relationships.map(r => [r.id, r]));
  const take = (id: string): readonly InterpretationRelationship[] => {
    const r = byId.get(id);
    return r ? [r] : [];
  };
  const foundationStatus: ClaimStatus = context.availability.foundation === 'AVAILABLE' ? 'ESTABLISHED'
    : context.availability.foundation === 'UNAVAILABLE' ? 'UNAVAILABLE'
    : context.availability.foundation === 'INSUFFICIENT' ? 'INSUFFICIENT' : 'PARTIAL';
  proposed.push(buildClaim('FOUNDATION', 'FOUNDATION', foundationStatus, 'FOUNDATION_CANONICAL',
    [ref('C11', 'natalDirection'), ref('C11', 'natalStrength')], [],
    { natalDirection: c11.natalDirection, natalStrength: c11.natalStrength }));
  proposed.push(buildClaim('OVERALL_CONCLUSION', 'OVERALL_CONCLUSION',
    c11.finalStatus === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT' : 'ESTABLISHED',
    'OVERALL_CANONICAL', [ref('C11', 'finalStatus'), ref('C11', 'finalDirection'),
      ref('C11', 'finalStrength'), ref('C11', 'confidence')],
    [], { finalStatus: c11.finalStatus, finalDirection: c11.finalDirection,
      finalStrength: c11.finalStrength, confidence: c11.confidence }));
  const relationClaims: Readonly<Record<RelationshipKind, ClaimKind | null>> = {
    SUPPORTS: 'SUPPORT', QUALIFIES: 'QUALIFICATION', CHALLENGES: 'CHALLENGE',
    REFINES: 'EXPRESSION', ACTIVATES: 'ACTIVATION',
    DOES_NOT_ESTABLISH: null, INCOMPLETE: null, UNAVAILABLE: null
  };
  for (const relation of relationships) {
    const claimKind = relationClaims[relation.kind];
    if (!claimKind) continue;
    // Producer-level claims must use producer evidence; no inference from overall C11 evidence.
    // C11-owned natal->final relationships use C11 authority, not invented raw provenance.
    const c11Only = relation.id === 'NATAL_FINAL';
    const evidenceBacked = relation.evidenceIdentityKeys.length > 0;
    const status: ClaimStatus = c11Only || evidenceBacked ? 'ESTABLISHED' : 'PARTIAL';
    const kind: ClaimKind = c11Only ? relation.kind === 'CHALLENGES' ? 'CHALLENGE' : 'SUPPORT' : claimKind;
    proposed.push(buildClaim('REL:' + relation.id, kind, status,
      'RELATIONSHIP_' + relation.kind, relation.canonicalSourceReferences, take(relation.id),
      { relationshipKind: relation.kind, source: relation.sourceAssessment, target: relation.targetAssessment }));
  }
  const transitRelationship = take('TRANSIT_CONTEXT');
  if (context.transit !== null && context.transit !== 'UNKNOWN'
    && transitRelationship[0]?.kind === 'QUALIFIES') {
    proposed.push(buildClaim('TIMING', 'TIMING', 'ESTABLISHED', 'TIMING_CANONICAL',
      [ref('C11', 'timingStatus'), ref('C11', 'currentPressure')],
      transitRelationship, { timingStatus: c11.timingStatus, currentPressure: c11.currentPressure }));
  }
  for (const id of ['D10_NATAL', 'DASHA_EXPRESSION', 'EXPRESSION_NATAL', 'TRANSIT_CONTEXT']) {
    const relation = byId.get(id);
    if (!relation || (relation.kind !== 'UNAVAILABLE' && relation.kind !== 'INCOMPLETE')) continue;
    proposed.push(buildClaim('LIMITATION:' + id, 'LIMITATION',
      relation.kind === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'PARTIAL', 'RELATIONSHIP_INCOMPLETE',
      relation.canonicalSourceReferences.length ? relation.canonicalSourceReferences : [ref('C11', 'finalStatus')],
      [relation], { relationshipId: id }, relation.limitations));
  }
  const checked = validateCareerInterpretationClaims(context, relationships, proposed);
  return Object.freeze({ claims: checked.claims, diagnostics: checked.diagnostics });
}
