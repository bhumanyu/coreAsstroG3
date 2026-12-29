import type { CareerMechanismCandidate } from '../careerMechanism/careerMechanismTypes';
import type { PatternCandidate, PatternQualification, ResolvedMechanism } from '../orchestration/canonicalCareerContracts';
import { isEstablishingMechanismEvidence, normalizeCareerExpressionSources, sourceFingerprint } from '../careerExpression/careerExpressionSourceIntegrity';
import { CAREER_NATAL_PATHWAY_DISCOVERY_RULES, type CareerNatalPathwayDiscoveryRule } from './careerNatalPathwayRules';
import type {
  CareerNatalPathwayAssessment, CareerNatalPathwayDiagnosticCode, CareerNatalPathwayEvidence,
  CareerNatalPathwayInput, CareerNatalPathwayModeAssessment
} from './careerNatalPathwayTypes';

type Diagnostic = CareerNatalPathwayAssessment['diagnostics'][number];

function unique<T extends string>(values: readonly T[]): readonly T[] {
  return Object.freeze([...new Set(values.filter(value => value.trim().length > 0))].sort());
}

function houses(values: readonly number[]): readonly number[] {
  return Object.freeze([...new Set(values)].sort((a, b) => a - b));
}

/** Ambiguous IDs are not resolved by traversal order. Exact duplicates collapse. */
function uniqueRecords<T>(values: readonly T[], idOf: (record: T) => string, conflict: (id: string) => void, invalidIdentity: (id: string) => void): Map<string, T> {
  const grouped = new Map<string, T[]>();
  for (const value of values) {
    const id = idOf(value);
    const group = grouped.get(id) ?? [];
    group.push(value);
    grouped.set(id, group);
  }
  const result = new Map<string, T>();
  for (const [id, group] of grouped) {
    if (!id.trim()) invalidIdentity(id);
    else if (new Set(group.map(sourceFingerprint)).size > 1) conflict(id);
    else result.set(id, group[0]);
  }
  return result;
}

function compare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function sameIds(left: readonly string[] | undefined, right: readonly string[] | undefined): boolean {
  return sourceFingerprint(left ?? []) === sourceFingerprint(right ?? []);
}

