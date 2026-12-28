import { Planet, type CombustionAssessment } from '../../../types';
import type { CareerNatalAnalysis } from '../careerNatalAnalysis';
import type { CareerPlanetaryConditionResult } from '../careerPlanetaryCondition';
import type { CareerLordRelationshipSemantic } from '../careerLordRelationshipSemantics';
import { careerHouseRelationshipKey } from '../careerHouseRelationship';
import {
  CAREER_NATAL_FOUNDATION_DIMENSIONS,
  CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS,
  type CareerNatalFoundation,
  type CareerNatalFoundationAssessment,
  type CareerNatalFoundationAssessmentState,
  type CareerNatalFoundationDimension,
  type CareerNatalFoundationEffect,
  type CareerNatalFoundationEvidenceOccurrence,
  type CareerNatalFoundationPlanet,
  type CareerNatalFoundationRelationshipOccurrence,
  type CareerNatalModifierReconciliation,
  type CareerNatalFoundationSourceReference
} from './careerNatalFoundationTypes';

const PLANETS = new Set<string>(Object.values(Planet));
const RELEVANCE_VALUES = new Set(['PRIMARY', 'SUPPORTING', 'SECONDARY', 'CONDITIONAL', 'NEUTRAL']);
const C6_CONDITIONS = new Set([
  'STRONG', 'MODERATE', 'NEUTRAL', 'WEAK', 'AFFLICTED', 'INSUFFICIENT_DATA', 'UNAVAILABLE'
]);
const DIGNITY_VALUES = new Set([
  'EXALTED', 'OWN_SIGN', 'FRIENDLY_SIGN', 'NEUTRAL_SIGN', 'ENEMY_SIGN', 'DEBILITATED', 'UNAVAILABLE'
]);
const COMBUSTION_VALUES = new Set(['NOT_COMBUST', 'COMBUST', 'DEEP_COMBUST', 'UNAVAILABLE']);
const AFFLICTION_VALUES = new Set(['NONE', 'MILD', 'MODERATE', 'SEVERE', 'UNAVAILABLE']);
const MOTION_VALUES = new Set(['DIRECT', 'RETROGRADE', 'STATIONARY', 'UNKNOWN']);
const RELATIONSHIP_EFFECTS = new Set(['SUPPORT', 'CHALLENGE', 'MIXED', 'NEUTRAL']);
const RELATIONSHIP_RELEVANCE = new Set(['PRIMARY', 'SUPPORTING', 'CHALLENGING', 'MIXED', 'NEUTRAL']);
const RELATIONSHIP_STRENGTH = new Set(['STRONG', 'MODERATE', 'WEAK']);
const RELATIONSHIP_ROLES = new Set([
  'PRIMARY_LORD', 'SUPPORTING_LORD', 'CHALLENGING_LORD', 'NEUTRAL_LORD', 'SHARED_LORD'
]);
const STRUCTURAL_DIRECTIONS = new Set(['SUPPORT', 'CHALLENGE', 'MIXED', 'NEUTRAL', 'UNAVAILABLE']);
const EVIDENCE_LAYERS = new Set([
  'PRIMARY_PROMISE', 'SECONDARY_SUPPORT', 'MODIFIER', 'YOGA', 'VARGA', 'DASHA', 'TRANSIT'
]);
const STRUCTURAL_ROLES = new Set(['PRIMARY', 'SUPPORTING', 'CHALLENGING', 'MIXED', 'MODIFIER']);
const STRUCTURAL_RELATIONSHIPS = new Set([
  'COMMON_LORD', 'LORD_IN_HOUSE', 'EXCHANGE', 'LORD_CONJUNCTION', 'LORD_ASPECT', 'HOUSE_ASPECT'
]);
const DIAGNOSTIC = Object.freeze({
  MALFORMED_INPUT: 'NATAL_FOUNDATION_MALFORMED_INPUT',
  INVALID_CONDITION: 'NATAL_FOUNDATION_INVALID_CONDITION',
  DUPLICATE_CONDITION_PLANET: 'NATAL_FOUNDATION_DUPLICATE_CONDITION_PLANET',
  INVALID_STRUCTURAL_EVIDENCE: 'NATAL_FOUNDATION_INVALID_STRUCTURAL_EVIDENCE',
  DUPLICATE_STRUCTURAL_EVIDENCE: 'NATAL_FOUNDATION_DUPLICATE_STRUCTURAL_EVIDENCE',
  INVALID_WEIGHTED_EVIDENCE: 'NATAL_FOUNDATION_INVALID_WEIGHTED_EVIDENCE',
  INVALID_RELATIONSHIP: 'NATAL_FOUNDATION_INVALID_RELATIONSHIP',
  MISSING_RELATIONSHIP_SOURCE: 'NATAL_FOUNDATION_MISSING_RELATIONSHIP_SOURCE',
  CONFLICTING_RELATIONSHIP_SOURCE: 'NATAL_FOUNDATION_CONFLICTING_RELATIONSHIP_SOURCE',
  INVALID_CONDITION_TRACE: 'NATAL_FOUNDATION_INVALID_CONDITION_TRACE',
  CONFLICTING_CONDITION_FACT: 'NATAL_FOUNDATION_CONFLICTING_CONDITION_FACT'
} as const);

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isPlanet(value: unknown): value is Planet {
  return typeof value === 'string' && PLANETS.has(value);
}

function isHouse(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 12;
}

