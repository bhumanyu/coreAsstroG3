import { describe, expect, it } from 'vitest';
import type {
  CareerProfessionCandidate,
  CareerProfessionInput,
  CareerProfessionAnalysis
} from './careerProfessionTypes';
import type {
  CareerExpressionAnalysisResult,
  CareerExpressionCandidate,
  CareerExpressionProvenance,
  QualifiedExpression
} from '../careerExpression/careerExpressionTypes';
import type {
  CareerMechanismCandidate,
  CareerMechanismEvidence,
  CareerMechanismProvenance,
  CareerMechanismType,
  CareerMechanismPathway
} from '../careerMechanism/careerMechanismTypes';
import type {
  Career10HFoundation
} from '../career10h/career10HFoundationTypes';
import type {
  Career10LFoundation
} from '../career10h/career10LFoundationTypes';
import type {
  CareerD10CanonicalAnalysis
} from '../careerD10/careerD10CanonicalTypes';
import type { DomainEvidence } from '../../interpretation/DomainEvidence';
import { createDomainEvidence } from '../../interpretation/DomainEvidence';
import {
  buildCareerProfessionAnalysis,
  resolveCareerProfessionAnalysisStatus
} from './careerProfessionEngine';
import { resolveCandidateDomainEvidence } from './careerProfessionUtils';