/** Link only source evidence owned by this exact C7 candidate and C4 pattern. */
function buildEvidence(
  rule: CareerNatalPathwayDiscoveryRule,
  resolved: ResolvedMechanism,
  candidate: CareerMechanismCandidate,
  pattern: PatternCandidate,
  qualification: PatternQualification
): CareerNatalPathwayEvidence | undefined {
  const source = pattern.sourcePattern;
  if (resolved.candidateId !== candidate.candidateId ||
      resolved.patternId !== candidate.patternId ||
      resolved.mechanismType !== candidate.mechanismType ||
      resolved.candidateSet.patternId !== candidate.patternId ||
      (!resolved.candidateSet.candidates.some(item => item.candidateId === candidate.candidateId) ||
       resolved.candidateSet.candidates.some(item => item.candidateId === candidate.candidateId && sourceFingerprint(item) !== sourceFingerprint(candidate))) ||
      pattern.patternId !== candidate.patternId ||
      source.patternId !== pattern.patternId ||
      source.identityKey !== pattern.identityKey ||
      pattern.family !== source.family || pattern.classification !== source.classification || pattern.level !== source.level ||
      qualification.patternId !== pattern.patternId ||
      qualification.identityKey !== pattern.identityKey ||
      qualification.qualifiedPattern.patternId !== pattern.patternId ||
      qualification.qualifiedPattern.identityKey !== pattern.identityKey ||
      qualification.qualifiedPattern.status !== qualification.status ||
      sourceFingerprint(qualification.qualifiedPattern.sourcePattern) !== sourceFingerprint(source) ||
      (qualification.status !== 'QUALIFIED' && qualification.status !== 'INSUFFICIENT_DATA') ||
      !candidate.provenance.patternIds.includes(pattern.patternId) ||
      resolved.establishingEvidenceStatus !== 'RESOLVED_FOR_MECHANISM' ||
      !sameIds(resolved.acceptedEstablishingEvidenceIds, candidate.acceptedEstablishingEvidenceIds) ||
      !sameIds(resolved.rejectedEstablishingEvidenceIds, candidate.rejectedEstablishingEvidenceIds) ||
      !sameIds(resolved.firewallExcludedEstablishingEvidenceIds, candidate.firewallExcludedEstablishingEvidenceIds)) {
    return undefined;
  }

  const accepted = candidate.acceptedEstablishingEvidenceIds ?? [];
  const scope = candidate.provenance.houseIds ?? [];
  if (accepted.length === 0 ||
      scope.some(house => !Number.isInteger(house) || house < 1 || house > 12 || !source.houses.includes(house))) {
    return undefined;
  }
  const establishing = candidate.evidence.filter(item => isEstablishingMechanismEvidence(candidate, item));
  const establishingIds = unique(establishing.map(item => item.evidenceId));
  if (accepted.some(id => !establishingIds.includes(id))) return undefined;
  const sourceRelationships = new Set(source.provenance.establishingRelationshipIds);
  const relationshipIds = unique(establishing.flatMap(item => item.relationshipIds));
  if (!relationshipIds.length || relationshipIds.some(id => !sourceRelationships.has(id)) ||
      candidate.provenance.relationshipIds.some(id => !relationshipIds.includes(id))) {
    return undefined;
  }
  // Classification records may refer to one relationship or the whole source
  // network. Only keep rows that intersect the candidate's exact scope.
  const classification = source.evidence.filter(item =>
    item.relationshipId !== undefined && relationshipIds.includes(item.relationshipId) &&
    source.provenance.sourceNetworkIds.includes(item.sourceNetworkId) &&
    source.provenance.ruleIds.includes(item.ruleId));
  const classificationRuleIds = unique(classification.map(item => item.ruleId));
  const classificationEvidenceIds = unique(classification.map(item => item.evidenceId));
  // The establishing relationship and C7 row identities are the required
  // trace. Some producer classifications carry only network-level evidence;
  // that is not silently attributed to a specific relationship.
  const role: CareerNatalPathwayEvidence['role'] =
    rule.mode === 'EMPLOYMENT_SERVICE'
      ? scope.includes(6) && source.houses.includes(10) && source.topology === 'STAR'
        ? 'HYPOTHESIS_CONTEXT' : 'WORK_CONTEXT_ONLY'
      : rule.mode === 'INDEPENDENT_PRACTICE' || (rule.mode === 'BUSINESS_ACTIVITY' && candidate.mechanismType === 'ENTREPRENEURIAL_EFFORT')
        ? 'HYPOTHESIS_CONTEXT'
        : 'WORK_CONTEXT_ONLY';
  return Object.freeze({
    mechanismCandidateId: candidate.candidateId,
    mechanismType: candidate.mechanismType,
    patternId: pattern.patternId,
    patternIdentityKey: pattern.identityKey,
    patternQualificationStatus: qualification.status,
    role,
    scopedHouseIds: houses(scope),
    patternHouseIds: houses(source.houses),
    // The continuity helper allows explicitly accepted supplied evidence and
    // candidate-scoped generated structural rows. Keep the trace sets disjoint.
    establishingEvidenceIds: unique(accepted),
    structuralEvidenceIds: Object.freeze(establishingIds.filter(id => !accepted.includes(id))),
    establishingRelationshipIds: relationshipIds,
    patternClassificationEvidenceIds: classificationEvidenceIds,
    patternClassificationRuleIds: classificationRuleIds,
    participantIds: unique(establishing.flatMap(item => item.participantIds))
  });
}

/**
 * Discovery-only sibling of B05. Never consumes the compatibility
 * manifestation vocabulary or B02, and never creates DomainEvidence,
 * qualification, timestamps, scores, C11 inputs or a business recommendation.
 */
