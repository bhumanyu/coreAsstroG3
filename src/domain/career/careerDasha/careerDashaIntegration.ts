import { isConsumableCareerExpression } from '../careerExpression/careerExpressionSourceIntegrity';
import type {
  Horoscope
} from '../../../types';

import type {
  CareerNatalAnalysis
} from '../careerNatalAnalysis';

import {
  parseEvidenceIdentityKey
} from '../../careerWealth/provenance';

import type {
  CareerExpressionAnalysis,
  CareerExpression
} from '../careerExpression';
import type {
  CareerExpressionCanonicalResult
} from '../careerExpression/careerExpressionTypes';
import {
  adaptMechanismExpressionToLegacy
} from '../careerExpression/mechanismExpressionToLegacyAdapter';
import type {
  CareerMechanismCandidate
} from '../careerMechanism/careerMechanismTypes';

import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaCanonicalEvidence,
  CareerDashaCanonicalPeriod,
  CareerDashaCanonicalEffect,
  CareerDashaCanonicalLevel,
  CareerDashaCanonicalRole,
  CareerDashaCanonicalProvenance,
  CareerDashaCanonicalEvidenceDiagnosticCode,
  CareerDashaEvidencePeriodIdentityScope
} from './careerDashaCanonicalTypes';
import { assessCareerDashaPeriod } from './careerDashaPeriodAssessment';
import { resolveCareerDashaSemanticStatus } from './careerDashaSemanticStatus';
import type { CareerDashaPeriodAssessment } from './careerDashaPeriodAssessment';

import type {
  CareerDashaActivationContext,
  CareerDashaPlanetContext,
  CareerDashaExpressionAnalysisStatus,
  CareerDashaTiming,
  CareerDashaActivation,
  CareerDashaActivationHierarchy,
  CareerDashaActivationDiagnosticCode,
  CareerDashaExpressionDiagnosticTrace,
  CareerDashaEvidenceRole,
  CareerDashaExpressionInputChannel,
  CareerDashaExpressionQualificationProvenance
} from './careerDashaActivationTypes';

import type {
  CareerPlanetRelevance,
  CareerPlanetRole,
  CareerPlanetaryRelevance
} from '../careerPlanetaryRelevance';

import type {
  CareerPlanetaryConditionResult
} from '../careerPlanetaryCondition';

import type {
  ReasoningDirection,
  DomainStrength
} from '../../reasoning/reasoningTypes';

import {
  Planet
} from '../../../types';

import {
  DashaSystem
} from '../../../types';

import {
  resolveCareerDashaActivation
} from './careerDashaActivation';

import {
  resolveCareerDashaPeriodReason
} from './careerDashaPeriodStatement';

import type {
  CareerDashaActivationDiagnosticTrace
} from './careerDashaActivationTypes';

import {
  extractPlanetFromParticipantId
} from '../careerParticipantRoles/participantRoleUtils';

