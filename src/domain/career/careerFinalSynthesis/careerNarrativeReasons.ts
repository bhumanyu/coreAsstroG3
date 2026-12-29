import { UNRESOLVED_IDENTITY_SENTINEL } from '../../interpretation/DomainEvidence';
import { Planet } from '../../../types';
import type { CareerHouseRelationshipType } from '../careerHouseRelationship';
import type { CareerLordRole } from '../careerLordRelationshipSemantics';
import { toDomainEvidence } from '../careerStructuralReasoningIntegration';
import type { CareerFinalSynthesisIntegrationInput } from './careerFinalSynthesisCanonicalTypes';
import type { CareerEvidenceGroupScope, CareerSemanticEvidenceGroup } from './careerSemanticEvidenceGroups';

export const RELATIONSHIP_TYPES = ['COMMON_LORD', 'LORD_IN_HOUSE', 'EXCHANGE', 'LORD_CONJUNCTION', 'LORD_ASPECT', 'HOUSE_ASPECT'] as const satisfies readonly CareerHouseRelationshipType[];
export const LORD_ROLES = ['PRIMARY_LORD', 'SUPPORTING_LORD', 'CHALLENGING_LORD', 'NEUTRAL_LORD', 'SHARED_LORD'] as const satisfies readonly CareerLordRole[];
export type CareerNarrativeReasonFamily = 'NATAL_RELATIONSHIP' | 'DASHA_PERIOD' | 'D10_ASSESSMENT' | 'CANONICAL_RULE';
export type CareerNarrativeParticipant = {
  readonly house: number;
  readonly planet?: Planet;
  readonly role?: CareerLordRole;
  readonly placementHouse?: number;
};
type Base = { readonly scope: CareerEvidenceGroupScope; readonly direction: 'SUPPORT' | 'CHALLENGE';
  readonly ruleIds: readonly string[]; readonly identityId: string };
export type CareerNarrativeReasonParams = Base & (
  | { readonly family: 'NATAL_RELATIONSHIP'; readonly relationshipType: CareerHouseRelationshipType;
      readonly participants: readonly [CareerNarrativeParticipant, CareerNarrativeParticipant] }
  | { readonly family: 'DASHA_PERIOD'; readonly planet: Planet; readonly level: 'MD' | 'AD' | 'PD' }
  | { readonly family: 'D10_ASSESSMENT'; readonly assessment: 'DIRECTION' | 'EFFECT' | 'STRENGTH' | 'QUALIFICATION' }
  | { readonly family: 'CANONICAL_RULE' }
);
const sort = (values: readonly string[]) => [...new Set(values)].sort();
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const token = (value: unknown): value is string => typeof value === 'string' && value.trim() === value && value.length > 0 &&
  !/[<>\u0000-\u001f]/.test(value) && value !== UNRESOLVED_IDENTITY_SENTINEL;
const house = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12;
const planet = (value: unknown): value is Planet => Object.values(Planet).includes(value as Planet);
const exact = (value: Record<string, unknown>, required: string[], optional: string[] = []) =>
  required.every(key => Object.prototype.hasOwnProperty.call(value, key)) &&
  Object.keys(value).every(key => required.includes(key) || optional.includes(key));

function participant(value: unknown): value is CareerNarrativeParticipant {
  return record(value) && exact(value, ['house'], ['planet', 'role', 'placementHouse']) && house(value.house) &&
    (!('planet' in value) || planet(value.planet)) &&
    (!('role' in value) || LORD_ROLES.includes(value.role as CareerLordRole)) &&
    (!('placementHouse' in value) || house(value.placementHouse));
}

export function validateCareerNarrativeReason(value: unknown): value is CareerNarrativeReasonParams {
  if (!record(value) || !['C4_C7', 'C8', 'C9', 'C10', 'CONTEXT'].includes(value.scope as string) ||
    !['SUPPORT', 'CHALLENGE'].includes(value.direction as string) || !token(value.identityId) ||
    !Array.isArray(value.ruleIds) || !value.ruleIds.length || !value.ruleIds.every(token) ||
    JSON.stringify(value.ruleIds) !== JSON.stringify(sort(value.ruleIds))) return false;
  const base = ['scope', 'direction', 'ruleIds', 'identityId', 'family'];
  switch (value.family) {
    case 'NATAL_RELATIONSHIP':
      return value.scope === 'C4_C7' && exact(value, [...base, 'relationshipType', 'participants']) &&
        RELATIONSHIP_TYPES.includes(value.relationshipType as CareerHouseRelationshipType) &&
        Array.isArray(value.participants) && value.participants.length === 2 && value.participants.every(participant);
    case 'DASHA_PERIOD':
      return value.scope === 'C9' && exact(value, [...base, 'planet', 'level']) && planet(value.planet) &&
        ['MD', 'AD', 'PD'].includes(value.level as string);
    case 'D10_ASSESSMENT':
      return value.scope === 'C10' && exact(value, [...base, 'assessment']) &&
        ['DIRECTION', 'EFFECT', 'STRENGTH', 'QUALIFICATION'].includes(value.assessment as string) &&
        value.ruleIds.includes('C10_D10_' + value.assessment + '_RESOLUTION');
    case 'CANONICAL_RULE':
      return exact(value, base);
    default:
      return false;
  }
}