describe('Career Profession Engine (P2-10A)', () => {
  describe('C-21 D10 stage status', () => {
    it('marks an empty D10-qualified set INSUFFICIENT_DATA when candidates were generated', () => {
      expect(resolveCareerProfessionAnalysisStatus({
        generatedCandidateCount: 2,
        d10QualifiedCandidateCount: 0,
        missingInputCount: 0,
        rankingStatus: 'UNAVAILABLE'
      })).toBe('INSUFFICIENT_DATA');
    });

    it('allows surviving D10 candidates to complete only with complete inputs and available ranking', () => {
      expect(resolveCareerProfessionAnalysisStatus({
        generatedCandidateCount: 2,
        d10QualifiedCandidateCount: 1,
        missingInputCount: 0,
        rankingStatus: 'AVAILABLE'
      })).toBe('COMPLETE');
      expect(resolveCareerProfessionAnalysisStatus({
        generatedCandidateCount: 2,
        d10QualifiedCandidateCount: 1,
        missingInputCount: 0,
        rankingStatus: 'UNAVAILABLE'
      })).toBe('PARTIAL');
    });
  });

  describe('Spec §7.A: Explicit-rule-only emission', () => {
    it('should emit candidates only for rules that match', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })]
      };

      const result = buildCareerProfessionAnalysis(input);

      expect(result.candidates).toHaveLength(1);
      expect(result.candidates[0].domain).toBe('LEADERSHIP');
      expect(result.candidates[0].family).toBe('EXECUTIVE_MANAGEMENT');
      expect(result.candidates[0].linkageCoverage).toBe('FULL');
      expect(result.candidates[0].evidenceOccurrenceIds).toEqual(['EVID1']);
      expect(result.stageCounts).toEqual({
        inputExpressions: 1,
        examinedExpressions: 1,
        matchedRules: 1,
        generatedCandidates: 1,
        d10ProcessedCandidates: 1,
        retainedCandidates: 1,
        deduplicatedCandidates: 0,
        uniqueCandidateFamilies: 1,
        d10QualifiedCandidates: 0,
        d10RemovedCandidates: 0,
        rankingEligibleCandidates: 1,
        promotedCandidates: 0,
        rankedUniqueFamilies: 0,
        rankedCandidates: 0
      });
    });

    it('should not emit candidates for expression types with no matching rule', () => {
      const expressions = createMockExpressionAnalysisResult([]);

      const mechanisms = [
        createMockMechanismCandidate('AGENCY', 'PATTERN_1')
      ];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // AGENCY mechanism has no matching profession rule, so no candidate emitted
      expect(result.candidates).toHaveLength(0);
      expect(result.diagnostics).toContain('NO_PROFESSION_CANDIDATES_AVAILABLE');
    });

    it('reports candidates rejected by the D1 ranking gate separately from no matches', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([
          createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
        ]),
        mechanisms: [authorityMechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        natalPromiseDirection: 'MIXED'
      });

      expect(result.candidates).toHaveLength(1);
      expect(result.diagnostics).toContain('PROFESSION_RANKING_REJECTED_BY_D1_GATE');
      expect(result.ranking?.diagnostics).toContain('D1_NATAL_PROMISE_MIXED_CONTESTED');
    });

    it('marks existing candidates PARTIAL when ranking is unavailable despite complete inputs', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([
          createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
        ]),
        mechanisms: [authorityMechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        careerD10CanonicalAnalysis: {
          availability: 'AVAILABLE',
          natalDirection: 'STRONG' as any,
          natalStrength: 'STRONG' as any,
          d10Effect: 'REINFORCES',
          d10Direction: 'SUPPORT',
          d10Strength: 'STRONG',
          qualifiedDirection: 'SUPPORT',
          qualifiedStrength: 'STRONG',
          natalPromisePreserved: true,
          relationship: 'REINFORCES',
          evidence: [],
          conflicts: [],
          expressionQualifications: [],
          rootEvidenceIds: [],
          statement: 'D10 analysis'
        },
        domainEvidence: [],
        natalPromiseDirection: 'MIXED'
      });

      expect(result.candidates).toHaveLength(1);
      expect(result.missingInputs).toEqual([]);
      expect(result.ranking?.status).toBe('UNAVAILABLE');
      expect(result.status).toBe('PARTIAL');
    });
  });

  describe('Spec §7.B: No planet→profession mapping', () => {
    it('should not map planets directly to profession domains', () => {
      // This is enforced by the boundary test, but we verify the engine
      // doesn't create profession candidates from raw planet data
      const expressions = createMockExpressionAnalysisResult([]);

      const mechanisms: CareerMechanismCandidate[] = [];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      expect(result.candidates).toHaveLength(0);
    });
  });

  describe('Spec §7.C: No cross-pattern combination', () => {
    it('should not combine mechanisms/expressions from different patterns', () => {
      const mech1 = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
      const mech2 = createMockMechanismCandidate('AUTHORITY', 'PATTERN_2');

      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('INNOVATION_WORK', 'PATTERN_1', [mech1.candidateId]),
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_2', [mech2.candidateId])
      ]);

      const mechanisms = [mech1, mech2];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should emit separate candidates for each pattern
      // PATTERN_1: INNOVATION → TECHNOLOGY/TECHNICAL_LEADERSHIP
      // PATTERN_2: AUTHORITY → LEADERSHIP/EXECUTIVE_MANAGEMENT
      expect(result.candidates).toHaveLength(2);

      // Verify candidates are pattern-scoped
      const pattern1Candidate = result.candidates.find(c => c.patternIds.includes('PATTERN_1'));
      const pattern2Candidate = result.candidates.find(c => c.patternIds.includes('PATTERN_2'));

      expect(pattern1Candidate).toBeDefined();
      expect(pattern2Candidate).toBeDefined();
      expect(pattern1Candidate!.patternIds).toEqual(['PATTERN_1']);
      expect(pattern2Candidate!.patternIds).toEqual(['PATTERN_2']);
    });

    it('should preserve candidate identity with source-pattern set', () => {
      const mech1 = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
      const mech2 = createMockMechanismCandidate('INNOVATION', 'PATTERN_2');

      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('INNOVATION_WORK', 'PATTERN_1', [mech1.candidateId]),
        createMockExpressionCandidate('INNOVATION_WORK', 'PATTERN_2', [mech2.candidateId])
      ]);

      const mechanisms = [mech1, mech2];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should emit separate candidates even though they have the same domain/family
      // because they come from different patterns
      expect(result.candidates).toHaveLength(2);

      const candidateIds = result.candidates.map(c => c.candidateId);
      expect(new Set(candidateIds).size).toBe(2); // Distinct IDs
    });
  });

  describe('Spec §7.D: Source-mechanism-supports-expression check', () => {
    it('should verify that source mechanisms support the expression', () => {
      const innovationMechanism = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Expression that references both mechanisms (required for STRONG source-linkage contract)
      const compositeExpression = createMockQualifiedExpressionCandidate(
        'INNOVATION_WORK',
        'PATTERN_1',
        [innovationMechanism.candidateId, authorityMechanism.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        compositeExpression
      ]);

      const mechanisms = [innovationMechanism, authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })]
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should emit both the composite AND the individual INNOVATION_WORK expression candidate
      expect(result.candidates.length).toBeGreaterThanOrEqual(1);
      const technicalLeadershipCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
      );
      expect(technicalLeadershipCandidate).toBeDefined();
      expect(technicalLeadershipCandidate!.mechanismTypes).toContain('INNOVATION');
      expect(technicalLeadershipCandidate!.mechanismTypes).toContain('AUTHORITY');
    });

    describe('C-23 composite expression instance validation', () => {
      it('does not satisfy a composite with duplicate instances of only one required mechanism type', () => {
        const innovationA = createMockMechanismCandidate('INNOVATION', 'PATTERN_1', 'A');
        const innovationB = createMockMechanismCandidate('INNOVATION', 'PATTERN_1', 'B');
        const expression = createMockQualifiedExpressionCandidate(
          'INNOVATION_WORK',
          'PATTERN_1',
          [innovationA.candidateId, innovationB.candidateId]
        );

        const result = buildCareerProfessionAnalysis({
          expressions: createMockExpressionAnalysisResult([expression]),
          mechanisms: [innovationA, innovationB],
          career10HFoundation: createMock10HFoundation(),
          career10LFoundation: createMock10LFoundation()
        });

        expect(result.candidates.some(candidate =>
          candidate.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
        )).toBe(false);
      });

      it('does not satisfy a composite when a required mechanism ID is unresolved', () => {
        const innovation = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
        const expression = createMockQualifiedExpressionCandidate(
          'INNOVATION_WORK',
          'PATTERN_1',
          [innovation.candidateId, 'UNRESOLVED_AUTHORITY_ID']
        );

        const result = buildCareerProfessionAnalysis({
          expressions: createMockExpressionAnalysisResult([expression]),
          mechanisms: [innovation],
          career10HFoundation: createMock10HFoundation(),
          career10LFoundation: createMock10LFoundation()
        });

        expect(result.candidates.some(candidate =>
          candidate.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
        )).toBe(false);
      });

      it('rejects a qualified marker when its qualification provenance omits a required source', () => {
        const innovation = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
        const authority = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
        const completeExpression = createMockQualifiedExpressionCandidate(
          'INNOVATION_WORK',
          'PATTERN_1',
          [innovation.candidateId, authority.candidateId]
        );
        const expression = {
          ...completeExpression,
          qualification: {
            ...completeExpression.qualification,
            provenance: {
              ...completeExpression.qualification.provenance,
              sourceMechanismIds: [innovation.candidateId]
            }
          }
        };

        const result = buildCareerProfessionAnalysis({
          expressions: createMockExpressionAnalysisResult([expression]),
          mechanisms: [innovation, authority],
          career10HFoundation: createMock10HFoundation(),
          career10LFoundation: createMock10LFoundation()
        });

        expect(result.candidates.some(candidate =>
          candidate.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
        )).toBe(false);
      });

      it('rejects qualification provenance that references a nonexistent mechanism', () => {
        const innovation = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
        const authority = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
        const qualifiedExpression = createMockQualifiedExpressionCandidate(
          'INNOVATION_WORK',
          'PATTERN_1',
          [innovation.candidateId, authority.candidateId]
        );
        const expression = {
          ...qualifiedExpression,
          qualification: {
            ...qualifiedExpression.qualification,
            provenance: {
              ...qualifiedExpression.qualification.provenance,
              sourceMechanismIds: [
                innovation.candidateId,
                authority.candidateId,
                'MISSING_MECHANISM'
              ]
            }
          }
        };

        const result = buildCareerProfessionAnalysis({
          expressions: createMockExpressionAnalysisResult([expression]),
          mechanisms: [innovation, authority],
          career10HFoundation: createMock10HFoundation(),
          career10LFoundation: createMock10LFoundation(),
          domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })]
        });

        expect(result.candidates.some(candidate =>
          candidate.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
        )).toBe(false);
      });

      it('does not combine qualified source coverage split across separate expressions', () => {
        const innovation = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
        const authority = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
        const result = buildCareerProfessionAnalysis({
          expressions: createMockExpressionAnalysisResult([
            createMockQualifiedExpressionCandidate(
              'INNOVATION_WORK',
              'PATTERN_1',
              [innovation.candidateId]
            ),
            createMockQualifiedExpressionCandidate(
              'AUTHORITY_EXPRESSION',
              'PATTERN_1',
              [authority.candidateId]
            )
          ]),
          mechanisms: [innovation, authority],
          career10HFoundation: createMock10HFoundation(),
          career10LFoundation: createMock10LFoundation()
        });

        expect(result.candidates.some(candidate =>
          candidate.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
        )).toBe(false);
      });

      it('rejects a qualified composite whose provenance references unresolved mechanism IDs', () => {
        const innovation = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
        const authority = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
        const expression = createMockQualifiedExpressionCandidate(
          'INNOVATION_WORK',
          'PATTERN_1',
          [innovation.candidateId, authority.candidateId, 'UNRESOLVED_EXTRA_ID']
        );
        const result = buildCareerProfessionAnalysis({
          expressions: createMockExpressionAnalysisResult([expression]),
          mechanisms: [innovation, authority],
          career10HFoundation: createMock10HFoundation(),
          career10LFoundation: createMock10LFoundation(),
          natalPromiseDirection: 'SUPPORT',
          domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })]
        });

        const composite = result.candidates.find(candidate =>
          candidate.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
        );
        expect(composite).toBeUndefined();
      });
    });
  });

  describe('Spec §7.E: D10 cannot create candidates', () => {
    it('should not create profession candidates from D10 alone', () => {
      const expressions = createMockExpressionAnalysisResult([]);

      const mechanisms: CareerMechanismCandidate[] = [];

      const mockD10Analysis: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'STRONG' as any,
        natalStrength: 'STRONG' as any,
        d10Effect: 'REINFORCES',
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        qualifiedDirection: 'SUPPORT',
        qualifiedStrength: 'STRONG',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: [],
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: [],
        statement: 'D10 analysis'
      };

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        careerD10CanonicalAnalysis: mockD10Analysis
      };

      const result = buildCareerProfessionAnalysis(input);

      // D10 alone should not create any candidates
      expect(result.candidates).toHaveLength(0);
      expect(result.status).toBe('INSUFFICIENT_DATA');
    });
  });

  describe('Spec §7.F: D10 only qualifies existing candidates', () => {
    it('should mark candidates as UNAVAILABLE when D10 identity namespaces are not reconciled', () => {
      const mech = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mech.candidateId])
      ]);

      const mechanisms: CareerMechanismCandidate[] = [mech];

      const mockD10Analysis: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'STRONG' as any,
        natalStrength: 'STRONG' as any,
        d10Effect: 'REINFORCES',
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        qualifiedDirection: 'SUPPORT',
        qualifiedStrength: 'STRONG',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: [],
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: [],
        statement: 'D10 analysis'
      };

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        careerD10CanonicalAnalysis: mockD10Analysis
      };

      const result = buildCareerProfessionAnalysis(input);

      expect(result.candidates).toHaveLength(1);
      // D10 is provided but identity namespaces are not reconciled
      expect(result.candidates[0].d10Status).toBe('UNAVAILABLE');
    });

    it('should mark candidates as NOT_PROVIDED when D10 is missing', () => {
      const mech = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mech.candidateId])
      ]);

      const mechanisms: CareerMechanismCandidate[] = [mech];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
        // No careerD10CanonicalAnalysis
      };

      const result = buildCareerProfessionAnalysis(input);

      expect(result.candidates).toHaveLength(1);
      expect(result.candidates[0].d10Status).toBe('NOT_PROVIDED');
    });
  });

  describe('Spec §7.G: Missing-D10/10H/10L not negative', () => {
    it('should not treat missing D10 as negative evidence', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
        // No careerD10CanonicalAnalysis
      };

      const result = buildCareerProfessionAnalysis(input);

      // Candidate should still be emitted
      expect(result.candidates).toHaveLength(1);
      expect(result.candidates[0].d10Status).toBe('NOT_PROVIDED');
      expect(result.status).toBe('PARTIAL'); // PARTIAL due to missing D10, not INSUFFICIENT_DATA
    });

    it('should not treat missing 10H/10L as negative evidence', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms
        // No career10HFoundation or career10LFoundation
      };

      const result = buildCareerProfessionAnalysis(input);

      // Candidate should still be emitted
      expect(result.candidates).toHaveLength(1);
      expect(result.status).toBe('PARTIAL');
      expect(result.missingInputs).toContain('career10HFoundation');
      expect(result.missingInputs).toContain('career10LFoundation');
    });
  });

  describe('Spec §7.H: Unreferenced DomainEvidence cannot create candidates', () => {
    it('should not create candidates from unreferenced DomainEvidence', () => {
      const expressions = createMockExpressionAnalysisResult([]);

      const mechanisms: CareerMechanismCandidate[] = [];

      const unreferencedDomainEvidence: DomainEvidence = {
        id: 'DOMAIN_EVIDENCE_1',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Unreferenced evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        relatedEvidenceIds: [] // Not related to any source
      };

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        domainEvidence: [unreferencedDomainEvidence]
      };

      const result = buildCareerProfessionAnalysis(input);

      // Unreferenced DomainEvidence should not create candidates
      expect(result.candidates).toHaveLength(0);
    });

    it('should only include DomainEvidence related to candidate sources', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const authorityExpression = createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId]);
      const expressions = createMockExpressionAnalysisResult([
        authorityExpression
      ]);

      const mechanisms: CareerMechanismCandidate[] = [authorityMechanism];

      // Referenced via C8 provenance: the mock expression's provenance.evidenceIds
      // is ['EVID1'], which resolves against this record's identityKey.
      const referencedDomainEvidence: DomainEvidence = {
        id: 'DOMAIN_EVIDENCE_1',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Referenced evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        relatedEvidenceIds: [],
        identityKey: 'EVID1'
      };

      // relatedEvidenceIds is upstream-only provenance: it must NOT create linkage
      // even when it references the candidate's expression ID.
      const relatedOnlyDomainEvidence: DomainEvidence = {
        id: 'DOMAIN_EVIDENCE_RELATED_ONLY',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Related-only evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        relatedEvidenceIds: [authorityExpression.expressionId]
      };

      const unreferencedDomainEvidence: DomainEvidence = {
        id: 'DOMAIN_EVIDENCE_2',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Unreferenced evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        relatedEvidenceIds: []
      };

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [referencedDomainEvidence, relatedOnlyDomainEvidence, unreferencedDomainEvidence]
      };

      const result = buildCareerProfessionAnalysis(input);

      expect(result.candidates).toHaveLength(1);
      // Only provenance-resolved evidence should be included
      expect(result.candidates[0].domainEvidenceIds).toContain('DOMAIN_EVIDENCE_1');
      expect(result.candidates[0].domainEvidenceIds).not.toContain('DOMAIN_EVIDENCE_RELATED_ONLY');
      expect(result.candidates[0].domainEvidenceIds).not.toContain('DOMAIN_EVIDENCE_2');
      expect(result.candidates[0].evidenceOccurrenceIds).toEqual(['DOMAIN_EVIDENCE_1']);
      expect(result.candidates[0].semanticIdentityKeys).toEqual(['EVID1']);
    });
  });

  describe('Spec §7.I: ID-namespace separation', () => {
    it('should keep evidenceIds, sourceIds, and ruleIds in separate namespaces', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      expect(result.candidates).toHaveLength(1);
      const candidate = result.candidates[0];

      // Evidence IDs should have EVID: prefix
      const evidenceIds = candidate.evidence.map(e => e.evidenceId);
      expect(evidenceIds.every(id => id.startsWith('EVID:'))).toBe(true);

      // Source IDs should be from upstream (mechanism/expression IDs)
      const sourceIds = candidate.evidence.flatMap(e => e.sourceIds);
      expect(sourceIds.every(id => !id.startsWith('EVID:') && !id.startsWith('PROF:'))).toBe(true);

      // Rule ID should be the rule ID
      expect(candidate.ruleId).toBe('RULE_PROFESSION_AUTHORITY');

      // Provenance should have separate namespaces
      expect(result.provenance.evidenceIds).toBeDefined();
      expect(result.provenance.sourceIds).toBeDefined();
      expect(result.provenance.ruleIds).toBeDefined();
    });
  });

  describe('Spec §7.J: Conflicting candidates preserved', () => {
    it('should preserve conflicting candidates from different rules', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const leadershipMechanism = createMockMechanismCandidate('LEADERSHIP', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId]),
        createMockExpressionCandidate('LEADERSHIP_EXPRESSION', 'PATTERN_1', [leadershipMechanism.candidateId])
      ]);

      const mechanisms = [authorityMechanism, leadershipMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Both AUTHORITY and LEADERSHIP map to LEADERSHIP/EXECUTIVE_MANAGEMENT
      // but they should be preserved as separate candidates since they have different rule IDs
      expect(result.candidates.length).toBe(2);

      // Verify distinct rule IDs
      const ruleIds = result.candidates.map(c => c.ruleId);
      expect(ruleIds).toContain('RULE_PROFESSION_AUTHORITY');
      expect(ruleIds).toContain('RULE_PROFESSION_LEADERSHIP');

      // Verify distinct candidate IDs (due to ruleId inclusion)
      const candidateIds = result.candidates.map(c => c.candidateId);
      expect(new Set(candidateIds).size).toBe(2);
    });
  });

  describe('Spec P1: Source-linked rule resolution', () => {
    it('should not emit technical-leadership composite for unrelated INNOVATION+AUTHORITY with no shared source linkage', () => {
      // INNOVATION mechanism in PATTERN_1 with its own source
      const innovationMechanism1 = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');

      // AUTHORITY mechanism in PATTERN_2 with its own source (different from PATTERN_1)
      const authorityMechanism2 = createMockMechanismCandidate('AUTHORITY', 'PATTERN_2');

      // Expressions that reference their respective mechanisms
      const innovationExpression = createMockExpressionCandidate(
        'INNOVATION_WORK',
        'PATTERN_1',
        [innovationMechanism1.candidateId]
      );

      const authorityExpression = createMockExpressionCandidate(
        'AUTHORITY_EXPRESSION',
        'PATTERN_2',
        [authorityMechanism2.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        innovationExpression,
        authorityExpression
      ]);

      const mechanisms = [innovationMechanism1, authorityMechanism2];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should NOT emit the technical-leadership composite candidate
      // because INNOVATION and AUTHORITY are from different patterns with no shared source linkage
      const technicalLeadershipCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
      );
      expect(technicalLeadershipCandidate).toBeUndefined();

      // Should emit individual candidates for each pattern (INNOVATION_WORK and AUTHORITY_EXPRESSION)
      expect(result.candidates.length).toBeGreaterThanOrEqual(2);
      const innovationCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_INNOVATION'
      );
      const authorityCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_AUTHORITY'
      );
      expect(innovationCandidate).toBeDefined();
      expect(authorityCandidate).toBeDefined();
    });

    it('should not emit technical-leadership composite for INNOVATION+AUTHORITY in same pattern with no shared source linkage', () => {
      // Both mechanisms in PATTERN_1 but with no shared source linkage
      const innovationMechanism = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Expressions that reference only their respective mechanisms (no expression references both)
      const innovationExpression = createMockExpressionCandidate(
        'INNOVATION_WORK',
        'PATTERN_1',
        [innovationMechanism.candidateId]
      );

      const authorityExpression = createMockExpressionCandidate(
        'AUTHORITY_EXPRESSION',
        'PATTERN_1',
        [authorityMechanism.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        innovationExpression,
        authorityExpression
      ]);

      const mechanisms = [innovationMechanism, authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should NOT emit the technical-leadership composite candidate
      // under STRONG source-linkage contract: no expression references both mechanisms together
      const technicalLeadershipCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
      );
      expect(technicalLeadershipCandidate).toBeUndefined();

      // Should emit individual candidates for each expression (INNOVATION_WORK and AUTHORITY_EXPRESSION)
      expect(result.candidates.length).toBeGreaterThanOrEqual(2);
      const innovationCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_INNOVATION'
      );
      const authorityCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_AUTHORITY'
      );
      expect(innovationCandidate).toBeDefined();
      expect(authorityCandidate).toBeDefined();
    });

    it('should emit technical-leadership composite when INNOVATION+AUTHORITY share source linkage via common expression', () => {
      // Both mechanisms in PATTERN_1 with shared source linkage
      const innovationMechanism = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Expression that references BOTH mechanisms (shared source linkage)
      const compositeExpression = createMockQualifiedExpressionCandidate(
        'INNOVATION_WORK',
        'PATTERN_1',
        [innovationMechanism.candidateId, authorityMechanism.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        compositeExpression
      ]);

      const mechanisms = [innovationMechanism, authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })]
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should emit the technical-leadership composite candidate
      // under STRONG source-linkage contract: expression references both mechanisms together
      const technicalLeadershipCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
      );
      expect(technicalLeadershipCandidate).toBeDefined();
      expect(technicalLeadershipCandidate!.domain).toBe('TECHNOLOGY');
      expect(technicalLeadershipCandidate!.family).toBe('TECHNICAL_LEADERSHIP');
    });

    it('CAR-010: rejects co-occurring mechanisms without a qualified canonical relationship', () => {
      const innovationMechanism = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const unqualifiedExpression = createMockExpressionCandidate(
        'INNOVATION_WORK',
        'PATTERN_1',
        [innovationMechanism.candidateId, authorityMechanism.candidateId]
      );
      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([unqualifiedExpression]),
        mechanisms: [innovationMechanism, authorityMechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      });

      expect(result.candidates.some(
        candidate => candidate.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
      )).toBe(false);
    });

    it('should accept expression with partial source resolution (at least one sourceMechanismId resolves)', () => {
      // Only one mechanism exists in the pattern
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Expression references both AUTHORITY (exists) and a non-existent mechanism
      // Under partial resolution policy, this is valid because at least one source resolves
      const expressionWithPartialResolution = createMockExpressionCandidate(
        'AUTHORITY_EXPRESSION',
        'PATTERN_1',
        [
          authorityMechanism.candidateId,
          'NON_EXISTENT_MECH_ID_1',
          'NON_EXISTENT_MECH_ID_2',
          'NON_EXISTENT_MECH_ID_3'
        ]
      );

      const expressions = createMockExpressionAnalysisResult([
        expressionWithPartialResolution
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should emit candidate because at least one sourceMechanismId resolved
      expect(result.candidates.length).toBeGreaterThanOrEqual(1);
      const authorityCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_AUTHORITY'
      );
      expect(authorityCandidate).toBeDefined();
    });
  });

  describe('Spec §7.K: Determinism under permutation', () => {
    it('should produce identical results under input permutation', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const leadershipMechanism = createMockMechanismCandidate('LEADERSHIP', 'PATTERN_2');
      const teachingMechanism = createMockMechanismCandidate('TEACHING', 'PATTERN_3');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId]),
        createMockExpressionCandidate('LEADERSHIP_EXPRESSION', 'PATTERN_2', [leadershipMechanism.candidateId]),
        createMockExpressionCandidate('TEACHING_EXPRESSION', 'PATTERN_3', [teachingMechanism.candidateId])
      ]);

      const mechanisms = [authorityMechanism, leadershipMechanism, teachingMechanism];

      const input1: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const input2: CareerProfessionInput = {
        expressions: {
          ...expressions,
          expressions: [...expressions.expressions].reverse()
        },
        mechanisms: [...mechanisms].reverse(),
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result1 = buildCareerProfessionAnalysis(input1);
      const result2 = buildCareerProfessionAnalysis(input2);

      expect(JSON.stringify(result1)).toBe(JSON.stringify(result2));
    });
  });

  describe('Spec §7.L: Immutability/no input mutation', () => {
    it('should not modify input expressions', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
      ]);

      const originalExpressionId = expressions.expressions[0].expressionId;

      const input: CareerProfessionInput = {
        expressions,
        mechanisms: [authorityMechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      buildCareerProfessionAnalysis(input);

      expect(expressions.expressions[0].expressionId).toBe(originalExpressionId);
    });

    it('should not modify input mechanisms', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const mechanisms = [authorityMechanism];

      const originalCandidateId = mechanisms[0].candidateId;

      const input: CareerProfessionInput = {
        expressions: createMockExpressionAnalysisResult([
          createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
        ]),
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      buildCareerProfessionAnalysis(input);

      expect(mechanisms[0].candidateId).toBe(originalCandidateId);
    });

    it('should return frozen output', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const input: CareerProfessionInput = {
        expressions: createMockExpressionAnalysisResult([
          createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
        ]),
        mechanisms: [authorityMechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.candidates)).toBe(true);
      expect(Object.isFrozen(result.unresolvedExpressionTypes)).toBe(true);
      expect(Object.isFrozen(result.mappedTypes)).toBe(true);
      expect(Object.isFrozen(result.missingInputs)).toBe(true);
      expect(Object.isFrozen(result.provenance)).toBe(true);
    });
  });

  describe('Spec §7.M: Unresolved expression-type reporting', () => {
    it('should report expression types with no matching rule', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId])
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // AUTHORITY_EXPRESSION has a matching rule, so unresolved should be empty
      expect(result.unresolvedExpressionTypes).toHaveLength(0);
    });

    it('distinguishes unmatched expressions from missing inputs and ranking rejection', () => {
      const unmatchedExpression = createMockExpressionCandidate(
        'UNMAPPED_EXPRESSION' as any,
        'PATTERN_1',
        ['NO_MATCHING_MECHANISM']
      );
      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([unmatchedExpression]),
        mechanisms: [],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      });

      expect(result.candidates).toHaveLength(0);
      expect(result.unresolvedExpressionTypes).toContain('UNMAPPED_EXPRESSION');
      expect(result.mappedTypes).toEqual([]);
      expect(result.diagnostics).toContain('NO_PROFESSION_RULE_MATCHED');
      expect(result.diagnostics).toContain('PROFESSION_INPUTS_MISSING');
    });

    it('should compute mappedTypes from actually consumed expression types', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const leadershipMechanism = createMockMechanismCandidate('LEADERSHIP', 'PATTERN_1');
      const expressions = createMockExpressionAnalysisResult([
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [authorityMechanism.candidateId]),
        createMockExpressionCandidate('LEADERSHIP_EXPRESSION', 'PATTERN_1', [leadershipMechanism.candidateId])
      ]);

      const mechanisms = [authorityMechanism, leadershipMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Both AUTHORITY_EXPRESSION and LEADERSHIP_EXPRESSION are consumed
      expect(result.mappedTypes).toContain('AUTHORITY_EXPRESSION');
      expect(result.mappedTypes).toContain('LEADERSHIP_EXPRESSION');
    });
  });

  describe('Spec P2: Status semantics', () => {
    it('should report PARTIAL for mechanism-only candidates when ranking is unavailable', () => {
      // Mechanisms with shared source linkage via expression
      const innovationMechanism = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Expression that references both mechanisms (required for STRONG source-linkage contract)
      const compositeExpression = createMockQualifiedExpressionCandidate(
        'INNOVATION_WORK',
        'PATTERN_1',
        [innovationMechanism.candidateId, authorityMechanism.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        compositeExpression
      ]);

      const mechanisms = [innovationMechanism, authorityMechanism];

      const mockD10Analysis: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'STRONG' as any,
        natalStrength: 'STRONG' as any,
        d10Effect: 'REINFORCES',
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        qualifiedDirection: 'SUPPORT',
        qualifiedStrength: 'STRONG',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: [],
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: [],
        statement: 'D10 analysis'
      };

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        careerD10CanonicalAnalysis: mockD10Analysis,
        domainEvidence: []
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should emit technical-leadership composite candidate from mechanisms
      expect(result.candidates.length).toBeGreaterThanOrEqual(1);

      expect(result.ranking?.status).toBe('UNAVAILABLE');
      expect(result.status).toBe('PARTIAL');
    });
  });

  describe('Spec P2: Provenance namespaces', () => {
    it('should not include non-consumed input expression/mechanism IDs in consumed-source provenance', () => {
      // Create a mechanism that will be consumed
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Create expressions that will not be consumed (no matching rule)
      const unconsumedExpression = createMockExpressionCandidate(
        'UNMAPPED_EXPRESSION' as any,
        'PATTERN_1',
        ['NON_EXISTENT_MECH']
      );

      // Create expressions that will be consumed
      const consumedExpression = createMockExpressionCandidate(
        'AUTHORITY_EXPRESSION',
        'PATTERN_1',
        [authorityMechanism.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        unconsumedExpression,
        consumedExpression
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Unconsumed expression ID should not appear in provenance
      expect(result.provenance.expressionIds).not.toContain(unconsumedExpression.expressionId);

      // Consumed expression ID should appear in provenance
      expect(result.provenance.expressionIds).toContain(consumedExpression.expressionId);
    });

    it('should not include input pattern IDs that produce no candidates in consumed provenance', () => {
      // PATTERN_1 will produce a candidate
      const authorityMechanism1 = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const authorityExpression1 = createMockExpressionCandidate(
        'AUTHORITY_EXPRESSION',
        'PATTERN_1',
        [authorityMechanism1.candidateId]
      );

      // PATTERN_2 will NOT produce a candidate (no matching rule)
      const unmappedMechanism2 = createMockMechanismCandidate('AGENCY', 'PATTERN_2');
      const unmappedExpression2 = createMockExpressionCandidate(
        'UNMAPPED_EXPRESSION' as any,
        'PATTERN_2',
        [unmappedMechanism2.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        authorityExpression1,
        unmappedExpression2
      ]);

      const mechanisms = [authorityMechanism1, unmappedMechanism2];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // PATTERN_1 should appear in provenance (produced a candidate)
      expect(result.provenance.patternIds).toContain('PATTERN_1');

      // PATTERN_2 should NOT appear in provenance (produced no candidate)
      expect(result.provenance.patternIds).not.toContain('PATTERN_2');
    });

    it('should exclude expression with unresolved source linkage (all sourceMechanismIds point to non-existent mechanisms)', () => {
      // No mechanisms exist in the pattern
      const mechanisms: CareerMechanismCandidate[] = [];

      // Expression references only non-existent mechanisms
      const expressionWithUnresolvedLinkage = createMockExpressionCandidate(
        'AUTHORITY_EXPRESSION',
        'PATTERN_1',
        ['NON_EXISTENT_MECH_1', 'NON_EXISTENT_MECH_2']
      );

      const expressions = createMockExpressionAnalysisResult([
        expressionWithUnresolvedLinkage
      ]);

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should NOT emit candidate because no sourceMechanismIds resolved
      expect(result.candidates.length).toBe(0);
    });
  });

  describe('P2 Hardening: Composite scope and linkage metadata', () => {
    it('should emit evidence with only the exact mechanism instances referenced by qualifying expression (composite scope)', () => {
      // Pattern with two INNOVATION mechanisms and one AUTHORITY
      const innovationMechanism1 = createMockMechanismCandidate('INNOVATION', 'PATTERN_1', 'INSTANCE_1');
      const innovationMechanism2 = createMockMechanismCandidate('INNOVATION', 'PATTERN_1', 'INSTANCE_2');
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Qualifying expression references only one INNOVATION + the AUTHORITY
      const compositeExpression = createMockQualifiedExpressionCandidate(
        'INNOVATION_WORK',
        'PATTERN_1',
        [innovationMechanism1.candidateId, authorityMechanism.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        compositeExpression
      ]);

      const mechanisms = [innovationMechanism1, innovationMechanism2, authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })]
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should emit technical-leadership composite candidate (mechanism-based rule)
      const technicalLeadershipCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
      );
      expect(technicalLeadershipCandidate).toBeDefined();

      // Assert evidence sourceIds contain only the referenced INNOVATION instance, not the second one
      const mechanismEvidence = technicalLeadershipCandidate!.evidence.find(e => e.basis === 'MECHANISM');
      expect(mechanismEvidence).toBeDefined();
      expect(mechanismEvidence!.sourceIds).toContain(innovationMechanism1.candidateId);
      expect(mechanismEvidence!.sourceIds).toContain(authorityMechanism.candidateId);
      expect(mechanismEvidence!.sourceIds).not.toContain(innovationMechanism2.candidateId);
      expect(mechanismEvidence!.sourceIds.length).toBe(2); // Exactly 2 mechanisms
    });

    it('should emit COMPLETE linkage metadata when all sourceMechanismIds resolve', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Expression with complete resolution (all sourceMechanismIds exist)
      const expressionWithCompleteResolution = createMockExpressionCandidate(
        'AUTHORITY_EXPRESSION',
        'PATTERN_1',
        [authorityMechanism.candidateId]
      );

      const expressions = createMockExpressionAnalysisResult([
        expressionWithCompleteResolution
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      const authorityCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_AUTHORITY'
      );
      expect(authorityCandidate).toBeDefined();

      const expressionEvidence = authorityCandidate!.evidence.find(e => e.basis === 'EXPRESSION');
      expect(expressionEvidence).toBeDefined();
      expect(expressionEvidence!.linkage).toBe('COMPLETE');
      expect(expressionEvidence!.resolvedMechanismIds).toContain(authorityMechanism.candidateId);
      expect(expressionEvidence!.unresolvedMechanismIds).toEqual([]);
    });

    it('should emit PARTIAL linkage metadata when only some sourceMechanismIds resolve', () => {
      const authorityMechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');

      // Expression with partial resolution (one real mechanism + one non-existent)
      const expressionWithPartialResolution = createMockExpressionCandidate(
        'AUTHORITY_EXPRESSION',
        'PATTERN_1',
        [authorityMechanism.candidateId, 'NON_EXISTENT_MECH_ID']
      );

      const expressions = createMockExpressionAnalysisResult([
        expressionWithPartialResolution
      ]);

      const mechanisms = [authorityMechanism];

      const input: CareerProfessionInput = {
        expressions,
        mechanisms,
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation()
      };

      const result = buildCareerProfessionAnalysis(input);

      const authorityCandidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_AUTHORITY'
      );
      expect(authorityCandidate).toBeDefined();

      const expressionEvidence = authorityCandidate!.evidence.find(e => e.basis === 'EXPRESSION');
      expect(expressionEvidence).toBeDefined();
      expect(expressionEvidence!.linkage).toBe('PARTIAL');
      expect(expressionEvidence!.resolvedMechanismIds).toContain(authorityMechanism.candidateId);
      expect(expressionEvidence!.unresolvedMechanismIds).toEqual(['NON_EXISTENT_MECH_ID']);
      expect(authorityCandidate!.linkageCoverage).toBe('PARTIAL');
      expect(result.ranking?.rankedCandidates).toEqual([]);
      expect(result.ranking?.status).toBe('UNAVAILABLE');
      expect(result.stageCounts?.rankingEligibleCandidates).toBe(0);
    });
  });

  describe('P1-R1: Candidate → canonical DomainEvidence linkage', () => {
    function withExpressionEvidenceIds(
      expression: CareerExpressionCandidate,
      evidenceIds: readonly string[]
    ): CareerExpressionCandidate {
      return {
        ...expression,
        provenance: { ...expression.provenance, evidenceIds: [...evidenceIds] }
      };
    }

    function withMechanismRelationshipIds(
      mechanism: CareerMechanismCandidate,
      relationshipIds: readonly string[]
    ): CareerMechanismCandidate {
      return {
        ...mechanism,
        provenance: { ...mechanism.provenance, relationshipIds: [...relationshipIds] }
      };
    }

    it('resolves expression provenance evidenceIds against DomainEvidence id and identityKey', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['SRC_OCCURRENCE', 'SRC_SEMANTIC']
      );
      const byId = createDomainEvidence({
        id: 'SRC_OCCURRENCE',
        sourceType: 'STRUCTURAL',
        polarity: 'SUPPORTING',
        identityKey: 'SEM_A',
        rootEvidenceIds: ['ROOT_1']
      });
      const byKey = createDomainEvidence({
        id: 'OTHER_OCCURRENCE',
        sourceType: 'STRUCTURAL',
        polarity: 'CHALLENGING',
        identityKey: 'SRC_SEMANTIC'
      });

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [byId, byKey]
      );

      expect(resolution.occurrenceIds).toEqual(['OTHER_OCCURRENCE', 'SRC_OCCURRENCE']);
      expect(resolution.semanticIdentityKeys).toEqual(['SEM_A', 'SRC_SEMANTIC']);
      expect(resolution.rootIdentityKeys).toEqual(['ROOT_1']);
      expect(resolution.unresolvedSourceIds).toEqual([]);
      expect(resolution.supportingOccurrenceIds).toEqual(['SRC_OCCURRENCE']);
      expect(resolution.challengingOccurrenceIds).toEqual(['OTHER_OCCURRENCE']);
    });

    it('resolves mechanism provenance relationshipIds against DomainEvidence id/identityKey', () => {
      const mechanism = withMechanismRelationshipIds(
        createMockMechanismCandidate('AUTHORITY', 'PATTERN_1'),
        ['REL:8→10:OCCUPIES']
      );
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        []
      );
      const evidence = createDomainEvidence({
        id: 'NATAL_REL_EVIDENCE',
        sourceType: 'STRUCTURAL',
        identityKey: 'REL:8→10:OCCUPIES'
      });

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [evidence]
      );

      expect(resolution.occurrenceIds).toEqual(['NATAL_REL_EVIDENCE']);
      expect(resolution.unresolvedSourceIds).toEqual([]);
    });

    it('deduplicates resolved occurrences when multiple source IDs hit the same record', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['SHARED_ID', 'SHARED_ID']
      );
      const mechanismWithRel = withMechanismRelationshipIds(mechanism, ['SHARED_ID']);
      const evidence = createDomainEvidence({ id: 'SHARED_ID', sourceType: 'STRUCTURAL' });

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanismWithRel],
        [evidence, evidence]
      );

      expect(resolution.occurrenceIds).toEqual(['SHARED_ID']);
      expect(resolution.unresolvedSourceIds).toEqual([]);
    });

    it('reports unresolved source IDs and fabricates nothing when evidence is absent', () => {
      const mechanism = withMechanismRelationshipIds(
        createMockMechanismCandidate('AUTHORITY', 'PATTERN_1'),
        ['REL:MISSING']
      );
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['MISSING_EXPR_EVIDENCE']
      );

      const resolution = resolveCandidateDomainEvidence([expression], [mechanism], []);

      expect(resolution.occurrenceIds).toEqual([]);
      expect(resolution.semanticIdentityKeys).toEqual([]);
      expect(resolution.rootIdentityKeys).toEqual([]);
      expect(resolution.supportingOccurrenceIds).toEqual([]);
      expect(resolution.challengingOccurrenceIds).toEqual([]);
      expect(resolution.unresolvedExpressionEvidenceIds).toEqual(['MISSING_EXPR_EVIDENCE']);
      expect(resolution.unresolvedMechanismRelationshipIds).toEqual(['REL:MISSING']);
      expect(resolution.unresolvedSourceIds).toEqual(['MISSING_EXPR_EVIDENCE', 'REL:MISSING']);
      expect(Object.isFrozen(resolution.unresolvedExpressionEvidenceIds)).toBe(true);
      expect(Object.isFrozen(resolution.unresolvedMechanismRelationshipIds)).toBe(true);
    });

    it('keeps mixed resolved/unresolved references separated', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['RESOLVED_SRC', 'UNRESOLVED_SRC']
      );
      const evidence = createDomainEvidence({ id: 'RESOLVED_SRC', sourceType: 'STRUCTURAL' });

      const resolution = resolveCandidateDomainEvidence([expression], [mechanism], [evidence]);

      expect(resolution.occurrenceIds).toEqual(['RESOLVED_SRC']);
      expect(resolution.unresolvedSourceIds).toEqual(['UNRESOLVED_SRC']);
    });

    it('never resolves through relatedEvidenceIds (upstream-only provenance)', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['PROVENANCE_SRC']
      );
      const relatedOnly = createDomainEvidence({
        id: 'UNRELATED_OCCURRENCE',
        sourceType: 'STRUCTURAL',
        relatedEvidenceIds: ['PROVENANCE_SRC']
      });

      const resolution = resolveCandidateDomainEvidence([expression], [mechanism], [relatedOnly]);

      expect(resolution.occurrenceIds).toEqual([]);
      expect(resolution.unresolvedSourceIds).toEqual(['PROVENANCE_SRC']);
    });

    it('surfaces unresolved source references as a diagnostic and keeps the candidate evidence-free', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['DOES_NOT_EXIST']
      );

      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression]),
        mechanisms: [mechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({ id: 'OTHER', sourceType: 'STRUCTURAL' })],
        natalPromiseDirection: 'SUPPORT'
      });

      expect(result.candidates).toHaveLength(1);
      expect(result.candidates[0].evidenceOccurrenceIds).toEqual([]);
      expect(result.candidates[0].domainEvidenceIds).toEqual([]);
      expect(result.diagnostics).toContain('PROFESSION_UNRESOLVED_EXPRESSION_EVIDENCE');
      expect(result.diagnostics).toContain('PROFESSION_ZERO_EVIDENCE_CANDIDATES');
      expect(result.stageCounts?.rankingEligibleCandidates).toBe(0);
      expect(result.ranking?.rankedCandidates).toEqual([]);
    });

    it('populates candidate evidence fields from resolved canonical evidence only', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['EVID1']
      );
      const supporting = createDomainEvidence({
        id: 'EVID1',
        sourceType: 'STRUCTURAL',
        polarity: 'SUPPORTING',
        identityKey: 'SEM_SUPPORT',
        rootEvidenceIds: ['ROOT_A']
      });
      const challenging = createDomainEvidence({
        id: 'EVID2',
        sourceType: 'STRUCTURAL',
        polarity: 'CHALLENGING',
        identityKey: 'SEM_CHALLENGE'
      });
      const expression2 = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['EVID2']
      );

      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression, expression2]),
        mechanisms: [mechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        careerD10CanonicalAnalysis: {
          availability: 'AVAILABLE',
          natalDirection: 'STRONG' as any,
          natalStrength: 'STRONG' as any,
          d10Effect: 'REINFORCES',
          d10Direction: 'SUPPORT',
          d10Strength: 'STRONG',
          qualifiedDirection: 'SUPPORT',
          qualifiedStrength: 'STRONG',
          natalPromisePreserved: true,
          relationship: 'REINFORCES',
          evidence: [],
          conflicts: [],
          expressionQualifications: [],
          rootEvidenceIds: [],
          statement: 'D10 analysis'
        },
        domainEvidence: [supporting, challenging],
        natalPromiseDirection: 'SUPPORT'
      });

      // Both expressions share the same expressionType/source set → deduplicated
      // into a single candidate by the expression layer; the profession engine sees
      // both satisfying expressions for the same rule.
      const authorityCandidates = result.candidates.filter(
        c => c.ruleId === 'RULE_PROFESSION_AUTHORITY'
      );
      expect(authorityCandidates.length).toBeGreaterThanOrEqual(1);
      const candidate = authorityCandidates[0];
      expect(candidate.evidenceOccurrenceIds).toEqual(['EVID1', 'EVID2']);
      expect(candidate.domainEvidenceIds).toEqual(['EVID1', 'EVID2']);
      expect(candidate.relatedEvidenceIds).toEqual(['EVID1', 'EVID2']);
      expect(candidate.semanticIdentityKeys).toEqual(['SEM_CHALLENGE', 'SEM_SUPPORT']);
      expect(candidate.rootIdentityKeys).toEqual(['ROOT_A']);
      expect(result.diagnostics ?? []).not.toContain('PROFESSION_ZERO_EVIDENCE_CANDIDATES');
      expect(result.diagnostics ?? []).not.toContain('PROFESSION_UNRESOLVED_EXPRESSION_EVIDENCE');
    });

    it('does not promote a CANDIDATE expression via evidence linkage', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['EVID1']
      );
      expect(expression.status).toBe('CANDIDATE');

      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression]),
        mechanisms: [mechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })],
        natalPromiseDirection: 'SUPPORT'
      });

      expect(result.candidates).toHaveLength(1);
      // Evidence linkage populates traceability fields only; it never qualifies
      // the candidate or the underlying CANDIDATE expression.
      expect(result.candidates[0].d10Status).toBe('NOT_PROVIDED');
      expect(result.candidates[0].evidenceOccurrenceIds).toEqual(['EVID1']);
    });

    it('derives NOT_AVAILABLE when the candidate carries no source IDs', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        []
      );

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })]
      );

      expect(resolution.evidenceResolution).toBe('NOT_AVAILABLE');
      expect(resolution.conflictingOccurrenceIds).toEqual([]);
    });

    it('derives UNRESOLVED when source IDs exist but none resolve', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['MISSING_EVIDENCE']
      );

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [createDomainEvidence({ id: 'OTHER', sourceType: 'STRUCTURAL' })]
      );

      expect(resolution.evidenceResolution).toBe('UNRESOLVED');
      expect(resolution.unresolvedSourceIds).toEqual(['MISSING_EVIDENCE']);
    });

    it('derives PARTIAL when only some source IDs resolve', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['HIT', 'MISS']
      );

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [createDomainEvidence({ id: 'HIT', sourceType: 'STRUCTURAL' })]
      );

      expect(resolution.evidenceResolution).toBe('PARTIAL');
      expect(resolution.occurrenceIds).toEqual(['HIT']);
      expect(resolution.unresolvedSourceIds).toEqual(['MISS']);
    });

    it('derives RESOLVED when every source ID resolves', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['HIT_A', 'HIT_B']
      );

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [
          createDomainEvidence({ id: 'HIT_A', sourceType: 'STRUCTURAL' }),
          createDomainEvidence({ id: 'HIT_B', sourceType: 'STRUCTURAL', identityKey: 'SEM_HIT_B' })
        ]
      );

      expect(resolution.evidenceResolution).toBe('RESOLVED');
      expect(resolution.unresolvedSourceIds).toEqual([]);
    });

    it.each([
      {
        name: 'RESOLVED expression / UNRESOLVED mechanism',
        expressionIds: ['EXPR_HIT'],
        mechanismIds: ['REL_MISS'],
        evidenceIds: ['EXPR_HIT'],
        expectedExpressionResolution: 'RESOLVED' as const,
        expectedMechanismResolution: 'UNRESOLVED' as const,
        expectedUnresolvedExpression: [] as readonly string[],
        expectedUnresolvedMechanism: ['REL_MISS'],
        expectedUnresolvedUnion: ['REL_MISS']
      },
      {
        name: 'PARTIAL expression / UNRESOLVED mechanism',
        expressionIds: ['EXPR_HIT', 'EXPR_MISS'],
        mechanismIds: ['REL_MISS'],
        evidenceIds: ['EXPR_HIT'],
        expectedExpressionResolution: 'PARTIAL' as const,
        expectedMechanismResolution: 'UNRESOLVED' as const,
        expectedUnresolvedExpression: ['EXPR_MISS'],
        expectedUnresolvedMechanism: ['REL_MISS'],
        expectedUnresolvedUnion: ['EXPR_MISS', 'REL_MISS']
      },
      {
        name: 'UNRESOLVED expression / RESOLVED mechanism',
        expressionIds: ['EXPR_MISS'],
        mechanismIds: ['REL_HIT'],
        evidenceIds: ['REL_HIT'],
        expectedExpressionResolution: 'UNRESOLVED' as const,
        expectedMechanismResolution: 'RESOLVED' as const,
        expectedUnresolvedExpression: ['EXPR_MISS'],
        expectedUnresolvedMechanism: [] as readonly string[],
        expectedUnresolvedUnion: ['EXPR_MISS']
      },
      {
        name: 'RESOLVED expression / RESOLVED mechanism',
        expressionIds: ['EXPR_HIT'],
        mechanismIds: ['REL_HIT'],
        evidenceIds: ['EXPR_HIT', 'REL_HIT'],
        expectedExpressionResolution: 'RESOLVED' as const,
        expectedMechanismResolution: 'RESOLVED' as const,
        expectedUnresolvedExpression: [] as readonly string[],
        expectedUnresolvedMechanism: [] as readonly string[],
        expectedUnresolvedUnion: [] as readonly string[]
      }
    ])('derives namespace-specific unresolved collections for $name', ({
      expressionIds,
      mechanismIds,
      evidenceIds,
      expectedExpressionResolution,
      expectedMechanismResolution,
      expectedUnresolvedExpression,
      expectedUnresolvedMechanism,
      expectedUnresolvedUnion
    }) => {
      const mechanism = withMechanismRelationshipIds(
        createMockMechanismCandidate('AUTHORITY', 'PATTERN_1'),
        mechanismIds
      );
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        expressionIds
      );

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        evidenceIds.map(id => createDomainEvidence({ id, sourceType: 'STRUCTURAL' }))
      );

      expect(resolution.evidenceResolution).toBe(expectedExpressionResolution);
      expect(resolution.mechanismProvenanceResolution).toBe(expectedMechanismResolution);
      expect(resolution.unresolvedExpressionEvidenceIds).toEqual(expectedUnresolvedExpression);
      expect(resolution.unresolvedMechanismRelationshipIds).toEqual(expectedUnresolvedMechanism);
      expect(resolution.unresolvedSourceIds).toEqual(expectedUnresolvedUnion);
    });

    it('keeps expression evidence RESOLVED when relationshipIds are unresolvable', () => {
      const mechanism = withMechanismRelationshipIds(
        createMockMechanismCandidate('AUTHORITY', 'PATTERN_1'),
        ['UNRESOLVED_RELATIONSHIP']
      );
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['HIT']
      );

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [createDomainEvidence({
          id: 'HIT',
          sourceType: 'STRUCTURAL',
          polarity: 'NEUTRAL'
        })]
      );

      expect(resolution.evidenceResolution).toBe('RESOLVED');
      expect(resolution.mechanismProvenanceResolution).toBe('UNRESOLVED');
      expect(resolution.occurrenceIds).toEqual(['HIT']);
      expect(resolution.unresolvedExpressionEvidenceIds).toEqual([]);
      expect(resolution.unresolvedMechanismRelationshipIds).toEqual(['UNRESOLVED_RELATIONSHIP']);
      expect(resolution.unresolvedSourceIds).toEqual(['UNRESOLVED_RELATIONSHIP']);
    });

    it('does not emit a directional claim for CANDIDATE expression evidence', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['CAREER_EXPRESSION_EVIDENCE:CANDIDATE']
      );
      expect(expression.status).toBe('CANDIDATE');

      const neutral = createDomainEvidence({
        id: 'CAREER_EXPRESSION_EVIDENCE:CANDIDATE',
        sourceType: 'PLANET',
        polarity: 'NEUTRAL'
      });
      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression]),
        mechanisms: [mechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [neutral],
        natalPromiseDirection: 'SUPPORT'
      });

      expect(result.candidates[0].evidenceResolution).toBe('RESOLVED');
      expect(result.candidates[0].evidenceOccurrenceIds).toContain(neutral.id);
      expect(result.candidates[0].evidenceOccurrenceIds).not.toHaveLength(0);
      expect(neutral.polarity).toBe('NEUTRAL');
      expect(neutral.polarity).not.toBe('SUPPORTING');
      expect(neutral.polarity).not.toBe('CHALLENGING');
    });

    it('keeps a candidate RESOLVED when only relationshipIds are unresolvable', () => {
      // Mechanism provenance is only resolved for candidates built from
      // mechanism-composite rules; expression-basis rules never consume
      // mechanism.provenance.relationshipIds (status stays NOT_AVAILABLE).
      const innovationMechanism = createMockMechanismCandidate('INNOVATION', 'PATTERN_1');
      const authorityMechanism = withMechanismRelationshipIds(
        createMockMechanismCandidate('AUTHORITY', 'PATTERN_1'),
        ['UNRESOLVED_RELATIONSHIP']
      );
      const expression = createMockQualifiedExpressionCandidate(
        'INNOVATION_WORK',
        'PATTERN_1',
        [innovationMechanism.candidateId, authorityMechanism.candidateId]
      );

      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression]),
        mechanisms: [innovationMechanism, authorityMechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({
          id: 'EVID1',
          sourceType: 'STRUCTURAL',
          polarity: 'NEUTRAL'
        })],
        natalPromiseDirection: 'SUPPORT'
      });

      const candidate = result.candidates.find(
        c => c.ruleId === 'RULE_PROFESSION_TECHNICAL_LEADERSHIP'
      );
      expect(candidate).toBeDefined();
      expect(candidate!.evidenceResolution).toBe('RESOLVED');
      expect(candidate!.evidenceResolution).not.toBe('PARTIAL');
      expect(candidate!.mechanismProvenanceResolution).toBe('UNRESOLVED');
      expect(candidate!.unresolvedExpressionEvidenceIds).toEqual([]);
      expect(candidate!.unresolvedMechanismRelationshipIds).toEqual(['UNRESOLVED_RELATIONSHIP']);
      expect(result.diagnostics).toContain('PROFESSION_UNRESOLVED_MECHANISM_PROVENANCE');
      expect(result.diagnostics).not.toContain('PROFESSION_UNRESOLVED_EXPRESSION_EVIDENCE');
      expect(result.diagnostics).not.toContain('PROFESSION_ZERO_EVIDENCE_CANDIDATES');
    });

    it('collapses identical duplicate occurrence IDs', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['DUP_ID']
      );
      const duplicateA = createDomainEvidence({
        id: 'DUP_ID',
        sourceType: 'STRUCTURAL',
        polarity: 'SUPPORTING',
        identityKey: 'SEM_DUP',
        rootEvidenceIds: ['ROOT_DUP']
      });
      const duplicateB = createDomainEvidence({
        id: 'DUP_ID',
        sourceType: 'STRUCTURAL',
        polarity: 'SUPPORTING',
        identityKey: 'SEM_DUP',
        rootEvidenceIds: ['ROOT_DUP']
      });

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [duplicateA, duplicateB]
      );

      expect(resolution.occurrenceIds).toEqual(['DUP_ID']);
      expect(resolution.unresolvedExpressionEvidenceIds).toEqual([]);
      expect(resolution.unresolvedMechanismRelationshipIds).toEqual([]);
      expect(resolution.conflictingOccurrenceIds).toEqual([]);
      expect(resolution.evidenceResolution).toBe('RESOLVED');
    });

    it('excludes conflicting duplicate occurrence IDs from resolution and reports them', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['DUP_ID']
      );
      const supportingDuplicate = createDomainEvidence({
        id: 'DUP_ID',
        sourceType: 'STRUCTURAL',
        polarity: 'SUPPORTING',
        identityKey: 'SEM_DUP'
      });
      const challengingDuplicate = createDomainEvidence({
        id: 'DUP_ID',
        sourceType: 'STRUCTURAL',
        polarity: 'CHALLENGING',
        identityKey: 'SEM_DUP'
      });

      const resolution = resolveCandidateDomainEvidence(
        [expression],
        [mechanism],
        [supportingDuplicate, challengingDuplicate]
      );

      expect(resolution.occurrenceIds).toEqual([]);
      expect(resolution.unresolvedExpressionEvidenceIds).toEqual(['DUP_ID']);
      expect(resolution.unresolvedMechanismRelationshipIds).toEqual([]);
      expect(resolution.unresolvedSourceIds).toEqual(['DUP_ID']);
      expect(resolution.conflictingOccurrenceIds).toEqual(['DUP_ID']);
      expect(resolution.evidenceResolution).toBe('UNRESOLVED');
    });

    it('emits PROFESSION_CONFLICTING_EVIDENCE_OCCURRENCES and keeps the candidate out of ranking', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['DUP_ID']
      );
      const supportingDuplicate = createDomainEvidence({
        id: 'DUP_ID',
        sourceType: 'STRUCTURAL',
        polarity: 'SUPPORTING'
      });
      const conflictingDuplicate = createDomainEvidence({
        id: 'DUP_ID',
        sourceType: 'STRUCTURAL',
        polarity: 'CHALLENGING',
        identityKey: 'SEM_OTHER'
      });

      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression]),
        mechanisms: [mechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [supportingDuplicate, conflictingDuplicate],
        natalPromiseDirection: 'SUPPORT'
      });

      expect(result.candidates).toHaveLength(1);
      expect(result.candidates[0].evidenceResolution).toBe('UNRESOLVED');
      expect(result.candidates[0].evidenceOccurrenceIds).toEqual([]);
      expect(result.diagnostics).toContain('PROFESSION_CONFLICTING_EVIDENCE_OCCURRENCES');
      expect(result.diagnostics).toContain('PROFESSION_UNRESOLVED_EXPRESSION_EVIDENCE');
      expect(result.diagnostics).not.toContain('PROFESSION_UNRESOLVED_MECHANISM_PROVENANCE');
      expect(result.stageCounts?.rankingEligibleCandidates).toBe(0);
      expect(result.ranking?.rankedCandidates).toEqual([]);
    });

    it('fails closed: PARTIAL evidence resolution does not enter B04 ranking', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['HIT', 'MISS']
      );

      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression]),
        mechanisms: [mechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({ id: 'HIT', sourceType: 'STRUCTURAL' })],
        natalPromiseDirection: 'SUPPORT'
      });

      expect(result.candidates).toHaveLength(1);
      expect(result.candidates[0].evidenceResolution).toBe('PARTIAL');
      expect(result.candidates[0].evidenceOccurrenceIds).toEqual(['HIT']);
      expect(result.stageCounts?.rankingEligibleCandidates).toBe(0);
      expect(result.ranking?.rankedCandidates).toEqual([]);
    });

    it('admits RESOLVED candidates into B04 ranking', () => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = withExpressionEvidenceIds(
        createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]),
        ['HIT']
      );

      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression]),
        mechanisms: [mechanism],
        career10HFoundation: createMock10HFoundation(),
        career10LFoundation: createMock10LFoundation(),
        domainEvidence: [createDomainEvidence({ id: 'HIT', sourceType: 'STRUCTURAL' })],
        natalPromiseDirection: 'SUPPORT'
      });

      expect(result.candidates[0].evidenceResolution).toBe('RESOLVED');
      expect(result.stageCounts?.rankingEligibleCandidates).toBe(1);
      expect(result.ranking?.rankedCandidates).toHaveLength(1);
    });
  });
});

