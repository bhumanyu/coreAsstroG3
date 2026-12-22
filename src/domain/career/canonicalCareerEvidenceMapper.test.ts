import {
  mapCanonicalCareerEvidence,
  validateC11References,
  deduplicateCanonicalEvidence,
  sortCanonicalEvidence,
  checkDashaEvidenceMappable,
  type CanonicalCareerEvidenceInput,
  type SemanticEvidenceGroup
} from './canonicalCareerEvidenceMapper';

import {
  resolveManifestation
} from './manifestation/careerManifestationSynthesis';
import { buildCareerFinalAnalysis } from './careerFinalSynthesis/careerFinalSynthesisIntegration';

import {
  createDomainEvidence,
  tryResolveSemanticIdentity,
  tryResolveC11SemanticIdentity,
  UNRESOLVED_IDENTITY_SENTINEL,
  type DomainEvidence
} from '../interpretation/DomainEvidence';

import type {
  CareerNatalAnalysis
} from './careerNatalAnalysis';

import type {
  CareerExpressionAnalysis,
  CareerExpression,
  CareerExpressionEvidence,
  CareerExpressionStrength
} from './careerExpression';

import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaCanonicalEvidence,
  CareerDashaCanonicalPeriod
} from './careerDasha/careerDashaCanonicalTypes';

import type {
  CareerD10CanonicalAnalysis,
  CareerD10CanonicalEvidence
} from './careerD10/careerD10CanonicalTypes';
import { assessCareerDashaPeriod } from './careerDasha/careerDashaPeriodAssessment';

import type {
  CareerFinalSynthesisResult
} from './careerFinalSynthesis/careerFinalSynthesisTypes';

import type {
  WeightedReasoningEvidence,
  ReasoningDirection,
  DomainStrength
} from '../reasoning/reasoningTypes';

import type {
  CareerStructuralReasoning
} from './careerStructuralReasoning';

import type {
  ReasoningTrace
} from '../reasoning/reasoningTypes';

import {
  Planet
} from '../../types';

function makeFullyAssessedPeriod(level: 'MD' | 'AD' | 'PD') {
  const assessment = assessCareerDashaPeriod({ level });
  return Object.freeze({
    ...assessment,
    completeness: 'FULL' as const,
    linkageFamilyCoverage: Object.freeze([
      { family: 'C5_LORDSHIP' as const, status: 'ASSESSED' as const },
      { family: 'C5_OCCUPANCY' as const, status: 'ASSESSED' as const },
      { family: 'C5_QUALIFIED_ASPECT' as const, status: 'ASSESSED' as const },
      { family: 'C5_YOGA' as const, status: 'ASSESSED' as const },
      { family: 'C5_NATURAL_KARAKA' as const, status: 'ASSESSED' as const }
    ]),
    sourceCoverage: Object.freeze({
      relevance: 'FULL' as const,
      condition: 'FULL' as const,
      expression: 'FULL' as const,
      linkage: 'FULL' as const
    })
  });
}

