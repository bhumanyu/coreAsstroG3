import { describe, it, expect } from 'vitest';
import type { DomainInterpretation } from '../../domain/interpretation';
import { createDomainEvidence } from '../../domain/interpretation/DomainEvidence';
import type {
  CareerFinalSynthesisResult,
  CareerFinalStatus,
  CareerFinalDirection,
  CareerFinalStrength,
  CareerFinalConfidence,
  CareerFinalTimingStatus,
  CareerConfidenceLayerCoverage
} from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type {
  CareerProfessionAnalysis,
  CareerProfessionCandidate,
  CareerProfessionEvidence,
  CareerProfessionD10Status,
  CareerProfessionDomain,
  CareerProfessionFamily,
  CareerProfessionBasis
} from '../../domain/career/careerProfession/careerProfessionTypes';
import type { CareerExpressionType } from '../../domain/career/careerExpression/careerExpressionTypes';
import type {
  CareerD10QualificationEffect,
  CareerDashaActivationEffect
} from '../../domain/career';
import {
  projectCanonicalCareerC11,
  projectCareerProfessionAnalysis,
  isCareerFinalSynthesisResult
} from './careerIntelligenceProjection';

describe('careerIntelligenceProjection', () => {
  describe('isCareerFinalSynthesisResult', () => {
    it('should return true for valid canonical C11 result', () => {
      const validC11: CareerFinalSynthesisResult = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'SUPPORT' as CareerFinalDirection,
        d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerFinalDirection,
        timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
        transitDirection: 'SUPPORT' as CareerFinalDirection,
        currentPressure: 'LOW',
        expressions: [
          {
            mode: 'LEADERSHIP',
            direction: 'SUPPORT' as CareerFinalDirection,
            strength: 'STRONG' as CareerFinalStrength,
            qualified: true,
            evidenceIds: []
          }
        ],
        strongestExpressions: ['LEADERSHIP'],
        challengedExpressions: [],
        conflicts: [
          {
            source: 'NATAL',
            direction: 'CHALLENGE',
            severity: 'MODERATE',
            evidenceIds: [],
            statement: 'Conflict between natal and D10'
          }
        ],
        evidenceIds: ['ev1', 'ev2'],
        sourceIds: ['src1'],
        ruleIds: ['rule1'],
        evidenceTrace: {
          evidenceIds: ['ev1', 'ev2'],
          sourceIds: ['src1'],
          ruleIds: ['rule1']
        },
        statement: 'Test statement',
        contradictoryDashaEvidence: []
      };

      expect(isCareerFinalSynthesisResult(validC11)).toBe(true);
    });

    it('should return false for missing reasoningVersion', () => {
      const invalid = { domain: 'CAREER' } as any;
      expect(isCareerFinalSynthesisResult(invalid)).toBe(false);
    });

    it('should return false for wrong reasoningVersion', () => {
      const invalid = { reasoningVersion: 'C10', domain: 'CAREER' } as any;
      expect(isCareerFinalSynthesisResult(invalid)).toBe(false);
    });

    it('should return false for null or undefined', () => {
      expect(isCareerFinalSynthesisResult(null)).toBe(false);
      expect(isCareerFinalSynthesisResult(undefined)).toBe(false);
    });

    it('should return false for missing required fields', () => {
      const partial = {
        reasoningVersion: 'C11',
        domain: 'CAREER'
        // Missing finalStatus, finalDirection, etc.
      } as unknown as DomainInterpretation;
      expect(isCareerFinalSynthesisResult(partial)).toBe(false);
    });

    it('should return false for malformed expressions array (null element)', () => {
      const malformed = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'SUPPORT' as CareerFinalDirection,
        d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerFinalDirection,
        timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
        transitDirection: 'SUPPORT' as CareerFinalDirection,
        currentPressure: 'LOW',
        expressions: [null], // Malformed: null element
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        evidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Test statement'
      } as any;
      expect(isCareerFinalSynthesisResult(malformed)).toBe(false);
    });

    it('should return false for malformed expressions element (missing mode)', () => {
      const malformed = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'SUPPORT' as CareerFinalDirection,
        d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerFinalDirection,
        timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
        transitDirection: 'SUPPORT' as CareerFinalDirection,
        currentPressure: 'LOW',
        expressions: [{ direction: 'SUPPORT', strength: 'STRONG' }], // Missing mode
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        evidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Test statement'
      } as any;
      expect(isCareerFinalSynthesisResult(malformed)).toBe(false);
    });

    it('should return false for malformed conflicts element (missing source)', () => {
      const malformed = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'SUPPORT' as CareerFinalDirection,
        d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerFinalDirection,
        timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
        transitDirection: 'SUPPORT' as CareerFinalDirection,
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [{ direction: 'CHALLENGE', severity: 'MODERATE', statement: 'Test' }], // Missing source
        evidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Test statement'
      } as any;
      expect(isCareerFinalSynthesisResult(malformed)).toBe(false);
    });

    it('should return false for null or missing evidenceTrace', () => {
      const malformed = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'SUPPORT' as CareerFinalDirection,
        d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerFinalDirection,
        timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
        transitDirection: 'SUPPORT' as CareerFinalDirection,
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        evidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: null, // Malformed: null instead of object
        statement: 'Test statement'
      } as any;
      expect(isCareerFinalSynthesisResult(malformed)).toBe(false);
    });

    it('should return false for malformed evidenceTrace (missing evidenceIds array)', () => {
      const malformed = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'SUPPORT' as CareerFinalDirection,
        d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerFinalDirection,
        timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
        transitDirection: 'SUPPORT' as CareerFinalDirection,
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        evidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          sourceIds: [],
          ruleIds: []
          // Missing evidenceIds array
        },
        statement: 'Test statement'
      } as any;
      expect(isCareerFinalSynthesisResult(malformed)).toBe(false);
    });

    it('should return false for non-string element in strongestExpressions', () => {
      const malformed = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'SUPPORT' as CareerFinalDirection,
        d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerFinalDirection,
        timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
        transitDirection: 'SUPPORT' as CareerFinalDirection,
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: ['LEADERSHIP', 123], // Non-string element
        challengedExpressions: [],
        conflicts: [],
        evidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Test statement'
      } as any;
      expect(isCareerFinalSynthesisResult(malformed)).toBe(false);
    });

    it('should return false for non-string element in evidenceTrace.evidenceIds', () => {
      const malformed = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'SUPPORT' as CareerFinalDirection,
        d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
        dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
        dashaDirection: 'SUPPORT' as CareerFinalDirection,
        timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
        transitDirection: 'SUPPORT' as CareerFinalDirection,
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        evidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['ev1', null], // Non-string element
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Test statement'
      } as any;
      expect(isCareerFinalSynthesisResult(malformed)).toBe(false);
    });
  });

  describe('projectCanonicalCareerC11', () => {
    it('CAR-014: does not upgrade unavailable D1, partial C9, unassessed sustainability, or unavailable ranking', () => {
      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {
          canonicalCareerFinalSynthesis: {
            reasoningVersion: 'C11',
            domain: 'CAREER',
            finalStatus: 'INSUFFICIENT_DATA' as CareerFinalStatus,
            finalDirection: 'UNAVAILABLE' as CareerFinalDirection,
            finalStrength: 'UNDETERMINED' as CareerFinalStrength,
            confidence: 'LOW' as CareerFinalConfidence,
            confidenceCoverage: {
              status: 'PARTIAL',
              quality: 'LOW',
              layers: [],
              missingRequiredLayers: ['NATAL'],
              missingSupportingLayers: ['DASHA'],
              missingOptionalLayers: [],
              provenance: 'PARTIAL'
            },
            confidenceReasons: [],
            natalDirection: 'UNAVAILABLE' as CareerFinalDirection,
            natalStrength: 'UNDETERMINED' as CareerFinalStrength,
            expressionStatus: 'UNAVAILABLE' as CareerFinalDirection,
            d10Direction: 'SUPPORT' as CareerFinalDirection,
            d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
            dashaEffect: 'INSUFFICIENT_DATA' as CareerDashaActivationEffect,
            dashaDirection: 'UNAVAILABLE' as CareerFinalDirection,
            timingStatus: 'UNKNOWN' as CareerFinalTimingStatus,
            transitDirection: 'UNAVAILABLE' as CareerFinalDirection,
            currentPressure: 'NONE',
            expressions: [],
            strongestExpressions: [],
            challengedExpressions: [],
            conflicts: [],
            evidenceIds: [],
            sourceIds: [],
            ruleIds: [],
            evidenceTrace: { evidenceIds: [], sourceIds: [], ruleIds: [] },
            statement: 'Natal promise is unavailable; D10 provides no independent promise.'
          },
          canonicalDashaAnalysis: {
            overallEffect: 'INSUFFICIENT_DATA',
            overallDirection: 'UNAVAILABLE',
            hierarchy: { conditionAssessment: 'PARTIAL' }
          },
          careerAnalyticalAxes: {
            sustainability: {
              status: 'UNAVAILABLE',
              result: { assessment: 'NOT_ASSESSED' }
            }
          },
          internalArtifacts: {
            canonicalD10Analysis: {
              expressionQualifications: [{
                expressionId: 'LEADERSHIP:expr-1',
                expression: { mode: 'LEADERSHIP' },
                dimensionCoverage: {
                  resolvedIndicatorCount: 1,
                  configuredIndicatorCount: 6
                }
              }, {
                expressionId: 'AUTHORITY:expr-2',
                expression: { mode: 'AUTHORITY' },
                dimensionCoverage: {
                  resolvedIndicatorCount: 7,
                  configuredIndicatorCount: 6
                }
              }]
            }
          }
        }
      } as unknown as DomainInterpretation;

      const projected = projectCanonicalCareerC11(interpretation);
      expect(projected?.d10DimensionCoverage).toEqual([{
        expressionId: 'LEADERSHIP:expr-1',
        mode: 'LEADERSHIP',
        resolvedIndicatorCount: 1,
        configuredIndicatorCount: 6
      }]);
      const profession = projectCareerProfessionAnalysis({
        candidates: [],
        ranking: {
          policyVersion: 'B04-PROFESSION-RANKING-v1',
          status: 'UNAVAILABLE',
          rankedCandidates: [],
          diagnostics: ['D1_NATAL_PROMISE_NOT_ESTABLISHED']
        },
        status: 'PARTIAL',
        diagnostics: [],
        stageCounts: {
          inputExpressions: 0,
          matchedRules: 0,
          generatedCandidates: 0,
          d10QualifiedCandidates: 0,
          d10RemovedCandidates: 0,
          rankingEligibleCandidates: 0,
          rankedCandidates: 0
        },
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      });

      expect(projected?.d10Direction).toBe('SUPPORT');
      expect(projected?.natalDirection).toBe('UNAVAILABLE');
      expect(projected?.natalStrength).toBe('UNDETERMINED');
      expect(projected?.finalDirection).toBe('UNAVAILABLE');
      expect(projected?.finalStatus).toBe('INSUFFICIENT_DATA');
      expect(projected?.dashaEffect).toBe('INSUFFICIENT_DATA');
      expect(projected?.confidence).toBe('LOW');
      expect(projected?.statement).toContain('no independent promise');
      expect('sustainability' in (projected ?? {})).toBe(false);
      expect(profession.status).toBe('PARTIAL');
      expect(profession.candidates).toEqual([]);
      expect('rankedCandidates' in profession).toBe(false);
    });

    it('CAR-011: canonical C11 wins identityKey collisions without importing occurrence evidence', () => {
      const firstEvidence = createDomainEvidence({
        id: 'occurrence-support',
        identityKey: 'shared-semantic-identity',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Occurrence-specific supporting evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 90
      });
      const secondEvidence = createDomainEvidence({
        id: 'occurrence-challenge',
        identityKey: 'shared-semantic-identity',
        sourceType: 'PLANET',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: 'Occurrence-specific challenging evidence',
        polarity: 'CHALLENGING',
        strength: 'STRONG',
        priority: 90
      });
      const canonicalC11: CareerFinalSynthesisResult = {
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED' as CareerFinalStatus,
        finalDirection: 'SUPPORT' as CareerFinalDirection,
        finalStrength: 'STRONG' as CareerFinalStrength,
        confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
        natalDirection: 'SUPPORT' as CareerFinalDirection,
        natalStrength: 'STRONG' as CareerFinalStrength,
        expressionStatus: 'SUPPORT' as CareerFinalDirection,
        d10Direction: 'UNAVAILABLE' as CareerFinalDirection,
        d10Effect: 'UNAVAILABLE' as CareerD10QualificationEffect,
        dashaEffect: 'INSUFFICIENT_DATA' as CareerDashaActivationEffect,
        dashaDirection: 'UNAVAILABLE' as CareerFinalDirection,
        timingStatus: 'UNKNOWN' as CareerFinalTimingStatus,
        transitDirection: 'UNAVAILABLE' as CareerFinalDirection,
        currentPressure: 'NONE',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        evidenceIds: ['shared-semantic-identity'],
        sourceIds: ['canonical-source-winner'],
        ruleIds: ['canonical-rule-winner'],
        evidenceTrace: {
          evidenceIds: ['shared-semantic-identity'],
          sourceIds: ['canonical-source-winner'],
          ruleIds: ['canonical-rule-winner']
        },
        statement: 'Canonical C11 identity winner',
        contradictoryDashaEvidence: []
      };
      const toInterpretation = (evidence: readonly [typeof firstEvidence, typeof secondEvidence]) => ({
        domain: 'CAREER',
        evidence,
        conclusionData: { canonicalCareerFinalSynthesis: canonicalC11 }
      } as unknown as DomainInterpretation);

      const projected = projectCanonicalCareerC11(toInterpretation([firstEvidence, secondEvidence]));
      const permuted = projectCanonicalCareerC11(toInterpretation([secondEvidence, firstEvidence]));

      expect(projected).toEqual(permuted);
      expect(projected?.canonicalEvidenceIds).toEqual(['shared-semantic-identity']);
      expect(projected?.canonicalSourceIds).toEqual(['canonical-source-winner']);
      expect(projected?.canonicalRuleIds).toEqual(['canonical-rule-winner']);
      expect(projected?.statement).toBe('Canonical C11 identity winner');
      expect(projected?.statement).not.toContain('Occurrence-specific');
    });

    it('should project valid canonical C11 result', () => {
      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {
          canonicalCareerFinalSynthesis: {
            reasoningVersion: 'C11',
            domain: 'CAREER',
            finalStatus: 'SUPPORTED' as CareerFinalStatus,
            finalDirection: 'SUPPORT' as CareerFinalDirection,
            finalStrength: 'STRONG' as CareerFinalStrength,
            confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
            natalDirection: 'SUPPORT' as CareerFinalDirection,
            natalStrength: 'STRONG' as CareerFinalStrength,
            expressionStatus: 'SUPPORT' as CareerFinalDirection,
            d10Direction: 'SUPPORT' as CareerFinalDirection,
            d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
            dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
            dashaDirection: 'SUPPORT' as CareerFinalDirection,
            timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
            transitDirection: 'SUPPORT' as CareerFinalDirection,
            currentPressure: 'LOW',
            expressions: [
              {
                mode: 'LEADERSHIP',
                direction: 'SUPPORT' as CareerFinalDirection,
                strength: 'STRONG' as CareerFinalStrength,
                qualified: true,
                evidenceIds: []
              }
            ],
            strongestExpressions: ['LEADERSHIP'],
            challengedExpressions: [],
            conflicts: [
              {
                source: 'NATAL',
                direction: 'CHALLENGE',
                severity: 'MODERATE',
                evidenceIds: [],
                statement: 'Conflict between natal and D10'
              }
            ],
            evidenceIds: ['ev1', 'ev2'],
            sourceIds: ['src1'],
            ruleIds: ['rule1'],
            evidenceTrace: {
              evidenceIds: ['ev1', 'ev2'],
              sourceIds: ['src1'],
              ruleIds: ['rule1']
            },
            statement: 'Strong career potential'
          }
        }
      } as any;

      const result = projectCanonicalCareerC11(interpretation);

      expect(result).toBeDefined();
      expect(result?.reasoningVersion).toBe('C11');
      expect(result?.finalStatus).toBe('SUPPORTED');
      expect(result?.finalDirection).toBe('SUPPORT');
      expect(result?.finalStrength).toBe('STRONG');
      expect(result?.confidence).toBe('HIGH');
      expect(result?.expressions).toHaveLength(1);
      expect(result?.expressions[0].mode).toBe('LEADERSHIP');
      expect(result?.conflicts).toHaveLength(1);
      expect(result?.conflicts[0].layers).toEqual(['NATAL', 'CHALLENGE', 'MODERATE']);
      expect(result?.statement).toBe('Strong career potential');
      expect(result?.canonicalEvidenceIds).toEqual(['ev1', 'ev2']);
      expect(result?.canonicalSourceIds).toEqual(['src1']);
      expect(result?.canonicalRuleIds).toEqual(['rule1']);
      expect(result?.canonicalEvidenceTrace).toEqual({
        evidenceIds: ['ev1', 'ev2'],
        sourceIds: ['src1'],
        ruleIds: ['rule1']
      });
    });

    it('should populate canonical provenance fields from canonicalC11', () => {
      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {
          canonicalCareerFinalSynthesis: {
            reasoningVersion: 'C11',
            domain: 'CAREER',
            finalStatus: 'SUPPORTED' as CareerFinalStatus,
            finalDirection: 'SUPPORT' as CareerFinalDirection,
            finalStrength: 'STRONG' as CareerFinalStrength,
            confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
            natalDirection: 'SUPPORT' as CareerFinalDirection,
            natalStrength: 'STRONG' as CareerFinalStrength,
            expressionStatus: 'SUPPORT' as CareerFinalDirection,
            d10Direction: 'SUPPORT' as CareerFinalDirection,
            d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
            dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
            dashaDirection: 'SUPPORT' as CareerFinalDirection,
            timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
            transitDirection: 'SUPPORT' as CareerFinalDirection,
            currentPressure: 'LOW',
            expressions: [],
            strongestExpressions: [],
            challengedExpressions: [],
            conflicts: [],
            evidenceIds: ['canonical-ev-1', 'canonical-ev-2'],
            sourceIds: ['canonical-src-1'],
            ruleIds: ['canonical-rule-1'],
            evidenceTrace: {
              evidenceIds: ['trace-ev-1', 'trace-ev-2'],
              sourceIds: ['trace-src-1'],
              ruleIds: ['trace-rule-1']
            },
            statement: 'Test statement'
          }
        }
      } as any;

      const result = projectCanonicalCareerC11(interpretation);

      expect(result).toBeDefined();
      expect(result?.canonicalEvidenceIds).toEqual(['canonical-ev-1', 'canonical-ev-2']);
      expect(result?.canonicalSourceIds).toEqual(['canonical-src-1']);
      expect(result?.canonicalRuleIds).toEqual(['canonical-rule-1']);
      expect(result?.canonicalEvidenceTrace).toEqual({
        evidenceIds: ['trace-ev-1', 'trace-ev-2'],
        sourceIds: ['trace-src-1'],
        ruleIds: ['trace-rule-1']
      });
    });

    it('should distinguish canonical provenance from ordinary AI evidence occurrence IDs', () => {
      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {
          canonicalCareerFinalSynthesis: {
            reasoningVersion: 'C11',
            domain: 'CAREER',
            finalStatus: 'SUPPORTED' as CareerFinalStatus,
            finalDirection: 'SUPPORT' as CareerFinalDirection,
            finalStrength: 'STRONG' as CareerFinalStrength,
            confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: [],
          missingRequiredLayers: [],
          missingSupportingLayers: [],
          missingOptionalLayers: [],
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
            natalDirection: 'SUPPORT' as CareerFinalDirection,
            natalStrength: 'STRONG' as CareerFinalStrength,
            expressionStatus: 'SUPPORT' as CareerFinalDirection,
            d10Direction: 'SUPPORT' as CareerFinalDirection,
            d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
            dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
            dashaDirection: 'SUPPORT' as CareerFinalDirection,
            timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
            transitDirection: 'SUPPORT' as CareerFinalDirection,
            currentPressure: 'LOW',
            expressions: [],
            strongestExpressions: [],
            challengedExpressions: [],
            conflicts: [],
            evidenceIds: ['CAREER:C11:EVIDENCE:001'],
            sourceIds: ['CAREER:C11:SOURCE:001'],
            ruleIds: ['CAREER:C11:RULE:001'],
            evidenceTrace: {
              evidenceIds: ['CAREER:C11:TRACE:EVIDENCE:001'],
              sourceIds: ['CAREER:C11:TRACE:SOURCE:001'],
              ruleIds: ['CAREER:C11:TRACE:RULE:001']
            },
            statement: 'Test statement'
          }
        }
      } as any;

      const result = projectCanonicalCareerC11(interpretation);

      // Canonical provenance uses distinct C11 namespace
      expect(result?.canonicalEvidenceIds).toContain('CAREER:C11:EVIDENCE:001');
      expect(result?.canonicalSourceIds).toContain('CAREER:C11:SOURCE:001');
      expect(result?.canonicalRuleIds).toContain('CAREER:C11:RULE:001');
      expect(result?.canonicalEvidenceTrace.evidenceIds).toContain('CAREER:C11:TRACE:EVIDENCE:001');

      // These are NOT in the AI evidence array (which would use different IDs like 'PLANET:MARS:1')
      // This proves they are a distinct identity namespace
      expect(result?.canonicalEvidenceIds[0]).toMatch(/^CAREER:C11:/);
      expect(result?.canonicalSourceIds[0]).toMatch(/^CAREER:C11:/);
      expect(result?.canonicalRuleIds[0]).toMatch(/^CAREER:C11:/);
    });

    it('should return undefined when canonicalCareerFinalSynthesis is missing', () => {
      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {}
      } as any;

      const result = projectCanonicalCareerC11(interpretation);
      expect(result).toBeUndefined();
    });

    it('should return undefined when interpretation is undefined', () => {
      const result = projectCanonicalCareerC11(undefined);
      expect(result).toBeUndefined();
    });

    it('should return undefined when canonicalCareerFinalSynthesis fails type guard', () => {
      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {
          canonicalCareerFinalSynthesis: {
            reasoningVersion: 'C10', // Wrong version
            domain: 'CAREER'
          }
        }
      } as any;

      const result = projectCanonicalCareerC11(interpretation);
      expect(result).toBeUndefined();
    });

    it('should never read legacy careerFinalSynthesis', () => {
      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {
          // Legacy synthesis present but should be ignored
          careerFinalSynthesis: {
            reasoningVersion: 'C10',
            domain: 'CAREER',
            finalStatus: 'WEAK',
            statement: 'Legacy result'
          }
        }
      } as any;

      const result = projectCanonicalCareerC11(interpretation);
      expect(result).toBeUndefined();
    });

    it('should return undefined when only legacy synthesis is present', () => {
      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {
          careerFinalSynthesis: {
            reasoningVersion: 'C10',
            domain: 'CAREER',
            finalStatus: 'WEAK',
            finalDirection: 'CHALLENGE',
            finalStrength: 'WEAK',
            confidence: 'LOW',
            natalDirection: 'CHALLENGE',
            natalStrength: 'WEAK',
            expressionStatus: 'SUPPRESSED',
            d10Direction: 'CHALLENGE',
            d10Effect: 'CONFLICTS',
            dashaEffect: 'CHALLENGE',
            dashaDirection: 'CHALLENGE',
            timingStatus: 'UNFAVORABLE',
            transitDirection: 'CHALLENGE',
            currentPressure: 'HIGH',
            expressions: [],
            strongestExpressions: [],
            challengedExpressions: [],
            conflicts: [],
            evidenceIds: [],
            sourceIds: [],
            ruleIds: [],
            statement: 'Legacy synthesis only'
          }
        }
      } as any;

      const result = projectCanonicalCareerC11(interpretation);
      expect(result).toBeUndefined();
    });
  });

  describe('projectCareerProfessionAnalysis', () => {
    it('should return UNAVAILABLE/INSUFFICIENT_DATA stub when analysis is undefined', () => {
      const result = projectCareerProfessionAnalysis(undefined);

      expect(result).toEqual({
        availability: 'UNAVAILABLE',
        status: 'INSUFFICIENT_DATA',
        candidates: [],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: ['careerProfessionAnalysis'],
        d10Status: 'NOT_PROVIDED'
      });
    });

    it('should project valid analysis with candidates', () => {
      const evidence: CareerProfessionEvidence = {
        evidenceId: 'ev1',
        basis: 'EXPRESSION' as CareerProfessionBasis,
        sourceIds: ['src1'],
        ruleId: 'rule1',
        statement: 'Jupiter in 10th house'
      };

      const candidate: CareerProfessionCandidate = {
        candidateId: 'cand1',
        domain: 'LEADERSHIP' as CareerProfessionDomain,
        family: 'EXECUTIVE_MANAGEMENT' as CareerProfessionFamily,
        basis: 'EXPRESSION' as CareerProfessionBasis,
        expressionTypes: ['LEADERSHIP_EXPRESSION' as CareerExpressionType],
        mechanismTypes: ['AUTHORITY'],
        patternIds: ['pattern1'],
        d10Status: 'QUALIFIED' as CareerProfessionD10Status,
        evidenceOccurrenceIds: [],
        evidenceResolution: 'NOT_AVAILABLE' as const,
        unresolvedExpressionEvidenceIds: [],
        unresolvedMechanismRelationshipIds: [],
        mechanismProvenanceResolution: 'NOT_AVAILABLE' as const,
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [evidence],
        domainEvidenceIds: ['domain1'],
        relatedEvidenceIds: ['related1'],
        ruleId: 'rule1'
      };

      const analysis: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate],
        unresolvedExpressionTypes: [],
        mappedTypes: ['LEADERSHIP_EXPRESSION' as CareerExpressionType],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };

      const result = projectCareerProfessionAnalysis(analysis);

      expect(result).toEqual({
        availability: 'AVAILABLE',
        status: 'COMPLETE',
        candidates: [
          {
            candidateId: 'cand1',
            domain: 'LEADERSHIP',
            family: 'EXECUTIVE_MANAGEMENT',
            basis: 'EXPRESSION',
            expressionTypes: ['LEADERSHIP_EXPRESSION'],
            mechanismTypes: ['AUTHORITY'],
            patternIds: ['pattern1'],
            d10Status: 'QUALIFIED',
            evidence: [
              {
                evidenceId: 'ev1',
                basis: 'EXPRESSION',
                sourceIds: ['src1'],
                ruleId: 'rule1',
                statement: 'Jupiter in 10th house'
              }
            ],
            domainEvidenceIds: ['domain1'],
            relatedEvidenceIds: ['related1'],
            ruleId: 'rule1'
          }
        ],
        unresolvedExpressionTypes: [],
        mappedTypes: ['LEADERSHIP_EXPRESSION'],
        missingInputs: [],
        d10Status: 'QUALIFIED'
      });
    });

    it('should aggregate d10Status: QUALIFIED > UNAVAILABLE > NOT_PROVIDED > NOT_APPLICABLE', () => {
      const candidate1: CareerProfessionCandidate = {
        candidateId: 'c1',
        domain: 'LEADERSHIP' as CareerProfessionDomain,
        family: 'EXECUTIVE_MANAGEMENT' as CareerProfessionFamily,
        basis: 'EXPRESSION' as CareerProfessionBasis,
        expressionTypes: [],
        mechanismTypes: [],
        patternIds: [],
        d10Status: 'NOT_PROVIDED' as CareerProfessionD10Status,
        evidenceOccurrenceIds: [],
        evidenceResolution: 'NOT_AVAILABLE' as const,
        unresolvedExpressionEvidenceIds: [],
        unresolvedMechanismRelationshipIds: [],
        mechanismProvenanceResolution: 'NOT_AVAILABLE' as const,
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [],
        domainEvidenceIds: [],
        relatedEvidenceIds: [],
        ruleId: 'rule1'
      };

      const candidate2: CareerProfessionCandidate = {
        ...candidate1,
        candidateId: 'c2',
        d10Status: 'UNAVAILABLE' as CareerProfessionD10Status
      };

      const candidate3: CareerProfessionCandidate = {
        ...candidate1,
        candidateId: 'c3',
        d10Status: 'QUALIFIED' as CareerProfessionD10Status
      };

      const candidate4: CareerProfessionCandidate = {
        ...candidate1,
        candidateId: 'c4',
        d10Status: 'NOT_APPLICABLE' as CareerProfessionD10Status
      };

      // Test with QUALIFIED present
      const analysis1: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate1, candidate2, candidate3],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };
      expect(projectCareerProfessionAnalysis(analysis1).d10Status).toBe('QUALIFIED');

      // Test with UNAVAILABLE but no QUALIFIED
      const analysis2: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate1, candidate2],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };
      expect(projectCareerProfessionAnalysis(analysis2).d10Status).toBe('UNAVAILABLE');

      // Test with NOT_PROVIDED but no QUALIFIED or UNAVAILABLE
      const analysis3: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate1],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };
      expect(projectCareerProfessionAnalysis(analysis3).d10Status).toBe('NOT_PROVIDED');

      // Test with NOT_APPLICABLE only
      const analysis4: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate4],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };
      expect(projectCareerProfessionAnalysis(analysis4).d10Status).toBe('NOT_APPLICABLE');
    });

    it('should pass through evidence with linkage and mechanism IDs', () => {
      const evidence: CareerProfessionEvidence = {
        evidenceId: 'ev1',
        basis: 'EXPRESSION' as CareerProfessionBasis,
        sourceIds: ['src1'],
        ruleId: 'rule1',
        statement: 'Test evidence',
        linkage: 'COMPLETE',
        resolvedMechanismIds: ['mech1', 'mech2'],
        unresolvedMechanismIds: ['mech3']
      };

      const candidate: CareerProfessionCandidate = {
        candidateId: 'c1',
        domain: 'LEADERSHIP' as CareerProfessionDomain,
        family: 'EXECUTIVE_MANAGEMENT' as CareerProfessionFamily,
        basis: 'EXPRESSION' as CareerProfessionBasis,
        expressionTypes: [],
        mechanismTypes: [],
        patternIds: [],
        d10Status: 'QUALIFIED' as CareerProfessionD10Status,
        evidenceOccurrenceIds: [],
        evidenceResolution: 'NOT_AVAILABLE' as const,
        unresolvedExpressionEvidenceIds: [],
        unresolvedMechanismRelationshipIds: [],
        mechanismProvenanceResolution: 'NOT_AVAILABLE' as const,
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [evidence],
        domainEvidenceIds: [],
        relatedEvidenceIds: [],
        ruleId: 'rule1'
      };

      const analysis: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };

      const result = projectCareerProfessionAnalysis(analysis);
      expect(result.candidates[0].evidence[0]).toEqual({
        evidenceId: 'ev1',
        basis: 'EXPRESSION',
        sourceIds: ['src1'],
        ruleId: 'rule1',
        statement: 'Test evidence',
        linkage: 'COMPLETE',
        resolvedMechanismIds: ['mech1', 'mech2'],
        unresolvedMechanismIds: ['mech3']
      });
    });

    it('should preserve all analysis fields in projection', () => {
      const analysis: CareerProfessionAnalysis = {
        status: 'PARTIAL',
        candidates: [],
        unresolvedExpressionTypes: ['LEADERSHIP_EXPRESSION' as CareerExpressionType],
        mappedTypes: ['LEADERSHIP_EXPRESSION' as CareerExpressionType, 'TEACHING_EXPRESSION' as CareerExpressionType],
        missingInputs: ['INPUT_1', 'INPUT_2'],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };

      const result = projectCareerProfessionAnalysis(analysis);

      expect(result.status).toBe('PARTIAL');
      expect(result.unresolvedExpressionTypes).toEqual(['LEADERSHIP_EXPRESSION']);
      expect(result.mappedTypes).toEqual(['LEADERSHIP_EXPRESSION', 'TEACHING_EXPRESSION']);
      expect(result.missingInputs).toEqual(['INPUT_1', 'INPUT_2']);
      expect(result.d10Status).toBe('NOT_PROVIDED'); // No candidates
    });

    it('should be deterministic: same input produces same output', () => {
      const analysis: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };

      const result1 = projectCareerProfessionAnalysis(analysis);
      const result2 = projectCareerProfessionAnalysis(analysis);

      expect(result1).toEqual(result2);
    });

    it('should isolate arrays at projection boundary for profession candidate', () => {
      const mutableExpressionTypes = ['LEADERSHIP_EXPRESSION' as CareerExpressionType];
      const mutableMechanismTypes = ['AUTHORITY' as const];
      const mutablePatternIds = ['pattern1'];
      const mutableDomainEvidenceIds = ['domain1'];
      const mutableRelatedEvidenceIds = ['related1'];

      const candidate: CareerProfessionCandidate = {
        candidateId: 'c1',
        domain: 'LEADERSHIP' as CareerProfessionDomain,
        family: 'EXECUTIVE_MANAGEMENT' as CareerProfessionFamily,
        basis: 'EXPRESSION' as CareerProfessionBasis,
        expressionTypes: mutableExpressionTypes,
        mechanismTypes: mutableMechanismTypes,
        patternIds: mutablePatternIds,
        d10Status: 'QUALIFIED' as CareerProfessionD10Status,
        evidenceOccurrenceIds: [],
        evidenceResolution: 'NOT_AVAILABLE' as const,
        unresolvedExpressionEvidenceIds: [],
        unresolvedMechanismRelationshipIds: [],
        mechanismProvenanceResolution: 'NOT_AVAILABLE' as const,
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [],
        domainEvidenceIds: mutableDomainEvidenceIds,
        relatedEvidenceIds: mutableRelatedEvidenceIds,
        ruleId: 'rule1'
      };

      const analysis: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };

      const result = projectCareerProfessionAnalysis(analysis);
      const projectedCandidate = result.candidates[0];

      // Mutate source arrays after projection
      mutableExpressionTypes.push('LEADERSHIP_EXPRESSION');
      mutableMechanismTypes.push('AUTHORITY');
      mutablePatternIds.push('pattern2');
      mutableDomainEvidenceIds.push('domain2');
      mutableRelatedEvidenceIds.push('related2');

      // Projected DTO should be unchanged
      expect(projectedCandidate.expressionTypes).toEqual(['LEADERSHIP_EXPRESSION']);
      expect(projectedCandidate.mechanismTypes).toEqual(['AUTHORITY']);
      expect(projectedCandidate.patternIds).toEqual(['pattern1']);
      expect(projectedCandidate.domainEvidenceIds).toEqual(['domain1']);
      expect(projectedCandidate.relatedEvidenceIds).toEqual(['related1']);

      // Arrays should be frozen
      expect(Object.isFrozen(projectedCandidate.expressionTypes)).toBe(true);
      expect(Object.isFrozen(projectedCandidate.mechanismTypes)).toBe(true);
      expect(Object.isFrozen(projectedCandidate.patternIds)).toBe(true);
      expect(Object.isFrozen(projectedCandidate.domainEvidenceIds)).toBe(true);
      expect(Object.isFrozen(projectedCandidate.relatedEvidenceIds)).toBe(true);

      // Candidate object should be frozen
      expect(Object.isFrozen(projectedCandidate)).toBe(true);
    });

    it('should freeze the candidates array in profession analysis projection', () => {
      const evidence: CareerProfessionEvidence = {
        evidenceId: 'ev1',
        basis: 'EXPRESSION' as CareerProfessionBasis,
        sourceIds: ['src1'],
        ruleId: 'rule1',
        statement: 'Test evidence'
      };

      const candidate: CareerProfessionCandidate = {
        candidateId: 'c1',
        domain: 'LEADERSHIP' as CareerProfessionDomain,
        family: 'EXECUTIVE_MANAGEMENT' as CareerProfessionFamily,
        basis: 'EXPRESSION' as CareerProfessionBasis,
        expressionTypes: [],
        mechanismTypes: [],
        patternIds: [],
        d10Status: 'QUALIFIED' as CareerProfessionD10Status,
        evidenceOccurrenceIds: [],
        evidenceResolution: 'NOT_AVAILABLE' as const,
        unresolvedExpressionEvidenceIds: [],
        unresolvedMechanismRelationshipIds: [],
        mechanismProvenanceResolution: 'NOT_AVAILABLE' as const,
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [evidence],
        domainEvidenceIds: [],
        relatedEvidenceIds: [],
        ruleId: 'rule1'
      };

      const analysis: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };

      const result = projectCareerProfessionAnalysis(analysis);

      // Candidates array should be frozen
      expect(Object.isFrozen(result.candidates)).toBe(true);

      // Evidence array within candidate should be frozen
      expect(Object.isFrozen(result.candidates[0].evidence)).toBe(true);
    });

    it('should isolate arrays at projection boundary for profession evidence', () => {
      const mutableSourceIds = ['src1'];
      const mutableResolvedMechanismIds = ['mech1'];
      const mutableUnresolvedMechanismIds = ['mech2'];

      const evidence: CareerProfessionEvidence = {
        evidenceId: 'ev1',
        basis: 'EXPRESSION' as CareerProfessionBasis,
        sourceIds: mutableSourceIds,
        ruleId: 'rule1',
        statement: 'Test evidence',
        linkage: 'COMPLETE',
        resolvedMechanismIds: mutableResolvedMechanismIds,
        unresolvedMechanismIds: mutableUnresolvedMechanismIds
      };

      const candidate: CareerProfessionCandidate = {
        candidateId: 'c1',
        domain: 'LEADERSHIP' as CareerProfessionDomain,
        family: 'EXECUTIVE_MANAGEMENT' as CareerProfessionFamily,
        basis: 'EXPRESSION' as CareerProfessionBasis,
        expressionTypes: [],
        mechanismTypes: [],
        patternIds: [],
        d10Status: 'QUALIFIED' as CareerProfessionD10Status,
        evidenceOccurrenceIds: [],
        evidenceResolution: 'NOT_AVAILABLE' as const,
        unresolvedExpressionEvidenceIds: [],
        unresolvedMechanismRelationshipIds: [],
        mechanismProvenanceResolution: 'NOT_AVAILABLE' as const,
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [evidence],
        domainEvidenceIds: [],
        relatedEvidenceIds: [],
        ruleId: 'rule1'
      };

      const analysis: CareerProfessionAnalysis = {
        status: 'COMPLETE',
        candidates: [candidate],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };

      const result = projectCareerProfessionAnalysis(analysis);
      const projectedEvidence = result.candidates[0].evidence[0];

      // Mutate source arrays after projection
      mutableSourceIds.push('src2');
      mutableResolvedMechanismIds.push('mech3');
      mutableUnresolvedMechanismIds.push('mech4');

      // Projected DTO should be unchanged
      expect(projectedEvidence.sourceIds).toEqual(['src1']);
      expect(projectedEvidence.resolvedMechanismIds).toEqual(['mech1']);
      expect(projectedEvidence.unresolvedMechanismIds).toEqual(['mech2']);

      // Arrays should be frozen
      expect(Object.isFrozen(projectedEvidence.sourceIds)).toBe(true);
      expect(Object.isFrozen(projectedEvidence.resolvedMechanismIds)).toBe(true);
      expect(Object.isFrozen(projectedEvidence.unresolvedMechanismIds)).toBe(true);

      // Evidence object should be frozen
      expect(Object.isFrozen(projectedEvidence)).toBe(true);
    });

    it('should isolate arrays at projection boundary for canonical C11', () => {
      const mutableStrongestExpressions = ['LEADERSHIP', 'MANAGEMENT'];
      const mutableChallengedExpressions = ['SERVICE_EMPLOYMENT'];
      const mutableEvidenceIds = ['ev1', 'ev2'];
      const mutableSourceIds = ['src1'];
      const mutableRuleIds = ['rule1'];
      const mutableTraceEvidenceIds = ['trace-ev1'];
      const mutableTraceSourceIds = ['trace-src1'];
      const mutableTraceRuleIds = ['trace-rule1'];
      const mutableCoverageLayers: CareerConfidenceLayerCoverage[] = [
        { layer: 'NATAL' as const, requirement: 'REQUIRED' as const, availability: 'AVAILABLE' as const },
        { layer: 'DASHA' as const, requirement: 'SUPPORTING' as const, availability: 'UNAVAILABLE' as const }
      ];
      const mutableMissingRequiredLayers = ['NATAL'];
      const mutableMissingSupportingLayers = ['DASHA'];
      const mutableMissingOptionalLayers = ['TRANSIT'];

      const interpretation: DomainInterpretation = {
        domain: 'CAREER',
        conclusionData: {
          canonicalCareerFinalSynthesis: {
            reasoningVersion: 'C11',
            domain: 'CAREER',
            finalStatus: 'SUPPORTED' as CareerFinalStatus,
            finalDirection: 'SUPPORT' as CareerFinalDirection,
            finalStrength: 'STRONG' as CareerFinalStrength,
            confidence: 'HIGH' as CareerFinalConfidence,
        confidenceCoverage: {
          status: 'COMPLETE',
          quality: 'HIGH',
          layers: mutableCoverageLayers,
          missingRequiredLayers: mutableMissingRequiredLayers,
          missingSupportingLayers: mutableMissingSupportingLayers,
          missingOptionalLayers: mutableMissingOptionalLayers,
          provenance: 'COMPLETE'
        },
        confidenceReasons: [],
            natalDirection: 'SUPPORT' as CareerFinalDirection,
            natalStrength: 'STRONG' as CareerFinalStrength,
            expressionStatus: 'SUPPORT' as CareerFinalDirection,
            d10Direction: 'SUPPORT' as CareerFinalDirection,
            d10Effect: 'QUALIFIES' as CareerD10QualificationEffect,
            dashaEffect: 'ACTIVATES' as CareerDashaActivationEffect,
            dashaDirection: 'SUPPORT' as CareerFinalDirection,
            timingStatus: 'ACTIVE' as CareerFinalTimingStatus,
            transitDirection: 'SUPPORT' as CareerFinalDirection,
            currentPressure: 'LOW',
            expressions: [],
            strongestExpressions: mutableStrongestExpressions,
            challengedExpressions: mutableChallengedExpressions,
            conflicts: [],
            evidenceIds: mutableEvidenceIds,
            sourceIds: mutableSourceIds,
            ruleIds: mutableRuleIds,
            evidenceTrace: {
              evidenceIds: mutableTraceEvidenceIds,
              sourceIds: mutableTraceSourceIds,
              ruleIds: mutableTraceRuleIds
            },
            statement: 'Test statement'
          }
        }
      } as any;

      const result = projectCanonicalCareerC11(interpretation);

      // Mutate source arrays after projection
      mutableStrongestExpressions.push('TEACHING');
      mutableChallengedExpressions.push('RESEARCH');
      mutableEvidenceIds.push('ev3');
      mutableSourceIds.push('src2');
      mutableRuleIds.push('rule2');
      mutableTraceEvidenceIds.push('trace-ev2');
      mutableTraceSourceIds.push('trace-src2');
      mutableTraceRuleIds.push('trace-rule2');
      mutableCoverageLayers.push({ layer: 'D10' as const, requirement: 'SUPPORTING' as const, availability: 'AVAILABLE' as const });
      (mutableCoverageLayers[0] as { availability: CareerConfidenceLayerCoverage['availability'] }).availability = 'UNAVAILABLE';
      mutableMissingRequiredLayers.push('EXPRESSION');
      mutableMissingSupportingLayers.push('TRANSIT');
      mutableMissingOptionalLayers.push('D10');

      // Projected DTO should be unchanged
      expect(result?.strongestExpressions).toEqual(['LEADERSHIP', 'MANAGEMENT']);
      expect(result?.challengedExpressions).toEqual(['SERVICE_EMPLOYMENT']);
      expect(result?.canonicalEvidenceIds).toEqual(['ev1', 'ev2']);
      expect(result?.canonicalSourceIds).toEqual(['src1']);
      expect(result?.canonicalRuleIds).toEqual(['rule1']);
      expect(result?.canonicalEvidenceTrace.evidenceIds).toEqual(['trace-ev1']);
      expect(result?.canonicalEvidenceTrace.sourceIds).toEqual(['trace-src1']);
      expect(result?.canonicalEvidenceTrace.ruleIds).toEqual(['trace-rule1']);
      expect(result?.confidenceCoverage.layers).toEqual([
        { layer: 'NATAL', requirement: 'REQUIRED', availability: 'AVAILABLE' },
        { layer: 'DASHA', requirement: 'SUPPORTING', availability: 'UNAVAILABLE' }
      ]);
      expect(result?.confidenceCoverage.missingRequiredLayers).toEqual(['NATAL']);
      expect(result?.confidenceCoverage.missingSupportingLayers).toEqual(['DASHA']);
      expect(result?.confidenceCoverage.missingOptionalLayers).toEqual(['TRANSIT']);

      // Arrays should be frozen
      expect(Object.isFrozen(result?.strongestExpressions)).toBe(true);
      expect(Object.isFrozen(result?.challengedExpressions)).toBe(true);
      expect(Object.isFrozen(result?.canonicalEvidenceIds)).toBe(true);
      expect(Object.isFrozen(result?.canonicalSourceIds)).toBe(true);
      expect(Object.isFrozen(result?.canonicalRuleIds)).toBe(true);
      expect(Object.isFrozen(result?.canonicalEvidenceTrace.evidenceIds)).toBe(true);
      expect(Object.isFrozen(result?.canonicalEvidenceTrace.sourceIds)).toBe(true);
      expect(Object.isFrozen(result?.canonicalEvidenceTrace.ruleIds)).toBe(true);
      expect(Object.isFrozen(result?.confidenceCoverage)).toBe(true);
      expect(Object.isFrozen(result?.confidenceCoverage.layers)).toBe(true);
      expect(Object.isFrozen(result?.confidenceCoverage.layers[0])).toBe(true);
      expect(Object.isFrozen(result?.confidenceCoverage.layers[1])).toBe(true);
      expect(Object.isFrozen(result?.confidenceCoverage.missingRequiredLayers)).toBe(true);
      expect(Object.isFrozen(result?.confidenceCoverage.missingSupportingLayers)).toBe(true);
      expect(Object.isFrozen(result?.confidenceCoverage.missingOptionalLayers)).toBe(true);

      // Mapped expressions and conflicts arrays should be frozen
      expect(Object.isFrozen(result?.expressions)).toBe(true);
      expect(Object.isFrozen(result?.conflicts)).toBe(true);

      // Returned DTO object should be frozen
      expect(Object.isFrozen(result)).toBe(true);
    });

    it('should isolate arrays at projection boundary for analysis-level fields', () => {
      const mutableUnresolvedExpressionTypes = ['LEADERSHIP_EXPRESSION' as CareerExpressionType];
      const mutableMappedTypes = ['LEADERSHIP_EXPRESSION' as CareerExpressionType, 'TEACHING_EXPRESSION' as CareerExpressionType];
      const mutableMissingInputs = ['INPUT_1'];

      const analysis: CareerProfessionAnalysis = {
        status: 'PARTIAL',
        candidates: [],
        unresolvedExpressionTypes: mutableUnresolvedExpressionTypes,
        mappedTypes: mutableMappedTypes,
        missingInputs: mutableMissingInputs,
        provenance: {
          expressionIds: [],
          mechanismIds: [],
          patternIds: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: []
        }
      };

      const result = projectCareerProfessionAnalysis(analysis);

      // Mutate source arrays after projection
      mutableUnresolvedExpressionTypes.push('TEACHING_EXPRESSION');
      mutableMappedTypes.push('LEADERSHIP_EXPRESSION');
      mutableMissingInputs.push('INPUT_2');

      // Projected DTO should be unchanged
      expect(result.unresolvedExpressionTypes).toEqual(['LEADERSHIP_EXPRESSION']);
      expect(result.mappedTypes).toEqual(['LEADERSHIP_EXPRESSION', 'TEACHING_EXPRESSION']);
      expect(result.missingInputs).toEqual(['INPUT_1']);

      // Arrays should be frozen
      expect(Object.isFrozen(result.unresolvedExpressionTypes)).toBe(true);
      expect(Object.isFrozen(result.mappedTypes)).toBe(true);
      expect(Object.isFrozen(result.missingInputs)).toBe(true);

      // Returned DTO object should be frozen
      expect(Object.isFrozen(result)).toBe(true);
    });
  });
});
