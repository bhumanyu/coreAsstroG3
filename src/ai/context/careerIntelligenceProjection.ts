import type { DomainInterpretation } from '../../domain/interpretation';
import type {
  CareerFinalSynthesisResult,
  CareerFinalStatus,
  CareerFinalDirection,
  CareerFinalStrength,
  CareerFinalConfidence,
  CareerFinalTimingStatus
} from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerD10QualificationEffect } from '../../domain/career/careerD10/careerD10QualificationTypes';
import type { CareerIntegratedInterpretationResult } from '../../domain/career/careerInterpretation/careerInterpretationTypes';
import type { CareerDashaActivationEffect } from '../../domain/career/careerDasha/careerDashaActivationTypes';
import type { CareerManifestationMode } from '../../domain/career/careerTypes';
import type {
  CareerProfessionAnalysis,
  CareerProfessionCandidate,
  CareerProfessionEvidence,
  CareerProfessionD10Status
} from '../../domain/career/careerProfession/careerProfessionTypes';
import type {
  AiCareerCanonicalC11Fact,
  AiCareerCanonicalExpressionFact,
  AiCareerCanonicalConflictFact,
  AiCareerD10DimensionCoverageFact,
  AiCareerProfessionFact,
  AiCareerProfessionCandidateFact,
  AiCareerProfessionEvidenceFact,
  AiCareerIntegratedInterpretationFact
} from '../types/aiContextTypes';
import type { AiAvailability } from '../types/aiTypes';
import { toAiConfidence } from './aiConfidence';
import { deepFreeze } from './deepFreeze';

const CAREER_FINAL_STATUSES: readonly CareerFinalStatus[] = [
  'SUPPORTED', 'CONDITIONALLY_SUPPORTED', 'MIXED', 'CHALLENGED', 'INSUFFICIENT_DATA'
];
const CAREER_FINAL_DIRECTIONS: readonly CareerFinalDirection[] = [
  'SUPPORT', 'CHALLENGE', 'CONDITIONAL', 'MIXED', 'NEUTRAL', 'UNAVAILABLE'
];
const CAREER_FINAL_STRENGTHS: readonly CareerFinalStrength[] = [
  'VERY_STRONG', 'STRONG', 'MODERATE', 'MIXED', 'WEAK', 'VERY_WEAK', 'UNDETERMINED'
];
const CAREER_FINAL_CONFIDENCES: readonly CareerFinalConfidence[] = ['HIGH', 'MEDIUM', 'LOW'];
const CAREER_FINAL_TIMING_STATUSES: readonly CareerFinalTimingStatus[] = [
  'ACTIVE', 'PARTIALLY_ACTIVE', 'CHALLENGED', 'NOT_ACTIVE', 'UNKNOWN'
];
const CAREER_D10_EFFECTS: readonly (CareerD10QualificationEffect | 'UNKNOWN')[] = [
  'QUALIFIES', 'WEAKENS', 'REINFORCES', 'CONFLICTS', 'INSUFFICIENT_DATA', 'UNAVAILABLE', 'UNKNOWN'
];
const CAREER_DASHA_EFFECTS: readonly CareerDashaActivationEffect[] = [
  'ACTIVATES', 'PARTIALLY_ACTIVATES', 'CHALLENGES', 'DOES_NOT_ACTIVATE', 'UNKNOWN', 'INSUFFICIENT_DATA'
];
const CAREER_PRESSURE_LEVELS = ['NONE', 'LOW', 'MODERATE', 'HIGH', 'STRONG', 'UNKNOWN'] as const;
const CAREER_MANIFESTATION_MODES: readonly CareerManifestationMode[] = [
  'LEADERSHIP', 'MANAGEMENT', 'TECHNICAL_SPECIALIZATION', 'SERVICE_EMPLOYMENT', 'AUTHORITY',
  'INDEPENDENT_WORK', 'BUSINESS_ENTREPRENEURSHIP', 'PUBLIC_INSTITUTIONAL', 'SPECIALIZATION',
  'EMPLOYMENT', 'ENTREPRENEURSHIP'
];
const CAREER_CONFLICT_SOURCES = ['NATAL', 'EXPRESSION', 'D10', 'DASHA', 'TRANSIT'] as const;
const CAREER_CONFLICT_DIRECTIONS = ['SUPPORT', 'CHALLENGE', 'MIXED'] as const;
const CAREER_CONFLICT_SEVERITIES = ['LOW', 'MODERATE', 'HIGH'] as const;
const CAREER_CONFIDENCE_COVERAGE_STATUSES = ['COMPLETE', 'PARTIAL', 'INSUFFICIENT'] as const;
const CAREER_CONFIDENCE_PROVENANCE = ['COMPLETE', 'PARTIAL', 'NOT_PROVIDED'] as const;
const CAREER_CONFIDENCE_LAYERS = ['NATAL', 'DASHA', 'D10', 'EXPRESSION', 'TRANSIT'] as const;
const CAREER_CONFIDENCE_REQUIREMENTS = ['REQUIRED', 'SUPPORTING', 'OPTIONAL'] as const;
const CAREER_CONFIDENCE_AVAILABILITY = ['AVAILABLE', 'UNAVAILABLE'] as const;
const CAREER_CONFIDENCE_REASON_CODES = [
  'REQUIRED_LAYER_UNAVAILABLE', 'SUPPORTING_LAYER_UNAVAILABLE', 'OPTIONAL_LAYER_UNAVAILABLE',
  'EVIDENCE_QUALITY_LOW', 'EVIDENCE_QUALITY_MODERATE', 'CONFLICT_HIGH_SEVERITY',
  'CONFLICT_MODERATE_SEVERITY', 'PROVENANCE_PARTIAL', 'PROVENANCE_NOT_PROVIDED'
] as const;