describe('B04 producer-side ranking eligibility invariant (CAREER-INSIGHTS-REDESIGN §3.2)', () => {
  function expressionWithEvidenceIds(
    expression: CareerExpressionCandidate,
    evidenceIds: readonly string[]
  ): CareerExpressionCandidate {
    return {
      ...expression,
      provenance: { ...expression.provenance, evidenceIds: [...evidenceIds] }
    };
  }

  function linkedExpression(
    expressionType: string,
    patternId: string,
    mechanism: CareerMechanismCandidate,
    evidenceIds: readonly string[]
  ): CareerExpressionCandidate {
    return expressionWithEvidenceIds(
      createMockExpressionCandidate(expressionType, patternId, [mechanism.candidateId]),
      evidenceIds
    );
  }

  it('represents only gate-passing candidates, each in exactly one ranked group', () => {
    // Eligible: PATTERN_1/3/4 share LEADERSHIP/EXECUTIVE_MANAGEMENT (one ranked
    // group via supportingCandidateIds), PATTERN_2 maps to EDUCATION.
    const mechanism1 = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
    const mechanism2 = createMockMechanismCandidate('TEACHING', 'PATTERN_2');
    const mechanism3 = createMockMechanismCandidate('AUTHORITY', 'PATTERN_3');
    const mechanism4 = createMockMechanismCandidate('AUTHORITY', 'PATTERN_4');
    const mechanism5 = createMockMechanismCandidate('RESEARCH', 'PATTERN_5');
    const mechanism6 = createMockMechanismCandidate('SERVICE_EMPLOYMENT', 'PATTERN_6');

    // Fails the gate on linkageCoverage: one source mechanism is unresolved.
    const partialLinkageExpression = expressionWithEvidenceIds(
      createMockExpressionCandidate('RESEARCH_WORK', 'PATTERN_5', [mechanism5.candidateId, 'GHOST_MECHANISM']),
      ['E5']
    );

    const expressions = createMockExpressionAnalysisResult([
      linkedExpression('AUTHORITY_EXPRESSION', 'PATTERN_1', mechanism1, ['E1']),
      linkedExpression('TEACHING_EXPRESSION', 'PATTERN_2', mechanism2, ['E2']),
      linkedExpression('AUTHORITY_EXPRESSION', 'PATTERN_3', mechanism3, ['E3']),
      linkedExpression('AUTHORITY_EXPRESSION', 'PATTERN_4', mechanism4, ['E4']),
      partialLinkageExpression,
      // Fails the gate on evidenceResolution: one provenance evidence id misses.
      linkedExpression('FINANCIAL_WORK', 'PATTERN_6', mechanism6, ['E6', 'MISS'])
    ]);

    const result = buildCareerProfessionAnalysis({
      expressions,
      mechanisms: [mechanism1, mechanism2, mechanism3, mechanism4, mechanism5, mechanism6],
      career10HFoundation: createMock10HFoundation(),
      career10LFoundation: createMock10LFoundation(),
      domainEvidence: ['E1', 'E2', 'E3', 'E4', 'E5', 'E6'].map(id =>
        createDomainEvidence({ id, sourceType: 'STRUCTURAL' })
      ),
      natalPromiseDirection: 'SUPPORT'
    });

    const byCandidateId = new Map(result.candidates.map(candidate => [candidate.candidateId, candidate]));
    const passesGate = (candidate: CareerProfessionCandidate) =>
      candidate.linkageCoverage === 'FULL' && candidate.evidenceResolution === 'RESOLVED';
    const eligible = result.candidates.filter(passesGate);
    const ineligible = result.candidates.filter(candidate => !passesGate(candidate));

    // Sanity: the fixture exercises both gate halves and the shared-family group.
    expect(eligible).toHaveLength(4);
    expect(ineligible).toHaveLength(2);
    expect(ineligible.some(candidate => candidate.linkageCoverage === 'PARTIAL')).toBe(true);
    expect(ineligible.some(candidate => candidate.evidenceResolution === 'PARTIAL')).toBe(true);
    expect(result.stageCounts?.rankingEligibleCandidates).toBe(4);
    expect(result.stageCounts?.promotedCandidates).toBe(4);
    expect(result.stageCounts?.rankedUniqueFamilies).toBe(2);

    const ranked = result.ranking?.rankedCandidates ?? [];
    expect(ranked).toHaveLength(2);
    const leadershipGroup = ranked.find(entry => entry.domain === 'LEADERSHIP');
    const educationGroup = ranked.find(entry => entry.domain === 'EDUCATION');
    expect(leadershipGroup?.supportingCandidateIds).toHaveLength(3);
    expect(educationGroup?.supportingCandidateIds).toHaveLength(1);

    // Every represented candidate passed the eligibility gate.
    for (const entry of ranked) {
      for (const memberId of entry.supportingCandidateIds) {
        const member = byCandidateId.get(memberId);
        expect(member, `ranked member ${memberId} must be a produced candidate`).toBeDefined();
        expect(passesGate(member!), `ranked member ${memberId} must pass the B04 eligibility gate`).toBe(true);
      }
      expect(byCandidateId.has(entry.candidateId)).toBe(false);
    }

    // Every eligible candidate appears in exactly one ranked group; no
    // eligible candidate is omitted and none appears in two groups.
    const representedIds = ranked.flatMap(entry => [...entry.supportingCandidateIds]);
    expect([...representedIds].sort()).toEqual(eligible.map(candidate => candidate.candidateId).sort());
    expect(new Set(representedIds).size).toBe(representedIds.length);

    // A candidate failing the gate never appears in rankedCandidates.
    const ineligibleIds = new Set(ineligible.map(candidate => candidate.candidateId));
    for (const entry of ranked) {
      expect(ineligibleIds.has(entry.candidateId)).toBe(false);
      for (const memberId of entry.supportingCandidateIds) {
        expect(ineligibleIds.has(memberId)).toBe(false);
      }
    }
  });
});