/** Group by the validated producer rule(s), semantic relationship/participant identity
 * and direction, never by scope or localized text. The exact C4 relationship
 * tuple is the finer identity; other families retain the canonical identity
 * when a precise relationship/period occurrence key is not available. */
export function careerNarrativeReasonKey(params: CareerNarrativeReasonParams): string {
  return JSON.stringify([params.ruleIds, params.direction, params.family,
    params.family === 'NATAL_RELATIONSHIP' ? [params.relationshipType, params.participants.map(item => [item.house, item.planet ?? null, item.role ?? null, item.placementHouse ?? null])] :
      params.identityId,
    params.family === 'NATAL_RELATIONSHIP' ? null :
      params.family === 'DASHA_PERIOD' ? [params.level, params.planet] :
        params.family === 'D10_ASSESSMENT' ? params.assessment : null]);
}

/** Read-only join to source records; no parsing identifiers or producer prose for facts. */
export function resolveCareerNarrativeReason(
  input: CareerFinalSynthesisIntegrationInput, group: CareerSemanticEvidenceGroup
): CareerNarrativeReasonParams | undefined {
  if (group.evidenceIdentityIds.length !== 1 || (group.direction !== 'SUPPORT' && group.direction !== 'CHALLENGE')) return;
  const base: Base = { scope: group.reasonCode, direction: group.direction, identityId: group.evidenceIdentityIds[0], ruleIds: Object.freeze(sort(group.ruleIds)) };
  const fallback: CareerNarrativeReasonParams = { ...base, family: 'CANONICAL_RULE' };
  if (!validateCareerNarrativeReason(fallback)) return;
  if (group.reasonCode === 'C4_C7') {
    // Reuse the upstream source-ID adapter to match the exact weighted record;
    // do not reconstruct relationships by parsing rule IDs or statements.
    const weighted = input.natal.evidence.filter(item => item.identityKey === base.identityId && item.ruleId && base.ruleIds.includes(item.ruleId));
    if (weighted.length === 1) {
      const upstreamIds = new Set(weighted[0].sourceIds);
      const matches = input.natal.structural.evidence.filter(item =>
        toDomainEvidence({ ...input.natal.structural, evidence: [item] }).some(row =>
          row.identityKey === base.identityId && row.ruleId && base.ruleIds.includes(row.ruleId) && upstreamIds.has(row.id)));
      if (matches.length === 1) {
        const item = matches[0], rel = item.relationship;
        const semantics = input.natal.lordRelationships.filter(row => row.sourceOccurrenceId === item.id &&
          row.relationshipType === rel.type && row.relationship.houseA === rel.houseA && row.relationship.houseB === rel.houseB &&
          row.lordA === rel.lordA && row.lordB === rel.lordB);
        const roles = semantics.length === 1 ? semantics[0] : undefined;
        const a: CareerNarrativeParticipant = { house: rel.houseA, ...(rel.lordA !== undefined ? { planet: rel.lordA } : {}),
          ...(roles ? { role: roles.lordARole } : {}), ...(rel.lordAHouse !== undefined ? { placementHouse: rel.lordAHouse } : {}) };
        const b: CareerNarrativeParticipant = { house: rel.houseB, ...(rel.lordB !== undefined ? { planet: rel.lordB } : {}),
          ...(roles ? { role: roles.lordBRole } : {}), ...(rel.lordBHouse !== undefined ? { placementHouse: rel.lordBHouse } : {}) };
        const reason: CareerNarrativeReasonParams = { ...base, family: 'NATAL_RELATIONSHIP', relationshipType: rel.type,
          participants: Object.freeze([Object.freeze(a), Object.freeze(b)] as const) };
        if (validateCareerNarrativeReason(reason)) return reason;
      }
    }
  } else if (group.reasonCode === 'C9') {
    const records = input.dasha.evidence.filter(row => row.identityKey === base.identityId);
    if (records.length === 1 && records[0].planet !== undefined) {
      const reason: CareerNarrativeReasonParams = { ...base, family: 'DASHA_PERIOD', planet: records[0].planet, level: records[0].level };
      if (validateCareerNarrativeReason(reason)) return reason;
    }
  } else if (group.reasonCode === 'C10') {
    const records = input.d10?.evidence.filter(row => row.identityKey === base.identityId) ?? [];
    if (records.length === 1) {
      const kinds = (['DIRECTION', 'EFFECT', 'STRENGTH', 'QUALIFICATION'] as const).filter(kind =>
        records[0].provenance.ruleIds.includes('C10_D10_' + kind + '_RESOLUTION') &&
        base.ruleIds.includes('C10_D10_' + kind + '_RESOLUTION'));
      if (kinds.length === 1) return { ...base, family: 'D10_ASSESSMENT', assessment: kinds[0] };
    }
  }
  return fallback;
}