describe('CanonicalCareerEvidenceMapper', () => {
  describe('Natal Evidence Mapping', () => {
    it('maps natal supporting evidence to NATAL_PROMISE/SUPPORTING with identity preserved', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'natal-identity-1',
          evidenceId: 'natal-evidence-1',
          ruleId: 'RULE_NATAL_1',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 3,
          statement: 'Strong natal support for career',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.phase).toBe('NATAL_PROMISE');
      expect(evidence.polarity).toBe('SUPPORTING');
      expect(evidence.source).toBe('C4_STRUCTURAL_REASONING');
      expect(evidence.role).toBe('PRIMARY');
      expect(evidence.identityKey).toBe('natal-identity-1');
      expect(result.accounting).toEqual([{
        identityKey: evidence.identityKey, sourceIds: [evidence.id], occurrenceCount: 1
      }]);
      expect(Object.isFrozen(result.accounting)).toBe(true);
      expect(Object.isFrozen(result.accounting[0].sourceIds)).toBe(true);
      expect(evidence.ruleId).toBe('RULE_NATAL_1');
      expect(evidence.relatedEvidenceIds).toEqual(['source-1']);
    });

    it('natal challenging evidence stays CHALLENGING', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'CHALLENGE',
        strength: 'WEAK',
        primarySupport: 2,
        primaryChallenge: 10,
        supportingSupport: 1,
        supportingChallenge: 5,
        challengingSupport: 3,
        challengingChallenge: 1,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'natal-challenge-1',
          evidenceId: 'natal-challenge-ev-1',
          ruleId: 'RULE_CHALLENGE_1',
          layer: 'SECONDARY_SUPPORT',
          direction: 'CHALLENGE' as ReasoningDirection,
          strength: 'WEAK',
          priority: 1,
          weight: 2,
          statement: 'Challenging natal factor',
          relatedEvidenceIds: [],
          sourceIds: ['source-challenge-1']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: [],
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'CHALLENGE' as ReasoningDirection,
        strength: 'WEAK' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.phase).toBe('NATAL_PROMISE');
      expect(evidence.polarity).toBe('CHALLENGING');
      expect(evidence.role).toBe('SECONDARY');
      expect(evidence.identityKey).toBe('natal-challenge-1');
    });

    it('MIXED direction preserves both occurrences under one identityKey without doubled weight', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'MIXED',
        strength: 'MODERATE',
        primarySupport: 5,
        primaryChallenge: 5,
        supportingSupport: 2,
        supportingChallenge: 2,
        challengingSupport: 2,
        challengingChallenge: 2,
        mixedWeight: 5,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'natal-mixed-1',
          evidenceId: 'natal-mixed-ev-1',
          ruleId: 'RULE_MIXED_1',
          layer: 'PRIMARY_PROMISE',
          direction: 'MIXED' as ReasoningDirection,
          strength: 'MODERATE',
          priority: 2,
          weight: 3,
          statement: 'Mixed natal factor',
          relatedEvidenceIds: [],
          sourceIds: ['source-mixed-1']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'MIXED' as ReasoningDirection,
        strength: 'MODERATE' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // MIXED should split into two occurrences
      const mixedEvidence = result.evidence.filter(e => e.identityKey === 'natal-mixed-1');
      expect(mixedEvidence).toHaveLength(2);

      const supporting = mixedEvidence.find(e => e.polarity === 'SUPPORTING');
      const challenging = mixedEvidence.find(e => e.polarity === 'CHALLENGING');

      expect(supporting).toBeDefined();
      expect(challenging).toBeDefined();

      // Both share the same identityKey
      expect(supporting!.identityKey).toBe('natal-mixed-1');
      expect(challenging!.identityKey).toBe('natal-mixed-1');

      // Both share the same ruleId
      expect(supporting!.ruleId).toBe('RULE_MIXED_1');
      expect(challenging!.ruleId).toBe('RULE_MIXED_1');

      // Weight is not doubled (each has the original weight)
      expect(supporting!.priority).toBe(2);
      expect(challenging!.priority).toBe(2);

      // Provenance effect is MIXED for both
      expect(supporting!.provenance?.effect).toBe('MIXED');
      expect(challenging!.provenance?.effect).toBe('MIXED');
    });
  });

  describe('Expression Evidence Mapping', () => {
    it('preserves expression evidence without manufactured conclusion', () => {
      const expressionEvidence: CareerExpressionEvidence[] = [
        {
          id: 'expr-evidence-1',
          mode: 'TECHNICAL_SPECIALIZATION',
          role: 'PLANETARY',
          statement: 'Technical specialization indicated by Mercury',
          weight: 2,
          planets: [Planet.MERCURY],
          houses: [6, 10]
        }
      ];

      const expression: CareerExpression = {
        mode: 'TECHNICAL_SPECIALIZATION',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: expressionEvidence,
        supportingEvidenceIds: ['expr-evidence-1'],
        statement: 'Technical specialization expression',
        conditional: false
      };

      const expressionAnalysis: CareerExpressionAnalysis = {
        expressions: [expression],
        primaryExpression: expression,
        statement: 'Expression analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: expressionAnalysis,
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.phase).toBe('MODIFIER');
      expect(evidence.source).toBe('D1');
      expect(evidence.role).toBe('MODIFIER');
      expect(evidence.polarity).toBe('SUPPORTING');
      expect(evidence.id).toBe('expr-evidence-1');
      expect(evidence.statement).toBe('Technical specialization indicated by Mercury');

      // No ruleId fabricated for expression evidence
      expect(evidence.ruleId).toBeUndefined();
    });

    it('CONDITIONAL expression maps to SUPPORTING with notes', () => {
      const expressionEvidence: CareerExpressionEvidence[] = [
        {
          id: 'expr-conditional-1',
          mode: 'MANAGEMENT',
          role: 'PLANETARY',
          statement: 'Management with conditions',
          weight: 2,
          planets: [Planet.JUPITER],
          houses: [10]
        }
      ];

      const expression: CareerExpression = {
        mode: 'MANAGEMENT',
        direction: 'CONDITIONAL',
        strength: 'MODERATE',
        evidence: expressionEvidence,
        supportingEvidenceIds: ['expr-conditional-1'],
        statement: 'Conditional management expression',
        conditional: true
      };

      const expressionAnalysis: CareerExpressionAnalysis = {
        expressions: [expression],
        primaryExpression: expression,
        statement: 'Expression analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: expressionAnalysis,
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.polarity).toBe('SUPPORTING');
      expect(evidence.notes).toContain('CONDITIONAL');
    });

    it('UNAVAILABLE expression emits neutral structural evidence keyed by its C8 evidence ID', () => {
      const expression: CareerExpression = {
        mode: 'LEADERSHIP',
        direction: 'UNAVAILABLE',
        strength: 'UNAVAILABLE',
        evidence: [{
          id: 'CAREER_EXPRESSION_EVIDENCE:RULE_TEST:SM[MECHANISM_TEST]:SE[SOURCE_TEST]',
          mode: 'LEADERSHIP',
          role: 'STRUCTURAL',
          statement: 'Candidate expression exists without a directional qualification',
          weight: 1,
          planets: [],
          houses: []
        }],
        supportingEvidenceIds: ['CAREER_EXPRESSION_EVIDENCE:RULE_TEST:SM[MECHANISM_TEST]:SE[SOURCE_TEST]'],
        statement: 'Leadership unavailable',
        conditional: false
      };

      const expressionAnalysis: CareerExpressionAnalysis = {
        expressions: [expression],
        primaryExpression: undefined,
        statement: 'Expression analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: expressionAnalysis,
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // UNAVAILABLE direction emits occurrence evidence as a structural fact, not directional evidence.
      const expressionEvidence = result.evidence.filter(e => e.phase === 'MODIFIER');
      expect(expressionEvidence).toHaveLength(1);
      expect(expressionEvidence[0].id).toBe(
        'CAREER_EXPRESSION_EVIDENCE:RULE_TEST:SM[MECHANISM_TEST]:SE[SOURCE_TEST]'
      );
      expect(expressionEvidence[0].polarity).toBe('NEUTRAL');
      expect(expressionEvidence[0].polarity).not.toBe('SUPPORTING');
      expect(expressionEvidence[0].polarity).not.toBe('CHALLENGING');
      expect(expressionEvidence[0].notes).toContain('CANDIDATE expression');
    });
  });

  describe('Dasha Evidence Mapping', () => {
    it('Dasha MIXED + DOES_NOT_ACTIVATE surfaces as contradictory diagnostic (disallowed combination)', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-mixed-disallowed',
          id: 'dasha-mixed-disallowed-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'DOES_NOT_ACTIVATE', // Disallowed with MIXED
          direction: 'MIXED' as ReasoningDirection,
          strength: 'MODERATE' as DomainStrength,
          statement: 'Saturn MD mixed activation with disallowed effect',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'NEUTRAL',
        effect: 'DOES_NOT_ACTIVATE',
        direction: 'MIXED' as ReasoningDirection,
        strength: 'MODERATE' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'NEUTRAL',
        overallEffect: 'DOES_NOT_ACTIVATE',
        overallDirection: 'MIXED' as ReasoningDirection,
        overallStrength: 'MODERATE' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha with disallowed MIXED/effect combination'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should filter (exclude) due to disallowed MIXED/effect combination
      const result = mapCanonicalCareerEvidence(input);
      const dashaEvidenceResult = result.evidence.filter(e => e.phase === 'DASHA_ACTIVATION');
      expect(dashaEvidenceResult).toHaveLength(0);

      // Should surface as contradictory diagnostic per C9 contract
      expect(result.contradictoryEvidence).toHaveLength(1);
      expect(result.contradictoryEvidence[0].identityKey).toBe('dasha-mixed-disallowed');
      expect(result.contradictoryEvidence[0].evidenceId).toBe('dasha-mixed-disallowed-1');
      expect(result.contradictoryEvidence[0].reason).toContain('MIXED direction with disallowed effect');
      expect(result.contradictoryEvidence[0].reason).toContain('DOES_NOT_ACTIVATE');
    });

    it('Dasha MIXED + PARTIALLY_ACTIVATES splits into SUPPORTING and CHALLENGING (allowed combination)', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-mixed-allowed',
          id: 'dasha-mixed-allowed-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'PARTIALLY_ACTIVATES', // Allowed with MIXED
          direction: 'MIXED' as ReasoningDirection,
          strength: 'MODERATE' as DomainStrength,
          statement: 'Saturn MD mixed activation with allowed effect',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'MIXED',
        effect: 'PARTIALLY_ACTIVATES',
        direction: 'MIXED' as ReasoningDirection,
        strength: 'MODERATE' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'MIXED',
        overallEffect: 'PARTIALLY_ACTIVATES',
        overallDirection: 'MIXED' as ReasoningDirection,
        overallStrength: 'MODERATE' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha with allowed MIXED/effect combination'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // MIXED should split into two occurrences
      const mixedEvidence = result.evidence.filter(e => e.identityKey === 'dasha-mixed-allowed');
      expect(mixedEvidence).toHaveLength(2);

      const supporting = mixedEvidence.find(e => e.polarity === 'SUPPORTING');
      const challenging = mixedEvidence.find(e => e.polarity === 'CHALLENGING');

      expect(supporting).toBeDefined();
      expect(challenging).toBeDefined();

      // Both share the same identityKey
      expect(supporting!.identityKey).toBe('dasha-mixed-allowed');
      expect(challenging!.identityKey).toBe('dasha-mixed-allowed');

      // Both have distinct ids with polarity suffix
      expect(supporting!.id).toBe('dasha-mixed-allowed-1:SUPPORTING');
      expect(challenging!.id).toBe('dasha-mixed-allowed-1:CHALLENGING');
    });

    it('Dasha MIXED direction splits into SUPPORTING and CHALLENGING occurrences', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-mixed-1',
          id: 'dasha-mixed-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'PARTIALLY_ACTIVATES',
          direction: 'MIXED' as ReasoningDirection,
          strength: 'MODERATE' as DomainStrength,
          statement: 'Saturn MD mixed activation',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'MIXED',
        effect: 'PARTIALLY_ACTIVATES',
        direction: 'MIXED' as ReasoningDirection,
        strength: 'MODERATE' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'MIXED',
        overallEffect: 'PARTIALLY_ACTIVATES',
        overallDirection: 'MIXED' as ReasoningDirection,
        overallStrength: 'MODERATE' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha with MIXED direction'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // MIXED should split into two occurrences
      const mixedEvidence = result.evidence.filter(e => e.identityKey === 'dasha-mixed-1');
      expect(mixedEvidence).toHaveLength(2);

      const supporting = mixedEvidence.find(e => e.polarity === 'SUPPORTING');
      const challenging = mixedEvidence.find(e => e.polarity === 'CHALLENGING');

      expect(supporting).toBeDefined();
      expect(challenging).toBeDefined();

      // Both share the same identityKey
      expect(supporting!.identityKey).toBe('dasha-mixed-1');
      expect(challenging!.identityKey).toBe('dasha-mixed-1');

      // Both have distinct ids with polarity suffix
      expect(supporting!.id).toBe('dasha-mixed-1:SUPPORTING');
      expect(challenging!.id).toBe('dasha-mixed-1:CHALLENGING');

      // Both have DASHA_ACTIVATION phase and TIMING role
      expect(supporting!.phase).toBe('DASHA_ACTIVATION');
      expect(challenging!.phase).toBe('DASHA_ACTIVATION');
      expect(supporting!.role).toBe('TIMING');
      expect(challenging!.role).toBe('TIMING');

      // Timing is preserved for both
      expect(supporting!.timing?.period).toBe('MD');
      expect(challenging!.timing?.period).toBe('MD');
    });

    it('Dasha SUPPORTING with CHALLENGE effect surfaces as contradictory diagnostic', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-contradictory-1',
          id: 'dasha-contradictory-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'CHALLENGES', // Contradicts SUPPORTING polarity
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'MODERATE' as DomainStrength,
          statement: 'Saturn MD contradictory direction/effect',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: assessCareerDashaPeriod({ level: 'MD' }),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'CHALLENGING',
        effect: 'CHALLENGES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'MODERATE' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'CHALLENGING',
        overallEffect: 'CHALLENGES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'MODERATE' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha with contradictory direction/effect'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // Should surface as contradictory diagnostic per C9 contract
      expect(result.contradictoryEvidence).toHaveLength(1);
      expect(result.contradictoryEvidence[0].identityKey).toBe('dasha-contradictory-1');
      expect(result.contradictoryEvidence[0].evidenceId).toBe('dasha-contradictory-1');
      expect(result.contradictoryEvidence[0].reason).toContain('SUPPORTING polarity with contradictory effect');
      expect(result.contradictoryEvidence[0].reason).toContain('CHALLENGE');

      // Should not emit evidence
      const dashaEvidenceResult = result.evidence.filter(e => e.phase === 'DASHA_ACTIVATION');
      expect(dashaEvidenceResult).toHaveLength(0);
    });

    it('Dasha CHALLENGING with SUPPORT effect surfaces as contradictory diagnostic', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-contradictory-2',
          id: 'dasha-contradictory-2',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES', // Contradicts CHALLENGING polarity
          direction: 'CHALLENGE' as ReasoningDirection,
          strength: 'MODERATE' as DomainStrength,
          statement: 'Saturn MD contradictory direction/effect',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: assessCareerDashaPeriod({ level: 'MD' }),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'CHALLENGE' as ReasoningDirection,
        strength: 'MODERATE' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'CHALLENGE' as ReasoningDirection,
        overallStrength: 'MODERATE' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha with contradictory direction/effect'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // Should surface as contradictory diagnostic per C9 contract
      expect(result.contradictoryEvidence).toHaveLength(1);
      expect(result.contradictoryEvidence[0].identityKey).toBe('dasha-contradictory-2');
      expect(result.contradictoryEvidence[0].evidenceId).toBe('dasha-contradictory-2');
      expect(result.contradictoryEvidence[0].reason).toContain('CHALLENGING polarity with contradictory effect');
      expect(result.contradictoryEvidence[0].reason).toContain('SUPPORT');

      // Should not emit evidence
      const dashaEvidenceResult = result.evidence.filter(e => e.phase === 'DASHA_ACTIVATION');
      expect(dashaEvidenceResult).toHaveLength(0);
    });

    it('maps Dasha evidence to DASHA_ACTIVATION phase with TIMING role', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-identity-1',
          id: 'dasha-evidence-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Saturn MD activates career',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.phase).toBe('DASHA_ACTIVATION');
      expect(evidence.source).toBe('DASHA');
      expect(evidence.role).toBe('TIMING');
      expect(evidence.polarity).toBe('SUPPORTING');
      expect(evidence.strength).toBe('STRONG');
      expect(evidence.identityKey).toBe('dasha-identity-1');
      expect(evidence.timing?.period).toBe('MD');
      expect(evidence.timing?.planet).toBe(Planet.SATURN);

      // Dasha cannot be PRIMARY natal (role is TIMING, not PRIMARY)
      expect(evidence.role).not.toBe('PRIMARY');

      // Dasha evidence has no fabricated ruleId
      expect(evidence.ruleId).toBeUndefined();
      expect(evidence.provenance?.ruleId).toBeUndefined();
    });

    it('projects Dasha natalRootIds into canonical rootEvidenceIds and resolves them by identityKey', () => {
      const rootIdentityKey = 'CW-CAREER-NATAL-D1-SATURN_10TH_LORD-SATURN';
      const natalEvidence: WeightedReasoningEvidence = {
        identityKey: rootIdentityKey,
        evidenceId: 'natal-occurrence-1',
        ruleId: 'SATURN_10TH_LORD',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 1,
        weight: 3,
        statement: 'Saturn natal root fact',
        relatedEvidenceIds: [],
        sourceIds: ['raw-natal-source-1']
      };
      const dashaEvidence: CareerDashaCanonicalEvidence = {
        identityKey: 'CAREER_DASHA:MD:SATURN:PRIMARY_DRIVER',
        id: 'dasha-occurrence-1',
        level: 'MD',
        periodIdentityScope: 'UNSCOPED',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        effect: 'ACTIVATES',
        direction: 'SUPPORT',
        strength: 'STRONG',
        statement: 'Saturn MD activates Career',
        sourceIds: ['dasha-source-occurrence-1'],
        provenance: {
          source: 'C9_DASHA',
          activationLevel: 'MD',
          natalRootIds: [rootIdentityKey]
        }
      };
      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT',
        overallStrength: 'STRONG',
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: {
          level: 'MD',
          assessment: makeFullyAssessedPeriod('MD'),
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          semanticStatus: 'SUPPORTIVE',
          effect: 'ACTIVATES',
          direction: 'SUPPORT',
          strength: 'STRONG',
          statement: 'Saturn MD'
        },
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: [dashaEvidence],
        rootEvidenceIds: [rootIdentityKey],
        statement: 'Dasha roots'
      };

      const result = mapCanonicalCareerEvidence({
        natal: {
          ...createEmptyNatalAnalysis(),
          evidence: [natalEvidence],
          reasoningTrace: {
            ...createEmptyNatalAnalysis().reasoningTrace,
            primaryPromise: [natalEvidence]
          }
        },
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      });

      const mappedDasha = result.evidence.find((item) => item.id === 'dasha-occurrence-1');
      expect(mappedDasha?.rootEvidenceIds).toEqual([rootIdentityKey]);
      expect(mappedDasha?.relatedEvidenceIds).toEqual(['dasha-source-occurrence-1']);
      expect(result.rootEvidenceValidation).toEqual({
        isValid: true,
        unresolved: []
      });
    });

    it('does not accept an occurrence ID as a root semantic reference', () => {
      const rootIdentityKey = 'CW-CAREER-NATAL-D1-SATURN_10TH_LORD-SATURN';
      const natalEvidence: WeightedReasoningEvidence = {
        identityKey: rootIdentityKey,
        evidenceId: 'natal-occurrence-1',
        ruleId: 'SATURN_10TH_LORD',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 1,
        weight: 3,
        statement: 'Saturn natal root fact',
        relatedEvidenceIds: [],
        sourceIds: []
      };
      const dashaEvidence: CareerDashaCanonicalEvidence = {
        identityKey: 'CAREER_DASHA:MD:SATURN:PRIMARY_DRIVER',
        id: 'dasha-occurrence-1',
        level: 'MD',
        periodIdentityScope: 'UNSCOPED',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        effect: 'ACTIVATES',
        direction: 'SUPPORT',
        strength: 'STRONG',
        statement: 'Saturn MD activates Career',
        sourceIds: [],
        provenance: {
          source: 'C9_DASHA',
          activationLevel: 'MD',
          natalRootIds: ['natal-occurrence-1']
        }
      };
      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT',
        overallStrength: 'STRONG',
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: {
          level: 'MD',
          assessment: assessCareerDashaPeriod({ level: 'MD' }),
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          semanticStatus: 'SUPPORTIVE',
          effect: 'ACTIVATES',
          direction: 'SUPPORT',
          strength: 'STRONG',
          statement: 'Saturn MD'
        },
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: [dashaEvidence],
        rootEvidenceIds: ['natal-occurrence-1'],
        statement: 'Dasha roots'
      };

      const result = mapCanonicalCareerEvidence({
        natal: {
          ...createEmptyNatalAnalysis(),
          evidence: [natalEvidence],
          reasoningTrace: {
            ...createEmptyNatalAnalysis().reasoningTrace,
            primaryPromise: [natalEvidence]
          }
        },
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      });

      expect(result.rootEvidenceValidation.isValid).toBe(false);
      expect(result.rootEvidenceValidation.unresolved).toContainEqual({
        sourceOccurrenceId: 'dasha-occurrence-1',
        rootIdentityKey: 'natal-occurrence-1',
        code: 'ROOT_EVIDENCE_REFERENCE_UNRESOLVED'
      });
    });

    it('fails closed when canonical Career evidence reuses an occurrence ID', () => {
      const first: WeightedReasoningEvidence = {
        identityKey: 'semantic-a',
        evidenceId: 'duplicate-natal-occurrence',
        ruleId: 'RULE_A',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 1,
        weight: 3,
        statement: 'First fact',
        relatedEvidenceIds: [],
        sourceIds: []
      };
      const second: WeightedReasoningEvidence = {
        ...first,
        identityKey: 'semantic-b',
        ruleId: 'RULE_B',
        statement: 'Second fact'
      };

      expect(() => mapCanonicalCareerEvidence({
        natal: {
          ...createEmptyNatalAnalysis(),
          evidence: [first, second],
          reasoningTrace: {
            ...createEmptyNatalAnalysis().reasoningTrace,
            primaryPromise: [first, second]
          }
        },
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      })).toThrow(/Duplicate DomainEvidence occurrence ID detected: duplicate-natal-occurrence/);
    });

    describe('Finding 5: Table-driven eligibility matrix for checkDashaEvidenceMappable', () => {
      // Pin the eligibility matrix with exhaustive cartesian product test
      // This ensures the UNAVAILABLE-nonfatal / CONTRADICTORY-fatal contract is exhaustive
      // and catches silent reclassification of evidence mappability.

      const directions = ['SUPPORT', 'CHALLENGE', 'MIXED', 'NEUTRAL', 'UNAVAILABLE'] as const;
      const effects = ['ACTIVATES', 'PARTIALLY_ACTIVATES', 'CHALLENGES', 'DOES_NOT_ACTIVATE', 'UNKNOWN', 'INSUFFICIENT_DATA'] as const;
      const strengths = ['VERY_STRONG', 'STRONG', 'MODERATE', 'WEAK', 'VERY_WEAK', 'UNDETERMINED', 'MIXED'] as const;

      /**
       * IMPORTANT: This function forbids broadening the UNAVAILABLE path to discard contradictory records.
       * The contract is:
       * - UNAVAILABLE: producer indicates insufficient data (non-fatal, silently filtered)
       * - CONTRADICTORY: producer emits inconsistent data (fatal, must surface as diagnostic)
       * - MAPPABLE: valid evidence, should be emitted
       *
       * Do not change this function to allow contradictory records to be silently filtered as UNAVAILABLE.
       * Contradictory evidence represents a C9 contract violation and must be surfaced for observability.
       */
      function createTestEvidence(
        direction: typeof directions[number],
        effect: typeof effects[number],
        strength: typeof strengths[number]
      ): CareerDashaCanonicalEvidence {
        return {
          identityKey: `test-${direction}-${effect}-${strength}`,
          id: `test-${direction}-${effect}-${strength}`,
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect,
          direction: direction as ReasoningDirection,
          strength: strength as DomainStrength,
          statement: 'Test evidence',
          sourceIds: ['test-source'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['test-root']
          }
        };
      }

      // Test the full cartesian product of direction × effect × strength
      for (const direction of directions) {
        for (const effect of effects) {
          for (const strength of strengths) {
            const evidence = createTestEvidence(direction, effect, strength);
            const result = checkDashaEvidenceMappable(evidence);

            it(`checkDashaEvidenceMappable(${direction}, ${effect}, ${strength}) returns ${result.kind}`, () => {
              // Strength-based classification (condition 1)
              // VERY_WEAK is mappable (maps to WEAK); only UNDETERMINED and MIXED are unmappable
              if (strength === 'UNDETERMINED' || strength === 'MIXED') {
                expect(result.kind).toBe('UNAVAILABLE');
                if (result.kind === 'UNAVAILABLE') {
                  expect(result.reason).toBe('UNMAPPABLE_STRENGTH');
                }
                return;
              }

              // MIXED direction with effect validation (condition 2)
              if (direction === 'MIXED') {
                if (effect === 'PARTIALLY_ACTIVATES') {
                  expect(result.kind).toBe('MAPPABLE');
                } else {
                  expect(result.kind).toBe('CONTRADICTORY');
                  if (result.kind === 'CONTRADICTORY') {
                    const contradictoryResult = result as { kind: 'CONTRADICTORY'; reason: string };
                    expect(contradictoryResult.reason).toContain('MIXED direction');
                  }
                }
                return;
              }

              // Non-MIXED direction/effect consistency (condition 3)
              const polarity = direction === 'SUPPORT' ? 'SUPPORTING' : direction === 'CHALLENGE' ? 'CHALLENGING' : 'NEUTRAL';
              const provenanceEffect = effect === 'ACTIVATES' ? 'SUPPORT' : effect === 'CHALLENGES' ? 'CHALLENGE' : effect === 'PARTIALLY_ACTIVATES' ? 'SUPPORT' : 'NEUTRAL';

              // Undetermined activation effects cannot contradict direction polarity
              if ((effect === 'INSUFFICIENT_DATA' || effect === 'UNKNOWN') &&
                (polarity === 'SUPPORTING' || polarity === 'CHALLENGING')) {
                expect(result.kind).toBe('UNAVAILABLE');
                if (result.kind === 'UNAVAILABLE') {
                  expect(result.reason).toBe('UNDETERMINED_EFFECT');
                }
                return;
              }

              if (polarity === 'SUPPORTING' && (provenanceEffect === 'CHALLENGE' || provenanceEffect === 'NEUTRAL')) {
                expect(result.kind).toBe('CONTRADICTORY');
                if (result.kind === 'CONTRADICTORY') {
                  const contradictoryResult = result as { kind: 'CONTRADICTORY'; reason: string };
                  expect(contradictoryResult.reason).toContain('SUPPORTING polarity with contradictory effect');
                }
              } else if (polarity === 'CHALLENGING' && (provenanceEffect === 'SUPPORT' || provenanceEffect === 'NEUTRAL')) {
                expect(result.kind).toBe('CONTRADICTORY');
                if (result.kind === 'CONTRADICTORY') {
                  const contradictoryResult = result as { kind: 'CONTRADICTORY'; reason: string };
                  expect(contradictoryResult.reason).toContain('CHALLENGING polarity with contradictory effect');
                }
              } else {
                expect(result.kind).toBe('MAPPABLE');
              }
            });
          }
        }
      }
    });

    const projectionGridCases = [
      ['SUPPORT', 'ACTIVATES', 'MAPPABLE'],
      ['SUPPORT', 'INSUFFICIENT_DATA', 'UNAVAILABLE'],
      ['SUPPORT', 'UNKNOWN', 'UNAVAILABLE'],
      ['SUPPORT', 'CHALLENGES', 'CONTRADICTORY'],
      ['CHALLENGE', 'CHALLENGES', 'MAPPABLE'],
      ['CHALLENGE', 'INSUFFICIENT_DATA', 'UNAVAILABLE'],
      ['CHALLENGE', 'UNKNOWN', 'UNAVAILABLE'],
      ['CHALLENGE', 'ACTIVATES', 'CONTRADICTORY'],
      ['MIXED', 'PARTIALLY_ACTIVATES', 'MAPPABLE'],
      ['MIXED', 'INSUFFICIENT_DATA', 'CONTRADICTORY']
    ] as const;

    for (const [direction, effect, expectedKind] of projectionGridCases) {
      it(`${direction} × ${effect} projects as ${expectedKind}`, () => {
        const evidence: CareerDashaCanonicalEvidence = {
          identityKey: `grid-${direction}-${effect}`,
          id: `grid-record-${direction}-${effect}`,
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          role: 'PRIMARY_DRIVER',
          effect,
          direction: direction as ReasoningDirection,
          strength: 'WEAK',
          statement: 'Mappability grid case',
          sourceIds: [],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: []
          }
        };
        const dasha: CareerDashaCanonicalAnalysis = {
          ...createEmptyDashaAnalysis(),
          evidence: [evidence]
        };
        const result = mapCanonicalCareerEvidence({
          natal: createEmptyNatalAnalysis(),
          expression: createEmptyExpressionAnalysis(),
          dasha,
          d10: createEmptyD10Analysis(),
          finalSynthesis: createEmptyFinalSynthesis()
        });

        expect(checkDashaEvidenceMappable(evidence).kind).toBe(expectedKind);
        expect(result.evidence.some(item => item.identityKey === evidence.identityKey))
          .toBe(expectedKind === 'MAPPABLE');
        expect(result.contradictoryEvidence).toHaveLength(expectedKind === 'CONTRADICTORY' ? 1 : 0);
      });
    }

    it('excludes Dasha evidence with unmappable strength (UNDETERMINED, MIXED) without diagnostic; VERY_WEAK maps to WEAK', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-undetermined',
          id: 'dasha-undetermined-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'UNDETERMINED' as DomainStrength,
          statement: 'Undetermined strength',
          sourceIds: [],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: []
          }
        },
        {
          identityKey: 'dasha-very-weak',
          id: 'dasha-very-weak-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'VERY_WEAK' as DomainStrength,
          statement: 'Very weak strength',
          sourceIds: [],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: []
          }
        }
      ];

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'UNDETERMINED' as DomainStrength,
        dominantLevel: 'NONE',
        resolutionStatus: 'RESOLVED',
        md: createEmptyDashaPeriod('MD'),
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: [],
        statement: 'Dasha with unmappable strength'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // UNDETERMINED-strength evidence is excluded; VERY_WEAK maps to WEAK and is emitted
      const dashaResults = result.evidence.filter(e => e.phase === 'DASHA_ACTIVATION');
      expect(dashaResults).toHaveLength(1);
      expect(dashaResults[0].strength).toBe('WEAK');
      expect(dashaResults[0].sourceStrength).toBe('VERY_WEAK');

      // UNDETERMINED-strength evidence should NOT be converted to WEAK (Gate D fix)
      // The mapper contract requires unmappable strength to be excluded, not fabricated
      const undeterminedEvidence = result.evidence.filter(e => e.identityKey === 'dasha-undetermined');
      expect(undeterminedEvidence).toHaveLength(0);

      // Should NOT surface as contradictory diagnostic (unavailable ≠ contradictory per C9 contract)
      expect(result.contradictoryEvidence).toHaveLength(0);
    });

    it('omits UNAVAILABLE Dasha evidence from C11 canonical IDs without a fatal diagnostic', () => {
      const unavailableDashaEvidence: CareerDashaCanonicalEvidence = {
        identityKey: 'dasha-unavailable-only',
        id: 'dasha-unavailable-occurrence',
        level: 'MD',
        periodIdentityScope: 'UNSCOPED',
        role: 'PRIMARY_DRIVER',
        effect: 'ACTIVATES',
        direction: 'SUPPORT',
        strength: 'UNDETERMINED',
        statement: 'Unavailable evidence remains unknown',
        sourceIds: [],
        provenance: {
          source: 'C9_DASHA',
          activationLevel: 'MD',
          natalRootIds: []
        }
      };
      const dasha: CareerDashaCanonicalAnalysis = {
        ...createEmptyDashaAnalysis(),
        evidence: [unavailableDashaEvidence]
      };
      const natal = createEmptyNatalAnalysis();
      const expression = createEmptyExpressionAnalysis();
      const d10 = createEmptyD10Analysis();
      const c11 = buildCareerFinalAnalysis({ natal, expression, dasha, d10 });
      const mapped = mapCanonicalCareerEvidence({
        natal,
        expression,
        dasha,
        d10,
        finalSynthesis: c11
      });

      expect(c11.evidenceIds).not.toContain(unavailableDashaEvidence.identityKey);
      expect(c11.contradictoryDashaEvidence).toEqual([]);
      expect(mapped.evidence.some(item => item.identityKey === unavailableDashaEvidence.identityKey)).toBe(false);
      expect(mapped.contradictoryEvidence).toEqual([]);
    });
  });

  describe('D10 Evidence Mapping', () => {
    it('maps D10 evidence to VARGA_CONFIRMATION phase with CONFIRMATION role', () => {
      const d10Evidence: CareerD10CanonicalEvidence[] = [
        {
          identityKey: 'd10-identity-1',
          id: 'd10-evidence-1',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          d10Effect: 'QUALIFIES',
          d10Strength: 'STRONG',
          weight: 3,
          statement: 'D10 qualifies career potential',
          sourceIds: ['d10-source-1'],
          provenance: {
            source: 'C10_D10',
            ruleIds: ['RULE_D10_1'],
            sourceIds: ['d10-source-1'],
            natalRootIds: ['natal-root-1']
          },
          evidenceKind: 'OCCURRENCE'
        }
      ];

      const d10: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        d10Effect: 'QUALIFIES',
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        qualifiedDirection: 'SUPPORT',
        qualifiedStrength: 'STRONG',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: d10Evidence,
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: ['natal-root-1'],
        statement: 'D10 analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10,
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.phase).toBe('VARGA_CONFIRMATION');
      expect(evidence.source).toBe('D10');
      expect(evidence.role).toBe('CONFIRMATION');
      expect(evidence.polarity).toBe('SUPPORTING');
      expect(evidence.strength).toBe('STRONG');
      expect(evidence.identityKey).toBe('d10-identity-1');
      expect(evidence.rootEvidenceIds).toEqual(['natal-root-1']);
      expect(evidence.ruleId).toBe('RULE_D10_1');

      // D10 cannot establish natal promise (phase is VARGA_CONFIRMATION, not NATAL_PROMISE)
      expect(evidence.phase).not.toBe('NATAL_PROMISE');
    });

    it('Gate D: All D10 evidence is projected as OCCURRENCE to populate vargaConfirmations', () => {
      const d10Evidence: CareerD10CanonicalEvidence[] = [
        {
          identityKey: 'CAREER_D10:D10_DIRECTION:PRIMARY',
          id: 'd10-resolution-1',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          d10Effect: 'QUALIFIES',
          d10Strength: 'STRONG',
          weight: 3,
          statement: 'D10 resolution source (semantic engine source with _RESOLUTION suffix)',
          sourceIds: ['d10-source-1'],
          provenance: {
            source: 'C10_D10',
            ruleIds: ['C10_D10_DIRECTION_RESOLUTION'],
            sourceIds: ['d10-source-1'],
            natalRootIds: ['natal-root-1']
          },
          evidenceKind: 'OCCURRENCE'
        },
        {
          identityKey: 'd10-occurrence-1',
          id: 'd10-occurrence-1',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          d10Effect: 'QUALIFIES',
          d10Strength: 'STRONG',
          weight: 3,
          statement: 'D10 occurrence record',
          sourceIds: ['d10-source-2'],
          provenance: {
            source: 'C10_D10',
            ruleIds: ['RULE_D10_1'],
            sourceIds: ['d10-source-2'],
            natalRootIds: ['natal-root-1']
          },
          evidenceKind: 'OCCURRENCE'
        }
      ];

      const d10: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        d10Effect: 'QUALIFIES',
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        qualifiedDirection: 'SUPPORT',
        qualifiedStrength: 'STRONG',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: d10Evidence,
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: ['natal-root-1'],
        statement: 'D10 analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10,
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // Both OCCURRENCE records should be mapped to DomainEvidence
      expect(result.evidence).toHaveLength(2);

      // Verify the first OCCURRENCE record (resolution source) is mapped
      const resolutionEvidence = result.evidence.filter(e => e.identityKey === 'CAREER_D10:D10_DIRECTION:PRIMARY');
      expect(resolutionEvidence).toHaveLength(1);
      expect(resolutionEvidence[0].relatedEvidenceIds).toContain('d10-source-1');

      // Verify the second OCCURRENCE record is mapped
      const occurrenceEvidence = result.evidence.filter(e => e.identityKey === 'd10-occurrence-1');
      expect(occurrenceEvidence).toHaveLength(1);
    });

    it('D10 evidence uses sourceType VARGA with source D10 (P2-11D)', () => {
      const d10Evidence: CareerD10CanonicalEvidence[] = [
        {
          identityKey: 'd10-identity-1',
          id: 'd10-evidence-1',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          d10Effect: 'QUALIFIES',
          d10Strength: 'STRONG',
          weight: 3,
          statement: 'D10 qualifies career potential',
          sourceIds: ['d10-source-1'],
          provenance: {
            source: 'C10_D10',
            ruleIds: ['RULE_D10_1'],
            sourceIds: ['d10-source-1'],
            natalRootIds: ['natal-root-1']
          },
          evidenceKind: 'OCCURRENCE'
        }
      ];

      const d10: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        d10Effect: 'QUALIFIES',
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        qualifiedDirection: 'SUPPORT',
        qualifiedStrength: 'STRONG',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: d10Evidence,
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: ['natal-root-1'],
        statement: 'D10 analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10,
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      // P2-11D: D10 evidence uses sourceType: 'VARGA' to indicate divisional chart
      expect(evidence.sourceType).toBe('VARGA');
      // source indicates the specific divisional chart (D10)
      expect(evidence.source).toBe('D10');
    });

    it('missing provenance ruleIds leaves ruleId absent (no fabrication)', () => {
      const d10Evidence: CareerD10CanonicalEvidence[] = [
        {
          identityKey: 'd10-no-rule',
          id: 'd10-no-rule-1',
          role: 'SUPPORTING',
          direction: 'SUPPORT',
          d10Effect: 'QUALIFIES',
          d10Strength: 'MODERATE',
          weight: 2,
          statement: 'D10 evidence without ruleIds',
          sourceIds: ['d10-source-2'],
          provenance: {
            source: 'C10_D10',
            ruleIds: [], // Empty ruleIds
            sourceIds: ['d10-source-2'],
            natalRootIds: []
          },
          evidenceKind: 'OCCURRENCE'
        }
      ];

      const d10: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        d10Effect: 'QUALIFIES',
        d10Direction: 'SUPPORT',
        d10Strength: 'MODERATE',
        qualifiedDirection: 'SUPPORT',
        qualifiedStrength: 'MODERATE',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: d10Evidence,
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: [],
        statement: 'D10 without ruleIds'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10,
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      // No ruleId fabricated when provenance.ruleIds is empty
      expect(evidence.ruleId).toBeUndefined();
    });

    it('maps D10 evidence with VERY_WEAK strength to WEAK (weakest citable strength)', () => {
      const d10Evidence: CareerD10CanonicalEvidence[] = [
        {
          identityKey: 'd10-very-weak',
          id: 'd10-very-weak-1',
          role: 'SUPPORTING',
          direction: 'SUPPORT',
          d10Effect: 'QUALIFIES',
          d10Strength: 'VERY_WEAK',
          weight: 1,
          statement: 'Very weak D10 evidence',
          sourceIds: [],
          provenance: {
            source: 'C10_D10',
            ruleIds: [],
            sourceIds: [],
            natalRootIds: []
          },
          evidenceKind: 'OCCURRENCE'
        }
      ];

      const d10: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        d10Effect: 'QUALIFIES',
        d10Direction: 'SUPPORT',
        d10Strength: 'VERY_WEAK',
        qualifiedDirection: 'SUPPORT',
        qualifiedStrength: 'VERY_WEAK',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: d10Evidence,
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: [],
        statement: 'D10 with very weak strength'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10,
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // VERY_WEAK is real directional evidence: it maps to WEAK rather than being dropped
      const d10Results = result.evidence.filter(e => e.phase === 'VARGA_CONFIRMATION');
      expect(d10Results).toHaveLength(1);
      expect(d10Results[0].strength).toBe('WEAK');
      expect(d10Results[0].sourceStrength).toBe('VERY_WEAK');
    });
  });

  describe('Missing Layer Data', () => {
    it('missing-layer data yields no fabricated negative evidence', () => {
      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // Empty inputs should produce no evidence (not negative evidence)
      expect(result.evidence).toHaveLength(0);
    });
  });

  describe('Deduplication', () => {
    it('retains differing producer strengths as provenance when semantic evidence is deduplicated', () => {
      const first = createDomainEvidence({
        id: 'source-strength-occurrence-1',
        sourceType: 'STRUCTURAL',
        identityKey: 'source-strength-identity',
        strength: 'WEAK',
        sourceStrength: 'VERY_WEAK'
      });
      const second = createDomainEvidence({
        id: 'source-strength-occurrence-2',
        sourceType: 'STRUCTURAL',
        identityKey: 'source-strength-identity',
        strength: 'WEAK',
        sourceStrength: 'WEAK'
      });

      const [merged] = deduplicateCanonicalEvidence([first, second]).evidence;

      expect(merged.sourceStrength).toBeUndefined();
      expect(merged.sourceStrengths).toEqual(['VERY_WEAK', 'WEAK']);
    });

    it('duplicate semantic identity dedupes without weight inflation', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'duplicate-identity',
          evidenceId: 'duplicate-1',
          ruleId: 'RULE_DUPLICATE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 3,
          weight: 3,
          statement: 'Duplicate evidence',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'duplicate-identity',
          evidenceId: 'duplicate-2',
          ruleId: 'RULE_DUPLICATE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 2,
          weight: 2,
          statement: 'Duplicate evidence',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // Should deduplicate to one record
      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.identityKey).toBe('duplicate-identity');

      // Priority should be max (3), not sum (5)
      expect(evidence.priority).toBe(3);

      // Both sourceIds should be merged
      expect(evidence.relatedEvidenceIds).toContain('source-1');
      expect(evidence.relatedEvidenceIds).toContain('source-2');
    });

    it('multiple occurrences retain required sourceIds', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'multi-occurrence',
          evidenceId: 'multi-1',
          ruleId: 'RULE_MULTI',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Multi-occurrence evidence',
          relatedEvidenceIds: [],
          sourceIds: ['src-a', 'src-b']
        },
        {
          identityKey: 'multi-occurrence',
          evidenceId: 'multi-2',
          ruleId: 'RULE_MULTI',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Multi-occurrence evidence',
          relatedEvidenceIds: [],
          sourceIds: ['src-c', 'src-d']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      // All sourceIds should be present
      expect(evidence.relatedEvidenceIds).toContain('src-a');
      expect(evidence.relatedEvidenceIds).toContain('src-b');
      expect(evidence.relatedEvidenceIds).toContain('src-c');
      expect(evidence.relatedEvidenceIds).toContain('src-d');
      expect(evidence.relatedEvidenceIds).toHaveLength(4);
    });

    it('relatedEvidenceIds normalization preserves real source IDs (Gate D provenance)', () => {
      // Verify that normalizeSourceIds only normalizes delimiter format (colon→underscore)
      // and does not fabricate identity. The values should match actual upstream source IDs.
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      // Source IDs from C4 producer use colon delimiters (real upstream IDs)
      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'test-identity',
          evidenceId: 'evidence-1',
          ruleId: 'RULE_1',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT',
          strength: 'STRONG',
          priority: 1,
          weight: 3,
          statement: 'Test evidence',
          relatedEvidenceIds: [],
          sourceIds: ['CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:PRIMARY:SUPPORT:MODERATE:false']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      const evidence = result.evidence[0];

      // Collect all upstream source IDs from the input (before normalization)
      const upstreamSourceIds = new Set(
        mockEvidence.flatMap(e => e.sourceIds)
      );

      // Each emitted relatedEvidenceIds value should be a normalized version of an upstream source ID
      // This validates that normalization produces identifiers that correspond to real upstream IDs
      expect(evidence.relatedEvidenceIds).toHaveLength(1);
      const normalizedId = evidence.relatedEvidenceIds[0];

      // The normalized ID should be the colon→underscore version of an upstream source ID
      const expectedNormalized = 'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:PRIMARY:SUPPORT:MODERATE:false'.replace(/:/g, '_');
      expect(normalizedId).toBe(expectedNormalized);

      // Verify that the normalized ID corresponds to a real upstream source ID
      // The upstream source ID is the colon-delimited version, so we verify the set contains it
      const upstreamSourceId = 'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:PRIMARY:SUPPORT:MODERATE:false';
      expect(upstreamSourceIds.has(upstreamSourceId)).toBe(true);
    });
  });

  describe('Determinism', () => {
    it('input-order invariance: different input order produces same output', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence1: WeightedReasoningEvidence[] = [
        {
          identityKey: 'identity-a',
          evidenceId: 'ev-a',
          ruleId: 'RULE_A',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Evidence A',
          relatedEvidenceIds: [],
          sourceIds: ['src-a']
        },
        {
          identityKey: 'identity-b',
          evidenceId: 'ev-b',
          ruleId: 'RULE_B',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Evidence B',
          relatedEvidenceIds: [],
          sourceIds: ['src-b']
        }
      ];

      const mockEvidence2: WeightedReasoningEvidence[] = [
        mockEvidence1[1],
        mockEvidence1[0]
      ];

      const mockReasoningTrace1: ReasoningTrace = {
        primaryPromise: mockEvidence1,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const mockReasoningTrace2: ReasoningTrace = {
        primaryPromise: mockEvidence2,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal1: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence1,
        conflicts: [],
        reasoningTrace: mockReasoningTrace1
      };

      const natal2: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence2,
        conflicts: [],
        reasoningTrace: mockReasoningTrace2
      };

      const input1: CanonicalCareerEvidenceInput = {
        natal: natal1,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const input2: CanonicalCareerEvidenceInput = {
        natal: natal2,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result1 = mapCanonicalCareerEvidence(input1);
      const result2 = mapCanonicalCareerEvidence(input2);

      // Results should be identical (deterministic sort)
      expect(result1).toEqual(result2);
    });
  });

  describe('Identity Distinction', () => {
    it('distinct id, sourceIds, and ruleId are preserved as separate concepts', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'semantic-identity',
          evidenceId: 'occurrence-id-1',
          ruleId: 'RULE_SEMANTIC',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Evidence with distinct identities',
          relatedEvidenceIds: [],
          sourceIds: ['source-occurrence-a', 'source-occurrence-b']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      // id is the occurrence identifier
      expect(evidence.id).toBe('occurrence-id-1');

      // identityKey is the semantic identity
      expect(evidence.identityKey).toBe('semantic-identity');

      // ruleId is the rule identifier
      expect(evidence.ruleId).toBe('RULE_SEMANTIC');

      // sourceIds are in relatedEvidenceIds
      expect(evidence.relatedEvidenceIds).toContain('source-occurrence-a');
      expect(evidence.relatedEvidenceIds).toContain('source-occurrence-b');

      // All three are distinct
      expect(evidence.id).not.toBe(evidence.identityKey);
      expect(evidence.id).not.toBe(evidence.ruleId);
      expect(evidence.identityKey).not.toBe(evidence.ruleId);
    });
  });

  describe('C11 Reference Validation', () => {
    it('unknown C11 evidence references are handled explicitly (ignored)', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'test-identity',
          evidenceId: 'test-evidence-1',
          ruleId: 'RULE_TEST',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Test evidence',
          relatedEvidenceIds: [],
          sourceIds: ['src-1']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      // C11 has evidenceIds that don't match mapper output
      const finalSynthesis: CareerFinalSynthesisResult = {
        ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'SUPPORT',
        d10Direction: 'SUPPORT',
        d10Effect: 'QUALIFIES',
        dashaEffect: 'ACTIVATES',
        dashaDirection: 'SUPPORT',
        timingStatus: 'ACTIVE',
        transitDirection: 'NEUTRAL',
        currentPressure: 'NONE',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['unknown-evidence-id'], // Unknown reference
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['unknown-evidence-id'],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Final synthesis with unknown reference'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis
      };

      // Should not throw - unknown references are handled explicitly
      const result = mapCanonicalCareerEvidence(input);

      // Mapper should still produce its output
      expect(result.evidence).toHaveLength(1);
      expect(result.evidence[0].id).toBe('test-evidence-1');

      // Also test the exposed validation function
      const validationResult = validateC11References(result.evidence, finalSynthesis);
      expect(validationResult.unreferenced).toContain('test-identity');
      expect(validationResult.requiredMissing).toContain('unknown-evidence-id');
    });

    it('C11 evidenceId matching identityKey (not id) is treated as referenced', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'semantic-identity-1',
          evidenceId: 'occurrence-id-1',
          ruleId: 'RULE_TEST',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Test evidence',
          relatedEvidenceIds: [],
          sourceIds: ['src-1']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      // C11 has evidenceId that matches identityKey but not occurrence id
      const finalSynthesis: CareerFinalSynthesisResult = {
        ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'SUPPORT',
        d10Direction: 'SUPPORT',
        d10Effect: 'QUALIFIES',
        dashaEffect: 'ACTIVATES',
        dashaDirection: 'SUPPORT',
        timingStatus: 'ACTIVE',
        transitDirection: 'NEUTRAL',
        currentPressure: 'NONE',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['semantic-identity-1'], // Matches identityKey, not occurrence id
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['semantic-identity-1'],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Final synthesis with identityKey reference'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis
      };

      const result = mapCanonicalCareerEvidence(input);

      // Should not throw - identityKey match is valid
      expect(result.evidence).toHaveLength(1);
      expect(result.evidence[0].identityKey).toBe('semantic-identity-1');
      expect(result.evidence[0].id).toBe('occurrence-id-1');

      // Validation should show no missing/unreferenced since identityKey matches
      const validationResult = validateC11References(result.evidence, finalSynthesis);
      expect(validationResult.unreferenced).not.toContain('semantic-identity-1');
      expect(validationResult.requiredMissing).not.toContain('semantic-identity-1');
    });
  });

  describe('Dasha Evidence Mapping', () => {
    it('Dasha evidence has no fabricated ruleId (omitted when real ruleId does not exist)', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-identity-1',
          id: 'dasha-evidence-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Saturn MD activates career',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      // No ruleId or provenance should be present (CareerDashaCanonicalProvenance does not expose ruleId)
      expect(evidence.ruleId).toBeUndefined();
      expect(evidence.provenance).toBeUndefined();
    });

    it('Dasha evidence preserves sourceIds in relatedEvidenceIds', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-identity-1',
          id: 'dasha-evidence-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Saturn MD activates career',
          sourceIds: ['dasha-source-1', 'dasha-source-2'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.relatedEvidenceIds).toContain('dasha-source-1');
      expect(evidence.relatedEvidenceIds).toContain('dasha-source-2');
      expect(evidence.relatedEvidenceIds).toHaveLength(2);
    });

    it('Dasha polarity/effect consistency: throws on SUPPORTING with CHALLENGE effect', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-identity-1',
          id: 'dasha-evidence-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'CHALLENGES', // CHALLENGE effect
          direction: 'SUPPORT', // SUPPORT direction
          strength: 'STRONG' as DomainStrength,
          statement: 'Inconsistent Dasha evidence',
          sourceIds: [],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: []
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: assessCareerDashaPeriod({ level: 'MD' }),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'CHALLENGING',
        effect: 'CHALLENGES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'CHALLENGING',
        overallEffect: 'CHALLENGES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: [],
        statement: 'Dasha with inconsistency'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should filter (exclude) due to polarity/effect inconsistency (Gate D fix)
      const result = mapCanonicalCareerEvidence(input);
      const dashaEvidenceResult = result.evidence.filter(e => e.phase === 'DASHA_ACTIVATION');
      expect(dashaEvidenceResult).toHaveLength(0);
    });
  });

  describe('D10 MIXED Evidence Mapping', () => {
    it('D10 MIXED direction splits into SUPPORTING and CHALLENGING occurrences', () => {
      const d10Evidence: CareerD10CanonicalEvidence[] = [
        {
          identityKey: 'd10-mixed-1',
          id: 'd10-mixed-1',
          role: 'PRIMARY',
          direction: 'MIXED',
          d10Effect: 'QUALIFIES',
          d10Strength: 'MODERATE',
          weight: 2,
          statement: 'D10 mixed evidence',
          sourceIds: ['d10-source-1'],
          provenance: {
            source: 'C10_D10',
            ruleIds: ['RULE_D10_1'],
            sourceIds: ['d10-source-1'],
            natalRootIds: []
          },
          evidenceKind: 'OCCURRENCE'
        }
      ];

      const d10: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'MIXED',
        natalStrength: 'MODERATE',
        d10Effect: 'QUALIFIES',
        d10Direction: 'MIXED',
        d10Strength: 'MODERATE',
        qualifiedDirection: 'MIXED',
        qualifiedStrength: 'MODERATE',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: d10Evidence,
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: [],
        statement: 'D10 with MIXED direction'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10,
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // MIXED should split into two occurrences
      const mixedEvidence = result.evidence.filter(e => e.identityKey === 'd10-mixed-1');
      expect(mixedEvidence).toHaveLength(2);

      const supporting = mixedEvidence.find(e => e.polarity === 'SUPPORTING');
      const challenging = mixedEvidence.find(e => e.polarity === 'CHALLENGING');

      expect(supporting).toBeDefined();
      expect(challenging).toBeDefined();

      // Both share the same identityKey
      expect(supporting!.identityKey).toBe('d10-mixed-1');
      expect(challenging!.identityKey).toBe('d10-mixed-1');

      // Both have MIXED provenance effect
      expect(supporting!.provenance?.effect).toBe('MIXED');
      expect(challenging!.provenance?.effect).toBe('MIXED');
    });
  });

  describe('Expression Strength Mapping', () => {
    it('throws on unexpected CareerExpressionStrength value', () => {
      const expressionEvidence: CareerExpressionEvidence[] = [
        {
          id: 'expr-evidence-1',
          mode: 'TECHNICAL_SPECIALIZATION',
          role: 'PLANETARY',
          statement: 'Technical specialization indicated by Mercury',
          weight: 2,
          planets: [Planet.MERCURY],
          houses: [6, 10]
        }
      ];

      const expression: CareerExpression = {
        mode: 'TECHNICAL_SPECIALIZATION',
        direction: 'SUPPORTED',
        // Use type assertion to simulate invalid runtime value
        strength: 'INVALID_STRENGTH' as CareerExpressionStrength,
        evidence: expressionEvidence,
        supportingEvidenceIds: ['expr-evidence-1'],
        statement: 'Technical specialization expression',
        conditional: false
      };

      const expressionAnalysis: CareerExpressionAnalysis = {
        expressions: [expression],
        primaryExpression: expression,
        statement: 'Expression analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: expressionAnalysis,
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should throw due to unexpected strength value
      expect(() => mapCanonicalCareerEvidence(input)).toThrow('Unexpected CareerExpressionStrength value');
    });

    it('expression UNAVAILABLE strength excludes record (returns null)', () => {
      const expressionEvidence: CareerExpressionEvidence[] = [
        {
          id: 'expr-evidence-1',
          mode: 'TECHNICAL_SPECIALIZATION',
          role: 'PLANETARY',
          statement: 'Technical specialization indicated by Mercury',
          weight: 2,
          planets: [Planet.MERCURY],
          houses: [6, 10]
        }
      ];

      const expression: CareerExpression = {
        mode: 'TECHNICAL_SPECIALIZATION',
        direction: 'SUPPORTED',
        strength: 'UNAVAILABLE', // Unavailable strength
        evidence: expressionEvidence,
        supportingEvidenceIds: ['expr-evidence-1'],
        statement: 'Technical specialization expression',
        conditional: false
      };

      const expressionAnalysis: CareerExpressionAnalysis = {
        expressions: [expression],
        primaryExpression: expression,
        statement: 'Expression analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: expressionAnalysis,
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // UNAVAILABLE strength should exclude the record
      expect(result.evidence).toHaveLength(0);
    });
  });



  describe('Deduplication Field Disagreement', () => {
    it('throws on strength disagreement in dedup', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'disagree-identity',
          evidenceId: 'disagree-1',
          ruleId: 'RULE_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'First occurrence',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'disagree-identity',
          evidenceId: 'disagree-2',
          ruleId: 'RULE_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection, // Same direction
          strength: 'WEAK', // Different strength
          priority: 1,
          weight: 2,
          statement: 'Second occurrence',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should throw due to strength disagreement
      expect(() => mapCanonicalCareerEvidence(input)).toThrow('Semantic field disagreement');
    });
  });

  describe('Missing Identity Key Policy', () => {
    it('records without identityKey are emitted as separate non-deduplicable items', () => {
      // Direct unit test of the dedup helper's no-identityKey branch
      // Construct two DomainEvidence records with identityKey: undefined
      // Make them otherwise merge-compatible (same statement, ruleId, etc.)
      // Use distinct ids since identityKey is absent
      const evidence1 = createDomainEvidence({
        id: 'no-identity-1',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Evidence without identityKey',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        ruleId: 'RULE_NO_IDENTITY',
        relatedEvidenceIds: ['src-1'],
        // identityKey is intentionally undefined
      });

      const evidence2 = createDomainEvidence({
        id: 'no-identity-2',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Evidence without identityKey',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        ruleId: 'RULE_NO_IDENTITY',
        relatedEvidenceIds: ['src-2'],
        // identityKey is intentionally undefined
      });

      const { evidence: result } = deduplicateCanonicalEvidence([evidence1, evidence2]);

      // Both should survive as separate output items (not merged)
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('no-identity-1');
      expect(result[1].id).toBe('no-identity-2');
      expect(result[0].identityKey).toBeUndefined();
      expect(result[1].identityKey).toBeUndefined();
    });

    it('records with unique identityKeys are preserved as separate items', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'unique-identity-1',
          evidenceId: 'unique-1',
          ruleId: 'RULE_UNIQUE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Evidence with unique identityKey',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'unique-identity-2',
          evidenceId: 'unique-2',
          ruleId: 'RULE_UNIQUE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Another evidence with unique identityKey',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // Both records should be preserved separately (different identityKeys)
      expect(result.evidence).toHaveLength(2);
      expect(result.evidence[0].id).toBe('unique-1');
      expect(result.evidence[1].id).toBe('unique-2');
    });
  });

  describe('Immutability', () => {
    it('Dasha evidence has no fabricated ruleId (omitted when real ruleId does not exist)', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-identity-1',
          id: 'dasha-evidence-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Saturn MD activates career',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      // No ruleId or provenance should be present (CareerDashaCanonicalProvenance does not expose ruleId)
      expect(evidence.ruleId).toBeUndefined();
      expect(evidence.provenance).toBeUndefined();
    });

    it('Dasha evidence preserves sourceIds in relatedEvidenceIds', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-identity-1',
          id: 'dasha-evidence-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Saturn MD activates career',
          sourceIds: ['dasha-source-1', 'dasha-source-2'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      expect(evidence.relatedEvidenceIds).toContain('dasha-source-1');
      expect(evidence.relatedEvidenceIds).toContain('dasha-source-2');
      expect(evidence.relatedEvidenceIds).toHaveLength(2);
    });

    it('Dasha polarity/effect consistency: throws on SUPPORTING with CHALLENGE effect', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-identity-1',
          id: 'dasha-evidence-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'CHALLENGES', // CHALLENGE effect
          direction: 'SUPPORT', // SUPPORT direction
          strength: 'STRONG' as DomainStrength,
          statement: 'Inconsistent Dasha evidence',
          sourceIds: [],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: []
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: assessCareerDashaPeriod({ level: 'MD' }),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'CHALLENGING',
        effect: 'CHALLENGES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'CHALLENGING',
        overallEffect: 'CHALLENGES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: [],
        statement: 'Dasha with inconsistency'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should filter (exclude) due to polarity/effect inconsistency (Gate D fix)
      const result = mapCanonicalCareerEvidence(input);
      const dashaEvidenceResult = result.evidence.filter(e => e.phase === 'DASHA_ACTIVATION');
      expect(dashaEvidenceResult).toHaveLength(0);
    });
  });

  describe('D10 MIXED Evidence Mapping', () => {
    it('D10 MIXED direction splits into SUPPORTING and CHALLENGING occurrences', () => {
      const d10Evidence: CareerD10CanonicalEvidence[] = [
        {
          identityKey: 'd10-mixed-1',
          id: 'd10-mixed-1',
          role: 'PRIMARY',
          direction: 'MIXED',
          d10Effect: 'QUALIFIES',
          d10Strength: 'MODERATE',
          weight: 2,
          statement: 'D10 mixed evidence',
          sourceIds: ['d10-source-1'],
          provenance: {
            source: 'C10_D10',
            ruleIds: ['RULE_D10_1'],
            sourceIds: ['d10-source-1'],
            natalRootIds: []
          },
          evidenceKind: 'OCCURRENCE'
        }
      ];

      const d10: CareerD10CanonicalAnalysis = {
        availability: 'AVAILABLE',
        natalDirection: 'MIXED',
        natalStrength: 'MODERATE',
        d10Effect: 'QUALIFIES',
        d10Direction: 'MIXED',
        d10Strength: 'MODERATE',
        qualifiedDirection: 'MIXED',
        qualifiedStrength: 'MODERATE',
        natalPromisePreserved: true,
        relationship: 'REINFORCES',
        evidence: d10Evidence,
        conflicts: [],
        expressionQualifications: [],
        rootEvidenceIds: [],
        statement: 'D10 with MIXED direction'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10,
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // MIXED should split into two occurrences
      const mixedEvidence = result.evidence.filter(e => e.identityKey === 'd10-mixed-1');
      expect(mixedEvidence).toHaveLength(2);

      const supporting = mixedEvidence.find(e => e.polarity === 'SUPPORTING');
      const challenging = mixedEvidence.find(e => e.polarity === 'CHALLENGING');

      expect(supporting).toBeDefined();
      expect(challenging).toBeDefined();

      // Both share the same identityKey
      expect(supporting!.identityKey).toBe('d10-mixed-1');
      expect(challenging!.identityKey).toBe('d10-mixed-1');

      // Both have MIXED provenance effect
      expect(supporting!.provenance?.effect).toBe('MIXED');
      expect(challenging!.provenance?.effect).toBe('MIXED');
    });
  });

  describe('Expression Strength Mapping', () => {
    it('throws on unexpected CareerExpressionStrength value', () => {
      const expressionEvidence: CareerExpressionEvidence[] = [
        {
          id: 'expr-evidence-1',
          mode: 'TECHNICAL_SPECIALIZATION',
          role: 'PLANETARY',
          statement: 'Technical specialization indicated by Mercury',
          weight: 2,
          planets: [Planet.MERCURY],
          houses: [6, 10]
        }
      ];

      const expression: CareerExpression = {
        mode: 'TECHNICAL_SPECIALIZATION',
        direction: 'SUPPORTED',
        // Use type assertion to simulate invalid runtime value
        strength: 'INVALID_STRENGTH' as CareerExpressionStrength,
        evidence: expressionEvidence,
        supportingEvidenceIds: ['expr-evidence-1'],
        statement: 'Technical specialization expression',
        conditional: false
      };

      const expressionAnalysis: CareerExpressionAnalysis = {
        expressions: [expression],
        primaryExpression: expression,
        statement: 'Expression analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: expressionAnalysis,
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should throw due to unexpected strength value
      expect(() => mapCanonicalCareerEvidence(input)).toThrow('Unexpected CareerExpressionStrength value');
    });

    it('expression UNAVAILABLE strength excludes record (returns null)', () => {
      const expressionEvidence: CareerExpressionEvidence[] = [
        {
          id: 'expr-evidence-1',
          mode: 'TECHNICAL_SPECIALIZATION',
          role: 'PLANETARY',
          statement: 'Technical specialization indicated by Mercury',
          weight: 2,
          planets: [Planet.MERCURY],
          houses: [6, 10]
        }
      ];

      const expression: CareerExpression = {
        mode: 'TECHNICAL_SPECIALIZATION',
        direction: 'SUPPORTED',
        strength: 'UNAVAILABLE', // Unavailable strength
        evidence: expressionEvidence,
        supportingEvidenceIds: ['expr-evidence-1'],
        statement: 'Technical specialization expression',
        conditional: false
      };

      const expressionAnalysis: CareerExpressionAnalysis = {
        expressions: [expression],
        primaryExpression: expression,
        statement: 'Expression analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: expressionAnalysis,
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // UNAVAILABLE strength should exclude the record
      expect(result.evidence).toHaveLength(0);
    });
  });



  describe('Deduplication Field Disagreement', () => {
    it('throws on strength disagreement in dedup', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'disagree-identity',
          evidenceId: 'disagree-1',
          ruleId: 'RULE_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'First occurrence',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'disagree-identity',
          evidenceId: 'disagree-2',
          ruleId: 'RULE_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection, // Same direction
          strength: 'WEAK', // Different strength
          priority: 1,
          weight: 2,
          statement: 'Second occurrence',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should throw due to strength disagreement
      expect(() => mapCanonicalCareerEvidence(input)).toThrow('Semantic field disagreement');
    });
  });

  describe('Immutability', () => {
    it('output array and records are deeply frozen', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'test-identity',
          evidenceId: 'test-evidence-1',
          ruleId: 'RULE_TEST',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Test evidence',
          relatedEvidenceIds: [],
          sourceIds: ['src-1']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      // Output array should be frozen
      expect(Object.isFrozen(result.evidence)).toBe(true);

      // Each record should be frozen
      for (const evidence of result.evidence) {
        expect(Object.isFrozen(evidence)).toBe(true);
      }
    });
  });

  describe('Deduplication Field Disagreement Extended', () => {
    it('throws on mixed group with non-polarity field disagreement (statement)', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'MIXED',
        strength: 'MODERATE',
        primarySupport: 5,
        primaryChallenge: 5,
        supportingSupport: 2,
        supportingChallenge: 2,
        challengingSupport: 2,
        challengingChallenge: 2,
        mixedWeight: 5,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'mixed-disagree-statement',
          evidenceId: 'mixed-disagree-1',
          ruleId: 'RULE_MIXED_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'MIXED' as ReasoningDirection,
          strength: 'MODERATE',
          priority: 2,
          weight: 3,
          statement: 'First statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'mixed-disagree-statement',
          evidenceId: 'mixed-disagree-2',
          ruleId: 'RULE_MIXED_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'MIXED' as ReasoningDirection,
          strength: 'MODERATE',
          priority: 2,
          weight: 3,
          statement: 'Different statement', // Different statement - should throw
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'MIXED' as ReasoningDirection,
        strength: 'MODERATE' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should throw due to statement disagreement in MIXED group
      expect(() => mapCanonicalCareerEvidence(input)).toThrow('Semantic field disagreement');
    });

    it('throws on same identityKey with different house (conflicting field)', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'conflicting-house',
          evidenceId: 'conflicting-1',
          ruleId: 'RULE_CONFLICT',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Same statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'conflicting-house',
          evidenceId: 'conflicting-2',
          ruleId: 'RULE_CONFLICT',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Same statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // First verify this works when house values are the same (both undefined)
      const result1 = mapCanonicalCareerEvidence(input);
      expect(result1.evidence).toHaveLength(1); // Should dedup successfully

      // Now test with Dasha where timing/planet can differ
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'conflicting-house-dasha',
          id: 'dasha-conflicting-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Saturn MD activates career',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        },
        {
          identityKey: 'conflicting-house-dasha',
          id: 'dasha-conflicting-2',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.JUPITER, // Different planet - should throw
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Saturn MD activates career', // Same statement
          sourceIds: ['dasha-source-2'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: assessCareerDashaPeriod({ level: 'MD' }),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha with conflicting planet'
      };

      const input2: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should throw due to planet disagreement (planet is part of timing in Dasha)
      expect(() => mapCanonicalCareerEvidence(input2)).toThrow('Semantic field disagreement');
    });

    it('throws on mixed group with non-polarity field disagreement (timing)', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'mixed-disagree-timing',
          id: 'mixed-timing-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'PARTIALLY_ACTIVATES',
          direction: 'MIXED' as ReasoningDirection,
          strength: 'MODERATE' as DomainStrength,
          statement: 'Saturn MD mixed activation',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        },
        {
          identityKey: 'mixed-disagree-timing',
          id: 'mixed-timing-2',
          level: 'AD', // Different level - should throw
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'PARTIALLY_ACTIVATES',
          direction: 'MIXED' as ReasoningDirection,
          strength: 'MODERATE' as DomainStrength,
          statement: 'Saturn MD mixed activation',
          sourceIds: ['dasha-source-2'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'AD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: assessCareerDashaPeriod({ level: 'MD' }),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'MIXED',
        effect: 'PARTIALLY_ACTIVATES',
        direction: 'MIXED' as ReasoningDirection,
        strength: 'MODERATE' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'MIXED',
        overallEffect: 'PARTIALLY_ACTIVATES',
        overallDirection: 'MIXED' as ReasoningDirection,
        overallStrength: 'MODERATE' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha with MIXED timing disagreement'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Should throw due to timing disagreement in MIXED group
      expect(() => mapCanonicalCareerEvidence(input)).toThrow('Semantic field disagreement');
    });

    it('throws on statement disagreement in dedup (input-order invariant)', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence1: WeightedReasoningEvidence[] = [
        {
          identityKey: 'disagree-statement',
          evidenceId: 'disagree-1',
          ruleId: 'RULE_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'First statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'disagree-statement',
          evidenceId: 'disagree-2',
          ruleId: 'RULE_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Different statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockEvidence2: WeightedReasoningEvidence[] = [
        mockEvidence1[1],
        mockEvidence1[0]
      ];

      const mockReasoningTrace1: ReasoningTrace = {
        primaryPromise: mockEvidence1,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const mockReasoningTrace2: ReasoningTrace = {
        primaryPromise: mockEvidence2,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal1: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence1,
        conflicts: [],
        reasoningTrace: mockReasoningTrace1
      };

      const natal2: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence2,
        conflicts: [],
        reasoningTrace: mockReasoningTrace2
      };

      const input1: CanonicalCareerEvidenceInput = {
        natal: natal1,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const input2: CanonicalCareerEvidenceInput = {
        natal: natal2,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Both should throw due to statement disagreement, regardless of order
      expect(() => mapCanonicalCareerEvidence(input1)).toThrow('Semantic field disagreement');
      expect(() => mapCanonicalCareerEvidence(input2)).toThrow('Semantic field disagreement');
    });

    it('allows ruleId disagreement in dedup (multi-rule/multi-provenance groups)', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence1: WeightedReasoningEvidence[] = [
        {
          identityKey: 'disagree-rule',
          evidenceId: 'disagree-1',
          ruleId: 'RULE_A',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Same statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'disagree-rule',
          evidenceId: 'disagree-2',
          ruleId: 'RULE_B',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Same statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockEvidence2: WeightedReasoningEvidence[] = [
        mockEvidence1[1],
        mockEvidence1[0]
      ];

      const mockReasoningTrace1: ReasoningTrace = {
        primaryPromise: mockEvidence1,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const mockReasoningTrace2: ReasoningTrace = {
        primaryPromise: mockEvidence2,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal1: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence1,
        conflicts: [],
        reasoningTrace: mockReasoningTrace1
      };

      const natal2: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence2,
        conflicts: [],
        reasoningTrace: mockReasoningTrace2
      };

      const input1: CanonicalCareerEvidenceInput = {
        natal: natal1,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const input2: CanonicalCareerEvidenceInput = {
        natal: natal2,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // ruleId disagreement is now allowed (multi-rule/multi-provenance groups)
      // The continuity validator will report PROVENANCE_DISAGREEMENT issues
      // but deduplication will not throw
      const result1 = mapCanonicalCareerEvidence(input1);
      const result2 = mapCanonicalCareerEvidence(input2);

      // Both should succeed (ruleId disagreement is allowed)
      expect(result1.evidence).toBeDefined();
      expect(result2.evidence).toBeDefined();
    });

    it('throws on sourceType disagreement in dedup (input-order invariant)', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence1: WeightedReasoningEvidence[] = [
        {
          identityKey: 'disagree-source',
          evidenceId: 'disagree-1',
          ruleId: 'RULE_DISAGREE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Same statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'disagree-source',
          evidenceId: 'disagree-2',
          ruleId: 'RULE_DISAGREE',
          layer: 'YOGA',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Same statement',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockEvidence2: WeightedReasoningEvidence[] = [
        mockEvidence1[1],
        mockEvidence1[0]
      ];

      const mockReasoningTrace1: ReasoningTrace = {
        primaryPromise: mockEvidence1,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const mockReasoningTrace2: ReasoningTrace = {
        primaryPromise: mockEvidence2,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal1: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence1,
        conflicts: [],
        reasoningTrace: mockReasoningTrace1
      };

      const natal2: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence2,
        conflicts: [],
        reasoningTrace: mockReasoningTrace2
      };

      const input1: CanonicalCareerEvidenceInput = {
        natal: natal1,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const input2: CanonicalCareerEvidenceInput = {
        natal: natal2,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      // Both should throw due to sourceType disagreement (different layers), regardless of order
      expect(() => mapCanonicalCareerEvidence(input1)).toThrow('Semantic field disagreement');
      expect(() => mapCanonicalCareerEvidence(input2)).toThrow('Semantic field disagreement');
    });
  });

  describe('Dasha Double-Counting Guard', () => {
    it('canonical C9 evidence carries source === DASHA and phase === DASHA_ACTIVATION for exclusion from natal scoring', () => {
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-identity-1',
          id: 'dasha-evidence-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SATURN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Saturn MD activates career',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-root-1']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha analysis complete'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: createEmptyNatalAnalysis(),
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.evidence).toHaveLength(1);
      const evidence = result.evidence[0];

      // Canonical C9 evidence must carry source === 'DASHA' for exclusion from natal scoring
      expect(evidence.source).toBe('DASHA');

      // Canonical C9 evidence must carry phase === 'DASHA_ACTIVATION' for exclusion from natal scoring
      expect(evidence.phase).toBe('DASHA_ACTIVATION');

      // synthesizeCareerManifestations/resolveManifestation excludes source === 'DASHA' from natal scoring
      // This ensures Dasha evidence contributes zero to natal manifestation scoring (timing-only contribution)
    });

    it('regression test: canonical C9 evidence contributes zero to natal manifestation scoring (no double-counting)', () => {
      // This test restores the deleted expect(synWithDasha).toEqual(synWithoutDasha) assertion
      // by proving that canonical DASHA-sourced evidence does not affect natal manifestation synthesis

      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const natalEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'natal-10h-strong',
          evidenceId: 'natal-10h-1',
          ruleId: 'CAREER_10H_STRONG_001',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: '10th house strong',
          relatedEvidenceIds: [],
          sourceIds: ['natal-source-1']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: natalEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: natalEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      // Case 1: Natal-only evidence (no Dasha)
      const inputWithoutDasha: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const evidenceWithoutDasha = mapCanonicalCareerEvidence(inputWithoutDasha);

      // Case 2: Natal + Dasha evidence
      const dashaEvidence: CareerDashaCanonicalEvidence[] = [
        {
          identityKey: 'dasha-sun-md',
          id: 'dasha-sun-1',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          planet: Planet.SUN,
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          statement: 'Sun MD activates career',
          sourceIds: ['dasha-source-1'],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: ['natal-10h-strong']
          }
        }
      ];

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        assessment: makeFullyAssessedPeriod('MD'),
        level: 'MD',
        planet: Planet.SUN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'SUPPORTIVE',
        effect: 'ACTIVATES',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Sun MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'SUPPORTIVE',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: createEmptyDashaPeriod('AD'),
        pd: createEmptyDashaPeriod('PD'),
        evidence: dashaEvidence,
        rootEvidenceIds: ['natal-10h-strong'],
        statement: 'Dasha with Sun MD'
      };

      const inputWithDasha: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha,
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const evidenceWithDasha = mapCanonicalCareerEvidence(inputWithDasha);

      // Verify that adding Dasha evidence increases total evidence count
      expect(evidenceWithDasha.evidence.length).toBe(evidenceWithoutDasha.evidence.length + 1);

      // Verify canonical Dasha evidence has source === 'DASHA' and phase === 'DASHA_ACTIVATION'
      const dashaItem = evidenceWithDasha.evidence.find(e => e.source === 'DASHA');
      expect(dashaItem).toBeDefined();
      expect(dashaItem!.phase).toBe('DASHA_ACTIVATION');

      // Test that Dasha evidence does not affect natal manifestation scoring
      const synWithoutDasha = resolveManifestation('LEADERSHIP', evidenceWithoutDasha.evidence);
      const synWithDasha = resolveManifestation('LEADERSHIP', evidenceWithDasha.evidence);

      // Natal support should be identical (Dasha excluded from natal scoring)
      expect(synWithDasha.natalSupport).toBe(synWithoutDasha.natalSupport);

      // Natal factors should be identical (Dasha excluded from natal factors)
      const natalFactorsWithoutDasha = synWithoutDasha.factors.filter(f => f.source === 'NATAL');
      const natalFactorsWithDasha = synWithDasha.factors.filter(f => f.source === 'NATAL');
      expect(natalFactorsWithDasha).toEqual(natalFactorsWithoutDasha);

      // Status should be identical (no double-counting)
      expect(synWithDasha.status).toBe(synWithoutDasha.status);
    });
  });

  describe('Direction Mapping Exhaustiveness', () => {
    it('unsupported ReasoningDirection value throws error in mapDirectionToPolarity', () => {
      // Use type assertion to bypass compiler check for invalid runtime value
      const invalidDirection = 'INVALID_DIRECTION' as ReasoningDirection;

      expect(() => {
        // Import the mapper function and test it directly
        // Since we can't call it directly from here, we'll test through the main mapper
        const mockStructural: CareerStructuralReasoning = {
          direction: 'SUPPORT',
          strength: 'STRONG',
          primarySupport: 10,
          primaryChallenge: 2,
          supportingSupport: 5,
          supportingChallenge: 1,
          challengingSupport: 1,
          challengingChallenge: 3,
          mixedWeight: 0,
          evidence: [],
          primaryEvidenceIds: [],
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          conflicts: [],
          statement: 'Test structural'
        };

        const mockEvidence: WeightedReasoningEvidence[] = [
          {
            identityKey: 'test-identity',
            evidenceId: 'test-evidence-1',
            ruleId: 'RULE_TEST',
            layer: 'PRIMARY_PROMISE',
            direction: invalidDirection, // Invalid direction
            strength: 'STRONG',
            priority: 1,
            weight: 2,
            statement: 'Test evidence',
            relatedEvidenceIds: [],
            sourceIds: ['src-1']
          }
        ];

        const mockReasoningTrace: ReasoningTrace = {
          primaryPromise: mockEvidence,
          secondarySupport: [],
          modifiers: [],
          yogas: [],
          varga: [],
          dasha: [],
          transit: []
        };

        const natal: CareerNatalAnalysis = {
          structural: mockStructural,
          relevance: [],
          condition: [],
          lordRelationships: [],
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG' as DomainStrength,
          evidence: mockEvidence,
          conflicts: [],
          reasoningTrace: mockReasoningTrace
        };

        const input: CanonicalCareerEvidenceInput = {
          natal,
          expression: createEmptyExpressionAnalysis(),
          dasha: createEmptyDashaAnalysis(),
          d10: createEmptyD10Analysis(),
          finalSynthesis: createEmptyFinalSynthesis()
        };

        mapCanonicalCareerEvidence(input);
      }).toThrow('Unexpected ReasoningDirection value');
    });
  });

  describe('P2-11C Fix: Adapter Semantics and Provenance', () => {
    it('adapter returns empty array for canonical ruleIds (lacks semantic depth for legacy rules)', () => {
      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'CAREER_STRUCTURAL_10:11:COMMON_LORD:SUN:SATURN:PRIMARY:SUPPORT:STRONG:false',
          evidenceId: 'CAREER_STRUCTURAL_10:11:COMMON_LORD:SUN:SATURN:PRIMARY:SUPPORT:STRONG:false',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT',
          strength: 'STRONG',
          priority: 3,
          weight: 3,
          ruleId: 'CAREER_STRUCTURAL_10:11:COMMON_LORD:SUN:SATURN:PRIMARY:SUPPORT:STRONG:false',
          sourceIds: ['source-1'],
          relatedEvidenceIds: ['source-1'],
          statement: 'Test evidence'
        }
      ];

      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: [],
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);
      const evidence = result.evidence;

      expect(evidence).toHaveLength(1);
      const evidenceItem = evidence[0];

      // Verify canonical ruleId is preserved
      expect(evidenceItem.ruleId).toBe('CAREER_STRUCTURAL_10:11:COMMON_LORD:SUN:SATURN:PRIMARY:SUPPORT:STRONG:false');

      // Verify provenance.ruleId is canonical (not adapted)
      expect(evidenceItem.provenance?.ruleId).toBe('CAREER_STRUCTURAL_10:11:COMMON_LORD:SUN:SATURN:PRIMARY:SUPPORT:STRONG:false');

      // Verify manifestationRuleIds is undefined (adapter returns empty array)
      expect(evidenceItem.manifestationRuleIds).toBeUndefined();
    });

    it('canonical ruleId and provenance.ruleId remain CAREER_STRUCTURAL_* after mapping', () => {
      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'test-identity',
          evidenceId: 'evidence-1',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT',
          strength: 'STRONG',
          priority: 3,
          weight: 3,
          ruleId: 'CAREER_STRUCTURAL_test_value',
          sourceIds: ['source-1'],
          relatedEvidenceIds: ['source-1'],
          statement: 'Test evidence'
        }
      ];

      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: [],
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);
      const evidence = result.evidence;

      expect(evidence).toHaveLength(1);
      const evidenceItem = evidence[0];

      // Verify canonical ruleId is preserved on DomainEvidence
      expect(evidenceItem.ruleId).toBe('CAREER_STRUCTURAL_test_value');

      // Verify canonical ruleId is preserved in provenance
      expect(evidenceItem.provenance?.ruleId).toBe('CAREER_STRUCTURAL_test_value');
    });

    it('manifestation applicability is carried in separate manifestationRuleIds field', () => {
      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'test-identity',
          evidenceId: 'evidence-1',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT',
          strength: 'STRONG',
          priority: 3,
          weight: 3,
          ruleId: 'CAREER_STRUCTURAL_test_value',
          sourceIds: ['source-1'],
          relatedEvidenceIds: ['source-1'],
          statement: 'Test evidence'
        }
      ];

      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: [],
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis: createEmptyFinalSynthesis()
      };

      const result = mapCanonicalCareerEvidence(input);
      const evidence = result.evidence;

      expect(evidence).toHaveLength(1);
      const evidenceItem = evidence[0];

      // For canonical evidence, manifestationRuleIds should be undefined (adapter returns empty)
      expect(evidenceItem.manifestationRuleIds).toBeUndefined();
    });
  });
});

