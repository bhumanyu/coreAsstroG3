import { Planet, Sign } from '../../../types';
import { careerNarrativeReasonKey, resolveCareerNarrativeReason, validateCareerNarrativeReason, type CareerNarrativeReasonParams } from './careerNarrativeReasons';
import type { CareerFinalDirection, CareerFinalStrength, CareerFinalStatus, CareerFinalConfidence, CareerFinalSynthesisResult } from './careerFinalSynthesisTypes';
import type { CareerEvidenceCoverageState, CareerEvidenceScopeCoverage } from './careerEvidenceCoverage';
import type { CareerFinalSynthesisIntegrationInput } from './careerFinalSynthesisCanonicalTypes';
import type { CareerSemanticEvidenceGroup, CareerEvidenceGroupScope } from './careerSemanticEvidenceGroups';

type NarrativeParams = {
  natal: { readonly direction: CareerFinalDirection; readonly strength: CareerFinalStrength };
  integrated: { readonly status: CareerFinalStatus; readonly direction: CareerFinalDirection; readonly strength: CareerFinalStrength; readonly confidence: CareerFinalConfidence };
  traditional: { readonly scope: CareerEvidenceGroupScope; readonly direction: 'SUPPORT' | 'CHALLENGE' };
  reason: CareerNarrativeReasonParams;
  limitation: { readonly scope: CareerEvidenceScopeCoverage['scope']; readonly state: Exclude<CareerEvidenceCoverageState, 'QUALIFIED'> };
  conflict: { readonly scope: CareerEvidenceGroupScope };
  chartFact: { readonly planet: Planet; readonly house: number };
};

export type CareerNarrativeTemplateKey = keyof NarrativeParams;
type ClaimTypeByTemplate = {
  natal: 'QUALIFIED_CONCLUSION'; integrated: 'QUALIFIED_CONCLUSION'; traditional: 'TRADITIONAL_INTERPRETATION';
  reason: 'TRADITIONAL_INTERPRETATION'; limitation: 'LIMITATION'; conflict: 'LIMITATION'; chartFact: 'CHART_FACT';
};
interface NarrativeReferences {
  readonly claimId: string;
  readonly reasonCode: string;
  readonly evidenceIdentityIds: readonly string[];
  readonly evidenceOccurrenceIds: readonly string[];
  readonly ruleIds: readonly string[];
  /** Non-canonical assessment references, including D10_CHART_FACT:PLANET/HOUSE lookup keys.
   * Chart facts do not own canonical evidence occurrence or rule IDs. */
  readonly assessmentRefs: readonly string[];
}
export type CareerNarrativeClaim = {
  [K in CareerNarrativeTemplateKey]: NarrativeReferences & {
    readonly templateKey: K;
    readonly claimType: ClaimTypeByTemplate[K];
  } & ({ readonly status: 'READY'; readonly templateParams: NarrativeParams[K] } |
       { readonly status: 'UNAVAILABLE'; readonly unavailableReason: 'SOURCE_UNRESOLVED' | 'ASSESSMENT_UNAVAILABLE' | 'INVALID_TEMPLATE_PARAMS'; readonly templateParams?: never })
}[CareerNarrativeTemplateKey];

export interface CareerNarrativeProjection {
  readonly version: 'CAREER-NARRATIVE-v1';
  readonly groups: readonly CareerSemanticEvidenceGroup[];
  readonly coverage: readonly CareerEvidenceScopeCoverage[];
  readonly claims: readonly CareerNarrativeClaim[];
}

