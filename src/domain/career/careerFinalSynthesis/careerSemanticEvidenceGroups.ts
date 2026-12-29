import type { DomainEvidence } from '../../interpretation/DomainEvidence';
import { tryResolveC11SemanticIdentity } from '../../interpretation/DomainEvidence';
import type { SemanticEvidenceGroup } from '../canonicalCareerEvidenceMapper';
import type { CareerFactorEligibility } from './careerFactorEligibility';

export type CareerEvidenceGroupScope = 'C4_C7' | 'C8' | 'C9' | 'C10' | 'CONTEXT';
export type CareerEvidenceGroupDirection = 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL';
export interface CareerSemanticEvidenceGroup {
  readonly semanticKey: string;
  readonly reasonCode: CareerEvidenceGroupScope;
  readonly direction: CareerEvidenceGroupDirection;
  readonly evidenceIdentityIds: readonly string[];
  readonly evidenceOccurrenceIds: readonly string[];
  /** IDs of the canonical rows currently projected after accounting dedup. */
  readonly projectedOccurrenceIds: readonly string[];
  readonly sourceEvidenceIds: readonly string[];
  readonly ruleIds: readonly string[];
  readonly qualification: CareerFactorEligibility | 'CONFLICTED';
  readonly conflictCodes: readonly ('IDENTITY_UNRESOLVED' | 'OCCURRENCE_CONFLICT' | 'RELATIONSHIP_CONFLICT' | 'DIRECTION_CONFLICT' | 'ACCOUNTING_UNRESOLVED')[];
}

const sorted = (xs: readonly string[]): readonly string[] => Object.freeze([...new Set(xs)].sort());
const scopeOf = (row: DomainEvidence, expressionIds: ReadonlySet<string>): CareerEvidenceGroupScope =>
  row.phase === 'NATAL_PROMISE' && row.source === 'C4_STRUCTURAL_REASONING' ? 'C4_C7' :
  row.phase === 'MODIFIER' && row.source === 'D1' && !!row.identityKey && expressionIds.has(row.identityKey) ? 'C8' :
  row.phase === 'DASHA_ACTIVATION' && row.source === 'DASHA' ? 'C9' :
  row.phase === 'VARGA_CONFIRMATION' && row.source === 'D10' ? 'C10' : 'CONTEXT';

/**
 * Pure read projection over canonical rows plus the pre-dedup occurrence trace.
 * The producer's semantic identity is the relationship discriminator; when
 * participant or relationship metadata is absent, do not infer it from prose.
 * Multiple records with inconsistent structured metadata are kept together
 * with an explicit conflict, never a first-wins merge.
 */