function invalidFoundation(code: string): CareerNatalFoundation {
  return Object.freeze({
    scope: 'D1',
    status: 'INVALID',
    coverage: Object.freeze({
      status: 'INVALID',
      requiredDimensions: CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS,
      applicablePlanetCount: 0,
      assessedDimensionCount: 0,
      requiredAssessmentCount: 0
    }),
    planets: Object.freeze([]),
    evidenceOccurrences: Object.freeze([]),
    evidenceCorrelationGroups: Object.freeze([]),
    diagnostics: Object.freeze([code])
  });
}

function isRelationship(value: unknown): value is CareerLordRelationshipSemantic {
  if (!isRecord(value) || !isRecord(value.relationship)) return false;
  const relationship = value.relationship;
  return (value.occurrenceId === undefined || nonEmptyString(value.occurrenceId)) &&
    (value.sourceOccurrenceId === undefined || nonEmptyString(value.sourceOccurrenceId)) &&
    (value.identityDiagnostic === undefined || value.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID') &&
    typeof relationship.type === 'string' && STRUCTURAL_RELATIONSHIPS.has(relationship.type) &&
    isHouse(relationship.houseA) && isHouse(relationship.houseB) &&
    (relationship.lordA === undefined || isPlanet(relationship.lordA)) &&
    (relationship.lordB === undefined || isPlanet(relationship.lordB)) &&
    typeof relationship.reason === 'string' &&
    value.relationshipType === relationship.type &&
    value.lordA === relationship.lordA &&
    value.lordB === relationship.lordB &&
    typeof value.lordARole === 'string' && RELATIONSHIP_ROLES.has(value.lordARole) &&
    typeof value.lordBRole === 'string' && RELATIONSHIP_ROLES.has(value.lordBRole) &&
    typeof value.relevance === 'string' && RELATIONSHIP_RELEVANCE.has(value.relevance) &&
    typeof value.effect === 'string' && RELATIONSHIP_EFFECTS.has(value.effect) &&
    typeof value.strength === 'string' && RELATIONSHIP_STRENGTH.has(value.strength) &&
    typeof value.conditional === 'boolean' &&
    typeof value.statement === 'string';
}

function isConditionResult(value: unknown): value is CareerPlanetaryConditionResult {
  return isRecord(value) &&
    isPlanet(value.planet) &&
    typeof value.relevance === 'string' && RELEVANCE_VALUES.has(value.relevance) &&
    (value.condition === undefined ||
      typeof value.condition === 'string' && C6_CONDITIONS.has(value.condition));
}

function isStructuralEvidence(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.relationship)) return false;
  const relationship = value.relationship;
  return nonEmptyString(value.id) &&
    typeof relationship.type === 'string' && STRUCTURAL_RELATIONSHIPS.has(relationship.type) &&
    isHouse(relationship.houseA) && isHouse(relationship.houseB) &&
    (relationship.lordA === undefined || isPlanet(relationship.lordA)) &&
    (relationship.lordB === undefined || isPlanet(relationship.lordB)) &&
    typeof relationship.reason === 'string' &&
    typeof value.direction === 'string' && STRUCTURAL_DIRECTIONS.has(value.direction) &&
    typeof value.role === 'string' && STRUCTURAL_ROLES.has(value.role) &&
    typeof value.weight === 'number' && Number.isFinite(value.weight) &&
    typeof value.statement === 'string';
}

function directionForEffect(effect: CareerNatalFoundationEffect): CareerNatalFoundationAssessmentState {
  switch (effect) {
    case 'SUPPORT': return 'ASSESSED_POSITIVE';
    case 'CHALLENGE': return 'ASSESSED_NEGATIVE';
    case 'NEUTRAL': return 'ASSESSED_NEUTRAL';
    case 'MIXED':
    case 'UNAVAILABLE': return 'UNKNOWN';
  }
}

function dignityEffect(value: string): CareerNatalFoundationEffect {
  if (value === 'EXALTED' || value === 'OWN_SIGN' || value === 'FRIENDLY_SIGN') return 'SUPPORT';
  if (value === 'ENEMY_SIGN' || value === 'DEBILITATED') return 'CHALLENGE';
  if (value === 'NEUTRAL_SIGN') return 'NEUTRAL';
  return 'UNAVAILABLE';
}

function combustionEffect(value: string): CareerNatalFoundationEffect {
  return value === 'COMBUST' || value === 'DEEP_COMBUST'
    ? 'CHALLENGE'
    : value === 'NOT_COMBUST'
      ? 'NEUTRAL'
      : 'UNAVAILABLE';
}

function validateCombustionAssessment(
  value: unknown,
  combustion: string | undefined
): boolean {
  if (value === undefined) return true;
  if (!isRecord(value) || typeof value.category !== 'string' ||
    !['COMBUST', 'DEEP_COMBUST', 'NOT_COMBUST', 'NOT_APPLICABLE'].includes(value.category)) {
    return false;
  }
  const mapped = value.category === 'NOT_APPLICABLE' ? 'NOT_COMBUST' : value.category;
  return combustion === mapped &&
    typeof value.separationDegrees === 'number' &&
    Number.isFinite(value.separationDegrees) &&
    typeof value.ruleVersion === 'string' &&
    typeof value.provenance === 'string';
}

function factorMatches(
  result: CareerPlanetaryConditionResult,
  type: string,
  expectedEffect?: string
): boolean {
  if (!Array.isArray(result.positiveFactors) || !Array.isArray(result.negativeFactors)) return false;
  const matching = [...result.positiveFactors, ...result.negativeFactors].filter(
    factor => isRecord(factor) && factor.type === type
  );
  return expectedEffect === undefined
    ? matching.length === 0
    : matching.length === 1 && isRecord(matching[0]) && matching[0].effect === expectedEffect;
}