// Helper function to create mock expression analysis result
function createMockExpressionAnalysisResult(
  expressions: CareerExpressionCandidate[]
): CareerExpressionAnalysisResult {
  const provenance: CareerExpressionProvenance = {
    mechanismIds: expressions.flatMap(e => e.sourceMechanismIds),
    houseIds: Object.freeze([]),
    patternIds: expressions.flatMap(e => e.provenance.patternIds),
    relationshipIds: expressions.flatMap(e => e.provenance.relationshipIds),
    evidenceIds: expressions.flatMap(e => e.provenance.evidenceIds),
    sourceStages: ['PATTERN']
  };

  return {
    expressions,
    status: expressions.length > 0 ? 'COMPLETE' : 'INSUFFICIENT_DATA',
    sourceMechanismIds: expressions.flatMap(e => e.sourceMechanismIds),
    missingInputs: [],
    unmappedMechanismTypes: [],
    provenance
  };
}

// Helper function to create mock expression candidate with proper source linkage
function createMockExpressionCandidate(
  expressionType: string,
  patternId: string,
  sourceMechanismIds: string[]
): CareerExpressionCandidate {
  const expressionId = `EXPR:${expressionType}:${sourceMechanismIds.join(',')}`;

  const provenance: CareerExpressionProvenance = {
    mechanismIds: sourceMechanismIds,
    houseIds: Object.freeze([]),
    patternIds: [patternId],
    relationshipIds: [],
    evidenceIds: ['EVID1'],
    sourceStages: ['PATTERN']
  };

  return {
    expressionId,
    expressionType: expressionType as any,
    sourceMechanismIds,
    mechanismTypes: ['AUTHORITY' as CareerMechanismType], // Default to AUTHORITY for mocks
    status: 'CANDIDATE',
    pathway: 'PATTERN' as any,
    evidence: [],
    provenance
  };
}

