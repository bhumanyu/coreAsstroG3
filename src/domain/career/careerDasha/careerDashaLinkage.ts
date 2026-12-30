import type { CareerPlanetaryRelevanceContext } from '../careerPlanetaryRelevance';
import type { CareerLordRelationshipSemantic } from '../careerLordRelationshipSemantics';
import type {
  CareerExpression,
  CareerExpressionAnalysis,
  CareerExpressionMechanismProvenance
} from '../careerExpression';
import type { CareerStructuralEvidence } from '../careerStructuralReasoning';
import type { CareerPlanetaryConditionResult } from '../careerPlanetaryCondition';
import type { Planet } from '../../../types';
import type { CareerDashaActivationLevel } from './careerDashaActivationTypes';
import type { PlanetaryInfluenceDiagnostic } from '../../../engine/planetaryInfluence/planetaryInfluenceTrace';
import {
  CAREER_DASHA_LINKAGE_APPROVAL_REGISTRY,
  CAREER_DASHA_LINKAGE_RULE_CATALOGUE,
  findCareerDashaLinkageRule,
  resolveCareerDashaLinkageApproval
} from './careerDashaLinkageRules';
import type {
  CareerDashaLinkageApproval,
  CareerDashaLinkageRule
} from './careerDashaLinkageRules';
import type {
  CareerDashaLinkageAssessment,
  CareerDashaLinkageDiagnosticCode,
  CareerLinkageContextEvidence,
  CareerLinkageEvidence,
  CareerLinkageEvidenceFamily,
  CareerLinkageEvidenceKind,
  CareerLinkageEvidenceSource,
  CareerLinkageFamilyAssessmentStatus,
  CareerLinkageC5FamilyAvailability
} from './careerDashaLinkageTypes';

export interface CareerDashaLinkagePeriod {
  readonly level: CareerDashaActivationLevel;
  readonly planet?: Planet;
}

export interface AssessCareerDashaLinkageInput {
  readonly periods: readonly CareerDashaLinkagePeriod[];
  readonly c5Contexts?: readonly CareerPlanetaryRelevanceContext[];
  readonly c5FamilyAvailability: CareerLinkageC5FamilyAvailability;
  /**
   * Optional per-planet C5 family availability overrides. When a period's
   * planet has an entry, it replaces c5FamilyAvailability for that period
   * only, so one planet's incomplete feed cannot mark other planets
   * unavailable.
   */
  readonly c5FamilyAvailabilityByPlanet?: ReadonlyMap<Planet, CareerLinkageC5FamilyAvailability>;
  readonly c4StructuralEvidence?: readonly CareerStructuralEvidence[];
  readonly c7Relationships?: readonly CareerLordRelationshipSemantic[];
  readonly c8Expressions?: readonly CareerExpression[];
}

export interface CareerDashaConvergenceInput extends AssessCareerDashaLinkageInput {
  readonly c6ConditionResults?: readonly CareerPlanetaryConditionResult[];
  /**
   * Analysis-level status for the whole C8 expression run. This is not a
   * per-planet expression-completeness verdict; per-planet expression evidence
   * is supplied through `c8Expressions` and projected as `c8ExpressionProvenance`.
   */
  readonly c8AnalysisStatus?: CareerExpressionAnalysis['analysisStatus'];
}

export interface AssessCareerDashaLinkageOptions {
  readonly ruleCatalogue?: readonly CareerDashaLinkageRule[];
  readonly approvalRegistry?: readonly CareerDashaLinkageApproval[];
}

export type CareerDashaConvergenceDiagnosticCode =
  | 'CAREER_CONVERGENCE_C4_SOURCE_OCCURRENCE_ID_DUPLICATE'
  | 'CAREER_CONVERGENCE_C5_SOURCE_OCCURRENCE_ID_DUPLICATE'
  | 'CAREER_CONVERGENCE_C6_SOURCE_OCCURRENCE_ID_DUPLICATE'
  | 'CAREER_CONVERGENCE_C6_CONDITION_RESULT_DUPLICATE'
  | 'CAREER_CONVERGENCE_C6_COMPLETENESS_PARTIAL'
  | 'CAREER_CONVERGENCE_C6_COMPLETENESS_UNAVAILABLE'
  | 'CAREER_CONVERGENCE_C7_SOURCE_OCCURRENCE_ID_DUPLICATE'
  | 'CAREER_CONVERGENCE_C8_SOURCE_OCCURRENCE_ID_DUPLICATE'
  | 'CAREER_CONVERGENCE_C8_ANALYSIS_PARTIAL'
  | 'CAREER_CONVERGENCE_C8_ANALYSIS_FAILED'
  | 'CAREER_CONVERGENCE_C8_ANALYSIS_UNAVAILABLE';

export interface CareerDashaC8ExpressionProvenance {
  readonly mode: CareerExpression['mode'];
  readonly evidenceId: string;
  readonly sourceMechanismCandidateIds?: readonly string[];
  readonly sourceMechanismProvenance?: CareerExpressionMechanismProvenance;
}