function factorShapeIsValid(result: CareerPlanetaryConditionResult): boolean {
  if (!Array.isArray(result.positiveFactors) || !Array.isArray(result.negativeFactors)) return false;
  return [...result.positiveFactors, ...result.negativeFactors].every(factor =>
    isRecord(factor) &&
    ['DIGNITY', 'AFFLICTION', 'MOTION', 'COMBUSTION', 'BENEFIC_SUPPORT', 'MALEFIC_PRESSURE'].includes(String(factor.type)) &&
    ['SUPPORT', 'CHALLENGE', 'NEUTRAL'].includes(String(factor.effect)) &&
    typeof factor.statement === 'string'
  );
}

function traceAspectCondition(
  result: CareerPlanetaryConditionResult,
  nature: 'BENEFIC' | 'MALEFIC',
  verifyFactor = true
): {
  readonly state: CareerNatalFoundationAssessmentState;
  readonly detected: CareerNatalFoundationAssessment['detected'];
  readonly effect: CareerNatalFoundationEffect;
  readonly occurrenceIds: readonly string[];
  readonly valid: boolean;
} {
  const trace = result.planetaryInfluenceTrace;
  if (!trace) {
    return { state: 'NOT_ASSESSED', detected: 'NOT_ASSESSED', effect: 'UNAVAILABLE', occurrenceIds: [], valid: true };
  }
  if (trace.planet !== result.planet || !isRecord(trace.evidenceAvailability) ||
      !isRecord(trace.evidenceAvailability.factors)) {
    return { state: 'INVALID', detected: 'INVALID', effect: 'UNAVAILABLE', occurrenceIds: [], valid: false };
  }
  const factor = trace.evidenceAvailability.factors.aspectSources;
  if (!isRecord(factor) || !['AVAILABLE', 'PARTIAL', 'UNAVAILABLE'].includes(String(factor.status))) {
    return { state: 'INVALID', detected: 'INVALID', effect: 'UNAVAILABLE', occurrenceIds: [], valid: false };
  }
  if (factor.status === 'UNAVAILABLE') {
    return { state: 'NOT_ASSESSED', detected: 'NOT_ASSESSED', effect: 'UNAVAILABLE', occurrenceIds: [], valid: true };
  }
  if (factor.status === 'PARTIAL') {
    return { state: 'UNKNOWN', detected: 'UNKNOWN', effect: 'UNAVAILABLE', occurrenceIds: [], valid: true };
  }
  const sources = nature === 'BENEFIC'
    ? trace.environmentalInfluence?.beneficAspectSources
    : trace.environmentalInfluence?.maleficAspectSources;
  if (!Array.isArray(sources)) {
    return { state: 'INVALID', detected: 'INVALID', effect: 'UNAVAILABLE', occurrenceIds: [], valid: false };
  }
  const ids: string[] = [];
  for (const source of sources) {
    if (!isRecord(source) || source.targetPlanet !== result.planet ||
        source.naturalNature !== nature ||
        (source.occurrenceId !== undefined && !nonEmptyString(source.occurrenceId))) {
      return { state: 'INVALID', detected: 'INVALID', effect: 'UNAVAILABLE', occurrenceIds: [], valid: false };
    }
    if (source.occurrenceId) ids.push(source.occurrenceId);
  }
  if (new Set(ids).size !== ids.length) {
    return { state: 'INVALID', detected: 'INVALID', effect: 'UNAVAILABLE', occurrenceIds: [], valid: false };
  }
  const conditionFound = sources.length > 0;
  const factorType = nature === 'BENEFIC' ? 'BENEFIC_SUPPORT' : 'MALEFIC_PRESSURE';
  if (verifyFactor && !factorMatches(
    result,
    factorType,
    conditionFound ? nature === 'BENEFIC' ? 'SUPPORT' : 'CHALLENGE' : undefined
  )) {
    return { state: 'INVALID', detected: 'INVALID', effect: 'UNAVAILABLE', occurrenceIds: ids, valid: false };
  }
  return {
    state: nature === 'BENEFIC'
      ? conditionFound ? 'ASSESSED_POSITIVE' : 'ASSESSED_NEUTRAL'
      : conditionFound ? 'ASSESSED_NEGATIVE' : 'ASSESSED_NEUTRAL',
    detected: conditionFound ? 'DETECTED' : 'NOT_DETECTED',
    effect: conditionFound ? nature === 'BENEFIC' ? 'SUPPORT' : 'CHALLENGE' : 'NEUTRAL',
    occurrenceIds: Object.freeze(ids),
    valid: true
  };
}

function makeAssessment(
  dimension: CareerNatalFoundationDimension,
  value: string | undefined,
  effect: CareerNatalFoundationEffect,
  detected: CareerNatalFoundationAssessment['detected'],
  requiredForCoverage: boolean,
  sourceReference: CareerNatalFoundationSourceReference,
  sourceOccurrenceIds: readonly string[],
  correlationIdentityKeys: readonly string[],
  diagnosticCodes: readonly string[] = [],
  forcedState?: CareerNatalFoundationAssessmentState
): CareerNatalFoundationAssessment {
  const state = forcedState ?? directionForEffect(effect);
  return Object.freeze({
    scope: 'D1',
    dimension,
    state,
    ...(value !== undefined ? { value } : {}),
    effect,
    detected,
    requiredForCoverage,
    sourceReference: Object.freeze(sourceReference),
    sourceOccurrenceIds: Object.freeze([...sourceOccurrenceIds]),
    correlationIdentityKeys: Object.freeze([...correlationIdentityKeys]),
    diagnosticCodes: Object.freeze([...diagnosticCodes])
  });
}