// Helper functions to create test fixtures

function createEmptyNatalAnalysis(): CareerNatalAnalysis {
  const mockStructural: CareerStructuralReasoning = {
    direction: 'NEUTRAL',
    strength: 'UNDETERMINED',
    primarySupport: 0,
    primaryChallenge: 0,
    supportingSupport: 0,
    supportingChallenge: 0,
    challengingSupport: 0,
    challengingChallenge: 0,
    mixedWeight: 0,
    evidence: [],
    primaryEvidenceIds: [],
    supportingEvidenceIds: [],
    challengingEvidenceIds: [],
    conflicts: [],
    statement: 'No structural data'
  };

  const mockReasoningTrace: ReasoningTrace = {
    primaryPromise: [],
    secondarySupport: [],
    modifiers: [],
    yogas: [],
    varga: [],
    dasha: [],
    transit: []
  };

  return {
    structural: mockStructural,
    relevance: [],
    condition: [],
    lordRelationships: [],
    direction: 'NEUTRAL' as ReasoningDirection,
    strength: 'UNDETERMINED' as DomainStrength,
    evidence: [],
    conflicts: [],
    reasoningTrace: mockReasoningTrace
  };
}

function createEmptyExpressionAnalysis(): CareerExpressionAnalysis {
  return {
    expressions: [],
    primaryExpression: undefined,
    statement: 'No expression data'
  };
}