export interface CareerDashaC6ConditionCandidate {
  readonly assessment?: NonNullable<CareerPlanetaryConditionResult['assessment']>;
  /** C6 producer diagnostics for this candidate, not convergence diagnostics. */
  readonly diagnostics: readonly Pick<
    PlanetaryInfluenceDiagnostic,
    'factor' | 'reason' | 'detail'
  >[];
}

export interface CareerDashaConvergenceResult {
  readonly linkageAssessment: CareerDashaLinkageAssessment;
  readonly c5FamilyAvailability?: CareerLinkageC5FamilyAvailability;
  readonly c6ConditionCompleteness?: NonNullable<CareerPlanetaryConditionResult['assessment']>;
  /**
   * Competing C6 condition records for the same planet. Present only when the
   * producer supplied duplicate planet-scoped results; convergence does not
   * select one or collapse their assessments.
   */
  readonly c6ConditionCandidates?: readonly CareerDashaC6ConditionCandidate[];
  readonly c6ProducerDiagnostics?: readonly Pick<
    PlanetaryInfluenceDiagnostic,
    'factor' | 'reason' | 'detail'
  >[];
  /**
   * Analysis-level status for the whole C8 expression run. This is not a
   * per-planet expression-completeness verdict; per-planet expression evidence
   * is carried separately through `c8ExpressionProvenance`.
   */
  readonly c8AnalysisStatus?: CareerExpressionAnalysis['analysisStatus'];
  readonly c8ExpressionProvenance?: readonly CareerDashaC8ExpressionProvenance[];
  readonly diagnostics: readonly CareerDashaConvergenceDiagnosticCode[];
}

const REQUIRED_FAMILIES: readonly CareerLinkageEvidenceFamily[] = Object.freeze([
  'C5_LORDSHIP',
  'C5_OCCUPANCY',
  'C5_QUALIFIED_ASPECT',
  'C5_YOGA',
  'C5_NATURAL_KARAKA',
  'C4_CAREER_RELATIONSHIP',
  'C7_LORD_RELATIONSHIP',
  'C8_EXPRESSION_CONTEXT'
]);

interface EvidenceAccumulator {
  readonly evidence: CareerLinkageEvidence[];
  readonly diagnostics: Set<CareerDashaLinkageDiagnosticCode>;
  readonly familyCoverage: Map<CareerLinkageEvidenceFamily, CareerLinkageFamilyAssessmentStatus>;
}

interface CandidateDetails {
  readonly sourceOccurrenceId?: string;
  readonly house?: number;
  readonly aspect?: NonNullable<CareerPlanetaryRelevanceContext['careerHouseAspects']>[number];
  readonly relatedPlanet?: Planet;
  readonly relationshipHouses?: readonly [number, number];
}

function hasRecordedOccurrenceId(value: string | undefined): value is string {
  return typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim() !== 'NOT_RECORDED';
}

const FAMILY_COVERAGE_RANK: Readonly<Record<CareerLinkageFamilyAssessmentStatus, number>> =
  Object.freeze({
    ASSESSED: 0,
    INCONSISTENT: 1,
    UNAVAILABLE: 2
  });

function setFamilyCoverage(
  accumulator: EvidenceAccumulator,
  family: CareerLinkageEvidenceFamily,
  status: CareerLinkageFamilyAssessmentStatus
): void {
  const previous = accumulator.familyCoverage.get(family);
  if (previous === undefined ||
    FAMILY_COVERAGE_RANK[status] >= FAMILY_COVERAGE_RANK[previous]) {
    accumulator.familyCoverage.set(family, status);
  }
}