function createMockQualifiedExpressionCandidate(
  expressionType: string,
  patternId: string,
  sourceMechanismIds: string[]
): CareerExpressionCandidate & {
  readonly qualificationStatus: 'QUALIFIED';
  readonly qualification: QualifiedExpression;
} {
  const expression = createMockExpressionCandidate(expressionType, patternId, sourceMechanismIds);
  const ruleIds = ['RULE_EXPRESSION_TEST'];

  return {
    ...expression,
    qualificationStatus: 'QUALIFIED',
    qualification: {
      qualificationStatus: 'QUALIFIED',
      ruleIds,
      provenance: {
        candidateId: expression.expressionId,
        mechanismId: sourceMechanismIds[0] ?? 'TEST_MECHANISM',
        sourceMechanismIds,
        ruleIds,
        sourceEvidenceIds: ['EVID1'],
        participantIds: []
      }
    }
  };
}

// Helper function to create linked expression-mechanism pair for testing
function createLinkedExpressionAndMechanism(
  expressionType: string,
  mechanismType: string,
  patternId: string
): { expression: CareerExpressionCandidate; mechanism: CareerMechanismCandidate } {
  const mechanism = createMockMechanismCandidate(mechanismType, patternId);
  const expression = createMockExpressionCandidate(expressionType, patternId, [mechanism.candidateId]);
  return { expression, mechanism };
}