import type {
  SelectedPeriodActivationContext
} from '../../../core/analysis';
import {
  validateSelectedPeriodContext
} from '../../../core/analysis';
import { assessDashaLordRelationship } from '../../reasoning/dashaRelationshipAssessment';
import { buildCareerPlanetaryRelevanceContext } from '../careerPlanetaryRelevanceIntegration';
import { convergeCareerDashaEvidence } from './careerDashaLinkage';
import type { CareerLinkageC5FamilyAvailability } from './careerDashaLinkageTypes';
import {
  asCanonicalDashaPeriodId,
  parseDashaPeriodId
} from '../../../engine/dasha/dashaPeriodIdentity';
import type { CanonicalDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';
import { validateDashaReportPeriodIdentity } from '../../../engine/dashaInterpretation/dashaReportIdentity';
import type { DashaReportIdentityValidation } from '../../../engine/dashaInterpretation/dashaReportIdentity';

/**
 * P2-08B SPEC REQUIREMENT #4: Vimshottari Consumption Verification
 *
 * This module must consume active MD/AD/PD from engine/dasha/vimshottari.ts getActiveDasha() output
 * (planet + start + end verbatim).
 *
 * Current implementation:
 * - getCurrentDasha() extracts from horoscope.dashaInterpretation.current or .activePeriods
 * - Timing extraction preserves planet/start/end verbatim from the source
 *
 * SOURCE VERIFICATION:
 * - horoscope.dashaInterpretation is populated by engine/astroEngine.ts via analyzeActiveDasha()
 * - analyzeActiveDasha() calls getActiveDasha() from engine/dasha/vimshottari.ts (line 1048)
 * - The active MD/AD/PD timing (planet + start + end) is preserved verbatim from the Vimshottari engine
 * - No hand-constructed timings are accepted on the production path
 */

/**
 * Input interface for C9 Dasha activation integration.
 * Consumes the natal analysis aggregate and expression analysis.
 */
export interface CareerDashaIntegrationInput {
  readonly horoscope: Horoscope;
  readonly natal: CareerNatalAnalysis;
  readonly expression?: CareerExpressionAnalysis;
  /**
   * Optional canonical C8 consumer input. Production wiring awaits the PR-2
   * canonical builder; do not pass or cast mechanismExpressionResult here,
   * because it is a legacy CareerExpressionAnalysisResult.
   */
  readonly canonicalExpression?: CareerExpressionCanonicalResult;
  /**
   * Required with canonicalExpression to resolve each expression's
   * sourceMechanismIds to participantIds and planet contexts.
   */
  readonly mechanismCandidates?: readonly CareerMechanismCandidate[];
  /**
   * Optional canonical dasha interpretation from temporalState.
   * When provided, this takes precedence over horoscope.dashaInterpretation
   * to ensure C9 consumes the same canonical dasha source as C11.
   * This fixes the provenance split where C11 cites temporalState dasha
   * while the mapper consumes stale embedded horoscope dasha.
   */
  readonly dashaInterpretation?: Horoscope['dashaInterpretation'];
}

/**
 * Per P2-11C Gate 3: Mechanism-aware input for C9 Dasha activation.
 *
 * Optional mechanism-aware input carrying:
 * - mechanismId: The mechanism identity (optional, for traceability)
 * - participantIds: Participant IDs for planet association resolution
 * - sourceEvidenceIds: Source evidence IDs for provenance
 * - ruleIds: Rule IDs for provenance
 *
 * When present, resolve planet associations from explicit participant identities
 * via extractPlanetFromParticipantId (returning real Planet enum, not from expression.evidence[].planets).
 *
 * When absent, the legacy planet-derived path may run only with an explicit limitation diagnostic.
 */
export interface CareerDashaMechanismAwareInput {
  readonly mechanismId?: string;
  readonly participantIds: readonly string[];
  readonly sourceEvidenceIds: readonly string[];
  readonly ruleIds: readonly string[];
}

/**
 * Extended input interface for C9 Dasha activation integration (P2-11C Gate 3).
 *
 * Adds optional mechanismAwareInput to CareerDashaIntegrationInput.
 * Adds optional dashaInterpretation for provenance fix (Gate D).
 */
export interface CareerDashaIntegrationInputExtended extends CareerDashaIntegrationInput {
  readonly mechanismAwareInput?: CareerDashaMechanismAwareInput;
}

/**
 * Canonical planet order for Career Dasha processing.
 * Matches the 9-planet Vedic system: Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu.
 */
export const CAREER_DASHA_PLANET_ORDER: readonly Planet[] = Object.freeze([
  Planet.SUN,
  Planet.MOON,
  Planet.MARS,
  Planet.MERCURY,
  Planet.JUPITER,
  Planet.VENUS,
  Planet.SATURN,
  Planet.RAHU,
  Planet.KETU
] as const);

const CAREER_DASHA_PLANET_BY_PARTICIPANT_ID = new Map<string, Planet>(
  CAREER_DASHA_PLANET_ORDER.map(planet => [`PLANET:${planet}`, planet])
);

function resolvePlanetsForMechanismIds(
  mechanismIds: readonly string[],
  mechanismsById: ReadonlyMap<string, CareerMechanismCandidate>
): {
  readonly planets: readonly Planet[];
  readonly traceEntries: readonly string[];
  readonly hasUnknownMechanism: boolean;
} {
  const planets = new Set<Planet>();
  const traceEntries: string[] = [];
  let hasUnknownMechanism = false;
  for (const mechanismId of mechanismIds) {
    const mechanism = mechanismsById.get(mechanismId);
    if (!mechanism) {
      hasUnknownMechanism = true;
      traceEntries.push(
        `Unknown mechanism candidate "${mechanismId}"; mechanism attribution skipped.`
      );
      continue;
    }
    let contributedPlanet = false;
    for (const participantId of mechanism.provenance.participantIds) {
      const planet = CAREER_DASHA_PLANET_BY_PARTICIPANT_ID.get(participantId);
      if (planet) {
        planets.add(planet);
        contributedPlanet = true;
      } else {
        traceEntries.push(
          `Participant "${participantId}" on mechanism candidate "${mechanismId}" does not resolve to a planet; attribution skipped.`
        );
      }
    }
    if (!contributedPlanet) {
      traceEntries.push(
        `Mechanism candidate "${mechanismId}" has no planetary participants.`
      );
    }
  }
  return Object.freeze({
    planets: Object.freeze(CAREER_DASHA_PLANET_ORDER.filter(planet => planets.has(planet))),
    traceEntries: Object.freeze(traceEntries),
    hasUnknownMechanism
  });
}

function projectMechanismCandidatesForDashaAdaptation(
  mechanismCandidates: readonly CareerMechanismCandidate[],
  traceEntries: string[]
): readonly CareerMechanismCandidate[] {
  return Object.freeze(mechanismCandidates.map(candidate => {
    const planetaryParticipants = candidate.provenance.participantIds.filter(participantId => {
      if (CAREER_DASHA_PLANET_BY_PARTICIPANT_ID.has(participantId)) {
        return true;
      }
      traceEntries.push(
        `Dasha adaptation excluded non-planet participant "${participantId}" from mechanism candidate "${candidate.candidateId}"; attribution validation retains original provenance.`
      );
      return false;
    });
    if (planetaryParticipants.length === candidate.provenance.participantIds.length) {
      return candidate;
    }
    return Object.freeze({
      ...candidate,
      provenance: Object.freeze({
        ...candidate.provenance,
        participantIds: Object.freeze(planetaryParticipants)
      })
    });
  }));
}

function buildExpressionQualificationStatusesByPlanet(
  canonicalExpression: CareerExpressionCanonicalResult | undefined,
  mechanismCandidates: readonly CareerMechanismCandidate[] | undefined,
  adaptedExpression: CareerExpressionAnalysis | undefined,
  traceEntries: string[]
): ReadonlyMap<Planet, readonly CareerDashaExpressionQualificationProvenance[]> {
  if (!canonicalExpression) {
    return new Map();
  }
  if (!mechanismCandidates) {
    throw new Error('mechanismCandidates are required with canonicalExpression.');
  }

  const mechanismsById = new Map(
    mechanismCandidates.map(candidate => [candidate.candidateId, candidate])
  );
  const statusesByPlanet = new Map<
    Planet,
    Map<string, CareerDashaExpressionQualificationProvenance>
  >();

  for (const expression of canonicalExpression.expressions) {
    if (typeof expression.expressionId !== 'string' || expression.expressionId.trim().length === 0) {
      traceEntries.push('Canonical expression is missing a non-empty expressionId; qualification attribution skipped.');
      continue;
    }
    const status = Object.freeze({
      expressionId: expression.expressionId,
      qualificationStatus: expression.qualificationStatus
    });
    const resolution = resolvePlanetsForMechanismIds(
      expression.sourceMechanismIds,
      mechanismsById
    );
    traceEntries.push(...resolution.traceEntries);
    const directlyAttributedPlanets = new Set(
      (adaptedExpression?.expressions ?? [])
        .filter(item => item.expressionId === expression.expressionId)
        .flatMap(item => item.evidence.flatMap(evidence => evidence.planets))
    );
    if (!resolution.hasUnknownMechanism &&
      (resolution.planets.length > 0 || directlyAttributedPlanets.size > 0) &&
      (resolution.planets.length !== directlyAttributedPlanets.size ||
        resolution.planets.some(planet => !directlyAttributedPlanets.has(planet)))) {
      traceEntries.push(
        `Canonical mechanism attribution and adapted-expression attribution disagree for expression "${expression.expressionId}" (canonical: ${resolution.planets.join(', ') || 'none'}; adapted: ${Array.from(directlyAttributedPlanets).join(', ') || 'none'}).`
      );
    }
    if (resolution.hasUnknownMechanism) {
      traceEntries.push(
        `Expression "${expression.expressionId}" has partial mechanism attribution because one or more source mechanism references could not be resolved.`
      );
    }
    const attributedPlanets = resolution.hasUnknownMechanism
      ? [...resolution.planets, ...directlyAttributedPlanets]
      : resolution.planets;
    for (const planet of new Set(attributedPlanets)) {
      const statuses = statusesByPlanet.get(planet) ?? new Map();
      statuses.set(expression.expressionId, status);
      statusesByPlanet.set(planet, statuses);
    }
  }

  return new Map(Array.from(statusesByPlanet, ([planet, statuses]) => [
    planet,
    Object.freeze(Array.from(statuses.values()).sort((left, right) =>
      left.expressionId.localeCompare(right.expressionId)
    ))
  ]));
}

/**
 * Gets the current Dasha period from the horoscope or canonical dashaInterpretation.
 * Falls back to activePeriods if current is not available.
 *
 * SPEC NOTE (P2-08B requirement #4):
 * The active MD/AD/PD comes from engine/dasha/vimshottari.ts getActiveDasha() output
 * (planet + start + end verbatim). This function consumes dashaInterpretation.current
 * which is populated by engine/astroEngine.ts via analyzeActiveDasha() calling getActiveDasha().
 * Timing is preserved verbatim from the canonical Vimshottari engine.
 *
 * PROVENANCE FIX (Gate D):
 * When canonicalDashaInterpretation is provided (from temporalState), it takes precedence
 * over horoscope.dashaInterpretation to ensure C9 consumes the same canonical dasha source
 * as C11. This fixes the provenance split where C11 cites temporalState dasha while the
 * mapper consumes stale embedded horoscope dasha.
 */
function getCurrentDasha(
  horoscope: Horoscope,
  canonicalDashaInterpretation?: Horoscope['dashaInterpretation']
) {
  // Prefer canonical dashaInterpretation from temporalState if provided
  const source = canonicalDashaInterpretation ?? horoscope.dashaInterpretation;
  return source?.current ?? source?.activePeriods;
}

/**
 * Builds planet contexts from natal analysis and expression analysis.
 * 
 * This function:
 * - Builds relevanceByPlanet and conditionByPlanet maps from natal.relevance / natal.condition
 * - Builds an expressions-by-planet map derived from expression.expressions[].evidence[].planets
 * - Iterates CAREER_DASHA_PLANET_ORDER
 * - Skips planets with no C5 relevance and no C6 condition data, unless the
 *   planet appears in the MD/AD/PD timing (missing evidence is not negative
 *   evidence, but timing planets always get an assessed context)
 * - Builds NEUTRAL-relevance contexts (empty roles/relatedHouses) for planets
 *   that have condition data or timing presence but no career relevance, so
 *   C6 dignity/condition still flows through to activation
 * - Preserves unavailable/insufficient C6 conditions without coercing them to direction.
 * - Sorts relatedHouses numerically and relatedPlanets by canonical order
 * - Freezes each context
 */
function isAfflictionAssessed(
  condition: CareerPlanetaryConditionResult | undefined
): boolean {
  return condition
    ? condition.afflictionAssessed ?? condition.affliction !== 'UNAVAILABLE'
    : false;
}

function getConditionAssessment(
  condition: CareerPlanetaryConditionResult | undefined,
  afflictionAssessed: boolean
): NonNullable<CareerDashaPlanetContext['conditionAssessment']> {
  if (!condition) {
    return 'UNAVAILABLE';
  }
  if (
    condition.condition === 'UNAVAILABLE' ||
    condition.condition === 'INSUFFICIENT_DATA'
  ) {
    return condition.assessment ?? 'UNAVAILABLE';
  }
  return condition.assessment ?? (afflictionAssessed ? 'FULL' : 'PARTIAL');
}

function buildExpressionDiagnosticTrace(
  expression: CareerExpressionAnalysis | undefined,
  analysisStatus: CareerDashaExpressionAnalysisStatus,
  source: CareerDashaExpressionDiagnosticTrace['source'],
  traceEntries: readonly string[] = [],
  inputComposition: readonly CareerDashaExpressionInputChannel[] = []
): CareerDashaExpressionDiagnosticTrace {
  const planetCounts = new Map<Planet, number>();
  let evidenceCount = 0;
  let evidenceWithPlanetAttributions = 0;

  for (const item of expression?.expressions ?? []) {
    for (const evidence of item.evidence) {
      evidenceCount += 1;
      if (evidence.planets.length > 0) {
        evidenceWithPlanetAttributions += 1;
      }
      for (const planet of evidence.planets) {
        planetCounts.set(planet, (planetCounts.get(planet) ?? 0) + 1);
      }
    }
  }

  return Object.freeze({
    source,
    ...(inputComposition.length > 1
      ? { inputComposition: Object.freeze([...inputComposition]) }
      : {}),
    analysisStatus,
    expressionCount: expression?.expressions.length ?? 0,
    evidenceCount,
    evidenceWithPlanetAttributions,
    ...(traceEntries.length > 0
      ? { traceEntries: Object.freeze(Array.from(new Set(traceEntries))) }
      : {}),
    planetAttributionCounts: Object.freeze(
      CAREER_DASHA_PLANET_ORDER
        .filter(planet => planetCounts.has(planet))
        .map(planet => Object.freeze({
          planet,
          count: planetCounts.get(planet) ?? 0
        }))
    )
  });
}

function mergeCareerExpressionAnalyses(
  canonical: CareerExpressionAnalysis | undefined,
  legacy: CareerExpressionAnalysis | undefined
): CareerExpressionAnalysis | undefined {
  if (!canonical) return legacy;
  if (!legacy) return canonical;

  const statuses = [canonical.analysisStatus, legacy.analysisStatus]
    .filter((status): status is NonNullable<CareerExpressionAnalysis['analysisStatus']> =>
      status !== undefined
    );
  const analysisStatus = statuses.includes('FAILED')
    ? 'FAILED'
    : statuses.includes('PARTIAL')
      ? 'PARTIAL'
      : statuses.includes('EXECUTED')
        ? 'EXECUTED'
        : statuses.includes('UNAVAILABLE')
          ? 'UNAVAILABLE'
          : undefined;
  const primaryExpression = canonical.primaryExpression ?? legacy.primaryExpression;
  const expressionsById = new Map<string, CareerExpression>();
  const expressions: CareerExpression[] = [];
  for (const expression of canonical.expressions) {
    const expressionId = expression.expressionId;
    if (expressionId === undefined) {
      expressions.push(expression);
    } else if (!expressionsById.has(expressionId)) {
      expressionsById.set(expressionId, expression);
      expressions.push(expression);
    }
  }
  for (const expression of legacy.expressions) {
    const expressionId = expression.expressionId;
    if (expressionId === undefined) {
      expressions.push(expression);
    } else if (!expressionsById.has(expressionId)) {
      expressionsById.set(expressionId, expression);
      expressions.push(expression);
    }
  }

  return Object.freeze({
    expressions: Object.freeze(expressions),
    ...(primaryExpression ? { primaryExpression } : {}),
    statement: [canonical.statement, legacy.statement].filter(Boolean).join(' '),
    ...(analysisStatus ? { analysisStatus } : {})
  });
}

function buildPlanetContexts(
  natal: CareerNatalAnalysis,
  expression: CareerExpressionAnalysis | undefined,
  expressionAnalysisStatus: CareerDashaExpressionAnalysisStatus,
  mechanismCandidates?: readonly CareerMechanismCandidate[],
  expressionQualificationStatusesByPlanet:
    ReadonlyMap<Planet, readonly CareerDashaExpressionQualificationProvenance[]> = new Map(),
  traceEntries: string[] = [],
  timingPlanets: ReadonlySet<Planet> = new Set()
): readonly CareerDashaPlanetContext[] {
  // Build relevance and condition maps
  const relevanceByPlanet = new Map<Planet, CareerPlanetaryRelevance>();
  for (const relevance of natal.relevance) {
    relevanceByPlanet.set(relevance.planet, relevance);
  }

  const conditionByPlanet = new Map<Planet, CareerPlanetaryConditionResult>();
  for (const condition of natal.condition) {
    conditionByPlanet.set(condition.planet, condition);
  }

  // Build expressions-by-planet map with semantic deduplication
  // Use Map<Planet, Map<string, CareerExpression>> keyed by expressionId when
  // defined, otherwise `${mode}:${direction}`, so distinct canonical
  // expressions sharing mode+direction are not collapsed while legacy
  // expressions keep mode+direction deduplication.
  const expressionsByPlanet = new Map<Planet, Map<string, CareerExpression>>();
  const mechanismsById = new Map(
    (mechanismCandidates ?? []).map(candidate => [candidate.candidateId, candidate])
  );
  for (const expr of expression?.expressions ?? []) {
    const expressionPlanets = new Set<Planet>();
    for (const evidence of expr.evidence) {
      for (const planet of evidence.planets) {
        expressionPlanets.add(planet);
      }
    }
    if (mechanismCandidates && (expr.sourceMechanismCandidateIds?.length ?? 0) > 0) {
      const resolution = resolvePlanetsForMechanismIds(
        expr.sourceMechanismCandidateIds ?? [],
        mechanismsById
      );
      traceEntries.push(...resolution.traceEntries);
      if (!resolution.hasUnknownMechanism) {
        for (const planet of resolution.planets) {
          expressionPlanets.add(planet);
        }
      }
    }
    for (const planet of expressionPlanets) {
      const planetMap = expressionsByPlanet.get(planet) ?? new Map<string, CareerExpression>();
      const exprKey = expr.expressionId ?? `${expr.mode}:${expr.direction}`;
      if (!planetMap.has(exprKey)) {
        planetMap.set(exprKey, expr);
      }
      expressionsByPlanet.set(planet, planetMap);
    }
  }

  // Build planet contexts in canonical order
  const planetContexts: CareerDashaPlanetContext[] = [];

  for (const planet of CAREER_DASHA_PLANET_ORDER) {
    const relevance = relevanceByPlanet.get(planet);
    const condition = conditionByPlanet.get(planet);

    // Skip planets with no C5 relevance and no C6 condition data — missing
    // evidence is not negative evidence. A planet is still contextualized
    // when C6 condition data exists (dignity/combustion/affliction must flow
    // through even without career relevance) or when it appears in the
    // MD/AD/PD timing, where an assessed-but-not-career-relevant context is
    // required instead of INSUFFICIENT_DATA.
    if (!relevance && !condition && !timingPlanets.has(planet)) {
      continue;
    }

    // Planets without C5 relevance are NEUTRAL with no roles/houses; their
    // C6 condition is preserved so dignity/condition still surface.
    const planetRelevance = relevance?.relevance ?? 'NEUTRAL';

    // Preserve C6 UNAVAILABLE — do NOT default to WEAK/MODERATE
    const planetCondition = condition?.condition ?? 'UNAVAILABLE';
    const afflictionAssessed = isAfflictionAssessed(condition);
    const conditionAssessment = getConditionAssessment(condition, afflictionAssessed);

    // Merge relatedPlanets from relevance and condition, deduped and sorted by canonical order
    const relevanceRelatedPlanets = relevance?.relatedPlanets ?? [];
    const conditionRelatedPlanets = condition?.relatedPlanets ?? [];
    const mergedRelatedPlanets = Array.from(new Set([...relevanceRelatedPlanets, ...conditionRelatedPlanets]));

    // Sort by canonical order
    const canonicalOrderMap = new Map<Planet, number>();
    CAREER_DASHA_PLANET_ORDER.forEach((p, index) => canonicalOrderMap.set(p, index));
    mergedRelatedPlanets.sort((a, b) => {
      const orderA = canonicalOrderMap.get(a) ?? 999;
      const orderB = canonicalOrderMap.get(b) ?? 999;
      return orderA - orderB;
    });

    // Sort relatedHouses numerically
    const sortedRelatedHouses = Array.from(relevance?.relatedHouses ?? []).sort((a, b) => a - b);

    // Get expressions for this planet (deduplicated)
    const planetExpressionsMap = expressionsByPlanet.get(planet);
    const planetExpressions = planetExpressionsMap
      ? Array.from(planetExpressionsMap.values())
      : [];

    // Build planet context
    const planetContext: CareerDashaPlanetContext = Object.freeze({
      planet,
      relevance: planetRelevance,
      roles: Object.freeze([...(relevance?.roles ?? [])]),
      condition: planetCondition,
      conditionAssessment,
      afflictionAssessed,
      ...(condition?.combustion !== undefined
        ? { combustion: condition.combustion }
        : {}),
      ...(condition?.combustionAssessment !== undefined
        ? { combustionAssessment: condition.combustionAssessment }
        : {}),
      expressionAnalysisStatus,
      expressions: Object.freeze(planetExpressions),
      ...(expressionQualificationStatusesByPlanet.get(planet) !== undefined
        ? {
            expressionQualificationStatuses:
              expressionQualificationStatusesByPlanet.get(planet)
          }
        : {}),
      relatedHouses: Object.freeze(sortedRelatedHouses),
      relatedPlanets: Object.freeze(mergedRelatedPlanets),
      ...(relevance?.careerHouseAspects !== undefined
        ? { careerHouseAspects: relevance.careerHouseAspects }
        : {}),
      ...(relevance?.careerAspectFeedAvailability !== undefined
        ? { careerAspectFeedAvailability: relevance.careerAspectFeedAvailability }
        : {}),
      relevanceEvidenceIds: Object.freeze(Array.from(new Set(
        (relevance?.evidenceOccurrences ?? [])
          .flatMap(item => item.occurrenceId ? [item.occurrenceId] : [])
      )).sort()),
      conditionEvidenceIds: Object.freeze(
        Array.from(new Set([
          ...(condition?.planetaryInfluenceTrace?.environmentalInfluence.beneficAspectSources ?? []),
          ...(condition?.planetaryInfluenceTrace?.environmentalInfluence.maleficAspectSources ?? []),
          ...(condition?.planetaryInfluenceTrace?.environmentalInfluence.mixedAspectSources ?? []),
          ...(condition?.planetaryInfluenceTrace?.environmentalInfluence.unassessedAspectSources ?? [])
        ].flatMap(item => item.occurrenceId ? [item.occurrenceId] : [])
        )).sort()
      )
    });

    planetContexts.push(planetContext);
  }

  return Object.freeze(planetContexts);
}

/**
 * Optional timing override for building Dasha activation context.
 * Used when a specific MD/AD/PD selection is provided instead of current timing.
 */
interface DashaTimingOverride {
  readonly mdTiming: CareerDashaTiming;
  readonly adTiming: CareerDashaTiming;
  readonly pdTiming: CareerDashaTiming;
}

/**
 * Builds the CareerDashaActivationContext from the integration input.
 *
 * This function:
 * - Returns undefined if no current Dasha is available (when no timing override)
 * - Builds context from natal.structural (direction/strength/primarySupport/primaryChallenge)
 * - Uses planet contexts built from natal and expression
 * - Extracts md/ad/pd timing from current.mahadasha/antardasha/pratyantardasha, or uses override if provided
 *
 * Per P2-11C Gate 3: When mechanismAwareInput is present, resolve planet associations
 * from explicit participant identities via extractPlanetFromParticipantId (returning real Planet enum).
 * When mechanismAwareInput is absent, the legacy planet-derived path runs with an explicit limitation diagnostic.
 *
 * C9 must consume natal.structural — it must NOT recompute houses/lords/relevance/condition/promise.
 *
 * @param input - The integration input containing horoscope, natal, expression, and optional mechanismAwareInput
 * @param timingOverride - Optional timing override for selected MD/AD/PD periods
 * @param reportIdentityValidation - Full-report identity verdict, validated before this call
 * @param dashaReportOverride - Already-resolved report for current-path analysis
 * @returns A frozen CareerDashaActivationContext, or undefined if no timing available
 */
function buildCareerDashaActivationContext(
  input: CareerDashaIntegrationInputExtended,
  timingOverride?: DashaTimingOverride,
  reportIdentityValidation?: DashaReportIdentityValidation,
  dashaReportOverride?: { readonly report: Horoscope['dashaInterpretation'] }
): CareerDashaActivationContext | undefined {
  const { horoscope, natal, mechanismAwareInput, dashaInterpretation } = input;
  if (input.canonicalExpression && !input.mechanismCandidates) {
    throw new Error('mechanismCandidates are required with canonicalExpression.');
  }
  const expressionTraceEntries: string[] = [];
  let canonicalExpressionAnalysis: CareerExpressionAnalysis | undefined;
  if (input.canonicalExpression && input.mechanismCandidates) {
    const adaptableMechanismCandidates = projectMechanismCandidatesForDashaAdaptation(
      input.mechanismCandidates,
      expressionTraceEntries
    );
    canonicalExpressionAnalysis = adaptMechanismExpressionToLegacy(
      input.canonicalExpression,
      adaptableMechanismCandidates
    );
    if (canonicalExpressionAnalysis.analysisStatus === 'FAILED') {
      throw new Error('canonicalExpression could not be adapted for C9 activation.');
    }
  }
  // Canonical expressions take precedence in ordering and primary selection;
  // legacy expressions are appended so supplying both never silently drops data.
  const diagnosticExpression = mergeCareerExpressionAnalyses(
    canonicalExpressionAnalysis,
    input.expression
  );
  const expressionQualificationStatusesByPlanet =
    buildExpressionQualificationStatusesByPlanet(
      input.canonicalExpression,
      input.mechanismCandidates,
      diagnosticExpression,
      expressionTraceEntries
    );
  // Attribution statuses remain diagnostic (including UNRESOLVED), but an
  // explicitly non-consumable canonical identity cannot re-enter activation
  // through either the canonical adapter or appended legacy channel.
  const blockedExpressionIds = new Set((input.canonicalExpression?.expressions ?? [])
    .filter(item => !isConsumableCareerExpression(item)).map(item => item.expressionId));
  const activeExpressions = diagnosticExpression?.expressions.filter(item =>
    item.expressionId === undefined || !blockedExpressionIds.has(item.expressionId));
  const expression = diagnosticExpression && activeExpressions &&
    activeExpressions.length !== diagnosticExpression.expressions.length
    ? Object.freeze({
        ...diagnosticExpression, expressions: Object.freeze(activeExpressions),
        primaryExpression: activeExpressions[0], analysisStatus: 'PARTIAL' as const
      })
    : diagnosticExpression;

  // Use timing override if provided, otherwise extract from current Dasha
  let mdTiming: CareerDashaTiming;
  let adTiming: CareerDashaTiming;
  let pdTiming: CareerDashaTiming;

  if (timingOverride) {
    mdTiming = timingOverride.mdTiming;
    adTiming = timingOverride.adTiming;
    pdTiming = timingOverride.pdTiming;
  } else {
    const dashaReport = dashaReportOverride
      ? dashaReportOverride.report
      : dashaInterpretation ?? horoscope.dashaInterpretation;
    const currentDasha = getCurrentDasha(horoscope, dashaReport);
    if (!currentDasha) {
      return undefined;
    }

    const identityValidation = reportIdentityValidation ??
      validateDashaReportPeriodIdentity(dashaReport);
    const mdPeriodId = asCanonicalDashaPeriodIdForNode(
      currentDasha.mahadasha.periodId,
      'MAHADASHA',
      currentDasha.mahadasha
    );
    const adPeriodId = asCanonicalDashaPeriodIdForNode(
      currentDasha.antardasha.periodId,
      'ANTARDASHA',
      currentDasha.antardasha
    );
    const pdNode = currentDasha.pratyantardasha;
    const pdPeriodId = asCanonicalDashaPeriodIdForNode(
      pdNode?.periodId,
      'PRATYANTARDASHA',
      pdNode
    );
    const adParentPeriodId = asCanonicalDashaPeriodId(currentDasha.antardasha.parentPeriodId);
    const pdParentPeriodId = asCanonicalDashaPeriodId(pdNode?.parentPeriodId);
    const hasMahadashaParent = Object.prototype.hasOwnProperty.call(
      currentDasha.mahadasha,
      'parentPeriodId'
    );
    const declaredPartialWithoutPd = dashaReport?.periodIdentityScope === 'PARTIAL' && !pdNode;
    const canonicalIdentity = identityValidation.state === 'CANONICAL' &&
      identityValidation.reportCompleteness === 'COMPLETE' &&
      !hasMahadashaParent &&
      mdPeriodId !== undefined &&
      adPeriodId !== undefined &&
      adParentPeriodId === mdPeriodId &&
      (pdNode
        ? pdPeriodId !== undefined && pdParentPeriodId === adPeriodId
        : declaredPartialWithoutPd)
      ? {
          mdPeriodId,
          adPeriodId,
          adParentPeriodId,
          ...(pdPeriodId !== undefined && pdParentPeriodId !== undefined
            ? { pdPeriodId, pdParentPeriodId }
            : {})
        }
      : undefined;

    // Extract timing from current Dasha
    // Preserve identity and planet + start + end verbatim from upstream source.
    // These should come from engine/dasha/vimshottari.ts getActiveDasha() output.
    // A declared-partial, complete report may omit PD; a full report missing PD
    // fails validation/completeness and must not carry even its MD/AD identities.
    mdTiming = Object.freeze({
      ...(canonicalIdentity ? { periodId: canonicalIdentity.mdPeriodId } : {}),
      planet: currentDasha.mahadasha?.planet,
      start: currentDasha.mahadasha?.start,
      end: currentDasha.mahadasha?.end
    });

    adTiming = Object.freeze({
      ...(canonicalIdentity
        ? {
            periodId: canonicalIdentity.adPeriodId,
            parentPeriodId: canonicalIdentity.adParentPeriodId
          }
        : {}),
      planet: currentDasha.antardasha?.planet,
      start: currentDasha.antardasha?.start,
      end: currentDasha.antardasha?.end
    });

    pdTiming = Object.freeze({
      ...(canonicalIdentity?.pdPeriodId !== undefined &&
          canonicalIdentity.pdParentPeriodId !== undefined
        ? {
            periodId: canonicalIdentity.pdPeriodId,
            parentPeriodId: canonicalIdentity.pdParentPeriodId
          }
        : {}),
      planet: pdNode?.planet,
      start: pdNode?.start,
      end: pdNode?.end
    });
  }

  // Planets appearing in the MD/AD/PD timing always receive a planet context
  // so an assessed-but-not-career-relevant planet resolves DOES_NOT_ACTIVATE
  // instead of INSUFFICIENT_DATA.
  const timingPlanets = new Set<Planet>(
    [mdTiming.planet, adTiming.planet, pdTiming.planet]
      .filter((planet): planet is Planet => planet !== undefined)
  );

  // Build planet contexts
  // Per P2-11C Gate 3: Use mechanism-aware planet resolution when available
  const expressionAnalysisStatus = expression?.analysisStatus ?? 'UNAVAILABLE';
  const planetContexts = mechanismAwareInput
    ? buildPlanetContextsFromMechanismAware(
        natal,
        mechanismAwareInput,
        expressionAnalysisStatus,
        expressionQualificationStatusesByPlanet,
        expression,
        input.mechanismCandidates,
        expressionTraceEntries,
        timingPlanets
      )
    : buildPlanetContexts(
        natal,
        expression,
        expressionAnalysisStatus,
        input.mechanismCandidates,
        expressionQualificationStatusesByPlanet,
        expressionTraceEntries,
        timingPlanets
      );
  const expressionInputChannels = Object.freeze(
    ([
      input.canonicalExpression ? 'CANONICAL_EXPRESSION' : undefined,
      input.expression ? 'LEGACY_EXPRESSION' : undefined,
      mechanismAwareInput ? 'MECHANISM_AWARE_INPUT' : undefined
    ] as const).filter(
      (channel): channel is CareerDashaExpressionInputChannel => channel !== undefined
    )
  );
  const expressionTrace = buildExpressionDiagnosticTrace(
    expression,
    expressionAnalysisStatus,
    mechanismAwareInput
      ? 'MECHANISM_AWARE_PARTICIPANTS'
      : input.canonicalExpression
        ? 'CANONICAL_EXPRESSION_MECHANISMS'
        : 'EXPRESSION_EVIDENCE_PLANETS',
    expressionTraceEntries,
    expressionInputChannels
  );
  const mdLordHouse = mdTiming.planet
    ? horoscope.planetFacts[mdTiming.planet]?.house ??
      horoscope.planetFacts[mdTiming.planet]?.position?.house
    : undefined;
  const adLordHouse = adTiming.planet
    ? horoscope.planetFacts[adTiming.planet]?.house ??
      horoscope.planetFacts[adTiming.planet]?.position?.house
    : undefined;
  const relationshipAssessment = mdTiming.planet && adTiming.planet
    ? assessDashaLordRelationship({
        mdPlanet: mdTiming.planet,
        adPlanet: adTiming.planet,
        mdLordHouse,
        adLordHouse,
        positionCompleteness: mdLordHouse !== undefined && adLordHouse !== undefined
          ? 'COMPLETE'
          : 'PARTIAL',
        // PlanetFact currently exposes resolved position data but no source
        // occurrence IDs. The assessor records this provenance gap explicitly.
        sourceEvidenceIds: Object.freeze([])
      })
    : undefined;
  const linkagePeriods = Object.freeze([
    Object.freeze({ level: 'MD' as const, planet: mdTiming.planet }),
    Object.freeze({ level: 'AD' as const, planet: adTiming.planet }),
    Object.freeze({ level: 'PD' as const, planet: pdTiming.planet })
  ]);
  const linkagePlanets = Array.from(new Set(
    linkagePeriods.flatMap(period => period.planet ? [period.planet] : [])
  ));
  const c5LinkageContexts = Object.freeze(linkagePlanets.map(planet =>
    buildCareerPlanetaryRelevanceContext(horoscope, natal.structural, planet)
  ));
  // Aspect-feed completeness is per planet: each period's assessment uses
  // only its own context's careerAspectFeedAvailability/careerHouseAspects,
  // so one planet's incomplete feed cannot mark the others unavailable.
  const c5FamilyAvailabilityByPlanet = new Map<Planet, CareerLinkageC5FamilyAvailability>();
  for (const linkageContext of c5LinkageContexts) {
    const qualifiedAspect = linkageContext.careerAspectFeedAvailability === 'AVAILABLE' &&
      linkageContext.careerHouseAspects !== undefined
      ? 'AVAILABLE'
      : 'UNAVAILABLE';
    c5FamilyAvailabilityByPlanet.set(linkageContext.planet, Object.freeze({
      lordship: 'PARTIAL',
      occupancy: 'PARTIAL',
      qualifiedAspect,
      yoga: 'PARTIAL',
      naturalKaraka: 'PARTIAL'
    }));
  }
  const linkageConvergence = convergeCareerDashaEvidence({
    periods: linkagePeriods,
    c5Contexts: c5LinkageContexts,
    c4StructuralEvidence: natal.structural.evidence,
    // C5 exposes only aspect-feed completeness; the other family contracts
    // remain partial until their producers expose completeness signals.
    // qualifiedAspect defaults to UNAVAILABLE; the per-planet map supplies
    // each context's own feed completeness.
    c5FamilyAvailability: Object.freeze({
      lordship: 'PARTIAL',
      occupancy: 'PARTIAL',
      qualifiedAspect: 'UNAVAILABLE',
      yoga: 'PARTIAL',
      naturalKaraka: 'PARTIAL'
    }),
    c5FamilyAvailabilityByPlanet,
    c7Relationships: natal.lordRelationships,
    c8Expressions: expression?.expressions,
    c6ConditionResults: natal.condition,
    ...(expression?.analysisStatus !== undefined
      ? { c8AnalysisStatus: expression.analysisStatus }
      : {})
  });
  const linkageAssessments = Object.freeze(linkageConvergence.map(result => result.linkageAssessment));

  // Build activation context from natal.structural
  const context: CareerDashaActivationContext = Object.freeze({
    structuralDirection: natal.structural.direction,
    structuralStrength: natal.structural.strength,
    structuralPrimarySupport: natal.structural.primarySupport,
    structuralPrimaryChallenge: natal.structural.primaryChallenge,
    planetContexts,
    expressionTrace,
    mdTiming,
    adTiming,
    pdTiming,
    ...(relationshipAssessment ? { relationshipAssessment } : {}),
    linkageAssessments,
    linkageConvergence
  });

  return context;
}

/**
 * Per P2-11C Gate 3: Build planet contexts from mechanism-aware input.
 *
 * Resolves planet associations from explicit participant identities via extractPlanetFromParticipantId,
 * returning the real Planet enum (not from expression.evidence[].planets).
 *
 * Returns explicit UNAVAILABLE when required participant/planet identity cannot be resolved.
 * Never treats unavailable activation as negative activation.
 * Never creates a mechanism or natal promise.
 */
function buildPlanetContextsFromMechanismAware(
  natal: CareerNatalAnalysis,
  mechanismAwareInput: CareerDashaMechanismAwareInput,
  expressionAnalysisStatus: CareerDashaExpressionAnalysisStatus,
  expressionQualificationStatusesByPlanet:
    ReadonlyMap<Planet, readonly CareerDashaExpressionQualificationProvenance[]> = new Map(),
  expression: CareerExpressionAnalysis | undefined,
  mechanismCandidates: readonly CareerMechanismCandidate[] | undefined,
  traceEntries: string[],
  timingPlanets: ReadonlySet<Planet> = new Set()
): readonly CareerDashaPlanetContext[] {
  const planetContexts: CareerDashaPlanetContext[] = [];

  // Resolve planets from participantIds
  const resolvedPlanets: Planet[] = [];
  for (const participantId of mechanismAwareInput.participantIds) {
    try {
      const planet = extractPlanetFromParticipantId(participantId as any);
      resolvedPlanets.push(planet);
    } catch (error) {
      // Participant ID cannot be resolved to a planet - treat as unavailable
      // Per P2-11C Gate 3: Return explicit UNAVAILABLE, not a fabricated planet
      continue;
    }
  }

  const resolvedPlanetSet = new Set(resolvedPlanets);
  const expressionsByPlanet = new Map<Planet, CareerExpression[]>();
  const mechanismsById = new Map(
    (mechanismCandidates ?? []).map(candidate => [candidate.candidateId, candidate])
  );
  for (const expressionCandidate of expression?.expressions ?? []) {
    const expressionPlanets = new Set<Planet>();
    for (const evidence of expressionCandidate.evidence) {
      for (const planet of evidence.planets) {
        expressionPlanets.add(planet);
      }
    }
    const mechanismIds = expressionCandidate.sourceMechanismCandidateIds ?? [];
    if (mechanismCandidates && mechanismIds.length > 0) {
      const resolution = resolvePlanetsForMechanismIds(mechanismIds, mechanismsById);
      traceEntries.push(...resolution.traceEntries);
      if (!resolution.hasUnknownMechanism) {
        for (const planet of resolution.planets) {
          expressionPlanets.add(planet);
        }
      }
    }
    const contributingPlanets = Array.from(expressionPlanets)
      .filter(planet => resolvedPlanetSet.has(planet));
    if (expressionPlanets.size > 0 && contributingPlanets.length === 0) {
      traceEntries.push(
        `Expression "${expressionCandidate.expressionId ?? `${expressionCandidate.mode}:${expressionCandidate.direction}`}" attributed to planets outside mechanism-aware participant set; skipped.`
      );
    }
    for (const planet of contributingPlanets) {
      const planetExpressions = expressionsByPlanet.get(planet) ?? [];
      planetExpressions.push(expressionCandidate);
      expressionsByPlanet.set(planet, planetExpressions);
    }
  }

  // Build relevance and condition maps from natal
  const relevanceByPlanet = new Map<Planet, CareerPlanetaryRelevance>();
  for (const relevance of natal.relevance) {
    relevanceByPlanet.set(relevance.planet, relevance);
  }

  const conditionByPlanet = new Map<Planet, CareerPlanetaryConditionResult>();
  for (const condition of natal.condition) {
    conditionByPlanet.set(condition.planet, condition);
  }

  // Context planets are the mechanism-resolved participants plus any planet
  // appearing in the MD/AD/PD timing, so a timing planet always resolves an
  // assessed context instead of INSUFFICIENT_DATA.
  const contextPlanets = Array.from(
    new Set<Planet>([...resolvedPlanets, ...timingPlanets])
  );

  // Build planet contexts for resolved and timing planets
  for (const planet of contextPlanets) {
    const relevance = relevanceByPlanet.get(planet);
    const condition = conditionByPlanet.get(planet);

    // Per P2-11C Gate 3: Return explicit UNAVAILABLE when planet identity cannot be resolved
    // If planet is not in relevance/condition maps, treat as UNAVAILABLE (not negative evidence)
    const planetRelevance = relevance?.relevance ?? 'NEUTRAL';
    const planetCondition = condition?.condition ?? 'UNAVAILABLE';
    const afflictionAssessed = isAfflictionAssessed(condition);
    const conditionAssessment = getConditionAssessment(condition, afflictionAssessed);

    // Skip planets with no C5 relevance and no C6 condition data unless they
    // appear in the timing (missing evidence is not negative evidence, but a
    // conditioned or timing planet still gets an assessed context).
    if (!relevance && !condition && !timingPlanets.has(planet)) {
      continue;
    }

    const relatedHouses = relevance?.relatedHouses ?? [];
    const relatedPlanets = relevance?.relatedPlanets ?? [];
    const conditionRelatedPlanets = condition?.relatedPlanets ?? [];

    // Merge related planets
    const mergedRelatedPlanets = Array.from(new Set([...relatedPlanets, ...conditionRelatedPlanets]));

    // Sort by canonical order
    const canonicalOrderMap = new Map<Planet, number>();
    CAREER_DASHA_PLANET_ORDER.forEach((p, index) => canonicalOrderMap.set(p, index));
    mergedRelatedPlanets.sort((a, b) => {
      const orderA = canonicalOrderMap.get(a) ?? 999;
      const orderB = canonicalOrderMap.get(b) ?? 999;
      return orderA - orderB;
    });

    // Sort related houses numerically
    const sortedRelatedHouses = Array.from(relatedHouses).sort((a, b) => a - b);

    const planetContext: CareerDashaPlanetContext = Object.freeze({
      planet,
      relevance: planetRelevance,
      roles: Object.freeze(relevance?.roles ?? []),
      condition: planetCondition,
      conditionAssessment,
      afflictionAssessed,
      ...(condition?.combustion !== undefined
        ? { combustion: condition.combustion }
        : {}),
      ...(condition?.combustionAssessment !== undefined
        ? { combustionAssessment: condition.combustionAssessment }
        : {}),
      expressionAnalysisStatus,
      expressions: Object.freeze(expressionsByPlanet.get(planet) ?? []),
      ...(expressionQualificationStatusesByPlanet.get(planet) !== undefined
        ? {
            expressionQualificationStatuses:
              expressionQualificationStatusesByPlanet.get(planet)
          }
        : {}),
      relatedHouses: Object.freeze(sortedRelatedHouses),
      relatedPlanets: Object.freeze(mergedRelatedPlanets),
      ...(relevance?.careerHouseAspects !== undefined
        ? { careerHouseAspects: relevance.careerHouseAspects }
        : {}),
      ...(relevance?.careerAspectFeedAvailability !== undefined
        ? { careerAspectFeedAvailability: relevance.careerAspectFeedAvailability }
        : {}),
      relevanceEvidenceIds: Object.freeze(Array.from(new Set(
        (relevance?.evidenceOccurrences ?? [])
          .flatMap(item => item.occurrenceId ? [item.occurrenceId] : [])
      )).sort()),
      conditionEvidenceIds: Object.freeze(Array.from(new Set([
        ...(condition?.planetaryInfluenceTrace?.environmentalInfluence.beneficAspectSources ?? []),
        ...(condition?.planetaryInfluenceTrace?.environmentalInfluence.maleficAspectSources ?? []),
        ...(condition?.planetaryInfluenceTrace?.environmentalInfluence.mixedAspectSources ?? []),
        ...(condition?.planetaryInfluenceTrace?.environmentalInfluence.unassessedAspectSources ?? [])
      ].flatMap(item => item.occurrenceId ? [item.occurrenceId] : [])
      )).sort()),
      mechanismSourceEvidenceIds: Object.freeze([...mechanismAwareInput.sourceEvidenceIds]),
      mechanismRuleIds: Object.freeze([...mechanismAwareInput.ruleIds])
    });

    planetContexts.push(planetContext);
  }

  return Object.freeze(planetContexts);
}

/**
 * Maps CareerDashaActivationDirection to ReasoningDirection using exhaustive switch.
 */
function mapActivationDirection(
  direction: string
): ReasoningDirection {
  switch (direction) {
    case 'SUPPORT':
      return 'SUPPORT';
    case 'CHALLENGE':
      return 'CHALLENGE';
    case 'MIXED':
      return 'MIXED';
    case 'NEUTRAL':
      return 'NEUTRAL';
    case 'UNAVAILABLE':
      return 'UNAVAILABLE';
    default:
      return 'UNAVAILABLE';
  }
}

/**
 * Maps CareerDashaActivationStrength to DomainStrength using exhaustive switch.
 */
function mapActivationStrength(
  strength: string
): DomainStrength {
  switch (strength) {
    case 'VERY_STRONG':
      return 'VERY_STRONG';
    case 'STRONG':
      return 'STRONG';
    case 'MODERATE':
      return 'MODERATE';
    case 'WEAK':
      return 'WEAK';
    case 'VERY_WEAK':
      return 'VERY_WEAK';
    case 'UNDETERMINED':
      return 'UNDETERMINED';
    default:
      return 'UNDETERMINED';
  }
}

/**
 * Builds a canonical period from a CareerDashaActivation.
 */
function buildCanonicalPeriod(
  activation: CareerDashaActivation,
  level: CareerDashaCanonicalLevel,
  traceLevel: CareerDashaActivationDiagnosticTrace['levels'][number] | undefined,
  assessment: CareerDashaPeriodAssessment
): CareerDashaCanonicalPeriod {
  const reason = resolveCareerDashaPeriodReason(traceLevel);
  return Object.freeze({
    level,
    assessment,
    semanticStatus: resolveCareerDashaSemanticStatus({
      effect: activation.effect as CareerDashaCanonicalEffect,
      direction: mapActivationDirection(activation.direction),
      completeness: assessment.completeness,
      resolutionStatus: 'RESOLVED',
      expressionAnalysisStatus: activation.expressionAnalysisStatus
    }),
    ...(activation.periodId !== undefined ? { periodId: activation.periodId } : {}),
    ...(activation.parentPeriodId !== undefined
      ? { parentPeriodId: activation.parentPeriodId }
      : {}),
    planet: activation.planet,
    role: activation.role as CareerDashaCanonicalRole,
    effect: activation.effect as CareerDashaCanonicalEffect,
    direction: mapActivationDirection(activation.direction),
    strength: mapActivationStrength(activation.strength),
    start: activation.start,
    end: activation.end,
    statement: activation.statement,
    conditionAssessment: activation.conditionAssessment,
    afflictionAssessed: activation.afflictionAssessed,
    expressionEvidenceCount: activation.expressionEvidenceCount,
    evidenceBasis: activation.evidenceBasis,
    expressionAnalysisStatus: activation.expressionAnalysisStatus,
    diagnostics: Object.freeze(Array.from(new Set([
      ...(activation.diagnostics ?? []),
      ...(assessment.completeness === 'PARTIAL' ? ['C9_SEMANTIC_PARTIAL_COVERAGE' as const] : []),
      ...(assessment.sourceCoverage.expression === 'UNAVAILABLE'
        ? ['C9_SEMANTIC_REQUIRED_ANALYSIS_UNAVAILABLE' as const]
        : [])
    ]))),
    ...(reason !== undefined ? { reason } : {})
  });
}

function asCanonicalDashaPeriodIdForNode(
  value: unknown,
  level: 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA',
  node: { readonly planet: string; readonly start: string; readonly end: string } | undefined
): ReturnType<typeof asCanonicalDashaPeriodId> {
  const periodId = asCanonicalDashaPeriodId(value);
  if (periodId === undefined) return undefined;
  const parsed = parseDashaPeriodId(periodId);
  if (!parsed || parsed.level !== level || !node) return undefined;

  return parsed.planet === node.planet &&
    parsed.start === node.start &&
    parsed.end === node.end
    ? periodId
    : undefined;
}

function getSelectedTimingIdentity(
  mahadashaNode: SelectedPeriodActivationContext['mahadashaNode'],
  antardashaNode: SelectedPeriodActivationContext['antardashaNode'],
  pratyantardashaNode: SelectedPeriodActivationContext['pratyantardashaNode']
):
  | {
      readonly state: 'CANONICAL';
      readonly mdPeriodId: NonNullable<ReturnType<typeof asCanonicalDashaPeriodId>>;
      readonly adPeriodId: NonNullable<ReturnType<typeof asCanonicalDashaPeriodId>>;
      readonly adParentPeriodId: NonNullable<ReturnType<typeof asCanonicalDashaPeriodId>>;
      readonly pdPeriodId?: NonNullable<ReturnType<typeof asCanonicalDashaPeriodId>>;
      readonly pdParentPeriodId?: NonNullable<ReturnType<typeof asCanonicalDashaPeriodId>>;
    }
  | { readonly state: 'LEGACY' | 'INVALID' } {
  const mdPeriodId = asCanonicalDashaPeriodIdForNode(
    mahadashaNode.periodId,
    'MAHADASHA',
    mahadashaNode
  );
  const adPeriodId = asCanonicalDashaPeriodIdForNode(
    antardashaNode.periodId,
    'ANTARDASHA',
    antardashaNode
  );
  const adParentPeriodId = asCanonicalDashaPeriodId(antardashaNode.parentPeriodId);
  const pdPeriodId = asCanonicalDashaPeriodIdForNode(
    pratyantardashaNode?.periodId,
    'PRATYANTARDASHA',
    pratyantardashaNode
  );
  const pdParentPeriodId = asCanonicalDashaPeriodId(pratyantardashaNode?.parentPeriodId);
  const hasMahadashaParent = Object.prototype.hasOwnProperty.call(
    mahadashaNode,
    'parentPeriodId'
  );
  const hasAnyIdentity = hasMahadashaParent || [
    mahadashaNode.periodId,
    antardashaNode.periodId,
    antardashaNode.parentPeriodId,
    pratyantardashaNode?.periodId,
    pratyantardashaNode?.parentPeriodId
  ].some(value => value !== undefined);

  if (!hasAnyIdentity) {
    return { state: 'LEGACY' };
  }

  const hasValidIdentity = !hasMahadashaParent &&
    mdPeriodId !== undefined &&
    adPeriodId !== undefined &&
    adParentPeriodId === mdPeriodId &&
    (!pratyantardashaNode ||
      (pdPeriodId !== undefined && pdParentPeriodId === adPeriodId));

  if (!hasValidIdentity) {
    return { state: 'INVALID' };
  }

  return {
    state: 'CANONICAL',
    mdPeriodId,
    adPeriodId,
    adParentPeriodId,
    ...(pratyantardashaNode
      ? { pdPeriodId, pdParentPeriodId }
      : {})
  };
}

/**
 * Resolves natal root evidence IDs for a planet.
 *
 * This function extracts eligible primary-promise evidence identities associated with
 * a specific planet.
 *
 * The identityKey format for natal evidence (from buildEvidenceIdentityKey) is:
 * 'CW-<DOMAIN>-<AXIS>-<SOURCE>-<RULE_ID>-<SUBJECT_KEY>[-<OBJECT_KEY>]'
 * where SUBJECT_KEY is the planet name (e.g., 'JUPITER', 'SATURN').
 *
 * Canonical keys are accepted only when they identify CAREER/NATAL/D1 and the requested
 * subject planet. The current natal producer also emits CAREER_STRUCTURAL keys; those use
 * fixed participant slots 6 and 7. Other non-canonical keys fail closed.
 *
 * WeightedReasoningEvidence has no explicit planet/domain/phase/role fields. The
 * CareerNatalAnalysis container supplies domain/phase context, while layer and direction
 * provide the available promise/role checks. The legacy structural slot convention is the
 * remaining schema limitation.
 *
 * Returns the identityKey (semantic identity) of matching natal evidence items.
 * Occurrence evidenceId values are deliberately not used as root references.
 * If no planet is specified, returns an empty array.
 * If no matching evidence is found, returns an empty array.
 */
function resolveNatalRootEvidenceIds(
  natal: CareerNatalAnalysis,
  planet?: Planet
): readonly string[] {
  if (!planet) {
    return Object.freeze([]);
  }

  const matchingIds: string[] = [];

  for (const evidence of natal.evidence) {
    const parsed = parseEvidenceIdentityKey(evidence.identityKey);
    const identitySegments = evidence.identityKey.split('_');
    const canonicalPlanetMatch = parsed?.domain === 'CAREER' &&
      parsed.axis === 'NATAL' &&
      parsed.source === 'D1' &&
      parsed.subjectKey === planet;
    const legacyStructuralPlanetMatch = !parsed &&
      evidence.identityKey.startsWith('CAREER_STRUCTURAL_') &&
      (identitySegments[6] === planet || identitySegments[7] === planet);

    const isPromiseDirection =
      evidence.direction === 'SUPPORT' ||
      evidence.direction === 'MIXED' ||
      evidence.direction === 'CHALLENGE';
    if (
      (canonicalPlanetMatch || legacyStructuralPlanetMatch) &&
      evidence.layer === 'PRIMARY_PROMISE' &&
      isPromiseDirection
    ) {
      // Root references use the semantic identity namespace, never occurrence IDs.
      matchingIds.push(evidence.identityKey);
    }
  }

  return Object.freeze(matchingIds);
}

/**
 * Diagnostic raised when a category source ID (relevance, condition,
 * expression, or mechanism) has no corresponding entry in any
 * sourceIdsByEvidenceRole projection. The ID is preserved in
 * sourceIdsByCategory and the aggregate sourceIds union, but its missing
 * role attribution is surfaced rather than silently dropped.
 */
const CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE: CareerDashaActivationDiagnosticCode =
  'CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE';
const CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID:
  CareerDashaCanonicalEvidenceDiagnosticCode = 'CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID';

/**
 * Builds a semantic C9 evidence key scoped to one producer period. Legacy
 * evidence remains explicitly unscoped rather than being assigned a date key.
 */
export function buildCareerDashaEvidenceIdentity(
  level: CareerDashaCanonicalLevel,
  planet: Planet | undefined,
  role: CareerDashaCanonicalRole,
  periodId?: CanonicalDashaPeriodId
): string {
  return [
    'CAREER_DASHA',
    level,
    periodId ?? 'PERIOD:UNSCOPED',
    planet ?? 'none',
    role
  ].join(':');
}

interface ResolvedCareerDashaEvidencePeriodIdentity {
  readonly periodIdentityScope: CareerDashaEvidencePeriodIdentityScope;
  readonly periodId?: CanonicalDashaPeriodId;
  readonly parentPeriodId?: CanonicalDashaPeriodId;
  readonly diagnostic?: CareerDashaCanonicalEvidenceDiagnosticCode;
}

function resolveCareerDashaEvidencePeriodIdentity(
  level: CareerDashaCanonicalLevel,
  activation: CareerDashaActivation,
  expectedParentPeriodId?: CanonicalDashaPeriodId
): ResolvedCareerDashaEvidencePeriodIdentity {
  const hasMahadashaParent = level === 'MD' &&
    Object.prototype.hasOwnProperty.call(activation, 'parentPeriodId');
  const hasIdentity = activation.periodId !== undefined ||
    activation.parentPeriodId !== undefined ||
    hasMahadashaParent;

  if (!hasIdentity) {
    return { periodIdentityScope: 'UNSCOPED' };
  }

  const dashaLevel = level === 'MD'
    ? 'MAHADASHA'
    : level === 'AD'
      ? 'ANTARDASHA'
      : 'PRATYANTARDASHA';
  const periodId = asCanonicalDashaPeriodId(activation.periodId);
  const parentPeriodId = asCanonicalDashaPeriodId(activation.parentPeriodId);
  const parsedPeriodId = periodId !== undefined
    ? parseDashaPeriodId(periodId)
    : undefined;
  // A canonical period ID always names its planet, so an activation without
  // a resolved planet can never legitimately carry one.
  const planetMatches = activation.planet !== undefined &&
    parsedPeriodId !== undefined &&
    parsedPeriodId.planet === activation.planet;
  const validIdentity = activation.level === level &&
    parsedPeriodId !== undefined &&
    parsedPeriodId.level === dashaLevel &&
    planetMatches &&
    (level === 'MD'
      ? !hasMahadashaParent
      : expectedParentPeriodId !== undefined && parentPeriodId === expectedParentPeriodId);

  if (!validIdentity) {
    return {
      periodIdentityScope: 'UNSCOPED',
      diagnostic: CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID
    };
  }

  return {
    periodIdentityScope: 'CANONICAL',
    periodId,
    ...(level !== 'MD' && parentPeriodId !== undefined ? { parentPeriodId } : {})
  };
}

function assertCompatibleCanonicalEvidenceEntries(
  existing: CareerDashaCanonicalEvidence,
  incoming: CareerDashaCanonicalEvidence
): void {
  if (
    existing.identityKey !== incoming.identityKey ||
    existing.level !== incoming.level ||
    existing.periodIdentityScope !== incoming.periodIdentityScope ||
    existing.periodId !== incoming.periodId ||
    existing.parentPeriodId !== incoming.parentPeriodId ||
    existing.planet !== incoming.planet ||
    existing.role !== incoming.role
  ) {
    throw new Error('Cannot merge C9 canonical evidence with incompatible period-scoped identity.');
  }
}

/**
 * Merges two canonical evidence entries that share an identityKey.
 *
 * Source occurrence IDs are unioned per projection: flat sourceIds, the
 * per-category sourceIdsByCategory map, and the per-role
 * sourceIdsByEvidenceRole map. The category↔role invariant is rechecked on
 * the merged maps: a category ID that gains role attribution through the
 * merge clears CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE, while an ID still
 * lacking any role projection retains the diagnostic.
 */
export function mergeCanonicalEvidenceEntries(
  existing: CareerDashaCanonicalEvidence,
  canonicalEvidence: CareerDashaCanonicalEvidence,
  natalRootIds: readonly string[]
): CareerDashaCanonicalEvidence {
  assertCompatibleCanonicalEvidenceEntries(existing, canonicalEvidence);

  // Merge sourceIds, ruleIds, and rootEvidenceIds
  const mergedSourceIds = Object.freeze(Array.from(new Set([
    ...existing.sourceIds,
    ...canonicalEvidence.sourceIds
  ])).sort());
  const mergedSourceIdsByCategory = Object.freeze({
    relevance: Object.freeze(Array.from(new Set([
      ...(existing.sourceIdsByCategory?.relevance ?? []),
      ...(canonicalEvidence.sourceIdsByCategory?.relevance ?? [])
    ])).sort()),
    condition: Object.freeze(Array.from(new Set([
      ...(existing.sourceIdsByCategory?.condition ?? []),
      ...(canonicalEvidence.sourceIdsByCategory?.condition ?? [])
    ])).sort()),
    expression: Object.freeze(Array.from(new Set([
      ...(existing.sourceIdsByCategory?.expression ?? []),
      ...(canonicalEvidence.sourceIdsByCategory?.expression ?? [])
    ])).sort()),
    mechanism: Object.freeze(Array.from(new Set([
      ...(existing.sourceIdsByCategory?.mechanism ?? []),
      ...(canonicalEvidence.sourceIdsByCategory?.mechanism ?? [])
    ])).sort())
  });
  const hasMergedCategorySourceIds = Object.values(mergedSourceIdsByCategory)
    .some(ids => ids.length > 0);
  const mergedSourceIdsByEvidenceRole: Partial<
    Record<CareerDashaEvidenceRole, readonly string[]>
  > = {};
  const mergedRoleKeys = new Set<CareerDashaEvidenceRole>([
    ...(Object.keys(existing.sourceIdsByEvidenceRole ?? {}) as CareerDashaEvidenceRole[]),
    ...(Object.keys(canonicalEvidence.sourceIdsByEvidenceRole ?? {}) as CareerDashaEvidenceRole[])
  ]);
  for (const evidenceRole of mergedRoleKeys) {
    const ids = Array.from(new Set([
      ...(existing.sourceIdsByEvidenceRole?.[evidenceRole] ?? []),
      ...(canonicalEvidence.sourceIdsByEvidenceRole?.[evidenceRole] ?? [])
    ])).sort();
    if (ids.length > 0) {
      mergedSourceIdsByEvidenceRole[evidenceRole] = Object.freeze(ids);
    }
  }
  const hasMergedRoleSourceIds = Object.keys(mergedSourceIdsByEvidenceRole).length > 0;
  const mergedRoleProjectedIds = new Set<string>(
    (Object.values(mergedSourceIdsByEvidenceRole) as readonly (readonly string[] | undefined)[])
      .flatMap(ids => [...(ids ?? [])])
  );
  const mergedHasUnmappedCategorySourceIds = Object.values(mergedSourceIdsByCategory)
    .flat()
    .some(id => !mergedRoleProjectedIds.has(id));
  const mergedDiagnostics = Array.from(new Set([
    ...(existing.diagnostics ?? []),
    ...(canonicalEvidence.diagnostics ?? [])
  ]));
  const diagnostics = mergedHasUnmappedCategorySourceIds
    ? Object.freeze(Array.from(new Set([
        ...mergedDiagnostics,
        CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE
      ])))
    : Object.freeze(mergedDiagnostics.filter(
        code => code !== CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE
      ));
  const mergedRuleIds = Array.from(new Set([
    ...(existing.provenance.ruleIds ?? []),
    ...(canonicalEvidence.provenance.ruleIds ?? [])
  ])).sort((a, b) => a.localeCompare(b));
  const mergedRootIds = Array.from(new Set([...existing.provenance.natalRootIds, ...natalRootIds]));
  const mergedExpressionQualificationStatuses = Array.from(new Map([
    ...(existing.provenance.expressionQualificationStatuses ?? []),
    ...(canonicalEvidence.provenance.expressionQualificationStatuses ?? [])
  ].map(item => [`${item.expressionId}:${item.qualificationStatus}`, item] as const))
    .values())
    .sort((a, b) => a.expressionId.localeCompare(b.expressionId) ||
      a.qualificationStatus.localeCompare(b.qualificationStatus));
  const mergedProvenance: CareerDashaCanonicalProvenance = Object.freeze({
    source: 'C9_DASHA',
    activationLevel: existing.level,
    ...(mergedRuleIds.length > 0
      ? { ruleIds: Object.freeze(mergedRuleIds) }
      : {}),
    ...(mergedExpressionQualificationStatuses.length > 0
      ? { expressionQualificationStatuses: Object.freeze(mergedExpressionQualificationStatuses) }
      : {}),
    natalRootIds: Object.freeze(mergedRootIds)
  });

  return Object.freeze({
    ...existing,
    sourceIds: mergedSourceIds,
    ...(hasMergedRoleSourceIds
      ? { sourceIdsByEvidenceRole: Object.freeze(mergedSourceIdsByEvidenceRole) }
      : { sourceIdsByEvidenceRole: undefined }),
    ...(hasMergedCategorySourceIds
      ? { sourceIdsByCategory: mergedSourceIdsByCategory }
      : { sourceIdsByCategory: undefined }),
    provenance: mergedProvenance,
    diagnostics: diagnostics.length > 0 ? diagnostics : undefined
  });
}

/**
 * Builds canonical evidence from the activation hierarchy.
 *
 * This function:
 * - Uses deterministic identityKey = ['CAREER_DASHA', level, periodId, planet, role].join(':')
 * - id = identityKey + ':' + effect (C9 row identity, not a source occurrence ID)
 * - sourceIds = union of the role and category source projections (aggregate, not row-level attribution)
 * - provenance carries activation rule IDs and natal root identities
 * - Deduplicates canonical evidence by identityKey (merging sourceIds/ruleIds/rootEvidenceIds)
 * - Sorts output by identityKey.localeCompare
 */
export function buildCanonicalEvidence(
  hierarchy: CareerDashaActivationHierarchy,
  natal: CareerNatalAnalysis
): readonly CareerDashaCanonicalEvidence[] {
  const evidenceMap = new Map<string, CareerDashaCanonicalEvidence>();
  const validatedPeriodIds = new Map<CareerDashaCanonicalLevel, CanonicalDashaPeriodId>();

  const levels: Array<{ level: CareerDashaCanonicalLevel; activation: CareerDashaActivation }> = [
    { level: 'MD', activation: hierarchy.md },
    { level: 'AD', activation: hierarchy.ad },
    { level: 'PD', activation: hierarchy.pd }
  ];

  for (const { level, activation } of levels) {
    const expectedParentPeriodId = level === 'AD'
      ? validatedPeriodIds.get('MD')
      : level === 'PD'
        ? validatedPeriodIds.get('AD')
        : undefined;
    const periodIdentity = resolveCareerDashaEvidencePeriodIdentity(
      level,
      activation,
      expectedParentPeriodId
    );
    if (periodIdentity.periodId !== undefined) {
      validatedPeriodIds.set(level, periodIdentity.periodId);
    }

    const identityKey = buildCareerDashaEvidenceIdentity(
      level,
      activation.planet,
      activation.role,
      periodIdentity.periodId
    );

    // Build C9 row identity (includes effect; not a source occurrence ID)
    const id = `${identityKey}:${activation.effect}`;

    // Resolve natal root evidence IDs
    const natalRootIds = activation.planet ? resolveNatalRootEvidenceIds(natal, activation.planet) : [];
    const ruleIds = Object.freeze(
      Array.from(new Set(activation.evidence.flatMap(e => e.activationRuleIds)))
        .sort((a, b) => a.localeCompare(b))
    );

    // Build provenance
    const provenance: CareerDashaCanonicalProvenance = Object.freeze({
      source: 'C9_DASHA',
      activationLevel: level,
      ...(ruleIds.length > 0 ? { ruleIds } : {}),
      ...(activation.expressionQualificationStatuses !== undefined
        ? { expressionQualificationStatuses: activation.expressionQualificationStatuses }
        : {}),
      natalRootIds
    });

    // Build canonical evidence
    // Keep source occurrence IDs separate from the C9 row identity.
    const sourceIdsByCategory = Object.freeze({
      relevance: Object.freeze(Array.from(new Set(
        activation.evidence.flatMap(item => item.relevanceEvidenceIds)
      )).sort()),
      condition: Object.freeze(Array.from(new Set(
        activation.evidence.flatMap(item => item.conditionEvidenceIds)
      )).sort()),
      expression: Object.freeze(Array.from(new Set(
        activation.evidence.flatMap(item => item.expressionEvidenceIds)
      )).sort()),
      mechanism: Object.freeze(Array.from(new Set(
        activation.evidence.flatMap(item => item.mechanismSourceEvidenceIds ?? [])
      )).sort())
    });
    const sourceIdsByRole = new Map<CareerDashaEvidenceRole, Set<string>>();
    for (const item of activation.evidence) {
      if (item.sourceIds.length === 0) continue;
      const ids = sourceIdsByRole.get(item.role) ?? new Set<string>();
      for (const sourceId of item.sourceIds) ids.add(sourceId);
      sourceIdsByRole.set(item.role, ids);
    }
    const sourceIdsByEvidenceRole: Partial<
      Record<CareerDashaEvidenceRole, readonly string[]>
    > = {};
    for (const [evidenceRole, ids] of sourceIdsByRole) {
      sourceIdsByEvidenceRole[evidenceRole] = Object.freeze([...ids].sort());
    }
    const categorySourceIds = Object.values(sourceIdsByCategory).flat();
    const hasCategorySourceIds = categorySourceIds.length > 0;
    const roleSourceIds = [...sourceIdsByRole.values()].flatMap(ids => [...ids]);
    // Flat sourceIds is the union of the role and category projections so a
    // category ID without role attribution is never dropped from the
    // aggregate. Category↔role invariant: every category source ID claimed
    // by an evidence item with a role projection must appear in that
    // projection; IDs with no role attribution are preserved in
    // sourceIdsByCategory and surfaced via
    // CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE.
    const sourceIds = Object.freeze(Array.from(new Set([
      ...roleSourceIds,
      ...categorySourceIds
    ])).sort());
    const roleProjectedSourceIds = new Set(roleSourceIds);
    const hasUnmappedCategorySourceIds = categorySourceIds.some(
      id => !roleProjectedSourceIds.has(id)
    );
    const addedDiagnostics = [
      ...(periodIdentity.diagnostic ? [periodIdentity.diagnostic] : []),
      ...(hasUnmappedCategorySourceIds ? [CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE] : [])
    ];
    const diagnostics = addedDiagnostics.length > 0
      ? Object.freeze(Array.from(new Set([
          ...(activation.diagnostics ?? []),
          ...addedDiagnostics
        ])))
      : activation.diagnostics;

    const canonicalEvidence: CareerDashaCanonicalEvidence = Object.freeze({
      identityKey,
      id,
      level,
      periodIdentityScope: periodIdentity.periodIdentityScope,
      ...(periodIdentity.periodId !== undefined ? { periodId: periodIdentity.periodId } : {}),
      ...(periodIdentity.parentPeriodId !== undefined
        ? { parentPeriodId: periodIdentity.parentPeriodId }
        : {}),
      planet: activation.planet,
      role: activation.role as CareerDashaCanonicalRole,
      effect: activation.effect as CareerDashaCanonicalEffect,
      direction: mapActivationDirection(activation.direction),
      strength: mapActivationStrength(activation.strength),
      statement: activation.statement,
      sourceIds,
      ...(sourceIdsByRole.size > 0
        ? { sourceIdsByEvidenceRole: Object.freeze(sourceIdsByEvidenceRole) }
        : {}),
      ...(hasCategorySourceIds
        ? { sourceIdsByCategory }
        : {}),
      provenance,
      conditionAssessment: activation.conditionAssessment,
      afflictionAssessed: activation.afflictionAssessed,
      expressionEvidenceCount: activation.expressionEvidenceCount,
      evidenceBasis: activation.evidenceBasis,
      expressionAnalysisStatus: activation.expressionAnalysisStatus,
      diagnostics
    });

    // Deduplicate by identityKey (merge sourceIds, ruleIds, and rootEvidenceIds)
    const existing = evidenceMap.get(identityKey);
    if (existing) {
      evidenceMap.set(identityKey, mergeCanonicalEvidenceEntries(
        existing,
        canonicalEvidence,
        natalRootIds
      ));
    } else {
      evidenceMap.set(identityKey, canonicalEvidence);
    }
  }

  // Sort by identityKey.localeCompare
  const sortedEvidence = Array.from(evidenceMap.values()).sort((a, b) =>
    a.identityKey.localeCompare(b.identityKey)
  );

  return Object.freeze(sortedEvidence);
}

/**
 * Creates an explicit unavailable Career Dasha analysis result.
 *
 * This function:
 * - Returns overallEffect INSUFFICIENT_DATA
 * - Returns overallDirection UNAVAILABLE
 * - Returns overallStrength UNDETERMINED
 * - Returns dominantLevel NONE
 * - Returns empty evidence and rootEvidenceIds
 * - Omits hierarchy (undefined)
 * - Sets planet: undefined for MD/AD/PD to make absence explicit (not misread as real Sun Dasha)
 */
function createUnavailableCareerDashaAnalysis(
  reportIdentityValidation?: DashaReportIdentityValidation
): CareerDashaCanonicalAnalysis {
  const unavailableAssessment = (level: CareerDashaCanonicalLevel) =>
    assessCareerDashaPeriod({ level });
  return Object.freeze({
    ...(reportIdentityValidation ? { reportIdentityValidation } : {}),
    overallEffect: null,
    semanticStatus: 'UNAVAILABLE',
    overallDirection: 'UNAVAILABLE',
    overallStrength: 'UNDETERMINED',
    dominantLevel: 'NONE',
    governingLevel: 'MD',
    resolutionStatus: 'UNAVAILABLE',
    subordinateRefinements: Object.freeze([]),
    diagnosticCodes: Object.freeze(['C9_DASHA_HIERARCHY_UNAVAILABLE']),
    md: Object.freeze({
      level: 'MD',
      assessment: unavailableAssessment('MD'),
      semanticStatus: 'UNAVAILABLE',
      planet: undefined,
      role: 'PRIMARY_DRIVER',
      effect: 'INSUFFICIENT_DATA',
      direction: 'UNAVAILABLE',
      strength: 'UNDETERMINED',
      start: undefined,
      end: undefined,
      statement: 'No current Dasha period available.',
      conditionAssessment: 'UNAVAILABLE',
      afflictionAssessed: false,
      expressionEvidenceCount: 0,
      evidenceBasis: 'UNAVAILABLE',
      diagnostics: Object.freeze([])
    }),
    ad: Object.freeze({
      level: 'AD',
      assessment: unavailableAssessment('AD'),
      semanticStatus: 'UNAVAILABLE',
      planet: undefined,
      role: 'MODIFIER',
      effect: 'INSUFFICIENT_DATA',
      direction: 'UNAVAILABLE',
      strength: 'UNDETERMINED',
      start: undefined,
      end: undefined,
      statement: 'No current Dasha period available.',
      conditionAssessment: 'UNAVAILABLE',
      afflictionAssessed: false,
      expressionEvidenceCount: 0,
      evidenceBasis: 'UNAVAILABLE',
      diagnostics: Object.freeze([])
    }),
    pd: Object.freeze({
      level: 'PD',
      assessment: unavailableAssessment('PD'),
      semanticStatus: 'UNAVAILABLE',
      planet: undefined,
      role: 'REFINEMENT',
      effect: 'INSUFFICIENT_DATA',
      direction: 'UNAVAILABLE',
      strength: 'UNDETERMINED',
      start: undefined,
      end: undefined,
      statement: 'No current Dasha period available.',
      conditionAssessment: 'UNAVAILABLE',
      afflictionAssessed: false,
      expressionEvidenceCount: 0,
      evidenceBasis: 'UNAVAILABLE',
      diagnostics: Object.freeze([])
    }),
    evidence: Object.freeze([]),
    rootEvidenceIds: Object.freeze([]),
    statement: 'Career Dasha activation is unavailable due to missing Dasha timing data.',
    hierarchy: undefined
  });
}

/**
 * Private shared function to assemble canonical analysis from activation hierarchy.
 *
 * This function:
 * - Builds canonical MD/AD/PD periods from hierarchy
 * - Aggregates evidence with deterministic identityKey
 * - Returns a frozen CareerDashaCanonicalAnalysis
 *
 * Used by both the current-path buildCareerDashaAnalysis and the selected-path
 * buildSelectedCareerDashaCanonicalAnalysis.
 */
function assembleCareerDashaCanonicalAnalysis(
  hierarchy: CareerDashaActivationHierarchy,
  natal: CareerNatalAnalysis,
  mechanismAwareInput?: CareerDashaMechanismAwareInput,
  reportIdentityValidation?: DashaReportIdentityValidation
): CareerDashaCanonicalAnalysis {
  // Build canonical periods. The deterministic presentation reason is
  // resolved only from the C9 diagnostic trace fields recorded for each
  // level — never from the effect string or recomputed eligibility.
  const traceLevels = hierarchy.diagnosticTrace?.levels;
  const getAssessment = (level: CareerDashaCanonicalLevel, activation: CareerDashaActivation) =>
    assessCareerDashaPeriod({
      level,
      conditionAssessment: activation.conditionAssessment,
      activationDiagnostics: activation.diagnostics,
      diagnosticTraceLevel: traceLevels?.find(trace => trace.level === level),
      linkageAssessment: hierarchy.linkageAssessments?.find(item => item.level === level)
    });
  const md = buildCanonicalPeriod(
    hierarchy.md,
    'MD',
    traceLevels?.find((level) => level.level === 'MD'),
    getAssessment('MD', hierarchy.md)
  );
  const ad = buildCanonicalPeriod(
    hierarchy.ad,
    'AD',
    traceLevels?.find((level) => level.level === 'AD'),
    getAssessment('AD', hierarchy.ad)
  );
  const pd = buildCanonicalPeriod(
    hierarchy.pd,
    'PD',
    traceLevels?.find((level) => level.level === 'PD'),
    getAssessment('PD', hierarchy.pd)
  );

  const periodAssessments = [md.assessment, ad.assessment, pd.assessment];
  const aggregateCompleteness =
    periodAssessments.every(item => item.completeness === 'UNAVAILABLE')
      ? 'UNAVAILABLE' as const
      : periodAssessments.every(item => item.completeness === 'FULL')
        ? 'FULL' as const
        : 'PARTIAL' as const;
  const expressionStatuses = [md.expressionAnalysisStatus, ad.expressionAnalysisStatus, pd.expressionAnalysisStatus];
  // Aggregation asymmetry is intentional: a period-level 'PARTIAL' means the
  // assessment was attempted but incomplete, while an analysis-level
  // 'UNAVAILABLE' means no usable expression analysis exists across the full
  // MD/AD/PD hierarchy.
  const aggregateExpressionStatus: CareerDashaExpressionAnalysisStatus =
    expressionStatuses.every(item => item === 'UNAVAILABLE' || item === 'FAILED' || item === undefined)
      ? 'UNAVAILABLE'
      : expressionStatuses.some(item => item === 'PARTIAL' || item === 'FAILED' || item === 'UNAVAILABLE')
        ? 'PARTIAL'
        : 'EXECUTED';

  // Build canonical evidence
  const evidence = buildCanonicalEvidence(hierarchy, natal);

  // Collect all root evidence IDs
  const rootEvidenceIds = Object.freeze(
    evidence.flatMap(e => e.provenance.natalRootIds)
  );

  // Build statement
  const statement = [
    `Career Dasha activation analysis.`,
    `Overall effect: ${hierarchy.overallEffect}.`,
    `Overall direction: ${hierarchy.overallDirection}.`,
    `Overall strength: ${hierarchy.overallStrength}.`,
    `Dominant level: ${hierarchy.dominantLevel}.`,
    `Evidence count: ${evidence.length}.`,
    mechanismAwareInput ? `Mechanism-aware: true (mechanismId: ${mechanismAwareInput.mechanismId ?? 'none'}).` : 'Mechanism-aware: false (legacy path).'
  ].join(' ');

  // overallDirection is a compatibility display projection. Canonical C9/C11
  // completeness remains hierarchy.resolutionStatus. Mapping:
  // INSUFFICIENT_DATA/UNKNOWN → UNAVAILABLE (missing evidence ≠ negative),
  // DOES_NOT_ACTIVATE → NEUTRAL, ACTIVATES → SUPPORT, CHALLENGES → CHALLENGE, PARTIALLY_ACTIVATES → MIXED.
  function mapOverallDirectionFromEffect(
    effect: CareerDashaCanonicalEffect | null
  ): ReasoningDirection {
    if (effect === null) {
      return 'UNAVAILABLE';
    }
    switch (effect) {
      case 'ACTIVATES':
        return 'SUPPORT';
      case 'CHALLENGES':
        return 'CHALLENGE';
      case 'PARTIALLY_ACTIVATES':
        return 'MIXED';
      case 'DOES_NOT_ACTIVATE':
        return 'NEUTRAL';
      case 'INSUFFICIENT_DATA':
      case 'UNKNOWN':
        return 'UNAVAILABLE';
      default:
        return 'UNAVAILABLE';
    }
  }

  // Return frozen canonical analysis
  return Object.freeze({
    ...(reportIdentityValidation ? { reportIdentityValidation } : {}),
    overallEffect: hierarchy.overallEffect,
    semanticStatus: resolveCareerDashaSemanticStatus({
      effect: hierarchy.overallEffect,
      direction: mapOverallDirectionFromEffect(hierarchy.overallEffect),
      completeness: aggregateCompleteness,
      resolutionStatus: hierarchy.resolutionStatus,
      expressionAnalysisStatus: aggregateExpressionStatus
    }),
    overallDirection: mapOverallDirectionFromEffect(hierarchy.overallEffect),
    overallStrength: mapActivationStrength(hierarchy.overallStrength),
    dominantLevel: hierarchy.dominantLevel,
    governingLevel: hierarchy.governingLevel,
    resolutionStatus: hierarchy.resolutionStatus,
    relationshipAssessment: hierarchy.relationshipAssessment,
    concurrentChallenge: hierarchy.concurrentChallenge,
    subordinateRefinements: hierarchy.subordinateRefinements,
    diagnosticCodes: Object.freeze(Array.from(new Set([
      ...(hierarchy.diagnosticCodes ?? []),
      ...(aggregateCompleteness === 'PARTIAL' ? ['C9_SEMANTIC_PARTIAL_COVERAGE'] : []),
      ...(aggregateExpressionStatus === 'UNAVAILABLE' ? ['C9_SEMANTIC_REQUIRED_ANALYSIS_UNAVAILABLE'] : [])
    ]))),
    md,
    ad,
    pd,
    evidence,
    rootEvidenceIds,
    statement,
    hierarchy
  });
}

/**
 * PBA-04 wrapper: Build canonical analysis for a selected MD/AD period.
 *
 * This function:
 * - Validates selected-period context consistency (P1)
 * - Builds mdTiming/adTiming verbatim from selectedPeriod.mahadashaNode/antardashaNode (planet/start/end exact source strings)
 * - Sets pdTiming = { planet: undefined, start: undefined, end: undefined } (explicitly unavailable)
 * - Never reads horoscope.dashaInterpretation.current/activePeriods or the dashaInterpretation input for the selected path
 * - Runs the shared assembly function
 * - Returns a frozen CareerDashaCanonicalAnalysis on success
 * - Returns undefined on validation failure (P1: discriminated failure pattern)
 *
 * @param input - The integration input containing horoscope, natal, expression, mechanismAwareInput, and selectedPeriod
 * @returns A frozen CareerDashaCanonicalAnalysis on success, undefined on validation failure
 */
export function buildSelectedCareerDashaCanonicalAnalysis(
  input: CareerDashaIntegrationInputExtended & { selectedPeriod: SelectedPeriodActivationContext }
): CareerDashaCanonicalAnalysis | undefined {
  const { selectedPeriod, natal, mechanismAwareInput } = input;

  // P1: Validate selected-period context consistency
  if (!validateSelectedPeriodContext(selectedPeriod)) {
    return undefined;
  }

  // Build timing verbatim from selected period; PD is optional for MD/AD selections.
  const selectedIdentity = getSelectedTimingIdentity(
    selectedPeriod.mahadashaNode,
    selectedPeriod.antardashaNode,
    selectedPeriod.pratyantardashaNode
  );
  const timingOverride: DashaTimingOverride = Object.freeze({
    mdTiming: Object.freeze({
      ...(selectedIdentity.state === 'CANONICAL'
        ? { periodId: selectedIdentity.mdPeriodId }
        : {}),
      planet: selectedPeriod.mahadashaNode.planet,
      start: selectedPeriod.mahadashaNode.start,
      end: selectedPeriod.mahadashaNode.end
    }),
    adTiming: Object.freeze({
      ...(selectedIdentity.state === 'CANONICAL'
        ? {
            periodId: selectedIdentity.adPeriodId,
            parentPeriodId: selectedIdentity.adParentPeriodId
          }
        : {}),
      planet: selectedPeriod.antardashaNode.planet,
      start: selectedPeriod.antardashaNode.start,
      end: selectedPeriod.antardashaNode.end
    }),
    pdTiming: Object.freeze({
      ...(selectedIdentity.state === 'CANONICAL'
        ? {
            ...(selectedIdentity.pdPeriodId !== undefined
              ? { periodId: selectedIdentity.pdPeriodId }
              : {}),
            ...(selectedIdentity.pdParentPeriodId !== undefined
              ? { parentPeriodId: selectedIdentity.pdParentPeriodId }
              : {})
          }
        : {}),
      planet: selectedPeriod.pratyantardashaNode?.planet,
      start: selectedPeriod.pratyantardashaNode?.start,
      end: selectedPeriod.pratyantardashaNode?.end
    })
  });

  // Build context with timing override (does NOT read horoscope.dashaInterpretation)
  const context = buildCareerDashaActivationContext(input, timingOverride);

  if (!context) {
    return Object.freeze({
      ...createUnavailableCareerDashaAnalysis(),
      periodIdentityState: selectedIdentity.state
    });
  }

  // Call the existing engine
  const hierarchy = resolveCareerDashaActivation(context);

  // Use shared assembly function
  return Object.freeze({
    ...assembleCareerDashaCanonicalAnalysis(hierarchy, natal, mechanismAwareInput),
    periodIdentityState: selectedIdentity.state
  });
}

/**
 * Canonical public function for C9 Dasha activation analysis.
 *
 * This function:
 * - Returns createUnavailableCareerDashaAnalysis() when no context
 * - Calls resolveCareerDashaActivation(context) from ./careerDashaActivation
 * - Builds canonical MD/AD/PD periods
 * - Aggregates evidence with deterministic identityKey
 * - Returns a frozen CareerDashaCanonicalAnalysis
 *
 * Per P2-11C Gate 3: Accepts extended input with optional mechanismAwareInput.
 * When mechanismAwareInput is present, resolves planet associations from explicit participant identities.
 * When absent, runs legacy planet-derived path with explicit limitation diagnostic.
 *
 * @param input - The integration input containing horoscope, natal, expression, and optional mechanismAwareInput
 * @returns A frozen CareerDashaCanonicalAnalysis
 */
export function buildCareerDashaAnalysis(
  input: CareerDashaIntegrationInputExtended
): CareerDashaCanonicalAnalysis {
  const dashaReport = input.dashaInterpretation ?? input.horoscope.dashaInterpretation;
  const reportIdentityValidation = validateDashaReportPeriodIdentity(dashaReport);
  const context = buildCareerDashaActivationContext(
    input,
    undefined,
    reportIdentityValidation,
    { report: dashaReport }
  );

  if (!context) {
    return createUnavailableCareerDashaAnalysis(reportIdentityValidation);
  }

  // Call the existing engine
  const hierarchy = resolveCareerDashaActivation(context);

  // Use shared assembly function
  return assembleCareerDashaCanonicalAnalysis(
    hierarchy,
    input.natal,
    input.mechanismAwareInput,
    reportIdentityValidation
  );
}