export function analyzeCareerNatalPathways(input: CareerNatalPathwayInput): CareerNatalPathwayAssessment {
  const foundation = input.foundation;
  const diagnostics: Diagnostic[] = [];
  const report = (code: CareerNatalPathwayDiagnosticCode, sourceId?: string) => {
    diagnostics.push(Object.freeze({ code, ...(sourceId ? { sourceId } : {}) }));
  };
  report('NATAL_PATHWAY_QUALIFICATION_METHOD_NOT_APPROVED');
  report('NATAL_PATHWAY_OUTCOME_LINK_NOT_ASSESSED');
  let sourceCoverage: CareerNatalPathwayAssessment['sourceCoverage'] = 'UNAVAILABLE';
  const evidenceByMode = new Map<CareerNatalPathwayModeAssessment['mode'], CareerNatalPathwayEvidence[]>();
  const unresolvedModes = new Set<CareerNatalPathwayModeAssessment['mode']>();
  if (!foundation) {
    report('NATAL_PATHWAY_FOUNDATION_UNAVAILABLE');
  } else if (foundation.metadata.contractValidity !== 'VALID') {
    report('NATAL_PATHWAY_FOUNDATION_INVALID');
  } else {
    sourceCoverage = foundation.metadata.dataCompleteness === 'COMPLETE' &&
      (foundation.c8StageDiagnostics.networkResolutionStatus === 'RESOLVED' ||
       foundation.c8StageDiagnostics.networkResolutionStatus === 'NOT_REQUIRED') &&
      foundation.quarantineRecords.length === 0 &&
      foundation.c8StageDiagnostics.conflictedCandidateCount === 0 &&
      foundation.c8StageDiagnostics.conflictedQualificationCount === 0 &&
      foundation.c8StageDiagnostics.qualificationResultMissingCount === 0 &&
      foundation.c8StageDiagnostics.invalidRolePatternCount === 0 &&
      foundation.c8StageDiagnostics.roleAssignmentSkippedPatternCount === 0 ? 'AVAILABLE' : 'PARTIAL';
    if (sourceCoverage === 'PARTIAL') report('NATAL_PATHWAY_FOUNDATION_PARTIAL');
    const conflict = (id: string) => {
      sourceCoverage = 'PARTIAL';
      report('NATAL_PATHWAY_SOURCE_DUPLICATE_CONFLICT', id);
    };
    const invalidIdentity = (id: string) => {
      sourceCoverage = 'PARTIAL';
      report('NATAL_PATHWAY_SOURCE_LINK_INVALID', id);
    };
    const patterns = uniqueRecords(foundation.patternCandidates, item => item.patternId, conflict, invalidIdentity);
    const qualifications = uniqueRecords(foundation.patternQualifications, item => item.patternId, conflict, invalidIdentity);
    // Inspect the original C7 inventory, not optional D10/dispositor refinements.
    const wrappers = uniqueRecords(foundation.resolvedMechanisms, item => item.candidateId, conflict, invalidIdentity);
    const normalized = normalizeCareerExpressionSources(foundation.resolvedMechanisms.map(item => item.candidate));
    const normalizationErrors = normalized.diagnostics
      .filter(diagnostic => diagnostic.severity === 'ERROR');
    const rejectedCandidateIds = new Set(normalizationErrors.map(diagnostic => diagnostic.candidateId));
    for (const diagnostic of normalizationErrors) {
      sourceCoverage = 'PARTIAL';
      diagnostics.push(Object.freeze({
        code: 'NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID',
        sourceId: diagnostic.candidateId,
        normalizationCode: diagnostic.code,
        ...(diagnostic.evidenceId !== undefined
          ? { normalizationEvidenceId: diagnostic.evidenceId }
          : {})
      }));
    }
    const candidates = new Map(normalized.candidates.map(item => [item.candidateId, item]));
    const quarantined = new Set(foundation.quarantineRecords.map(item => item.patternId));
    const ruleFor = (wrapper: ResolvedMechanism) =>
      CAREER_NATAL_PATHWAY_DISCOVERY_RULES.find(item => item.mechanismTypes.includes(wrapper.mechanismType));
    const invalidLink = (mode: CareerNatalPathwayModeAssessment['mode'], candidateId: string) => {
      sourceCoverage = 'PARTIAL';
      unresolvedModes.add(mode);
      report('NATAL_PATHWAY_SOURCE_LINK_INVALID', candidateId);
    };
    // Rejected wrappers can contain conflicting mechanism types. Attribute
    // the unresolved linkage to every declared affected mode before iterating
    // the deduplicated inventory; never silently discard a missing candidate.
    for (const wrapper of foundation.resolvedMechanisms) {
      if (wrappers.has(wrapper.candidateId)) continue;
      const rule = ruleFor(wrapper);
      if (rule) invalidLink(rule.mode, wrapper.candidateId);
    }
    // Each retained ID is processed once by construction.
    for (const wrapper of wrappers.values()) {
      const rule = ruleFor(wrapper);
      if (!rule) continue;
      const candidate = candidates.get(wrapper.candidateId);
      // Treat normalization ERRORs as authoritative exclusions, even if the
      // normalizer returns a row for a rejected ID (or a wrapper aliases it).
      if (rejectedCandidateIds.has(wrapper.candidateId) ||
          rejectedCandidateIds.has(wrapper.candidate.candidateId) || !candidate) {
        invalidLink(rule.mode, wrapper.candidateId);
        continue;
      }
      const pattern = patterns.get(wrapper.patternId);
      const qualification = qualifications.get(wrapper.patternId);
      if (quarantined.has(wrapper.patternId)) {
        sourceCoverage = 'PARTIAL'; unresolvedModes.add(rule.mode);
        report('NATAL_PATHWAY_SOURCE_QUARANTINED', wrapper.patternId);
        continue;
      }
      if (qualification?.status === 'UNQUALIFIED') {
        unresolvedModes.add(rule.mode);
        report('NATAL_PATHWAY_SOURCE_PATTERN_UNQUALIFIED', wrapper.patternId);
        continue;
      }
      const linked = pattern && qualification ? buildEvidence(rule, wrapper, candidate, pattern, qualification) : undefined;
      if (!linked) {
        invalidLink(rule.mode, wrapper.candidateId);
        continue;
      }
      const group = evidenceByMode.get(rule.mode) ?? [];
      group.push(linked);
      evidenceByMode.set(rule.mode, group);
    }
  }

  const modes = Object.freeze(CAREER_NATAL_PATHWAY_DISCOVERY_RULES.map(rule => {
    const evidence = Object.freeze([...(evidenceByMode.get(rule.mode) ?? [])]
      .sort((a, b) => compare(a.mechanismCandidateId, b.mechanismCandidateId)));
    const hypothesis = evidence.some(item => item.role === 'HYPOTHESIS_CONTEXT');
    const unresolved = unresolvedModes.has(rule.mode);
    const status: CareerNatalPathwayModeAssessment['status'] = hypothesis ? 'HYPOTHESIS_IDENTIFIED'
      : evidence.length ? 'CONTEXT_ONLY'
        : sourceCoverage === 'AVAILABLE' && rule.discoveryScope === 'CURRENT_PRODUCER' && !unresolved ? 'NOT_IDENTIFIED'
          : 'NOT_ASSESSED';
    const reason: CareerNatalPathwayModeAssessment['reason'] = hypothesis ? 'NATAL_INDICATOR_ONLY'
      : evidence.length ? 'WORK_CONTEXT_NOT_ARRANGEMENT'
        : unresolved ? 'SOURCE_LINKAGE_UNRESOLVED'
          : sourceCoverage === 'UNAVAILABLE' ? 'NATAL_SOURCE_UNAVAILABLE'
            : rule.discoveryScope !== 'CURRENT_PRODUCER' ? 'METHODOLOGY_NOT_APPROVED'
              : sourceCoverage === 'PARTIAL' ? 'NATAL_SOURCE_INCOMPLETE' : 'NO_INDICATOR_IN_AVAILABLE_SOURCES';
    // Discovery and linkage have different meanings: retaining a valid
    // hypothesis must not suppress a rejected sibling in the same mode.
    const sourceLinkageStatus: CareerNatalPathwayModeAssessment['sourceLinkageStatus'] = unresolved
      ? evidence.length ? 'PARTIAL' : 'UNRESOLVED'
      : evidence.length ? 'RESOLVED' : 'NOT_ASSESSED';
    return Object.freeze({ mode: rule.mode, status, reason, sourceLinkageStatus, qualification: 'NOT_ASSESSED', confidence: 'NOT_ASSESSED', evidence } satisfies CareerNatalPathwayModeAssessment);
  }));
  const hasHypothesis = (mode: CareerNatalPathwayModeAssessment['mode']) =>
    modes.some(item => item.mode === mode && item.status === 'HYPOTHESIS_IDENTIFIED');
  const distinctDiagnostics = [...new Map(diagnostics.map(item => [
    JSON.stringify([
      item.code,
      item.sourceId ?? '',
      item.normalizationCode ?? '',
      item.normalizationEvidenceId ?? ''
    ]),
    item
  ])).values()]
    .sort((a, b) =>
      compare(a.code, b.code) ||
      compare(a.sourceId ?? '', b.sourceId ?? '') ||
      compare(a.normalizationCode ?? '', b.normalizationCode ?? '') ||
      compare(a.normalizationEvidenceId ?? '', b.normalizationEvidenceId ?? '')
    );
  return Object.freeze({
    methodVersion: 'CAREER-FIX-07-NATAL-PATHWAY-v1',
    scope: 'NATAL_INDICATORS_ONLY',
    sourceCoverage,
    qualificationStatus: 'NOT_ASSESSED',
    confidence: Object.freeze({ status: 'NOT_ASSESSED', reason: 'METHODOLOGY_NOT_APPROVED' }),
    modes,
    employmentAndIndependentHypothesesPresent: hasHypothesis('EMPLOYMENT_SERVICE') &&
      (hasHypothesis('INDEPENDENT_PRACTICE') || hasHypothesis('BUSINESS_ACTIVITY')),
    timingOutcomeCorroboration: Object.freeze({ status: 'NOT_ASSESSED', reason: 'NO_APPROVED_SAME_PATHWAY_LINK' }),
    practicalAssessment: Object.freeze({
      skillsAndExperience: 'NOT_ASSESSED', financialReadiness: 'NOT_ASSESSED',
      personalPreference: 'NOT_ASSESSED', marketAndOpportunity: 'NOT_ASSESSED'
    }),
    suitabilityAvailable: false,
    comparativeWinnerAvailable: false,
    guaranteedOutcomeAvailable: false,
    numericProbabilityAvailable: false,
    diagnostics: Object.freeze(distinctDiagnostics)
  });
}