function createEmptyDashaPeriod(level: 'MD' | 'AD' | 'PD'): CareerDashaCanonicalPeriod {
  return {
    level,
    assessment: assessCareerDashaPeriod({ level }),
    role: 'TRIGGER',
    semanticStatus: 'UNAVAILABLE',
    effect: 'UNKNOWN',
    direction: 'NEUTRAL' as ReasoningDirection,
    strength: 'UNDETERMINED' as DomainStrength,
    statement: `No ${level} data`
  };
}

function createEmptyDashaAnalysis(): CareerDashaCanonicalAnalysis {
  return {
    semanticStatus: 'UNAVAILABLE',
    overallEffect: 'UNKNOWN',
    overallDirection: 'NEUTRAL' as ReasoningDirection,
    overallStrength: 'UNDETERMINED' as DomainStrength,
    dominantLevel: 'NONE',
    resolutionStatus: 'UNKNOWN',
    md: createEmptyDashaPeriod('MD'),
    ad: createEmptyDashaPeriod('AD'),
    pd: createEmptyDashaPeriod('PD'),
    evidence: [],
    rootEvidenceIds: [],
    statement: 'No dasha data'
  };
}

function createEmptyD10Analysis(): CareerD10CanonicalAnalysis {
  return {
    availability: 'UNAVAILABLE',
    natalDirection: 'NEUTRAL',
    natalStrength: 'UNDETERMINED',
    d10Effect: 'UNAVAILABLE',
    d10Direction: 'UNAVAILABLE',
    d10Strength: 'UNDETERMINED',
    qualifiedDirection: 'UNAVAILABLE',
    qualifiedStrength: 'UNDETERMINED',
    natalPromisePreserved: false,
    relationship: 'UNAVAILABLE',
    evidence: [],
    conflicts: [],
    expressionQualifications: [],
    rootEvidenceIds: [],
    statement: 'No D10 data'
  };
}

