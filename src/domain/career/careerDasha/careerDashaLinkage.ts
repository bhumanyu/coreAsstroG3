import type { CareerPlanetaryRelevanceContext } from '../careerPlanetaryRelevance';
import type { CareerLordRelationshipSemantic } from '../careerLordRelationshipSemantics';
import type { CareerExpression } from '../careerExpression';
import type { Planet } from '../../../types';
import type { CareerDashaActivationLevel } from './careerDashaActivationTypes';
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
  CareerLinkageEvidenceKind,
  CareerLinkageEvidenceSource,
  CareerLinkageSourceAvailability
} from './careerDashaLinkageTypes';

export interface CareerDashaLinkagePeriod {
  readonly level: CareerDashaActivationLevel;
  readonly planet?: Planet;
}

export interface AssessCareerDashaLinkageInput {
  readonly periods: readonly CareerDashaLinkagePeriod[];
  readonly c5Contexts?: readonly CareerPlanetaryRelevanceContext[];
  readonly c5SourceAvailability: CareerLinkageSourceAvailability;
  readonly c7Relationships?: readonly CareerLordRelationshipSemantic[];
  readonly c8Expressions?: readonly CareerExpression[];
}

export interface AssessCareerDashaLinkageOptions {
  readonly ruleCatalogue?: readonly CareerDashaLinkageRule[];
  readonly approvalRegistry?: readonly CareerDashaLinkageApproval[];
}

interface EvidenceAccumulator {
  readonly evidence: CareerLinkageEvidence[];
  readonly diagnostics: Set<CareerDashaLinkageDiagnosticCode>;
}

function isSourceComplete(
  availability: CareerLinkageSourceAvailability,
  context: CareerPlanetaryRelevanceContext
): boolean {
  return availability === 'AVAILABLE' &&
    context.careerAspectFeedAvailability === 'AVAILABLE' &&
    context.careerHouseAspects !== undefined;
}

function evidenceFor(
  accumulator: EvidenceAccumulator,
  source: CareerLinkageEvidenceSource,
  kind: CareerLinkageEvidenceKind,
  house: number | undefined,
  catalogue: readonly CareerDashaLinkageRule[],
  approvals: readonly CareerDashaLinkageApproval[],
  aspect?: NonNullable<CareerPlanetaryRelevanceContext['careerHouseAspects']>[number],
  relatedPlanet?: Planet,
  relationshipHouses?: readonly [number, number]
): void {
  const rule = findCareerDashaLinkageRule(source, kind, house, catalogue);

  if (!rule) {
    return;
  }

  const approval = resolveCareerDashaLinkageApproval(rule, approvals);
  if (rule.ruleIds.length === 0) {
    accumulator.diagnostics.add('CAREER_LINKAGE_SOURCE_RULE_IDS_UNAVAILABLE');
  }
  if (!approval) {
    accumulator.diagnostics.add('CAREER_LINKAGE_RULE_APPROVAL_PENDING');
  }
  accumulator.diagnostics.add('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');

  accumulator.evidence.push(Object.freeze({
    kind,
    source,
    classification: rule.classification,
    ruleIds: Object.freeze([...rule.ruleIds]),
    requiredEvidenceFamilies: Object.freeze([...rule.requiredEvidenceFamilies]),
    supportingEvidenceFamilies: Object.freeze([...rule.supportingEvidenceFamilies]),
    ruleCatalogueVersion: rule.version,
    ...(approval ? { approvalReference: approval.approvalReference } : {}),
    ...(house !== undefined ? { house } : {}),
    ...(aspect !== undefined ? { aspect } : {}),
    ...(relatedPlanet !== undefined ? { relatedPlanet } : {}),
    ...(relationshipHouses !== undefined
      ? { relationshipHouses: Object.freeze([...relationshipHouses]) as readonly [number, number] }
      : {})
  }));
}