function conditionAssessments(
  result: CareerPlanetaryConditionResult,
  correlationByOccurrence: ReadonlyMap<string, readonly string[]>,
  diagnostics: string[]
): readonly CareerNatalFoundationAssessment[] {
  const raw = result as unknown as RecordValue;
  const relevant = result.relevance !== 'NEUTRAL';
  const source = (dimension: string): CareerNatalFoundationSourceReference => ({
    producer: 'C6',
    path: `CareerNatalAnalysis.condition[].${dimension}`,
    planet: result.planet
  });
  const assessmentCorrelations = (ids: readonly string[]) =>
    ids.flatMap(id => correlationByOccurrence.get(id) ?? []);
  const output: CareerNatalFoundationAssessment[] = [];
  const factorArraysValid = Array.isArray(raw.positiveFactors) && Array.isArray(raw.negativeFactors);
  const invalidFactorDimensions = new Set<CareerNatalFoundationDimension>();
  if (relevant && !factorArraysValid) {
    for (const dimension of ['dignity', 'combustion', 'retrogression', 'affliction', 'pressure', 'mitigation'] as const) {
      invalidFactorDimensions.add(dimension);
    }
  } else if (relevant) {
    for (const factor of [...raw.positiveFactors as unknown[], ...raw.negativeFactors as unknown[]]) {
      if (!isRecord(factor) ||
          !['DIGNITY', 'AFFLICTION', 'MOTION', 'COMBUSTION', 'BENEFIC_SUPPORT', 'MALEFIC_PRESSURE'].includes(String(factor.type)) ||
          !['SUPPORT', 'CHALLENGE', 'NEUTRAL'].includes(String(factor.effect)) ||
          typeof factor.statement !== 'string') {
        const dimensionByFactor: Record<string, CareerNatalFoundationDimension> = {
          DIGNITY: 'dignity',
          COMBUSTION: 'combustion',
          MOTION: 'retrogression',
          AFFLICTION: 'affliction',
          BENEFIC_SUPPORT: 'mitigation',
          MALEFIC_PRESSURE: 'pressure'
        };
        const dimension = isRecord(factor) ? dimensionByFactor[String(factor.type)] : undefined;
        if (dimension) invalidFactorDimensions.add(dimension);
        else {
          for (const item of ['dignity', 'combustion', 'retrogression', 'affliction', 'pressure', 'mitigation'] as const) {
            invalidFactorDimensions.add(item);
          }
        }
      }
    }
  }
  const factorDiagnostic = factorArraysValid && factorShapeIsValid(result)
    ? []
    : [DIAGNOSTIC.INVALID_CONDITION];
  const factorDiagnosticsFor = (dimension: CareerNatalFoundationDimension) =>
    invalidFactorDimensions.has(dimension) ? factorDiagnostic : [];

  const dignity = raw.dignity;
  const dignityValid = typeof dignity === 'string' && DIGNITY_VALUES.has(dignity);
  const dignityDirection = dignityValid ? dignityEffect(dignity) : 'UNAVAILABLE';
  const dignityFactorConsistent = !relevant || (dignity === undefined
    ? factorMatches(result, 'DIGNITY')
    : dignityValid && factorMatches(
        result,
        'DIGNITY',
        dignityDirection === 'SUPPORT' || dignityDirection === 'CHALLENGE' ? dignityDirection : undefined
      ));
  if (!dignityFactorConsistent) diagnostics.push(DIAGNOSTIC.CONFLICTING_CONDITION_FACT);
  output.push(makeAssessment(
    'dignity',
    dignityValid ? dignity : undefined,
    dignityDirection,
    dignityValid && dignity !== 'UNAVAILABLE' ? 'DETECTED' :
      dignityValid ? 'UNKNOWN' : dignity === undefined ? 'NOT_ASSESSED' : 'INVALID',
    true,
    source('dignity'),
    [],
    [],
    [
      ...(dignityValid || dignity === undefined ? [] : [DIAGNOSTIC.INVALID_CONDITION]),
      ...(!dignityFactorConsistent ? [DIAGNOSTIC.CONFLICTING_CONDITION_FACT] : []),
      ...factorDiagnosticsFor('dignity')
    ],
    invalidFactorDimensions.has('dignity') || !dignityFactorConsistent || !dignityValid && dignity !== undefined
      ? 'INVALID'
      : dignityValid ? undefined : 'NOT_ASSESSED'
  ));

  const combustion = raw.combustion;
  const combustionValid = typeof combustion === 'string' && COMBUSTION_VALUES.has(combustion);
  const combustionConsistent = combustion === undefined
    ? raw.combustionAssessment === undefined
    : combustionValid && validateCombustionAssessment(raw.combustionAssessment, combustion);
  const combustionDirection = combustionValid ? combustionEffect(combustion) : 'UNAVAILABLE';
  const combustionFactorConsistent = !relevant || (combustion === undefined
    ? factorMatches(result, 'COMBUSTION')
    : combustionValid && factorMatches(
        result,
        'COMBUSTION',
        combustionDirection === 'CHALLENGE' ? 'CHALLENGE' : undefined
      ));
  const combustionSourceConsistent = combustionConsistent && combustionFactorConsistent;
  if (!combustionSourceConsistent) diagnostics.push(DIAGNOSTIC.CONFLICTING_CONDITION_FACT);
  output.push(makeAssessment(
    'combustion',
    combustionValid ? combustion : undefined,
    combustionSourceConsistent ? combustionDirection : 'UNAVAILABLE',
    !combustionSourceConsistent ? 'INVALID' :
      combustion === 'COMBUST' || combustion === 'DEEP_COMBUST' ? 'DETECTED' :
        combustion === 'NOT_COMBUST' ? 'NOT_DETECTED' :
          combustion === 'UNAVAILABLE' ? 'UNKNOWN' : 'NOT_ASSESSED',
    true,
    source('combustion'),
    [],
    [],
    [
      ...(combustionSourceConsistent ? [] : [DIAGNOSTIC.CONFLICTING_CONDITION_FACT]),
      ...factorDiagnosticsFor('combustion')
    ],
    invalidFactorDimensions.has('combustion') || !combustionSourceConsistent
      ? 'INVALID'
      : combustion === undefined ? 'NOT_ASSESSED' : combustion === 'UNAVAILABLE' ? 'UNKNOWN' : undefined
  ));

  const motion = raw.motion;
  const motionValid = typeof motion === 'string' && MOTION_VALUES.has(motion);
  const motionFactorConsistent = !relevant || (motion === undefined
    ? factorMatches(result, 'MOTION')
    : motionValid && factorMatches(result, 'MOTION'));
  if (!motionFactorConsistent) diagnostics.push(DIAGNOSTIC.CONFLICTING_CONDITION_FACT);
  const retrogradeDetected = motion === 'RETROGRADE';
  output.push(makeAssessment(
    'retrogression',
    motionValid ? motion : undefined,
    motionValid ? 'NEUTRAL' : 'UNAVAILABLE',
    !motionValid ? motion === undefined ? 'NOT_ASSESSED' : 'INVALID' : motion === 'UNKNOWN' ? 'UNKNOWN' :
      retrogradeDetected ? 'DETECTED' : 'NOT_DETECTED',
    true,
    source('motion'),
    [],
    [],
    [
      ...(motionValid || motion === undefined ? [] : [DIAGNOSTIC.INVALID_CONDITION]),
      ...(!motionFactorConsistent ? [DIAGNOSTIC.CONFLICTING_CONDITION_FACT] : []),
      ...factorDiagnosticsFor('retrogression')
    ],
    invalidFactorDimensions.has('retrogression') || !motionFactorConsistent || !motionValid && motion !== undefined
      ? 'INVALID'
      : motionValid
        ? motion === 'UNKNOWN' ? 'UNKNOWN' : 'ASSESSED_NEUTRAL'
        : 'NOT_ASSESSED'
  ));

  const affliction = raw.affliction;
  const afflictionValid = typeof affliction === 'string' && AFFLICTION_VALUES.has(affliction);
  const afflictionFactorConsistent = !relevant || (affliction === undefined
    ? factorMatches(result, 'AFFLICTION')
    : afflictionValid && factorMatches(
        result,
        'AFFLICTION',
        affliction === 'MILD' || affliction === 'MODERATE' || affliction === 'SEVERE' ? 'CHALLENGE' : undefined
      ));
  if (!afflictionFactorConsistent) diagnostics.push(DIAGNOSTIC.CONFLICTING_CONDITION_FACT);
  const afflictionEffect: CareerNatalFoundationEffect =
    !afflictionValid || affliction === 'UNAVAILABLE' || affliction === 'NONE'
      ? affliction === 'NONE' ? 'NEUTRAL' : 'UNAVAILABLE'
      : 'CHALLENGE';
  output.push(makeAssessment(
    'affliction',
    afflictionValid ? affliction : undefined,
    afflictionEffect,
    !afflictionValid ? affliction === undefined ? 'NOT_ASSESSED' : 'INVALID' : affliction === 'UNAVAILABLE' ? 'UNKNOWN' :
      affliction === 'NONE' ? 'NOT_DETECTED' : 'DETECTED',
    false,
    source('affliction'),
    [],
    [],
    [
      ...(afflictionValid || affliction === undefined ? [] : [DIAGNOSTIC.INVALID_CONDITION]),
      ...(!afflictionFactorConsistent ? [DIAGNOSTIC.CONFLICTING_CONDITION_FACT] : []),
      ...factorDiagnosticsFor('affliction')
    ],
    invalidFactorDimensions.has('affliction') || !afflictionFactorConsistent || !afflictionValid && affliction !== undefined
      ? 'INVALID'
      : afflictionValid ? undefined : 'NOT_ASSESSED'
  ));

  const pressure = traceAspectCondition(result, 'MALEFIC', relevant);
  if (!pressure.valid) diagnostics.push(DIAGNOSTIC.INVALID_CONDITION_TRACE);
  output.push(makeAssessment(
    'pressure',
    pressure.valid ? (pressure.detected === 'DETECTED' ? 'PRESENT' :
      pressure.detected === 'NOT_DETECTED' ? 'ABSENT' : undefined) : undefined,
    pressure.effect,
    pressure.detected,
    true,
    { ...source('pressure'), ...(pressure.occurrenceIds[0] ? { occurrenceId: pressure.occurrenceIds[0] } : {}) },
    pressure.occurrenceIds,
    assessmentCorrelations(pressure.occurrenceIds),
    [
      ...(pressure.valid ? [] : [DIAGNOSTIC.INVALID_CONDITION_TRACE]),
      ...factorDiagnosticsFor('pressure')
    ],
    invalidFactorDimensions.has('pressure') || !pressure.valid ? 'INVALID' : pressure.state
  ));

  const mitigation = traceAspectCondition(result, 'BENEFIC', relevant);
  if (!mitigation.valid) diagnostics.push(DIAGNOSTIC.INVALID_CONDITION_TRACE);
  const mitigationSource: CareerNatalFoundationSourceReference = {
    producer: 'C6',
    path: 'CareerNatalAnalysis.condition[].planetaryInfluenceTrace.environmentalInfluence.beneficAspectSources',
    planet: result.planet,
    ...(mitigation.occurrenceIds[0] ? { occurrenceId: mitigation.occurrenceIds[0] } : {})
  };
  output.push(makeAssessment(
    'mitigation',
    mitigation.valid ? mitigation.detected === 'DETECTED' ? 'PRESENT' :
      mitigation.detected === 'NOT_DETECTED' ? 'ABSENT' : undefined : undefined,
    mitigation.effect,
    mitigation.detected,
    false,
    mitigationSource,
    mitigation.occurrenceIds,
    assessmentCorrelations(mitigation.occurrenceIds),
    [
      ...(mitigation.valid ? [] : [DIAGNOSTIC.INVALID_CONDITION_TRACE]),
      ...factorDiagnosticsFor('mitigation')
    ],
    invalidFactorDimensions.has('mitigation') || !mitigation.valid ? 'INVALID' : mitigation.state
  ));

  if (!factorArraysValid || !factorShapeIsValid(result) || !relevant && factorDetectedForIrrelevant(result)) {
    diagnostics.push(DIAGNOSTIC.INVALID_CONDITION);
  }
  return Object.freeze(output);
}