function createEmptyFinalSynthesis(): CareerFinalSynthesisResult {
  return {
    reasoningVersion: 'C11',
    domain: 'CAREER',
    finalStatus: 'INSUFFICIENT_DATA',
    finalDirection: 'UNAVAILABLE',
    finalStrength: 'UNDETERMINED',
    confidence: 'LOW',
    confidenceCoverage: {
      status: 'INSUFFICIENT',
      quality: 'LOW',
      layers: [],
      missingRequiredLayers: ['NATAL'],
      missingSupportingLayers: ['DASHA', 'D10', 'EXPRESSION'],
      missingOptionalLayers: ['TRANSIT'],
      provenance: 'NOT_PROVIDED'
    },
    confidenceReasons: [],
    natalDirection: 'UNAVAILABLE',
    natalStrength: 'UNDETERMINED',
    expressionStatus: 'UNAVAILABLE',
    d10Direction: 'UNAVAILABLE',
    d10Effect: 'UNKNOWN',
    dashaEffect: 'UNKNOWN',
    dashaDirection: 'UNAVAILABLE',
    timingStatus: 'UNKNOWN',
    transitDirection: 'UNAVAILABLE',
    currentPressure: 'UNKNOWN',
    expressions: [],
    strongestExpressions: [],
    challengedExpressions: [],
    conflicts: [],
    contradictoryDashaEvidence: [],
    evidenceIds: [],
    sourceIds: [],
    ruleIds: [],
    evidenceTrace: {
      evidenceIds: [],
      sourceIds: [],
      ruleIds: []
    },
    statement: 'No final synthesis data'
  };
}