// Helper function to create mock mechanism candidate
function createMockMechanismCandidate(
  mechanismType: string,
  patternId: string,
  uniqueId?: string
): CareerMechanismCandidate {
  const candidateId = uniqueId
    ? `CAREER_MECHANISM_CANDIDATE:${patternId}:${mechanismType}:${uniqueId}`
    : `CAREER_MECHANISM_CANDIDATE:${patternId}:${mechanismType}`;

  const evidence: CareerMechanismEvidence[] = [
    {
      evidenceId: `EVIDENCE_1:${patternId}:${uniqueId || 'default'}`,
      mechanismType: mechanismType as CareerMechanismType,
      source: 'PATTERN',
      role: 'ESTABLISHING',
      participantIds: [],
      relationshipIds: [],
      patternId,
      explanation: 'Mock evidence'
    }
  ];

  const provenance: CareerMechanismProvenance = {
    patternIds: [patternId],
    relationshipIds: [],
    participantIds: [],
    evidenceIds: evidence.map(e => e.evidenceId),
    sourceStages: ['PATTERN']
  };

  return {
    candidateId,
    patternId,
    mechanismType: mechanismType as CareerMechanismType,
    pathway: 'PATTERN' as CareerMechanismPathway,
    evidence,
    provenance,
    explanation: 'Mock mechanism candidate'
  };
}