function factorDetectedForIrrelevant(result: CareerPlanetaryConditionResult): boolean {
  if (!Array.isArray(result.positiveFactors) || !Array.isArray(result.negativeFactors)) return false;
  return result.positiveFactors.length > 0 || result.negativeFactors.length > 0;
}

function isSourceInRelationship(
  relationship: CareerLordRelationshipSemantic,
  planet: Planet
): boolean {
  return relationship.lordA === planet || relationship.lordB === planet;
}

function matchedPlanets(relationship: CareerLordRelationshipSemantic): readonly Planet[] {
  return Object.freeze([...new Set([relationship.lordA, relationship.lordB]
    .filter((planet): planet is Planet => planet !== undefined))]);
}

function makeRelationshipOccurrences(
  relationships: readonly CareerLordRelationshipSemantic[],
  sourceEvidence: ReadonlyMap<string, CareerNatalFoundationEvidenceOccurrence>,
  structuralEvidence: ReadonlyMap<string, CareerNatalAnalysis['structural']['evidence'][number]>,
  diagnostics: string[]
): readonly CareerNatalFoundationRelationshipOccurrence[] {
  const sourceCounts = new Map<string, number>();
  for (const relationship of relationships) {
    if (relationship.sourceOccurrenceId) {
      sourceCounts.set(relationship.sourceOccurrenceId, (sourceCounts.get(relationship.sourceOccurrenceId) ?? 0) + 1);
    }
  }
  const result: CareerNatalFoundationRelationshipOccurrence[] = [];
  for (const relationship of relationships) {
    const sourceId = relationship.sourceOccurrenceId;
    if (!sourceId) diagnostics.push(DIAGNOSTIC.MISSING_RELATIONSHIP_SOURCE);
    else if (!sourceEvidence.has(sourceId) || !structuralEvidence.has(sourceId) || sourceCounts.get(sourceId) !== 1 ||
      relationship.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID' ||
      careerHouseRelationshipKey(structuralEvidence.get(sourceId)!.relationship) !==
        careerHouseRelationshipKey(relationship.relationship)) {
      diagnostics.push(DIAGNOSTIC.CONFLICTING_RELATIONSHIP_SOURCE);
    }
    for (const planet of matchedPlanets(relationship)) {
      const houses: Array<{ house: number; role: string }> = [];
      if (relationship.lordA === planet) houses.push({ house: relationship.relationship.houseA, role: relationship.lordARole });
      if (relationship.lordB === planet) houses.push({ house: relationship.relationship.houseB, role: relationship.lordBRole });
      for (const lordship of houses) {
        result.push(Object.freeze({
          ...(sourceId ? { sourceOccurrenceId: sourceId } : {}),
          ...(relationship.occurrenceId ? { occurrenceId: relationship.occurrenceId } : {}),
          planet,
          house: lordship.house,
          lordshipRole: lordship.role,
          relationship,
          correlationIdentityKeys: Object.freeze(sourceId
            ? [...(sourceEvidence.get(sourceId)?.correlationIdentityKeys ?? [])]
            : [])
        }));
      }
    }
  }
  return Object.freeze(result);
}

