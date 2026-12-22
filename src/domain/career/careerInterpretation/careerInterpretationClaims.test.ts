import { describe, expect, it } from 'vitest';
import type { CareerInterpretationContext } from './careerInterpretationContext';
import type { InterpretationClaim, InterpretationRelationship } from './careerInterpretationTypes';
import { buildCareerInterpretationClaims, validateCareerInterpretationClaims } from './careerInterpretationClaims';

function context(override: Partial<CareerInterpretationContext> = {}): CareerInterpretationContext {
  return {
    canonicalConclusion: {
      finalStatus: 'SUPPORTED', finalDirection: 'SUPPORT', finalStrength: 'STRONG',
      confidence: 'HIGH', natalDirection: 'SUPPORT', natalStrength: 'STRONG',
      timingStatus: 'ACTIVE', currentPressure: 'LOW', evidenceIds: ['NATAL:1']
    } as unknown as CareerInterpretationContext['canonicalConclusion'],
    foundation: { natalDirection: 'SUPPORT', natalStrength: 'STRONG' },
    expression: null, activation: null, d10: null, transit: 'LOW',
    evidenceReferences: [{ identityKey: 'NATAL:1', sourceIds: ['OCC:1'], occurrenceCount: 1 }],
    classificationConflicts: [],
    availability: { overall: 'PARTIAL', foundation: 'AVAILABLE', expression: 'UNAVAILABLE',
      activation: 'UNAVAILABLE', d10: 'UNAVAILABLE', transit: 'AVAILABLE' },
    ...override
  };
}
function relationship(kind: InterpretationRelationship['kind'] = 'SUPPORTS'): InterpretationRelationship {
  return {
    id: 'NATAL_FINAL', kind, sourceAssessment: 'C11', targetAssessment: 'C11',
    canonicalSourceReferences: [{ source: 'C11', field: 'finalDirection' }],
    evidenceIdentityKeys: ['NATAL:1'], occurrenceIds: ['OCC:1'], limitations: []
  };
}
function claim(override: Partial<InterpretationClaim> = {}): InterpretationClaim {
  return {
    id: 'CLAIM:1', kind: 'SUPPORT', status: 'ESTABLISHED', statementCode: 'RELATIONSHIP_SUPPORTS',
    canonicalSourceReferences: [{ source: 'C11', field: 'finalDirection' }],
    evidenceIdentityKeys: ['NATAL:1'], occurrenceIds: ['OCC:1'],
    relationshipIds: ['NATAL_FINAL'], limitationCodes: [], parameters: {},
    ...override
  };
}
describe('P4-03 canonical claims', () => {
  it('builds only C11-owned conclusions without evidence-accounting invention', () => {
    const c = context({ evidenceReferences: [] });
    const result = buildCareerInterpretationClaims(c, []);
    expect(result.claims.map(x => x.kind)).toEqual(['FOUNDATION', 'OVERALL_CONCLUSION']);
    expect(result.claims.find(x => x.kind === 'OVERALL_CONCLUSION')?.parameters.finalStatus).toBe('SUPPORTED');
  });
  it('does not promote unavailable producer relationships into claims', () => {
    const unavailable: InterpretationRelationship = { ...relationship('UNAVAILABLE'), id: 'D10_NATAL',
      sourceAssessment: 'C10', evidenceIdentityKeys: [], occurrenceIds: [], limitations: ['D10_UNAVAILABLE'],
      canonicalSourceReferences: [] };
    const result = buildCareerInterpretationClaims(context(), [unavailable]);
    expect(result.claims.some(x => x.kind === 'QUALIFICATION')).toBe(false);
    expect(result.claims.find(x => x.id === 'LIMITATION:D10_NATAL')?.status).toBe('UNAVAILABLE');
  });
  it('rejects unresolved semantic identities without dropping valid claims', () => {
    const valid = claim();
    const unknown = claim({ id: 'BAD', evidenceIdentityKeys: ['UNKNOWN'] });
    const result = validateCareerInterpretationClaims(context(), [relationship()], [valid, unknown]);
    expect(result.claims).toEqual([valid]);
    expect(result.rejectedClaimIds).toEqual(['BAD']);
    expect(result.diagnostics).toContain('P4_EVIDENCE_IDENTITY_UNRESOLVED');
  });
  it('rejects bad occurrences and nonexistent relationship references separately', () => {
    const invalid = claim({ occurrenceIds: ['UNKNOWN-OCC'] });
    const missing = claim({ id: 'MISSING', relationshipIds: ['DOES-NOT-EXIST'] });
    const result = validateCareerInterpretationClaims(context(), [relationship()], [invalid, missing]);
    expect(result.rejectedClaimIds).toEqual(['CLAIM:1', 'MISSING']);
    expect(result.diagnostics).toContain('P4_OCCURRENCE_REFERENCE_INVALID');
    expect(result.diagnostics).toContain('P4_RELATIONSHIP_NOT_ESTABLISHED');
  });
  it('rejects established claims from incomplete relationships', () => {
    const result = validateCareerInterpretationClaims(context(), [relationship('INCOMPLETE')], [claim()]);
    expect(result.claims).toEqual([]);
    expect(result.diagnostics).toContain('P4_RELATIONSHIP_NOT_ESTABLISHED');
  });
  it('protects canonical C11 final verdict and natal authority', () => {
    const wrong = claim({ id: 'OVERALL_CONCLUSION', kind: 'OVERALL_CONCLUSION',
      relationshipIds: [], evidenceIdentityKeys: [], occurrenceIds: [],
      canonicalSourceReferences: [{ source: 'C11', field: 'finalStatus' }],
      parameters: { finalStatus: 'CHALLENGED', finalDirection: 'CHALLENGE', finalStrength: 'WEAK' } });
    const result = validateCareerInterpretationClaims(context(), [], [wrong]);
    expect(result.claims).toEqual([]);
    expect(result.diagnostics).toContain('P4_NATAL_AUTHORITY_PROTECTED');
  });
  it('preserves identities and deterministic immutable claim output', () => {
    const c = context();
    const rs = [relationship()];
    const before = JSON.stringify(c);
    const first = buildCareerInterpretationClaims(c, rs);
    expect(buildCareerInterpretationClaims(c, rs)).toEqual(first);
    expect(JSON.stringify(c)).toBe(before);
    expect(Object.isFrozen(first.claims)).toBe(true);
    expect(first.claims.find(x => x.id === 'REL:NATAL_FINAL')?.evidenceIdentityKeys).toEqual(['NATAL:1']);
  });
  it('does not fabricate claims when C11 is unavailable', () => {
    expect(buildCareerInterpretationClaims(context({ canonicalConclusion: null }), []).claims).toEqual([]);
  });
});
