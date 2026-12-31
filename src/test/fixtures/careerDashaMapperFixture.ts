/** Test-only fixtures for exercising the public canonical Career evidence mapper.
 * No mocked ledger or production rule evaluation; unrelated C4/C8/C10/C11 inputs
 * are intentionally empty. The mapper itself emits and validates occurrences.
 */
import { buildCareerDashaEvidenceIdentity } from '../../domain/career/careerDasha/careerDashaIntegration';
import { mapCanonicalCareerEvidence } from '../../domain/career/canonicalCareerEvidenceMapper';
import type { CareerNatalAnalysis } from '../../domain/career/careerNatalAnalysis';
import type { CareerStructuralReasoning } from '../../domain/career/careerStructuralReasoning';
import type { CareerExpressionAnalysis } from '../../domain/career/careerExpression';
import type { CareerD10CanonicalAnalysis } from '../../domain/career/careerD10/careerD10CanonicalTypes';
import type { CareerFinalSynthesisResult } from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerDashaCanonicalAnalysis, CareerDashaCanonicalEvidence, CareerDashaCanonicalPeriod } from '../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { DomainStrength, ReasoningDirection, ReasoningTrace } from '../../domain/reasoning/reasoningTypes';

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

/** C9-shaped input for synthetic tests; follows buildCanonicalEvidence's
 * separate semantic identity and effect-qualified record ID convention.
 * The actual DomainEvidence ledger is always emitted by the public mapper.
 */
export function makeC9MapperFixtureRecord(period: CareerDashaCanonicalPeriod): CareerDashaCanonicalEvidence {
  const identityKey = buildCareerDashaEvidenceIdentity(period.level, period.planet, period.role, period.periodId);
  return {
    identityKey, id: `${identityKey}:${period.effect}`,
    level: period.level, planet: period.planet,
    periodIdentityScope: period.periodId === undefined ? 'UNSCOPED' : 'CANONICAL',
    ...(period.periodId !== undefined ? { periodId: period.periodId } : {}),
    ...(period.parentPeriodId !== undefined ? { parentPeriodId: period.parentPeriodId } : {}),
    role: period.role, effect: period.effect, direction: period.direction, strength: period.strength,
    statement: period.statement, sourceIds: [],
    provenance: { source: 'C9_DASHA', activationLevel: period.level, natalRootIds: [] }
  };
}

export function mapC9FixtureEvidence(dasha: CareerDashaCanonicalAnalysis) {
  return mapCanonicalCareerEvidence({
    natal: createEmptyNatalAnalysis(),
    expression: createEmptyExpressionAnalysis(),
    dasha,
    d10: createEmptyD10Analysis(),
    finalSynthesis: createEmptyFinalSynthesis()
  });
}