function addC5Evidence(
  context: CareerPlanetaryRelevanceContext,
  accumulator: EvidenceAccumulator,
  catalogue: readonly CareerDashaLinkageRule[],
  approvals: readonly CareerDashaLinkageApproval[]
): void {
  for (const house of context.ruledHouses) {
    evidenceFor(accumulator, 'C5', 'LORDSHIP', house, catalogue, approvals);
  }

  if (context.occupiedHouse !== undefined) {
    evidenceFor(accumulator, 'C5', 'OCCUPANCY', context.occupiedHouse, catalogue, approvals);
  }

  if (
    context.careerAspectFeedAvailability !== 'AVAILABLE' ||
    context.careerHouseAspects === undefined
  ) {
    accumulator.diagnostics.add('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
  }

  for (const aspect of context.careerHouseAspects ?? []) {
    if (aspect.qualified && aspect.targetHouse === 10) {
      evidenceFor(accumulator, 'C5', 'ASPECT', 10, catalogue, approvals, aspect);
    }
  }

  for (const relatedPlanet of context.careerRelationshipPlanets) {
    if (relatedPlanet !== context.planet) {
      evidenceFor(
        accumulator,
        'C4',
        'RELATIONSHIP',
        undefined,
        catalogue,
        approvals,
        undefined,
        relatedPlanet
      );
    }
  }

  if (context.careerYogaParticipation) {
    evidenceFor(accumulator, 'C5', 'YOGA', undefined, catalogue, approvals);
  }

  if (context.naturalCareerKaraka) {
    evidenceFor(accumulator, 'C5', 'NATURAL_KARAKA', undefined, catalogue, approvals);
  }
}

function addC7Candidates(
  planet: Planet,
  relationships: readonly CareerLordRelationshipSemantic[],
  accumulator: EvidenceAccumulator,
  catalogue: readonly CareerDashaLinkageRule[],
  approvals: readonly CareerDashaLinkageApproval[]
): void {
  for (const relationship of relationships) {
    if (relationship.lordA === planet || relationship.lordB === planet) {
      const relatedPlanet = relationship.lordA === planet
        ? relationship.lordB
        : relationship.lordA;
      evidenceFor(
        accumulator,
        'C7',
        'RELATIONSHIP',
        undefined,
        catalogue,
        approvals,
        undefined,
        relatedPlanet,
        [relationship.relationship.houseA, relationship.relationship.houseB]
      );
    }
  }
}

function collectC8Context(
  planet: Planet,
  expressions: readonly CareerExpression[] | undefined
): readonly CareerLinkageContextEvidence[] {
  const evidence: CareerLinkageContextEvidence[] = [];
  for (const expression of expressions ?? []) {
    for (const item of expression.evidence) {
      if (item.planets.includes(planet)) {
        evidence.push(Object.freeze({
          source: 'C8',
          sourceOccurrenceId: item.id,
          classification: 'CONTEXT_ONLY'
        }));
      }
    }
  }
  return Object.freeze(evidence);
}

function createAssessment(
  period: CareerDashaLinkagePeriod,
  status: CareerDashaLinkageAssessment['status'],
  assessmentState: CareerDashaLinkageAssessment['assessmentState'],
  evidence: readonly CareerLinkageEvidence[],
  contextEvidence: readonly CareerLinkageContextEvidence[],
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

export function assessCareerDashaLinkage(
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
      diagnostics: new Set<CareerDashaLinkageDiagnosticCode>()
    };

    if (!period.planet) {
      accumulator.diagnostics.add('CAREER_LINKAGE_UNRESOLVED_PERIOD_PLANET');
      return createAssessment(
        period,
        'NOT_ASSESSED',
        'UNAVAILABLE',
        accumulator.evidence,
        Object.freeze([]),
        accumulator.diagnostics
      );
    }

    const context = contextsByPlanet.get(period.planet);
    const contextEvidence = collectC8Context(period.planet, input.c8Expressions);
    if (!context || input.c5SourceAvailability === 'UNAVAILABLE') {
      accumulator.diagnostics.add('CAREER_LINKAGE_C5_SOURCE_UNAVAILABLE');
      return createAssessment(
        period,
        'NOT_ASSESSED',
        'UNAVAILABLE',
        accumulator.evidence,
        contextEvidence,
        accumulator.diagnostics
      );
    }

    addC5Evidence(context, accumulator, catalogue, approvals);
    addC7Candidates(
      period.planet,
      input.c7Relationships ?? [],
      accumulator,
      catalogue,
      approvals
    );

    let completeness: CareerLinkageSourceAvailability = input.c5SourceAvailability;
    if (input.c7Relationships === undefined) {
      completeness = 'PARTIAL';
      accumulator.diagnostics.add('CAREER_LINKAGE_C7_SOURCE_UNAVAILABLE');
    }
    if (!isSourceComplete(input.c5SourceAvailability, context)) {
      completeness = 'PARTIAL';
      accumulator.diagnostics.add('CAREER_LINKAGE_C5_SOURCE_COMPLETENESS_UNAVAILABLE');
    }
    if (accumulator.evidence.some(item =>
      !item.approvalReference || !item.sourceOccurrenceId
    )) {
      completeness = 'PARTIAL';
    }

    const linked = accumulator.evidence.some(item =>
      item.approvalReference !== undefined &&
      item.ruleIds.length > 0 &&
      item.classification !== 'CONTEXT_ONLY'
    );

    if (linked) {
      return createAssessment(
        period,
        'LINKED',
        completeness === 'AVAILABLE' ? 'FULL' : 'PARTIAL',
        accumulator.evidence,
        contextEvidence,
        accumulator.diagnostics
      );
    }

    if (accumulator.evidence.length > 0 || completeness !== 'AVAILABLE') {
      return createAssessment(
        period,
        'NOT_ASSESSED',
        'PARTIAL',
        accumulator.evidence,
        contextEvidence,
        accumulator.diagnostics
      );
    }

    return createAssessment(
      period,
      'NOT_LINKED',
      'FULL',
      accumulator.evidence,
      contextEvidence,
      accumulator.diagnostics
    );
  }));
}