describe('Career Dasha assessment projection compatibility', () => {
  it('keeps canonical C11 evidence mapping independent of per-level completeness', () => {
    const baseDasha = createEmptyDashaAnalysis();
    const dashaEvidence: CareerDashaCanonicalEvidence = {
      identityKey: 'CAREER_DASHA:MD:PERIOD:UNSCOPED:SATURN:PRIMARY_DRIVER',
      id: 'CAREER_DASHA:MD:PERIOD:UNSCOPED:SATURN:PRIMARY_DRIVER:ACTIVATES',
      level: 'MD',
      periodIdentityScope: 'UNSCOPED',
      planet: Planet.SATURN,
      role: 'PRIMARY_DRIVER',
      effect: 'ACTIVATES',
      direction: 'SUPPORT',
      strength: 'STRONG',
      statement: 'Saturn MD activates career.',
      sourceIds: ['dasha-source-1'],
      provenance: {
        source: 'C9_DASHA',
        activationLevel: 'MD',
        natalRootIds: []
      }
    };
    const makeDasha = (completeness: 'FULL' | 'UNAVAILABLE'): CareerDashaCanonicalAnalysis => ({
      ...baseDasha,
      overallEffect: 'ACTIVATES',
      overallDirection: 'SUPPORT',
      overallStrength: 'STRONG',
      dominantLevel: 'MD',
      resolutionStatus: 'RESOLVED',
      md: {
        ...baseDasha.md,
        effect: 'ACTIVATES',
        direction: 'SUPPORT',
        strength: 'STRONG',
        assessment: {
          ...assessCareerDashaPeriod({ level: 'MD' }),
          completeness,
          sourceCoverage: {
            relevance: completeness,
            condition: completeness,
            expression: completeness,
            linkage: completeness
          }
        }
      },
      evidence: [dashaEvidence]
    });
    const makeInput = (completeness: 'FULL' | 'UNAVAILABLE'): CanonicalCareerEvidenceInput => ({
      natal: createEmptyNatalAnalysis(),
      expression: createEmptyExpressionAnalysis(),
      dasha: makeDasha(completeness),
      d10: createEmptyD10Analysis(),
      finalSynthesis: createEmptyFinalSynthesis()
    });

    const full = mapCanonicalCareerEvidence(makeInput('FULL'));
    const unavailable = mapCanonicalCareerEvidence(makeInput('UNAVAILABLE'));

    expect(full.evidence).toEqual(unavailable.evidence);
    expect(full.c11Validation).toEqual(unavailable.c11Validation);
    expect(full.evidence.some(item => item.id === dashaEvidence.id)).toBe(true);
  });
});