const DIRECTIONS = ['SUPPORT','CHALLENGE','CONDITIONAL','MIXED','NEUTRAL','UNAVAILABLE'];
const STRENGTHS = ['VERY_STRONG','STRONG','MODERATE','MIXED','WEAK','VERY_WEAK','UNDETERMINED'];
const STATUSES = ['SUPPORTED','CONDITIONALLY_SUPPORTED','MIXED','CHALLENGED','INSUFFICIENT_DATA'];
const CONFIDENCES = ['HIGH','MEDIUM','LOW'];
const SCOPES = ['NATAL','EXPRESSION','DASHA','D10','D10_EXPRESSION','TRANSIT'];
const GROUP_SCOPES = ['C4_C7','C8','C9','C10','CONTEXT'];
const LIMITATIONS = ['NOT_PROVIDED','NO_CANDIDATES','CANDIDATES_ONLY','PARTIALLY_QUALIFIED','CONFLICTED','INVALID_SOURCE'];
const allowed = (values: readonly unknown[]) => (value: unknown) => values.includes(value);
const schema = {
  natal: { direction: allowed(DIRECTIONS), strength: allowed(STRENGTHS) },
  integrated: { status: allowed(STATUSES), direction: allowed(DIRECTIONS), strength: allowed(STRENGTHS), confidence: allowed(CONFIDENCES) },
  traditional: { scope: allowed(GROUP_SCOPES), direction: allowed(['SUPPORT','CHALLENGE']) },
  reason: {},
  limitation: { scope: allowed(SCOPES), state: allowed(LIMITATIONS) },
  conflict: { scope: allowed(GROUP_SCOPES) },
  chartFact: { planet: allowed(Object.values(Planet)), house: (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12 }
} satisfies Record<CareerNarrativeTemplateKey, Record<string, (value: unknown) => boolean>>;

export function validateCareerNarrativeParams<K extends CareerNarrativeTemplateKey>(key: K, params: unknown): params is NarrativeParams[K] {
  if (key === 'reason') return validateCareerNarrativeReason(params);
  if (!Object.prototype.hasOwnProperty.call(schema, key) || !params || typeof params !== 'object' || Array.isArray(params)) return false;
  const record = params as Record<string, unknown>;
  const fields = Object.entries(schema[key]);
  return Object.keys(record).length === fields.length && fields.every(([name, valid]) =>
    Object.prototype.hasOwnProperty.call(record, name) && valid(record[name]));
}

const unique = (values: readonly string[]) => Object.freeze([...new Set(values)].sort());
function refs(claimId: string, reasonCode: string, groups: readonly CareerSemanticEvidenceGroup[], assessmentRefs: readonly string[]): NarrativeReferences {
  return {
    claimId, reasonCode, evidenceIdentityIds: unique(groups.flatMap(group => group.evidenceIdentityIds)),
    evidenceOccurrenceIds: unique(groups.flatMap(group => group.evidenceOccurrenceIds)),
    ruleIds: unique(groups.flatMap(group => group.ruleIds)), assessmentRefs: unique(assessmentRefs)
  };
}

/** No free text input, no scoring, no new rules. Claims reflect already-owned assessment records. */
export function buildCareerNarrativeProjection(
  input: CareerFinalSynthesisIntegrationInput, synthesis: CareerFinalSynthesisResult,
  groups: readonly CareerSemanticEvidenceGroup[]
): CareerNarrativeProjection {
  const claims: CareerNarrativeClaim[] = [];
  const resolved = new Set(synthesis.evidenceIntegrity?.resolvedIdentities ?? []);
  const linked = groups.filter(group => group.evidenceIdentityIds.length > 0 &&
    group.evidenceIdentityIds.every(id => resolved.has(id)) && group.projectedOccurrenceIds.length > 0);
  const natal = linked.filter(group => group.reasonCode === 'C4_C7');
  const natalParams = { direction: synthesis.natalDirection, strength: synthesis.natalStrength };
  const integratedParams = { status: synthesis.finalStatus, direction: synthesis.finalDirection, strength: synthesis.finalStrength, confidence: synthesis.confidence };
  const natalReady = natal.some(group => group.ruleIds.length > 0 && group.ruleIds.every(rule => synthesis.ruleIds.includes(rule)) && (group.qualification === 'QUALIFIED' || group.qualification === 'CONFLICTED')) && natalParams.direction !== 'UNAVAILABLE' && natalParams.strength !== 'UNDETERMINED' &&
    validateCareerNarrativeParams('natal', natalParams);
  claims.push({ ...refs('C11:NATAL','C11_NATAL_ASSESSMENT',natal,['C11:NATAL']), templateKey:'natal', claimType:'QUALIFIED_CONCLUSION',
    ...(natalReady ? { status:'READY', templateParams:natalParams } : { status:'UNAVAILABLE', unavailableReason:'ASSESSMENT_UNAVAILABLE' }) });
  const integratedReady = natalReady && synthesis.evidenceIntegrity?.complete === true &&
    synthesis.finalStatus !== 'INSUFFICIENT_DATA' && validateCareerNarrativeParams('integrated', integratedParams);
  claims.push({ ...refs('C11:INTEGRATED','C11_INTEGRATED_ASSESSMENT',linked,['C11:INTEGRATED']), templateKey:'integrated', claimType:'QUALIFIED_CONCLUSION',
    ...(integratedReady ? { status:'READY', templateParams:integratedParams } : { status:'UNAVAILABLE', unavailableReason:'ASSESSMENT_UNAVAILABLE' }) });
  const reasons = new Map<string, { params: CareerNarrativeReasonParams; groups: CareerSemanticEvidenceGroup[] }>();
  const summaries = new Map<string, CareerSemanticEvidenceGroup[]>();
  for (const group of groups) {
    if (group.qualification === 'CONFLICTED') {
      claims.push({ ...refs('CONFLICT:'+group.semanticKey,'EVIDENCE_CLASSIFICATION_CONFLICT',[group],['SEMANTIC_GROUP:'+group.semanticKey]),
        templateKey:'conflict', claimType:'LIMITATION', status:'READY', templateParams:{ scope:group.reasonCode } });
    } else if (group.qualification === 'QUALIFIED' && group.ruleIds.length > 0 &&
      group.ruleIds.every(rule => synthesis.ruleIds.includes(rule)) && linked.includes(group) &&
      (group.direction === 'SUPPORT' || group.direction === 'CHALLENGE')) {
      const params = resolveCareerNarrativeReason(input, group);
      if (!params) continue;
      const key = careerNarrativeReasonKey(params);
      const existing = reasons.get(key);
      if (existing) {
        existing.groups.push(group);
        // A finer relationship key can cover more than one canonical identity.
        // Keep all references and choose the representative parameter deterministically.
        if (params.identityId < existing.params.identityId) existing.params = params;
      } else reasons.set(key, { params, groups: [group] });
      const summaryKey = JSON.stringify([group.reasonCode, group.direction]);
      const summary = summaries.get(summaryKey) ?? [];
      summary.push(group); summaries.set(summaryKey, summary);
    }
  }
  for (const [key, value] of reasons) {
    claims.push({ ...refs('RULE:'+key, 'CANONICAL_RULE_INDICATION', value.groups,
      value.groups.map(group => 'SEMANTIC_GROUP:'+group.semanticKey)),
      templateKey: 'reason', claimType: 'TRADITIONAL_INTERPRETATION', status: 'READY', templateParams: value.params });
  }
  for (const [key, value] of summaries) {
    const scope = value[0].reasonCode;
    const direction = value[0].direction;
    if (direction !== 'SUPPORT' && direction !== 'CHALLENGE') continue;
    claims.push({ ...refs('SUMMARY:'+key, 'CANONICAL_SCOPE_SUMMARY', value,
      value.map(group => 'SEMANTIC_GROUP:'+group.semanticKey)),
      templateKey: 'traditional', claimType: 'TRADITIONAL_INTERPRETATION', status: 'READY', templateParams: { scope, direction } });
  }
  for (const assessment of synthesis.evidenceScopeCoverage ?? []) {
    if (assessment.state === 'QUALIFIED') continue;
    const relevant = groups.filter(group => group.evidenceIdentityIds.some(id => assessment.evidenceIdentityIds.includes(id)));
    claims.push({ ...refs('COVERAGE:'+assessment.scope,assessment.reasonCode,relevant,['COVERAGE:'+assessment.scope]),
      templateKey:'limitation', claimType:'LIMITATION', status:'READY', templateParams:{ scope:assessment.scope, state:assessment.state } });
  }
  // Chart facts are observations, not interpretations. Only unique, mutually
  // consistent D10 planet and house records can supply a placement claim.
  const facts = synthesis.d10QualificationValidation?.status === 'VALID' ? input.d10?.chartFacts : undefined;
  if (facts && Array.isArray(facts.planets) && Array.isArray(facts.houses)) {
    for (const planet of Object.values(Planet)) {
      const records = facts.planets.filter(row => row.planet === planet);
      if (records.length !== 1) continue;
      const row = records[0];
      const houses = facts.houses.filter(h => h.house === row.house);
      const occupying = facts.houses.filter(h => h.occupants.includes(planet));
      const params = { planet, house: row.house };
      if (houses.length !== 1 || occupying.length !== 1 || occupying[0] !== houses[0] ||
          !Object.values(Sign).includes(row.sign) || houses[0].sign !== row.sign || !validateCareerNarrativeParams('chartFact', params)) continue;
      claims.push({ ...refs('D10:FACT:'+planet,'D10_VALIDATED_PLACEMENT',[],['D10_CHART_FACT:PLANET:'+planet,'D10_CHART_FACT:HOUSE:'+row.house]),
        templateKey:'chartFact',claimType:'CHART_FACT',status:'READY',templateParams:params });
    }
  }
  const orderedClaims = claims.sort((a,b) => a.claimId < b.claimId ? -1 : a.claimId > b.claimId ? 1 : 0)
    .map(claim => Object.freeze({ ...claim, ...(claim.status === 'READY' ? { templateParams: Object.freeze(claim.templateParams) } : {}) }) as CareerNarrativeClaim);
  return Object.freeze({ version:'CAREER-NARRATIVE-v1', groups:Object.freeze([...groups]), coverage:Object.freeze([...(synthesis.evidenceScopeCoverage ?? [])]), claims:Object.freeze(orderedClaims) });
}
