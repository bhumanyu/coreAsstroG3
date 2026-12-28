import { describe, expect, it } from 'vitest';
import { Planet } from '../../types';
import { buildCareerD10ExpressionLinks } from './careerD10ExpressionLinkage';
import { defaultCareerExpressionResolver } from './careerExpression/defaultCareerExpressionResolver';
import { buildCareerExpressionCanonicalResult } from './careerExpression/careerExpressionCanonicalBuilder';
import type { CareerMechanismCandidate } from './careerMechanism/careerMechanismTypes';
import { assessCareerD10Expressions } from './careerD10/careerD10ExpressionAssessment';
import type { CareerD10CanonicalAnalysis } from './careerD10/careerD10CanonicalTypes';
import { buildCareerProfessionAnalysis } from './careerProfession/careerProfessionEngine';
import { createParticipantId } from './careerParticipantRoles/participantRoleUtils';

function mechanism(id: string, planet: Planet): CareerMechanismCandidate {
  const participantId = createParticipantId(planet);
  const evidenceId = `EVIDENCE:${id}`;
  return {
    candidateId: id, patternId: 'PATTERN_1', mechanismType: 'RESEARCH', pathway: 'PATTERN',
    evidence: [{
      evidenceId, mechanismType: 'RESEARCH', source: 'PATTERN', role: 'ESTABLISHING',
      participantIds: [participantId], relationshipIds: [], patternId: 'PATTERN_1', explanation: 'fixture'
    }],
    provenance: {
      patternIds: ['PATTERN_1'], relationshipIds: [], houseIds: [10],
      participantIds: [participantId], evidenceIds: [evidenceId], sourceStages: ['PATTERN']
    },
    explanation: 'fixture'
  };
}

function canonical(mechanisms: readonly CareerMechanismCandidate[]) {
  const expressionAnalysis = defaultCareerExpressionResolver.resolve({ careerMechanismCandidates: mechanisms });
  return buildCareerExpressionCanonicalResult({ expressionAnalysis, mechanismCandidates: mechanisms });
}

describe('CAREER-FIX-05 canonical source link', () => {
  it('uses actual C8 and C7 evidence IDs and only establishing participant planets', () => {
    const mercury = mechanism('MERCURY_MECHANISM', Planet.MERCURY);
    const result = canonical([mercury]);
    const rows = buildCareerD10ExpressionLinks(result, [mercury]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      expressionId: result.expressions[0].expressionId, c8Status: 'CANDIDATE', valid: true,
      sourceMechanismIds: [mercury.candidateId],
      links: [{ planet: Planet.MERCURY, mechanismId: mercury.candidateId,
        expressionEvidenceId: result.expressions[0].evidence[0].evidenceId,
        mechanismEvidenceId: mercury.evidence[0].evidenceId }]
    });
    const other = mechanism('OTHER', Planet.MARS);
    expect(buildCareerD10ExpressionLinks(result, [mercury, other])).toEqual(rows);
  });

  it('missing mechanism, tampered source evidence and ambiguous identities fail closed', () => {
    const source = mechanism('M', Planet.MERCURY);
    const result = canonical([source]);
    expect(buildCareerD10ExpressionLinks(result, [])[0]).toMatchObject({ valid: false, links: [] });
    const expression = result.expressions[0];
    const tampered = { ...result, expressions: [{ ...expression, evidence: expression.evidence.map(item => ({
      ...item, sourceEvidenceIds: ['UNRELATED_EVIDENCE']
    })) }] };
    expect(buildCareerD10ExpressionLinks(tampered, [source])[0]).toMatchObject({ valid: false, links: [] });
    expect(buildCareerD10ExpressionLinks({ ...result, expressions: [expression, expression] }, [source])
      .every(row => !row.valid)).toBe(true);
    expect(buildCareerD10ExpressionLinks(null, [source])).toEqual([]);
  });
});

describe('CAREER-FIX-05 B04 exact-link consumption', () => {
  it('mode corroboration is partial without positive qualification; a wrong ID cannot transfer it', () => {
    const source = mechanism('M', Planet.MERCURY);
    const expressions = canonical([source]);
    const linked = buildCareerD10ExpressionLinks(expressions, [source]);
    const expressionAssessments = assessCareerD10Expressions(linked, {
      natalDirection: 'SUPPORT', natalStrength: 'STRONG', natalPrimarySupport: 2, natalPrimaryChallenge: 0,
      d10Available: true, expressions: [],
      d10Houses: [{ house: 10, role: 'PRIMARY', occupied: true, lord: Planet.MERCURY,
        lordCondition: 'STRONG', tenants: [Planet.MERCURY], tenantConditions: ['STRONG'] }],
      d10Planets: [{ planet: Planet.MERCURY, condition: 'STRONG', d10House: 10, natalHouse: 10, relatedHouses: [10] }]
    });
    const d10: CareerD10CanonicalAnalysis = {
      availability: 'AVAILABLE', natalDirection: 'SUPPORT', natalStrength: 'STRONG',
      d10Effect: 'REINFORCES', d10Direction: 'SUPPORT', d10Strength: 'STRONG',
      qualifiedDirection: 'SUPPORT', qualifiedStrength: 'STRONG', natalPromisePreserved: true,
      relationship: 'REINFORCES', evidence: [], conflicts: [], expressionQualifications: [],
      rootEvidenceIds: [], statement: 'fixture', expressionAssessments
    };
    const input = { expressions, mechanisms: [source], natalPromiseDirection: 'SUPPORT' as const };
    const result = buildCareerProfessionAnalysis({ ...input, careerD10CanonicalAnalysis: d10 });
    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0].d10Qualification).toMatchObject({
      status: 'PARTIAL', direction: 'UNDETERMINED',
      assessmentExpressionIds: [expressions.expressions[0].expressionId],
      assessmentFactorIds: ['C10:FACT:MERCURY:10'], evidenceOccurrenceIds: []
    });
    expect(result.stageCounts).toMatchObject({ d10QualifiedCandidates: 0 });
    const wrongId = { ...d10, expressionAssessments: expressionAssessments.map(row => ({ ...row, expressionId: 'WRONG' })) };
    const rejected = buildCareerProfessionAnalysis({ ...input, careerD10CanonicalAnalysis: wrongId });
    expect(rejected.candidates[0].d10Status).toBe('UNAVAILABLE');
    const wrongEvidence = { ...d10, expressionAssessments: expressionAssessments.map(row => ({
      ...row, links: row.links.map(link => ({ ...link, mechanismEvidenceId: 'WRONG' }))
    })) };
    expect(buildCareerProfessionAnalysis({ ...input, careerD10CanonicalAnalysis: wrongEvidence })
      .candidates[0].d10Status).toBe('UNAVAILABLE');
  });
});
