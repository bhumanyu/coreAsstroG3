import { isConsumableCareerExpression, isEstablishingMechanismEvidence } from '../careerExpression/careerExpressionSourceIntegrity';
import type {
  CareerExpressionAnalysisResult,
  CareerExpressionCandidate,
  CareerExpressionCanonicalCandidate,
  CareerExpressionType
} from '../careerExpression/careerExpressionTypes';
import type {
  CareerMechanismCandidate,
  CareerMechanismType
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
import type {
  DomainEvidence
} from '../../interpretation/DomainEvidence';
import type {
  CareerProfessionInput,
  CareerProfessionAnalysis,
  CareerProfessionAnalysisStatus,
  CareerProfessionRankingStatus,
  CareerProfessionAnalysisDiagnostic,
  CareerProfessionCandidate,
  CareerProfessionEvidence,
  CareerProfessionProvenance,
  CareerProfessionD10Qualification
} from './careerProfessionTypes';
import type { CareerProfessionRule } from './careerProfessionRules';
import { resolveCareerD10ModeFromExpressionType, resolveCareerD10MappingGranularity } from '../careerD10ModeMapping';
import { buildCareerProfessionRanking, getProfessionRankingBlockers } from './careerProfessionRanking';

import { CAREER_PROFESSION_RULES, WITHHELD_PROFESSION_SECTOR_RULES } from './careerProfessionRules';
import {
  createProfessionCandidateId,
  createProfessionEvidenceId,
  codePointCompare,
  canonicalSortProfessionCandidates,
  canonicalSortProfessionEvidence,
  deduplicateProfessionCandidates,
  deduplicateProfessionEvidence,
  mergeProfessionProvenances,
  freezeProfessionCandidate,
  freezeProfessionAnalysis,
  resolveCandidateDomainEvidence
} from './careerProfessionUtils';

/**
 * P2-10A Career Profession Engine
 *
 * This module implements the profession resolution engine that converts already-computed
 * canonical career outputs into broad professional-domain candidates and profession families.
 *
 * Key features:
 * - Pattern-scoped resolution: resolves rules within each patternId scope
 * - D10 qualification-only: D10 only qualifies existing candidates, never creates them
 * - No astrology recalculation: consumes pre-computed outputs only
 * - No planet→job mapping: uses expression/mechanism types only
 * - Deterministic output: equivalent input order produces byte-identical output
 *
 * BOUNDARY ENFORCEMENT: This module must NOT import from:
 * - careerDasha
 * - d10/ (except careerD10 canonical types for qualification-only)
 * - careerFinalSynthesis
 * - domain/timing
 * - transit
 * - ai
 * - Any raw horoscope/chart astrology calculation
 */

/**
 * Build career profession analysis from input.
 * Per spec §5 and §6: pattern-scoped resolution with D10 qualification-only.
 *
 * @param input - Career profession input with expressions, mechanisms, and optional context
 * @returns Career profession analysis with candidates, status, and provenance
 */
export function buildCareerProfessionAnalysis(
  input: CareerProfessionInput
): CareerProfessionAnalysis {
  // Extract inputs
  const { expressions, mechanisms, career10HFoundation, career10LFoundation, careerD10CanonicalAnalysis, domainEvidence } = input;

  // Build index maps for pattern-scoped resolution
  const examinedExpressions = expressions.expressions.filter(isConsumableCareerExpression);
  const expressionsByPattern = indexExpressionsByPattern(examinedExpressions);
  const mechanismsByPattern = indexMechanismsByPattern(mechanisms);

  // Collect all pattern IDs from expressions and mechanisms
  const allPatternIds = new Set<string>();
  for (const patternId of Object.keys(expressionsByPattern)) {
    allPatternIds.add(patternId);
  }
  for (const patternId of Object.keys(mechanismsByPattern)) {
    allPatternIds.add(patternId);
  }

  // Resolve candidates within each pattern scope
  const candidates: CareerProfessionCandidate[] = [];
  const unresolvedExpressionEvidenceIds = new Set<string>();
  const unresolvedMechanismRelationshipIds = new Set<string>();
  const conflictingDomainOccurrenceIds = new Set<string>();
  const allConsumedExpressionTypes = new Set<CareerExpressionType>();
  let matchedRuleCount = 0;

  for (const patternId of allPatternIds) {
    const patternExpressions = expressionsByPattern[patternId] || [];
    const patternMechanisms = mechanismsByPattern[patternId] || [];

    // Resolve rules within this pattern scope
    const patternResult = resolveRulesInPattern(
      patternId,
      patternExpressions,
      patternMechanisms,
      career10HFoundation,
      career10LFoundation,
      domainEvidence
    );
    matchedRuleCount += patternResult.matchedRuleCount;
    for (const sourceId of patternResult.unresolvedExpressionEvidenceIds) {
      unresolvedExpressionEvidenceIds.add(sourceId);
    }
    for (const sourceId of patternResult.unresolvedMechanismRelationshipIds) {
      unresolvedMechanismRelationshipIds.add(sourceId);
    }
    for (const occurrenceId of patternResult.conflictingDomainOccurrenceIds) {
      conflictingDomainOccurrenceIds.add(occurrenceId);
    }

    // Track consumed expression types
    for (const candidate of patternResult.candidates) {
      for (const exprType of candidate.expressionTypes) {
        allConsumedExpressionTypes.add(exprType);
      }
    }

    candidates.push(...patternResult.candidates);
  }

  // Apply D10 qualification to existing candidates only
  const d10Inputs = canonicalSortProfessionCandidates(deduplicateProfessionCandidates(candidates));
  const retainedCandidates = applyD10Qualification(d10Inputs, careerD10CanonicalAnalysis, examinedExpressions, mechanisms);

  // Compute unresolved expression types
  const allExpressionTypes = new Set<CareerExpressionType>();
  for (const expr of expressions.expressions) {
    allExpressionTypes.add(expr.expressionType);
  }
  const unresolvedExpressionTypes: CareerExpressionType[] = [...allExpressionTypes]
    .filter(type => !allConsumedExpressionTypes.has(type))
    .sort(codePointCompare);

  // Compute mapped types (from actually consumed expression types)
  const mappedTypes: CareerExpressionType[] = [...allConsumedExpressionTypes].sort(codePointCompare);

  // Compute missing inputs
  const missingInputs: string[] = [];
  if (!career10HFoundation) {
    missingInputs.push('career10HFoundation');
  }
  if (!career10LFoundation) {
    missingInputs.push('career10LFoundation');
  }
  if (!careerD10CanonicalAnalysis) {
    missingInputs.push('careerD10CanonicalAnalysis');
  }
  if (!domainEvidence) {
    missingInputs.push('domainEvidence');
  }

  // Build provenance from emitted candidates' evidence only
  const provenance = buildProvenance(retainedCandidates);
  const evidenceIds = new Set((domainEvidence ?? []).map(item => item.id));
  const blockersById = new Map(retainedCandidates.map(candidate => [candidate.candidateId, getProfessionRankingBlockers(candidate, evidenceIds)]));
  const rankingInputCandidates = retainedCandidates.filter(candidate => blockersById.get(candidate.candidateId)!.length === 0);
  const ranking = buildCareerProfessionRanking({
    candidates: retainedCandidates,
    domainEvidence,
    natalPromiseDirection: input.natalPromiseDirection
  });

  const d10RemovedCandidateCount = d10Inputs.length - retainedCandidates.length;
  const allCandidatesRemovedByD10 = candidates.length > 0 && retainedCandidates.length === 0;
  const sectorMappingWithheld = examinedExpressions.some(expression => WITHHELD_PROFESSION_SECTOR_RULES.some(rule =>
    rule.requiredExpressionTypes?.includes(expression.expressionType)));
  const baseStatus = resolveCareerProfessionAnalysisStatus({
    generatedCandidateCount: candidates.length,
    d10QualifiedCandidateCount: retainedCandidates.length,
    missingInputCount: missingInputs.length,
    rankingStatus: ranking.status
  });

  const status = sectorMappingWithheld && baseStatus === 'COMPLETE' ? 'PARTIAL' : baseStatus;
  const diagnostics: CareerProfessionAnalysisDiagnostic[] = [];
  if (sectorMappingWithheld) {
    diagnostics.push('PROFESSION_SECTOR_MAPPING_WITHHELD');
  }
  const zeroEvidenceCandidateCount = retainedCandidates.filter(
    candidate => candidate.evidenceOccurrenceIds.length === 0
  ).length;
  const partialLinkageCandidateCount = retainedCandidates.filter(
    candidate => candidate.linkageCoverage === 'PARTIAL'
  ).length;
  if (missingInputs.length > 0) {
    diagnostics.push('PROFESSION_INPUTS_MISSING');
  }
  if (d10RemovedCandidateCount > 0) {
    diagnostics.push('PROFESSION_D10_CANDIDATES_REMOVED');
  }
  if (allCandidatesRemovedByD10) {
    diagnostics.push('ALL_CANDIDATES_REMOVED_BY_D10_QUALIFICATION');
  }
  if (zeroEvidenceCandidateCount > 0) {
    diagnostics.push('PROFESSION_ZERO_EVIDENCE_CANDIDATES');
  }
  if (partialLinkageCandidateCount > 0) {
    diagnostics.push('PROFESSION_PARTIAL_LINKAGE_CANDIDATES');
  }
  if (unresolvedExpressionEvidenceIds.size > 0) {
    diagnostics.push('PROFESSION_UNRESOLVED_EXPRESSION_EVIDENCE');
  }
  if (unresolvedMechanismRelationshipIds.size > 0) {
    diagnostics.push('PROFESSION_UNRESOLVED_MECHANISM_PROVENANCE');
  }
  if (conflictingDomainOccurrenceIds.size > 0) {
    diagnostics.push('PROFESSION_CONFLICTING_EVIDENCE_OCCURRENCES');
  }
  if (candidates.length === 0) {
    if (unresolvedExpressionTypes.length > 0 && mappedTypes.length === 0) {
      diagnostics.push('NO_PROFESSION_RULE_MATCHED');
    } else {
      diagnostics.push('NO_PROFESSION_CANDIDATES_AVAILABLE');
    }
  }
  if (
    candidates.length > 0 &&
    ranking.status === 'UNAVAILABLE' &&
    ranking.diagnostics.some(diagnostic =>
      diagnostic === 'D1_PROMISE_DIRECTION_NOT_PROVIDED' ||
      diagnostic === 'D1_NATAL_PROMISE_NOT_ESTABLISHED' ||
      diagnostic === 'D1_NATAL_PROMISE_MIXED_CONTESTED'
    )
  ) {
    diagnostics.push('PROFESSION_RANKING_REJECTED_BY_D1_GATE');
  }

  // Sort and deduplicate candidates
  const promotedIds = new Set(ranking.rankedCandidates.flatMap(item => item.supportingCandidateIds));
  const sortedCandidates = retainedCandidates.map(candidate => {
    const blockers = blockersById.get(candidate.candidateId)!;
    const promoted = promotedIds.has(candidate.candidateId);
    return Object.freeze({
      ...candidate,
      rankingAssessment: Object.freeze({
        eligible: blockers.length === 0,
        promoted,
        reasons: Object.freeze(blockers.length ? [...blockers]
          : promoted ? [] : [...ranking.diagnostics])
      })
    });
  });
  // Freeze and return
  return freezeProfessionAnalysis({
    candidates: sortedCandidates,
    ranking,
    status: status as 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT_DATA',
    diagnostics,
    stageCounts: {
      inputExpressions: expressions.expressions.length,
      examinedExpressions: examinedExpressions.length,
      matchedRules: matchedRuleCount,
      generatedCandidates: candidates.length,
      d10ProcessedCandidates: d10Inputs.length,
      retainedCandidates: retainedCandidates.length,
      deduplicatedCandidates: candidates.length - d10Inputs.length,
      uniqueCandidateFamilies: new Set(retainedCandidates.map(item => JSON.stringify([item.domain, item.family]))).size,
      d10QualifiedCandidates: retainedCandidates.filter(item => item.d10Status === 'QUALIFIED').length,
      d10RemovedCandidates: d10RemovedCandidateCount,
      rankingEligibleCandidates: rankingInputCandidates.length,
      promotedCandidates: promotedIds.size,
      rankedUniqueFamilies: ranking.rankedCandidates.length,
      rankedCandidates: ranking.rankedCandidates.length
    },
    unresolvedExpressionTypes,
    mappedTypes,
    missingInputs,
    provenance
  });
}

/**
 * An empty retained set after candidates were generated is insufficient data.
 * d10QualifiedCandidateCount is the historical parameter name for retained
 * candidates; actual D10 qualification counts are calculated independently.
 */
export function resolveCareerProfessionAnalysisStatus(input: {
  readonly generatedCandidateCount: number;
  readonly d10QualifiedCandidateCount: number;
  readonly missingInputCount: number;
  readonly rankingStatus: CareerProfessionRankingStatus;
}): CareerProfessionAnalysisStatus {
  if (input.generatedCandidateCount === 0) return 'INSUFFICIENT_DATA';
  if (
    input.d10QualifiedCandidateCount === 0
  ) {
    return 'INSUFFICIENT_DATA';
  }
  if (
    input.missingInputCount > 0 ||
    input.rankingStatus !== 'AVAILABLE'
  ) {
    return 'PARTIAL';
  }
  return 'COMPLETE';
}

/**
 * Index expressions by pattern ID for pattern-scoped resolution.
 */
function indexExpressionsByPattern(
  expressions: readonly CareerExpressionCandidate[]
): Record<string, CareerExpressionCandidate[]> {
  const index: Record<string, CareerExpressionCandidate[]> = {};

  for (const expr of expressions) {
    for (const patternId of expr.provenance.patternIds) {
      if (!index[patternId]) {
        index[patternId] = [];
      }
      index[patternId].push(expr);
    }
  }

  // Sort expressions within each pattern
  for (const patternId of Object.keys(index)) {
    index[patternId].sort((a, b) => codePointCompare(a.expressionId, b.expressionId));
  }

  return index;
}

/**
 * Index mechanisms by pattern ID for pattern-scoped resolution.
 */
function indexMechanismsByPattern(
  mechanisms: readonly CareerMechanismCandidate[]
): Record<string, CareerMechanismCandidate[]> {
  const index: Record<string, CareerMechanismCandidate[]> = {};

  for (const mech of mechanisms) {
    const patternId = mech.patternId;
    if (!index[patternId]) {
      index[patternId] = [];
    }
    index[patternId].push(mech);
  }

  // Sort mechanisms within each pattern
  for (const patternId of Object.keys(index)) {
    index[patternId].sort((a, b) => codePointCompare(a.candidateId, b.candidateId));
  }

  return index;
}

/**
 * Resolve rules within a single pattern scope.
 * Per spec §6: pattern-scoped resolution with source-linked rule resolution.
 *
 * Mechanisms and expressions from different patterns are NOT combined to satisfy a rule.
 * Candidate identity includes the source-pattern set so candidates from distinct patterns are not collapsed.
 *
 * Source-linked resolution (P1):
 * - For expression-driven rules: select only expressions whose expressionType matches the rule
 *   AND verify their sourceMechanismIds reference the pattern's mechanism candidates
 * - For mechanism composites: require all requiredMechanismTypes to be present AND share
 *   a deterministic source relationship (referenced together by at least one expression in the pattern)
 * - Pass only the satisfying expressions/mechanisms into buildCandidateFromRule and buildEvidence
 */
function resolveRulesInPattern(
  patternId: string,
  patternExpressions: readonly CareerExpressionCandidate[],
  patternMechanisms: readonly CareerMechanismCandidate[],
  career10HFoundation?: Career10HFoundation,
  career10LFoundation?: Career10LFoundation,
  domainEvidence?: readonly DomainEvidence[]
): { candidates: CareerProfessionCandidate[]; matchedRuleCount: number; unresolvedExpressionEvidenceIds: readonly string[]; unresolvedMechanismRelationshipIds: readonly string[]; conflictingDomainOccurrenceIds: readonly string[] } {
  const candidates: CareerProfessionCandidate[] = [];
  const unresolvedExpressionEvidenceIds = new Set<string>();
  const unresolvedMechanismRelationshipIds = new Set<string>();
  const conflictingDomainOccurrenceIds = new Set<string>();
  let matchedRuleCount = 0;

  // Build mechanism ID set for source linkage verification
  const patternMechanismIds = new Set<string>();
  for (const mech of patternMechanisms) {
    patternMechanismIds.add(mech.candidateId);
  }

  // Build mechanism type set for mechanism composite rules
  const mechanismTypes = new Set<CareerMechanismType>();
  for (const mech of patternMechanisms) {
    mechanismTypes.add(mech.mechanismType);
  }

  // Evaluate each rule in precedence order
  for (const rule of CAREER_PROFESSION_RULES) {
    const match = evaluateRule(
      rule,
      patternExpressions,
      patternMechanisms,
      patternMechanismIds,
      mechanismTypes,
      domainEvidence ?? []
    );
    if (match) {
      matchedRuleCount += 1;
      const { satisfyingExpressions, satisfyingMechanisms } = match;
      if (getLinkageCoverage(satisfyingExpressions, patternMechanismIds) === 'UNRESOLVED') {
        continue;
      }
      const { candidate, conflictingOccurrenceIds } = buildCandidateFromRule(
        rule,
        patternId,
        satisfyingExpressions,
        satisfyingMechanisms,
        career10HFoundation,
        career10LFoundation,
        domainEvidence,
        patternMechanismIds
      );
      for (const sourceId of candidate.unresolvedExpressionEvidenceIds) {
        unresolvedExpressionEvidenceIds.add(sourceId);
      }
      for (const sourceId of candidate.unresolvedMechanismRelationshipIds) {
        unresolvedMechanismRelationshipIds.add(sourceId);
      }
      for (const occurrenceId of conflictingOccurrenceIds) {
        conflictingDomainOccurrenceIds.add(occurrenceId);
      }
      candidates.push(candidate);
    }
  }

  return {
    candidates,
    matchedRuleCount,
    unresolvedExpressionEvidenceIds: Object.freeze([...unresolvedExpressionEvidenceIds].sort(codePointCompare)),
    unresolvedMechanismRelationshipIds: Object.freeze([...unresolvedMechanismRelationshipIds].sort(codePointCompare)),
    conflictingDomainOccurrenceIds: Object.freeze([...conflictingDomainOccurrenceIds].sort(codePointCompare))
  };
}

function getLinkageCoverage(
  expressions: readonly CareerExpressionCandidate[],
  patternMechanismIds: ReadonlySet<string>
): 'FULL' | 'PARTIAL' | 'UNRESOLVED' {
  const sourceMechanismIds = expressions.flatMap(expression => expression.sourceMechanismIds);
  if (sourceMechanismIds.length === 0) return 'UNRESOLVED';

  const resolvedCount = sourceMechanismIds.filter(id => patternMechanismIds.has(id)).length;
  if (resolvedCount === 0) return 'UNRESOLVED';
  return resolvedCount === sourceMechanismIds.length ? 'FULL' : 'PARTIAL';
}

/**
 * Evaluate a rule against available expression and mechanism types with source linkage.
 * Per spec §4: composite rules require ALL listed mechanism types (every check).
 * Per spec P1: source-linked resolution - expressions must reference pattern mechanisms.
 * For mechanism composites: STRONG source-linkage contract - required mechanisms must be
 * referenced together by at least one expression in the pattern (shared source relationship).
 *
 * Returns null if rule does not match, or the satisfying expressions/mechanisms if it does.
 */
function evaluateRule(
  rule: CareerProfessionRule,
  patternExpressions: readonly CareerExpressionCandidate[],
  patternMechanisms: readonly CareerMechanismCandidate[],
  patternMechanismIds: Set<string>,
  mechanismTypes: Set<CareerMechanismType>,
  domainEvidence: readonly DomainEvidence[]
): { satisfyingExpressions: readonly CareerExpressionCandidate[]; satisfyingMechanisms: readonly CareerMechanismCandidate[] } | null {
  // At least one of requiredExpressionTypes or requiredMechanismTypes must be specified
  if (
    (!rule.requiredExpressionTypes || rule.requiredExpressionTypes.length === 0) &&
    (!rule.requiredMechanismTypes || rule.requiredMechanismTypes.length === 0)
  ) {
    return null;
  }

  // Source-linked expression resolution
  const satisfyingExpressions: CareerExpressionCandidate[] = [];
  if (rule.requiredExpressionTypes && rule.requiredExpressionTypes.length > 0) {
    // Select only expressions whose expressionType matches the rule
    // AND verify their sourceMechanismIds reference the pattern's mechanism candidates
    for (const expr of patternExpressions) {
      if (rule.requiredExpressionTypes.includes(expr.expressionType)) {
        // Verify source linkage: expression must reference at least one mechanism in this pattern
        // PARTIAL RESOLUTION POLICY: An expression is valid if at least one of its sourceMechanismIds
        // resolves to a pattern mechanism. Unresolved source references are ignored for validity,
        // but only actually-resolved mechanism IDs are included in evidence sourceIds.
        const hasSourceLinkage = expr.sourceMechanismIds.some(id => patternMechanismIds.has(id));
        if (hasSourceLinkage) {
          satisfyingExpressions.push(expr);
        }
      }
    }

    // All required expression types must be present with source linkage
    const presentExpressionTypes = new Set(satisfyingExpressions.map(e => e.expressionType));
    const hasAllExpressions = rule.requiredExpressionTypes.every(type =>
      presentExpressionTypes.has(type)
    );
    if (!hasAllExpressions) {
      return null;
    }
  }

  // Source-linked mechanism resolution
  const satisfyingMechanisms: CareerMechanismCandidate[] = [];
  if (rule.requiredMechanismTypes && rule.requiredMechanismTypes.length > 0) {
    // Require all requiredMechanismTypes to be present in the source-linked mechanism set
    const hasAllMechanisms = rule.requiredMechanismTypes.every(type =>
      mechanismTypes.has(type)
    );
    if (!hasAllMechanisms) {
      return null;
    }

    // STRONG source-linkage contract for mechanism composites:
    // Require mechanisms to share a deterministic source relationship.
    // A mechanism composite is valid only if the required mechanisms are
    // referenced together by at least one expression in the pattern, indicating
    // they participate in a common qualifying relationship rather than merely co-occurring.
    if (rule.requiredMechanismTypes.length > 1) {
      // Build a map from mechanism ID to mechanism type
      const mechanismIdToType = new Map<string, CareerMechanismType>();
      for (const mech of patternMechanisms) {
        mechanismIdToType.set(mech.candidateId, mech.mechanismType);
      }

      // Capture the exact mechanism instances referenced by qualifying expressions
      const referencedMechanismIds = new Set<string>();
      for (const expr of patternExpressions) {
        if (!hasCompleteExpressionQualification(expr, patternMechanisms, domainEvidence)) {
          continue;
        }
        const referencedMechanismTypes = new Set<CareerMechanismType>();
        const exprReferencedIds: string[] = [];
        for (const mechId of expr.sourceMechanismIds) {
          const mechType = mechanismIdToType.get(mechId);
          if (mechType && rule.requiredMechanismTypes!.includes(mechType)) {
            referencedMechanismTypes.add(mechType);
            exprReferencedIds.push(mechId);
          }
        }
        // If this expression references all required mechanism types, capture its referenced IDs
        // (only the IDs that match required types, not all sourceMechanismIds)
        if (referencedMechanismTypes.size === rule.requiredMechanismTypes.length) {
          if (!satisfyingExpressions.some(item => item.expressionId === expr.expressionId)) {
            satisfyingExpressions.push(expr);
          }
          for (const id of exprReferencedIds) {
            referencedMechanismIds.add(id);
          }
        }
      }

      // If no expression references all required mechanism types together, reject
      if (referencedMechanismIds.size === 0) {
        return null;
      }

      // Build satisfyingMechanisms from only the captured instance IDs
      const mechanismIdToMechanism = new Map<string, CareerMechanismCandidate>();
      for (const mech of patternMechanisms) {
        mechanismIdToMechanism.set(mech.candidateId, mech);
      }
      for (const id of referencedMechanismIds) {
        const mech = mechanismIdToMechanism.get(id);
        if (mech) {
          satisfyingMechanisms.push(mech);
        }
      }
    } else {
      // Single mechanism type: collect all mechanisms of that type
      for (const mech of patternMechanisms) {
        if (rule.requiredMechanismTypes.includes(mech.mechanismType)) {
          satisfyingMechanisms.push(mech);
        }
      }
    }
  }

  return { satisfyingExpressions, satisfyingMechanisms };
}

function hasCompleteExpressionQualification(
  expression: CareerExpressionCandidate,
  mechanisms: readonly CareerMechanismCandidate[],
  domainEvidence: readonly DomainEvidence[]
): boolean {
  const canonicalExpression = expression as CareerExpressionCandidate & {
    readonly qualificationStatus?: unknown;
    readonly qualification?: unknown;
  };
  if (canonicalExpression.qualificationStatus !== 'QUALIFIED') return false;

  const qualification = canonicalExpression.qualification;
  if (typeof qualification !== 'object' || qualification === null) return false;
  const qualified = qualification as {
    readonly qualificationStatus?: unknown;
    readonly ruleIds?: unknown;
    readonly provenance?: unknown;
  };
  if (
    qualified.qualificationStatus !== 'QUALIFIED' ||
    !Array.isArray(qualified.ruleIds) ||
    qualified.ruleIds.length === 0 ||
    typeof qualified.provenance !== 'object' ||
    qualified.provenance === null
  ) {
    return false;
  }

  const provenance = qualified.provenance as {
    readonly mechanismId?: unknown;
    readonly ruleIds?: unknown;
    readonly sourceMechanismIds?: unknown;
    readonly sourceEvidenceIds?: unknown;
  };
  if (
    typeof provenance.mechanismId !== 'string' ||
    provenance.mechanismId.length === 0 ||
    !Array.isArray(provenance.ruleIds) ||
    !Array.isArray(provenance.sourceMechanismIds) ||
    !Array.isArray(provenance.sourceEvidenceIds) ||
    provenance.sourceEvidenceIds.length === 0
  ) {
    return false;
  }

  const qualificationRuleIds = qualified.ruleIds;
  const provenanceRuleIds = provenance.ruleIds;
  const provenanceMechanismIds = provenance.sourceMechanismIds;
  const mechanismIds = new Set(mechanisms.map(mechanism => mechanism.candidateId));
  const evidenceIds = new Set(domainEvidence.map(item => item.id));
  return (
    qualificationRuleIds.every(ruleId => provenanceRuleIds.includes(ruleId)) &&
    expression.sourceMechanismIds.every(id => provenanceMechanismIds.includes(id)) &&
    provenanceMechanismIds.every(id => mechanismIds.has(id)) &&
    provenance.sourceEvidenceIds.every(id => evidenceIds.has(id))
  );
}

/**
 * Build a profession candidate from a matching rule.
 * Uses only the satisfying expressions/mechanisms that passed source-linked evaluation.
 */
function buildCandidateFromRule(
  rule: CareerProfessionRule,
  patternId: string,
  satisfyingExpressions: readonly CareerExpressionCandidate[],
  satisfyingMechanisms: readonly CareerMechanismCandidate[],
  career10HFoundation?: Career10HFoundation,
  career10LFoundation?: Career10LFoundation,
  domainEvidence?: readonly DomainEvidence[],
  patternMechanismIds?: Set<string>
): { candidate: CareerProfessionCandidate; conflictingOccurrenceIds: readonly string[] } {
  // Collect expression types that match the rule
  const matchedExpressionTypes: CareerExpressionType[] = rule.requiredExpressionTypes
    ? [...rule.requiredExpressionTypes]
    : [...new Set(satisfyingExpressions.map(expression => expression.expressionType))]
      .sort(codePointCompare);

  // Collect mechanism types that match the rule
  const matchedMechanismTypes: CareerMechanismType[] = [];
  if (rule.requiredMechanismTypes) {
    for (const type of rule.requiredMechanismTypes) {
      matchedMechanismTypes.push(type);
    }
  }

  // Build evidence using only satisfying expressions/mechanisms
  const evidence = buildEvidence(
    rule,
    satisfyingExpressions,
    satisfyingMechanisms,
    career10HFoundation,
    career10LFoundation,
    patternMechanismIds
  );

  // Resolve canonical DomainEvidence via C8 provenance source IDs
  // (expression.provenance.evidenceIds + mechanism.provenance.relationshipIds)
  // against DomainEvidence.id/identityKey. relatedEvidenceIds is upstream-only
  // provenance and is never used for candidate linkage. Preserve occurrence IDs,
  // semantic identity keys, and root identity keys in their own namespaces.
  const domainEvidenceResolution = resolveCandidateDomainEvidence(
    satisfyingExpressions,
    satisfyingMechanisms,
    domainEvidence ?? []
  );
  const domainEvidenceIds = domainEvidenceResolution.occurrenceIds;
  const relatedEvidenceIds = domainEvidenceResolution.occurrenceIds;
  const evidenceOccurrenceIds = domainEvidenceResolution.occurrenceIds;
  const semanticIdentityKeys = domainEvidenceResolution.semanticIdentityKeys;
  const rootIdentityKeys = domainEvidenceResolution.rootIdentityKeys;

  // Build candidate ID (pattern-scoped with ruleId for identity)
  const candidateId = createProfessionCandidateId(
    rule.domain,
    rule.family,
    [patternId],
    rule.basis,
    rule.ruleId
  );

  // Build candidate
  const candidate = Object.freeze({
    candidateId,
    domain: rule.domain,
    family: rule.family,
    basis: rule.basis,
    expressionTypes: Object.freeze(matchedExpressionTypes.sort(codePointCompare)),
    mechanismTypes: Object.freeze(matchedMechanismTypes.sort(codePointCompare)),
    patternIds: Object.freeze([patternId]),
    linkageCoverage: getLinkageCoverage(
      satisfyingExpressions,
      patternMechanismIds ?? new Set<string>()
    ),
    d10Status: 'NOT_PROVIDED', // Will be updated by applyD10Qualification
    evidenceOccurrenceIds: Object.freeze([...evidenceOccurrenceIds]),
    evidenceResolution: domainEvidenceResolution.evidenceResolution,
    unresolvedExpressionEvidenceIds: Object.freeze([...domainEvidenceResolution.unresolvedExpressionEvidenceIds]),
    unresolvedMechanismRelationshipIds: Object.freeze([...domainEvidenceResolution.unresolvedMechanismRelationshipIds]),
    mechanismProvenanceResolution: domainEvidenceResolution.mechanismProvenanceResolution,
    semanticIdentityKeys: Object.freeze([...semanticIdentityKeys]),
    rootIdentityKeys: Object.freeze([...rootIdentityKeys]),
    evidence: Object.freeze(canonicalSortProfessionEvidence(evidence)),
    domainEvidenceIds: Object.freeze([...domainEvidenceIds]),
    relatedEvidenceIds: Object.freeze([...relatedEvidenceIds]),
    ruleId: rule.ruleId
  });

  return Object.freeze({
    candidate,
    conflictingOccurrenceIds: domainEvidenceResolution.conflictingOccurrenceIds
  });
}

/**
 * Build evidence for a candidate.
 * For expression-based evidence, sourceIds include only the expression IDs themselves.
 * Mechanism source linkage is validated during rule evaluation, not included in evidence sourceIds.
 * For expression-based evidence, linkage metadata is computed to distinguish COMPLETE from PARTIAL resolution.
 * For mechanism-based evidence, patternMechanisms is the already-narrowed satisfyingMechanisms set
 * (only the exact instances referenced by qualifying expressions for composites).
 */
function buildEvidence(
  rule: CareerProfessionRule,
  patternExpressions: readonly CareerExpressionCandidate[],
  patternMechanisms: readonly CareerMechanismCandidate[],
  career10HFoundation?: Career10HFoundation,
  career10LFoundation?: Career10LFoundation,
  patternMechanismIds?: Set<string>
): CareerProfessionEvidence[] {
  const evidence: CareerProfessionEvidence[] = [];

  // Expression-based evidence
  if (rule.basis === 'EXPRESSION' && rule.requiredExpressionTypes) {
    const expressionIds = patternExpressions
      .filter(e => rule.requiredExpressionTypes!.includes(e.expressionType))
      .map(e => e.expressionId);

    if (expressionIds.length > 0) {
      // Compute linkage metadata for expression-based evidence
      let linkage: 'COMPLETE' | 'PARTIAL' | undefined;
      let resolvedMechanismIds: readonly string[] | undefined;
      let unresolvedMechanismIds: readonly string[] | undefined;

      if (patternMechanismIds) {
        const allResolved: string[] = [];
        const allUnresolved: string[] = [];

        for (const expr of patternExpressions) {
          if (rule.requiredExpressionTypes!.includes(expr.expressionType)) {
            for (const mechId of expr.sourceMechanismIds) {
              if (patternMechanismIds.has(mechId)) {
                allResolved.push(mechId);
              } else {
                allUnresolved.push(mechId);
              }
            }
          }
        }

        // Deduplicate and sort
        const uniqueResolved = Object.freeze([...new Set(allResolved)].sort(codePointCompare));
        const uniqueUnresolved = Object.freeze([...new Set(allUnresolved)].sort(codePointCompare));

        // Determine linkage: COMPLETE if no unresolved IDs, PARTIAL otherwise
        linkage = uniqueUnresolved.length === 0 ? 'COMPLETE' : 'PARTIAL';
        resolvedMechanismIds = uniqueResolved;
        unresolvedMechanismIds = uniqueUnresolved;
      }

      evidence.push(Object.freeze({
        evidenceId: createProfessionEvidenceId('EXPRESSION', rule.ruleId, expressionIds),
        basis: 'EXPRESSION',
        sourceIds: Object.freeze(expressionIds.sort(codePointCompare)),
        ruleId: rule.ruleId,
        statement: `Expression types ${rule.requiredExpressionTypes.join(', ')} establish ${rule.domain}/${rule.family}`,
        linkage,
        resolvedMechanismIds,
        unresolvedMechanismIds
      }));
    }
  }

  // Mechanism-based evidence
  if (rule.basis === 'MECHANISM' && rule.requiredMechanismTypes) {
    // Use the already-narrowed satisfyingMechanisms set directly
    // (satisfyingMechanisms already contains only the exact instances referenced by qualifying expressions)
    const mechanismIds = patternMechanisms
      .map(m => m.candidateId);

    if (mechanismIds.length > 0) {
      evidence.push(Object.freeze({
        evidenceId: createProfessionEvidenceId('MECHANISM', rule.ruleId, mechanismIds),
        basis: 'MECHANISM',
        sourceIds: Object.freeze(mechanismIds.sort(codePointCompare)),
        ruleId: rule.ruleId,
        statement: `Mechanism types ${rule.requiredMechanismTypes.join(', ')} establish ${rule.domain}/${rule.family}`
      }));
    }
  }

  // 10H foundation (accepted-but-unused context this pass)
  // 10H provides context but does not establish candidates
  // This is not tracked in provenance or as establishing evidence
  // Actual refinement rules are deferred to a scoped follow-up
  if (career10HFoundation) {
    // Context accepted but not used in this pass
  }

  // 10L foundation (accepted-but-unused context this pass)
  // 10L provides context but does not establish candidates
  // This is not tracked in provenance or as establishing evidence
  // Actual refinement rules are deferred to a scoped follow-up
  if (career10LFoundation) {
    // Context accepted but not used in this pass
  }

  return evidence;
}

/**
 * Apply expression-specific D10 qualification through the explicit C8→C10
 * mechanism-provenance bridge. Expression IDs and legacy C10 expression IDs are
 * never compared. Only a RESOLVED C8→C10 mapping with shared source mechanism
 * candidate IDs may qualify an already-existing profession candidate.
 */
function applyD10Qualification(
  candidates: CareerProfessionCandidate[],
  careerD10CanonicalAnalysis: CareerD10CanonicalAnalysis | undefined,
  expressions: readonly CareerExpressionCandidate[],
  mechanisms: readonly CareerMechanismCandidate[]
): CareerProfessionCandidate[] {
  return candidates.map(candidate => {
    if (!careerD10CanonicalAnalysis) {
      return Object.freeze({
        ...candidate,
        d10Status: 'NOT_PROVIDED' as const,
        d10Qualification: Object.freeze({
          status: 'NOT_PROVIDED' as const,
          direction: 'UNDETERMINED' as const,
          effects: Object.freeze([]),
          evidenceOccurrenceIds: Object.freeze([]),
          counterEvidenceOccurrenceIds: Object.freeze([]),
          rootIdentityKeys: Object.freeze([])
        })
      });
    }

    const candidateMechanismIds = new Set(candidate.evidence.flatMap(item =>
      item.basis === 'MECHANISM'
        ? item.sourceIds
        : (item.resolvedMechanismIds ?? [])
    ));
    // Canonical channel: match exact consumed C8 IDs and complete C7 ownership.
    // Mode-only observations never become ranking bonuses or penalties.
    if (careerD10CanonicalAnalysis.expressionAssessments !== undefined) {
      const expressionIds = uniqueProfessionIds(candidate.evidence.filter(item => item.basis === 'EXPRESSION')
        .flatMap(item => item.sourceIds));
      const inventory = careerD10CanonicalAnalysis.expressionAssessments;
      const sourceMatches = (row: NonNullable<CareerD10CanonicalAnalysis['expressionAssessments']>[number]): boolean => {
        const matches = expressions.filter(expression => expression.expressionId === row.expressionId);
        if (matches.length !== 1) return false;
        const source = matches[0];
        const c8Status = 'qualificationStatus' in source
          ? (source as CareerExpressionCanonicalCandidate).qualificationStatus : 'CANDIDATE';
        if (source.expressionType !== row.expressionType || row.c8Status !== c8Status ||
          source.sourceMechanismIds.length !== row.sourceMechanismIds.length ||
          !source.sourceMechanismIds.every(id => row.sourceMechanismIds.includes(id))) return false;
        const mapping = resolveCareerD10ModeFromExpressionType(row.expressionType);
        if (mapping.status !== 'RESOLVED' || mapping.c10Mode !== row.mode ||
          row.scope !== resolveCareerD10MappingGranularity(row.expressionType)) return false;
        return row.links.every(link => {
          const c8Evidence = source.evidence.find(item => item.evidenceId === link.expressionEvidenceId &&
            item.sourceMechanismId === link.mechanismId && item.role === 'ESTABLISHING' &&
            item.sourceEvidenceIds.includes(link.mechanismEvidenceId));
          const matchingMechanisms = mechanisms.filter(item => item.candidateId === link.mechanismId);
          if (!c8Evidence || matchingMechanisms.length !== 1) return false;
          const mechanism = matchingMechanisms[0];
          return mechanism.evidence.some(item => item.evidenceId === link.mechanismEvidenceId &&
            isEstablishingMechanismEvidence(mechanism, item) &&
            item.participantIds.includes(`PLANET:${link.planet}`));
        });
      };
      const rows = inventory.filter(row =>
        inventory.filter(item => item.expressionId === row.expressionId).length === 1 &&
        expressionIds.includes(row.expressionId) && candidate.expressionTypes.includes(row.expressionType) &&
        (row.c8Status === 'CANDIDATE' || row.c8Status === 'QUALIFIED') &&
        resolveCareerD10ModeFromExpressionType(row.expressionType).status === 'RESOLVED' &&
        Array.isArray(row.links) && Array.isArray(row.factors) && Array.isArray(row.sourceMechanismIds) &&
        row.valid && row.sourceMechanismIds.length > 0 &&
        row.sourceMechanismIds.every(id => candidateMechanismIds.has(id)) &&
        row.links.length > 0 && row.links.every(link => row.sourceMechanismIds.includes(link.mechanismId)) &&
        row.sourceMechanismIds.every(id => row.links.some(link => link.mechanismId === id)) &&
        row.factors.every(factor => row.links.some(link => link.planet === factor.planet)) &&
        sourceMatches(row));
      const assessed = rows.filter(row => row.reason === 'ASSESSED' &&
        row.factors.length > 0 && row.status !== 'UNRESOLVED' && row.status !== 'UNAVAILABLE');
      const authoritative = assessed.filter(row => row.qualified && row.scope === 'EXPRESSION_TYPE' && row.c8Status === 'QUALIFIED');
      const complete = expressionIds.length > 0 && expressionIds.every(id =>
        authoritative.filter(row => row.expressionId === id).length === 1);
      const supports = authoritative.some(row => row.direction === 'SUPPORT');
      const challenges = authoritative.some(row => row.direction === 'CHALLENGE');
      const mixed = authoritative.some(row => row.direction === 'MIXED');
      const direction = mixed || (supports && challenges) ? 'MIXED' as const
        : challenges ? 'CHALLENGE' as const : complete && supports ? 'SUPPORT' as const : 'UNDETERMINED' as const;
      const status = complete && direction === 'SUPPORT' ? 'QUALIFIED' as const
        : challenges && !supports && !mixed ? 'CONFLICTED' as const
        : assessed.length > 0 ? 'PARTIAL' as const : 'UNAVAILABLE' as const;
      return Object.freeze({
        ...candidate, d10Status: status,
        d10Qualification: Object.freeze({
          status, direction,
          effects: Object.freeze(uniqueProfessionIds(authoritative.map(row => row.effect)) as CareerProfessionD10Qualification['effects']),
          // Factor IDs are C10 analytical identifiers, not global evidence occurrences.
          evidenceOccurrenceIds: Object.freeze([]),
          counterEvidenceOccurrenceIds: Object.freeze([]),
          rootIdentityKeys: Object.freeze([]),
          assessmentExpressionIds: Object.freeze(uniqueProfessionIds(assessed.map(row => row.expressionId))),
          assessmentFactorIds: Object.freeze(uniqueProfessionIds(assessed.flatMap(row => row.factors.map(factor => factor.factId))))
        })
      });
    }

    const candidateC10Modes = new Set(candidate.expressionTypes.flatMap(expressionType => {
      const resolution = resolveCareerD10ModeFromExpressionType(expressionType);
      return resolution.status === 'RESOLVED' ? [resolution.c10Mode] : [];
    }));
    const matchedQualifications = careerD10CanonicalAnalysis.expressionQualifications.filter(qualification => {
      if (qualification.mappingStatus !== 'RESOLVED' || !qualification.expression || !qualification.qualified) return false;
      if (!candidateC10Modes.has(qualification.expression.mode)) return false;
      const sourceMechanismIds = qualification.expression.sourceMechanismCandidateIds ?? [];
      // Require complete source ownership, not a single coincidental mechanism overlap.
      return sourceMechanismIds.length > 0 &&
        sourceMechanismIds.every(id => candidateMechanismIds.has(id));
    });

    if (matchedQualifications.length === 0) {
      return Object.freeze({
        ...candidate,
        d10Status: 'UNAVAILABLE' as const,
        d10Qualification: Object.freeze({
          status: 'UNAVAILABLE' as const,
          direction: 'UNDETERMINED' as const,
          effects: Object.freeze([]),
          evidenceOccurrenceIds: Object.freeze([]),
          counterEvidenceOccurrenceIds: Object.freeze([]),
          rootIdentityKeys: Object.freeze([])
        })
      });
    }

    const directions = new Set(matchedQualifications.map(item => item.direction));
    const hasChallenge = directions.has('CHALLENGE') ||
      matchedQualifications.some(item => item.effect === 'CONFLICTS' || item.effect === 'WEAKENS');
    const hasSupport = directions.has('SUPPORT');
    const hasMixed = directions.has('MIXED');
    const direction = hasChallenge && hasSupport ? 'MIXED'
      : hasChallenge ? 'CHALLENGE'
        : hasMixed ? 'MIXED'
          : hasSupport ? 'SUPPORT' : 'UNDETERMINED';
    const status = direction === 'CHALLENGE' ? 'CONFLICTED'
      : direction === 'MIXED' ? 'PARTIAL'
        : direction === 'SUPPORT' && matchedQualifications.some(item => item.qualified)
          ? 'QUALIFIED' : 'UNAVAILABLE';
    const evidenceOccurrenceIds = uniqueProfessionIds(
      matchedQualifications.flatMap(item => item.evidence.map(evidence => evidence.id))
    );
    const counterEvidenceOccurrenceIds = uniqueProfessionIds(
      matchedQualifications.flatMap(item => item.evidence
        .filter(evidence => evidence.direction === 'CHALLENGE' || evidence.d10Effect === 'CONFLICTS' || evidence.d10Effect === 'WEAKENS')
        .map(evidence => evidence.id))
    );
    const rootIdentityKeys = uniqueProfessionIds(
      matchedQualifications.flatMap(item => item.evidence.flatMap(evidence => evidence.provenance.natalRootIds))
    );

    return Object.freeze({
      ...candidate,
      d10Status: status,
      d10Qualification: Object.freeze({
        status,
        direction,
        effects: Object.freeze(uniqueProfessionIds(matchedQualifications.map(item => item.effect)) as CareerProfessionD10Qualification['effects']),
        evidenceOccurrenceIds: Object.freeze(evidenceOccurrenceIds),
        counterEvidenceOccurrenceIds: Object.freeze(counterEvidenceOccurrenceIds),
        rootIdentityKeys: Object.freeze(rootIdentityKeys)
      })
    });
  });
}

function uniqueProfessionIds(values: readonly string[]): string[] {
  return [...new Set(values.filter(value => value.trim().length > 0))].sort(codePointCompare);
}

/**
 * Build provenance for the analysis.
 * Derived only from emitted candidates' evidence to reflect consumed/causal sources.
 * Separate observed/input IDs from consumed/causal source IDs.
 */
function buildProvenance(
  candidates: readonly CareerProfessionCandidate[]
): CareerProfessionProvenance {
  // Derive consumed/causal source IDs from candidates' evidence only
  const consumedExpressionIds = candidates.flatMap(c =>
    c.evidence
      .filter(e => e.basis === 'EXPRESSION')
      .flatMap(e => e.sourceIds)
  );
  const consumedMechanismIds = candidates.flatMap(c =>
    c.evidence
      .filter(e => e.basis === 'MECHANISM')
      .flatMap(e => e.sourceIds)
  );
  // Derive pattern IDs strictly from emitted candidates' patternIds (not all input patterns)
  const consumedPatternIds = new Set<string>();
  for (const candidate of candidates) {
    for (const patternId of candidate.patternIds) {
      consumedPatternIds.add(patternId);
    }
  }
  const evidenceIds = candidates.flatMap(c => c.evidence.map(e => e.evidenceId));
  const sourceIds = candidates.flatMap(c => c.evidence.flatMap(e => e.sourceIds));
  const ruleIds = candidates.map(c => c.ruleId);

  return Object.freeze({
    expressionIds: Object.freeze(consumedExpressionIds.sort(codePointCompare)),
    mechanismIds: Object.freeze(consumedMechanismIds.sort(codePointCompare)),
    patternIds: Object.freeze([...consumedPatternIds].sort(codePointCompare)),
    evidenceIds: Object.freeze(evidenceIds.sort(codePointCompare)),
    sourceIds: Object.freeze(sourceIds.sort(codePointCompare)),
    ruleIds: Object.freeze(ruleIds.sort(codePointCompare))
  });
}
