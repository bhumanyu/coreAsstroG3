import { describe, expect, it, vi } from 'vitest';
import * as sourceIntegrity from '../careerExpression/careerExpressionSourceIntegrity';
import { Planet } from '../../../types';
import type { CareerPattern } from '../careerPattern/careerPatternTypes';
import type { CareerMechanismCandidate, CareerMechanismType } from '../careerMechanism/careerMechanismTypes';
import { buildCareerMechanismEvidence } from '../careerMechanism/careerMechanismEvidence';
import { buildCareerMechanismProvenance } from '../careerMechanism/careerMechanismProvenance';
import { createParticipantId } from '../careerParticipantRoles/participantRoleUtils';
import type { PatternCandidate, PatternQualification, ResolvedMechanism } from '../orchestration/canonicalCareerContracts';
import type { CareerNatalPathwayMode, CareerNatalPathwaySource } from './careerNatalPathwayTypes';
import { CAREER_NATAL_PATHWAY_MODES } from './careerNatalPathwayTypes';
import { analyzeCareerNatalPathways } from './careerNatalPathwayEngine';
import { analyzeCareerPathways } from './careerPathwayEngine';
import { CAREER_NATAL_PATHWAY_DISCOVERY_RULES, CAREER_NATAL_PATHWAY_QUALIFICATION_RULES } from './careerNatalPathwayRules';

/** Typed source fixture. Future-only mechanisms exercise consumer boundaries,
 * not production C7 rules or validation of an astrological arrangement. */
function sourceRecord(mechanismType: CareerMechanismType, scopedHouses: readonly number[], suffix: string = mechanismType) {
  const patternId = 'pattern-' + suffix;
  const identityKey = 'pattern-identity-' + suffix;
  const candidateId = 'candidate-' + suffix;
  const relationshipId = 'relationship-' + suffix;
  const participant = createParticipantId(Planet.SATURN);
  const networkId = 'network-' + suffix;
  const ruleId = 'classification-rule-' + suffix;
  const sourcePattern: CareerPattern = {
    patternId, identityKey,
    family: 'CAREER_HOUSE_NETWORK', classification: 'CAREER_HOUSE_NETWORK',
    level: 'HOUSE_NETWORK', name: 'Fixture source', topology: 'STAR', direction: 'FORWARD',
    houses: [...new Set([...scopedHouses, 10])], houseRoles: {},
    planets: [Planet.SATURN], networkIds: [networkId],
    relationshipIds: [relationshipId], mechanisms: [mechanismType], relationships: [],
    evidence: [{
      evidenceId: 'classification-evidence-' + suffix, ruleId, sourceNetworkId: networkId,
      sourceNetworkIdentityKey: 'network-identity-' + suffix, relationshipId
    }],
    provenance: {
      sourceNetworkIds: [networkId], relationshipIds: [relationshipId], ruleIds: [ruleId],
      establishingRelationshipIds: [relationshipId], supportingRelationshipIds: []
    }
  };
  const pattern: PatternCandidate = {
    patternId, identityKey, family: sourcePattern.family, level: sourcePattern.level,
    classification: sourcePattern.classification, name: sourcePattern.name, sourcePattern, stageEvidence: []
  };
  const qualification: PatternQualification = {
    patternId, identityKey, status: 'INSUFFICIENT_DATA', stageEvidence: [],
    qualifiedPattern: {
      ...sourcePattern, sourcePattern, status: 'INSUFFICIENT_DATA',
      dimensions: { structuralStrength: 'NOT_ASSESSED', planetaryCondition: 'STRONG',
        careerRelevance: 'PRIMARY', coherence: 'MODERATE', activationPotential: 'UNKNOWN', divisionalConfirmation: 'NOT_ASSESSED' },
      participants: [], evidence: [], policyEvidence: [],
      decisionBlockingReasons: [{ kind: 'METHODOLOGY_NOT_FROZEN', reason: 'Fixture qualification pending' }],
      deferredDimensions: [], ruleId: 'fixture-qualification', explanation: 'Fixture', statement: 'Fixture',
      provenance: { sourcePatternIds: [patternId], sourceEvidenceIds: [], ruleIds: ['fixture-qualification'] }
    }
  };
  const evidence = buildCareerMechanismEvidence({
    mechanismId: candidateId, mechanismType, source: 'RELATIONSHIP', participantIds: [participant],
    relationshipIds: [relationshipId], patternId, explanation: 'Fixture establishing evidence'
  });
  const candidate: CareerMechanismCandidate = {
    candidateId, patternId, mechanismType, pathway: 'PATTERN', evidence: [evidence],
    provenance: buildCareerMechanismProvenance({
      patternIds: [patternId], houseIds: scopedHouses, relationshipIds: [relationshipId],
      participantIds: [participant], evidenceIds: [evidence.evidenceId], sourceStages: ['RELATIONSHIP']
    }),
    explanation: 'Fixture candidate', acceptedEstablishingEvidenceIds: [evidence.evidenceId]
  };
  const resolved: ResolvedMechanism = {
    candidateId, patternId, mechanismType, candidate,
    candidateSet: { patternId, candidates: [candidate], evidence: candidate.evidence, provenance: candidate.provenance },
    establishingEvidenceStatus: 'RESOLVED_FOR_MECHANISM', acceptedEstablishingEvidenceIds: candidate.acceptedEstablishingEvidenceIds,
    stageEvidence: []
  };
  return { pattern, qualification, resolved, evidence, relationshipId };
}