export function groupCareerSemanticEvidence(
  evidence: readonly DomainEvidence[],
  trace: readonly SemanticEvidenceGroup[],
  expressionIds: ReadonlySet<string>,
  eligibility: ReadonlyMap<string, CareerFactorEligibility>
): readonly CareerSemanticEvidenceGroup[] {
  const rows = new Map<string, DomainEvidence[]>();
  const occurrenceClaims = new Map<string, Set<string>>();
  const register = (id: string, fingerprint: string) => {
    const values = occurrenceClaims.get(id) ?? new Set<string>();
    values.add(fingerprint); occurrenceClaims.set(id, values);
  };
  for (const row of evidence) {
    const identity = tryResolveC11SemanticIdentity(row);
    const key = JSON.stringify(identity ? ['IDENTITY', identity] : ['UNRESOLVED', row.id]);
    const group = rows.get(key) ?? []; group.push(row); rows.set(key, group);
    register(row.id, JSON.stringify([key, scopeOf(row, expressionIds), row.polarity, row.role, row.ruleId ?? null,
      row.planet ?? null, row.house ?? null, row.strength, sorted(row.rootEvidenceIds ?? [])]));
  }
  const traceByIdentity = new Map<string, SemanticEvidenceGroup[]>();
  const rawOwners = new Map<string, Set<string>>();
  for (const item of trace) {
    const values = traceByIdentity.get(item.identityKey) ?? []; values.push(item); traceByIdentity.set(item.identityKey, values);
    for (const raw of item.occurrences) {
      const owners = rawOwners.get(raw.id) ?? new Set<string>();
      owners.add(JSON.stringify([item.identityKey, raw.polarity, raw.producerStage, raw.ruleId ?? null, sorted(raw.rootEvidenceIds)]));
      rawOwners.set(raw.id, owners);
    }
  }
  const result: CareerSemanticEvidenceGroup[] = [];
  for (const [key, group] of rows) {
    const identity = tryResolveC11SemanticIdentity(group[0]);
    const scopes = sorted(group.map(row => scopeOf(row, expressionIds)));
    const scope = scopes.length === 1 ? scopes[0] as CareerEvidenceGroupScope : 'CONTEXT';
    const relationships = sorted(group.map(row => JSON.stringify([scopeOf(row, expressionIds), row.role,
      row.planet ?? null, row.house ?? null, row.ruleId ?? null, row.timing?.period ?? null, sorted(row.rootEvidenceIds ?? [])])));
    const traces = identity ? traceByIdentity.get(identity) ?? [] : [];
    const occurrences = traces.flatMap(t => t.occurrences);
    const occurrenceIds = sorted(occurrences.length ? occurrences.map(row => row.id) : group.map(row => row.id));
    const projected = sorted(group.map(row => row.id));
    const polarities = sorted([...group.map(row => row.polarity), ...occurrences.map(row => row.polarity)]);
    const conflictCodes: CareerSemanticEvidenceGroup['conflictCodes'][number][] = [];
    if (!identity) conflictCodes.push('IDENTITY_UNRESOLVED');
    if (relationships.length !== 1) conflictCodes.push('RELATIONSHIP_CONFLICT');
    if ([...occurrenceIds, ...projected].some(id => (occurrenceClaims.get(id)?.size ?? 0) > 1 || (rawOwners.get(id)?.size ?? 0) > 1)) conflictCodes.push('OCCURRENCE_CONFLICT');
    if (polarities.length > 1 || traces.some(t => t.mixed || (t.classificationConflicts?.length ?? 0) > 0)) conflictCodes.push('DIRECTION_CONFLICT');
    if (traces.length !== 1) conflictCodes.push('ACCOUNTING_UNRESOLVED');
    const direction: CareerEvidenceGroupDirection = polarities.length > 1 ? 'MIXED' : polarities[0] === 'SUPPORTING' ? 'SUPPORT' : polarities[0] === 'CHALLENGING' ? 'CHALLENGE' : 'NEUTRAL';
    const qualification = conflictCodes.length ? 'CONFLICTED' : group.every(row => eligibility.get(row.id) === 'QUALIFIED') ? 'QUALIFIED' :
      group.some(row => eligibility.get(row.id) === 'UNAVAILABLE') ? 'UNAVAILABLE' : 'CONTEXTUAL';
    result.push(Object.freeze({
      semanticKey: JSON.stringify([scope, key, relationships]),
      reasonCode: scope, direction,
      evidenceIdentityIds: Object.freeze(identity ? [identity] : []),
      evidenceOccurrenceIds: occurrenceIds, projectedOccurrenceIds: projected,
      sourceEvidenceIds: sorted([...group.flatMap(row => row.relatedEvidenceIds), ...occurrences.flatMap(row => row.relatedEvidenceIds)]),
      ruleIds: sorted([...group.map(row => row.ruleId), ...occurrences.map(row => row.ruleId)].filter((id): id is string => !!id)),
      qualification, conflictCodes: Object.freeze([...conflictCodes].sort())
    }));
  }
  // A trace without a projected canonical identity must not disappear.
  for (const [id, traces] of traceByIdentity) {
    if (rows.has(JSON.stringify(['IDENTITY', id]))) continue;
    const occurrences = traces.flatMap(t => t.occurrences);
    result.push(Object.freeze({ semanticKey: JSON.stringify(['CONTEXT', 'UNPROJECTED', id]), reasonCode: 'CONTEXT',
      direction: 'NEUTRAL', evidenceIdentityIds: Object.freeze([id]), evidenceOccurrenceIds: sorted(occurrences.map(x => x.id)),
      projectedOccurrenceIds: Object.freeze([]), sourceEvidenceIds: sorted(occurrences.flatMap(x => x.relatedEvidenceIds)),
      ruleIds: sorted(occurrences.map(x => x.ruleId).filter((v): v is string => !!v)),
      qualification: 'UNAVAILABLE', conflictCodes: Object.freeze(['ACCOUNTING_UNRESOLVED'] as const) }));
  }
  return Object.freeze(result.sort((a, b) => a.semanticKey < b.semanticKey ? -1 : a.semanticKey > b.semanticKey ? 1 : 0));
}