// Helper function to create minimal typed 10H foundation fixture
function createMock10HFoundation(): Career10HFoundation {
  return {
    lagnaContext: {
      referencePoint: 'LAGNA',
      referenceHouseNumber: 10,
      referenceHouseSign: 'CAPRICORN' as any,
      lagnaRelativeHouseNumber: 10,
      house10Lord: 'SATURN' as any,
      lordHouse: 10,
      occupants: [],
      aspectsOn10H: [],
      aspectDataStatus: 'AVAILABLE',
      provenance: {
        houseLordshipEvidenceId: 'HOUSE_LORDSHIP_EVIDENCE_1',
        sourceHouseIndex: 10,
        drishtiSource: {
          reportPresent: true,
          aspectCount: 0
        },
        drishtiAspectIds: []
      }
    },
    moonContext: null
  };
}

// Helper function to create minimal typed 10L foundation fixture
function createMock10LFoundation(): Career10LFoundation {
  return {
    lagnaContext: {
      referencePoint: 'LAGNA',
      house10Lord: 'SATURN' as any,
      lordHouse: 10,
      condition: {
        status: 'AVAILABLE',
        dignity: 'OWN_SIGN' as any,
        motion: 'DIRECT' as any,
        combustion: 'NOT_COMBUST' as any,
        sign: 'CAPRICORN' as any,
        house: 10,
        sourceRuleIds: ['PLANET_ANALYSIS_RULE_1']
      },
      relationships: [],
      relationshipDataStatus: 'UNAVAILABLE',
      provenance: {
        house10ContextRef: 'LAGNA',
        conditionSourceIds: ['PLANET_ANALYSIS_RULE_1'],
        relationshipIds: []
      }
    },
    moonContext: null
  };
}