function isOneOf(value: unknown, values: readonly string[]): boolean {
  return typeof value === 'string' && values.includes(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

/**
 * P2-10B Projection Layer: Career Intelligence
 *
 * Pure mappers that project authoritative canonical C11 result and precomputed
 * P2-10A CareerProfessionAnalysis into typed AI DTOs.
 *
 * This layer does NOT:
 * - Recalculate astrology
 * - Treat legacy synthesis as authoritative
 * - Modify C4–C11 producers
 * - Modify DomainEvidence.ts
 * - Modify the public return type of interpretCareerV2
 *
 * It is purely additive projection/plumbing.
 */

/**
 * Runtime type guard for CareerFinalSynthesisResult.
 * Reads ONLY conclusionData.canonicalCareerFinalSynthesis.
 * Never falls back to legacy careerFinalSynthesis.
 *
 * This is a defensive shape check for nested values that the projection
 * actually consumes. It validates:
 * - Enum-like fields match the C11 result contract
 * - Each expressions/conflicts element has valid contract fields
 * - evidenceTrace is a non-null object with array evidenceIds/sourceIds/ruleIds
 */
export function isCareerFinalSynthesisResult(
  value: unknown
): value is CareerFinalSynthesisResult {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const obj = value as Record<string, unknown>;

  if (
    obj.reasoningVersion !== 'C11' ||
    obj.domain !== 'CAREER' ||
    !isOneOf(obj.finalStatus, CAREER_FINAL_STATUSES) ||
    !isOneOf(obj.finalDirection, CAREER_FINAL_DIRECTIONS) ||
    !isOneOf(obj.finalStrength, CAREER_FINAL_STRENGTHS) ||
    !isOneOf(obj.confidence, CAREER_FINAL_CONFIDENCES) ||
    typeof obj.confidenceCoverage !== 'object' || obj.confidenceCoverage === null ||
    !isOneOf((obj.confidenceCoverage as Record<string, unknown>).quality, CAREER_FINAL_CONFIDENCES) ||
    !isOneOf((obj.confidenceCoverage as Record<string, unknown>).status, CAREER_CONFIDENCE_COVERAGE_STATUSES) ||
    !isOneOf((obj.confidenceCoverage as Record<string, unknown>).provenance, CAREER_CONFIDENCE_PROVENANCE) ||
    !Array.isArray((obj.confidenceCoverage as Record<string, unknown>).layers) ||
    !Array.isArray((obj.confidenceCoverage as Record<string, unknown>).missingRequiredLayers) ||
    !((obj.confidenceCoverage as Record<string, unknown>).missingRequiredLayers as unknown[])
      .every(layer => isOneOf(layer, CAREER_CONFIDENCE_LAYERS)) ||
    !Array.isArray((obj.confidenceCoverage as Record<string, unknown>).missingSupportingLayers) ||
    !((obj.confidenceCoverage as Record<string, unknown>).missingSupportingLayers as unknown[])
      .every(layer => isOneOf(layer, CAREER_CONFIDENCE_LAYERS)) ||
    !Array.isArray((obj.confidenceCoverage as Record<string, unknown>).missingOptionalLayers) ||
    !((obj.confidenceCoverage as Record<string, unknown>).missingOptionalLayers as unknown[])
      .every(layer => isOneOf(layer, CAREER_CONFIDENCE_LAYERS)) ||
    !Array.isArray(obj.confidenceReasons) ||
    !isOneOf(obj.natalDirection, CAREER_FINAL_DIRECTIONS) ||
    !isOneOf(obj.natalStrength, CAREER_FINAL_STRENGTHS) ||
    !isOneOf(obj.expressionStatus, CAREER_FINAL_DIRECTIONS) ||
    !isOneOf(obj.d10Direction, CAREER_FINAL_DIRECTIONS) ||
    !isOneOf(obj.d10Effect, CAREER_D10_EFFECTS) ||
    !isOneOf(obj.dashaEffect, CAREER_DASHA_EFFECTS) ||
    !isOneOf(obj.dashaDirection, CAREER_FINAL_DIRECTIONS) ||
    !isOneOf(obj.timingStatus, CAREER_FINAL_TIMING_STATUSES) ||
    !isOneOf(obj.transitDirection, CAREER_FINAL_DIRECTIONS) ||
    !isOneOf(obj.currentPressure, CAREER_PRESSURE_LEVELS) ||
    !Array.isArray(obj.expressions) ||
    !Array.isArray(obj.strongestExpressions) ||
    !(obj.strongestExpressions as unknown[]).every(mode => isOneOf(mode, CAREER_MANIFESTATION_MODES)) ||
    !Array.isArray(obj.challengedExpressions) ||
    !(obj.challengedExpressions as unknown[]).every(mode => isOneOf(mode, CAREER_MANIFESTATION_MODES)) ||
    !Array.isArray(obj.conflicts) ||
    !Array.isArray(obj.evidenceIds) ||
    !Array.isArray(obj.sourceIds) ||
    !Array.isArray(obj.ruleIds) ||
    typeof obj.statement !== 'string'
  ) {
    return false;
  }

  // Validate nested expressions array elements
  const expressions = obj.expressions as unknown[];
  for (const expr of expressions) {
    if (
      typeof expr !== 'object' ||
      expr === null ||
      !isOneOf((expr as Record<string, unknown>).mode, CAREER_MANIFESTATION_MODES) ||
      !isOneOf((expr as Record<string, unknown>).direction, CAREER_FINAL_DIRECTIONS) ||
      !isOneOf((expr as Record<string, unknown>).strength, CAREER_FINAL_STRENGTHS) ||
      typeof (expr as Record<string, unknown>).qualified !== 'boolean' ||
      !isStringArray((expr as Record<string, unknown>).evidenceIds)
    ) {
      return false;
    }
  }

  // Validate nested conflicts array elements (fields read by conflict mapper)
  const conflicts = obj.conflicts as unknown[];
  for (const conflict of conflicts) {
    if (
      typeof conflict !== 'object' ||
      conflict === null ||
      !isOneOf((conflict as Record<string, unknown>).source, CAREER_CONFLICT_SOURCES) ||
      !isOneOf((conflict as Record<string, unknown>).direction, CAREER_CONFLICT_DIRECTIONS) ||
      !isOneOf((conflict as Record<string, unknown>).severity, CAREER_CONFLICT_SEVERITIES) ||
      typeof (conflict as Record<string, unknown>).statement !== 'string' ||
      !isStringArray((conflict as Record<string, unknown>).evidenceIds)
    ) {
      return false;
    }
  }

  const confidenceCoverage = obj.confidenceCoverage as Record<string, unknown>;
  for (const layer of confidenceCoverage.layers as unknown[]) {
    if (
      typeof layer !== 'object' ||
      layer === null ||
      !isOneOf((layer as Record<string, unknown>).layer, CAREER_CONFIDENCE_LAYERS) ||
      !isOneOf((layer as Record<string, unknown>).requirement, CAREER_CONFIDENCE_REQUIREMENTS) ||
      !isOneOf((layer as Record<string, unknown>).availability, CAREER_CONFIDENCE_AVAILABILITY)
    ) {
      return false;
    }
  }

  const confidenceReasons = obj.confidenceReasons as unknown[];
  for (const reason of confidenceReasons) {
    if (
      typeof reason !== 'object' ||
      reason === null ||
      !isOneOf((reason as Record<string, unknown>).code, CAREER_CONFIDENCE_REASON_CODES) ||
      ((reason as Record<string, unknown>).layer !== undefined &&
        !isOneOf((reason as Record<string, unknown>).layer, CAREER_CONFIDENCE_LAYERS)) ||
      ((reason as Record<string, unknown>).capApplied !== undefined &&
        (reason as Record<string, unknown>).capApplied !== null &&
        !isOneOf((reason as Record<string, unknown>).capApplied, CAREER_FINAL_CONFIDENCES)) ||
      typeof (reason as Record<string, unknown>).message !== 'string'
    ) {
      return false;
    }
  }

  // Validate evidenceTrace is a non-null object with required arrays
  const evidenceTrace = obj.evidenceTrace;
  if (
    typeof evidenceTrace !== 'object' ||
    evidenceTrace === null ||
    !Array.isArray((evidenceTrace as Record<string, unknown>).evidenceIds) ||
    !Array.isArray((evidenceTrace as Record<string, unknown>).sourceIds) ||
    !Array.isArray((evidenceTrace as Record<string, unknown>).ruleIds)
  ) {
    return false;
  }

  // Validate element types of string arrays
  const stringArrays = [
    obj.strongestExpressions,
    obj.challengedExpressions,
    obj.evidenceIds,
    obj.sourceIds,
    obj.ruleIds,
    (evidenceTrace as Record<string, unknown>).evidenceIds,
    (evidenceTrace as Record<string, unknown>).sourceIds,
    (evidenceTrace as Record<string, unknown>).ruleIds
  ];

  for (const arr of stringArrays) {
    for (const elem of arr as unknown[]) {
      if (typeof elem !== 'string') {
        return false;
      }
    }
  }

  return true;
}

function projectD10DimensionCoverage(
  interpretation: DomainInterpretation
): readonly AiCareerD10DimensionCoverageFact[] {
  if (interpretation.domain !== 'CAREER') {
    return Object.freeze([]);
  }

  const conclusionData = interpretation.conclusionData;
  if (!conclusionData || typeof conclusionData !== 'object' ||
    !('internalArtifacts' in conclusionData)) {
    return Object.freeze([]);
  }

  const internalArtifacts = conclusionData.internalArtifacts;
  if (typeof internalArtifacts !== 'object' || internalArtifacts === null) {
    return Object.freeze([]);
  }

  const canonicalD10Analysis = (internalArtifacts as Record<string, unknown>).canonicalD10Analysis;
  if (typeof canonicalD10Analysis !== 'object' || canonicalD10Analysis === null ||
    !Array.isArray((canonicalD10Analysis as Record<string, unknown>).expressionQualifications)) {
    return Object.freeze([]);
  }

  const qualifications = (canonicalD10Analysis as Record<string, unknown>)
    .expressionQualifications as unknown[];
  return Object.freeze(qualifications.flatMap(qualification => {
    if (typeof qualification !== 'object' || qualification === null) {
      return [];
    }

    const record = qualification as Record<string, unknown>;
    const expression = record.expression;
    const coverage = record.dimensionCoverage;
    if (typeof expression !== 'object' || expression === null ||
      typeof coverage !== 'object' || coverage === null) {
      return [];
    }

    const expressionRecord = expression as Record<string, unknown>;
    const coverageRecord = coverage as Record<string, unknown>;
    if (
      typeof record.expressionId !== 'string' ||
      typeof expressionRecord.mode !== 'string' ||
      typeof coverageRecord.resolvedIndicatorCount !== 'number' ||
      !Number.isInteger(coverageRecord.resolvedIndicatorCount) ||
      coverageRecord.resolvedIndicatorCount < 0 ||
      typeof coverageRecord.configuredIndicatorCount !== 'number' ||
      !Number.isInteger(coverageRecord.configuredIndicatorCount) ||
      coverageRecord.configuredIndicatorCount < 0 ||
      coverageRecord.resolvedIndicatorCount > coverageRecord.configuredIndicatorCount
    ) {
      return [];
    }

    return [{
      expressionId: record.expressionId,
      mode: expressionRecord.mode,
      resolvedIndicatorCount: coverageRecord.resolvedIndicatorCount,
      configuredIndicatorCount: coverageRecord.configuredIndicatorCount
    }];
  }));
}

/**
 * Projects the authoritative canonical C11 result into AI DTO.
 *
 * @param interpretation - Domain interpretation containing canonicalCareerFinalSynthesis
 * @returns AiCareerCanonicalC11Fact or undefined if not available
 */
export function projectCanonicalCareerC11(
  interpretation?: DomainInterpretation
): AiCareerCanonicalC11Fact | undefined {
  const canonicalC11 = interpretation?.conclusionData?.canonicalCareerFinalSynthesis;

  if (!canonicalC11 || !isCareerFinalSynthesisResult(canonicalC11)) {
    return undefined;
  }

  const expressions: readonly AiCareerCanonicalExpressionFact[] = Object.freeze(
    canonicalC11.expressions.map(
      (expr) => ({
        mode: expr.mode,
        direction: expr.direction,
        strength: expr.strength,
        statement: `${expr.mode} expression: ${expr.direction} direction, ${expr.strength} strength`
      })
    )
  );

  const conflicts: readonly AiCareerCanonicalConflictFact[] = Object.freeze(
    canonicalC11.conflicts.map(
      (conflict) => ({
        layers: [conflict.source, conflict.direction, conflict.severity],
        description: conflict.statement
      })
    )
  );

  const d10DimensionCoverage = projectD10DimensionCoverage(interpretation);

  return Object.freeze({
    reasoningVersion: canonicalC11.reasoningVersion,
    finalStatus: canonicalC11.finalStatus,
    finalDirection: canonicalC11.finalDirection,
    finalStrength: canonicalC11.finalStrength,
    confidence: toAiConfidence(canonicalC11.confidence),
    confidenceCoverage: Object.freeze({
      ...canonicalC11.confidenceCoverage,
      layers: Object.freeze(
        canonicalC11.confidenceCoverage.layers.map(layer => Object.freeze({ ...layer }))
      ),
      missingRequiredLayers: Object.freeze([...canonicalC11.confidenceCoverage.missingRequiredLayers]),
      missingSupportingLayers: Object.freeze([...canonicalC11.confidenceCoverage.missingSupportingLayers]),
      missingOptionalLayers: Object.freeze([...canonicalC11.confidenceCoverage.missingOptionalLayers])
    }),
    confidenceReasons: Object.freeze(
      canonicalC11.confidenceReasons.map(reason => Object.freeze({ ...reason }))
    ),
    ...(interpretation.conclusionData?.reasoningTraceGraph?.traceCompleteness
      ? { traceCompleteness: interpretation.conclusionData.reasoningTraceGraph.traceCompleteness }
      : {}),
    natalDirection: canonicalC11.natalDirection,
    natalStrength: canonicalC11.natalStrength,
    expressionStatus: canonicalC11.expressionStatus,
    d10Direction: canonicalC11.d10Direction,
    d10Effect: canonicalC11.d10Effect,
    dashaEffect: canonicalC11.dashaEffect,
    dashaDirection: canonicalC11.dashaDirection,
    timingStatus: canonicalC11.timingStatus,
    transitDirection: canonicalC11.transitDirection,
    currentPressure: canonicalC11.currentPressure,
    expressions,
    ...(d10DimensionCoverage.length > 0 ? { d10DimensionCoverage } : {}),
    strongestExpressions: Object.freeze([...canonicalC11.strongestExpressions]),
    challengedExpressions: Object.freeze([...canonicalC11.challengedExpressions]),
    conflicts,
    statement: canonicalC11.statement,
    canonicalEvidenceIds: Object.freeze([...canonicalC11.evidenceIds]),
    canonicalSourceIds: Object.freeze([...canonicalC11.sourceIds]),
    canonicalRuleIds: Object.freeze([...canonicalC11.ruleIds]),
    canonicalEvidenceTrace: {
      evidenceIds: Object.freeze([...canonicalC11.evidenceTrace.evidenceIds]),
      sourceIds: Object.freeze([...canonicalC11.evidenceTrace.sourceIds]),
      ruleIds: Object.freeze([...canonicalC11.evidenceTrace.ruleIds])
    }
  });
}

/**
 * Projects a profession evidence record into AI DTO.
 */
function projectProfessionEvidence(
  evidence: CareerProfessionEvidence
): AiCareerProfessionEvidenceFact {
  return Object.freeze({
    evidenceId: evidence.evidenceId,
    basis: evidence.basis,
    sourceIds: Object.freeze([...evidence.sourceIds]),
    ruleId: evidence.ruleId,
    statement: evidence.statement,
    ...(evidence.linkage ? { linkage: evidence.linkage } : {}),
    ...(evidence.resolvedMechanismIds
      ? { resolvedMechanismIds: Object.freeze([...evidence.resolvedMechanismIds]) }
      : {}),
    ...(evidence.unresolvedMechanismIds
      ? { unresolvedMechanismIds: Object.freeze([...evidence.unresolvedMechanismIds]) }
      : {})
  });
}

/**
 * Projects a profession candidate into AI DTO.
 */
function projectProfessionCandidate(
  candidate: CareerProfessionCandidate
): AiCareerProfessionCandidateFact {
  return Object.freeze({
    candidateId: candidate.candidateId,
    domain: candidate.domain,
    family: candidate.family,
    basis: candidate.basis,
    expressionTypes: Object.freeze([...candidate.expressionTypes]),
    mechanismTypes: Object.freeze([...candidate.mechanismTypes]),
    patternIds: Object.freeze([...candidate.patternIds]),
    d10Status: candidate.d10Status,
    evidence: Object.freeze(candidate.evidence.map(projectProfessionEvidence)),
    domainEvidenceIds: Object.freeze([...candidate.domainEvidenceIds]),
    relatedEvidenceIds: Object.freeze([...(candidate.relatedEvidenceIds ?? [])]),
    ruleId: candidate.ruleId
  });
}

/**
 * Projects the precomputed P2-10A CareerProfessionAnalysis into AI DTO.
 *
 * @param analysis - Precomputed profession analysis from P2-10A
 * @returns AiCareerProfessionFact with availability status
 */
export function projectCareerProfessionAnalysis(
  analysis?: CareerProfessionAnalysis
): AiCareerProfessionFact {
  if (!analysis) {
    return {
      availability: 'UNAVAILABLE' as AiAvailability,
      status: 'INSUFFICIENT_DATA',
      candidates: [],
      unresolvedExpressionTypes: [],
      mappedTypes: [],
      missingInputs: ['careerProfessionAnalysis'],
      d10Status: 'NOT_PROVIDED' as CareerProfessionD10Status
    };
  }

  const candidates: readonly AiCareerProfessionCandidateFact[] = Object.freeze(
    analysis.candidates.map(projectProfessionCandidate)
  );

  // Determine aggregate D10 status from candidates
  // Preserve d10Status as supplied; never convert UNAVAILABLE/NOT_PROVIDED to NOT_QUALIFIED
  let aggregateD10Status: CareerProfessionD10Status = 'NOT_PROVIDED';
  if (candidates.length > 0) {
    const hasQualified = candidates.some((c) => c.d10Status === 'QUALIFIED');
    const hasPartial = candidates.some((c) => c.d10Status === 'PARTIAL' || c.d10Status === 'CONFLICTED');
    const hasUnavailable = candidates.some((c) => c.d10Status === 'UNAVAILABLE');
    const hasNotProvided = candidates.some((c) => c.d10Status === 'NOT_PROVIDED');

    if (hasPartial) {
      aggregateD10Status = 'PARTIAL';
    } else if (hasQualified) {
      aggregateD10Status = 'QUALIFIED';
    } else if (hasUnavailable) {
      aggregateD10Status = 'UNAVAILABLE';
    } else if (hasNotProvided) {
      aggregateD10Status = 'NOT_PROVIDED';
    } else {
      aggregateD10Status = 'NOT_APPLICABLE';
    }
  }

  return Object.freeze({
    availability: 'AVAILABLE' as AiAvailability,
    status: analysis.status,
    candidates,
    unresolvedExpressionTypes: Object.freeze([...analysis.unresolvedExpressionTypes]),
    mappedTypes: Object.freeze([...analysis.mappedTypes]),
    missingInputs: Object.freeze([...analysis.missingInputs]),
    d10Status: aggregateD10Status
  });
}


/**
 * P4-07 AI projection. Reads only the already-produced deterministic
 * conclusionData.careerIntegratedInterpretation and preserves its claim state.
 */
export function projectCareerIntegratedInterpretation(
  interpretation?: DomainInterpretation
): AiCareerIntegratedInterpretationFact | undefined {
  if (interpretation?.domain !== 'CAREER') return undefined;
  const integrated = interpretation.conclusionData?.careerIntegratedInterpretation as
    | CareerIntegratedInterpretationResult
    | undefined;
  if (!integrated) return undefined;

  return deepFreeze({
    availability: integrated.availability,
    headline: integrated.narrative.headline,
    summary: integrated.narrative.summary,
    overallExplanation: integrated.narrative.overallExplanation,
    sections: integrated.narrative.sections.map(section => ({
      sectionId: section.sectionId,
      title: section.title,
      status: section.status,
      ...(section.headline ? { headline: section.headline } : {}),
      paragraphs: [...section.paragraphs],
      claimIds: [...section.claimIds],
      limitationCodes: [...section.limitationCodes]
    })),
    claims: integrated.claims.map(claim => ({
      id: claim.id,
      kind: claim.kind,
      status: claim.status,
      statementCode: claim.statementCode,
      canonicalSources: [...new Set(claim.canonicalSourceReferences.map(ref => ref.source))].sort(),
      evidenceIdentityKeys: [...claim.evidenceIdentityKeys],
      occurrenceIds: [...claim.occurrenceIds],
      relationshipIds: [...claim.relationshipIds],
      limitationCodes: [...claim.limitationCodes],
      parameters: { ...claim.parameters },
      aiContextReferenceResolution: claim.evidenceIdentityKeys.length === 0 ? 'RESOLVED' as const : 'UNASSESSED' as const,
      unresolvedEvidenceIdentityKeys: []
    })),
    limitations: integrated.limitations.map(limitation => ({
      code: limitation.code,
      affectedAssessment: limitation.affectedAssessment,
      preventsClaims: [...limitation.preventsClaims]
    })),
    diagnostics: [...integrated.diagnostics]
  });
}

/**
 * Classify P4 claim evidenceIdentityKeys against the AI context evidence
 * lookup map. This is lookup resolution only — it says whether each key was
 * found in the map the AI prompt will see; canonical claim validity remains
 * owned by Phase 3 evidence accounting. Missing references are reported on
 * the claim; no evidence is fabricated.
 */
export function classifyCareerIntegratedInterpretationEvidence(
  fact: AiCareerIntegratedInterpretationFact,
  evidenceLookup: ReadonlyMap<string, unknown>
): AiCareerIntegratedInterpretationFact {
  return deepFreeze({
    ...fact,
    claims: fact.claims.map(claim => {
      const unresolved = claim.evidenceIdentityKeys.filter(id => !evidenceLookup.has(id));
      const resolution = claim.evidenceIdentityKeys.length === 0 || unresolved.length === 0
        ? 'RESOLVED' as const
        : unresolved.length === claim.evidenceIdentityKeys.length
          ? 'UNRESOLVED' as const
          : 'PARTIAL' as const;
      return {
        ...claim,
        aiContextReferenceResolution: resolution,
        unresolvedEvidenceIdentityKeys: unresolved
      };
    })
  });
}