function validInput(value: unknown): value is CareerNatalAnalysis {
  return isRecord(value) &&
    isRecord(value.structural) &&
    Array.isArray(value.structural.evidence) &&
    Array.isArray(value.condition) &&
    Array.isArray(value.lordRelationships) &&
    Array.isArray(value.evidence);
}

function getEvidenceOccurrence(
  evidence: unknown,
  correlationByOccurrence: ReadonlyMap<string, readonly string[]>
): CareerNatalFoundationEvidenceOccurrence | undefined {
  if (!isStructuralEvidence(evidence)) return undefined;
  const structuralEvidence = evidence as CareerNatalAnalysis['structural']['evidence'][number];
  return Object.freeze({
    occurrenceId: structuralEvidence.id,
    direction: structuralEvidence.direction,
    role: structuralEvidence.role,
    weight: structuralEvidence.weight,
    statement: structuralEvidence.statement,
    correlationIdentityKeys: Object.freeze([...(correlationByOccurrence.get(structuralEvidence.id) ?? [])])
  });
}

/**
 * Normalizes already-produced D1 Career facts. It does not infer new evidence,
 * evaluate new astrological rules, or decide C11 outcomes.
 */
export function normalizeCareerNatalFoundation(input: unknown): CareerNatalFoundation {
  if (!validInput(input)) return invalidFoundation(DIAGNOSTIC.MALFORMED_INPUT);

  const diagnostics: string[] = [];
  const structuralEvidenceById = new Map<string, CareerNatalAnalysis['structural']['evidence'][number]>();
  const evidenceOccurrences: CareerNatalFoundationEvidenceOccurrence[] = [];
  for (const item of input.structural.evidence) {
    if (!isStructuralEvidence(item)) {
      diagnostics.push(DIAGNOSTIC.INVALID_STRUCTURAL_EVIDENCE);
      continue;
    }
    const evidence = item as CareerNatalAnalysis['structural']['evidence'][number];
    if (structuralEvidenceById.has(evidence.id)) {
      diagnostics.push(DIAGNOSTIC.DUPLICATE_STRUCTURAL_EVIDENCE);
      continue;
    }
    structuralEvidenceById.set(evidence.id, evidence);
  }

  const correlationByOccurrence = new Map<string, string[]>();
  const correlationGroupsByIdentity = new Map<string, {
    readonly occurrences: {
      readonly occurrenceId: string;
      readonly sourceOccurrenceIds: readonly string[];
      readonly layer: string;
      readonly direction: string;
      readonly weight: number;
      readonly statement: string;
    }[];
  }>();
  for (const item of input.evidence) {
    if (!isRecord(item) || !nonEmptyString(item.identityKey) || !nonEmptyString(item.evidenceId) || !Array.isArray(item.sourceIds) ||
        !item.sourceIds.every(nonEmptyString) || new Set(item.sourceIds).size !== item.sourceIds.length ||
        typeof item.layer !== 'string' || !EVIDENCE_LAYERS.has(item.layer) ||
        typeof item.direction !== 'string' || !STRUCTURAL_DIRECTIONS.has(item.direction) ||
        typeof item.weight !== 'number' || !Number.isFinite(item.weight) ||
        typeof item.statement !== 'string') {
      diagnostics.push(DIAGNOSTIC.INVALID_WEIGHTED_EVIDENCE);
      continue;
    }
    for (const id of item.sourceIds) {
      if (structuralEvidenceById.has(id)) {
        const identities = correlationByOccurrence.get(id) ?? [];
        if (!identities.includes(item.identityKey)) identities.push(item.identityKey);
        correlationByOccurrence.set(id, identities);
      }
    }
    const group = correlationGroupsByIdentity.get(item.identityKey) ?? { occurrences: [] };
    group.occurrences.push(Object.freeze({
      occurrenceId: item.evidenceId,
      sourceOccurrenceIds: Object.freeze([...item.sourceIds]),
      layer: item.layer,
      direction: item.direction,
      weight: item.weight,
      statement: item.statement
    }));
    correlationGroupsByIdentity.set(item.identityKey, group);
  }
  const evidenceCorrelationGroups = Object.freeze([...correlationGroupsByIdentity.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([identityKey, group]) => Object.freeze({
      identityKey,
      occurrences: Object.freeze([...group.occurrences])
    })));

  for (const evidence of structuralEvidenceById.values()) {
    const occurrence = getEvidenceOccurrence(evidence, correlationByOccurrence);
    if (occurrence) evidenceOccurrences.push(occurrence);
  }

  const conditions: CareerPlanetaryConditionResult[] = [];
  const conditionPlanets = new Set<Planet>();
  for (const item of input.condition) {
    if (!isConditionResult(item)) {
      diagnostics.push(DIAGNOSTIC.INVALID_CONDITION);
      continue;
    }
    if (conditionPlanets.has(item.planet)) {
      diagnostics.push(DIAGNOSTIC.DUPLICATE_CONDITION_PLANET);
      continue;
    }
    conditionPlanets.add(item.planet);
    conditions.push(item);
  }

  const relationships: CareerLordRelationshipSemantic[] = [];
  for (const item of input.lordRelationships) {
    if (!isRelationship(item)) {
      diagnostics.push(DIAGNOSTIC.INVALID_RELATIONSHIP);
      continue;
    }
    relationships.push(item);
  }

  const baseOccurrences = new Map(
    evidenceOccurrences.map(item => [item.occurrenceId, item] as const)
  );
  const relationshipOccurrences = makeRelationshipOccurrences(
    relationships,
    baseOccurrences,
    structuralEvidenceById,
    diagnostics
  );
  const planets = new Set<Planet>([
    ...conditions.map(item => item.planet),
    ...relationshipOccurrences.map(item => item.planet),
    ...evidenceOccurrences.flatMap(item => {
      const source = structuralEvidenceById.get(item.occurrenceId);
      const relationship = source?.relationship;
      return relationship
        ? [relationship.lordA, relationship.lordB].filter((planet): planet is Planet => planet !== undefined)
        : [];
    })
  ]);

  const normalizedPlanets: CareerNatalFoundationPlanet[] = [];
  for (const planet of [...planets].sort((a, b) => String(a).localeCompare(String(b)))) {
    const condition = conditions.find(item => item.planet === planet);
    const conditionRecords = condition
      ? conditionAssessments(condition, correlationByOccurrence, diagnostics)
      : Object.freeze(CAREER_NATAL_FOUNDATION_DIMENSIONS.map(dimension => makeAssessment(
          dimension,
          undefined,
          'UNAVAILABLE',
          'NOT_ASSESSED',
          CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS.includes(
            dimension as typeof CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS[number]
          ),
          { producer: dimension === 'relationships' ? 'C7' : 'C6', path: `CareerNatalAnalysis.${dimension}`, planet },
          [],
          [],
          [],
          'NOT_ASSESSED'
        )));
    const modifiers: readonly CareerNatalModifierReconciliation[] = condition
      ? conditionRecords.map(assessment => {
          const relevant = condition.relevance !== 'NEUTRAL';
          const eligible = !relevant
            ? 'INELIGIBLE' as const
            : assessment.state === 'INVALID'
              ? 'INVALID' as const
              : assessment.state === 'UNKNOWN' || assessment.state === 'NOT_ASSESSED'
                ? 'NOT_ASSESSED' as const
                : assessment.detected === 'DETECTED' &&
                    (assessment.effect === 'SUPPORT' || assessment.effect === 'CHALLENGE')
                  ? 'ELIGIBLE' as const
                  : 'INELIGIBLE' as const;
          return Object.freeze({
            scope: 'D1' as const,
            dimension: assessment.dimension,
            detected: assessment.detected,
            relevant: relevant ? 'RELEVANT' as const : 'UNRELATED' as const,
            eligible,
            applied: assessment.state === 'INVALID' ? 'INVALID' as const : 'NOT_ASSESSED' as const,
            sourceReference: assessment.sourceReference,
            sourceOccurrenceIds: assessment.sourceOccurrenceIds,
            correlationIdentityKeys: assessment.correlationIdentityKeys,
            diagnosticCodes: Object.freeze([
              ...assessment.diagnosticCodes,
              ...(relevant && eligible === 'ELIGIBLE'
                ? ['C6_CONDITION_APPLICATION_NOT_LINKED_TO_C11']
                : [])
            ])
          });
        })
      : Object.freeze([]);
    const relevantRelationships = relationshipOccurrences.filter(item => item.planet === planet);
    const relationAssessments = relevantRelationships.map(item => makeAssessment(
      'relationships',
      item.relationship.effect,
      item.relationship.effect === 'SUPPORT' || item.relationship.effect === 'CHALLENGE'
        ? item.relationship.effect
        : item.relationship.effect === 'NEUTRAL' ? 'NEUTRAL' : 'MIXED',
      'DETECTED',
      false,
      {
        producer: 'C7',
        path: 'CareerNatalAnalysis.lordRelationships[]',
        planet,
        ...(item.sourceOccurrenceId ? { occurrenceId: item.sourceOccurrenceId } : {})
      },
      item.sourceOccurrenceId ? [item.sourceOccurrenceId] : [],
      item.correlationIdentityKeys,
      item.sourceOccurrenceId ? [] : [DIAGNOSTIC.MISSING_RELATIONSHIP_SOURCE],
      item.sourceOccurrenceId ? undefined : 'INVALID'
    ));
    const assessments = Object.freeze([
      ...conditionRecords.filter(item => item.dimension !== 'relationships'),
      ...(relationAssessments.length > 0
        ? relationAssessments
        : [makeAssessment(
            'relationships', undefined, 'UNAVAILABLE', 'NOT_ASSESSED', false,
            { producer: 'C7', path: 'CareerNatalAnalysis.lordRelationships[]', planet },
            [], [], [], 'NOT_ASSESSED'
          )])
    ]);
    const groupEvidence = evidenceOccurrences.filter(item => {
      const source = structuralEvidenceById.get(item.occurrenceId);
      return source?.relationship.lordA === planet || source?.relationship.lordB === planet;
    });
    normalizedPlanets.push(Object.freeze({
      scope: 'D1',
      planet,
      relevance: condition?.relevance ?? 'UNKNOWN',
      assessments,
      modifiers,
      relationships: Object.freeze(relevantRelationships),
      evidenceOccurrences: Object.freeze(groupEvidence)
    }));
  }

  const applicablePlanets = normalizedPlanets.filter(planet => planet.relevance !== 'NEUTRAL' && planet.relevance !== 'UNKNOWN');
  const requiredAssessmentCount = applicablePlanets.length * CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS.length;
  const requiredAssessments = applicablePlanets.flatMap(planet =>
    planet.assessments.filter(assessment =>
      CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS.includes(
        assessment.dimension as typeof CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS[number]
      )
    )
  );
  const assessedDimensionCount = requiredAssessments.filter(assessment =>
    assessment.state === 'ASSESSED_POSITIVE' ||
    assessment.state === 'ASSESSED_NEGATIVE' ||
    assessment.state === 'ASSESSED_NEUTRAL'
  ).length;
  const hasInvalidRequired = requiredAssessments.some(assessment => assessment.state === 'INVALID');
  const coverageStatus = hasInvalidRequired
    ? 'INVALID' as const
    : requiredAssessmentCount === 0
      ? 'UNAVAILABLE' as const
      : assessedDimensionCount === requiredAssessmentCount
        ? 'FULL' as const
        : assessedDimensionCount === 0 ? 'UNAVAILABLE' as const : 'PARTIAL' as const;

  const uniqueDiagnostics = [...new Set(diagnostics)];
  return Object.freeze({
    scope: 'D1',
    status: uniqueDiagnostics.length > 0 ? 'INVALID' : 'VALID',
    coverage: Object.freeze({
      status: coverageStatus,
      requiredDimensions: CAREER_NATAL_FOUNDATION_REQUIRED_DIMENSIONS,
      applicablePlanetCount: applicablePlanets.length,
      assessedDimensionCount,
      requiredAssessmentCount
    }),
    planets: Object.freeze(normalizedPlanets),
    evidenceOccurrences: Object.freeze(evidenceOccurrences),
    evidenceCorrelationGroups,
    diagnostics: Object.freeze(uniqueDiagnostics)
  });
}