function foundation(...records: readonly ReturnType<typeof sourceRecord>[]): CareerNatalPathwaySource {
  return {
    patternCandidates: records.map(item => item.pattern),
    patternQualifications: records.map(item => item.qualification),
    resolvedMechanisms: records.map(item => item.resolved), quarantineRecords: [],
    metadata: { totalPatterns: records.length, totalQualifiedPatterns: 0, totalMechanisms: records.length,
      totalRefinedMechanisms: 0, dataCompleteness: 'COMPLETE', contractValidity: 'VALID' },
    c8StageDiagnostics: {
      patternCandidateCount: records.length, patternCandidateRecordCount: records.length, distinctCandidateIdCount: records.length,
      conflictedCandidateCount: 0, conflictedQualificationCount: 0, qualificationResultMissingCount: 0,
      qualifiedPatternCount: 0, eligiblePatternCount: records.length, invalidRolePatternCount: 0,
      roleAssignmentSkippedPatternCount: 0, resolvedMechanismCount: records.length, networkResolutionStatus: 'RESOLVED'
    }
  };
}

function mode(result: ReturnType<typeof analyzeCareerNatalPathways>, key: CareerNatalPathwayMode) {
  return result.modes.find(item => item.mode === key)!;
}

describe('FIX-07 natal pathway discovery', () => {
  it('routes each catalogued mechanism type to exactly one rule/mode', () => {
    const attributions = CAREER_NATAL_PATHWAY_DISCOVERY_RULES.flatMap(rule =>
      rule.mechanismTypes.map(mechanismType => ({ mechanismType, mode: rule.mode })));
    expect(attributions.length).toBeGreaterThan(0);
    for (const { mechanismType } of attributions) {
      const matches = attributions.filter(item => item.mechanismType === mechanismType);
      expect(matches, `Discovery attribution for ${mechanismType}`).toHaveLength(1);
    }
  });

  it('distinguishes explicitly accepted IDs from generated structural IDs without changing continuity', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const accepted = { ...record.evidence, evidenceId: 'explicitly-accepted-supplied-row' };
    const generated = buildCareerMechanismEvidence({
      mechanismId: record.resolved.candidateId, mechanismType: 'SERVICE_EMPLOYMENT',
      source: 'RELATIONSHIP', relationshipIds: [record.relationshipId],
      patternId: record.pattern.patternId, explanation: 'Generated candidate structural relationship'
    });
    const candidate: CareerMechanismCandidate = {
      ...record.resolved.candidate, evidence: [accepted, generated],
      acceptedEstablishingEvidenceIds: [accepted.evidenceId],
      provenance: { ...record.resolved.candidate.provenance, evidenceIds: [accepted.evidenceId, generated.evidenceId] }
    };
    const resolved: ResolvedMechanism = {
      ...record.resolved, candidate, acceptedEstablishingEvidenceIds: candidate.acceptedEstablishingEvidenceIds,
      candidateSet: { ...record.resolved.candidateSet, candidates: [candidate], evidence: candidate.evidence, provenance: candidate.provenance }
    };
    const result = analyzeCareerNatalPathways({ foundation: foundation({ ...record, resolved }) });
    const row = mode(result, 'EMPLOYMENT_SERVICE');
    expect(row.status).toBe('HYPOTHESIS_IDENTIFIED');
    expect(row.sourceLinkageStatus).toBe('RESOLVED');
    expect(row.evidence).toHaveLength(1);
    expect(row.evidence[0].establishingEvidenceIds).toEqual([accepted.evidenceId]);
    expect(row.evidence[0].structuralEvidenceIds).toEqual([generated.evidenceId]);
    expect(row.evidence[0].establishingRelationshipIds).toEqual([record.relationshipId]);
    expect(Object.isFrozen(row.evidence[0].structuralEvidenceIds)).toBe(true);
  });

  it('keeps an identical duplicate evidence row as a warning without rejecting the C7 hypothesis', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const candidate: CareerMechanismCandidate = {
      ...record.resolved.candidate,
      evidence: [record.evidence, { ...record.evidence }]
    };
    const resolved: ResolvedMechanism = {
      ...record.resolved,
      candidate,
      candidateSet: {
        ...record.resolved.candidateSet,
        candidates: [candidate],
        evidence: candidate.evidence,
        provenance: candidate.provenance
      }
    };
    const normalization = sourceIntegrity.normalizeCareerExpressionSources([candidate]);
    const result = analyzeCareerNatalPathways({
      foundation: foundation({ ...record, resolved })
    });
    const employment = mode(result, 'EMPLOYMENT_SERVICE');

    expect(normalization.diagnostics).toEqual([{
      code: 'C8_DUPLICATE_MECHANISM_EVIDENCE_ID',
      severity: 'WARNING',
      candidateId: candidate.candidateId,
      evidenceId: record.evidence.evidenceId
    }]);
    expect(normalization.candidates[0].evidence).toHaveLength(1);
    expect(result.sourceCoverage).toBe('AVAILABLE');
    expect(employment).toMatchObject({
      status: 'HYPOTHESIS_IDENTIFIED',
      sourceLinkageStatus: 'RESOLVED',
      evidence: [{
        mechanismCandidateId: candidate.candidateId,
        establishingEvidenceIds: [record.evidence.evidenceId]
      }]
    });
    expect(employment.evidence).toHaveLength(1);
    expect(result.diagnostics.filter(item => item.sourceId === candidate.candidateId)).toEqual([]);
  });

  it('rejects conflicting evidence rows as a normalization failure, not a duplicate wrapper conflict', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const candidate = { ...record.resolved.candidate, evidence: [
      record.evidence, { ...record.evidence, explanation: 'Conflicting payload' }
    ] };
    const result = analyzeCareerNatalPathways({ foundation: foundation({
      ...record, resolved: { ...record.resolved, candidate }
    }) });
    expect(result.sourceCoverage).toBe('PARTIAL');
    expect(mode(result, 'EMPLOYMENT_SERVICE')).toMatchObject({ sourceLinkageStatus: 'UNRESOLVED', evidence: [] });
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: 'NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID',
      sourceId: candidate.candidateId
    }));
    expect(result.diagnostics.find(item =>
      item.code === 'NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID'
    )).toMatchObject({
      normalizationCode: 'C8_CONFLICTING_MECHANISM_EVIDENCE_ID',
      normalizationEvidenceId: record.evidence.evidenceId
    });
    expect(result.diagnostics).toContainEqual({ code: 'NATAL_PATHWAY_SOURCE_LINK_INVALID', sourceId: candidate.candidateId });
    expect(result.diagnostics.some(item => item.code === 'NATAL_PATHWAY_SOURCE_DUPLICATE_CONFLICT')).toBe(false);
  });

  it('never builds evidence for an ERROR-marked ID even if normalization retains an otherwise valid row', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const candidate = record.resolved.candidate;
    const normalize = vi.spyOn(sourceIntegrity, 'normalizeCareerExpressionSources').mockReturnValueOnce({
      candidates: [candidate],
      diagnostics: [{ severity: 'ERROR', code: 'C8_CONFLICTING_MECHANISM_EVIDENCE_ID', candidateId: candidate.candidateId }]
    });
    const continuity = vi.spyOn(sourceIntegrity, 'isEstablishingMechanismEvidence');
    try {
      const result = analyzeCareerNatalPathways({ foundation: foundation(record) });
      expect(normalize).toHaveBeenCalledOnce();
      expect(continuity).not.toHaveBeenCalled();
      expect(result.sourceCoverage).toBe('PARTIAL');
      expect(mode(result, 'EMPLOYMENT_SERVICE')).toMatchObject({ sourceLinkageStatus: 'UNRESOLVED', evidence: [] });
      expect(result.diagnostics).toContainEqual(expect.objectContaining({
        code: 'NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID',
        sourceId: candidate.candidateId
      }));
      expect(result.diagnostics).toContainEqual({ code: 'NATAL_PATHWAY_SOURCE_LINK_INVALID', sourceId: candidate.candidateId });
      expect(result.diagnostics.some(item => item.code === 'NATAL_PATHWAY_SOURCE_DUPLICATE_CONFLICT')).toBe(false);
    } finally {
      normalize.mockRestore();
      continuity.mockRestore();
    }
  });
  it('distinguishes absent, empty, and incomplete source inventories without inferring unsuitability', () => {
    const absent = analyzeCareerNatalPathways({});
    expect(absent.sourceCoverage).toBe('UNAVAILABLE');
    expect(absent.modes.map(item => item.mode)).toEqual(CAREER_NATAL_PATHWAY_MODES);
    expect(absent.modes.every(item => item.status === 'NOT_ASSESSED' && item.sourceLinkageStatus === 'NOT_ASSESSED')).toBe(true);
    const empty = analyzeCareerNatalPathways({ foundation: foundation() });
    expect(mode(empty, 'EMPLOYMENT_SERVICE').status).toBe('NOT_IDENTIFIED');
    expect(mode(empty, 'EMPLOYMENT_SERVICE').sourceLinkageStatus).toBe('NOT_ASSESSED');
    expect(empty.diagnostics.map(item => item.code)).toEqual([
      'NATAL_PATHWAY_OUTCOME_LINK_NOT_ASSESSED', 'NATAL_PATHWAY_QUALIFICATION_METHOD_NOT_APPROVED'
    ]);
    expect(mode(empty, 'INDEPENDENT_PRACTICE').status).toBe('NOT_ASSESSED');
    const base = foundation();
    const partial = analyzeCareerNatalPathways({ foundation: { ...base, metadata: { ...base.metadata, dataCompleteness: 'PARTIAL' } } });
    expect(partial.sourceCoverage).toBe('PARTIAL');
    expect(mode(partial, 'EMPLOYMENT_SERVICE').reason).toBe('NATAL_SOURCE_INCOMPLETE');
  });

  it('retains generic service and institutional work as context only, not salaried employment', () => {
    const result = analyzeCareerNatalPathways({ foundation: foundation(
      sourceRecord('SERVICE_EMPLOYMENT', [2, 11]),
      sourceRecord('INSTITUTIONAL_WORK', [12, 10])
    ) });
    expect(mode(result, 'EMPLOYMENT_SERVICE').status).toBe('CONTEXT_ONLY');
    expect(mode(result, 'INSTITUTIONAL_WORK').status).toBe('CONTEXT_ONLY');
    expect(mode(result, 'CORPORATE_EMPLOYMENT').status).toBe('NOT_ASSESSED');
    expect(mode(result, 'INDEPENDENT_PRACTICE').status).toBe('NOT_ASSESSED');
  });

  it('retains an explicitly 6H-scoped service hypothesis with exact C4/C7 references, still unqualified', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const result = analyzeCareerNatalPathways({ foundation: foundation(record) });
    const row = mode(result, 'EMPLOYMENT_SERVICE');
    expect(row.status).toBe('HYPOTHESIS_IDENTIFIED');
    expect(row.sourceLinkageStatus).toBe('RESOLVED');
    expect(row.qualification).toBe('NOT_ASSESSED');
    expect(row.confidence).toBe('NOT_ASSESSED');
    expect(row.evidence).toEqual([expect.objectContaining({
      mechanismCandidateId: record.resolved.candidateId, patternId: record.pattern.patternId,
      patternIdentityKey: record.pattern.identityKey, scopedHouseIds: [6], patternHouseIds: [6, 10],
      establishingEvidenceIds: [record.evidence.evidenceId], structuralEvidenceIds: [], establishingRelationshipIds: [record.relationshipId],
      patternClassificationEvidenceIds: [record.pattern.sourcePattern.evidence[0].evidenceId],
      patternClassificationRuleIds: [record.pattern.sourcePattern.evidence[0].ruleId]
    })]);
    expect(mode(result, 'CORPORATE_EMPLOYMENT').evidence).toEqual([]);
    expect(analyzeCareerPathways({}).verdict).toBe('INSUFFICIENT_DATA');
    expect(result.timingOutcomeCorroboration.status).toBe('NOT_ASSESSED');
  });

  it('accepts explicit, future-producer self-direction hypotheses without treating generic skills or remote work as independent practice', () => {
    const result = analyzeCareerNatalPathways({ foundation: foundation(
      sourceRecord('SELF_DIRECTION', [1, 3]), sourceRecord('COMMUNICATION', [3]),
      sourceRecord('WRITING', [3]), sourceRecord('REMOTE_WORK', [12]),
      sourceRecord('FOREIGN_WORK', [12]), sourceRecord('BANKING_FINANCE', [8])
    ) });
    const row = mode(result, 'INDEPENDENT_PRACTICE');
    expect(row.status).toBe('HYPOTHESIS_IDENTIFIED');
    expect(row.evidence.map(item => item.mechanismType)).toEqual(['SELF_DIRECTION']);
    expect(mode(result, 'BUSINESS_ACTIVITY').status).toBe('NOT_ASSESSED');
    expect(mode(result, 'EMPLOYMENT_SERVICE').status).toBe('NOT_IDENTIFIED');
  });

  it('retains coexisting hypotheses and distinct consulting/partnership activity but never infers a hybrid, ownership or winner', () => {
    const base = foundation(
      sourceRecord('SERVICE_EMPLOYMENT', [6]), sourceRecord('SELF_DIRECTION', [3]),
      sourceRecord('CONSULTING', [7]), sourceRecord('PARTNERSHIP', [7]),
      sourceRecord('ENTREPRENEURIAL_EFFORT', [7, 11])
    );
    const result = analyzeCareerNatalPathways({ foundation: base });
    expect(result.employmentAndIndependentHypothesesPresent).toBe(true);
    expect(mode(result, 'INDEPENDENT_PRACTICE').status).toBe('HYPOTHESIS_IDENTIFIED');
    expect(mode(result, 'BUSINESS_ACTIVITY').status).toBe('HYPOTHESIS_IDENTIFIED');
    expect(mode(result, 'CONSULTING').status).toBe('CONTEXT_ONLY');
    expect(mode(result, 'PARTNERSHIP').status).toBe('CONTEXT_ONLY');
    expect(mode(result, 'BUSINESS_OWNERSHIP').status).toBe('NOT_ASSESSED');
    expect(mode(result, 'HYBRID').status).toBe('NOT_ASSESSED');
    expect(result.suitabilityAvailable).toBe(false);
    expect(result.comparativeWinnerAvailable).toBe(false);
    expect(result.numericProbabilityAvailable).toBe(false);
    expect(result.guaranteedOutcomeAvailable).toBe(false);
    expect(Object.values(result.practicalAssessment)).toEqual(Array(4).fill('NOT_ASSESSED'));
    expect(CAREER_NATAL_PATHWAY_QUALIFICATION_RULES).toHaveLength(0);
    expect(result.modes.every(item => item.qualification === 'NOT_ASSESSED')).toBe(true);
  });

  it('does not manufacture candidate IDs, relationship links or accepted evidence from conflicting or missing source records', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const base = foundation(record);
    for (const broken of [
      { ...base, patternCandidates: [] },
      { ...base, patternQualifications: [] },
      { ...base, resolvedMechanisms: [{ ...record.resolved, acceptedEstablishingEvidenceIds: ['foreign-id'] }] },
      { ...base, resolvedMechanisms: [record.resolved, { ...record.resolved, patternId: 'foreign-pattern' }] },
      { ...base, patternCandidates: [{ ...record.pattern, sourcePattern: {
        ...record.pattern.sourcePattern, provenance: { ...record.pattern.sourcePattern.provenance, establishingRelationshipIds: [] }
      } }] }
    ]) {
      const output = analyzeCareerNatalPathways({ foundation: broken });
      expect(mode(output, 'EMPLOYMENT_SERVICE').status).toBe('NOT_ASSESSED');
      expect(mode(output, 'EMPLOYMENT_SERVICE').sourceLinkageStatus).toBe('UNRESOLVED');
      expect(output.diagnostics).toContainEqual({ code: 'NATAL_PATHWAY_SOURCE_LINK_INVALID', sourceId: record.resolved.candidateId });
      expect(mode(output, 'EMPLOYMENT_SERVICE').evidence).toEqual([]);
      expect(output.sourceCoverage).toBe('PARTIAL');
    }
  });

  it.each([
    { houses: [6], status: 'HYPOTHESIS_IDENTIFIED', reason: 'NATAL_INDICATOR_ONLY' },
    { houses: [2, 11], status: 'CONTEXT_ONLY', reason: 'WORK_CONTEXT_NOT_ARRANGEMENT' }
  ] as const)('retains $status but exposes partial linkage for a broken sibling in the same mode', ({ houses, status, reason }) => {
    const good = sourceRecord('SERVICE_EMPLOYMENT', houses, 'good');
    const broken = sourceRecord('SERVICE_EMPLOYMENT', [6], 'broken');
    const institutional = sourceRecord('INSTITUTIONAL_WORK', [12, 10], 'institutional');
    const base = foundation(good, broken, institutional);
    const result = analyzeCareerNatalPathways({ foundation: {
      ...base, patternQualifications: base.patternQualifications.filter(row => row.patternId !== broken.pattern.patternId)
    } });
    const row = mode(result, 'EMPLOYMENT_SERVICE');
    expect(row.status).toBe(status);
    expect(row.reason).toBe(reason);
    expect(row.sourceLinkageStatus).toBe('PARTIAL');
    expect(row.evidence.map(item => item.mechanismCandidateId)).toEqual([good.resolved.candidateId]);
    expect(row.qualification).toBe('NOT_ASSESSED');
    expect(result.sourceCoverage).toBe('PARTIAL');
    expect(mode(result, 'INSTITUTIONAL_WORK').sourceLinkageStatus).toBe('RESOLVED');
    expect(result.diagnostics).toContainEqual({ code: 'NATAL_PATHWAY_SOURCE_LINK_INVALID', sourceId: broken.resolved.candidateId });
  });

  it('reports a missing normalized candidate even when normalization itself finds no conflict', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const base = foundation(record);
    // The raw candidate is internally valid, but the wrapper declares an ID
    // absent from the normalized candidate index. No duplicate is involved.
    const result = analyzeCareerNatalPathways({ foundation: {
      ...base, resolvedMechanisms: [{ ...record.resolved, candidateId: 'unmatched-wrapper' }]
    } });
    expect(result.sourceCoverage).toBe('PARTIAL');
    expect(mode(result, 'EMPLOYMENT_SERVICE')).toMatchObject({
      status: 'NOT_ASSESSED', sourceLinkageStatus: 'UNRESOLVED', reason: 'SOURCE_LINKAGE_UNRESOLVED', evidence: []
    });
    expect(result.diagnostics).toContainEqual({ code: 'NATAL_PATHWAY_SOURCE_LINK_INVALID', sourceId: 'unmatched-wrapper' });
    expect(result.diagnostics.some(item => item.code === 'NATAL_PATHWAY_SOURCE_DUPLICATE_CONFLICT')).toBe(false);
  });

  it('marks every declared mode on a conflicting wrapper ID regardless of order', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const base = foundation(record);
    const conflicting: ResolvedMechanism = { ...record.resolved, mechanismType: 'INSTITUTIONAL_WORK' };
    const forward = analyzeCareerNatalPathways({ foundation: { ...base, resolvedMechanisms: [record.resolved, conflicting] } });
    const reverse = analyzeCareerNatalPathways({ foundation: { ...base, resolvedMechanisms: [conflicting, record.resolved] } });
    expect(forward).toEqual(reverse);
    expect(forward.sourceCoverage).toBe('PARTIAL');
    expect(forward.diagnostics).toContainEqual({ code: 'NATAL_PATHWAY_SOURCE_DUPLICATE_CONFLICT', sourceId: record.resolved.candidateId });
    expect(forward.diagnostics.some(item => item.code === 'NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID')).toBe(false);
    expect(mode(forward, 'EMPLOYMENT_SERVICE').sourceLinkageStatus).toBe('UNRESOLVED');
    expect(mode(forward, 'INSTITUTIONAL_WORK').sourceLinkageStatus).toBe('UNRESOLVED');
    expect(forward.diagnostics.filter(item => item.code === 'NATAL_PATHWAY_SOURCE_LINK_INVALID')).toEqual([
      { code: 'NATAL_PATHWAY_SOURCE_LINK_INVALID', sourceId: record.resolved.candidateId }
    ]);
  });

  it('excludes quarantined patterns, rejected evidence and invalid foundation contracts', () => {
    const record = sourceRecord('SERVICE_EMPLOYMENT', [6]);
    const base = foundation(record);
    const quarantined = analyzeCareerNatalPathways({ foundation: { ...base, quarantineRecords: [{
      patternId: record.pattern.patternId, stage: 'PATTERN', reason: 'CONFLICTING_CANDIDATE_PAYLOAD',
      rejectedRecordCount: 2, differingFields: ['houses'], relatedIds: []
    }] } });
    expect(mode(quarantined, 'EMPLOYMENT_SERVICE').reason).toBe('SOURCE_LINKAGE_UNRESOLVED');
    expect(quarantined.diagnostics).toContainEqual({ code: 'NATAL_PATHWAY_SOURCE_QUARANTINED', sourceId: record.pattern.patternId });
    const rejected = analyzeCareerNatalPathways({ foundation: { ...base,
      resolvedMechanisms: [{ ...record.resolved, establishingEvidenceStatus: 'REJECTED' }]
    } });
    expect(mode(rejected, 'EMPLOYMENT_SERVICE').evidence).toEqual([]);
    const invalid = analyzeCareerNatalPathways({ foundation: { ...base, metadata: { ...base.metadata, contractValidity: 'INVALID' } } });
    expect(invalid.sourceCoverage).toBe('UNAVAILABLE');
    expect(invalid.modes.every(item => item.evidence.length === 0)).toBe(true);
  });

  it('collapses exact duplicates, is order invariant and returns immutable independent source snapshots', () => {
    const first = sourceRecord('SERVICE_EMPLOYMENT', [6], 'z');
    const second = sourceRecord('SERVICE_EMPLOYMENT', [6], 'a');
    const result = analyzeCareerNatalPathways({ foundation: foundation(first, second, first) });
    const reversed = analyzeCareerNatalPathways({ foundation: foundation(second, first) });
    expect(result).toEqual(reversed);
    expect(mode(result, 'EMPLOYMENT_SERVICE').evidence.map(item => item.mechanismCandidateId)).toEqual(['candidate-a', 'candidate-z']);
    expect(mode(result, 'EMPLOYMENT_SERVICE').sourceLinkageStatus).toBe('RESOLVED');
    expect(result.diagnostics.some(item => item.code === 'NATAL_PATHWAY_SOURCE_LINK_INVALID')).toBe(false);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.modes)).toBe(true);
    expect(Object.isFrozen(mode(result, 'EMPLOYMENT_SERVICE').evidence[0].establishingEvidenceIds)).toBe(true);
    expect(first.resolved.candidate.provenance.houseIds).toEqual([6]);
  });
});