function evidenceFor(
  accumulator: EvidenceAccumulator,
  source: CareerLinkageEvidenceSource,
  kind: CareerLinkageEvidenceKind,
  family: CareerLinkageEvidenceFamily,
  catalogue: readonly CareerDashaLinkageRule[],
  approvals: readonly CareerDashaLinkageApproval[],
  details: CandidateDetails = {}
): CareerLinkageEvidence {
  const rule = findCareerDashaLinkageRule(source, kind, details.house, catalogue);
  if (!rule) {
    accumulator.diagnostics.add('CAREER_LINKAGE_RULE_NOT_IN_CATALOGUE');
    setFamilyCoverage(accumulator, family, 'UNAVAILABLE');
  }

  const approval = rule
    ? resolveCareerDashaLinkageApproval(rule, approvals)
    : undefined;
  if (rule?.ruleIds.length === 0) {
    accumulator.diagnostics.add('CAREER_LINKAGE_SOURCE_RULE_IDS_UNAVAILABLE');
  }
  if (rule && !approval) {
    accumulator.diagnostics.add('CAREER_LINKAGE_RULE_APPROVAL_PENDING');
  }
  if (!hasRecordedOccurrenceId(details.sourceOccurrenceId)) {
    accumulator.diagnostics.add('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
    setFamilyCoverage(accumulator, family, 'UNAVAILABLE');
  }

  const evidence: CareerLinkageEvidence = Object.freeze({
    kind,
    source,
    classification: rule?.classification ?? 'CONTEXT_ONLY',
    ruleIds: Object.freeze(rule ? [...rule.ruleIds] : []),
    requiredEvidenceFamilies: Object.freeze(rule
      ? [...rule.requiredEvidenceFamilies]
      : [family]),
    supportingEvidenceFamilies: Object.freeze(rule
      ? [...rule.supportingEvidenceFamilies]
      : []),
    ...(rule ? { ruleCatalogueVersion: rule.version } : {}),
    ...(approval ? { approvalReference: approval.approvalReference } : {}),
    ...(hasRecordedOccurrenceId(details.sourceOccurrenceId)
      ? { sourceOccurrenceId: details.sourceOccurrenceId }
      : {}),
    ...(details.house !== undefined ? { house: details.house } : {}),
    ...(details.aspect !== undefined ? { aspect: details.aspect } : {}),
    ...(details.relatedPlanet !== undefined ? { relatedPlanet: details.relatedPlanet } : {}),
    ...(details.relationshipHouses !== undefined
      ? { relationshipHouses: Object.freeze([...details.relationshipHouses]) as readonly [number, number] }
      : {})
  });
  accumulator.evidence.push(evidence);
  return evidence;
}

function addC5Evidence(
  context: CareerPlanetaryRelevanceContext | undefined,
  familyAvailability: CareerLinkageC5FamilyAvailability,
  accumulator: EvidenceAccumulator,
  catalogue: readonly CareerDashaLinkageRule[],
  approvals: readonly CareerDashaLinkageApproval[]
): void {
  const c5Families = [
    ['C5_LORDSHIP', familyAvailability.lordship],
    ['C5_OCCUPANCY', familyAvailability.occupancy],
    ['C5_YOGA', familyAvailability.yoga],
    ['C5_NATURAL_KARAKA', familyAvailability.naturalKaraka]
  ] as const;
  for (const [family, availability] of c5Families) {
    setFamilyCoverage(
      accumulator,
      family,
      context !== undefined && availability === 'AVAILABLE' ? 'ASSESSED' : 'UNAVAILABLE'
    );
  }

  const aspectComplete = context !== undefined &&
    familyAvailability.qualifiedAspect === 'AVAILABLE' &&
    context.careerAspectFeedAvailability === 'AVAILABLE' &&
    context.careerHouseAspects !== undefined;
  setFamilyCoverage(
    accumulator,
    'C5_QUALIFIED_ASPECT',
    aspectComplete ? 'ASSESSED' : 'UNAVAILABLE'
  );

  if (!context) {
    accumulator.diagnostics.add('CAREER_LINKAGE_C5_SOURCE_UNAVAILABLE');
    accumulator.diagnostics.add('CAREER_LINKAGE_C5_SOURCE_COMPLETENESS_UNAVAILABLE');
    accumulator.diagnostics.add('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
    return;
  }

  if (c5Families.some(([, availability]) => availability !== 'AVAILABLE')) {
    accumulator.diagnostics.add('CAREER_LINKAGE_C5_SOURCE_COMPLETENESS_UNAVAILABLE');
  }
  if (c5Families.every(([, availability]) => availability === 'UNAVAILABLE')) {
    accumulator.diagnostics.add('CAREER_LINKAGE_C5_SOURCE_UNAVAILABLE');
  }

  const c5Occurrences = context.evidenceOccurrences ?? [];
  if (c5Occurrences.some(occurrence =>
    occurrence.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID'
  )) {
    accumulator.diagnostics.add('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE');
  }
  const generatedOccurrenceCounts = new Map<string, number>();
  const identityCandidates = [
    ...c5Occurrences.filter(occurrence => occurrence.kind !== 'ASPECT')
      .map(occurrence => occurrence.occurrenceId),
    ...(context.careerHouseAspects ?? []).map(aspect => aspect.occurrenceId)
  ];
  for (const id of identityCandidates) {
    if (id?.startsWith('C5:') || id?.startsWith('C6:')) {
      generatedOccurrenceCounts.set(id, (generatedOccurrenceCounts.get(id) ?? 0) + 1);
    }
  }
  const uniqueOccurrenceId = (id: string | undefined): string | undefined => {
    if (!hasRecordedOccurrenceId(id)) return undefined;
    if (
      (id.startsWith('C5:') || id.startsWith('C6:')) &&
      generatedOccurrenceCounts.get(id) !== 1
    ) {
      accumulator.diagnostics.add('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE');
      return undefined;
    }
    return id;
  };
  const matchingOccurrences = (
    kind: NonNullable<CareerPlanetaryRelevanceContext['evidenceOccurrences']>[number]['kind'],
    house?: number
  ) => c5Occurrences.filter(item =>
    item.kind === kind && (house === undefined || item.house === house)
  );

  for (const house of context.ruledHouses) {
    const occurrenceIds = matchingOccurrences('LORDSHIP', house)
      .map(occurrence => uniqueOccurrenceId(occurrence.occurrenceId));
    for (const sourceOccurrenceId of occurrenceIds.length > 0 ? occurrenceIds : [undefined]) {
      evidenceFor(
        accumulator,
        'C5',
        'LORDSHIP',
        'C5_LORDSHIP',
        catalogue,
        approvals,
        { house, sourceOccurrenceId }
      );
    }
  }

  if (context.occupiedHouse !== undefined) {
    const occurrenceIds = matchingOccurrences('OCCUPANCY', context.occupiedHouse)
      .map(occurrence => uniqueOccurrenceId(occurrence.occurrenceId));
    for (const sourceOccurrenceId of occurrenceIds.length > 0 ? occurrenceIds : [undefined]) {
      evidenceFor(
        accumulator,
        'C5',
        'OCCUPANCY',
        'C5_OCCUPANCY',
        catalogue,
        approvals,
        { house: context.occupiedHouse, sourceOccurrenceId }
      );
    }
  }

  if (!aspectComplete) {
    accumulator.diagnostics.add('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
  }

  for (const aspect of context.careerHouseAspects ?? []) {
    if (aspect.qualified && aspect.targetHouse === 10) {
      evidenceFor(
        accumulator,
        'C5',
        'ASPECT',
        'C5_QUALIFIED_ASPECT',
        catalogue,
        approvals,
        { house: 10, aspect, sourceOccurrenceId: uniqueOccurrenceId(aspect.occurrenceId) }
      );
    }
  }

  const yogaOccurrences = matchingOccurrences('YOGA');
  if (yogaOccurrences.length > 0) {
    for (const occurrence of yogaOccurrences) {
      evidenceFor(accumulator, 'C5', 'YOGA', 'C5_YOGA', catalogue, approvals, {
        sourceOccurrenceId: uniqueOccurrenceId(occurrence.occurrenceId)
      });
    }
  } else if (context.careerYogaParticipation) {
    evidenceFor(accumulator, 'C5', 'YOGA', 'C5_YOGA', catalogue, approvals);
  }

  const karakaOccurrences = matchingOccurrences('NATURAL_KARAKA');
  if (karakaOccurrences.length > 0) {
    for (const occurrence of karakaOccurrences) {
      evidenceFor(accumulator, 'C5', 'NATURAL_KARAKA', 'C5_NATURAL_KARAKA', catalogue, approvals, {
        sourceOccurrenceId: uniqueOccurrenceId(occurrence.occurrenceId)
      });
    }
  } else if (context.naturalCareerKaraka) {
    evidenceFor(
      accumulator,
      'C5',
      'NATURAL_KARAKA',
      'C5_NATURAL_KARAKA',
      catalogue,
      approvals
    );
  }
}

function addC4Candidates(
  planet: Planet,
  context: CareerPlanetaryRelevanceContext | undefined,
  structuralEvidence: readonly CareerStructuralEvidence[] | undefined,
  accumulator: EvidenceAccumulator,
  catalogue: readonly CareerDashaLinkageRule[],
  approvals: readonly CareerDashaLinkageApproval[]
): void {
  if (structuralEvidence === undefined) {
    setFamilyCoverage(accumulator, 'C4_CAREER_RELATIONSHIP', 'UNAVAILABLE');
    accumulator.diagnostics.add('CAREER_LINKAGE_C4_DERIVATION_UNVERIFIED');
    for (const relatedPlanet of context?.careerRelationshipPlanets ?? []) {
      if (relatedPlanet !== planet) {
        evidenceFor(
          accumulator,
          'C5',
          'RELATIONSHIP',
          'C4_CAREER_RELATIONSHIP',
          catalogue,
          approvals,
          { relatedPlanet }
        );
      }
    }
    return;
  }

  setFamilyCoverage(accumulator, 'C4_CAREER_RELATIONSHIP', 'ASSESSED');
  const observedRelatedPlanets = new Set<Planet>();
  for (const occurrence of structuralEvidence) {
    const relationship = occurrence.relationship;
    const relatedPlanet = relationship.lordA === planet
      ? relationship.lordB
      : relationship.lordB === planet
        ? relationship.lordA
        : undefined;
    if (!relatedPlanet || relatedPlanet === planet) {
      continue;
    }

    observedRelatedPlanets.add(relatedPlanet);
    evidenceFor(
      accumulator,
      'C4',
      'RELATIONSHIP',
      'C4_CAREER_RELATIONSHIP',
      catalogue,
      approvals,
      {
        sourceOccurrenceId: occurrence.id,
        relatedPlanet,
        relationshipHouses: [relationship.houseA, relationship.houseB]
      }
    );
  }

  for (const relatedPlanet of context?.careerRelationshipPlanets ?? []) {
    if (relatedPlanet !== planet && !observedRelatedPlanets.has(relatedPlanet)) {
      setFamilyCoverage(accumulator, 'C4_CAREER_RELATIONSHIP', 'INCONSISTENT');
      accumulator.diagnostics.add('CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH');
    }
  }

  // C4/C5 relationship-universe contract: careerRelationshipPlanets is
  // derived from the same CareerStructuralEvidence[] occurrences compared
  // here (see getCareerRelationshipPlanets in careerPlanetaryRelevanceIntegration),
  // so both sides enumerate one relationship universe at planet granularity.
  // A mismatch is therefore a genuine contradiction signal (INCONSISTENT),
  // not a definition gap; occurrence-level detail remains on the C4 evidence.
  const c5RelatedPlanets = new Set(
    (context?.careerRelationshipPlanets ?? []).filter(relatedPlanet => relatedPlanet !== planet)
  );
  for (const relatedPlanet of observedRelatedPlanets) {
    if (!c5RelatedPlanets.has(relatedPlanet)) {
      setFamilyCoverage(accumulator, 'C4_CAREER_RELATIONSHIP', 'INCONSISTENT');
      accumulator.diagnostics.add('CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH');
    }
  }
}

/** Check the producer namespace once, before matching a period's planet.
 * A collision between disjoint participants is still an ambiguous C7 source.
 * A C4/C8 occurrence with the same text, or the same C7 row projected into
 * another period, is not a collision in this collection.
 */
function duplicateC7SourceIds(
  relationships: readonly CareerLordRelationshipSemantic[]
): ReadonlySet<string> {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const { sourceOccurrenceId: id } of relationships) {
    if (!hasRecordedOccurrenceId(id)) continue;
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return duplicates;
}

function addC7Candidates(
  planet: Planet,
  relationships: readonly CareerLordRelationshipSemantic[] | undefined,
  accumulator: EvidenceAccumulator,
  catalogue: readonly CareerDashaLinkageRule[],
  approvals: readonly CareerDashaLinkageApproval[]
): void {
  if (relationships === undefined) {
    setFamilyCoverage(accumulator, 'C7_LORD_RELATIONSHIP', 'UNAVAILABLE');
    accumulator.diagnostics.add('CAREER_LINKAGE_C7_SOURCE_UNAVAILABLE');
    return;
  }

  setFamilyCoverage(accumulator, 'C7_LORD_RELATIONSHIP', 'ASSESSED');
  const duplicateIds = duplicateC7SourceIds(relationships);
  for (const relationship of relationships) {
    if (relationship.lordA === planet || relationship.lordB === planet) {
      const id = relationship.sourceOccurrenceId;
      const duplicate = hasRecordedOccurrenceId(id) && duplicateIds.has(id);
      // A producer may also report a generated-content-key collision while
      // retaining distinct real source IDs. Those valid IDs are not duplicates.
      if (duplicate || (!hasRecordedOccurrenceId(id) &&
        relationship.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID')) {
        accumulator.diagnostics.add('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE');
      }
      const relatedPlanet = relationship.lordA === planet
        ? relationship.lordB
        : relationship.lordA;
      evidenceFor(
        accumulator,
        'C7',
        'RELATIONSHIP',
        'C7_LORD_RELATIONSHIP',
        catalogue,
        approvals,
        {
          sourceOccurrenceId: duplicate ? undefined : id,
          relatedPlanet,
          relationshipHouses: [relationship.relationship.houseA, relationship.relationship.houseB]
        }
      );
    }
  }
}

function addC8Context(
  planet: Planet,
  expressions: readonly CareerExpression[] | undefined,
  accumulator: EvidenceAccumulator
): readonly CareerLinkageContextEvidence[] {
  if (expressions === undefined) {
    setFamilyCoverage(accumulator, 'C8_EXPRESSION_CONTEXT', 'UNAVAILABLE');
    accumulator.diagnostics.add('CAREER_LINKAGE_C8_SOURCE_UNAVAILABLE');
    return Object.freeze([]);
  }

  setFamilyCoverage(accumulator, 'C8_EXPRESSION_CONTEXT', 'ASSESSED');
  const contextEvidence: CareerLinkageContextEvidence[] = [];
  for (const expression of expressions) {
    for (const item of expression.evidence) {
      if (!item.planets.includes(planet)) {
        continue;
      }

      const sourceOccurrenceId = hasRecordedOccurrenceId(item.id)
        ? item.id
        : undefined;
      if (!sourceOccurrenceId) {
        accumulator.diagnostics.add('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
        setFamilyCoverage(accumulator, 'C8_EXPRESSION_CONTEXT', 'UNAVAILABLE');
      }

      const evidence: CareerLinkageContextEvidence = Object.freeze({
        kind: 'EXPRESSION_CONTEXT',
        source: 'C8',
        ...(sourceOccurrenceId ? { sourceOccurrenceId } : {}),
        classification: 'CONTEXT_ONLY',
        ruleIds: Object.freeze([]),
        requiredEvidenceFamilies: Object.freeze(['C8_EXPRESSION_CONTEXT' as const]),
        supportingEvidenceFamilies: Object.freeze([])
      });
      accumulator.evidence.push(evidence);
      contextEvidence.push(evidence);
    }
  }
  return Object.freeze(contextEvidence);
}

function createAssessment(
  period: CareerDashaLinkagePeriod,
  status: CareerDashaLinkageAssessment['status'],
  assessmentState: CareerDashaLinkageAssessment['assessmentState'],
  evidence: readonly CareerLinkageEvidence[],
  contextEvidence: readonly CareerLinkageContextEvidence[],
  familyCoverage: readonly {
    readonly family: CareerLinkageEvidenceFamily;
    readonly status: CareerLinkageFamilyAssessmentStatus;
  }[],
  diagnostics: ReadonlySet<CareerDashaLinkageDiagnosticCode>
): CareerDashaLinkageAssessment {
  const base = {
    level: period.level,
    ...(period.planet !== undefined ? { planet: period.planet } : {}),
    evidence: Object.freeze([...evidence]),
    supportingEvidence: Object.freeze(evidence.filter(item =>
      item.classification === 'PRIMARY' || item.classification === 'SUPPORTING'
    )),
    challengingEvidence: Object.freeze(evidence.filter(item =>
      item.classification === 'CHALLENGING'
    )),
    contextEvidence: Object.freeze([...contextEvidence]),
    familyCoverage: Object.freeze([...familyCoverage]),
    diagnostics: Object.freeze([...diagnostics].sort())
  };

  if (status === 'LINKED') {
    return Object.freeze({
      ...base,
      status,
      assessmentState: assessmentState === 'FULL' ? 'FULL' : 'PARTIAL'
    });
  }
  if (status === 'NOT_LINKED') {
    return Object.freeze({
      ...base,
      status,
      assessmentState: 'FULL'
    });
  }
  return Object.freeze({
    ...base,
    status,
    assessmentState
  });
}

function familyCoverageFor(
  accumulator: EvidenceAccumulator
): readonly {
  readonly family: CareerLinkageEvidenceFamily;
  readonly status: CareerLinkageFamilyAssessmentStatus;
}[] {
  return Object.freeze(REQUIRED_FAMILIES.map(family => Object.freeze({
    family,
    status: accumulator.familyCoverage.get(family) ?? 'UNAVAILABLE'
  })));
}

function assessmentStateFor(
  familyCoverage: readonly {
    readonly family: CareerLinkageEvidenceFamily;
    readonly status: CareerLinkageFamilyAssessmentStatus;
  }[]
): CareerDashaLinkageAssessment['assessmentState'] {
  const assessedCount = familyCoverage.filter(item => item.status === 'ASSESSED').length;
  if (assessedCount === REQUIRED_FAMILIES.length) {
    return 'FULL';
  }
  return assessedCount === 0 ? 'UNAVAILABLE' : 'PARTIAL';
}

function assessCareerDashaLinkageCore(
  input: AssessCareerDashaLinkageInput,
  options: AssessCareerDashaLinkageOptions = {}
): readonly CareerDashaLinkageAssessment[] {
  const catalogue = options.ruleCatalogue ?? CAREER_DASHA_LINKAGE_RULE_CATALOGUE;
  const approvals = options.approvalRegistry ?? CAREER_DASHA_LINKAGE_APPROVAL_REGISTRY;
  const contextsByPlanet = new Map(
    (input.c5Contexts ?? []).map(context => [context.planet, context] as const)
  );

  return Object.freeze(input.periods.map(period => {
    const accumulator: EvidenceAccumulator = {
      evidence: [],
      diagnostics: new Set<CareerDashaLinkageDiagnosticCode>(),
      familyCoverage: new Map()
    };

    if (!period.planet) {
      accumulator.diagnostics.add('CAREER_LINKAGE_UNRESOLVED_PERIOD_PLANET');
      const coverage = familyCoverageFor(accumulator);
      return createAssessment(
        period,
        'NOT_ASSESSED',
        'UNAVAILABLE',
        accumulator.evidence,
        Object.freeze([]),
        coverage,
        accumulator.diagnostics
      );
    }

    const context = contextsByPlanet.get(period.planet);
    const familyAvailability = input.c5FamilyAvailabilityByPlanet?.get(period.planet) ??
      input.c5FamilyAvailability;
    addC5Evidence(context, familyAvailability, accumulator, catalogue, approvals);
    addC4Candidates(
      period.planet,
      context,
      input.c4StructuralEvidence,
      accumulator,
      catalogue,
      approvals
    );
    addC7Candidates(
      period.planet,
      input.c7Relationships,
      accumulator,
      catalogue,
      approvals
    );
    const contextEvidence = addC8Context(
      period.planet,
      input.c8Expressions,
      accumulator
    );

    const familyCoverage = familyCoverageFor(accumulator);
    const assessmentState = assessmentStateFor(familyCoverage);
    const linkageCandidates = accumulator.evidence.filter(item =>
      item.kind !== 'EXPRESSION_CONTEXT'
    );
    const linkedCandidates = linkageCandidates.filter(item =>
      item.approvalReference !== undefined &&
      item.ruleIds.length > 0 &&
      item.classification !== 'CONTEXT_ONLY'
    );

    if (assessmentState === 'FULL' && linkedCandidates.length > 0) {
      const allCandidatesApproved = linkageCandidates.every(item =>
        item.approvalReference !== undefined &&
        item.ruleIds.length > 0 &&
        item.classification !== 'CONTEXT_ONLY'
      );
      return createAssessment(
        period,
        'LINKED',
        allCandidatesApproved ? 'FULL' : 'PARTIAL',
        accumulator.evidence,
        contextEvidence,
        familyCoverage,
        accumulator.diagnostics
      );
    }

    if (assessmentState === 'FULL' && linkageCandidates.length === 0) {
      return createAssessment(
        period,
        'NOT_LINKED',
        'FULL',
        accumulator.evidence,
        contextEvidence,
        familyCoverage,
        accumulator.diagnostics
      );
    }

    return createAssessment(
      period,
      'NOT_ASSESSED',
      assessmentState,
      accumulator.evidence,
      contextEvidence,
      familyCoverage,
      accumulator.diagnostics
    );
  }));
}

function hasDuplicateRecordedOccurrenceIds(ids: readonly (string | undefined)[]): boolean {
  const seen = new Set<string>();
  for (const id of ids) {
    if (!hasRecordedOccurrenceId(id)) continue;
    if (seen.has(id)) return true;
    seen.add(id);
  }
  return false;
}

function copyExpressionProvenance(
  provenance: CareerExpressionMechanismProvenance
): CareerExpressionMechanismProvenance {
  return Object.freeze({
    candidateId: provenance.candidateId,
    mechanisms: Object.freeze(provenance.mechanisms.map(item => Object.freeze({
      candidateId: item.candidateId,
      ...(item.mechanismType !== undefined ? { mechanismType: item.mechanismType } : {}),
      participantIds: Object.freeze([...item.participantIds])
    }))),
    evidence: Object.freeze(provenance.evidence.map(item => Object.freeze({
      evidenceId: item.evidenceId,
      sourceMechanismId: item.sourceMechanismId,
      sourceEvidenceIds: Object.freeze([...item.sourceEvidenceIds]),
      ruleId: item.ruleId,
      role: item.role
    })))
  });
}

function c8ProvenanceForPlanet(
  planet: Planet,
  expressions: readonly CareerExpression[] | undefined
): readonly CareerDashaC8ExpressionProvenance[] | undefined {
  if (expressions === undefined) return undefined;

  const provenance: CareerDashaC8ExpressionProvenance[] = [];
  for (const expression of expressions) {
    const associatedEvidenceIds = expression.evidence
      .filter(item => item.planets.includes(planet) && hasRecordedOccurrenceId(item.id))
      .map(item => item.id);
    for (const evidenceId of associatedEvidenceIds) {
      provenance.push(Object.freeze({
        mode: expression.mode,
        evidenceId,
        ...(expression.sourceMechanismCandidateIds !== undefined
          ? { sourceMechanismCandidateIds: Object.freeze([...expression.sourceMechanismCandidateIds]) }
          : {}),
        ...(expression.sourceMechanismProvenance !== undefined
          ? { sourceMechanismProvenance: copyExpressionProvenance(expression.sourceMechanismProvenance) }
          : {})
      }));
    }
  }
  return Object.freeze(provenance);
}

function c6ProducerDiagnosticsFor(
  condition: CareerPlanetaryConditionResult
): readonly Pick<PlanetaryInfluenceDiagnostic, 'factor' | 'reason' | 'detail'>[] {
  return Object.freeze((condition.planetaryInfluenceTrace?.diagnostics ?? []).map(item =>
    Object.freeze({
      factor: item.factor,
      reason: item.reason,
      ...(item.detail !== undefined ? { detail: item.detail } : {})
    })
  ));
}

function c6ConditionCandidatesFor(
  matches: readonly CareerPlanetaryConditionResult[]
): readonly CareerDashaC6ConditionCandidate[] | undefined {
  if (matches.length <= 1) return undefined;
  return Object.freeze(matches.map(condition => Object.freeze({
    ...(condition.assessment !== undefined ? { assessment: condition.assessment } : {}),
    diagnostics: c6ProducerDiagnosticsFor(condition)
  })));
}

function convergenceDiagnosticsForPeriod(
  period: CareerDashaLinkagePeriod,
  input: CareerDashaConvergenceInput,
  conditionResults: readonly CareerPlanetaryConditionResult[]
): readonly CareerDashaConvergenceDiagnosticCode[] {
  if (period.planet === undefined) return Object.freeze([]);

  const diagnostics = new Set<CareerDashaConvergenceDiagnosticCode>();
  const planet = period.planet;

  const c4Ids = (input.c4StructuralEvidence ?? [])
    .filter(item => item.relationship.lordA === planet || item.relationship.lordB === planet)
    .map(item => item.id);
  if (hasDuplicateRecordedOccurrenceIds(c4Ids)) {
    diagnostics.add('CAREER_CONVERGENCE_C4_SOURCE_OCCURRENCE_ID_DUPLICATE');
  }

  const c5Context = (input.c5Contexts ?? []).find(item => item.planet === planet);
  if (c5Context) {
    const c5Ids = [
      ...(c5Context.evidenceOccurrences ?? [])
        .filter(item => item.kind !== 'ASPECT')
        .map(item => item.occurrenceId),
      ...(c5Context.careerHouseAspects ?? []).map(item => item.occurrenceId)
    ];
    if (hasDuplicateRecordedOccurrenceIds(c5Ids)) {
      diagnostics.add('CAREER_CONVERGENCE_C5_SOURCE_OCCURRENCE_ID_DUPLICATE');
    }
  }

  const matchedConditions = conditionResults.filter(item => item.planet === planet);
  if (matchedConditions.length > 1) {
    diagnostics.add('CAREER_CONVERGENCE_C6_CONDITION_RESULT_DUPLICATE');
  } else {
    const trace = matchedConditions[0]?.planetaryInfluenceTrace;
    const c6Ids = trace
      ? [
          ...trace.environmentalInfluence.beneficAspectSources,
          ...trace.environmentalInfluence.maleficAspectSources,
          ...trace.environmentalInfluence.mixedAspectSources,
          ...trace.environmentalInfluence.unassessedAspectSources
        ].map(item => item.occurrenceId)
      : [];
    if (hasDuplicateRecordedOccurrenceIds(c6Ids)) {
      diagnostics.add('CAREER_CONVERGENCE_C6_SOURCE_OCCURRENCE_ID_DUPLICATE');
    }

    const completeness = matchedConditions[0]?.assessment;
    if (completeness === 'PARTIAL') {
      diagnostics.add('CAREER_CONVERGENCE_C6_COMPLETENESS_PARTIAL');
    } else if (completeness === 'UNAVAILABLE') {
      diagnostics.add('CAREER_CONVERGENCE_C6_COMPLETENESS_UNAVAILABLE');
    }
  }

  const c7Relationships = input.c7Relationships ?? [];
  const c7Duplicates = duplicateC7SourceIds(c7Relationships);
  if (c7Relationships.some(item =>
    (item.lordA === planet || item.lordB === planet) &&
    hasRecordedOccurrenceId(item.sourceOccurrenceId) &&
    c7Duplicates.has(item.sourceOccurrenceId)
  )) {
    diagnostics.add('CAREER_CONVERGENCE_C7_SOURCE_OCCURRENCE_ID_DUPLICATE');
  }

  const c8Ids = (input.c8Expressions ?? []).flatMap(expression =>
    expression.evidence
      .filter(item => item.planets.includes(planet))
      .map(item => item.id)
  );
  if (hasDuplicateRecordedOccurrenceIds(c8Ids)) {
    diagnostics.add('CAREER_CONVERGENCE_C8_SOURCE_OCCURRENCE_ID_DUPLICATE');
  }

  if (input.c8AnalysisStatus === 'PARTIAL') {
    diagnostics.add('CAREER_CONVERGENCE_C8_ANALYSIS_PARTIAL');
  } else if (input.c8AnalysisStatus === 'FAILED') {
    diagnostics.add('CAREER_CONVERGENCE_C8_ANALYSIS_FAILED');
  } else if (input.c8AnalysisStatus === 'UNAVAILABLE') {
    diagnostics.add('CAREER_CONVERGENCE_C8_ANALYSIS_UNAVAILABLE');
  }

  return Object.freeze([...diagnostics].sort());
}

/**
 * Converges the existing per-producer evidence for each period planet. C6 and
 * C8 completeness are reporting metadata only; linkage status is computed by
 * the existing linkage assessment from its unchanged inputs.
 */
export function convergeCareerDashaEvidence(
  input: CareerDashaConvergenceInput,
  options: AssessCareerDashaLinkageOptions = {}
): readonly CareerDashaConvergenceResult[] {
  const linkageAssessments = assessCareerDashaLinkageCore(input, options);
  const conditionResults = input.c6ConditionResults ?? [];

  return Object.freeze(input.periods.map((period, index) => {
    // C6 condition results are natal-scoped producer records: they carry no
    // periodId, so MD/AD/PD periods intentionally share a match by planet only.
    // C6 is not a period-scoped producer and this boundary does not invent one.
    const matches = period.planet === undefined
      ? []
      : conditionResults.filter(item => item.planet === period.planet);
    const condition = matches.length === 1 ? matches[0] : undefined;
    const c6ConditionCandidates = c6ConditionCandidatesFor(matches);
    const c5FamilyAvailability = period.planet === undefined
      ? undefined
      : input.c5FamilyAvailabilityByPlanet?.get(period.planet) ?? input.c5FamilyAvailability;
    const linkageAssessment = linkageAssessments[index];
    const c6ProducerDiagnostics = condition
      ? c6ProducerDiagnosticsFor(condition)
      : Object.freeze([]);
    return Object.freeze({
      linkageAssessment,
      ...(c5FamilyAvailability !== undefined
        ? { c5FamilyAvailability: Object.freeze({ ...c5FamilyAvailability }) }
        : {}),
      ...(condition?.assessment !== undefined
        ? { c6ConditionCompleteness: condition.assessment }
        : {}),
      ...(c6ConditionCandidates !== undefined
        ? { c6ConditionCandidates }
        : {}),
      ...(c6ProducerDiagnostics.length > 0
        ? { c6ProducerDiagnostics }
        : {}),
      ...(input.c8AnalysisStatus !== undefined
        ? { c8AnalysisStatus: input.c8AnalysisStatus }
        : {}),
      ...(period.planet !== undefined && input.c8Expressions !== undefined
        ? { c8ExpressionProvenance: c8ProvenanceForPlanet(period.planet, input.c8Expressions) }
        : {}),
      diagnostics: convergenceDiagnosticsForPeriod(period, input, conditionResults)
    });
  }));
}

/**
 * Backward-compatible linkage-only projection of the convergence contract.
 */
export function assessCareerDashaLinkage(
  input: AssessCareerDashaLinkageInput,
  options: AssessCareerDashaLinkageOptions = {}
): readonly CareerDashaLinkageAssessment[] {
  return Object.freeze(
    convergeCareerDashaEvidence(input, options).map(result => result.linkageAssessment)
  );
}