describe('B04 profession ranking integration and D1/D10 boundaries', () => {
  it('uses a resolved C8-to-C10 source-mechanism bridge to qualify only the matching D1 candidate', () => {
    const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
    const expressions = createMockExpressionAnalysisResult([
      createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId])
    ]);
    const d10Evidence = {
      identityKey: 'identity:d10:authority',
      id: 'occurrence:d10:authority',
      role: 'QUALIFICATION',
      direction: 'SUPPORT',
      d10Effect: 'QUALIFIES',
      d10Strength: 'STRONG',
      weight: 3,
      statement: 'D10 reinforces the linked leadership expression.',
      sourceIds: ['source:d10:authority'],
      provenance: {
        source: 'C10_D10',
        ruleIds: ['RULE_D10_AUTHORITY'],
        sourceIds: ['source:d10:authority'],
        natalRootIds: ['identity:d1:career:authority']
      },
      evidenceKind: 'OCCURRENCE'
    };
    const d10 = {
      availability: 'AVAILABLE',
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      d10Effect: 'REINFORCES',
      d10Direction: 'SUPPORT',
      d10Strength: 'STRONG',
      qualifiedDirection: 'SUPPORT',
      qualifiedStrength: 'STRONG',
      natalPromisePreserved: true,
      relationship: 'QUALIFIES',
      evidence: [d10Evidence],
      conflicts: [],
      expressionQualifications: [{
        expressionId: 'legacy-expression:authority',
        expression: {
          mode: 'AUTHORITY',
          direction: 'SUPPORTED',
          strength: 'STRONG',
          evidence: [],
          supportingEvidenceIds: [],
          statement: 'Leadership expression',
          conditional: false,
          sourceMechanismCandidateIds: [mechanism.candidateId]
        },
        qualified: true,
        effect: 'QUALIFIES',
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: [d10Evidence],
        mappingStatus: 'RESOLVED',
        mappingGranularity: 'MODE',
        statement: 'D10 qualifies the existing expression.'
      }],
      rootEvidenceIds: ['identity:d1:career:authority'],
      statement: 'D10 analysis'
    } as unknown as CareerD10CanonicalAnalysis;

    const result = buildCareerProfessionAnalysis({
      expressions,
      mechanisms: [mechanism],
      career10HFoundation: createMock10HFoundation(),
      career10LFoundation: createMock10LFoundation(),
      careerD10CanonicalAnalysis: d10,
      domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })],
      natalPromiseDirection: 'SUPPORT'
    });

    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0].d10Status).toBe('QUALIFIED');
    expect(result.stageCounts).toMatchObject({ d10ProcessedCandidates: 1, retainedCandidates: 1, d10QualifiedCandidates: 1 });
    expect(result.candidates[0].d10Qualification?.evidenceOccurrenceIds).toEqual(['occurrence:d10:authority']);
    expect(result.candidates[0].d10Qualification?.rootIdentityKeys).toEqual(['identity:d1:career:authority']);
    expect(result.ranking!.rankedCandidates).toHaveLength(1);
    expect(result.ranking!.rankedCandidates[0].d10Status).toBe('QUALIFIED');
    expect(result.ranking!.rankedCandidates[0].d10EvidenceOccurrenceIds).toEqual(['occurrence:d10:authority']);
  });

  it('does not publish a profession ranking when C11 reports no D1 promise', () => {
    const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
    const expressions = createMockExpressionAnalysisResult([
      createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId])
    ]);

    const result = buildCareerProfessionAnalysis({
      expressions,
      mechanisms: [mechanism],
      career10HFoundation: createMock10HFoundation(),
      career10LFoundation: createMock10LFoundation(),
      domainEvidence: [],
      natalPromiseDirection: 'CHALLENGE'
    });

    expect(result.candidates).toHaveLength(1);
    expect(result.ranking!.status).toBe('UNAVAILABLE');
    expect(result.ranking!.rankedCandidates).toEqual([]);
    expect(result.ranking!.diagnostics).toContain('D1_NATAL_PROMISE_NOT_ESTABLISHED');
  });
});

describe('CAREER-FIX-04 withholding sector overreach and reconciling counts', () => {
  it.each([
    ['SERVICE_WORK', 'SERVICE_EMPLOYMENT'],
    ['CRISIS_MANAGEMENT_WORK', 'CRISIS_MANAGEMENT'],
    ['ISOLATED_WORK_EXPRESSION', 'ISOLATED_ENVIRONMENT'],
    ['INSTITUTIONAL_WORK_EXPRESSION', 'INSTITUTIONAL_WORK']
  ] as const)('preserves %s as an unmapped expression rather than a public-sector family', (type, mechanismType) => {
    const mechanism = createMockMechanismCandidate(mechanismType, 'PATTERN_1');
    const expression = createMockExpressionCandidate(type, 'PATTERN_1', [mechanism.candidateId]);
    const analysis = createMockExpressionAnalysisResult([expression]);
    const result = buildCareerProfessionAnalysis({
      expressions: analysis, mechanisms: [mechanism], natalPromiseDirection: 'SUPPORT',
      domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })]
    });
    expect(result.candidates).toEqual([]);
    expect(result.unresolvedExpressionTypes).toContain(type);
    expect(result.diagnostics).toContain('PROFESSION_SECTOR_MAPPING_WITHHELD');
    expect(result.stageCounts?.examinedExpressions).toBe(1);
    expect(result.stageCounts?.generatedCandidates).toBe(0);
    expect(analysis.expressions).toEqual([expression]);
  });

  it.each(['SUPPORT', 'CONDITIONAL', 'MIXED', 'UNAVAILABLE'] as const)(
    'distinguishes D10 retention, candidate eligibility and global promotion for %s', natalPromiseDirection => {
      const mechanism = createMockMechanismCandidate('AUTHORITY', 'PATTERN_1');
      const expression = createMockExpressionCandidate('AUTHORITY_EXPRESSION', 'PATTERN_1', [mechanism.candidateId]);
      const result = buildCareerProfessionAnalysis({
        expressions: createMockExpressionAnalysisResult([expression]), mechanisms: [mechanism],
        domainEvidence: [createDomainEvidence({ id: 'EVID1', sourceType: 'STRUCTURAL' })],
        natalPromiseDirection
      });
      const promoted = natalPromiseDirection === 'SUPPORT' || natalPromiseDirection === 'CONDITIONAL';
      expect(result.stageCounts).toMatchObject({
        generatedCandidates: 1, d10ProcessedCandidates: 1, retainedCandidates: 1,
        d10QualifiedCandidates: 0, rankingEligibleCandidates: 1,
        promotedCandidates: promoted ? 1 : 0, rankedUniqueFamilies: promoted ? 1 : 0
      });
      expect(result.candidates[0].d10Status).toBe('NOT_PROVIDED');
      expect(result.candidates[0].rankingAssessment).toMatchObject({ eligible: true, promoted });
      if (natalPromiseDirection === 'MIXED') {
        expect(result.candidates[0].rankingAssessment?.reasons).toContain('D1_NATAL_PROMISE_MIXED_CONTESTED');
      }
    }
  );
});
