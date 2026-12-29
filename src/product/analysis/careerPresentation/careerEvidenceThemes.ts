import type { CareerNarrativeClaim, CareerNarrativeProjection } from '../../../domain/career/careerFinalSynthesis/careerNarrativeProjection';
import { careerNarrativeReasonKey, validateCareerNarrativeReason } from '../../../domain/career/careerFinalSynthesis/careerNarrativeReasons';

type ReasonClaim = Extract<CareerNarrativeClaim, { templateKey: 'reason'; status: 'READY' }>;

export interface CareerEvidenceThemeMember {
  readonly key: string;
  readonly claims: readonly ReasonClaim[];
  readonly evidenceIds: readonly string[];
  readonly occurrenceIds: readonly string[];
  readonly occurrenceCount: number;
}
export interface CareerEvidenceTheme {
  readonly theme: string;
  readonly supporting: readonly CareerEvidenceThemeMember[];
  readonly counter: readonly CareerEvidenceThemeMember[];
  readonly evidenceIds: readonly string[];
}
const unique = (values: readonly string[]) => [...new Set(values)].sort();
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

/** Presentation themes are containers only. Never infer a direction from member count. */
export function careerEvidenceThemes(projection: CareerNarrativeProjection): readonly CareerEvidenceTheme[] {
  const groups = new Map<string, ReasonClaim[]>();
  for (const claim of projection.claims) {
    if (claim.templateKey !== 'reason' || claim.status !== 'READY' || !validateCareerNarrativeReason(claim.templateParams)) continue;
    const params = claim.templateParams;
    if (params.direction !== 'SUPPORT' && params.direction !== 'CHALLENGE') continue;
    const key = careerNarrativeReasonKey(params);
    if (claim.claimType !== 'TRADITIONAL_INTERPRETATION' || claim.reasonCode !== 'CANONICAL_RULE_INDICATION' ||
        claim.claimId !== 'RULE:' + key || !claim.evidenceIdentityIds?.includes(params.identityId) ||
        !claim.evidenceOccurrenceIds?.length || JSON.stringify(claim.ruleIds) !== JSON.stringify(params.ruleIds) ||
        !claim.assessmentRefs?.some(ref => ref.startsWith('SEMANTIC_GROUP:'))) continue;
    groups.set(key, [...(groups.get(key) ?? []), claim]);
  }
  const themes = new Map<string, { theme: string; supporting: CareerEvidenceThemeMember[]; counter: CareerEvidenceThemeMember[] }>();
  for (const [key, claims] of [...groups.entries()].sort(([a], [b]) => compare(a, b))) {
    claims.sort((a,b) => compare(a.claimId,b.claimId) || compare(JSON.stringify(a), JSON.stringify(b)));
    const params = claims[0].templateParams;
    // D10 direction/effect/strength/qualification remain separate members but share a disclosure.
    const theme = params.family === 'NATAL_RELATIONSHIP' ? 'NATAL_RELATIONSHIP' : params.family === 'D10_ASSESSMENT' ? 'D10_ASSESSMENT' : params.family === 'DASHA_PERIOD' ? 'DASHA_PERIOD' : params.scope;
    const group = themes.get(theme) ?? { theme, supporting: [], counter: [] };
    const occurrenceIds = unique(claims.flatMap(c => c.evidenceOccurrenceIds));
    group[params.direction === 'SUPPORT' ? 'supporting' : 'counter'].push({
      key, claims, evidenceIds: unique(claims.flatMap(c => c.evidenceIdentityIds)), occurrenceIds, occurrenceCount: occurrenceIds.length
    });
    themes.set(theme, group);
  }
  return [...themes.values()].sort((a,b) => compare(a.theme,b.theme)).map(group => ({
    ...group, evidenceIds: unique([...group.supporting,...group.counter].flatMap(m => m.evidenceIds))
  }));
}

/** Repeated conflict messages with the same validated scope/reason share a notice, not a ledger row. */
export function careerConflictNotices(claims: readonly CareerNarrativeClaim[]) {
  const groups = new Map<string, CareerNarrativeClaim[]>();
  for (const claim of claims) {
    const key = claim.templateKey === 'conflict' && claim.status === 'READY'
      ? JSON.stringify([claim.templateKey, claim.reasonCode, claim.templateParams.scope])
      : claim.claimId;
    groups.set(key, [...(groups.get(key) ?? []), claim]);
  }
  return [...groups.entries()].map(([key, members]) => ({ key, members, count: members.length }));
}