describe('C11 Reference Validation (FINDING 4 regression)', () => {
  it('canonical references resolve correctly when final C11 result is built WITH timing', () => {
    // Test that canonical evidence IDs are cross-referenceable against C11 evidenceIds
    // even when C11 is built with timing (not just preliminary C11 without timing)

    const natalEvidence: WeightedReasoningEvidence[] = [
      {
        identityKey: 'natal-semantic-1',
        evidenceId: 'natal-occ-1',
        ruleId: 'RULE_NATAL_1',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG',
        priority: 1,
        weight: 5,
        statement: 'Natal support for career',
        relatedEvidenceIds: [],
        sourceIds: ['source-1']
      }
    ];

    const natal: CareerNatalAnalysis = {
      structural: {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 5,
        primaryChallenge: 0,
        supportingSupport: 3,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Structural reasoning.'
      },
      relevance: [],
      condition: [],
      lordRelationships: [],
      direction: 'SUPPORT' as ReasoningDirection,
      strength: 'STRONG' as DomainStrength,
      evidence: natalEvidence,
      conflicts: [],
      reasoningTrace: {
        primaryPromise: natalEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      }
    };

    // C11 result built WITH timing (simulating final C11 after two-pass build)
    const finalSynthesisWithTiming: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
      reasoningVersion: 'C11',
      domain: 'CAREER',
      finalStatus: 'SUPPORTED',
      finalDirection: 'SUPPORT',
      finalStrength: 'STRONG',
      confidence: 'HIGH',
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      expressionStatus: 'UNAVAILABLE',
      d10Direction: 'UNAVAILABLE',
      d10Effect: 'UNKNOWN',
      dashaEffect: 'UNKNOWN',
      dashaDirection: 'UNAVAILABLE',
      timingStatus: 'ACTIVE',  // timing is present (built with timing)
      transitDirection: 'SUPPORT',  // transit direction is set
      currentPressure: 'LOW',
      expressions: [],
      strongestExpressions: [],
      challengedExpressions: [],
      conflicts: [],
      contradictoryDashaEvidence: [],
      evidenceIds: ['natal-semantic-1'],  // C11 references the semantic identityKey
      sourceIds: ['source-1'],
      ruleIds: ['RULE_NATAL_1'],
      evidenceTrace: {
        evidenceIds: ['natal-semantic-1'],
        sourceIds: ['source-1'],
        ruleIds: ['RULE_NATAL_1']
      },
      statement: 'Career supported with timing.'
    };

    const input: CanonicalCareerEvidenceInput = {
      natal,
      expression: createEmptyExpressionAnalysis(),
      dasha: createEmptyDashaAnalysis(),
      d10: createEmptyD10Analysis(),
      finalSynthesis: finalSynthesisWithTiming
    };

    const result = mapCanonicalCareerEvidence(input);

    // Canonical references should resolve correctly
    expect(result.c11Validation.requiredMissing).toEqual([]);
    expect(result.c11Validation.unreferenced).toEqual([]);

    // The evidence should contain the semantic identityKey
    const natalDomainEvidence = result.evidence.find(e => e.identityKey === 'natal-semantic-1');
    expect(natalDomainEvidence).toBeDefined();
    expect(natalDomainEvidence?.identityKey).toBe('natal-semantic-1');
  });

  it('C11 validation discrepancies are non-fatal warnings (unreferenced)', () => {
    // Test that unreferenced evidence (produced by mapper but not in C11) is non-fatal

    const natalEvidence: WeightedReasoningEvidence[] = [
      {
        identityKey: 'natal-semantic-1',
        evidenceId: 'natal-occ-1',
        ruleId: 'RULE_NATAL_1',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG',
        priority: 1,
        weight: 5,
        statement: 'Natal support for career',
        relatedEvidenceIds: [],
        sourceIds: ['source-1']
      }
    ];

    const natal: CareerNatalAnalysis = {
      structural: {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 5,
        primaryChallenge: 0,
        supportingSupport: 3,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Structural reasoning.'
      },
      relevance: [],
      condition: [],
      lordRelationships: [],
      direction: 'SUPPORT' as ReasoningDirection,
      strength: 'STRONG' as DomainStrength,
      evidence: natalEvidence,
      conflicts: [],
      reasoningTrace: {
        primaryPromise: natalEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      }
    };

    // C11 does NOT reference natal-semantic-1 (e.g., C11 has different scope)
    const finalSynthesisWithoutReference: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
      reasoningVersion: 'C11',
      domain: 'CAREER',
      finalStatus: 'SUPPORTED',
      finalDirection: 'SUPPORT',
      finalStrength: 'STRONG',
      confidence: 'HIGH',
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      expressionStatus: 'UNAVAILABLE',
      d10Direction: 'UNAVAILABLE',
      d10Effect: 'UNKNOWN',
      dashaEffect: 'UNKNOWN',
      dashaDirection: 'UNAVAILABLE',
      timingStatus: 'ACTIVE',
      transitDirection: 'SUPPORT',
      currentPressure: 'LOW',
      expressions: [],
      strongestExpressions: [],
      challengedExpressions: [],
      conflicts: [],
      contradictoryDashaEvidence: [],
      evidenceIds: [],  // C11 does not reference natal-semantic-1
      sourceIds: [],
      ruleIds: [],
      evidenceTrace: {
        evidenceIds: [],
        sourceIds: [],
        ruleIds: []
      },
      statement: 'Career supported.'
    };

    const input: CanonicalCareerEvidenceInput = {
      natal,
      expression: createEmptyExpressionAnalysis(),
      dasha: createEmptyDashaAnalysis(),
      d10: createEmptyD10Analysis(),
      finalSynthesis: finalSynthesisWithoutReference
    };

    const result = mapCanonicalCareerEvidence(input);

    // This is a non-fatal warning: mapper produced evidence not referenced by C11
    expect(result.c11Validation.unreferenced).toContain('natal-semantic-1');
    expect(result.c11Validation.requiredMissing).toEqual([]);

    // Evidence is still produced (validation does not block output)
    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0].identityKey).toBe('natal-semantic-1');
  });

  it('C11 validation discrepancies are non-fatal warnings (missing)', () => {
    // Test that missing references (in C11 but not produced by mapper) is non-fatal

    const natal: CareerNatalAnalysis = createEmptyNatalAnalysis();

    // C11 references an ID not produced by mapper (e.g., evidence from other source)
    const finalSynthesisWithMissingReference: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
      reasoningVersion: 'C11',
      domain: 'CAREER',
      finalStatus: 'SUPPORTED',
      finalDirection: 'SUPPORT',
      finalStrength: 'STRONG',
      confidence: 'HIGH',
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      expressionStatus: 'UNAVAILABLE',
      d10Direction: 'UNAVAILABLE',
      d10Effect: 'UNKNOWN',
      dashaEffect: 'UNKNOWN',
      dashaDirection: 'UNAVAILABLE',
      timingStatus: 'ACTIVE',
      transitDirection: 'SUPPORT',
      currentPressure: 'LOW',
      expressions: [],
      strongestExpressions: [],
      challengedExpressions: [],
      conflicts: [],
      contradictoryDashaEvidence: [],
      evidenceIds: ['external-evidence-id'],  // C11 references ID not produced by mapper
      sourceIds: [],
      ruleIds: [],
      evidenceTrace: {
        evidenceIds: ['external-evidence-id'],
        sourceIds: [],
        ruleIds: []
      },
      statement: 'Career supported.'
    };

    const input: CanonicalCareerEvidenceInput = {
      natal,
      expression: createEmptyExpressionAnalysis(),
      dasha: createEmptyDashaAnalysis(),
      d10: createEmptyD10Analysis(),
      finalSynthesis: finalSynthesisWithMissingReference
    };

    const result = mapCanonicalCareerEvidence(input);

    // This is a non-fatal warning: C11 references ID not produced by mapper
    expect(result.c11Validation.requiredMissing).toContain('external-evidence-id');
    expect(result.c11Validation.unreferenced).toEqual([]);

    // Mapper output is not affected by validation
    expect(result.evidence).toHaveLength(0);
  });

  describe('UNRESOLVED_IDENTITY_SENTINEL Filtering (Finding 2)', () => {
    it('sortCanonicalEvidence filters out invalid evidence (empty id AND empty identityKey) - Finding 1', () => {
      // Direct unit test of sortCanonicalEvidence with raw invalid DomainEvidence.
      // Uses RAW DomainEvidence object literal to bypass createDomainEvidence validation
      // and prove that sortCanonicalEvidence filters invalid evidence (empty id AND empty/whitespace identityKey).
      //
      // NOTE: This test uses raw DomainEvidence to bypass factory validation because
      // createDomainEvidence throws on empty id, making truly malformed evidence unreachable
      // through the public mapper path. The public mapper integration test validates that
      // sentinel/empty identity never appears in result.evidence or result.c11Validation.
      // This unit test validates the defensive filtering logic itself.

      const validEvidence = createDomainEvidence({
        id: 'valid-occurrence-1',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'valid-semantic-1'
      });

      // RAW DomainEvidence with empty id AND empty identityKey - bypasses factory validation
      // This is truly invalid because BOTH id and identityKey are empty
      const invalidEvidence: DomainEvidence = {
        id: '', // Empty id
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Invalid evidence with empty id and identityKey',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        relatedEvidenceIds: [],
        identityKey: '' // Empty identityKey
      };

      const result = sortCanonicalEvidence([validEvidence, invalidEvidence]);

      // (a) the invalid item is excluded from result.evidence
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('valid-occurrence-1');

      // (b) result.evidence.map(tryResolveSemanticIdentity) does NOT contain '__UNRESOLVED_IDENTITY__'
      const producedIds = result.map((e: DomainEvidence) => tryResolveSemanticIdentity(e)).filter((id): id is string => id !== null);
      expect(producedIds).not.toContain('__UNRESOLVED_IDENTITY__');
      expect(producedIds).toEqual(['valid-semantic-1']);
    });

    it('sortCanonicalEvidence keeps evidence with valid id but whitespace identityKey (resolves to id) - Finding 1', () => {
      // Test with whitespace-only identityKey but valid id
      // This evidence is NOT filtered because it resolves to the valid id
      const validEvidence = createDomainEvidence({
        id: 'valid-occurrence-2',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'valid-semantic-2'
      });

      // RAW DomainEvidence with valid id but whitespace-only identityKey
      // This is NOT filtered because it resolves to the valid id
      const evidenceWithWhitespaceIdentityKey: DomainEvidence = {
        id: 'some-id',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Evidence with whitespace identityKey but valid id',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        relatedEvidenceIds: [],
        identityKey: '   ' // Whitespace-only identityKey
      };

      const result = sortCanonicalEvidence([validEvidence, evidenceWithWhitespaceIdentityKey]);

      // Both items are kept (invalid evidence with valid id is not filtered)
      expect(result).toHaveLength(2);

      // result.evidence.map(tryResolveSemanticIdentity) does NOT contain '__UNRESOLVED_IDENTITY__'
      const producedIds = result.map((e: DomainEvidence) => tryResolveSemanticIdentity(e)).filter((id): id is string => id !== null);
      expect(producedIds).not.toContain('__UNRESOLVED_IDENTITY__');
      expect(producedIds).toContain('valid-semantic-2');
      expect(producedIds).toContain('some-id'); // Resolves to id when identityKey is whitespace
    });

    it('validateAgainstFinalSynthesis does not include sentinel in unreferenced - Finding 1', () => {
      // Test that C11 validation (which uses producedIds from tryResolveSemanticIdentity)
      // does not include the sentinel or empty string in unreferenced
      // Use invalid evidence (empty id AND empty identityKey) which gets filtered

      const validEvidence = createDomainEvidence({
        id: 'valid-occurrence-3',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'valid-semantic-3'
      });

      // RAW DomainEvidence with empty id AND empty identityKey - gets filtered
      const invalidEvidence: DomainEvidence = {
        id: '',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Invalid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        relatedEvidenceIds: [],
        identityKey: ''
      };

      const finalSynthesis: CareerFinalSynthesisResult = {
        ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['valid-semantic-3'],
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['valid-semantic-3'],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Career supported.'
      };

      const validationResult = validateC11References([validEvidence, invalidEvidence], finalSynthesis);

      // (c) result.c11Validation.unreferenced does not contain the sentinel or an empty string
      // Exact array assertions for the fixture: valid evidence resolves to 'valid-semantic-3'
      // and finalSynthesis.evidenceIds is ['valid-semantic-3'], so both should be empty
      expect(validationResult.unreferenced).toEqual([]);
      expect(validationResult.requiredMissing).toEqual([]);
    });

    it('validateAgainstFinalSynthesis filters sentinel from malformed C11 evidenceIds', () => {
      // Test that when finalSynthesis.evidenceIds contains __UNRESOLVED_IDENTITY__,
      // it is filtered out before the missing/unreferenced comparison, so it does not
      // appear in the missing array as an ordinary missing evidence ID

      const validEvidence = createDomainEvidence({
        id: 'valid-occurrence-4',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'valid-semantic-4'
      });

      // C11 with malformed evidenceIds containing the sentinel
      const finalSynthesisWithSentinel: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['valid-semantic-4', UNRESOLVED_IDENTITY_SENTINEL], // Contains sentinel
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['valid-semantic-4', UNRESOLVED_IDENTITY_SENTINEL],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Career supported with malformed C11.'
      };

      const validationResult = validateC11References([validEvidence], finalSynthesisWithSentinel);

      // The sentinel should be filtered out, so requiredMissing should be empty
      // (valid-semantic-4 is produced, so no missing references)
      expect(validationResult.requiredMissing).toEqual([]);
      expect(validationResult.unreferenced).toEqual([]);
    });

    it('validateAgainstFinalSynthesis filters empty string from malformed C11 evidenceIds', () => {
      // Test that when finalSynthesis.evidenceIds contains empty string,
      // it is filtered out before the missing/unreferenced comparison

      const validEvidence = createDomainEvidence({
        id: 'valid-occurrence-5',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'valid-semantic-5'
      });

      // C11 with malformed evidenceIds containing empty string
      const finalSynthesisWithEmpty: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['valid-semantic-5', ''], // Contains empty string
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['valid-semantic-5', ''],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Career supported with malformed C11.'
      };

      const validationResult = validateC11References([validEvidence], finalSynthesisWithEmpty);

      // The empty string should be filtered out, so requiredMissing should be empty
      expect(validationResult.requiredMissing).toEqual([]);
      expect(validationResult.unreferenced).toEqual([]);
    });

    it('validateAgainstFinalSynthesis filters whitespace from malformed C11 evidenceIds', () => {
      // Test that when finalSynthesis.evidenceIds contains whitespace-only string,
      // it is filtered out before the missing/unreferenced comparison

      const validEvidence = createDomainEvidence({
        id: 'valid-occurrence-6',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'valid-semantic-6'
      });

      // C11 with malformed evidenceIds containing whitespace
      const finalSynthesisWithWhitespace: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['valid-semantic-6', '   '], // Contains whitespace
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['valid-semantic-6', '   '],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Career supported with malformed C11.'
      };

      const validationResult = validateC11References([validEvidence], finalSynthesisWithWhitespace);

      // The whitespace should be filtered out, so requiredMissing should be empty
      expect(validationResult.requiredMissing).toEqual([]);
      expect(validationResult.unreferenced).toEqual([]);
    });

    it('validateAgainstFinalSynthesis filters whitespace-padded sentinel from malformed C11 evidenceIds - Finding 3', () => {
      // Regression test: ensure that a whitespace-padded sentinel such as '  __UNRESOLVED_IDENTITY__  '
      // is also excluded instead of leaking into missing

      const validEvidence = createDomainEvidence({
        id: 'valid-occurrence-7',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'valid-semantic-7'
      });

      // C11 with malformed evidenceIds containing whitespace-padded sentinel
      const finalSynthesisWithPaddedSentinel: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['valid-semantic-7', '  __UNRESOLVED_IDENTITY__  '], // Contains whitespace-padded sentinel
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['valid-semantic-7', '  __UNRESOLVED_IDENTITY__  '],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Career supported with malformed C11.'
      };

      const validationResult = validateC11References([validEvidence], finalSynthesisWithPaddedSentinel);

      // The whitespace-padded sentinel should be filtered out, so requiredMissing should be empty
      expect(validationResult.requiredMissing).toEqual([]);
      expect(validationResult.unreferenced).toEqual([]);
    });

    it('validateAgainstFinalSynthesis does not validate evidenceTrace.evidenceIds - Finding 2', () => {
      // Test that validateAgainstFinalSynthesis only validates against finalSynthesis.evidenceIds (top-level)
      // and does NOT validate the nested finalSynthesis.evidenceTrace.evidenceIds field.
      // Per the documented contract, evidenceTrace.evidenceIds is required to mirror evidenceIds
      // at the C11 boundary, but this validator only checks the top-level field.

      const validEvidence = createDomainEvidence({
        id: 'valid-occurrence-8',
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'valid-semantic-8'
      });

      // C11 with evidenceTrace.evidenceIds populated differently from top-level evidenceIds
      // (simulating a C11 contract violation)
      const finalSynthesisWithMismatchedTrace: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['valid-semantic-8'], // Top-level evidenceIds matches produced
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['different-id-in-trace'], // evidenceTrace.evidenceIds differs (C11 contract violation)
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Career supported with mismatched evidenceTrace.'
      };

      const validationResult = validateC11References([validEvidence], finalSynthesisWithMismatchedTrace);

      // Validation should succeed because it only checks top-level evidenceIds
      // (which matches the produced evidence), not evidenceTrace.evidenceIds
      expect(validationResult.requiredMissing).toEqual([]);
      expect(validationResult.unreferenced).toEqual([]);

      // The mismatched evidenceTrace.evidenceIds is NOT caught by this validator
      // This is intentional per the documented contract; C11 boundary validation
      // should enforce evidenceTrace consistency if needed.
    });

    it('validateAgainstFinalSynthesis rejects occurrence ID as C11 reference - D.1', () => {
      // Test that C11 references must be semantic identities (identityKey), not occurrence IDs (id).
      // When C11 evidenceIds contains an occurrence id that is not an identityKey, it should land in requiredMissing.
      // This enforces namespace separation per Gate D Finding 1.

      const evidence = createDomainEvidence({
        id: 'occurrence-id-123', // Occurrence ID
        sourceType: 'STRUCTURAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL_PROMISE',
        source: 'C4_STRUCTURAL_REASONING',
        statement: 'Valid evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        identityKey: 'semantic-identity-abc' // Semantic identity (different from occurrence ID)
      });

      // C11 references the occurrence ID instead of the semantic identity
      const finalSynthesisWithOccurrenceRef: CareerFinalSynthesisResult = {
      ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['occurrence-id-123'], // References occurrence ID (wrong namespace)
        sourceIds: [],
        ruleIds: [],
        evidenceTrace: {
          evidenceIds: ['occurrence-id-123'],
          sourceIds: [],
          ruleIds: []
        },
        statement: 'Career with occurrence ID reference.'
      };

      const validationResult = validateC11References([evidence], finalSynthesisWithOccurrenceRef);

      // The occurrence ID reference should be in requiredMissing because producedIds uses tryResolveC11SemanticIdentity
      // which only returns identityKey, not occurrence ID
      expect(validationResult.requiredMissing).toEqual(['occurrence-id-123']);
      expect(validationResult.unreferenced).toEqual(['semantic-identity-abc']); // Semantic identity is produced but not referenced
    });
  });

  describe('Public Mapper Integration (P2-11D Gap 3)', () => {
    it('mapCanonicalCareerEvidence output never exposes sentinel or empty identity', () => {
      // Integration test that drives evidence through the public mapper (not just sortCanonicalEvidence helper)
      // and asserts that result.evidence and result.c11Validation never expose __UNRESOLVED_IDENTITY__
      // or an empty-string identity.
      //
      // NOTE: Malformed DomainEvidence (empty id and/or empty identityKey) cannot enter through
      // the public mapper because createDomainEvidence throws on empty id. This test validates
      // that valid evidence through the public path never produces sentinel/empty identities in
      // the output. Direct unit tests of sortCanonicalEvidence/validateC11References with raw
      // DomainEvidence provide coverage for the invalid-evidence filtering logic.

      const natalEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'natal-semantic-1',
          evidenceId: 'natal-occ-1',
          ruleId: 'RULE_NATAL_1',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 5,
          statement: 'Natal support for career',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        }
      ];

      const natal: CareerNatalAnalysis = {
        structural: {
          direction: 'SUPPORT',
          strength: 'STRONG',
          primarySupport: 5,
          primaryChallenge: 0,
          supportingSupport: 3,
          supportingChallenge: 1,
          challengingSupport: 1,
          challengingChallenge: 3,
          mixedWeight: 0,
          evidence: [],
          primaryEvidenceIds: [],
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          conflicts: [],
          statement: 'Structural reasoning.'
        },
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: natalEvidence,
        conflicts: [],
        reasoningTrace: {
          primaryPromise: natalEvidence,
          secondarySupport: [],
          modifiers: [],
          yogas: [],
          varga: [],
          dasha: [],
          transit: []
        }
      };

      const finalSynthesis: CareerFinalSynthesisResult = {
        ...createEmptyFinalSynthesis(),
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT',
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['natal-semantic-1'],
        sourceIds: ['source-1'],
        ruleIds: ['RULE_NATAL_1'],
        evidenceTrace: {
          evidenceIds: ['natal-semantic-1'],
          sourceIds: ['source-1'],
          ruleIds: ['RULE_NATAL_1']
        },
        statement: 'Career supported.'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis
      };

      const result = mapCanonicalCareerEvidence(input);

      // Assert result.evidence never exposes sentinel or empty identity
      for (const evidence of result.evidence) {
        expect(evidence.identityKey).not.toBe(UNRESOLVED_IDENTITY_SENTINEL);
        expect(evidence.identityKey).not.toBe('');
        expect(evidence.identityKey?.trim()).not.toBe('');
      }

      // Assert result.c11Validation never exposes sentinel or empty identity
      expect(result.c11Validation.unreferenced).not.toContain(UNRESOLVED_IDENTITY_SENTINEL);
      expect(result.c11Validation.unreferenced).not.toContain('');
      expect(result.c11Validation.requiredMissing).not.toContain(UNRESOLVED_IDENTITY_SENTINEL);
      expect(result.c11Validation.requiredMissing).not.toContain('');
    });
  });

  describe('Dedup Trace (Provenance Preservation)', () => {
    it('preserves occurrence trace for single-occurrence groups', () => {
      const evidence = [
        createDomainEvidence({
          id: 'evidence-1',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Test evidence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-1'],
          ruleId: 'RULE_1',
          identityKey: 'identity-1'
        })
      ];

      const { evidence: result, dedupTrace } = deduplicateCanonicalEvidence(evidence);

      expect(result).toHaveLength(1);
      expect(dedupTrace).toHaveLength(1);

      const trace = dedupTrace[0];
      expect(trace.identityKey).toBe('identity-1');
      expect(trace.occurrences).toHaveLength(1);
      expect(trace.occurrences[0].id).toBe('evidence-1');
      expect(trace.occurrences[0].relatedEvidenceIds).toEqual(['source-1']);
      expect(trace.occurrences[0].ruleId).toBe('RULE_1');
      expect(trace.occurrences[0].producerStage).toBe('NATAL_PROMISE');
      expect(trace.occurrences[0].polarity).toBe('SUPPORTING');
      expect(trace.merged).toBe(false);
      expect(trace.mixed).toBe(false);
    });

    it('preserves occurrence trace for merged groups', () => {
      const evidence = [
        createDomainEvidence({
          id: 'evidence-1',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Test evidence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-1'],
          ruleId: 'RULE_1',
          identityKey: 'identity-1'
        }),
        createDomainEvidence({
          id: 'evidence-2',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Test evidence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 2,
          relatedEvidenceIds: ['source-2'],
          ruleId: 'RULE_1',
          identityKey: 'identity-1'
        })
      ];

      const { evidence: result, dedupTrace } = deduplicateCanonicalEvidence(evidence);

      expect(result).toHaveLength(1); // Merged to one
      expect(dedupTrace).toHaveLength(1);

      const trace = dedupTrace[0];
      expect(trace.identityKey).toBe('identity-1');
      expect(trace.occurrences).toHaveLength(2);
      expect(trace.occurrences[0].id).toBe('evidence-1');
      expect(trace.occurrences[1].id).toBe('evidence-2');
      expect(trace.merged).toBe(true);
      expect(trace.mixed).toBe(false);
      // Classification conflicts are recorded uniformly on every multi-occurrence
      // group regardless of merge path; agreeing polarities yield an empty list.
      expect(trace.classificationConflicts).toEqual([]);
    });

    it('preserves occurrence trace for MIXED groups', () => {
      const evidence = [
        createDomainEvidence({
          id: 'evidence-1',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Test evidence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-1'],
          ruleId: 'RULE_1',
          identityKey: 'identity-1'
        }),
        createDomainEvidence({
          id: 'evidence-2',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Test evidence',
          polarity: 'CHALLENGING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-2'],
          ruleId: 'RULE_1',
          identityKey: 'identity-1'
        })
      ];

      const { evidence: result, dedupTrace } = deduplicateCanonicalEvidence(evidence);

      expect(result).toHaveLength(2); // Not merged (MIXED)
      expect(dedupTrace).toHaveLength(1);

      const trace = dedupTrace[0];
      expect(trace.identityKey).toBe('identity-1');
      expect(trace.occurrences).toHaveLength(2);
      expect(trace.merged).toBe(false);
      expect(trace.mixed).toBe(true);
      expect(trace.classificationConflicts?.[0].field).toBe('polarity');
      expect(trace.classificationConflicts?.[0].classifications).toHaveLength(2);
    });

    it('preserves multi-rule provenance in trace', () => {
      const evidence = [
        createDomainEvidence({
          id: 'evidence-1',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Test evidence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-1'],
          ruleId: 'RULE_A',
          identityKey: 'identity-1'
        }),
        createDomainEvidence({
          id: 'evidence-2',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Test evidence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-2'],
          ruleId: 'RULE_B',
          identityKey: 'identity-1'
        })
      ];

      const { dedupTrace } = deduplicateCanonicalEvidence(evidence);

      const trace = dedupTrace[0];
      expect(trace.occurrences[0].ruleId).toBe('RULE_A');
      expect(trace.occurrences[1].ruleId).toBe('RULE_B');
    });

    // Finding 6: Regression test for legitimate multi-provenance merging
    it('merges legitimate multi-provenance occurrences with different ruleIds and same semantic fact', () => {
      const evidence = [
        createDomainEvidence({
          id: 'occurrence-1',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: '10th house is strong', // Same semantic fact
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-1'],
          ruleId: 'RULE_A',
          identityKey: 'identity-1'
        }),
        createDomainEvidence({
          id: 'occurrence-2',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: '10th house is strong', // Same semantic fact
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-2'],
          ruleId: 'RULE_B', // Different ruleId (legitimate multi-provenance)
          identityKey: 'identity-1'
        })
      ];

      const { evidence: result, dedupTrace } = deduplicateCanonicalEvidence(evidence);

      // Should merge to one occurrence (same polarity, same semantic fact)
      expect(result).toHaveLength(1);
      expect(dedupTrace).toHaveLength(1);

      const trace = dedupTrace[0];
      expect(trace.identityKey).toBe('identity-1');
      expect(trace.merged).toBe(true);
      expect(trace.mixed).toBe(false);

      // Both ruleIds should be preserved in the occurrence trace
      expect(trace.occurrences).toHaveLength(2);
      expect(trace.occurrences[0].ruleId).toBe('RULE_A');
      expect(trace.occurrences[1].ruleId).toBe('RULE_B');

      // Merged record should have undefined ruleId (multi-provenance)
      expect(result[0].ruleId).toBeUndefined();

      // Both sourceIds should be merged
      expect(result[0].relatedEvidenceIds).toContain('source-1');
      expect(result[0].relatedEvidenceIds).toContain('source-2');

      // Notes should mention multi-provenance
      expect(result[0].notes).toContain('multi-provenance');
    });

    // Finding 6: Regression test for genuinely contradictory lineage
    it('throws on contradictory lineage (different semantic facts, same identityKey)', () => {
      const evidence = [
        createDomainEvidence({
          id: 'occurrence-1',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: '10th house is strong', // Different semantic fact
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-1'],
          ruleId: 'RULE_A',
          identityKey: 'identity-1'
        }),
        createDomainEvidence({
          id: 'occurrence-2',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: '10th house is weak', // Contradictory statement
          polarity: 'CHALLENGING', // Different polarity
          strength: 'STRONG',
          priority: 1,
          relatedEvidenceIds: ['source-2'],
          ruleId: 'RULE_B',
          identityKey: 'identity-1' // Same identityKey (should not happen in production)
        })
      ];

      // The dedup logic throws on statement disagreement (contradictory lineage)
      expect(() => deduplicateCanonicalEvidence(evidence)).toThrow(
        /Semantic field disagreement in dedup: statement differs/
      );

      // This prevents contradictory lineage from entering the evidence stream
      // Gate D validator also checks for this in case it bypasses dedup
    });

    it('exposes dedupTrace on CanonicalCareerEvidenceOutput', () => {
      const mockStructural: CareerStructuralReasoning = {
        direction: 'SUPPORT',
        strength: 'STRONG',
        primarySupport: 10,
        primaryChallenge: 2,
        supportingSupport: 5,
        supportingChallenge: 1,
        challengingSupport: 1,
        challengingChallenge: 3,
        mixedWeight: 0,
        evidence: [],
        primaryEvidenceIds: [],
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        conflicts: [],
        statement: 'Test structural'
      };

      const mockEvidence: WeightedReasoningEvidence[] = [
        {
          identityKey: 'duplicate-identity',
          evidenceId: 'evidence-1',
          ruleId: 'RULE_DUPLICATE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Duplicate evidence',
          relatedEvidenceIds: [],
          sourceIds: ['source-1']
        },
        {
          identityKey: 'duplicate-identity',
          evidenceId: 'evidence-2',
          ruleId: 'RULE_DUPLICATE',
          layer: 'PRIMARY_PROMISE',
          direction: 'SUPPORT' as ReasoningDirection,
          strength: 'STRONG',
          priority: 1,
          weight: 2,
          statement: 'Duplicate evidence',
          relatedEvidenceIds: [],
          sourceIds: ['source-2']
        }
      ];

      const mockReasoningTrace: ReasoningTrace = {
        primaryPromise: mockEvidence,
        secondarySupport: [],
        modifiers: [],
        yogas: [],
        varga: [],
        dasha: [],
        transit: []
      };

      const natal: CareerNatalAnalysis = {
        structural: mockStructural,
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        evidence: mockEvidence,
        conflicts: [],
        reasoningTrace: mockReasoningTrace
      };

      const finalSynthesis: CareerFinalSynthesisResult = {
        ...createEmptyFinalSynthesis(),
        finalStrength: 'STRONG',
        confidence: 'HIGH',
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'UNAVAILABLE',
        d10Effect: 'UNKNOWN',
        dashaEffect: 'UNKNOWN',
        dashaDirection: 'UNAVAILABLE',
        timingStatus: 'ACTIVE',
        transitDirection: 'SUPPORT',
        currentPressure: 'LOW',
        expressions: [],
        strongestExpressions: [],
        challengedExpressions: [],
        conflicts: [],
        contradictoryDashaEvidence: [],
        evidenceIds: ['duplicate-identity'],
        sourceIds: ['source-1', 'source-2'],
        ruleIds: ['RULE_DUPLICATE'],
        evidenceTrace: {
          evidenceIds: ['duplicate-identity'],
          sourceIds: ['source-1', 'source-2'],
          ruleIds: ['RULE_DUPLICATE']
        },
        statement: 'Career supported.',
        reasoningVersion: 'C11',
        domain: 'CAREER',
        finalStatus: 'SUPPORTED',
        finalDirection: 'SUPPORT'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal,
        expression: createEmptyExpressionAnalysis(),
        dasha: createEmptyDashaAnalysis(),
        d10: createEmptyD10Analysis(),
        finalSynthesis
      };

      const result = mapCanonicalCareerEvidence(input);

      expect(result.dedupTrace).toBeDefined();
      expect(result.dedupTrace.length).toBeGreaterThan(0);

      // Find the trace for the duplicate identity
      const duplicateTrace = result.dedupTrace.find(t => t.identityKey === 'duplicate-identity');
      expect(duplicateTrace).toBeDefined();
      expect(duplicateTrace?.occurrences).toHaveLength(2);
      expect(duplicateTrace?.merged).toBe(true);
    });
  });
});
