import { synthesizeCareerFinal } from '../careerFinalSynthesis/careerFinalSynthesis';
import { classifyCw01e03OwnerAcceptance } from '../../../test/fixtures/cw01e03OwnerAcceptance';
import { YogaType, YogaCategory, YogaStrength } from '../../../engine/yoga/yogaTypes';
import { buildCareerNatalAnalysis } from '../careerNatalConvergence';
import { resolveC5SourceOccurrences, resolveC6SourceOccurrences, c6OccurrenceCoverageDiagnostics } from './careerDashaEvidenceProvenance';
import { interpretCareerLordRelationships, type CareerLordRelationshipSourceInput } from '../careerLordRelationshipSemantics';
import {
  buildCareerDashaAnalysis,
  buildCareerDashaEvidenceIdentity,
  buildCanonicalEvidence,
  buildSelectedCareerDashaCanonicalAnalysis,
  mergeCanonicalEvidenceEntries
} from './careerDashaIntegration';

import type {
  CareerDashaActivation,
  CareerDashaActivationEvidence,
  CareerDashaActivationHierarchy,
  CareerDashaEvidenceRole
} from './careerDashaActivationTypes';

import type {
  CareerDashaCanonicalEvidence
} from './careerDashaCanonicalTypes';
import {
  assessCareerDashaPeriod,
  type CareerDashaPeriodAssessment
} from './careerDashaPeriodAssessment';
import type {
  CareerDashaLinkageAssessment,
  CareerLinkageEvidenceFamily,
  CareerLinkageFamilyCoverage
} from './careerDashaLinkageTypes';

import type {
  SelectedPeriodActivationContext
} from '../../../core/analysis';

import {
  SELECTED_PERIOD_CONTEXT_VERSION,
  MD_AD_PERIOD_RESOLVER_VERSION,
  createSelectedPeriodId
} from '../../../core/analysis';

import {
  DashaSystem
} from '../../../types';

import type {
  CareerDashaIntegrationInput,
  CareerDashaIntegrationInputExtended,
  CareerDashaMechanismAwareInput
} from './careerDashaIntegration';

import {
  Planet,
  Sign
} from '../../../types';

import type {
  DashaMahadashaInterpretation,
  DashaAntardashaInterpretation,
  DashaPratyantardashaInterpretation,
  DashaPlanetActivation
} from '../../../engine/dashaInterpretation/dashaInterpretationTypes';

import type {
  CareerNatalAnalysis
} from '../careerNatalAnalysis';

import type {
  CareerExpressionAnalysis
} from '../careerExpression';
import type {
  CareerExpressionCanonicalResult
} from '../careerExpression/careerExpressionTypes';
import type {
  CareerMechanismCandidate
} from '../careerMechanism/careerMechanismTypes';

import {
  adaptMechanismExpressionToLegacy
} from '../careerExpression/mechanismExpressionToLegacyAdapter';

import type {
  CareerExpressionAnalysisResult
} from '../careerExpression/careerExpressionTypes';

import type {
  CareerManifestationMode
} from '../careerTypes';

import type {
  CareerPlanetaryRelevance
} from '../careerPlanetaryRelevance';

import {
  CareerPlanetRelevance,
  CareerPlanetRole,
  CareerPlanetRelevanceReason,
  CareerPlanetEffect,
  CareerExpressionHint
} from '../careerPlanetaryRelevance';

import type {
  CareerPlanetaryConditionResult
} from '../careerPlanetaryCondition';

import type {
  CareerStructuralReasoning
} from '../careerStructuralReasoning';

import type {
  CareerStructuralDirection,
  CareerStructuralStrength
} from '../careerStructuralReasoning';

import type {
  Horoscope
} from '../../../types';

import type {
  WeightedReasoningEvidence
} from '../../reasoning/reasoningTypes';

import {
  calculateHoroscope
} from '../../../engine/astroEngine';
import { buildDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';
import { validateDashaReportPeriodIdentity } from '../../../engine/dashaInterpretation/dashaReportIdentity';
import { encodePratyantardashaId } from '../../../core/analysis/selectedMdAdPeriod';

import {
  buildPlanetaryInfluenceTrace
} from '../../../engine/planetaryInfluence/planetaryInfluenceTrace';

import {
  CANONICAL_BIRTH_DETAILS
} from '../../../test/fixtures/canonicalChart';

// Simplified test using real engine data and minimal focused mocks
// This tests the integration layer specifically, not recreating the full C5/C6/C8 test suite

function makeMinimalNatalAnalysis(): CareerNatalAnalysis {
  return Object.freeze({
    structural: Object.freeze({
      direction: 'SUPPORT' as CareerStructuralDirection,
      strength: 'STRONG' as CareerStructuralStrength,
      primarySupport: 5,
      primaryChallenge: 0,
      supportingSupport: 3,
      supportingChallenge: 1,
      challengingSupport: 1,
      challengingChallenge: 3,
      mixedWeight: 0,
      evidence: Object.freeze([]),
      primaryEvidenceIds: Object.freeze([]),
      supportingEvidenceIds: Object.freeze([]),
      challengingEvidenceIds: Object.freeze([]),
      conflicts: Object.freeze([]),
      statement: 'Strong structural support for career.'
    } as unknown as CareerStructuralReasoning),
    relevance: Object.freeze([
      Object.freeze({
        planet: Planet.SATURN,
        relevance: 'PRIMARY' as CareerPlanetRelevance,
        roles: Object.freeze(['CAREER_LORD' as CareerPlanetRole]),
        reasons: Object.freeze(['PRIMARY_LORDSHIP' as CareerPlanetRelevanceReason]),
        effect: 'SUPPORT' as CareerPlanetEffect,
        expressionHints: Object.freeze([] as CareerExpressionHint[]),
        relatedHouses: Object.freeze([10]),
        relatedPlanets: Object.freeze([]),
        conditional: false,
        statement: 'Saturn has primary career relevance.'
      })
    ]),
    condition: Object.freeze([
      Object.freeze({
        planet: Planet.SATURN,
        relevance: 'PRIMARY' as CareerPlanetRelevance,
        condition: 'STRONG',
        dignity: 'OWN_SIGN' as any,
        affliction: 'NONE' as any,
        motion: 'DIRECT' as any,
        combustion: 'NOT_COMBUST' as any,
        beneficSupport: false,
        maleficPressure: false,
        dataAvailable: true,
        positiveFactors: Object.freeze([]),
        negativeFactors: Object.freeze([]),
        relatedHouses: Object.freeze([10]),
        relatedPlanets: Object.freeze([]),
        conditional: false,
        statement: 'Saturn is strong.'
      })
    ]),
    lordRelationships: [],
    direction: 'SUPPORT',
    strength: 'STRONG',
    evidence: [],
    conflicts: [],
    reasoningTrace: Object.freeze({
      primaryPromise: [],
      secondarySupport: [],
      modifiers: [],
      yogas: [],
      varga: [],
      dasha: [],
      transit: []
    })
  });
}

function makeMinimalExpressionAnalysis(): CareerExpressionAnalysis {
  return Object.freeze({
    expressions: [],
    analysisStatus: 'EXECUTED',
    evidenceIds: [],
    unresolvedEvidenceIds: [],
    sourceIds: [],
    ruleIds: [],
    statement: 'No expressions'
  });
}

function makeHoroscopeWithDasha(): Horoscope {
  const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
  // Add mock Dasha timing for testing
  return Object.freeze({
    ...horoscope,
    dashaInterpretation: Object.freeze({
      current: Object.freeze({
        mahadasha: Object.freeze({
          planet: Planet.SATURN,
          start: '2020-01-01',
          end: '2025-01-01'
        }),
        antardasha: Object.freeze({
          planet: Planet.JUPITER,
          start: '2020-01-01',
          end: '2022-01-01'
        }),
        pratyantardasha: Object.freeze({
          planet: Planet.MERCURY,
          start: '2020-01-01',
          end: '2021-01-01'
        })
      })
    })
  } as Horoscope);
}

function makeCanonicalActiveDashaHoroscope(): Horoscope {
  const horoscope = makeHoroscopeWithDasha();
  const report = horoscope.dashaInterpretation;
  const active = report?.current;
  if (!report || !active) {
    throw new Error('Expected active Dasha timing in the fixture.');
  }

  const mdStart = '2020-01-01T00:00:00.000Z';
  const mdEnd = '2025-01-01T00:00:00.000Z';
  const adStart = '2020-01-01T00:00:00.000Z';
  const adEnd = '2022-01-01T00:00:00.000Z';
  const pdStart = '2020-01-01T00:00:00.000Z';
  const pdEnd = '2021-01-01T00:00:00.000Z';
  const mdPeriodId = buildDashaPeriodId('MAHADASHA', active.mahadasha.planet, mdStart, mdEnd);
  const adPeriodId = buildDashaPeriodId('ANTARDASHA', active.antardasha.planet, adStart, adEnd);
  const pdPeriodId = buildDashaPeriodId(
    'PRATYANTARDASHA',
    active.pratyantardasha.planet,
    pdStart,
    pdEnd
  );
  const pratyantardasha = Object.freeze({
    ...active.pratyantardasha,
    start: pdStart,
    end: pdEnd,
    periodId: pdPeriodId,
    parentPeriodId: adPeriodId
  });
  const antardasha = Object.freeze({
    ...active.antardasha,
    start: adStart,
    end: adEnd,
    periodId: adPeriodId,
    parentPeriodId: mdPeriodId,
    pratyantardashas: Object.freeze([pratyantardasha])
  });
  const mahadasha = Object.freeze({
    ...active.mahadasha,
    start: mdStart,
    end: mdEnd,
    periodId: mdPeriodId,
    antardashas: Object.freeze([antardasha])
  });
  const canonicalActive = Object.freeze({
    ...active,
    mahadasha,
    antardasha,
    pratyantardasha
  });

  return Object.freeze({
    ...horoscope,
    dashaInterpretation: Object.freeze({
      ...report,
      mahadashas: Object.freeze([mahadasha]),
      current: canonicalActive,
      activePeriods: undefined
    })
  });
}

function makeActiveDashaHoroscopeWithoutPd(declaredPartial: boolean): Horoscope {
  const horoscope = makeCanonicalActiveDashaHoroscope();
  const report = horoscope.dashaInterpretation;
  const active = report?.current;
  if (!report || !active) {
    throw new Error('Expected canonical active Dasha timing in the fixture.');
  }

  const antardasha = Object.freeze({
    ...active.antardasha,
    pratyantardashas: Object.freeze([])
  });
  const mahadasha = Object.freeze({
    ...active.mahadasha,
    antardashas: Object.freeze([antardasha])
  });
  const current = Object.freeze({
    ...active,
    mahadasha,
    antardasha,
    pratyantardasha: undefined
  });

  return Object.freeze({
    ...horoscope,
    dashaInterpretation: Object.freeze({
      ...report,
      mahadashas: Object.freeze([mahadasha]),
      current,
      activePeriods: undefined,
      ...(declaredPartial ? { periodIdentityScope: 'PARTIAL' as const } : {})
    })
  } as Horoscope);
}

function makeHoroscopeWithPartialDasha(): Horoscope {
  const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
  // Add mock Dasha timing with missing planet for testing
  return Object.freeze({
    ...horoscope,
    dashaInterpretation: Object.freeze({
      current: Object.freeze({
        mahadasha: Object.freeze({
          planet: Planet.SATURN,
          start: '2020-01-01',
          end: '2025-01-01'
        }),
        antardasha: Object.freeze({
          // Missing planet - should NOT default to Sun
          start: '2020-01-01',
          end: '2022-01-01'
        }),
        pratyantardasha: Object.freeze({
          // Missing planet - should NOT default to Sun
          start: '2020-01-01',
          end: '2021-01-01'
        })
      })
    })
  } as Horoscope);
}

function makeMinimalNatal(): CareerNatalAnalysis {
  // Create natal evidence with correct identityKey format for the planets in Dasha
  const saturnEvidence: WeightedReasoningEvidence = Object.freeze({
    identityKey: 'CW-CAREER-NATAL-D1-SATURN_10TH_LORD-SATURN',
    evidenceId: 'natal-saturn-evidence-1',
    ruleId: 'SATURN_10TH_LORD',
    layer: 'PRIMARY_PROMISE',
    direction: 'SUPPORT',
    strength: 'STRONG',
    priority: 90,
    weight: 2.7,
    statement: 'Saturn as 10th lord in 10th house supports career',
    relatedEvidenceIds: [],
    sourceIds: ['source-1']
  });

  const jupiterEvidence: WeightedReasoningEvidence = Object.freeze({
    identityKey: 'CW-CAREER-NATAL-D1-JUPITER_7TH_LORD-JUPITER',
    evidenceId: 'natal-jupiter-evidence-1',
    ruleId: 'JUPITER_7TH_LORD',
    layer: 'PRIMARY_PROMISE',
    direction: 'SUPPORT',
    strength: 'STRONG',
    priority: 90,
    weight: 2.7,
    statement: 'Jupiter as 7th lord supports career',
    relatedEvidenceIds: [],
    sourceIds: ['source-2']
  });

  const mercuryEvidence: WeightedReasoningEvidence = Object.freeze({
    identityKey: 'CW-CAREER-NATAL-D1-MERCURY_1ST_LORD-MERCURY',
    evidenceId: 'natal-mercury-evidence-1',
    ruleId: 'MERCURY_1ST_LORD',
    layer: 'PRIMARY_PROMISE',
    direction: 'SUPPORT',
    strength: 'STRONG',
    priority: 90,
    weight: 2.7,
    statement: 'Mercury as 1st lord supports career',
    relatedEvidenceIds: [],
    sourceIds: ['source-3']
  });

  // Use a minimal natal that satisfies the type requirements
  // The actual C5/C6/C8 test suites should cover detailed semantics
  return Object.freeze({
    structural: Object.freeze({
      direction: 'SUPPORT' as CareerStructuralDirection,
      strength: 'STRONG' as CareerStructuralStrength,
      primarySupport: 5,
      primaryChallenge: 0,
      supportingSupport: 3,
      supportingChallenge: 1,
      challengingSupport: 1,
      challengingChallenge: 3,
      mixedWeight: 0,
      evidence: Object.freeze([]),
      primaryEvidenceIds: Object.freeze([]),
      supportingEvidenceIds: Object.freeze([]),
      challengingEvidenceIds: Object.freeze([]),
      conflicts: Object.freeze([]),
      statement: 'Strong structural support for career.'
    } as unknown as CareerStructuralReasoning),
    relevance: Object.freeze([
      Object.freeze({
        planet: Planet.SATURN,
        relevance: 'PRIMARY' as CareerPlanetRelevance,
        roles: Object.freeze(['CAREER_LORD' as CareerPlanetRole]),
        reasons: Object.freeze(['PRIMARY_LORDSHIP' as CareerPlanetRelevanceReason]),
        effect: 'SUPPORT' as CareerPlanetEffect,
        expressionHints: Object.freeze([] as CareerExpressionHint[]),
        relatedHouses: Object.freeze([10]),
        relatedPlanets: Object.freeze([]),
        conditional: false,
        statement: 'Saturn has primary career relevance.'
      }),
      Object.freeze({
        planet: Planet.JUPITER,
        relevance: 'PRIMARY' as CareerPlanetRelevance,
        roles: Object.freeze(['CAREER_LORD' as CareerPlanetRole]),
        reasons: Object.freeze(['PRIMARY_LORDSHIP' as CareerPlanetRelevanceReason]),
        effect: 'SUPPORT' as CareerPlanetEffect,
        expressionHints: Object.freeze([] as CareerExpressionHint[]),
        relatedHouses: Object.freeze([7]),
        relatedPlanets: Object.freeze([]),
        conditional: false,
        statement: 'Jupiter has primary career relevance.'
      }),
      Object.freeze({
        planet: Planet.MERCURY,
        relevance: 'PRIMARY' as CareerPlanetRelevance,
        roles: Object.freeze(['CAREER_LORD' as CareerPlanetRole]),
        reasons: Object.freeze(['PRIMARY_LORDSHIP' as CareerPlanetRelevanceReason]),
        effect: 'SUPPORT' as CareerPlanetEffect,
        expressionHints: Object.freeze([] as CareerExpressionHint[]),
        relatedHouses: Object.freeze([1]),
        relatedPlanets: Object.freeze([]),
        conditional: false,
        statement: 'Mercury has primary career relevance.'
      })
    ]) as readonly CareerPlanetaryRelevance[],
    condition: Object.freeze([]) as readonly CareerPlanetaryConditionResult[],
    lordRelationships: Object.freeze([]),
    direction: 'SUPPORT',
    strength: 'STRONG',
    evidence: Object.freeze([saturnEvidence, jupiterEvidence, mercuryEvidence]),
    conflicts: Object.freeze([]),
    reasoningTrace: Object.freeze({
      primaryPromise: Object.freeze([saturnEvidence, jupiterEvidence, mercuryEvidence]),
      secondarySupport: Object.freeze([]),
      modifiers: Object.freeze([]),
      yogas: Object.freeze([]),
      varga: Object.freeze([]),
      dasha: Object.freeze([]),
      transit: Object.freeze([])
    })
  });
}

function makeMinimalExpression(): CareerExpressionAnalysis {
  return Object.freeze({
    expressions: Object.freeze([]),
    statement: 'No expressions available.',
    analysisStatus: 'EXECUTED'
  });
}

function makeConditionResult(
  planet: Planet,
  assessment: NonNullable<CareerPlanetaryConditionResult['assessment']>
): CareerPlanetaryConditionResult {
  return Object.freeze({
    planet,
    relevance: 'PRIMARY',
    condition: 'MODERATE',
    dignity: 'OWN_SIGN',
    affliction: 'NONE',
    motion: 'DIRECT',
    combustion: 'NOT_COMBUST',
    positiveFactors: Object.freeze([]),
    negativeFactors: Object.freeze([]),
    relatedPlanets: Object.freeze([]),
    conditional: false,
    assessment,
    assessmentDetails: Object.freeze({
      status: assessment,
      missingFactors: Object.freeze([])
    }),
    statement: 'C6 convergence fixture.'
  });
}

function makeInput(overrides: Partial<CareerDashaIntegrationInput> = {}): CareerDashaIntegrationInput {
  return Object.freeze({
    horoscope: makeHoroscopeWithDasha(),
    natal: makeMinimalNatal(),
    expression: makeMinimalExpression(),
    ...overrides
  });
}

function makeCanonicalExpressionInput(
  qualificationStatuses: readonly (
    | 'CANDIDATE'
    | 'QUALIFIED'
    | 'UNRESOLVED'
    | 'NOT_APPLICABLE'
  )[]
): {
  readonly canonicalExpression: CareerExpressionCanonicalResult;
  readonly mechanismCandidates: readonly CareerMechanismCandidate[];
} {
  const mechanismCandidate: CareerMechanismCandidate = Object.freeze({
    candidateId: 'MECH_SATURN_RESEARCH',
    patternId: 'PATTERN_SATURN_RESEARCH',
    mechanismType: 'RESEARCH',
    pathway: 'PATTERN',
    evidence: Object.freeze([]),
    provenance: Object.freeze({
      patternIds: Object.freeze(['PATTERN_SATURN_RESEARCH']),
      relationshipIds: Object.freeze([]),
      participantIds: Object.freeze(['PLANET:SATURN' as const]),
      evidenceIds: Object.freeze([]),
      sourceStages: Object.freeze(['PATTERN' as const])
    }),
    explanation: 'Saturn research expression candidate.'
  });
  const expressions: CareerExpressionCanonicalResult['expressions'] =
    qualificationStatuses.map((qualificationStatus, index) => {
      const expressionId = `EXPR_SATURN_RESEARCH_${index + 1}`;
      const qualificationProvenance = {
        candidateId: mechanismCandidate.candidateId,
        sourceMechanismIds: Object.freeze([mechanismCandidate.candidateId]),
        ruleIds: Object.freeze(qualificationStatus === 'QUALIFIED' ? ['QUALIFY_RESEARCH'] : []),
        sourceEvidenceIds: Object.freeze([]),
        participantIds: Object.freeze(['PLANET:SATURN' as const])
      };
      return {
        expressionId,
        expressionType: 'RESEARCH_WORK',
        sourceMechanismIds: Object.freeze([mechanismCandidate.candidateId]),
        mechanismTypes: Object.freeze(['RESEARCH']),
        status: 'CANDIDATE',
        pathway: 'PATTERN',
        evidence: Object.freeze([{
          evidenceId: `EVIDENCE_${expressionId}`,
          sourceMechanismId: mechanismCandidate.candidateId,
          sourceEvidenceIds: Object.freeze([]),
          ruleId: 'MAP_RESEARCH_WORK',
          role: 'ESTABLISHING'
        }]),
        provenance: Object.freeze({
          mechanismIds: Object.freeze([mechanismCandidate.candidateId]),
          houseIds: Object.freeze([]),
          patternIds: Object.freeze([mechanismCandidate.patternId]),
          relationshipIds: Object.freeze([]),
          evidenceIds: Object.freeze([]),
          sourceStages: Object.freeze(['PATTERN'])
        }),
        qualificationStatus,
        direction: qualificationStatus === 'QUALIFIED' ? 'SUPPORTED' : 'UNAVAILABLE',
        strength: qualificationStatus === 'QUALIFIED' ? 'STRONG' : 'UNAVAILABLE',
        qualification: qualificationStatus === 'QUALIFIED'
          ? {
              qualificationStatus,
              ruleIds: Object.freeze(['QUALIFY_RESEARCH']),
              provenance: Object.freeze({
                ...qualificationProvenance,
                mechanismId: mechanismCandidate.candidateId
              })
            }
          : qualificationStatus === 'CANDIDATE'
            ? {
                qualificationStatus,
                ruleIds: Object.freeze([]),
                provenance: Object.freeze(qualificationProvenance)
              }
            : {
              qualificationStatus,
              ruleIds: Object.freeze([]),
              provenance: Object.freeze(qualificationProvenance)
            },
        trace: Object.freeze([])
      };
    });

  return Object.freeze({
    canonicalExpression: Object.freeze({
      expressions: Object.freeze(expressions),
      status: 'COMPLETE',
      sourceMechanismIds: Object.freeze(
        qualificationStatuses.length > 0 ? [mechanismCandidate.candidateId] : []
      ),
      missingInputs: Object.freeze([]),
      unmappedMechanismTypes: Object.freeze([]),
      provenance: Object.freeze({
        mechanismIds: Object.freeze(
          qualificationStatuses.length > 0 ? [mechanismCandidate.candidateId] : []
        ),
        houseIds: Object.freeze([]),
        patternIds: Object.freeze(
          qualificationStatuses.length > 0 ? [mechanismCandidate.patternId] : []
        ),
        relationshipIds: Object.freeze([]),
        evidenceIds: Object.freeze([]),
        sourceStages: Object.freeze(['PATTERN'])
      })
    }),
    mechanismCandidates: Object.freeze([mechanismCandidate])
  });
}

function stripPeriodIdentity<T extends { readonly periodId?: string; readonly parentPeriodId?: string }>(
  node: T
): Omit<T, 'periodId' | 'parentPeriodId'> {
  const { periodId: _periodId, parentPeriodId: _parentPeriodId, ...withoutIdentity } = node;
  return withoutIdentity;
}

function makeLegacyDashaReport(
  report: NonNullable<Horoscope['dashaInterpretation']>
): NonNullable<Horoscope['dashaInterpretation']> {
  const mahadashas = (report.mahadashas ?? []).map((md: DashaMahadashaInterpretation) => ({
    ...stripPeriodIdentity(md),
    antardashas: (md.antardashas ?? []).map((ad: DashaAntardashaInterpretation) => ({
      ...stripPeriodIdentity(ad),
      pratyantardashas: (ad.pratyantardashas ?? [])
        .map((pd: DashaPratyantardashaInterpretation) => stripPeriodIdentity(pd))
    }))
  }));
  const current = report.current
    ? {
        ...report.current,
        mahadasha: {
          ...stripPeriodIdentity(report.current.mahadasha),
          antardashas: (report.current.mahadasha.antardashas ?? []).map((ad: DashaAntardashaInterpretation) => ({
            ...stripPeriodIdentity(ad),
            pratyantardashas: (ad.pratyantardashas ?? []).map(stripPeriodIdentity)
          }))
        },
        antardasha: {
          ...stripPeriodIdentity(report.current.antardasha),
          pratyantardashas: (report.current.antardasha.pratyantardashas ?? [])
            .map(stripPeriodIdentity)
        },
        pratyantardasha: report.current.pratyantardasha
          ? stripPeriodIdentity(report.current.pratyantardasha)
          : undefined
      }
    : undefined;

  return Object.freeze({
    ...report,
    mahadashas: Object.freeze(mahadashas),
    current: current ? Object.freeze(current) : undefined,
    activePeriods: undefined
  });
}

function makeInputForReport(
  dashaInterpretation: Horoscope['dashaInterpretation']
): CareerDashaIntegrationInput {
  const base = makeInput();
  const horoscope = Object.freeze({
    ...base.horoscope,
    dashaInterpretation
  });
  return makeInput({ horoscope, dashaInterpretation });
}

/**
 * Helper to create a full SelectedPeriodActivationContext fixture matching PBA-03 type.
 */
function makeSelectedPeriod(overrides: Partial<SelectedPeriodActivationContext> = {}): SelectedPeriodActivationContext {
  // Create minimal but valid DashaMahadashaInterpretation and DashaAntardashaInterpretation nodes
  const mahadashaNode: DashaMahadashaInterpretation = Object.freeze({
    planet: Planet.SATURN,
    start: '2020-01-01',
    end: '2025-01-01',
    natal: Object.freeze({
      planet: Planet.SATURN,
      dignity: 'OWN_SIGN' as any,
      strength: 'STRONG' as any,
      activation: 'ACTIVE' as any
    } as any),
    antardashas: Object.freeze([]),
    evidence: Object.freeze([]),
    confidence: 'HIGH' as any
  });

  const antardashaNode: DashaAntardashaInterpretation = Object.freeze({
    planet: Planet.JUPITER,
    start: '2020-01-01',
    end: '2022-01-01',
    natal: Object.freeze({
      planet: Planet.JUPITER,
      dignity: 'OWN_SIGN' as any,
      strength: 'STRONG' as any,
      activation: 'ACTIVE' as any
    } as any),
    pratyantardashas: Object.freeze([]),
    evidence: Object.freeze([]),
    confidence: 'HIGH' as any
  });

  const mahadashaId = 'md-saturn-2020-2025';
  const antardashaId = 'ad-jupiter-2020-2022';

  return Object.freeze({
    contextVersion: SELECTED_PERIOD_CONTEXT_VERSION,
    dashaSystem: DashaSystem.VIMSHOTTARI,
    level: 'MD_AD',
    selectedPeriodId: createSelectedPeriodId(mahadashaId, antardashaId),
    resolverVersion: MD_AD_PERIOD_RESOLVER_VERSION,
    analysisAsOf: '2021-06-15',
    temporalRelation: 'CURRENT',
    intervalSemantics: '[start,end)',
    interval: Object.freeze({
      start: '2020-01-01',
      end: '2022-01-01'
    }),
    mahadasha: Object.freeze({
      id: mahadashaId,
      planet: Planet.SATURN,
      start: '2020-01-01',
      end: '2025-01-01'
    }),
    antardasha: Object.freeze({
      id: antardashaId,
      mahadashaId,
      planet: Planet.JUPITER,
      start: '2020-01-01',
      end: '2022-01-01'
    }),
    mahadashaNode,
    antardashaNode,
    periodIdentity: {
      mahadasha: { id: mahadashaId, system: 'LEGACY_RESOLVER_ID' as const },
      antardasha: { id: antardashaId, system: 'LEGACY_RESOLVER_ID' as const }
    },
    ...overrides
  });
}

function makeSelectedPeriodWithCanonicalIds(options: {
  readonly mdPeriodId?: string;
  readonly adPeriodId?: string;
} = {}): SelectedPeriodActivationContext {
  const selectedPeriod = makeSelectedPeriod();
  const mdStart = '2020-01-01T00:00:00.000Z';
  const mdEnd = '2025-01-01T00:00:00.000Z';
  const adStart = '2020-01-01T00:00:00.000Z';
  const adEnd = '2022-01-01T00:00:00.000Z';
  const mdPeriodId = options.mdPeriodId ?? buildDashaPeriodId(
    'MAHADASHA',
    selectedPeriod.mahadashaNode.planet,
    mdStart,
    mdEnd
  );
  const adPeriodId = options.adPeriodId ?? buildDashaPeriodId(
    'ANTARDASHA',
    selectedPeriod.antardashaNode.planet,
    adStart,
    adEnd
  );

  return Object.freeze({
    ...selectedPeriod,
    interval: Object.freeze({ start: adStart, end: adEnd }),
    mahadasha: Object.freeze({ ...selectedPeriod.mahadasha, start: mdStart, end: mdEnd }),
    antardasha: Object.freeze({ ...selectedPeriod.antardasha, start: adStart, end: adEnd }),
    mahadashaNode: Object.freeze({
      ...selectedPeriod.mahadashaNode,
      start: mdStart,
      end: mdEnd,
      periodId: mdPeriodId
    }),
    antardashaNode: Object.freeze({
      ...selectedPeriod.antardashaNode,
      start: adStart,
      end: adEnd,
      periodId: adPeriodId,
      parentPeriodId: mdPeriodId
    }),
    periodIdentity: {
      ...selectedPeriod.periodIdentity,
      mahadasha: { ...selectedPeriod.periodIdentity.mahadasha, periodId: mdPeriodId },
      antardasha: {
        ...selectedPeriod.periodIdentity.antardasha,
        periodId: adPeriodId,
        parentPeriodId: mdPeriodId
      }
    }
  });
}

function makeSelectedPeriodWithCanonicalPd(): SelectedPeriodActivationContext {
  const selectedPeriod = makeSelectedPeriodWithCanonicalIds();
  const mdPeriodId = selectedPeriod.mahadashaNode.periodId!;
  const adPeriodId = selectedPeriod.antardashaNode.periodId!;
  const pdStart = '2020-01-01T00:00:00.000Z';
  const pdEnd = '2021-01-01T00:00:00.000Z';
  const pdPeriodId = buildDashaPeriodId(
    'PRATYANTARDASHA',
    Planet.MERCURY,
    pdStart,
    pdEnd
  );
  const natal: DashaPlanetActivation = Object.freeze({
    planet: Planet.MERCURY,
    house: 1,
    sign: Sign.ARIES,
    ownedHouses: Object.freeze([]),
    functionalRoles: Object.freeze([]),
    castAspects: Object.freeze([]),
    receivedAspects: Object.freeze([]),
    yogaParticipation: Object.freeze([]),
    houseEvidence: Object.freeze([]),
    evidence: Object.freeze([])
  });
  const pratyantardashaNode: DashaPratyantardashaInterpretation = Object.freeze({
    planet: Planet.MERCURY,
    start: pdStart,
    end: pdEnd,
    periodId: pdPeriodId,
    parentPeriodId: adPeriodId,
    natal,
    evidence: Object.freeze([]),
    confidence: 'HIGH'
  });
  const antardashaNode = selectedPeriod.antardashaNode;
  const pratyantardashaId = encodePratyantardashaId(
    Planet.MERCURY,
    pdStart,
    pdEnd,
    selectedPeriod.antardasha.id
  );

  return Object.freeze({
    ...selectedPeriod,
    level: 'MD_AD_PD',
    selectedPeriodId: createSelectedPeriodId(
      selectedPeriod.mahadasha.id,
      selectedPeriod.antardasha.id,
      pratyantardashaId
    ),
    mahadashaNode: Object.freeze({
      ...selectedPeriod.mahadashaNode,
      periodId: mdPeriodId
    }),
    antardashaNode: Object.freeze({
      ...antardashaNode,
      pratyantardashas: Object.freeze([pratyantardashaNode])
    }),
    pratyantardashaNode
  });
}

describe('C9 Dasha Integration', () => {
  describe('PR-3 canonical expression qualification', () => {
    it('reports candidate-only expressions without changing expression-path verdicts', () => {
      const candidateInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const natal = makeMinimalNatalAnalysis();
      const adaptedExpression = adaptMechanismExpressionToLegacy(
        candidateInput.canonicalExpression,
        candidateInput.mechanismCandidates
      );
      const candidateResult = buildCareerDashaAnalysis(makeInput({
        ...candidateInput,
        natal,
        expression: makeMinimalExpression()
      }));
      const noQualificationProvenance = buildCareerDashaAnalysis(makeInput({
        natal,
        expression: adaptedExpression
      }));
      const candidateActivation = candidateResult.hierarchy?.md;
      const baselineActivation = noQualificationProvenance.hierarchy?.md;
      if (!candidateActivation || !baselineActivation) {
        throw new Error('Expected MD activation hierarchy for canonical expression input.');
      }

      expect(candidateActivation.diagnostics).toContain('C9_EXPRESSION_CANDIDATE_ONLY');
      expect(baselineActivation.diagnostics).not.toContain('C9_EXPRESSION_CANDIDATE_ONLY');
      expect(candidateActivation.effect).toBe(baselineActivation.effect);
      expect(candidateResult.semanticStatus).toBe(noQualificationProvenance.semanticStatus);
      expect(candidateResult.md.semanticStatus).toBe(noQualificationProvenance.md.semanticStatus);
      expect(candidateActivation.direction).toBe(baselineActivation.direction);
      expect(candidateActivation.strength).toBe(baselineActivation.strength);
      expect(candidateActivation.activationEligibility).toBe(
        baselineActivation.activationEligibility
      );
      expect(candidateActivation.diagnostics?.filter(
        diagnostic => diagnostic !== 'C9_EXPRESSION_CANDIDATE_ONLY'
      )).toEqual(baselineActivation.diagnostics);
      expect(candidateActivation.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' }
      ]);
      const candidateEvidence = candidateResult.evidence.find(
        item => item.level === 'MD' &&
          item.provenance.expressionQualificationStatuses?.length
      );
      expect(candidateEvidence?.provenance.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' }
      ]);
      expect(candidateEvidence?.provenance.expressionQualificationStatuses)
        .not.toContainEqual(expect.objectContaining({ qualificationStatus: 'QUALIFIED' }));
    });

    it.each([
      ...(['CANDIDATE', 'QUALIFIED', 'UNRESOLVED', 'NOT_APPLICABLE'] as const).flatMap(
        qualificationStatus => [
          {
            name: `${qualificationStatus} with resolved mechanism attribution`,
            qualificationStatus,
            attribution: 'RESOLVED',
            attributed: true
          },
          {
            name: `${qualificationStatus} with unknown mechanism and direct adapted attribution`,
            qualificationStatus,
            attribution: 'UNKNOWN_WITH_DIRECT',
            attributed: true
          },
          {
            name: `${qualificationStatus} with unknown mechanism and no direct attribution`,
            qualificationStatus,
            attribution: 'UNKNOWN_WITHOUT_DIRECT',
            attributed: false
          }
        ]
      ),
      {
        name: 'unknown plus resolved mechanism keeps direct adapted attribution',
        qualificationStatus: 'CANDIDATE' as const,
        attribution: 'UNKNOWN_WITH_RESOLVED_DIRECT' as const,
        attributed: true
      },
      {
        name: 'empty expression identity is traced and not attributed',
        qualificationStatus: 'CANDIDATE' as const,
        attribution: 'MISSING_EXPRESSION_ID' as const,
        attributed: false
      },
      {
        name: 'non-planet participant is traced and not attributed',
        qualificationStatus: 'CANDIDATE' as const,
        attribution: 'UNRESOLVED_PARTICIPANT' as const,
        attributed: false
      }
    ])('15-case attribution matrix: $name', testCase => {
      const expressionInput = makeCanonicalExpressionInput([testCase.qualificationStatus]);
      const originalExpression = expressionInput.canonicalExpression.expressions[0];
      const originalMechanism = expressionInput.mechanismCandidates[0];
      const unknownMechanismId = 'UNKNOWN_MATRIX_MECHANISM';
      const sourceMechanismIds = testCase.attribution === 'UNKNOWN_WITH_DIRECT' ||
          testCase.attribution === 'UNKNOWN_WITHOUT_DIRECT'
        ? [unknownMechanismId]
        : testCase.attribution === 'UNKNOWN_WITH_RESOLVED_DIRECT'
          ? [originalMechanism.candidateId, unknownMechanismId]
          : [originalMechanism.candidateId];
      const evidenceMechanismId = testCase.attribution === 'UNKNOWN_WITHOUT_DIRECT'
        ? unknownMechanismId
        : testCase.attribution === 'UNKNOWN_WITH_RESOLVED_DIRECT'
          ? originalMechanism.candidateId
          : originalExpression.evidence[0].sourceMechanismId;
      const expressionId = testCase.attribution === 'MISSING_EXPRESSION_ID'
        ? ''
        : originalExpression.expressionId;
      const canonicalExpression: CareerExpressionCanonicalResult = Object.freeze({
        ...expressionInput.canonicalExpression,
        expressions: Object.freeze([Object.freeze({
          ...originalExpression,
          expressionId,
          sourceMechanismIds: Object.freeze(sourceMechanismIds),
          evidence: Object.freeze([Object.freeze({
            ...originalExpression.evidence[0],
            sourceMechanismId: evidenceMechanismId
          })])
        })])
      });
      const mechanismCandidates = testCase.attribution === 'UNRESOLVED_PARTICIPANT'
        ? Object.freeze([Object.freeze({
            ...originalMechanism,
            provenance: Object.freeze({
              ...originalMechanism.provenance,
              participantIds: Object.freeze([
                'HOUSE:10' as unknown as CareerMechanismCandidate['provenance']['participantIds'][number]
              ])
            })
          })])
        : expressionInput.mechanismCandidates;
      const result = buildCareerDashaAnalysis(makeInput({
        canonicalExpression,
        mechanismCandidates,
        natal: makeMinimalNatalAnalysis(),
        expression: makeMinimalExpression()
      }));
      const hasSaturnQualification = result.hierarchy?.md.expressionQualificationStatuses
        ?.some(status => status.expressionId === expressionId);
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];

      expect(Boolean(hasSaturnQualification)).toBe(testCase.attributed);
      if (testCase.attribution === 'UNKNOWN_WITH_DIRECT' ||
        testCase.attribution === 'UNKNOWN_WITHOUT_DIRECT' ||
        testCase.attribution === 'UNKNOWN_WITH_RESOLVED_DIRECT') {
        expect(traceEntries).toEqual(expect.arrayContaining([
          expect.stringContaining(unknownMechanismId)
        ]));
      }
      if (testCase.attribution === 'MISSING_EXPRESSION_ID') {
        expect(traceEntries).toEqual(expect.arrayContaining([
          expect.stringContaining('missing a non-empty expressionId')
        ]));
      }
      if (testCase.attribution === 'UNRESOLVED_PARTICIPANT') {
        expect(traceEntries).toEqual(expect.arrayContaining([
          expect.stringContaining('does not resolve to a planet')
        ]));
      }
    });

    it('traces disagreement between canonical and adapted planet attribution', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const jupiterMechanism: CareerMechanismCandidate = Object.freeze({
        ...expressionInput.mechanismCandidates[0],
        candidateId: 'MECH_JUPITER',
        provenance: Object.freeze({
          ...expressionInput.mechanismCandidates[0].provenance,
          participantIds: Object.freeze(['PLANET:JUPITER' as const])
        })
      });
      const original = expressionInput.canonicalExpression.expressions[0];
      const canonicalExpression: CareerExpressionCanonicalResult = Object.freeze({
        ...expressionInput.canonicalExpression,
        expressions: Object.freeze([Object.freeze({
          ...original,
          evidence: Object.freeze([Object.freeze({
            ...original.evidence[0],
            sourceMechanismId: jupiterMechanism.candidateId
          })])
        })])
      });
      const result = buildCareerDashaAnalysis(makeInput({
        canonicalExpression,
        mechanismCandidates: Object.freeze([
          ...expressionInput.mechanismCandidates,
          jupiterMechanism
        ]),
        natal: makeMinimalNatal(),
        expression: makeMinimalExpression()
      }));
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];

      expect(traceEntries).toEqual(expect.arrayContaining([
        expect.stringContaining('Canonical mechanism attribution and adapted-expression attribution disagree')
      ]));
      expect(result.hierarchy?.md.expressionQualificationStatuses).toEqual([
        { expressionId: original.expressionId, qualificationStatus: 'CANDIDATE' }
      ]);
      expect(result.hierarchy?.ad.expressionQualificationStatuses).toBeUndefined();
    });

    it('keeps resolved mechanism attribution when another source mechanism is unknown', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const original = expressionInput.canonicalExpression.expressions[0];
      const unknownMechanismId = 'UNKNOWN_PARTIAL_MECHANISM';
      const canonicalExpression: CareerExpressionCanonicalResult = Object.freeze({
        ...expressionInput.canonicalExpression,
        expressions: Object.freeze([Object.freeze({
          ...original,
          sourceMechanismIds: Object.freeze([
            'MECH_SATURN_RESEARCH',
            unknownMechanismId
          ]),
          evidence: Object.freeze([Object.freeze({
            ...original.evidence[0],
            sourceMechanismId: unknownMechanismId
          })])
        })])
      });
      const result = buildCareerDashaAnalysis(makeInput({
        canonicalExpression,
        mechanismCandidates: expressionInput.mechanismCandidates,
        natal: makeMinimalNatalAnalysis(),
        expression: makeMinimalExpression()
      }));
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];

      expect(result.hierarchy?.md.expressionQualificationStatuses).toEqual([
        { expressionId: original.expressionId, qualificationStatus: 'CANDIDATE' }
      ]);
      expect(traceEntries).toEqual(expect.arrayContaining([
        expect.stringContaining(unknownMechanismId),
        expect.stringContaining('partial mechanism attribution')
      ]));
    });

    it('supplements partial canonical attribution with adapted planets and traces the partial result', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const jupiterMechanism: CareerMechanismCandidate = Object.freeze({
        ...expressionInput.mechanismCandidates[0],
        candidateId: 'MECH_JUPITER_PARTIAL',
        provenance: Object.freeze({
          ...expressionInput.mechanismCandidates[0].provenance,
          participantIds: Object.freeze(['PLANET:JUPITER' as const])
        })
      });
      const original = expressionInput.canonicalExpression.expressions[0];
      const unknownMechanismId = 'UNKNOWN_PARTIAL_SUPPLEMENT_MECHANISM';
      const canonicalExpression: CareerExpressionCanonicalResult = Object.freeze({
        ...expressionInput.canonicalExpression,
        expressions: Object.freeze([Object.freeze({
          ...original,
          sourceMechanismIds: Object.freeze([
            'MECH_SATURN_RESEARCH',
            unknownMechanismId
          ]),
          evidence: Object.freeze([Object.freeze({
            ...original.evidence[0],
            sourceMechanismId: jupiterMechanism.candidateId
          })])
        })])
      });
      const result = buildCareerDashaAnalysis(makeInput({
        canonicalExpression,
        mechanismCandidates: Object.freeze([
          ...expressionInput.mechanismCandidates,
          jupiterMechanism
        ]),
        natal: makeMinimalNatal(),
        expression: makeMinimalExpression()
      }));
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];
      const qualification = {
        expressionId: original.expressionId,
        qualificationStatus: 'CANDIDATE'
      };

      expect(result.hierarchy?.md.expressionQualificationStatuses).toEqual([qualification]);
      expect(result.hierarchy?.ad.expressionQualificationStatuses).toEqual([qualification]);
      expect(traceEntries).toEqual(expect.arrayContaining([
        expect.stringContaining(unknownMechanismId),
        expect.stringContaining(
          `Expression "${original.expressionId}" has partial mechanism attribution`
        )
      ]));
    });

    it('does not attribute a known mechanism with no planetary participants', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const mechanismCandidates = Object.freeze([Object.freeze({
        ...expressionInput.mechanismCandidates[0],
        provenance: Object.freeze({
          ...expressionInput.mechanismCandidates[0].provenance,
          participantIds: Object.freeze([])
        })
      })]);
      const result = buildCareerDashaAnalysis(makeInput({
        ...expressionInput,
        mechanismCandidates,
        natal: makeMinimalNatalAnalysis(),
        expression: makeMinimalExpression()
      }));
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];

      expect(result.hierarchy?.md.expressionQualificationStatuses).toBeUndefined();
      expect(traceEntries).toEqual(expect.arrayContaining([
        expect.stringContaining('has no planetary participants')
      ]));
    });

    it('attributes valid participants and traces invalid participants on the same mechanism', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const mechanismCandidates = Object.freeze([Object.freeze({
        ...expressionInput.mechanismCandidates[0],
        provenance: Object.freeze({
          ...expressionInput.mechanismCandidates[0].provenance,
          participantIds: Object.freeze([
            'PLANET:SATURN' as const,
            'HOUSE:10' as unknown as CareerMechanismCandidate['provenance']['participantIds'][number]
          ])
        })
      })]);
      const result = buildCareerDashaAnalysis(makeInput({
        ...expressionInput,
        mechanismCandidates,
        natal: makeMinimalNatalAnalysis(),
        expression: makeMinimalExpression()
      }));
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];

      expect(result.hierarchy?.md.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' }
      ]);
      expect(traceEntries).toEqual(expect.arrayContaining([
        expect.stringContaining('Participant "HOUSE:10"'),
        expect.stringContaining('does not resolve to a planet')
      ]));
    });

    it('traces participant IDs excluded from the named Dasha adaptation projection', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const mechanismCandidates = Object.freeze([Object.freeze({
        ...expressionInput.mechanismCandidates[0],
        provenance: Object.freeze({
          ...expressionInput.mechanismCandidates[0].provenance,
          participantIds: Object.freeze([
            'HOUSE:10' as unknown as CareerMechanismCandidate['provenance']['participantIds'][number]
          ])
        })
      })]);
      const result = buildCareerDashaAnalysis(makeInput({
        ...expressionInput,
        mechanismCandidates,
        natal: makeMinimalNatalAnalysis(),
        expression: makeMinimalExpression()
      }));
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];

      expect(traceEntries).toEqual(expect.arrayContaining([
        expect.stringContaining('Dasha adaptation excluded non-planet participant "HOUSE:10"'),
        expect.stringContaining('attribution validation retains original provenance')
      ]));
    });

    it('does not turn candidate qualification into positive expression evidence', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const result = buildCareerDashaAnalysis(makeInput({
        ...expressionInput,
        natal: makeMinimalNatalAnalysis(),
        expression: makeMinimalExpression()
      }));
      const expressionEvidence = result.hierarchy?.md.evidence.filter(
        item => item.role === 'EXPRESSION'
      ) ?? [];

      expect(expressionEvidence.length).toBeGreaterThan(0);
      expect(expressionEvidence.every(item => item.direction === 'UNAVAILABLE')).toBe(true);
      expect(expressionEvidence.flatMap(item => item.expressionEvidenceIds))
        .not.toContain('MECH_SATURN_RESEARCH');
    });

    it('does not fabricate mechanism occurrence ownership from opaque input strings', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        ...makeInput({
          ...expressionInput,
          natal: makeMinimalNatalAnalysis(),
          expression: makeMinimalExpression()
        }),
        mechanismAwareInput: Object.freeze({
          mechanismId: 'MECH_SATURN_RESEARCH',
          participantIds: Object.freeze(['PLANET:SATURN']),
          sourceEvidenceIds: Object.freeze(['MECHANISM_SOURCE_EVIDENCE_1']),
          ruleIds: Object.freeze([])
        })
      });
      const result = buildCareerDashaAnalysis(input);
      const activation = result.hierarchy?.md;
      const activationEvidence = activation?.evidence.find(item => item.role === 'ACTIVATION');

      expect(activation?.expressionEvidenceIds).not.toContain('MECH_SATURN_RESEARCH');
      expect(activation?.expressionEvidenceIds).not.toContain('MECHANISM_SOURCE_EVIDENCE_1');
      expect(activationEvidence?.mechanismSourceEvidenceIds ?? []).toEqual([]);
      expect(activationEvidence?.expressionEvidenceIds)
        .not.toContain('MECHANISM_SOURCE_EVIDENCE_1');
    });

    it('emits identical candidate qualification semantics at MD, AD, and PD', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const mechanismCandidate: CareerMechanismCandidate = Object.freeze({
        ...expressionInput.mechanismCandidates[0],
        provenance: Object.freeze({
          ...expressionInput.mechanismCandidates[0].provenance,
          participantIds: Object.freeze([
            'PLANET:SATURN' as const,
            'PLANET:JUPITER' as const,
            'PLANET:MERCURY' as const
          ])
        })
      });
      const result = buildCareerDashaAnalysis(makeInput({
        canonicalExpression: expressionInput.canonicalExpression,
        mechanismCandidates: Object.freeze([mechanismCandidate]),
        natal: makeMinimalNatal(),
        expression: makeMinimalExpression()
      }));
      const levels = [
        result.hierarchy?.md,
        result.hierarchy?.ad,
        result.hierarchy?.pd
      ];

      expect(levels.every(level =>
        JSON.stringify(level?.expressionQualificationStatuses) === JSON.stringify([
          { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' }
        ]) &&
        level?.diagnostics?.includes('C9_EXPRESSION_CANDIDATE_ONLY')
      )).toBe(true);
      expect(new Set(levels.map(level => level?.expressionQualificationStatuses?.[0]?.qualificationStatus)))
        .toEqual(new Set(['CANDIDATE']));
    });

    it('merges candidate expressions into mechanism-aware planet contexts', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        ...makeInput({
          ...expressionInput,
          natal: makeMinimalNatalAnalysis()
        }),
        mechanismAwareInput: Object.freeze({
          mechanismId: 'MECH_SATURN_RESEARCH',
          participantIds: Object.freeze(['PLANET:SATURN']),
          sourceEvidenceIds: Object.freeze([]),
          ruleIds: Object.freeze([])
        })
      });
      const result = buildCareerDashaAnalysis(input);
      const activation = result.hierarchy?.md;
      if (!activation) {
        throw new Error('Expected MD activation for mechanism-aware canonical expression input.');
      }

      expect(activation.expressionEvidenceCount).toBeGreaterThan(0);
      expect(activation.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' }
      ]);
      expect(activation.diagnostics).toContain('C9_EXPRESSION_CANDIDATE_ONLY');
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.source)
        .toBe('MECHANISM_AWARE_PARTICIPANTS');
    });

    it.each(['UNRESOLVED', 'NOT_APPLICABLE'] as const)(
      'does not diagnose %s expressions as candidate-only',
      qualificationStatus => {
        const expressionInput = makeCanonicalExpressionInput([qualificationStatus]);
        const result = buildCareerDashaAnalysis(makeInput({
          ...expressionInput,
          natal: makeMinimalNatalAnalysis()
        }));

        expect(result.hierarchy?.md.diagnostics)
          .not.toContain('C9_EXPRESSION_CANDIDATE_ONLY');
        expect(result.hierarchy?.md.expressionQualificationStatuses).toEqual([
          { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus }
        ]);
        // The diagnostic attribution is retained, but no invalid expression
        // participates in active period evidence, including the legacy channel.
        expect(result.md.expressionEvidenceCount ?? 0).toBe(0);
      }
    );

    it('traces unknown mechanism attribution when no direct planet evidence exists', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const canonicalExpression = Object.freeze({
        ...expressionInput.canonicalExpression,
        sourceMechanismIds: Object.freeze(['UNKNOWN_MECHANISM']),
        expressions: Object.freeze(expressionInput.canonicalExpression.expressions.map(item =>
          Object.freeze({
            ...item,
            sourceMechanismIds: Object.freeze(['UNKNOWN_MECHANISM']),
            evidence: Object.freeze(item.evidence.map(evidence =>
              Object.freeze({
                ...evidence,
                sourceMechanismId: 'UNKNOWN_MECHANISM'
              })
            ))
          })
        ))
      });
      const result = buildCareerDashaAnalysis(makeInput({
        ...expressionInput,
        canonicalExpression,
        natal: makeMinimalNatalAnalysis()
      }));

      expect(result.md.expressionEvidenceCount ?? 0).toBe(0);
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries)
        .toEqual(expect.arrayContaining([
          expect.stringContaining('Unknown mechanism candidate "UNKNOWN_MECHANISM"')
        ]));
    });

    it('uses direct planet evidence while skipping an unknown mechanism attribution', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const canonicalExpression = Object.freeze({
        ...expressionInput.canonicalExpression,
        sourceMechanismIds: Object.freeze(['UNKNOWN_MECHANISM']),
        expressions: Object.freeze(expressionInput.canonicalExpression.expressions.map(item =>
          Object.freeze({
            ...item,
            sourceMechanismIds: Object.freeze(['UNKNOWN_MECHANISM'])
          })
        ))
      });
      const result = buildCareerDashaAnalysis(makeInput({
        ...expressionInput,
        canonicalExpression,
        natal: makeMinimalNatalAnalysis()
      }));

      expect(result.md.expressionEvidenceCount).toBeGreaterThan(0);
      expect(result.hierarchy?.md.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' }
      ]);
      expect(result.hierarchy?.md.diagnostics).toContain('C9_EXPRESSION_CANDIDATE_ONLY');
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries)
        .toEqual(expect.arrayContaining([
          expect.stringContaining('mechanism attribution skipped')
        ]));
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.planetAttributionCounts)
        .toContainEqual({ planet: Planet.SATURN, count: 1 });
      const attributedEvidence = result.evidence.find(
        item => item.provenance.expressionQualificationStatuses?.length
      );
      expect(attributedEvidence?.provenance.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' }
      ]);
      expect(attributedEvidence?.provenance.expressionQualificationStatuses)
        .not.toContainEqual(expect.objectContaining({ qualificationStatus: 'QUALIFIED' }));
    });

    it('traces resolved mechanism candidates that have no planetary participants', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const mechanismCandidates = Object.freeze([Object.freeze({
        ...expressionInput.mechanismCandidates[0],
        provenance: Object.freeze({
          ...expressionInput.mechanismCandidates[0].provenance,
          participantIds: Object.freeze([])
        })
      })]);
      const result = buildCareerDashaAnalysis(makeInput({
        ...expressionInput,
        mechanismCandidates,
        natal: makeMinimalNatalAnalysis()
      }));

      expect(result.md.expressionEvidenceCount ?? 0).toBe(0);
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries)
        .toEqual(expect.arrayContaining([
          expect.stringContaining('has no planetary participants')
        ]));
    });

    it('deduplicates a canonical expression and its legacy adaptation', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const legacyExpression = adaptMechanismExpressionToLegacy(
        expressionInput.canonicalExpression,
        expressionInput.mechanismCandidates
      );
      const result = buildCareerDashaAnalysis(makeInput({
        ...expressionInput,
        expression: legacyExpression,
        natal: makeMinimalNatalAnalysis()
      }));

      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.expressionCount).toBe(1);
    });

    it('keeps distinct expressions that share mode and direction when expressionId differs', () => {
      const makeExpression = (
        expressionId: string | undefined,
        evidenceId: string
      ) => Object.freeze({
        ...(expressionId !== undefined ? { expressionId } : {}),
        mode: 'EMPLOYMENT' as CareerManifestationMode,
        direction: 'SUPPORTED' as const,
        strength: 'STRONG' as const,
        evidence: Object.freeze([Object.freeze({
          id: evidenceId,
          mode: 'EMPLOYMENT' as CareerManifestationMode,
          role: 'STRUCTURAL' as const,
          statement: 'Employment expression evidence.',
          weight: 1,
          planets: Object.freeze([Planet.SATURN]),
          houses: Object.freeze([10])
        })]),
        supportingEvidenceIds: Object.freeze([evidenceId]),
        statement: 'Employment is supported.',
        conditional: false
      });
      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: Object.freeze([
          makeExpression('EXPR_EMPLOYMENT_A', 'EV_EMPLOYMENT_A'),
          makeExpression('EXPR_EMPLOYMENT_B', 'EV_EMPLOYMENT_B'),
          makeExpression(undefined, 'EV_EMPLOYMENT_C'),
          makeExpression(undefined, 'EV_EMPLOYMENT_D')
        ]),
        analysisStatus: 'EXECUTED',
        statement: 'Employment expressions.'
      });
      const result = buildCareerDashaAnalysis(makeInput({
        expression,
        natal: makeMinimalNatalAnalysis()
      }));
      const mdTraceLevel = result.hierarchy?.diagnosticTrace?.levels
        .find(level => level.level === 'MD');

      // Two expressionId-keyed expressions survive; the two anonymous
      // same-mode expressions still collapse to one legacy dedup entry.
      expect(mdTraceLevel?.expressionCount).toBe(3);
    });

    it('records combined expression inputs in the diagnostic trace composition', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        ...makeInput({
          ...expressionInput,
          natal: makeMinimalNatalAnalysis()
        }),
        mechanismAwareInput: Object.freeze({
          mechanismId: 'MECH_SATURN_RESEARCH',
          participantIds: Object.freeze(['PLANET:SATURN']),
          sourceEvidenceIds: Object.freeze([]),
          ruleIds: Object.freeze([])
        })
      });
      const result = buildCareerDashaAnalysis(input);
      const expressionTrace = result.hierarchy?.diagnosticTrace?.expressionTrace;

      expect(expressionTrace?.source).toBe('MECHANISM_AWARE_PARTICIPANTS');
      expect(expressionTrace?.inputComposition).toEqual([
        'CANONICAL_EXPRESSION',
        'LEGACY_EXPRESSION',
        'MECHANISM_AWARE_INPUT'
      ]);
    });

    it('does not report candidate-only when qualified and candidate expressions are mixed', () => {
      const result = buildCareerDashaAnalysis(makeInput({
        ...makeCanonicalExpressionInput(['CANDIDATE', 'QUALIFIED']),
        natal: makeMinimalNatalAnalysis()
      }));
      const activation = result.hierarchy?.md;
      if (!activation) {
        throw new Error('Expected MD activation hierarchy for mixed canonical expressions.');
      }

      expect(activation.diagnostics).not.toContain('C9_EXPRESSION_CANDIDATE_ONLY');
      expect(activation.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' },
        { expressionId: 'EXPR_SATURN_RESEARCH_2', qualificationStatus: 'QUALIFIED' }
      ]);
    });

    it('deduplicates qualification provenance by expressionId, not mode or direction', () => {
      const result = buildCareerDashaAnalysis(makeInput({
        ...makeCanonicalExpressionInput(['CANDIDATE', 'CANDIDATE']),
        natal: makeMinimalNatalAnalysis(),
        expression: makeMinimalExpression()
      }));

      expect(result.hierarchy?.md.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' },
        { expressionId: 'EXPR_SATURN_RESEARCH_2', qualificationStatus: 'CANDIDATE' }
      ]);
      expect(result.hierarchy?.md.diagnostics).toContain('C9_EXPRESSION_CANDIDATE_ONLY');
    });

    it('preserves resolved attribution and candidate provenance for mixed canonical evidence', () => {
      const expressionInput = makeCanonicalExpressionInput(['CANDIDATE']);
      const canonicalExpression: CareerExpressionCanonicalResult = Object.freeze({
        ...expressionInput.canonicalExpression,
        sourceMechanismIds: Object.freeze([
          'MECH_SATURN_RESEARCH',
          'UNKNOWN_MIXED_MECHANISM'
        ]),
        expressions: Object.freeze(expressionInput.canonicalExpression.expressions.map(item =>
          Object.freeze({
            ...item,
            sourceMechanismIds: Object.freeze([
              'MECH_SATURN_RESEARCH',
              'UNKNOWN_MIXED_MECHANISM'
            ]),
            evidence: Object.freeze([
              Object.freeze({
                ...item.evidence[0],
                evidenceId: 'EVIDENCE_RESOLVED_MECHANISM',
                sourceMechanismId: 'MECH_SATURN_RESEARCH'
              }),
              Object.freeze({
                evidenceId: 'EVIDENCE_UNKNOWN_MECHANISM',
                sourceMechanismId: 'UNKNOWN_MIXED_MECHANISM',
                sourceEvidenceIds: Object.freeze([]),
                ruleId: 'MAP_MIXED_WORK',
                role: 'REFINING'
              })
            ])
          })
        ))
      });
      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        ...makeInput({
          canonicalExpression,
          mechanismCandidates: expressionInput.mechanismCandidates,
          natal: makeMinimalNatalAnalysis()
        }),
        mechanismAwareInput: Object.freeze({
          mechanismId: 'MECH_SATURN_RESEARCH',
          participantIds: Object.freeze(['PLANET:SATURN']),
          sourceEvidenceIds: Object.freeze([]),
          ruleIds: Object.freeze([])
        })
      });
      const result = buildCareerDashaAnalysis(input);

      expect(result.hierarchy?.md.diagnostics).toContain('C9_EXPRESSION_CANDIDATE_ONLY');
      expect(result.hierarchy?.md.expressionQualificationStatuses).toEqual([
        { expressionId: 'EXPR_SATURN_RESEARCH_1', qualificationStatus: 'CANDIDATE' }
      ]);
      expect(result.hierarchy?.md.expressionEvidenceCount).toBeGreaterThan(0);
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries)
        .toEqual(expect.arrayContaining([
          expect.stringContaining('UNKNOWN_MIXED_MECHANISM'),
          expect.stringContaining('mechanism attribution skipped')
        ]));
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.planetAttributionCounts)
        .toContainEqual({ planet: Planet.SATURN, count: 1 });
      expect(result.hierarchy?.md.expressionQualificationStatuses).not.toContainEqual(
        expect.objectContaining({ qualificationStatus: 'QUALIFIED' })
      );
    });

    it('omits inputComposition for legacy-only expression input', () => {
      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: Object.freeze([Object.freeze({
          expressionId: 'EXPR_LEGACY_ONLY',
          mode: 'EMPLOYMENT' as CareerManifestationMode,
          direction: 'SUPPORTED' as const,
          strength: 'STRONG' as const,
          evidence: Object.freeze([Object.freeze({
            id: 'EV_LEGACY_ONLY',
            mode: 'EMPLOYMENT' as CareerManifestationMode,
            role: 'STRUCTURAL' as const,
            statement: 'Legacy Saturn evidence.',
            weight: 1,
            planets: Object.freeze([Planet.SATURN]),
            houses: Object.freeze([10])
          })]),
          supportingEvidenceIds: Object.freeze(['EV_LEGACY_ONLY']),
          statement: 'Legacy-only Saturn expression.',
          conditional: false
        })]),
        analysisStatus: 'EXECUTED',
        statement: 'Legacy-only expression.'
      });
      const result = buildCareerDashaAnalysis(makeInput({
        expression,
        natal: makeMinimalNatalAnalysis()
      }));

      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.source)
        .toBe('EXPRESSION_EVIDENCE_PLANETS');
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace)
        .not.toHaveProperty('inputComposition');
    });

    it('silently skips zero-attribution expression in mechanism-aware path', () => {
      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: Object.freeze([Object.freeze({
          expressionId: 'EXPR_ZERO_ATTRIBUTION',
          mode: 'EMPLOYMENT' as CareerManifestationMode,
          direction: 'SUPPORTED' as const,
          strength: 'STRONG' as const,
          evidence: Object.freeze([Object.freeze({
            id: 'EV_ZERO_ATTRIBUTION',
            mode: 'EMPLOYMENT' as CareerManifestationMode,
            role: 'STRUCTURAL' as const,
            statement: 'No planet attribution.',
            weight: 1,
            planets: Object.freeze([]),
            houses: Object.freeze([])
          })]),
          supportingEvidenceIds: Object.freeze(['EV_ZERO_ATTRIBUTION']),
          statement: 'Expression with no direct or mechanism planet attribution.',
          conditional: false
        })]),
        analysisStatus: 'EXECUTED',
        statement: 'Zero-attribution expression.'
      });
      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        ...makeInput({
          expression,
          natal: makeMinimalNatalAnalysis()
        }),
        mechanismAwareInput: Object.freeze({
          mechanismId: 'MECH_TEST_ZERO',
          participantIds: Object.freeze(['PLANET:SATURN']),
          sourceEvidenceIds: Object.freeze([]),
          ruleIds: Object.freeze([])
        })
      });
      const result = buildCareerDashaAnalysis(input);
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];

      expect(traceEntries).not.toEqual(expect.arrayContaining([
        expect.stringContaining('EXPR_ZERO_ATTRIBUTION'),
        expect.stringContaining('outside mechanism-aware participant set')
      ]));
      expect(traceEntries).not.toEqual(expect.arrayContaining([
        expect.stringContaining('no planet attribution')
      ]));
      expect(result.hierarchy?.md.expressionEvidenceCount).toBe(0);
    });

    it('attributes only in-set planets when one expression partially overlaps the participant set', () => {
      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: Object.freeze([Object.freeze({
          expressionId: 'EXPR_PARTIAL_OVERLAP',
          mode: 'EMPLOYMENT' as CareerManifestationMode,
          direction: 'SUPPORTED' as const,
          strength: 'STRONG' as const,
          evidence: Object.freeze([Object.freeze({
            id: 'EV_PARTIAL_OVERLAP',
            mode: 'EMPLOYMENT' as CareerManifestationMode,
            role: 'STRUCTURAL' as const,
            statement: 'Saturn and Jupiter partial overlap evidence.',
            weight: 1,
            planets: Object.freeze([Planet.SATURN, Planet.JUPITER]),
            houses: Object.freeze([10, 7])
          })]),
          supportingEvidenceIds: Object.freeze(['EV_PARTIAL_OVERLAP']),
          statement: 'Partial overlap expression.',
          conditional: false
        })]),
        analysisStatus: 'EXECUTED',
        statement: 'Partial participant overlap.'
      });
      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        ...makeInput({
          expression,
          natal: makeMinimalNatalAnalysis()
        }),
        mechanismAwareInput: Object.freeze({
          mechanismId: 'MECH_TEST_PARTIAL',
          participantIds: Object.freeze(['PLANET:SATURN']),
          sourceEvidenceIds: Object.freeze([]),
          ruleIds: Object.freeze([])
        })
      });
      const result = buildCareerDashaAnalysis(input);
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];
      expect(result.hierarchy?.md.expressionEvidenceCount).toBeGreaterThan(0);
      expect(traceEntries).not.toEqual(expect.arrayContaining([
        expect.stringContaining('EXPR_PARTIAL_OVERLAP'),
        expect.stringContaining('outside mechanism-aware participant set')
      ]));
    });

    it('preserves existing behavior when canonical input has no expressions', () => {
      const existing = buildCareerDashaAnalysis(makeInput());
      const emptyCanonical = buildCareerDashaAnalysis(makeInput(
        makeCanonicalExpressionInput([])
      ));

      expect(emptyCanonical.md.effect).toBe(existing.md.effect);
      expect(emptyCanonical.md.direction).toBe(existing.md.direction);
      expect(emptyCanonical.md.strength).toBe(existing.md.strength);
      expect(emptyCanonical.hierarchy?.md.activationEligibility)
        .toBe(existing.hierarchy?.md.activationEligibility);
      expect(emptyCanonical.hierarchy?.md.diagnostics)
        .not.toContain('C9_EXPRESSION_CANDIDATE_ONLY');
      expect(emptyCanonical.hierarchy?.md)
        .not.toHaveProperty('expressionQualificationStatuses');
    });

    it('requires mechanism candidates when canonical input is supplied', () => {
      const { canonicalExpression } = makeCanonicalExpressionInput(['CANDIDATE']);

      expect(() => buildCareerDashaAnalysis(makeInput({ canonicalExpression })))
        .toThrow('mechanismCandidates are required with canonicalExpression.');
    });
  });

  it('preserves canonical active-chain period IDs and parent IDs verbatim', () => {
    const horoscope = makeCanonicalActiveDashaHoroscope();
    const currentDasha = horoscope.dashaInterpretation?.current;
    if (!currentDasha) {
      throw new Error('Expected canonical active Dasha timing in the fixture.');
    }

    const result = buildCareerDashaAnalysis(makeInput({ horoscope }));

    expect(result.md.periodId).toBe(currentDasha.mahadasha.periodId);
    expect(result.md).not.toHaveProperty('parentPeriodId');
    expect(result.ad.periodId).toBe(currentDasha.antardasha.periodId);
    expect(result.ad.parentPeriodId).toBe(currentDasha.antardasha.parentPeriodId);
    expect(result.ad.parentPeriodId).toBe(currentDasha.mahadasha.periodId);
    expect(result.pd.periodId).toBe(currentDasha.pratyantardasha.periodId);
    expect(result.pd.parentPeriodId).toBe(currentDasha.pratyantardasha.parentPeriodId);
    expect(result.pd.parentPeriodId).toBe(currentDasha.antardasha.periodId);
    expect(result.md.start).toBe(currentDasha.mahadasha.start);
    expect(result.md.end).toBe(currentDasha.mahadasha.end);
    expect(result.ad.start).toBe(currentDasha.antardasha.start);
    expect(result.ad.end).toBe(currentDasha.antardasha.end);
    expect(result.pd.start).toBe(currentDasha.pratyantardasha.start);
    expect(result.pd.end).toBe(currentDasha.pratyantardasha.end);
  });

  it('does not expose malformed active-chain identity as canonical period identity', () => {
    const horoscope = makeCanonicalActiveDashaHoroscope();
    const report = horoscope.dashaInterpretation;
    const currentDasha = report?.current;
    if (!report || !currentDasha) {
      throw new Error('Expected canonical active Dasha timing in the fixture.');
    }

    const invalidReport = Object.freeze({
      ...report,
      current: Object.freeze({
        ...currentDasha,
        antardasha: Object.freeze({
          ...currentDasha.antardasha,
          parentPeriodId: 'not-a-canonical-parent'
        })
      })
    });
    const result = buildCareerDashaAnalysis(makeInput({
      dashaInterpretation: invalidReport
    }));

    expect(result.md).not.toHaveProperty('periodId');
    expect(result.ad).not.toHaveProperty('periodId');
    expect(result.ad).not.toHaveProperty('parentPeriodId');
    expect(result.pd).not.toHaveProperty('periodId');
    expect(result.pd).not.toHaveProperty('parentPeriodId');
  });

  it('keeps legacy active-chain identity absent instead of deriving it', () => {
    const result = buildCareerDashaAnalysis(makeInput());

    expect(result.md).not.toHaveProperty('periodId');
    expect(result.md).not.toHaveProperty('parentPeriodId');
    expect(result.ad).not.toHaveProperty('periodId');
    expect(result.ad).not.toHaveProperty('parentPeriodId');
    expect(result.pd).not.toHaveProperty('periodId');
    expect(result.pd).not.toHaveProperty('parentPeriodId');
  });

  it('allows missing PD identity only for a complete declared-partial report', () => {
    const partialHoroscope = makeActiveDashaHoroscopeWithoutPd(true);
    const partialCurrent = partialHoroscope.dashaInterpretation?.current;
    if (!partialCurrent) {
      throw new Error('Expected partial active Dasha timing in the fixture.');
    }

    const partialResult = buildCareerDashaAnalysis(makeInput({
      dashaInterpretation: partialHoroscope.dashaInterpretation
    }));

    expect(partialResult.md.periodId).toBe(partialCurrent.mahadasha.periodId);
    expect(partialResult.ad.periodId).toBe(partialCurrent.antardasha.periodId);
    expect(partialResult.ad.parentPeriodId).toBe(partialCurrent.mahadasha.periodId);
    expect(partialResult.pd).not.toHaveProperty('periodId');
    expect(partialResult.pd).not.toHaveProperty('parentPeriodId');

    const fullHoroscope = makeActiveDashaHoroscopeWithoutPd(false);
    const fullResult = buildCareerDashaAnalysis(makeInput({
      dashaInterpretation: fullHoroscope.dashaInterpretation
    }));

    expect(fullResult.md).not.toHaveProperty('periodId');
    expect(fullResult.ad).not.toHaveProperty('periodId');
    expect(fullResult.ad).not.toHaveProperty('parentPeriodId');
    expect(fullResult.pd).not.toHaveProperty('periodId');
  });

  describe('full-report identity verdict propagation', () => {
    const canonicalReport = makeCanonicalActiveDashaHoroscope().dashaInterpretation!;
    const partialCanonicalReport = makeActiveDashaHoroscopeWithoutPd(true).dashaInterpretation!;
    const partialLegacyReport = makeLegacyDashaReport(partialCanonicalReport);
    const fullMissingPdReport = makeActiveDashaHoroscopeWithoutPd(false).dashaInterpretation!;
    const invalidCompleteReport = Object.freeze({
      ...canonicalReport,
      current: Object.freeze({
        ...canonicalReport.current!,
        antardasha: Object.freeze({
          ...canonicalReport.current!.antardasha,
          parentPeriodId: 'DASHA:V1:MAHADASHA:SATURN:2020-01-01T00:00:00.000Z:2025-01-01T00:00:00.000Z'
        })
      })
    });
    const legacyCompleteReport = makeLegacyDashaReport(canonicalReport);
    const emptyReport = Object.freeze({
      ...canonicalReport,
      mahadashas: Object.freeze([]),
      current: undefined,
      activePeriods: undefined
    });
    const reportCases = [
      ['canonical complete', canonicalReport],
      ['legacy complete', legacyCompleteReport],
      ['invalid but structurally complete', invalidCompleteReport],
      ['declared partial canonical', partialCanonicalReport],
      ['declared partial legacy', partialLegacyReport],
      ['full report missing PD', fullMissingPdReport],
      ['empty report', emptyReport],
      ['absent report', undefined]
    ] as const;

    it.each(reportCases)('preserves the report validator result for %s', (_name, report) => {
      const input = makeInputForReport(report);
      const result = buildCareerDashaAnalysis(input);
      const expected = validateDashaReportPeriodIdentity(report);

      expect(result.reportIdentityValidation).toEqual(expected);
    });

    it.each([
      ['wrong MD level', () => {
        const report = makeCanonicalActiveDashaHoroscope().dashaInterpretation!;
        const current = report.current!;
        return Object.freeze({
          ...report,
          current: Object.freeze({
            ...current,
            mahadasha: Object.freeze({
              ...current.mahadasha,
              periodId: current.antardasha.periodId
            })
          })
        });
      }],
      ['MD parent present', () => {
        const report = makeCanonicalActiveDashaHoroscope().dashaInterpretation!;
        const current = report.current!;
        return Object.freeze({
          ...report,
          current: Object.freeze({
            ...current,
            mahadasha: Object.freeze({
              ...current.mahadasha,
              parentPeriodId: current.mahadasha.periodId
            })
          })
        });
      }],
      ['AD period ID missing', () => {
        const report = makeCanonicalActiveDashaHoroscope().dashaInterpretation!;
        const current = report.current!;
        return Object.freeze({
          ...report,
          current: Object.freeze({
            ...current,
            antardasha: Object.freeze({
              ...current.antardasha,
              periodId: undefined
            })
          })
        });
      }],
      ['AD parent mismatch', () => {
        const report = makeCanonicalActiveDashaHoroscope().dashaInterpretation!;
        const current = report.current!;
        return Object.freeze({
          ...report,
          current: Object.freeze({
            ...current,
            antardasha: Object.freeze({
              ...current.antardasha,
              parentPeriodId: current.antardasha.periodId
            })
          })
        });
      }],
      ['PD period ID missing', () => {
        const report = makeCanonicalActiveDashaHoroscope().dashaInterpretation!;
        const current = report.current!;
        return Object.freeze({
          ...report,
          current: Object.freeze({
            ...current,
            pratyantardasha: Object.freeze({
              ...current.pratyantardasha!,
              periodId: undefined
            })
          })
        });
      }],
      ['PD parent mismatch', () => {
        const report = makeCanonicalActiveDashaHoroscope().dashaInterpretation!;
        const current = report.current!;
        return Object.freeze({
          ...report,
          current: Object.freeze({
            ...current,
            pratyantardasha: Object.freeze({
              ...current.pratyantardasha!,
              parentPeriodId: current.pratyantardasha!.periodId
            })
          })
        });
      }],
      ['full hierarchy missing PD', () =>
        makeActiveDashaHoroscopeWithoutPd(false).dashaInterpretation!]
    ])('withholds active period IDs for %s', (_name, createReport) => {
      const result = buildCareerDashaAnalysis(makeInputForReport(createReport()));

      expect(result.reportIdentityValidation).toBeDefined();
      expect(result.md).not.toHaveProperty('periodId');
      expect(result.ad).not.toHaveProperty('periodId');
      expect(result.ad).not.toHaveProperty('parentPeriodId');
      expect(result.pd).not.toHaveProperty('periodId');
      expect(result.pd).not.toHaveProperty('parentPeriodId');
    });

    it('retains the report verdict and unavailable assessments when active timing is absent', () => {
      const result = buildCareerDashaAnalysis(makeInputForReport(emptyReport));

      expect(result.resolutionStatus).toBe('UNAVAILABLE');
      expect(result.reportIdentityValidation).toEqual(
        validateDashaReportPeriodIdentity(emptyReport)
      );
      for (const period of [result.md, result.ad, result.pd]) {
        expect(period.assessment.completeness).toBe('UNAVAILABLE');
        expect(Object.values(period.assessment.sourceCoverage)).toEqual([
          'UNAVAILABLE',
          'UNAVAILABLE',
          'UNAVAILABLE',
          'UNAVAILABLE'
        ]);
      }
    });

    it('does not change activation or hierarchy results when canonical IDs are present', () => {
      const canonical = buildCareerDashaAnalysis(makeInputForReport(canonicalReport));
      const legacy = buildCareerDashaAnalysis(makeInputForReport(legacyCompleteReport));
      const semanticPeriod = ({ effect, direction, strength, statement }: typeof canonical.md) =>
        ({ effect, direction, strength, statement });

      expect(canonical.overallEffect).toBe(legacy.overallEffect);
      expect(canonical.overallDirection).toBe(legacy.overallDirection);
      expect(canonical.overallStrength).toBe(legacy.overallStrength);
      expect(canonical.resolutionStatus).toBe(legacy.resolutionStatus);
      expect([canonical.md, canonical.ad, canonical.pd].map(semanticPeriod))
        .toEqual([legacy.md, legacy.ad, legacy.pd].map(semanticPeriod));
    });
  });

  describe('Test 1: MD primary / AD modifier / PD refinement roles', () => {
    it('assigns correct roles to MD/AD/PD', () => {
      const input = makeInput();
      const result = buildCareerDashaAnalysis(input);

      expect(result.md.role).toBe('PRIMARY_DRIVER');
      expect(result.ad.role).toBe('MODIFIER');
      expect(result.pd.role).toBe('REFINEMENT');
      expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.analysisStatus).toBe('EXECUTED');
      expect(result.resolutionStatus).toBe(result.hierarchy?.resolutionStatus);
      expect(result.hierarchy?.linkageAssessments?.map(item => item.level)).toEqual([
        'MD',
        'AD',
        'PD'
      ]);
      expect(result.hierarchy?.linkageAssessments?.every(
        item => item.status === 'NOT_ASSESSED'
      )).toBe(true);
      const convergence = result.hierarchy?.linkageConvergence ?? [];
      expect(convergence.map(item => item.linkageAssessment))
        .toEqual(result.hierarchy?.linkageAssessments);
      expect(convergence.map(item => item.linkageAssessment.planet)).toEqual([
        Planet.SATURN,
        Planet.JUPITER,
        Planet.MERCURY
      ]);
      expect(convergence.every(item => item.c8AnalysisStatus === 'EXECUTED')).toBe(true);
      expect(convergence.every(item => item.c5FamilyAvailability?.lordship === 'PARTIAL')).toBe(true);
      expect(convergence.every(item => !Object.prototype.hasOwnProperty.call(
        item,
        'c6ConditionCompleteness'
      ))).toBe(true);
      expect(convergence.every(item => !Object.prototype.hasOwnProperty.call(
        item,
        'c6ConditionCandidates'
      ))).toBe(true);
      expect(result.hierarchy?.relationshipAssessment?.sourceEvidenceIds).toEqual([]);
      expect(result.hierarchy?.relationshipAssessment?.diagnosticCodes).toContain(
        'DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE'
      );
    });
  });

  describe('C6 convergence metadata', () => {
    it('keeps C6 completeness and candidates absent when no condition results are supplied', () => {
      const result = buildCareerDashaAnalysis(makeInput());
      const convergence = result.hierarchy?.linkageConvergence ?? [];

      expect(convergence).toHaveLength(3);
      for (const item of convergence) {
        expect(item).not.toHaveProperty('c6ConditionCompleteness');
        expect(item).not.toHaveProperty('c6ConditionCandidates');
      }
    });

    it('reports FULL, PARTIAL, and UNAVAILABLE C6 completeness per period', () => {
      const natal = makeMinimalNatal();
      const result = buildCareerDashaAnalysis(makeInput({
        natal: Object.freeze({
          ...natal,
          condition: Object.freeze([
            makeConditionResult(Planet.SATURN, 'FULL'),
            makeConditionResult(Planet.JUPITER, 'PARTIAL'),
            makeConditionResult(Planet.MERCURY, 'UNAVAILABLE')
          ])
        })
      }));
      const convergence = result.hierarchy?.linkageConvergence ?? [];

      expect(convergence.map(item => [
        item.linkageAssessment.level,
        item.linkageAssessment.planet,
        item.c6ConditionCompleteness
      ])).toEqual([
        ['MD', Planet.SATURN, 'FULL'],
        ['AD', Planet.JUPITER, 'PARTIAL'],
        ['PD', Planet.MERCURY, 'UNAVAILABLE']
      ]);
      expect(convergence[0]).toHaveProperty('c6ConditionCompleteness', 'FULL');
      expect(convergence[1]).toHaveProperty('c6ConditionCompleteness', 'PARTIAL');
      expect(convergence[2]).toHaveProperty('c6ConditionCompleteness', 'UNAVAILABLE');
      expect(convergence.every(item => !Object.prototype.hasOwnProperty.call(
        item,
        'c6ConditionCandidates'
      ))).toBe(true);
    });

    it('preserves duplicate C6 candidates for a shared MD/PD planet without selecting one', () => {
      const report = makeHoroscopeWithDasha().dashaInterpretation;
      const current = report?.current;
      const pratyantardasha = current?.pratyantardasha;
      if (!report || !current || !pratyantardasha) {
        throw new Error('Expected active Dasha timing in the fixture.');
      }
      const sharedMdPdReport = Object.freeze({
        ...report,
        current: Object.freeze({
          ...current,
          pratyantardasha: Object.freeze({
            ...pratyantardasha,
            planet: Planet.SATURN
          })
        })
      });
      const natal = makeMinimalNatal();
      const conditionNatal = Object.freeze({
        ...natal,
        condition: Object.freeze([
          makeConditionResult(Planet.SATURN, 'FULL'),
          makeConditionResult(Planet.SATURN, 'PARTIAL'),
          makeConditionResult(Planet.JUPITER, 'UNAVAILABLE')
        ])
      });
      const baseInput = makeInput({ natal: conditionNatal });
      const result = buildCareerDashaAnalysis(makeInput({
        horoscope: Object.freeze({
          ...baseInput.horoscope,
          dashaInterpretation: sharedMdPdReport
        }),
        natal: conditionNatal,
        dashaInterpretation: sharedMdPdReport
      }));
      const convergence = result.hierarchy?.linkageConvergence ?? [];
      const [md, ad, pd] = convergence;

      expect(convergence.map(item => item.linkageAssessment.planet)).toEqual([
        Planet.SATURN,
        Planet.JUPITER,
        Planet.SATURN
      ]);
      for (const sharedPeriod of [md, pd]) {
        expect(sharedPeriod).not.toHaveProperty('c6ConditionCompleteness');
        expect(sharedPeriod.diagnostics).toContain(
          'CAREER_CONVERGENCE_C6_CONDITION_RESULT_DUPLICATE'
        );
        expect(sharedPeriod.c6ConditionCandidates).toEqual([
          { assessment: 'FULL', diagnostics: [] },
          { assessment: 'PARTIAL', diagnostics: [] }
        ]);
      }
      expect(ad).toHaveProperty('c6ConditionCompleteness', 'UNAVAILABLE');
      expect(ad).not.toHaveProperty('c6ConditionCandidates');
      expect(ad.diagnostics).toContain('CAREER_CONVERGENCE_C6_COMPLETENESS_UNAVAILABLE');
    });
  });

  it('marks omitted C8 analysis unavailable and blocks the empty-expression C9 fallback', () => {
    const natal = makeMinimalNatal();
    const condition: CareerPlanetaryConditionResult = {
      planet: Planet.SATURN,
      relevance: 'PRIMARY',
      condition: 'STRONG',
      dignity: 'OWN_SIGN' as any,
      affliction: 'NONE' as any,
      motion: 'DIRECT' as any,
      combustion: 'NOT_COMBUST' as any,
      positiveFactors: [],
      negativeFactors: [],
      relatedPlanets: [],
      conditional: false,
      assessment: 'FULL',
      statement: 'Saturn is fully assessed.'
    };
    const input = makeInput({
      expression: undefined,
      natal: Object.freeze({
        ...natal,
        condition: Object.freeze([condition])
      })
    });
    const result = buildCareerDashaAnalysis(input);

    expect(result.md.direction).toBe('NEUTRAL');
    expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
    expect(result.md.diagnostics).toContain(
      'C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'
    );
    expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.analysisStatus).toBe('UNAVAILABLE');
    expect(result.hierarchy?.diagnosticTrace?.levels[0]).toMatchObject({
      expressionAnalysisStatus: 'UNAVAILABLE'
    });
  });

  it('resolves an assessed context for an exalted dasha planet without C5 relevance', () => {
    // Regression: a timing planet (e.g. Rahu) with EXALTED dignity and strong
    // C6 condition but no career relevance must not collapse to
    // INSUFFICIENT_DATA — the condition flows through and the period reports
    // DOES_NOT_ACTIVATE / NEUTRAL direction / real strength with a
    // NOT_CAREER_RELEVANT reason.
    const baseHoroscope = makeHoroscopeWithDasha();
    const horoscope = Object.freeze({
      ...baseHoroscope,
      dashaInterpretation: Object.freeze({
        current: Object.freeze({
          mahadasha: Object.freeze({
            planet: Planet.RAHU,
            start: '2020-01-01',
            end: '2025-01-01'
          }),
          antardasha: Object.freeze({
            planet: Planet.JUPITER,
            start: '2020-01-01',
            end: '2022-01-01'
          }),
          pratyantardasha: Object.freeze({
            planet: Planet.MERCURY,
            start: '2020-01-01',
            end: '2021-01-01'
          })
        })
      })
    }) as Horoscope;

    const rahuCondition: CareerPlanetaryConditionResult = Object.freeze({
      planet: Planet.RAHU,
      relevance: 'NEUTRAL',
      condition: 'STRONG',
      dignity: 'EXALTED',
      affliction: 'NONE' as any,
      motion: 'DIRECT' as any,
      combustion: 'NOT_COMBUST' as any,
      positiveFactors: Object.freeze([]),
      negativeFactors: Object.freeze([]),
      relatedPlanets: Object.freeze([]),
      conditional: false,
      assessment: 'FULL',
      afflictionAssessed: true,
      statement: 'Rahu is exalted and strongly conditioned.'
    });

    const natal = makeMinimalNatal();
    const result = buildCareerDashaAnalysis(makeInput({
      horoscope,
      natal: Object.freeze({
        ...natal,
        // No C5 relevance entry for RAHU — C6 condition data only.
        condition: Object.freeze([rahuCondition])
      })
    }));

    expect(result.md.planet).toBe(Planet.RAHU);
    expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
    expect(result.md.direction).toBe('NEUTRAL');
    expect(result.md.strength).toBe('MODERATE');
    expect(result.md.reason?.code).toBe('NOT_CAREER_RELEVANT');
    expect(result.hierarchy?.diagnosticTrace?.planetContextResolution).toContainEqual(
      expect.objectContaining({ level: 'MD', planet: Planet.RAHU, resolved: true })
    );
    expect(result.hierarchy?.diagnosticTrace?.levels[0]).toMatchObject({
      level: 'MD',
      contextResolved: true,
      relevance: 'NEUTRAL',
      condition: 'STRONG',
      isRelevant: false,
      effect: 'DOES_NOT_ACTIVATE'
    });
  });

  it('applies the C8 producer status contract to the C9 empty-expression fallback', () => {
    const natal = makeMinimalNatal();
    const primaryCondition: CareerPlanetaryConditionResult = {
      planet: Planet.SATURN,
      relevance: 'PRIMARY',
      condition: 'STRONG',
      dignity: 'OWN_SIGN' as any,
      affliction: 'NONE' as any,
      motion: 'DIRECT' as any,
      combustion: 'NOT_COMBUST' as any,
      positiveFactors: [],
      negativeFactors: [],
      relatedPlanets: [],
      conditional: false,
      assessment: 'FULL',
      statement: 'Saturn is fully assessed.'
    };
    const supportedExpression = {
      mode: 'EMPLOYMENT' as const,
      direction: 'SUPPORTED' as const,
      strength: 'STRONG' as const,
      evidence: [{
        id: 'C8-EVIDENCE-1',
        mode: 'EMPLOYMENT' as const,
        role: 'STRUCTURAL' as const,
        statement: 'Employment expression evidence.',
        weight: 1,
        planets: [Planet.SATURN],
        houses: [10]
      }],
      supportingEvidenceIds: ['C8-EVIDENCE-1'],
      statement: 'Employment is supported.',
      conditional: false
    };
    const failedAnalysis = adaptMechanismExpressionToLegacy({
      expressions: [],
      status: 'INVALID'
    } as unknown as CareerExpressionAnalysisResult, []);
    const cases: readonly {
      readonly name: string;
      readonly status?: CareerExpressionAnalysis['analysisStatus'];
      readonly expressions: CareerExpressionAnalysis['expressions'];
      readonly analysis?: CareerExpressionAnalysis;
      readonly expectedDirection: string;
      readonly expectsFallbackDiagnostic: boolean;
      readonly expectedStatus: NonNullable<CareerExpressionAnalysis['analysisStatus']>;
    }[] = [
      {
        name: 'EXECUTED with zero expressions',
        status: 'EXECUTED' as const,
        expressions: [],
        expectedDirection: 'SUPPORT',
        expectsFallbackDiagnostic: false,
        expectedStatus: 'EXECUTED'
      },
      {
        name: 'EXECUTED with expressions',
        status: 'EXECUTED' as const,
        expressions: [supportedExpression],
        expectedDirection: 'SUPPORT',
        expectsFallbackDiagnostic: false,
        expectedStatus: 'EXECUTED'
      },
      {
        name: 'PARTIAL',
        status: 'PARTIAL' as const,
        expressions: [],
        expectedDirection: 'NEUTRAL',
        expectsFallbackDiagnostic: true,
        expectedStatus: 'PARTIAL'
      },
      {
        name: 'FAILED',
        analysis: failedAnalysis,
        expressions: failedAnalysis.expressions,
        expectedDirection: 'NEUTRAL',
        expectsFallbackDiagnostic: true,
        expectedStatus: 'FAILED'
      },
      {
        name: 'UNAVAILABLE',
        status: 'UNAVAILABLE' as const,
        expressions: [],
        expectedDirection: 'NEUTRAL',
        expectsFallbackDiagnostic: true,
        expectedStatus: 'UNAVAILABLE'
      },
      {
        name: 'missing status',
        status: undefined,
        expressions: [],
        expectedDirection: 'NEUTRAL',
        expectsFallbackDiagnostic: true,
        expectedStatus: 'UNAVAILABLE'
      }
    ] as const;

    for (const testCase of cases) {
      const expression: CareerExpressionAnalysis = testCase.analysis ?? {
        expressions: testCase.expressions,
        statement: `C8 ${testCase.name}`,
        ...(testCase.status ? { analysisStatus: testCase.status } : {})
      };
      const result = buildCareerDashaAnalysis(makeInput({
        expression,
        natal: Object.freeze({
          ...natal,
          condition: Object.freeze([primaryCondition])
        })
      }));
      const hasFallbackDiagnostic = (result.md.diagnostics ?? []).includes(
        'C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'
      );

      expect(result.md.direction, testCase.name).toBe(testCase.expectedDirection);
      expect(hasFallbackDiagnostic, testCase.name).toBe(testCase.expectsFallbackDiagnostic);
      expect(result.md.expressionAnalysisStatus ?? 'UNAVAILABLE', testCase.name)
        .toBe(testCase.expectedStatus);
    }
  });

  it('blocks the empty-expression fallback when supplied C8 analysis is FAILED', () => {
    const natal = makeMinimalNatal();
    const condition: CareerPlanetaryConditionResult = {
      planet: Planet.SATURN,
      relevance: 'PRIMARY',
      condition: 'STRONG',
      dignity: 'OWN_SIGN' as any,
      affliction: 'NONE' as any,
      motion: 'DIRECT' as any,
      combustion: 'NOT_COMBUST' as any,
      positiveFactors: [],
      negativeFactors: [],
      relatedPlanets: [],
      conditional: false,
      assessment: 'FULL',
      statement: 'Saturn is fully assessed.'
    };
    const result = buildCareerDashaAnalysis(makeInput({
      expression: Object.freeze({
        ...makeMinimalExpression(),
        analysisStatus: 'FAILED'
      }),
      natal: Object.freeze({
        ...natal,
        condition: Object.freeze([condition])
      })
    }));

    expect(result.md.direction).toBe('NEUTRAL');
    expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
    expect(result.md.expressionAnalysisStatus).toBe('FAILED');
    expect(result.md.diagnostics).toContain(
      'C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'
    );
    expect(result.evidence.find(item => item.level === 'MD')?.diagnostics).toContain(
      'C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'
    );
    expect(result.hierarchy?.diagnosticTrace?.expressionTrace?.analysisStatus).toBe('FAILED');
  });

  it('marks each period PARTIAL but the analysis UNAVAILABLE when all expression analyses FAILED', () => {
    const natal = makeMinimalNatal();
    const condition: CareerPlanetaryConditionResult = {
      planet: Planet.SATURN,
      relevance: 'PRIMARY',
      condition: 'STRONG',
      dignity: 'OWN_SIGN' as any,
      affliction: 'NONE' as any,
      motion: 'DIRECT' as any,
      combustion: 'NOT_COMBUST' as any,
      positiveFactors: [],
      negativeFactors: [],
      relatedPlanets: [],
      conditional: false,
      assessment: 'FULL',
      statement: 'Saturn is fully assessed.'
    };
    const result = buildCareerDashaAnalysis(makeInput({
      expression: Object.freeze({
        ...makeMinimalExpression(),
        analysisStatus: 'FAILED'
      }),
      natal: Object.freeze({
        ...natal,
        condition: Object.freeze([condition])
      })
    }));

    for (const period of [result.md, result.ad, result.pd]) {
      expect(period.expressionAnalysisStatus).toBe('FAILED');
      expect(period.semanticStatus).toBe('PARTIAL');
    }
    expect(result.semanticStatus).toBe('UNAVAILABLE');
  });

  describe('Test 2: Unavailable case', () => {
    it('returns planet: undefined and overallDirection: UNAVAILABLE when no Dasha', () => {
      const input = makeInput({
        horoscope: Object.freeze({
          dashaInterpretation: undefined
        } as Horoscope)
      });

      const result = buildCareerDashaAnalysis(input);

      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('UNAVAILABLE');
      expect(result.overallDirection).toBe('UNAVAILABLE');
      expect(result.md.planet).toBeUndefined();
      expect(result.ad.planet).toBeUndefined();
      expect(result.pd.planet).toBeUndefined();
    });
  });

  describe('Test 3: Determinism (two runs toEqual)', () => {
    it('produces identical results on repeated calls', () => {
      const input = makeInput();

      const result1 = buildCareerDashaAnalysis(input);
      const result2 = buildCareerDashaAnalysis(input);

      expect(result1).toEqual(result2);
    });
  });

  describe('Test 4: Immutability', () => {
    it('frozen result + arrays, horoscope not mutated', () => {
      const input = makeInput();
      const horoscopeBefore = JSON.stringify(input.horoscope);

      const result = buildCareerDashaAnalysis(input);

      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.md)).toBe(true);
      expect(Object.isFrozen(result.ad)).toBe(true);
      expect(Object.isFrozen(result.pd)).toBe(true);
      expect(Object.isFrozen(result.evidence)).toBe(true);

      const horoscopeAfter = JSON.stringify(input.horoscope);
      expect(horoscopeBefore).toBe(horoscopeAfter);
    });
  });

  describe('Test 5: No D10/transit fields present', () => {
    it('does not include D10 or transit-specific fields', () => {
      const input = makeInput();
      const result = buildCareerDashaAnalysis(input);

      // Should not have D10-specific fields
      expect(result).not.toHaveProperty('d10Qualification');
      expect(result).not.toHaveProperty('d10Evidence');

      // Should not have transit-specific fields
      expect(result).not.toHaveProperty('transit');
      expect(result).not.toHaveProperty('transitEvidence');
    });
  });

  describe('Test 6: Real-engine integration', () => {
    it('produces a coherent hierarchy with real horoscope calculation', () => {
      const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      const input = makeInput({
        horoscope
      });

      const result = buildCareerDashaAnalysis(input);

      // Should produce a valid hierarchy
      expect(result).toHaveProperty('md');
      expect(result).toHaveProperty('ad');
      expect(result).toHaveProperty('pd');
      expect(result).toHaveProperty('evidence');
      expect(result).toHaveProperty('overallEffect');
      expect(result).toHaveProperty('overallDirection');

      // With our mock Dasha data added, should have actual planets
      // If the real horoscope doesn't have Dasha, it will return unavailable
      if (horoscope.dashaInterpretation?.current) {
        expect(result.md.planet).toBeDefined();
        expect(result.ad.planet).toBeDefined();
        expect(result.pd.planet).toBeDefined();
      } else {
        // Real horoscope may not have Dasha data, so it should be unavailable
        expect(result.overallEffect).toBeNull();
        expect(result.resolutionStatus).toBe('UNAVAILABLE');
        expect(result.overallDirection).toBe('UNAVAILABLE');
      }
    });
  });

  describe('Test 7: SourceIds are activation evidence ids (not circular)', () => {
    it('sourceIds point to activation evidence ids, not the C9 occurrence id', () => {
      const input = makeInput();
      const result = buildCareerDashaAnalysis(input);

      // Check that sourceIds are not just the C9-generated id
      result.evidence.forEach(evidence => {
        expect(evidence.sourceIds).toEqual([]);
        expect(evidence.sourceIdsByEvidenceRole).toBeUndefined();
        expect(evidence.sourceIdsByCategory).toBeUndefined();
        // provenance.ruleIds carries the canonical activation rule keys that
        // produced this evidence; it must never self-reference the C9
        // occurrence id.
        expect(evidence.provenance.ruleIds ?? []).not.toContain(evidence.id);
        expect(evidence.sourceIds).not.toContain(evidence.id);
      });
    });

    it('passes actual C6 occurrences and excludes unverified C5 lordship identity', () => {
      const baseNatal = makeMinimalNatalAnalysis();
      const horoscope = makeHoroscopeWithDasha();
      const saturnTrace = buildPlanetaryInfluenceTrace(horoscope).find(
        item => item.planet === Planet.SATURN
      )!;
      const c6OccurrenceIds = [
        ...saturnTrace.environmentalInfluence.beneficAspectSources,
        ...saturnTrace.environmentalInfluence.maleficAspectSources,
        ...saturnTrace.environmentalInfluence.mixedAspectSources,
        ...saturnTrace.environmentalInfluence.unassessedAspectSources
      ].map(item => item.occurrenceId);
      const c5OccurrenceId = 'C5_TEST_SATURN_LORDSHIP_OCCURRENCE';
      const natal = Object.freeze({
        ...baseNatal,
        relevance: Object.freeze(baseNatal.relevance.map(item =>
          item.planet === Planet.SATURN
            ? Object.freeze({
                  ...item,
                  evidenceOccurrences: Object.freeze([{
                    kind: 'LORDSHIP' as const,
                    occurrenceId: c5OccurrenceId,
                    house: 10
                  }])
                })
            : item
        )),
        condition: Object.freeze(baseNatal.condition.map(item =>
          item.planet === Planet.SATURN
            ? Object.freeze({ ...item, planetaryInfluenceTrace: saturnTrace })
            : item
        ))
      });

      const result = buildCareerDashaAnalysis(makeInput({ natal }));
      const saturnMdEvidence = result.evidence.find(
        item => item.level === 'MD' && item.planet === Planet.SATURN
      )!;
      const sourceIds = saturnMdEvidence.sourceIds;
      const sourceIdsByRole = saturnMdEvidence.sourceIdsByEvidenceRole!;
      const sourceIdsByCategory = saturnMdEvidence.sourceIdsByCategory!;

      expect(c6OccurrenceIds.length).toBeGreaterThan(0);
      expect(sourceIds).not.toContain(c5OccurrenceId);
      for (const occurrenceId of c6OccurrenceIds) {
        expect(sourceIds).toContain(occurrenceId);
      }
      expect(sourceIdsByCategory.relevance).toEqual([]);
      expect(sourceIdsByCategory.relevance).not.toEqual(
        expect.arrayContaining(c6OccurrenceIds)
      );
      expect(sourceIdsByCategory.condition).toEqual(
        expect.arrayContaining(c6OccurrenceIds)
      );
      expect(sourceIdsByRole.PLANETARY_RELEVANCE ?? []).toEqual([]);
      expect(sourceIdsByRole.PLANETARY_CONDITION).toEqual(
        expect.arrayContaining(c6OccurrenceIds)
      );
      expect(sourceIdsByCategory.mechanism).toEqual([]);
      expect(sourceIdsByCategory.expression).toEqual([]);
      expect(sourceIds).not.toContain(saturnMdEvidence.id);
      expect(Object.values(sourceIdsByCategory).flat()).not.toContain(
        saturnMdEvidence.id
      );
    });
  });

  describe('Test 8: Root evidence does not infer participant from identityKey', () => {
    it('does not attach same-planet natal evidence without an explicit relationship', () => {
      // Create natal evidence with correct identityKey format: CW-CAREER-NATAL-D1-<RULE_ID>-<PLANET>
      const natalEvidence: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'CW-CAREER-NATAL-D1-SATURN_10TH_LORD-SATURN',
        evidenceId: 'natal-saturn-evidence-1',
        ruleId: 'SATURN_10TH_LORD',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 90,
        weight: 2.7,
        statement: 'Saturn as 10th lord in 10th house supports career',
        relatedEvidenceIds: [],
        sourceIds: ['source-1']
      });

      const natal: CareerNatalAnalysis = Object.freeze({
        structural: Object.freeze({
          direction: 'SUPPORT',
          strength: 'STRONG',
          primarySupport: 10,
          primaryChallenge: 0,
          supportingSupport: 5,
          supportingChallenge: 0,
          challengingSupport: 0,
          challengingChallenge: 0,
          mixedWeight: 0,
          evidence: [],
          primaryEvidenceIds: [],
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          conflicts: [],
          statement: 'Strong structural support'
        }),
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: [natalEvidence],
        conflicts: [],
        reasoningTrace: Object.freeze({
          primaryPromise: [natalEvidence],
          secondarySupport: [],
          modifiers: [],
          yogas: [],
          varga: [],
          dasha: [],
          transit: []
        })
      });

      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: [],
        evidenceIds: [],
        unresolvedEvidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        statement: 'No expressions'
      });

      const input: CareerDashaIntegrationInput = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression
      });

      const result = buildCareerDashaAnalysis(input);

      // Find evidence for SATURN planet
      const saturnEvidence = result.evidence.find(e => e.planet === Planet.SATURN);
      expect(saturnEvidence).toBeDefined();

      // natalRootIds contains the natal semantic identityKey, not its occurrence ID
      if (saturnEvidence) {
        expect(saturnEvidence.provenance.natalRootIds).toEqual([]);
      }
    });

    it.each(['MODIFIER', 'SECONDARY_SUPPORT'] as const)(
      'does not resolve a planet with %s natal evidence as a promise root',
      layer => {
      const modifierEvidence: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'CW-CAREER-NATAL-D1-SATURN_10TH_LORD-SATURN',
        evidenceId: 'natal-saturn-modifier',
        ruleId: 'SATURN_10TH_LORD',
        layer,
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 90,
        weight: 2.7,
        statement: 'Modifier evidence for Saturn.',
        relatedEvidenceIds: [],
        sourceIds: ['source-modifier']
      });
      const natal = Object.freeze({
        ...makeMinimalNatal(),
        evidence: Object.freeze([modifierEvidence])
      });

      const result = buildCareerDashaAnalysis(makeInput({ natal }));
      const saturnEvidence = result.evidence.filter(e => e.planet === Planet.SATURN);

      expect(saturnEvidence.length).toBeGreaterThan(0);
      expect(saturnEvidence.every(e => e.provenance.natalRootIds.length === 0)).toBe(true);
      expect(result.rootEvidenceIds).toEqual([]);
      }
    );

    it('natalRootIds are empty when no planet specified', () => {
      const input = makeInput();
      const result = buildCareerDashaAnalysis(input);

      // Check that evidence without a planet has empty natalRootIds
      const evidenceWithoutPlanet = result.evidence.filter(e => !e.planet);
      evidenceWithoutPlanet.forEach(evidence => {
        expect(evidence.provenance.natalRootIds).toEqual([]);
      });
    });
  });

  describe('Test 9: INSUFFICIENT_DATA maps to UNAVAILABLE at adapter', () => {
    it('missing data maps to UNAVAILABLE, not NEUTRAL', () => {
      const input = makeInput({
        horoscope: Object.freeze({
          dashaInterpretation: undefined
        } as Horoscope)
      });

      const result = buildCareerDashaAnalysis(input);

      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('UNAVAILABLE');
      expect(result.overallDirection).toBe('UNAVAILABLE');
      // Should NOT be NEUTRAL (missing evidence ≠ negative evidence)
      expect(result.overallDirection).not.toBe('NEUTRAL');
    });
  });

  describe('Test 10: Missing AD/PD planet timing does NOT default to Sun', () => {
    it('when AD/PD planet is missing, planet remains undefined with INSUFFICIENT_DATA', () => {
      const input = makeInput({
        horoscope: makeHoroscopeWithPartialDasha()
      });

      const result = buildCareerDashaAnalysis(input);

      // MD should have planet (it's present)
      expect(result.md.planet).toBe(Planet.SATURN);

      // AD and PD should have undefined planet (missing from timing)
      expect(result.ad.planet).toBeUndefined();
      expect(result.pd.planet).toBeUndefined();

      // AD and PD should have INSUFFICIENT_DATA effect
      expect(result.ad.effect).toBe('INSUFFICIENT_DATA');
      expect(result.pd.effect).toBe('INSUFFICIENT_DATA');

      // AD and PD should have UNAVAILABLE direction
      expect(result.ad.direction).toBe('UNAVAILABLE');
      expect(result.pd.direction).toBe('UNAVAILABLE');

      // AD and PD should NOT resolve to Sun activation even if Sun is career-relevant
      expect(result.ad.planet).not.toBe(Planet.SUN);
      expect(result.pd.planet).not.toBe(Planet.SUN);
    });
  });

  describe('Test 11: Identity strings do not establish natal root ownership', () => {
    it('optional OBJECT_KEY segment cannot establish ownership', () => {
      // Create natal evidence with canonical CW-... format including optional OBJECT_KEY
      // Format: CW-CAREER-NATAL-D1-SATURN_10TH_LORD-SATURN-10TH_HOUSE
      const natalEvidence: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'CW-CAREER-NATAL-D1-SATURN_10TH_LORD-SATURN-10TH_HOUSE',
        evidenceId: 'natal-saturn-10th-evidence',
        ruleId: 'SATURN_10TH_LORD',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 90,
        weight: 2.7,
        statement: 'Saturn as 10th lord in 10th house supports career',
        relatedEvidenceIds: [],
        sourceIds: ['source-1']
      });

      const natal: CareerNatalAnalysis = Object.freeze({
        structural: Object.freeze({
          direction: 'SUPPORT',
          strength: 'STRONG',
          primarySupport: 10,
          primaryChallenge: 0,
          supportingSupport: 5,
          supportingChallenge: 0,
          challengingSupport: 0,
          challengingChallenge: 0,
          mixedWeight: 0,
          evidence: [],
          primaryEvidenceIds: [],
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          conflicts: [],
          statement: 'Strong structural support'
        }),
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: [natalEvidence],
        conflicts: [],
        reasoningTrace: Object.freeze({
          primaryPromise: [natalEvidence],
          secondarySupport: [],
          modifiers: [],
          yogas: [],
          varga: [],
          dasha: [],
          transit: []
        })
      });

      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: [],
        evidenceIds: [],
        unresolvedEvidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        statement: 'No expressions'
      });

      const input: CareerDashaIntegrationInput = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression
      });

      const result = buildCareerDashaAnalysis(input);

      // Find evidence for SATURN planet
      const saturnEvidence = result.evidence.find(e => e.planet === Planet.SATURN);
      expect(saturnEvidence).toBeDefined();

      // natalRootIds contains the natal semantic identityKey, not its occurrence ID
      if (saturnEvidence) {
        expect(saturnEvidence.provenance.natalRootIds).toEqual([]);
      }
    });

    it('non-canonical identityKey (occurrence-ID fallback) is safely ignored', () => {
      // Create natal evidence with non-canonical identityKey (raw occurrence-ID fallback)
      // This simulates classifyReasoningEvidence fallback when neither planet nor house is present
      const nonCanonicalEvidence: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'raw-occurrence-id-fallback-12345', // Not CW-... format
        evidenceId: 'raw-fallback-evidence',
        ruleId: 'UNKNOWN_RULE',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 90,
        weight: 2.7,
        statement: 'Fallback evidence without canonical identity',
        relatedEvidenceIds: [],
        sourceIds: ['source-1']
      });

      const natal: CareerNatalAnalysis = Object.freeze({
        structural: Object.freeze({
          direction: 'SUPPORT',
          strength: 'STRONG',
          primarySupport: 10,
          primaryChallenge: 0,
          supportingSupport: 5,
          supportingChallenge: 0,
          challengingSupport: 0,
          challengingChallenge: 0,
          mixedWeight: 0,
          evidence: [],
          primaryEvidenceIds: [],
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          conflicts: [],
          statement: 'Strong structural support'
        }),
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: [nonCanonicalEvidence],
        conflicts: [],
        reasoningTrace: Object.freeze({
          primaryPromise: [nonCanonicalEvidence],
          secondarySupport: [],
          modifiers: [],
          yogas: [],
          varga: [],
          dasha: [],
          transit: []
        })
      });

      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: [],
        evidenceIds: [],
        unresolvedEvidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        statement: 'No expressions'
      });

      const input: CareerDashaIntegrationInput = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression
      });

      const result = buildCareerDashaAnalysis(input);

      // Non-canonical evidence should be safely ignored (not mis-parsed)
      // The function should not throw or mis-identify a planet from the non-canonical key
      expect(result.evidence).toBeDefined();
      // All natalRootIds should be empty since non-canonical key was ignored
      result.evidence.forEach(evidence => {
        expect(evidence.provenance.natalRootIds).toEqual([]);
      });
    });

    it('identityKey starting with CW but with insufficient segments is safely ignored', () => {
      // Create evidence with CW prefix but insufficient segments (< 6)
      const invalidCanonicalEvidence: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'CW-CAREER-NATAL', // Only 3 segments (less than required 6)
        evidenceId: 'invalid-evidence',
        ruleId: 'TEST_RULE',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 90,
        weight: 2.7,
        statement: 'Invalid canonical evidence',
        relatedEvidenceIds: [],
        sourceIds: ['source-1']
      });

      const natal: CareerNatalAnalysis = Object.freeze({
        structural: Object.freeze({
          direction: 'SUPPORT',
          strength: 'STRONG',
          primarySupport: 10,
          primaryChallenge: 0,
          supportingSupport: 5,
          supportingChallenge: 0,
          challengingSupport: 0,
          challengingChallenge: 0,
          mixedWeight: 0,
          evidence: [],
          primaryEvidenceIds: [],
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          conflicts: [],
          statement: 'Strong structural support'
        }),
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: [invalidCanonicalEvidence],
        conflicts: [],
        reasoningTrace: Object.freeze({
          primaryPromise: [invalidCanonicalEvidence],
          secondarySupport: [],
          modifiers: [],
          yogas: [],
          varga: [],
          dasha: [],
          transit: []
        })
      });

      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: [],
        evidenceIds: [],
        unresolvedEvidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        statement: 'No expressions'
      });

      const input: CareerDashaIntegrationInput = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression
      });

      const result = buildCareerDashaAnalysis(input);

      // Invalid canonical evidence should be safely ignored (not mis-parsed)
      expect(result.evidence).toBeDefined();
      // All natalRootIds should be empty since invalid key was ignored
      result.evidence.forEach(evidence => {
        expect(evidence.provenance.natalRootIds).toEqual([]);
      });
    });

    it('CW-prefixed key with invalid domain/axis/source is safely ignored', () => {
      // Create evidence with CW prefix and ≥6 segments but invalid domain/axis/source
      const invalidEnumEvidence: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'CW-INVALID_DOMAIN-NATAL-D1-SATURN_10TH_LORD-SATURN', // Invalid domain
        evidenceId: 'invalid-domain-evidence',
        ruleId: 'SATURN_10TH_LORD',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 90,
        weight: 2.7,
        statement: 'Evidence with invalid domain',
        relatedEvidenceIds: [],
        sourceIds: ['source-1']
      });

      const natal: CareerNatalAnalysis = Object.freeze({
        structural: Object.freeze({
          direction: 'SUPPORT',
          strength: 'STRONG',
          primarySupport: 10,
          primaryChallenge: 0,
          supportingSupport: 5,
          supportingChallenge: 0,
          challengingSupport: 0,
          challengingChallenge: 0,
          mixedWeight: 0,
          evidence: [],
          primaryEvidenceIds: [],
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          conflicts: [],
          statement: 'Strong structural support'
        }),
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: [invalidEnumEvidence],
        conflicts: [],
        reasoningTrace: Object.freeze({
          primaryPromise: [invalidEnumEvidence],
          secondarySupport: [],
          modifiers: [],
          yogas: [],
          varga: [],
          dasha: [],
          transit: []
        })
      });

      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: [],
        evidenceIds: [],
        unresolvedEvidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        statement: 'No expressions'
      });

      const input: CareerDashaIntegrationInput = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression
      });

      const result = buildCareerDashaAnalysis(input);

      // Evidence with invalid domain should be safely ignored
      expect(result.evidence).toBeDefined();
      // All natalRootIds should be empty since invalid key was ignored
      result.evidence.forEach(evidence => {
        expect(evidence.provenance.natalRootIds).toEqual([]);
      });
    });

    it('hyphenated ruleId cannot establish ownership', () => {
      // Create evidence where ruleId originally contained hyphens
      // After normalization by buildEvidenceIdentityKey, hyphens become underscores
      // Format: CW-CAREER-NATAL-D1-SATURN_10TH_LORD_EXAM-SATURN
      // Original ruleId: 'SATURN-10TH-LORD-EXAM' -> normalized: 'SATURN_10TH_LORD_EXAM'
      const hyphenatedRuleIdEvidence: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'CW-CAREER-NATAL-D1-SATURN_10TH_LORD_EXAM-SATURN',
        evidenceId: 'hyphenated-ruleid-evidence',
        ruleId: 'SATURN_10TH_LORD_EXAM',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 90,
        weight: 2.7,
        statement: 'Evidence with hyphenated ruleId (normalized)',
        relatedEvidenceIds: [],
        sourceIds: ['source-1']
      });

      const natal: CareerNatalAnalysis = Object.freeze({
        structural: Object.freeze({
          direction: 'SUPPORT',
          strength: 'STRONG',
          primarySupport: 10,
          primaryChallenge: 0,
          supportingSupport: 5,
          supportingChallenge: 0,
          challengingSupport: 0,
          challengingChallenge: 0,
          mixedWeight: 0,
          evidence: [],
          primaryEvidenceIds: [],
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          conflicts: [],
          statement: 'Strong structural support'
        }),
        relevance: [],
        condition: [],
        lordRelationships: [],
        direction: 'SUPPORT',
        strength: 'STRONG',
        evidence: [hyphenatedRuleIdEvidence],
        conflicts: [],
        reasoningTrace: Object.freeze({
          primaryPromise: [hyphenatedRuleIdEvidence],
          secondarySupport: [],
          modifiers: [],
          yogas: [],
          varga: [],
          dasha: [],
          transit: []
        })
      });

      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: [],
        evidenceIds: [],
        unresolvedEvidenceIds: [],
        sourceIds: [],
        ruleIds: [],
        statement: 'No expressions'
      });

      const input: CareerDashaIntegrationInput = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression
      });

      const result = buildCareerDashaAnalysis(input);

      // Find evidence for SATURN planet
      const saturnEvidence = result.evidence.find(e => e.planet === Planet.SATURN);
      expect(saturnEvidence).toBeDefined();

      // natalRootIds contains the natal semantic identityKey, not its occurrence ID
      // Subject key (SATURN) should be at the correct position (index 5) despite normalized ruleId
      if (saturnEvidence) {
        expect(saturnEvidence.provenance.natalRootIds).toEqual([]);
      }
    });
  });

  describe('E-03 review: producer occurrence ownership', () => {
    const id = 'REVIEW_REAL_YOGA_OCCURRENCE';
    const yoga = (planet: Planet) => ({
      type: YogaType.SHASHA, category: YogaCategory.RAJA, strength: YogaStrength.STRONG,
      planets: [planet], houses: [10],
      evidence: [{ ruleId: 'FIXTURE_YOGA_RULE', reason: 'Synthetic producer record',
        planets: [planet], houses: [10], sourceOccurrenceId: id }]
    });
    it.each(['unique', 'cross-yoga', 'cross-producer'] as const)('C5 global occurrence uniqueness: %s', mode => {
      const base = makeHoroscopeWithDasha();
      const horoscope = { ...base, yogas: { yogas: mode === 'cross-yoga'
        ? [yoga(Planet.SATURN), yoga(Planet.JUPITER)] : [yoga(Planet.SATURN)] } };
      if (mode === 'cross-producer') horoscope.natalGrahaDrishti = {
        ...base.natalGrahaDrishti!, aspects: [{ ...base.natalGrahaDrishti!.aspects[0], occurrenceId: id }]
      };
      const natal = buildCareerNatalAnalysis({ horoscope });
      const relevance = natal.relevance.find(row => row.planet === Planet.SATURN)!;
      expect(relevance.evidenceOccurrences?.some(row => row.occurrenceId === id)).toBe(true);
      const sources = resolveC5SourceOccurrences(horoscope, natal, Planet.SATURN, relevance);
      const canonical = buildCareerDashaAnalysis(makeInput({ horoscope, natal }));
      const md = canonical.evidence.find(row => row.level === 'MD')!;
      if (mode === 'unique') {
        expect(sources).toContain(id);
        expect(md.sourceIdsByCategory?.relevance).toContain(id);
        expect(md.sourceIds).toContain(id);
      } else {
        expect(sources).not.toContain(id);
        expect(md.sourceIds).not.toContain(id);
      }
    });

    it.each(['one-absent', 'all-absent', 'resolved-empty'] as const)('C6 category independence: %s', mode => {
      const horoscope = makeHoroscopeWithDasha();
      const natal = buildCareerNatalAnalysis({ horoscope });
      const candidate = natal.condition.find(row => resolveC6SourceOccurrences(natal, row.planet, row).length > 0)!;
      const trace = candidate.planetaryInfluenceTrace!;
      const env = trace.environmentalInfluence;
      const sample = [...env.beneficAspectSources, ...env.maleficAspectSources,
        ...env.mixedAspectSources, ...env.unassessedAspectSources][0];
      const make = (n: number) => ({ ...sample, occurrenceId: `C6_REVIEW_${n}` });
      const categories = {
        beneficAspectSources: mode === 'resolved-empty' ? [] : undefined,
        maleficAspectSources: mode === 'all-absent' ? undefined : [make(1)],
        mixedAspectSources: mode === 'all-absent' ? undefined : [make(2)],
        unassessedAspectSources: mode === 'all-absent' ? undefined : [make(3)]
      };
      const patched = { ...candidate, planetaryInfluenceTrace: {
        ...trace, environmentalInfluence: { ...env, ...categories } as typeof env
      } };
      const fixture = { ...natal, condition: natal.condition.map(row => row.planet === patched.planet ? patched : row) };
      expect(resolveC6SourceOccurrences(fixture, patched.planet, patched)).toEqual(
        mode === 'all-absent' ? [] : ['C6_REVIEW_1', 'C6_REVIEW_2', 'C6_REVIEW_3']);
      expect(c6OccurrenceCoverageDiagnostics(fixture, patched.planet, patched)
        .filter(code => code.startsWith('C9_C6_OCCURRENCE_CATEGORY_UNAVAILABLE:'))).toHaveLength(
        mode === 'all-absent' ? 4 : mode === 'one-absent' ? 1 : 0);
    });

    it('blocks a genuine C11 HIGH to MEDIUM transition after removing the last false references', () => {
      const natal = makeMinimalNatalAnalysis();
      const dasha = buildCareerDashaAnalysis(makeInput({ natal }));
      const hierarchy = dasha.hierarchy!;
      const md = hierarchy.md;
      const first = md.evidence[0];
      const falseId = first.id;
      const oldRow = { ...first, sourceIds: [falseId], activationRuleIds: [falseId],
        relevanceEvidenceIds: [falseId], conditionEvidenceIds: [], expressionEvidenceIds: [] };
      const contaminated = { ...hierarchy, md: { ...md, evidence: [oldRow] } };
      const corrected = buildCanonicalEvidence(contaminated, natal).find(row => row.level === 'MD')!;
      expect(corrected.sourceIds).toEqual([]);
      expect(corrected.provenance.ruleIds ?? []).toEqual([]);
      const completeInput = {
        natalDirection: 'SUPPORT', natalStrength: 'STRONG',
        dashaEffect: 'ACTIVATES', dashaDirection: 'SUPPORT',
        d10Direction: 'SUPPORT', d10Strength: 'STRONG',
        expressionDirection: 'SUPPORTED', expressionStrength: 'STRONG',
        transitDirection: 'SUPPORT', availableEvidenceIdentities: ['natal-semantic-1'],
        evidenceIds: ['natal-semantic-1']
      } as const;
      const before = synthesizeCareerFinal({ ...completeInput,
        sourceIds: oldRow.sourceIds, ruleIds: oldRow.activationRuleIds });
      const after = synthesizeCareerFinal({ ...completeInput,
        sourceIds: corrected.sourceIds, ruleIds: corrected.provenance.ruleIds ?? [] });
      expect(before.confidence).toBe('HIGH');
      expect(after.confidence).toBe('MEDIUM');
      expect(after.sourceIds).toEqual([]);
      expect(after.ruleIds).toEqual([]);
      expect(after.confidenceReasons).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: 'EVIDENCE_QUALITY_MODERATE' })
      ]));
      expect(classifyCw01e03OwnerAcceptance(before, after)).toMatchObject({
        status: 'OWNER_RULING_REQUIRED',
        diagnostics: expect.arrayContaining([{ field: 'confidence', before: 'HIGH', after: 'MEDIUM' }])
      });
      expect(after.finalStatus).toBe(before.finalStatus);
    });

    it.each(['valid', 'missing', 'duplicate-candidate', 'shared-source', 'duplicate-row',
      'multiple-participants', 'different-planet'] as const)('mechanism occurrence isolation: %s', mode => {
      const original = makeCanonicalExpressionInput(['CANDIDATE']).mechanismCandidates[0];
      const row: CareerMechanismCandidate['evidence'][number] = {
        evidenceId: 'REVIEW_MECHANISM_OCCURRENCE', mechanismType: 'RESEARCH',
        source: 'PATTERN', role: 'ESTABLISHING', relationshipIds: [],
        participantIds: mode === 'multiple-participants' ? ['PLANET:SATURN', 'PLANET:JUPITER']
          : mode === 'different-planet' ? ['PLANET:JUPITER'] : ['PLANET:SATURN'],
        explanation: 'Synthetic source record'
      };
      const candidate: CareerMechanismCandidate = { ...original,
        evidence: mode === 'duplicate-row' ? [row, { ...row }] : [row],
        provenance: { ...original.provenance, evidenceIds: [row.evidenceId] }
      };
      const candidates = mode === 'missing' ? [] :
        mode === 'duplicate-candidate' ? [candidate, { ...candidate }] :
        mode === 'shared-source' ? [candidate, { ...candidate, candidateId: 'OTHER' }] : [candidate];
      const result = buildCareerDashaAnalysis({
        ...makeInput({ natal: makeMinimalNatalAnalysis(), mechanismCandidates: candidates }),
        mechanismAwareInput: { mechanismId: candidate.candidateId, participantIds: ['PLANET:SATURN'],
          sourceEvidenceIds: [row.evidenceId], ruleIds: [] }
      });
      const md = result.evidence.find(item => item.level === 'MD')!;
      expect(md.sourceIdsByCategory?.mechanism ?? []).toEqual(mode === 'valid' ? [row.evidenceId] : []);
      expect(result.evidence.filter(item => item.level !== 'MD').flatMap(item => item.sourceIds)).not.toContain(row.evidenceId);
    });
  });

  describe('P2-11C Gate 3: Mechanism-aware activation', () => {
    it('should resolve planet associations from explicit participant identities', () => {
      const natal = makeMinimalNatalAnalysis();

      const mechanismAwareInput: CareerDashaMechanismAwareInput = Object.freeze({
        mechanismId: 'MECH_AUTHORITY_001',
        participantIds: ['PLANET:SUN', 'PLANET:MARS'],
        sourceEvidenceIds: ['EVIDENCE_001', 'EVIDENCE_002'],
        ruleIds: ['RULE_AUTH_001']
      });

      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression: makeMinimalExpressionAnalysis(),
        mechanismAwareInput
      });

      const result = buildCareerDashaAnalysis(input);

      // Statement should indicate mechanism-aware input
      expect(result.statement).toContain('Mechanism-aware: true');
      expect(result.statement).toContain('MECH_AUTHORITY_001');

      // Planet contexts should be built from participantIds
      // SUN and MARS should be in the planet contexts
      if (result.hierarchy && result.hierarchy.md) {
        expect(result.hierarchy.md.planet).toBeDefined();
      }
    });

    it('should return explicit UNAVAILABLE when participant/planet identity cannot be resolved', () => {
      const natal = makeMinimalNatalAnalysis();

      const mechanismAwareInput: CareerDashaMechanismAwareInput = Object.freeze({
        mechanismId: 'MECH_INVALID_001',
        participantIds: ['INVALID_PARTICIPANT_ID'], // Not a valid PLANET:{Planet} format
        sourceEvidenceIds: ['EVIDENCE_001'],
        ruleIds: ['RULE_INVALID_001']
      });

      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression: makeMinimalExpressionAnalysis(),
        mechanismAwareInput
      });

      const result = buildCareerDashaAnalysis(input);

      // Should not fabricate a planet - unavailable participant should be skipped
      // Statement should indicate mechanism-aware input
      expect(result.statement).toContain('Mechanism-aware: true');
    });

    it('should never treat unavailable activation as negative activation', () => {
      const natal = makeMinimalNatalAnalysis();

      const mechanismAwareInput: CareerDashaMechanismAwareInput = Object.freeze({
        mechanismId: 'MECH_TEST_001',
        participantIds: [], // Empty participant IDs
        sourceEvidenceIds: [],
        ruleIds: []
      });

      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression: makeMinimalExpressionAnalysis(),
        mechanismAwareInput
      });

      const result = buildCareerDashaAnalysis(input);

      // UNAVAILABLE should not be treated as negative (CHALLENGE)
      // The overall direction should not be CHALLENGE just because participants are empty
      expect(result.overallDirection).not.toBe('CHALLENGE');
    });

    it('should never create a mechanism or natal promise', () => {
      const natal = makeMinimalNatalAnalysis();

      const mechanismAwareInput: CareerDashaMechanismAwareInput = Object.freeze({
        mechanismId: 'MECH_TEST_001',
        participantIds: ['PLANET:JUPITER'],
        sourceEvidenceIds: ['EVIDENCE_001'],
        ruleIds: ['RULE_TEST_001']
      });

      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression: makeMinimalExpressionAnalysis(),
        mechanismAwareInput
      });

      const result = buildCareerDashaAnalysis(input);

      // C9 should not create mechanisms or natal promises
      // It only activates existing natal promises
      // The evidence should be Dasha activation evidence, not natal promise evidence
      result.evidence.forEach(evidence => {
        expect(evidence.provenance.source).toBe('C9_DASHA');
      });
    });

    it('rejects opaque mechanism source and rule strings without an upstream record', () => {
      const result = buildCareerDashaAnalysis({
        ...makeInput({ natal: makeMinimalNatalAnalysis() }),
        mechanismAwareInput: {
          mechanismId: 'MECH_TEST_001', participantIds: ['PLANET:SATURN'],
          sourceEvidenceIds: ['SOURCE_EVIDENCE_001', 'SOURCE_EVIDENCE_002'],
          ruleIds: ['RULE_QUAL_001', 'RULE_QUAL_002']
        }
      });
      expect(result.statement).toContain('MECH_TEST_001');
      expect(result.evidence.length).toBeGreaterThan(0);
      for (const row of result.evidence) {
        expect(row.sourceIds).not.toContain('SOURCE_EVIDENCE_001');
        expect(row.sourceIds).not.toContain('SOURCE_EVIDENCE_002');
        expect(row.provenance.ruleIds ?? []).not.toContain('RULE_QUAL_001');
        expect(row.provenance.ruleIds ?? []).not.toContain('RULE_QUAL_002');
        expect(row.sourceIds).not.toContain(row.id);
      }
    });

    it('should read MD/AD/PD timing verbatim from horoscope.dashaInterpretation', () => {
      const horoscope = makeHoroscopeWithDasha();
      const natal = makeMinimalNatalAnalysis();

      const mechanismAwareInput: CareerDashaMechanismAwareInput = Object.freeze({
        mechanismId: 'MECH_TEST_001',
        participantIds: ['PLANET:SATURN'],
        sourceEvidenceIds: ['EVIDENCE_001'],
        ruleIds: ['RULE_TEST_001']
      });

      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        horoscope,
        natal,
        expression: makeMinimalExpressionAnalysis(),
        mechanismAwareInput
      });

      const result = buildCareerDashaAnalysis(input);

      // MD timing should match horoscope.dashaInterpretation
      expect(result.md.planet).toBe(Planet.SATURN);
      expect(result.md.start).toBe('2020-01-01');
      expect(result.md.end).toBe('2025-01-01');

      // AD timing should match horoscope.dashaInterpretation
      expect(result.ad.planet).toBe(Planet.JUPITER);
      expect(result.ad.start).toBe('2020-01-01');
      expect(result.ad.end).toBe('2022-01-01');

      // PD timing should match horoscope.dashaInterpretation
      expect(result.pd.planet).toBe(Planet.MERCURY);
      expect(result.pd.start).toBe('2020-01-01');
      expect(result.pd.end).toBe('2021-01-01');
    });

    it('should use legacy planet-derived path with explicit limitation diagnostic when mechanismAwareInput is absent', () => {
      const natal = makeMinimalNatalAnalysis();

      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression: makeMinimalExpressionAnalysis()
        // mechanismAwareInput absent - legacy path
      });

      const result = buildCareerDashaAnalysis(input);

      // Statement should indicate legacy path
      expect(result.statement).toContain('Mechanism-aware: false');
      expect(result.statement).toContain('legacy path');
      expect(result.evidence.every(evidence =>
        evidence.sourceIdsByCategory === undefined
      )).toBe(true);
    });

    it('should not use expressionId/candidateId/mode fallbacks for planet resolution', () => {
      const natal = makeMinimalNatalAnalysis();

      const mechanismAwareInput: CareerDashaMechanismAwareInput = Object.freeze({
        mechanismId: 'MECH_TEST_001',
        participantIds: ['PLANET:VENUS'],
        sourceEvidenceIds: ['EVIDENCE_001'],
        ruleIds: ['RULE_TEST_001']
      });

      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression: makeMinimalExpressionAnalysis(),
        mechanismAwareInput
      });

      const result = buildCareerDashaAnalysis(input);

      // Should resolve VENUS from participantId, not from expression mode or candidateId
      expect(result.statement).toContain('MECH_TEST_001');
    });

    it('should trace expressions attributed to planets outside the participant set', () => {
      const natal = makeMinimalNatalAnalysis();

      const expression: CareerExpressionAnalysis = Object.freeze({
        expressions: Object.freeze([
          Object.freeze({
            expressionId: 'EXPR_OUTSIDE_PARTICIPANTS',
            mode: 'EMPLOYMENT' as CareerManifestationMode,
            direction: 'SUPPORTED' as const,
            strength: 'STRONG' as const,
            evidence: Object.freeze([Object.freeze({
              id: 'EV_OUTSIDE_PARTICIPANTS',
              mode: 'EMPLOYMENT' as CareerManifestationMode,
              role: 'STRUCTURAL' as const,
              statement: 'Jupiter employment evidence.',
              weight: 1,
              planets: Object.freeze([Planet.JUPITER]),
              houses: Object.freeze([7])
            })]),
            supportingEvidenceIds: Object.freeze(['EV_OUTSIDE_PARTICIPANTS']),
            statement: 'Jupiter employment expression.',
            conditional: false
          }),
          Object.freeze({
            expressionId: 'EXPR_INSIDE_PARTICIPANTS',
            mode: 'LEADERSHIP' as CareerManifestationMode,
            direction: 'SUPPORTED' as const,
            strength: 'STRONG' as const,
            evidence: Object.freeze([Object.freeze({
              id: 'EV_INSIDE_PARTICIPANTS',
              mode: 'LEADERSHIP' as CareerManifestationMode,
              role: 'STRUCTURAL' as const,
              statement: 'Saturn leadership evidence.',
              weight: 1,
              planets: Object.freeze([Planet.SATURN]),
              houses: Object.freeze([10])
            })]),
            supportingEvidenceIds: Object.freeze(['EV_INSIDE_PARTICIPANTS']),
            statement: 'Saturn leadership expression.',
            conditional: false
          })
        ]),
        analysisStatus: 'EXECUTED',
        statement: 'Mixed participant attribution.'
      });

      const mechanismAwareInput: CareerDashaMechanismAwareInput = Object.freeze({
        mechanismId: 'MECH_TEST_001',
        participantIds: ['PLANET:SATURN'],
        sourceEvidenceIds: [],
        ruleIds: []
      });

      const input: CareerDashaIntegrationInputExtended = Object.freeze({
        horoscope: makeHoroscopeWithDasha(),
        natal,
        expression,
        mechanismAwareInput
      });

      const result = buildCareerDashaAnalysis(input);
      const traceEntries =
        result.hierarchy?.diagnosticTrace?.expressionTrace?.traceEntries ?? [];

      expect(traceEntries).toEqual(expect.arrayContaining([
        expect.stringContaining('EXPR_OUTSIDE_PARTICIPANTS'),
        expect.stringContaining('outside mechanism-aware participant set')
      ]));
      expect(traceEntries).not.toEqual(expect.arrayContaining([
        expect.stringContaining('EXPR_INSIDE_PARTICIPANTS')
      ]));
    });
  });

  describe('PBA-04: Selected Career Dasha Canonical Analysis', () => {
    it('selected MD/AD planets+dates equal the PBA-03 selection', () => {
      const input = makeInput();
      const selectedPeriod = makeSelectedPeriod();

      const result = buildSelectedCareerDashaCanonicalAnalysis({
        ...input,
        selectedPeriod
      });

      if (!result) {
        throw new Error('Expected result to be defined');
      }

      // MD should match selected period verbatim
      expect(result.md.planet).toBe(Planet.SATURN);
      expect(result.md.start).toBe('2020-01-01');
      expect(result.md.end).toBe('2025-01-01');

      // AD should match selected period verbatim
      expect(result.ad.planet).toBe(Planet.JUPITER);
      expect(result.ad.start).toBe('2020-01-01');
      expect(result.ad.end).toBe('2022-01-01');
      expect(result.md).not.toHaveProperty('periodId');
      expect(result.ad).not.toHaveProperty('periodId');
      expect(result.md.periodId).not.toBe(selectedPeriod.selectedPeriodId);
      expect(result.periodIdentityState).toBe('LEGACY');
      expect(result.reportIdentityValidation).toBeUndefined();
    });

    it('carries selected node identities without using the selected-period key', () => {
      const input = makeInput();
      const selectedPeriod = makeSelectedPeriod();
      const canonicalSelectedPeriod = makeSelectedPeriodWithCanonicalIds();
      const mdPeriodId = canonicalSelectedPeriod.mahadashaNode.periodId;
      const adPeriodId = canonicalSelectedPeriod.antardashaNode.periodId;

      const result = buildSelectedCareerDashaCanonicalAnalysis({
        ...input,
        selectedPeriod: canonicalSelectedPeriod
      });

      if (!result) {
        throw new Error('Expected result to be defined');
      }

      expect(result.md.periodId).toBe(mdPeriodId);
      expect(result.md.periodId).not.toBe(selectedPeriod.selectedPeriodId);
      expect(result.md).not.toHaveProperty('parentPeriodId');
      expect(result.ad.periodId).toBe(adPeriodId);
      expect(result.ad.parentPeriodId).toBe(canonicalSelectedPeriod.mahadashaNode.periodId);
      expect(result.periodIdentityState).toBe('CANONICAL');
      expect(result.reportIdentityValidation).toBeUndefined();
      expect(result.pd).not.toHaveProperty('periodId');
      expect(result.md.assessment.level).toBe('MD');
      expect(result.ad.assessment.level).toBe('AD');
      expect(result.pd.assessment.level).toBe('PD');

      const selectedLevels = [
        ['MD', result.md],
        ['AD', result.ad],
        ['PD', result.pd]
      ] as const;
      const convergence = result.hierarchy?.linkageConvergence ?? [];
      expect(convergence.map(item => item.linkageAssessment))
        .toEqual(result.hierarchy?.linkageAssessments);
      expect(convergence.map(item => item.linkageAssessment.planet)).toEqual([
        selectedPeriod.mahadashaNode.planet,
        selectedPeriod.antardashaNode.planet,
        undefined
      ]);
      expect(convergence[2].linkageAssessment.evidence).toEqual([]);
      expect(convergence[2].linkageAssessment.diagnostics).toContain(
        'CAREER_LINKAGE_UNRESOLVED_PERIOD_PLANET'
      );
      expect(convergence[2]).not.toHaveProperty('c5FamilyAvailability');
      expect(convergence[2]).not.toHaveProperty('c6ConditionCompleteness');
      for (const [level, period] of selectedLevels) {
        const trace = result.hierarchy?.diagnosticTrace?.levels.find(item => item.level === level);
        const linkage = result.hierarchy?.linkageAssessments?.find(item => item.level === level);
        expect(period.assessment.sourceCoverage.expression).toBe(
          trace?.expressionAnalysisStatus === 'EXECUTED'
            ? 'FULL'
            : trace?.expressionAnalysisStatus === 'PARTIAL'
              ? 'PARTIAL'
              : 'UNAVAILABLE'
        );
        const c5Coverage = (linkage?.familyCoverage ?? []).filter(item =>
          item.family.startsWith('C5_')
        );
        const expectedRelevance = c5Coverage.length === 5 &&
          c5Coverage.every(item => item.status === 'ASSESSED')
          ? 'FULL'
          : c5Coverage.length === 0 || c5Coverage.every(item => item.status === 'UNAVAILABLE')
            ? 'UNAVAILABLE'
            : 'PARTIAL';
        expect(period.assessment.sourceCoverage.relevance).toBe(expectedRelevance);
        expect(period.assessment.sourceCoverage.condition).toBe(
          period.conditionAssessment ?? 'UNAVAILABLE'
        );
        expect(period.assessment.sourceCoverage.linkage).toBe(
          linkage?.assessmentState ?? 'UNAVAILABLE'
        );
        expect(period.assessment.linkageFamilyCoverage).toEqual(linkage?.familyCoverage ?? []);
      }
      expect(new Set(selectedLevels.map(([, period]) =>
        period.assessment.sourceCoverage.relevance
      )).size).toBeGreaterThan(1);
      expect(new Set(selectedLevels.map(([, period]) =>
        period.assessment.sourceCoverage.linkage
      )).size).toBeGreaterThan(1);
    });

    it('preserves canonical MD/AD/PD IDs and their exact parent chain', () => {
      const selectedPeriod = makeSelectedPeriodWithCanonicalPd();
      const result = buildSelectedCareerDashaCanonicalAnalysis({
        ...makeInput(),
        selectedPeriod
      });

      if (!result) {
        throw new Error('Expected result to be defined');
      }

      expect(result.md.periodId).toBe(selectedPeriod.mahadashaNode.periodId);
      expect(result.md).not.toHaveProperty('parentPeriodId');
      expect(result.ad.periodId).toBe(selectedPeriod.antardashaNode.periodId);
      expect(result.ad.parentPeriodId).toBe(selectedPeriod.mahadashaNode.periodId);
      expect(result.pd.periodId).toBe(selectedPeriod.pratyantardashaNode?.periodId);
      expect(result.pd.parentPeriodId).toBe(selectedPeriod.antardashaNode.periodId);
      expect(result.periodIdentityState).toBe('CANONICAL');
      expect(result.reportIdentityValidation).toBeUndefined();
    });

    describe('selected node identity validation matrix', () => {
      const canonical = makeSelectedPeriodWithCanonicalPd();
      const mdPeriodId = canonical.mahadashaNode.periodId!;
      const adPeriodId = canonical.antardashaNode.periodId!;
      const otherMdPeriodId = buildDashaPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2019-01-01T00:00:00.000Z',
        '2024-01-01T00:00:00.000Z'
      );
      const invalidCases: readonly [
        string,
        () => SelectedPeriodActivationContext
      ][] = [
        ['MD parent is present', () => Object.freeze({
          ...canonical,
          mahadashaNode: Object.freeze({
            ...canonical.mahadashaNode,
            parentPeriodId: mdPeriodId
          })
        })],
        ['AD parent does not match the MD', () => Object.freeze({
          ...canonical,
          antardashaNode: Object.freeze({
            ...canonical.antardashaNode,
            parentPeriodId: otherMdPeriodId
          })
        })],
        ['PD parent does not match the AD', () => Object.freeze({
          ...canonical,
          pratyantardashaNode: Object.freeze({
            ...canonical.pratyantardashaNode!,
            parentPeriodId: mdPeriodId
          })
        })],
        ['MD ID has an invalid format', () => Object.freeze({
          ...canonical,
          mahadashaNode: Object.freeze({
            ...canonical.mahadashaNode,
            periodId: 'legacy-md-id'
          })
        })],
        ['AD ID has an invalid format', () => Object.freeze({
          ...canonical,
          antardashaNode: Object.freeze({
            ...canonical.antardashaNode,
            periodId: 'legacy-ad-id'
          })
        })],
        ['PD ID has an invalid format', () => Object.freeze({
          ...canonical,
          pratyantardashaNode: Object.freeze({
            ...canonical.pratyantardashaNode!,
            periodId: 'legacy-pd-id'
          })
        })],
        ['MD ID embeds the wrong level', () => Object.freeze({
          ...canonical,
          mahadashaNode: Object.freeze({
            ...canonical.mahadashaNode,
            periodId: buildDashaPeriodId(
              'ANTARDASHA',
              Planet.SATURN,
              canonical.mahadashaNode.start,
              canonical.mahadashaNode.end
            )
          })
        })],
        ['AD ID embeds the wrong level', () => Object.freeze({
          ...canonical,
          antardashaNode: Object.freeze({
            ...canonical.antardashaNode,
            periodId: buildDashaPeriodId(
              'PRATYANTARDASHA',
              Planet.JUPITER,
              canonical.antardashaNode.start,
              canonical.antardashaNode.end
            )
          })
        })],
        ['PD ID embeds the wrong level', () => Object.freeze({
          ...canonical,
          pratyantardashaNode: Object.freeze({
            ...canonical.pratyantardashaNode!,
            periodId: buildDashaPeriodId(
              'ANTARDASHA',
              Planet.MERCURY,
              canonical.pratyantardashaNode!.start,
              canonical.pratyantardashaNode!.end
            )
          })
        })],
        ['ID embeds the wrong planet', () => Object.freeze({
          ...canonical,
          mahadashaNode: Object.freeze({
            ...canonical.mahadashaNode,
            periodId: buildDashaPeriodId(
              'MAHADASHA',
              Planet.MOON,
              canonical.mahadashaNode.start,
              canonical.mahadashaNode.end
            )
          })
        })],
        ['AD has a parent but no period ID', () => {
          const { periodId: _periodId, ...antardashaNode } = canonical.antardashaNode;
          return Object.freeze({
            ...canonical,
            antardashaNode: Object.freeze(antardashaNode)
          });
        }],
        ['canonical MD has a legacy AD', () => {
          const canonicalMdAd = makeSelectedPeriodWithCanonicalIds();
          const {
            periodId: _periodId,
            parentPeriodId: _parentPeriodId,
            ...antardashaNode
          } = canonicalMdAd.antardashaNode;
          return Object.freeze({
            ...canonicalMdAd,
            antardashaNode: Object.freeze(antardashaNode),
            pratyantardashaNode: undefined
          });
        }]
      ];

      it.each(invalidCases)('returns INVALID for %s', (_case, makeInvalidSelectedPeriod) => {
        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...makeInput(),
          selectedPeriod: makeInvalidSelectedPeriod()
        });

        if (!result) {
          throw new Error('Expected result to be defined');
        }

        expect(result.periodIdentityState).toBe('INVALID');
        expect(result.reportIdentityValidation).toBeUndefined();
        for (const period of [result.md, result.ad, result.pd]) {
          expect(period).not.toHaveProperty('periodId');
          expect(period).not.toHaveProperty('parentPeriodId');
        }
      });
    });

    describe('optional PD identity matrix', () => {
      const canonical = makeSelectedPeriodWithCanonicalPd();
      const adPeriodId = canonical.antardashaNode.periodId!;
      const cases: readonly [
        string,
        () => SelectedPeriodActivationContext,
        'CANONICAL' | 'LEGACY' | 'INVALID',
        boolean
      ][] = [
        ['canonical MD/AD without PD', () => makeSelectedPeriodWithCanonicalIds(), 'CANONICAL', false],
        ['canonical MD/AD/PD chain', () => canonical, 'CANONICAL', true],
        ['legacy MD/AD without PD', () => makeSelectedPeriod(), 'LEGACY', false],
        ['PD period ID without parent', () => Object.freeze({
          ...canonical,
          pratyantardashaNode: Object.freeze({
            ...canonical.pratyantardashaNode!,
            parentPeriodId: undefined
          })
        }), 'INVALID', false],
        ['PD parent without period ID', () => {
          const { periodId: _periodId, ...pratyantardashaNode } = canonical.pratyantardashaNode!;
          return Object.freeze({
            ...canonical,
            pratyantardashaNode: Object.freeze(pratyantardashaNode)
          });
        }, 'INVALID', false],
        ['PD parent points to a different AD', () => Object.freeze({
          ...canonical,
          pratyantardashaNode: Object.freeze({
            ...canonical.pratyantardashaNode!,
            parentPeriodId: buildDashaPeriodId(
              'ANTARDASHA',
              Planet.JUPITER,
              '2019-01-01T00:00:00.000Z',
              '2021-01-01T00:00:00.000Z'
            )
          })
        }), 'INVALID', false],
        ['PD ID embeds a different planet', () => Object.freeze({
          ...canonical,
          pratyantardashaNode: Object.freeze({
            ...canonical.pratyantardashaNode!,
            periodId: buildDashaPeriodId(
              'PRATYANTARDASHA',
              Planet.MOON,
              canonical.pratyantardashaNode!.start,
              canonical.pratyantardashaNode!.end
            ),
            parentPeriodId: adPeriodId
          })
        }), 'INVALID', false]
      ];

      it.each(cases)('%s resolves as %s', (_case, makeSelectedPeriod, expectedState, hasCanonicalPd) => {
        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...makeInput(),
          selectedPeriod: makeSelectedPeriod()
        });

        if (!result) {
          throw new Error('Expected result to be defined');
        }

        expect(result.periodIdentityState).toBe(expectedState);
        expect(result.reportIdentityValidation).toBeUndefined();
        if (hasCanonicalPd) {
          expect(result.pd.periodId).toBe(canonical.pratyantardashaNode?.periodId);
          expect(result.pd.parentPeriodId).toBe(adPeriodId);
        } else {
          expect(result.pd).not.toHaveProperty('periodId');
          expect(result.pd).not.toHaveProperty('parentPeriodId');
        }
      });
    });

    describe('selected path assessment independence', () => {
      const levels = ['MD', 'AD', 'PD'] as const;
      const completeness = ['FULL', 'PARTIAL', 'UNAVAILABLE'] as const;
      const relevanceFamilies = [
        'C5_LORDSHIP',
        'C5_OCCUPANCY',
        'C5_QUALIFIED_ASPECT',
        'C5_YOGA',
        'C5_NATURAL_KARAKA'
      ] as const satisfies readonly CareerLinkageEvidenceFamily[];
      const additionalLinkageFamilies = [
        'C4_CAREER_RELATIONSHIP',
        'C7_LORD_RELATIONSHIP',
        'C8_EXPRESSION_CONTEXT'
      ] as const satisfies readonly CareerLinkageEvidenceFamily[];
      const matrices = [
        ['FULL', 'PARTIAL', 'UNAVAILABLE'],
        ['UNAVAILABLE', 'FULL', 'PARTIAL'],
        ['PARTIAL', 'UNAVAILABLE', 'FULL'],
        ['FULL', 'UNAVAILABLE', 'PARTIAL'],
        ['PARTIAL', 'FULL', 'UNAVAILABLE'],
        ['UNAVAILABLE', 'PARTIAL', 'FULL']
      ] as const;

      it.each(matrices)('assesses each selected level independently: MD=%s AD=%s PD=%s',
        (mdStatus, adStatus, pdStatus) => {
          const statuses = [mdStatus, adStatus, pdStatus];
          const natal = makeMinimalNatal();
          const conditionByPlanet = new Map([
            [Planet.SATURN, mdStatus],
            [Planet.JUPITER, adStatus],
            [Planet.MERCURY, pdStatus]
          ]);
          const result = buildSelectedCareerDashaCanonicalAnalysis({
            ...makeInput({
              natal: Object.freeze({
                ...natal,
                condition: Object.freeze(
                  ([Planet.SATURN, Planet.JUPITER, Planet.MERCURY] as const).map(planet =>
                    Object.freeze({
                      planet,
                      relevance: 'PRIMARY',
                      condition: 'STRONG',
                      affliction: 'NONE',
                      afflictionAssessed: true,
                      assessment: conditionByPlanet.get(planet),
                      dataAvailable: true,
                      positiveFactors: Object.freeze([]),
                      negativeFactors: Object.freeze([]),
                      relatedHouses: Object.freeze([]),
                      relatedPlanets: Object.freeze([]),
                      conditional: false,
                      statement: `${planet} condition assessment`
                    }) as unknown as CareerPlanetaryConditionResult
                  )
                )
              })
            }),
            selectedPeriod: makeSelectedPeriodWithCanonicalPd()
          });

          if (!result) {
            throw new Error('Expected result to be defined');
          }

          const periods = [result.md, result.ad, result.pd];
          for (let index = 0; index < levels.length; index += 1) {
            expect(periods[index].assessment.level).toBe(levels[index]);
            expect(periods[index].assessment.sourceCoverage.condition).toBe(statuses[index]);
          }
        });

      const makeFamilyCoverage = (
        relevanceStatus: typeof completeness[number],
        linkageStatus: 'FULL' | 'PARTIAL'
      ): readonly CareerLinkageFamilyCoverage[] => Object.freeze(
        [
          ...relevanceFamilies.map((family, index) => Object.freeze({
            family,
            status: relevanceStatus === 'FULL'
              ? 'ASSESSED' as const
              : relevanceStatus === 'UNAVAILABLE'
                ? 'UNAVAILABLE' as const
                : index === 0
                  ? 'INCONSISTENT' as const
                  : 'ASSESSED' as const
          })),
          ...additionalLinkageFamilies.map((family, index) => Object.freeze({
            family,
            status: linkageStatus === 'PARTIAL' &&
                relevanceStatus === 'FULL' &&
                index === 0
              ? 'INCONSISTENT' as const
              : 'ASSESSED' as const
          }))
        ]
      );

      const makeLinkageAssessment = (
        level: typeof levels[number],
        status: typeof completeness[number],
        familyCoverage: readonly CareerLinkageFamilyCoverage[]
      ): CareerDashaLinkageAssessment => {
        const base = {
          level,
          evidence: Object.freeze([]),
          supportingEvidence: Object.freeze([]),
          challengingEvidence: Object.freeze([]),
          contextEvidence: Object.freeze([]),
          familyCoverage,
          diagnostics: Object.freeze([])
        };
        return status === 'FULL'
          ? Object.freeze({ ...base, status: 'NOT_LINKED', assessmentState: 'FULL' })
          : Object.freeze({ ...base, status: 'NOT_ASSESSED', assessmentState: status });
      };

      const makeTraceLevel = (
        level: typeof levels[number],
        status: typeof completeness[number]
      ) => Object.freeze({
        level,
        contextResolved: true,
        expressionAnalysisStatus: status === 'FULL'
          ? 'EXECUTED' as const
          : status === 'PARTIAL'
            ? 'PARTIAL' as const
            : 'FAILED' as const,
        direction: 'SUPPORT' as const,
        effect: 'ACTIVATES' as const
      });

      const dimensionCases: readonly {
        readonly dimension: keyof CareerDashaPeriodAssessment['sourceCoverage'];
        readonly statuses: readonly typeof completeness[number][];
      }[] = [
        { dimension: 'relevance', statuses: completeness },
        { dimension: 'condition', statuses: completeness },
        { dimension: 'expression', statuses: completeness },
        { dimension: 'linkage', statuses: ['FULL', 'PARTIAL', 'FULL'] }
      ];

      it.each(dimensionCases)(
        'projects $dimension coverage independently for MD/AD/PD',
        ({ dimension, statuses }) => {
          const periods = levels.map((level, index) => {
            const expected = statuses[index];
            const relevanceStatus = dimension === 'relevance' ? expected : 'FULL';
            const conditionStatus = dimension === 'condition' ? expected : 'FULL';
            const expressionStatus = dimension === 'expression' ? expected : 'FULL';
            const relevanceLinkageStatus = dimension === 'relevance'
              ? expected === 'FULL' ? 'FULL' : 'PARTIAL'
              : 'FULL';
            const linkageStatus = dimension === 'linkage'
              ? expected === 'UNAVAILABLE' ? 'PARTIAL' : expected
              : relevanceLinkageStatus;

            return Object.freeze({
              assessment: assessCareerDashaPeriod({
                level,
                conditionAssessment: conditionStatus,
                diagnosticTraceLevel: makeTraceLevel(level, expressionStatus),
                linkageAssessment: makeLinkageAssessment(
                  level,
                  linkageStatus,
                  makeFamilyCoverage(relevanceStatus, linkageStatus)
                )
              })
            });
          });

          periods.forEach((period, index) => {
            expect(period.assessment.level).toBe(levels[index]);
            expect(period.assessment.sourceCoverage[dimension]).toBe(statuses[index]);
          });
        }
      );

      it('uses only the selected level’s available expression diagnostic trace', () => {
        const natal = makeMinimalNatal();
        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...makeInput({
            natal: Object.freeze({
              ...natal,
              relevance: Object.freeze(natal.relevance.map(item => Object.freeze({
                ...item,
                relevance: item.planet === Planet.JUPITER ? 'PRIMARY' as const : 'NEUTRAL' as const
              })))
            }),
            expression: Object.freeze({
              ...makeMinimalExpression(),
              analysisStatus: 'EXECUTED'
            })
          }),
          // MD_AD selection: MD=SATURN (NEUTRAL relevance), AD=JUPITER
          // (PRIMARY), no PD planet — each level must use its own trace.
          selectedPeriod: makeSelectedPeriodWithCanonicalIds()
        });

        if (!result) {
          throw new Error('Expected result to be defined');
        }

        // NEUTRAL-relevance timing planets still resolve a context, so the
        // executed C8 analysis reports FULL expression coverage per level;
        // only the planet-less PD level remains UNAVAILABLE.
        expect(result.md.assessment.sourceCoverage.expression).toBe('FULL');
        expect(result.ad.assessment.sourceCoverage.expression).toBe('FULL');
        expect(result.pd.assessment.sourceCoverage.expression).toBe('UNAVAILABLE');
      });
    });

    it.each([
      ['planet mismatch', () => {
        const wrongMdPeriodId = buildDashaPeriodId(
          'MAHADASHA',
          Planet.MOON,
          '2020-01-01T00:00:00.000Z',
          '2025-01-01T00:00:00.000Z'
        );
        return makeSelectedPeriodWithCanonicalIds({ mdPeriodId: wrongMdPeriodId });
      }],
      ['interval mismatch', () => {
        const wrongAdPeriodId = buildDashaPeriodId(
          'ANTARDASHA',
          Planet.JUPITER,
          '2020-01-01T00:00:00.000Z',
          '2023-01-01T00:00:00.000Z'
        );
        return makeSelectedPeriodWithCanonicalIds({ adPeriodId: wrongAdPeriodId });
      }]
    ])('rejects selected identity with a valid-format %s', (_case, makeInvalidSelectedPeriod) => {
      const selectedPeriod = makeInvalidSelectedPeriod();
      const result = buildSelectedCareerDashaCanonicalAnalysis({
        ...makeInput(),
        selectedPeriod
      });

      if (!result) {
        throw new Error('Expected result to be defined');
      }

      expect(result.periodIdentityState).toBe('INVALID');
      expect(result.md).not.toHaveProperty('periodId');
      expect(result.ad).not.toHaveProperty('periodId');
      expect(result.ad).not.toHaveProperty('parentPeriodId');
    });

    it('PD explicitly unavailable (planet undefined, INSUFFICIENT_DATA)', () => {
      const input = makeInput();
      const selectedPeriod = makeSelectedPeriod();

      const result = buildSelectedCareerDashaCanonicalAnalysis({
        ...input,
        selectedPeriod
      });

      if (!result) {
        throw new Error('Expected result to be defined');
      }

      // PD should be explicitly unavailable
      expect(result.pd.planet).toBeUndefined();
      expect(result.pd.effect).toBe('INSUFFICIENT_DATA');
      expect(result.pd.direction).toBe('UNAVAILABLE');
      expect(result.pd.start).toBeUndefined();
      expect(result.pd.end).toBeUndefined();
    });

    it('interval preserved verbatim from selected period', () => {
      const input = makeInput();
      const selectedPeriod = makeSelectedPeriod();

      const result = buildSelectedCareerDashaCanonicalAnalysis({
        ...input,
        selectedPeriod
      });

      if (!result) {
        throw new Error('Expected result to be defined');
      }

      // Interval should be preserved verbatim from AD
      expect(result.ad.start).toBe('2020-01-01');
      expect(result.ad.end).toBe('2022-01-01');
    });

    it('input report/context not mutated', () => {
      const input = makeInput();
      const horoscopeBefore = JSON.stringify(input.horoscope);
      const natalBefore = JSON.stringify(input.natal);
      const expressionBefore = JSON.stringify(input.expression);

      const selectedPeriod = makeSelectedPeriod();

      buildSelectedCareerDashaCanonicalAnalysis({
        ...input,
        selectedPeriod
      });

      // Inputs should not be mutated
      expect(JSON.stringify(input.horoscope)).toBe(horoscopeBefore);
      expect(JSON.stringify(input.natal)).toBe(natalBefore);
      expect(JSON.stringify(input.expression)).toBe(expressionBefore);
    });

    it('current-path buildCareerDashaAnalysis output unchanged', () => {
      const input = makeInput();

      // Run current-path analysis
      const currentResult = buildCareerDashaAnalysis(input);

      // Result should be frozen
      expect(Object.isFrozen(currentResult)).toBe(true);
      expect(Object.isFrozen(currentResult.md)).toBe(true);
      expect(Object.isFrozen(currentResult.ad)).toBe(true);
      expect(Object.isFrozen(currentResult.pd)).toBe(true);
      expect(Object.isFrozen(currentResult.evidence)).toBe(true);

      // Should have MD/AD/PD from horoscope.dashaInterpretation
      expect(currentResult.md.planet).toBe(Planet.SATURN);
      expect(currentResult.ad.planet).toBe(Planet.JUPITER);
      expect(currentResult.pd.planet).toBe(Planet.MERCURY);
    });

    it('never reads horoscope.dashaInterpretation.current/activePeriods for selected path', () => {
      const input = makeInput({
        horoscope: Object.freeze({
          ...makeHoroscopeWithDasha(),
          dashaInterpretation: Object.freeze({
            current: Object.freeze({
              mahadasha: Object.freeze({
                planet: Planet.MARS, // Different from selected
                start: '2019-01-01',
                end: '2024-01-01'
              }),
              antardasha: Object.freeze({
                planet: Planet.VENUS, // Different from selected
                start: '2019-01-01',
                end: '2021-01-01'
              }),
              pratyantardasha: Object.freeze({
                planet: Planet.SUN,
                start: '2019-01-01',
                end: '2020-01-01'
              })
            })
          })
        } as Horoscope)
      });

      const selectedPeriod = makeSelectedPeriod();

      const result = buildSelectedCareerDashaCanonicalAnalysis({
        ...input,
        selectedPeriod
      });

      if (!result) {
        throw new Error('Expected result to be defined');
      }

      // Should use selected period, NOT current from horoscope.dashaInterpretation
      expect(result.md.planet).toBe(Planet.SATURN);
      expect(result.ad.planet).toBe(Planet.JUPITER);
      expect(result.md.planet).not.toBe(Planet.MARS);
      expect(result.ad.planet).not.toBe(Planet.VENUS);
      const currentPath = buildCareerDashaAnalysis(input);
      expect(currentPath.reportIdentityValidation).toBeDefined();
      expect(result.reportIdentityValidation).toBeUndefined();
    });

    describe('P1: Validation errors', () => {
      it('returns undefined when dashaSystem is not VIMSHOTTARI', () => {
        const input = makeInput();
        const selectedPeriod = makeSelectedPeriod({
          dashaSystem: 'OTHER_SYSTEM' as any // Invalid dasha system
        });

        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...input,
          selectedPeriod
        });

        expect(result).toBeUndefined();
      });

      it('returns undefined when level is not MD_AD', () => {
        const input = makeInput();
        const selectedPeriod = makeSelectedPeriod({
          level: 'MD' as any // Invalid level
        });

        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...input,
          selectedPeriod
        });

        expect(result).toBeUndefined();
      });

      it('returns undefined when intervalSemantics is not [start,end)', () => {
        const input = makeInput();
        const selectedPeriod = makeSelectedPeriod({
          intervalSemantics: '[start,end]' as any // Invalid semantics
        });

        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...input,
          selectedPeriod
        });

        expect(result).toBeUndefined();
      });

      it('returns undefined when mahadasha context and node mismatch', () => {
        const input = makeInput();
        const selectedPeriod = makeSelectedPeriod({
          mahadasha: Object.freeze({
            id: 'md-saturn-2020-2025',
            planet: Planet.MARS, // Mismatch with node
            start: '2020-01-01',
            end: '2025-01-01'
          }),
          mahadashaNode: Object.freeze({
            planet: Planet.SATURN, // Node still has SATURN - mismatch
            start: '2020-01-01',
            end: '2025-01-01',
            natal: Object.freeze({
              planet: Planet.SATURN,
              dignity: 'OWN_SIGN' as any,
              strength: 'STRONG' as any,
              activation: 'ACTIVE' as any
            } as any),
            antardashas: Object.freeze([]),
            evidence: Object.freeze([]),
            confidence: 'HIGH' as any
          })
        });

        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...input,
          selectedPeriod
        });

        expect(result).toBeUndefined();
      });

      it('returns undefined when antardasha context and node mismatch', () => {
        const input = makeInput();
        const selectedPeriod = makeSelectedPeriod({
          antardasha: Object.freeze({
            id: 'ad-jupiter-2020-2022',
            mahadashaId: 'md-saturn-2020-2025',
            planet: Planet.VENUS, // Mismatch with node
            start: '2020-01-01',
            end: '2022-01-01'
          }),
          antardashaNode: Object.freeze({
            planet: Planet.JUPITER, // Node still has JUPITER - mismatch
            start: '2020-01-01',
            end: '2022-01-01',
            natal: Object.freeze({
              planet: Planet.JUPITER,
              dignity: 'OWN_SIGN' as any,
              strength: 'STRONG' as any,
              activation: 'ACTIVE' as any
            } as any),
            pratyantardashas: Object.freeze([]),
            evidence: Object.freeze([]),
            confidence: 'HIGH' as any
          })
        });

        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...input,
          selectedPeriod
        });

        expect(result).toBeUndefined();
      });

      it('returns undefined when interval start >= end', () => {
        const input = makeInput();
        const selectedPeriod = makeSelectedPeriod({
          interval: Object.freeze({
            start: '2022-01-01', // Invalid: start >= end
            end: '2020-01-01'
          }),
          antardasha: Object.freeze({
            id: 'ad-jupiter-2022-2020',
            mahadashaId: 'md-saturn-2020-2025',
            planet: Planet.JUPITER,
            start: '2022-01-01',
            end: '2020-01-01'
          }),
          antardashaNode: Object.freeze({
            planet: Planet.JUPITER,
            start: '2022-01-01',
            end: '2020-01-01',
            natal: Object.freeze({
              planet: Planet.JUPITER,
              dignity: 'OWN_SIGN' as any,
              strength: 'STRONG' as any,
              activation: 'ACTIVE' as any
            } as any),
            pratyantardashas: Object.freeze([]),
            evidence: Object.freeze([]),
            confidence: 'HIGH' as any
          })
        });

        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...input,
          selectedPeriod
        });

        expect(result).toBeUndefined();
      });

      it('returns undefined when AD interval not contained in MD interval', () => {
        const input = makeInput();
        const selectedPeriod = makeSelectedPeriod({
          interval: Object.freeze({
            start: '2019-01-01', // AD starts before MD (2020-01-01)
            end: '2022-01-01'
          }),
          antardasha: Object.freeze({
            id: 'ad-jupiter-2019-2022',
            mahadashaId: 'md-saturn-2020-2025',
            planet: Planet.JUPITER,
            start: '2019-01-01',
            end: '2022-01-01'
          }),
          antardashaNode: Object.freeze({
            planet: Planet.JUPITER,
            start: '2019-01-01',
            end: '2022-01-01',
            natal: Object.freeze({
              planet: Planet.JUPITER,
              dignity: 'OWN_SIGN' as any,
              strength: 'STRONG' as any,
              activation: 'ACTIVE' as any
            } as any),
            pratyantardashas: Object.freeze([]),
            evidence: Object.freeze([]),
            confidence: 'HIGH' as any
          })
        });

        const result = buildSelectedCareerDashaCanonicalAnalysis({
          ...input,
          selectedPeriod
        });

        expect(result).toBeUndefined();
      });
    });
  });

  describe('R1B: source-ID role/category invariant', () => {
    const makeActivationEvidence = (
      overrides: Partial<CareerDashaActivationEvidence> & { role: CareerDashaEvidenceRole }
    ): CareerDashaActivationEvidence => Object.freeze({
      id: `TEST_EVIDENCE_${overrides.role}`,
      statement: 'Synthetic activation evidence.',
      level: 'MD',
      relatedPlanetIds: Object.freeze([]),
      relevanceEvidenceIds: Object.freeze([]),
      conditionEvidenceIds: Object.freeze([]),
      expressionEvidenceIds: Object.freeze([]),
      activationRuleIds: Object.freeze([]),
      sourceIds: Object.freeze([]),
      ...overrides
    });

    const makeActivation = (
      level: 'MD' | 'AD' | 'PD',
      evidence: readonly CareerDashaActivationEvidence[]
    ): CareerDashaActivation => Object.freeze({
      level,
      planet: Planet.SATURN,
      role: level === 'MD' ? 'PRIMARY_DRIVER' : level === 'AD' ? 'MODIFIER' : 'REFINEMENT',
      effect: 'ACTIVATES',
      direction: 'SUPPORT',
      strength: 'STRONG',
      evidence,
      statement: `${level} test activation.`,
      active: true,
      activatedPromiseEvidenceIds: Object.freeze([]),
      challengedPromiseEvidenceIds: Object.freeze([]),
      expressionEvidenceIds: Object.freeze([])
    });

    const makeHierarchy = (
      mdEvidence: readonly CareerDashaActivationEvidence[]
    ): CareerDashaActivationHierarchy => Object.freeze({
      md: makeActivation('MD', mdEvidence),
      ad: makeActivation('AD', Object.freeze([])),
      pd: makeActivation('PD', Object.freeze([])),
      overallEffect: 'ACTIVATES',
      overallDirection: 'SUPPORT',
      overallStrength: 'STRONG',
      dominantLevel: 'MD',
      resolutionStatus: 'RESOLVED',
      statement: 'Synthetic hierarchy.'
    });

    const makeCanonicalEvidence = (
      overrides: Partial<CareerDashaCanonicalEvidence> = {}
    ): CareerDashaCanonicalEvidence => Object.freeze({
      identityKey: buildCareerDashaEvidenceIdentity('MD', Planet.SATURN, 'PRIMARY_DRIVER'),
      id: `${buildCareerDashaEvidenceIdentity('MD', Planet.SATURN, 'PRIMARY_DRIVER')}:ACTIVATES`,
      level: 'MD',
      periodIdentityScope: 'UNSCOPED',
      planet: Planet.SATURN,
      role: 'PRIMARY_DRIVER',
      effect: 'ACTIVATES',
      direction: 'SUPPORT',
      strength: 'STRONG',
      statement: 'Canonical evidence.',
      sourceIds: Object.freeze([]),
      provenance: Object.freeze({
        source: 'C9_DASHA' as const,
        activationLevel: 'MD' as const,
        natalRootIds: Object.freeze([])
      }),
      ...overrides
    });

    const makeCanonicalPeriodId = (
      level: 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA',
      planet: Planet,
      end: string
    ) => buildDashaPeriodId(level, planet, '2020-01-01T00:00:00.000Z', end);

    const withPeriodIds = (
      hierarchy: CareerDashaActivationHierarchy,
      mdPeriodId: ReturnType<typeof buildDashaPeriodId>,
      adPeriodId: ReturnType<typeof buildDashaPeriodId>,
      pdPeriodId: ReturnType<typeof buildDashaPeriodId>,
      adParentPeriodId: ReturnType<typeof buildDashaPeriodId> = mdPeriodId,
      pdParentPeriodId: ReturnType<typeof buildDashaPeriodId> = adPeriodId
    ): CareerDashaActivationHierarchy => Object.freeze({
      ...hierarchy,
      md: Object.freeze({ ...hierarchy.md, periodId: mdPeriodId }),
      ad: Object.freeze({
        ...hierarchy.ad,
        periodId: adPeriodId,
        parentPeriodId: adParentPeriodId
      }),
      pd: Object.freeze({
        ...hierarchy.pd,
        periodId: pdPeriodId,
        parentPeriodId: pdParentPeriodId
      })
    });

    it('builds period-scoped evidence identities for canonical and unscoped cases', () => {
      const mdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const otherMdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2026-01-01T00:00:00.000Z'
      );
      const scopedKey = buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'PRIMARY_DRIVER',
        mdPeriodId
      );

      expect(scopedKey).toContain(mdPeriodId);
      expect(scopedKey).not.toBe(buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'PRIMARY_DRIVER',
        otherMdPeriodId
      ));
      expect(buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'PRIMARY_DRIVER'
      )).toContain('PERIOD:UNSCOPED');
      expect(scopedKey).not.toBe(buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'PRIMARY_DRIVER'
      ));
      expect(scopedKey).not.toBe(buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.MOON,
        'PRIMARY_DRIVER',
        mdPeriodId
      ));
      expect(scopedKey).not.toBe(buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'MODIFIER',
        mdPeriodId
      ));
    });

    it('propagates validated MD, AD, and PD identities without changing hierarchy results', () => {
      const mdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const adPeriodId = makeCanonicalPeriodId(
        'ANTARDASHA',
        Planet.SATURN,
        '2022-01-01T00:00:00.000Z'
      );
      const pdPeriodId = makeCanonicalPeriodId(
        'PRATYANTARDASHA',
        Planet.SATURN,
        '2021-01-01T00:00:00.000Z'
      );
      const unscoped = buildCanonicalEvidence(
        makeHierarchy([]),
        makeMinimalNatalAnalysis()
      );
      const scoped = buildCanonicalEvidence(
        withPeriodIds(makeHierarchy([]), mdPeriodId, adPeriodId, pdPeriodId),
        makeMinimalNatalAnalysis()
      );
      const md = scoped.find(item => item.level === 'MD')!;
      const ad = scoped.find(item => item.level === 'AD')!;
      const pd = scoped.find(item => item.level === 'PD')!;

      expect(md).toMatchObject({
        periodIdentityScope: 'CANONICAL',
        periodId: mdPeriodId
      });
      expect(md).not.toHaveProperty('parentPeriodId');
      expect(ad).toMatchObject({
        periodIdentityScope: 'CANONICAL',
        periodId: adPeriodId,
        parentPeriodId: mdPeriodId
      });
      expect(pd).toMatchObject({
        periodIdentityScope: 'CANONICAL',
        periodId: pdPeriodId,
        parentPeriodId: adPeriodId
      });
      expect(scoped.map(({ level, effect, direction, strength }) =>
        ({ level, effect, direction, strength })
      )).toEqual(unscoped.map(({ level, effect, direction, strength }) =>
        ({ level, effect, direction, strength })
      ));
    });

    it('diagnoses invalid period identity instead of silently treating it as unscoped', () => {
      const mdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const adPeriodId = makeCanonicalPeriodId(
        'ANTARDASHA',
        Planet.SATURN,
        '2022-01-01T00:00:00.000Z'
      );
      const pdPeriodId = makeCanonicalPeriodId(
        'PRATYANTARDASHA',
        Planet.SATURN,
        '2021-01-01T00:00:00.000Z'
      );
      const wrongMdParentId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2026-01-01T00:00:00.000Z'
      );
      const wrongAdParentId = makeCanonicalPeriodId(
        'ANTARDASHA',
        Planet.SATURN,
        '2023-01-01T00:00:00.000Z'
      );
      const wrongLevelId = makeCanonicalPeriodId(
        'ANTARDASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const base = makeHierarchy([]);
      const invalid = Object.freeze({
        ...base,
        md: Object.freeze({ ...base.md, periodId: wrongLevelId })
      });
      const md = buildCanonicalEvidence(invalid, makeMinimalNatalAnalysis())
        .find(item => item.level === 'MD')!;

      expect(md.periodIdentityScope).toBe('UNSCOPED');
      expect(md).not.toHaveProperty('periodId');
      expect(md.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
      expect(md.identityKey).toContain('PERIOD:UNSCOPED');

      const mdWithParent = Object.freeze({
        ...base,
        md: Object.freeze({ ...base.md, periodId: mdPeriodId, parentPeriodId: mdPeriodId })
      });
      const invalidMd = buildCanonicalEvidence(mdWithParent, makeMinimalNatalAnalysis())
        .find(item => item.level === 'MD')!;
      expect(invalidMd.periodIdentityScope).toBe('UNSCOPED');
      expect(invalidMd.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');

      const invalidAdParent = buildCanonicalEvidence(
        withPeriodIds(base, mdPeriodId, adPeriodId, pdPeriodId, wrongMdParentId),
        makeMinimalNatalAnalysis()
      ).find(item => item.level === 'AD')!;
      expect(invalidAdParent.periodIdentityScope).toBe('UNSCOPED');
      expect(invalidAdParent.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');

      const invalidPdParent = buildCanonicalEvidence(
        withPeriodIds(base, mdPeriodId, adPeriodId, pdPeriodId, mdPeriodId, wrongAdParentId),
        makeMinimalNatalAnalysis()
      ).find(item => item.level === 'PD')!;
      expect(invalidPdParent.periodIdentityScope).toBe('UNSCOPED');
      expect(invalidPdParent.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
    });

    it('rejects a canonically branded period ID whose embedded planet differs from the activation planet', () => {
      const wrongPlanetMdId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.JUPITER,
        '2025-01-01T00:00:00.000Z'
      );
      const base = makeHierarchy([]);
      const wrongPlanet = Object.freeze({
        ...base,
        md: Object.freeze({ ...base.md, periodId: wrongPlanetMdId })
      });
      const md = buildCanonicalEvidence(wrongPlanet, makeMinimalNatalAnalysis())
        .find(item => item.level === 'MD')!;

      expect(md.periodIdentityScope).toBe('UNSCOPED');
      expect(md).not.toHaveProperty('periodId');
      expect(md.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
      expect(md.identityKey).toContain('PERIOD:UNSCOPED');

      // An activation without a resolved planet can never legitimately carry
      // a canonical period ID, which always names its planet.
      const noPlanet = Object.freeze({
        ...base,
        md: Object.freeze({
          ...base.md,
          planet: undefined,
          periodId: makeCanonicalPeriodId(
            'MAHADASHA',
            Planet.SATURN,
            '2025-01-01T00:00:00.000Z'
          )
        })
      });
      const unavailablePlanet = buildCanonicalEvidence(noPlanet, makeMinimalNatalAnalysis())
        .find(item => item.level === 'MD')!;
      expect(unavailablePlanet.periodIdentityScope).toBe('UNSCOPED');
      expect(unavailablePlanet.diagnostics)
        .toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
    });

    it('rejects AD canonical marking when the MD identity is missing', () => {
      const mdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const adPeriodId = makeCanonicalPeriodId(
        'ANTARDASHA',
        Planet.SATURN,
        '2022-01-01T00:00:00.000Z'
      );
      const pdPeriodId = makeCanonicalPeriodId(
        'PRATYANTARDASHA',
        Planet.SATURN,
        '2021-01-01T00:00:00.000Z'
      );
      const base = makeHierarchy([]);
      const missingMd = Object.freeze({
        ...base,
        ad: Object.freeze({
          ...base.ad,
          periodId: adPeriodId,
          parentPeriodId: mdPeriodId
        }),
        pd: Object.freeze({
          ...base.pd,
          periodId: pdPeriodId,
          parentPeriodId: adPeriodId
        })
      });
      const evidence = buildCanonicalEvidence(missingMd, makeMinimalNatalAnalysis());
      const md = evidence.find(item => item.level === 'MD')!;
      const ad = evidence.find(item => item.level === 'AD')!;
      const pd = evidence.find(item => item.level === 'PD')!;

      expect(md.periodIdentityScope).toBe('UNSCOPED');
      expect(md.diagnostics ?? []).not.toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
      expect(ad.periodIdentityScope).toBe('UNSCOPED');
      expect(ad.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
      expect(pd.periodIdentityScope).toBe('UNSCOPED');
      expect(pd.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
    });

    it('rejects PD canonical marking when the AD identity is missing', () => {
      const mdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const adPeriodId = makeCanonicalPeriodId(
        'ANTARDASHA',
        Planet.SATURN,
        '2022-01-01T00:00:00.000Z'
      );
      const pdPeriodId = makeCanonicalPeriodId(
        'PRATYANTARDASHA',
        Planet.SATURN,
        '2021-01-01T00:00:00.000Z'
      );
      const base = makeHierarchy([]);
      const missingAd = Object.freeze({
        ...base,
        md: Object.freeze({ ...base.md, periodId: mdPeriodId }),
        pd: Object.freeze({
          ...base.pd,
          periodId: pdPeriodId,
          parentPeriodId: adPeriodId
        })
      });
      const evidence = buildCanonicalEvidence(missingAd, makeMinimalNatalAnalysis());
      const md = evidence.find(item => item.level === 'MD')!;
      const ad = evidence.find(item => item.level === 'AD')!;
      const pd = evidence.find(item => item.level === 'PD')!;

      expect(md.periodIdentityScope).toBe('CANONICAL');
      expect(ad.periodIdentityScope).toBe('UNSCOPED');
      expect(ad.diagnostics ?? []).not.toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
      expect(pd.periodIdentityScope).toBe('UNSCOPED');
      expect(pd.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
    });

    it('prevents AD/PD canonical marking when the MD identity is invalid', () => {
      const invalidMdId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.JUPITER,
        '2025-01-01T00:00:00.000Z'
      );
      const adPeriodId = makeCanonicalPeriodId(
        'ANTARDASHA',
        Planet.SATURN,
        '2022-01-01T00:00:00.000Z'
      );
      const pdPeriodId = makeCanonicalPeriodId(
        'PRATYANTARDASHA',
        Planet.SATURN,
        '2021-01-01T00:00:00.000Z'
      );
      const base = makeHierarchy([]);
      const invalidChain = Object.freeze({
        ...base,
        md: Object.freeze({ ...base.md, periodId: invalidMdId }),
        ad: Object.freeze({
          ...base.ad,
          periodId: adPeriodId,
          parentPeriodId: invalidMdId
        }),
        pd: Object.freeze({
          ...base.pd,
          periodId: pdPeriodId,
          parentPeriodId: adPeriodId
        })
      });
      const evidence = buildCanonicalEvidence(invalidChain, makeMinimalNatalAnalysis());

      for (const level of ['MD', 'AD', 'PD'] as const) {
        const item = evidence.find(entry => entry.level === level)!;
        expect(item.periodIdentityScope).toBe('UNSCOPED');
        expect(item).not.toHaveProperty('periodId');
        expect(item.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
      }
    });

    it('treats activations with no identity fields as clean UNSCOPED without a diagnostic', () => {
      const evidence = buildCanonicalEvidence(makeHierarchy([]), makeMinimalNatalAnalysis());

      for (const level of ['MD', 'AD', 'PD'] as const) {
        const item = evidence.find(entry => entry.level === level)!;
        expect(item.periodIdentityScope).toBe('UNSCOPED');
        expect(item).not.toHaveProperty('periodId');
        expect(item).not.toHaveProperty('parentPeriodId');
        expect(item.diagnostics ?? [])
          .not.toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
        expect(item.identityKey).toContain('PERIOD:UNSCOPED');
      }
    });

    it('rejects partial identity where only parentPeriodId is present', () => {
      const mdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const base = makeHierarchy([]);
      const partialMd = Object.freeze({
        ...base,
        md: Object.freeze({ ...base.md, parentPeriodId: mdPeriodId })
      });
      const md = buildCanonicalEvidence(partialMd, makeMinimalNatalAnalysis())
        .find(item => item.level === 'MD')!;

      expect(md.periodIdentityScope).toBe('UNSCOPED');
      expect(md).not.toHaveProperty('periodId');
      expect(md.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');

      const adPeriodId = makeCanonicalPeriodId(
        'ANTARDASHA',
        Planet.SATURN,
        '2022-01-01T00:00:00.000Z'
      );
      const partialAd = withPeriodIds(base, mdPeriodId, adPeriodId, adPeriodId);
      const adOnlyParent = Object.freeze({
        ...partialAd,
        ad: Object.freeze({
          ...partialAd.ad,
          periodId: undefined,
          parentPeriodId: mdPeriodId
        })
      });
      const ad = buildCanonicalEvidence(adOnlyParent, makeMinimalNatalAnalysis())
        .find(item => item.level === 'AD')!;

      expect(ad.periodIdentityScope).toBe('UNSCOPED');
      expect(ad.diagnostics).toContain('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID');
    });

    it('merges evidence only within the same canonical period and rejects unscoped mismatches', () => {
      const mdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const otherMdPeriodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2026-01-01T00:00:00.000Z'
      );
      const identityKey = buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'PRIMARY_DRIVER',
        mdPeriodId
      );
      const existing = makeCanonicalEvidence({
        identityKey,
        id: `${identityKey}:ACTIVATES`,
        periodIdentityScope: 'CANONICAL',
        periodId: mdPeriodId,
        sourceIds: Object.freeze(['SAME_PERIOD_A'])
      });
      const incoming = makeCanonicalEvidence({
        identityKey,
        id: `${identityKey}:ACTIVATES`,
        periodIdentityScope: 'CANONICAL',
        periodId: mdPeriodId,
        sourceIds: Object.freeze(['SAME_PERIOD_B'])
      });
      const merged = mergeCanonicalEvidenceEntries(existing, incoming, Object.freeze([]));
      const differentPeriodKey = buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'PRIMARY_DRIVER',
        otherMdPeriodId
      );
      const unscopedKey = buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'PRIMARY_DRIVER'
      );

      expect(merged.sourceIds).toEqual(['SAME_PERIOD_A', 'SAME_PERIOD_B']);
      expect(differentPeriodKey).not.toBe(identityKey);
      expect(unscopedKey).not.toBe(identityKey);
      expect(() => mergeCanonicalEvidenceEntries(existing, makeCanonicalEvidence({
        identityKey: differentPeriodKey,
        periodIdentityScope: 'CANONICAL',
        periodId: otherMdPeriodId
      }), Object.freeze([]))).toThrow(/incompatible period-scoped identity/);
      expect(() => mergeCanonicalEvidenceEntries(existing, makeCanonicalEvidence(), Object.freeze([])))
        .toThrow(/incompatible period-scoped identity/);
    });

    it.each([
      ['identityKey', { identityKey: 'DIFFERENT_KEY' }],
      ['level', { level: 'AD' as const }],
      ['periodIdentityScope', { periodIdentityScope: 'UNSCOPED' as const }],
      ['periodId', {
        periodId: makeCanonicalPeriodId('MAHADASHA', Planet.SATURN, '2026-01-01T00:00:00.000Z')
      }],
      ['parentPeriodId', {
        parentPeriodId: makeCanonicalPeriodId('MAHADASHA', Planet.SATURN, '2026-01-01T00:00:00.000Z')
      }],
      ['planet', { planet: Planet.MOON }],
      ['role', { role: 'MODIFIER' as const }]
    ])('rejects merge when canonical %s differs', (_name, mismatch) => {
      const periodId = makeCanonicalPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2025-01-01T00:00:00.000Z'
      );
      const identityKey = buildCareerDashaEvidenceIdentity(
        'MD',
        Planet.SATURN,
        'PRIMARY_DRIVER',
        periodId
      );
      const existing = makeCanonicalEvidence({
        identityKey,
        periodIdentityScope: 'CANONICAL',
        periodId
      });

      expect(() => mergeCanonicalEvidenceEntries(
        existing,
        makeCanonicalEvidence({
          identityKey,
          periodIdentityScope: 'CANONICAL',
          periodId,
          ...mismatch
        }),
        Object.freeze([])
      )).toThrow(/incompatible period-scoped identity/);
    });

    it('merges sourceIdsByEvidenceRole across deduplicated canonical entries', () => {
      const existing = makeCanonicalEvidence({
        sourceIds: Object.freeze(['ROLE_A_SOURCE']),
        sourceIdsByEvidenceRole: Object.freeze({
          PLANETARY_RELEVANCE: Object.freeze(['ROLE_A_SOURCE'])
        })
      });
      const incoming = makeCanonicalEvidence({
        sourceIds: Object.freeze(['ROLE_B_SOURCE']),
        sourceIdsByEvidenceRole: Object.freeze({
          PLANETARY_CONDITION: Object.freeze(['ROLE_B_SOURCE'])
        })
      });

      const merged = mergeCanonicalEvidenceEntries(existing, incoming, Object.freeze([]));

      expect(merged.sourceIdsByEvidenceRole).toEqual({
        PLANETARY_RELEVANCE: ['ROLE_A_SOURCE'],
        PLANETARY_CONDITION: ['ROLE_B_SOURCE']
      });
      expect(merged.sourceIds).toEqual(['ROLE_A_SOURCE', 'ROLE_B_SOURCE']);
    });

    it('clears the unmapped-role diagnostic when the merge supplies role attribution', () => {
      const existing = makeCanonicalEvidence({
        sourceIds: Object.freeze(['CATEGORY_ONLY_SOURCE']),
        sourceIdsByCategory: Object.freeze({
          relevance: Object.freeze(['CATEGORY_ONLY_SOURCE']),
          condition: Object.freeze([]),
          expression: Object.freeze([]),
          mechanism: Object.freeze([])
        }),
        diagnostics: Object.freeze(['CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE' as const])
      });
      const incoming = makeCanonicalEvidence({
        sourceIds: Object.freeze(['CATEGORY_ONLY_SOURCE']),
        sourceIdsByEvidenceRole: Object.freeze({
          PLANETARY_RELEVANCE: Object.freeze(['CATEGORY_ONLY_SOURCE'])
        })
      });

      const merged = mergeCanonicalEvidenceEntries(existing, incoming, Object.freeze([]));

      expect(merged.sourceIdsByCategory?.relevance).toEqual(['CATEGORY_ONLY_SOURCE']);
      expect(merged.sourceIdsByEvidenceRole?.PLANETARY_RELEVANCE)
        .toEqual(['CATEGORY_ONLY_SOURCE']);
      expect(merged.diagnostics ?? [])
        .not.toContain('CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE');
    });

    it('keeps category-only source IDs in the flat union and diagnoses the unmapped role', () => {
      const hierarchy = makeHierarchy([
        makeActivationEvidence({
          role: 'STRUCTURAL',
          relevanceEvidenceIds: Object.freeze(['CATEGORY_ONLY_SOURCE'])
        })
      ]);

      const mdEvidence = buildCanonicalEvidence(hierarchy, makeMinimalNatalAnalysis())
        .find(item => item.level === 'MD')!;

      expect(mdEvidence.sourceIdsByCategory?.relevance).toEqual(['CATEGORY_ONLY_SOURCE']);
      expect(mdEvidence.sourceIdsByEvidenceRole).toBeUndefined();
      expect(mdEvidence.sourceIds).toEqual(['CATEGORY_ONLY_SOURCE']);
      expect(mdEvidence.diagnostics).toContain('CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE');
    });

    it('keeps role-only source IDs in the flat union without a diagnostic', () => {
      const hierarchy = makeHierarchy([
        makeActivationEvidence({
          role: 'PLANETARY_RELEVANCE',
          sourceIds: Object.freeze(['ROLE_ONLY_SOURCE'])
        })
      ]);

      const mdEvidence = buildCanonicalEvidence(hierarchy, makeMinimalNatalAnalysis())
        .find(item => item.level === 'MD')!;

      expect(mdEvidence.sourceIdsByEvidenceRole?.PLANETARY_RELEVANCE)
        .toEqual(['ROLE_ONLY_SOURCE']);
      expect(mdEvidence.sourceIdsByCategory).toBeUndefined();
      expect(mdEvidence.sourceIds).toEqual(['ROLE_ONLY_SOURCE']);
      expect(mdEvidence.diagnostics ?? [])
        .not.toContain('CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE');
    });

    it('does not diagnose category IDs covered by a role projection', () => {
      const hierarchy = makeHierarchy([
        makeActivationEvidence({
          role: 'PLANETARY_RELEVANCE',
          relevanceEvidenceIds: Object.freeze(['SHARED_SOURCE']),
          sourceIds: Object.freeze(['SHARED_SOURCE'])
        })
      ]);

      const mdEvidence = buildCanonicalEvidence(hierarchy, makeMinimalNatalAnalysis())
        .find(item => item.level === 'MD')!;

      expect(mdEvidence.sourceIdsByCategory?.relevance).toEqual(['SHARED_SOURCE']);
      expect(mdEvidence.sourceIdsByEvidenceRole?.PLANETARY_RELEVANCE)
        .toEqual(['SHARED_SOURCE']);
      expect(mdEvidence.sourceIds).toEqual(['SHARED_SOURCE']);
      expect(mdEvidence.diagnostics ?? [])
        .not.toContain('CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE');
    });
  });
});

describe('CW-01C canonical C9 per-level occurrence independence', () => {
  const levels = ['MD', 'AD', 'PD'] as const;
  const keys = ['md', 'ad', 'pd'] as const;
  const planets = [Planet.SATURN, Planet.JUPITER, Planet.MERCURY] as const;
  const sources = planets.map((planet, index) => ({
    relationship: {
      type: 'LORD_CONJUNCTION' as const, houseA: 10, houseB: 6,
      lordA: planet, lordB: Planet.SUN, reason: 'C7 occurrence fixture'
    },
    sourceOccurrenceId: `C4:OCCURRENCE:${levels[index]}`
  }));
  it.each(levels.flatMap((level, index) =>
    (['missing', 'duplicate'] as const).map(kind => ({ level, index, kind })))
  )('keeps other periods and activation evidence unchanged for $level $kind source', ({ index, kind }) => {
    const natal = makeMinimalNatal();
    const baseline = buildCareerDashaAnalysis(makeInput({
      natal: { ...natal, lordRelationships: interpretCareerLordRelationships(sources) }
    }));
    const changes = sources.flatMap<CareerLordRelationshipSourceInput>((row, i) =>
      i !== index ? [row] : kind === 'missing'
        ? [{ ...row, sourceOccurrenceId: undefined }]
        : [row, row]
    );
    const changed = buildCareerDashaAnalysis(makeInput({
      natal: { ...natal, lordRelationships: interpretCareerLordRelationships(changes) }
    }));
    expect(changed.overallEffect).toBe(baseline.overallEffect);
    expect(changed.resolutionStatus).toBe(baseline.resolutionStatus);
    // The affected level now propagates detailed linkage diagnostics in
    // trace-only provenance. All findings and sibling rows remain identical.
    expect(changed.evidence.map(row => ({ ...row, provenance: {
      ...row.provenance, diagnostics: undefined
    } }))).toEqual(baseline.evidence.map(row => ({ ...row, provenance: {
      ...row.provenance, diagnostics: undefined
    } })));
    for (const row of changed.evidence) {
      const original = baseline.evidence.find(item => item.identityKey === row.identityKey)!;
      if (row.level !== levels[index]) expect(row).toEqual(original);
      else {
        expect(row.provenance.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
        if (kind === 'duplicate') expect(row.provenance.diagnostics)
          .toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE');
      }
    }
    for (const [i, key] of keys.entries()) {
      const originalLinkage = baseline.hierarchy!.linkageAssessments![i];
      const current = changed.hierarchy!.linkageAssessments![i];
      expect(current.level).toBe(levels[i]);
      expect(current.planet).toBe(planets[i]);
      expect(changed[key].effect).toBe(baseline[key].effect);
      expect(changed.hierarchy![key]).toEqual(baseline.hierarchy![key]);
      if (i !== index) {
        expect(current).toEqual(originalLinkage);
        expect(changed[key]).toEqual(baseline[key]);
        continue;
      }
      expect(current.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
      if (kind === 'duplicate') expect(current.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE');
      expect(current.familyCoverage.find(x => x.family === 'C7_LORD_RELATIONSHIP')?.status).toBe('UNAVAILABLE');
      expect(current.evidence.filter(x => x.source === 'C7').every(x => x.sourceOccurrenceId === undefined)).toBe(true);
      expect(changed[key].assessment?.sourceCoverage.relevance).toBe(baseline[key].assessment?.sourceCoverage.relevance);
      expect(changed[key].assessment?.linkageFamilyCoverage.find(x => x.family === 'C7_LORD_RELATIONSHIP')?.status)
        .toBe('UNAVAILABLE');
    }
  });
});

describe('CW-01D A-T01 temporal source boundary', () => {
  const asOf = '2020-06-01T00:00:00.000Z';
  const makeCanonicalSource = (report: Horoscope['dashaInterpretation']) => ({
    kind: 'CANONICAL' as const,
    state: { asOf, dashaInterpretation: report }
  });

  it('treats omitted source and explicit embedded-only compatibility consistently', () => {
    const base = makeInput();
    const implicit = buildCareerDashaAnalysis(base);
    const explicit = buildCareerDashaAnalysis({ ...base, temporalSource: { kind: 'LEGACY_COMPATIBILITY' } });
    expect(explicit).toEqual(implicit);
    expect(implicit.md.planet).toBe(Planet.SATURN);
    expect(implicit.md.assessment.diagnostics).toContain('C9_TEMPORAL_LEGACY_FALLBACK');
  });

  it('CW-01D review: spreading preserves omission but reconstructing an undefined property fails closed', () => {
    const base = makeInput();
    const hasSource = (input: object) => Object.prototype.hasOwnProperty.call(input, 'temporalSource');
    const spread = { ...base };
    const reconstructed = { ...base, temporalSource: base.temporalSource };
    expect(hasSource(base)).toBe(false);
    expect(hasSource(spread)).toBe(false);
    expect(hasSource(reconstructed)).toBe(true);
    expect(buildCareerDashaAnalysis(spread)).toEqual(buildCareerDashaAnalysis(base));
    const invalid = buildCareerDashaAnalysis(reconstructed);
    expect(invalid.resolutionStatus).toBe('UNAVAILABLE');
    expect(invalid.diagnosticCodes).toContain('C9_TEMPORAL_INVALID');
    expect(invalid.diagnosticCodes).not.toContain('C9_TEMPORAL_LEGACY_FALLBACK');
    expect(invalid.evidence).toEqual([]);

    const canonical = { ...base, temporalSource: makeCanonicalSource(undefined) };
    expect(hasSource({ ...canonical })).toBe(true);
    expect(buildCareerDashaAnalysis({ ...canonical }).diagnosticCodes).toContain('C9_TEMPORAL_UNAVAILABLE');
  });

  it('does not substitute a valid embedded report for supplied canonical unavailability', () => {
    const result = buildCareerDashaAnalysis({
      ...makeInput(), temporalSource: makeCanonicalSource(undefined)
    });
    expect(result.resolutionStatus).toBe('UNAVAILABLE');
    expect(result.overallEffect).toBeNull();
    expect(result.evidence).toEqual([]);
    for (const period of [result.md, result.ad, result.pd]) {
      expect(period.planet).toBeUndefined();
      expect(period.assessment.completeness).toBe('UNAVAILABLE');
      expect(period.assessment.diagnostics).toContain('C9_TEMPORAL_UNAVAILABLE');
    }
    expect(result.diagnosticCodes).not.toContain('C9_TEMPORAL_LEGACY_FALLBACK');
  });

  it('rejects malformed canonical state and conflicting explicit report sources', () => {
    const base = makeInput();
    for (const input of [
      { ...base, temporalSource: { kind: 'CANONICAL', state: null } } as unknown as CareerDashaIntegrationInput,
      { ...base, temporalSource: makeCanonicalSource({} as Horoscope['dashaInterpretation']) },
      { ...base, temporalSource: makeCanonicalSource(undefined), dashaInterpretation: base.horoscope.dashaInterpretation },
      { ...base, temporalSource: { ...makeCanonicalSource(undefined), expectedAsOf: '2024-01-01' } }
    ]) {
      const result = buildCareerDashaAnalysis(input);
      expect(result.resolutionStatus).toBe('UNAVAILABLE');
      expect(result.diagnosticCodes).toContain('C9_TEMPORAL_INVALID');
      expect(result.evidence).toEqual([]);
    }
  });

  it('does not borrow the embedded report when the deprecated report-only input is explicitly absent', () => {
    const result = buildCareerDashaAnalysis({ ...makeInput(), dashaInterpretation: undefined });
    expect(result.resolutionStatus).toBe('UNAVAILABLE');
    expect(result.diagnosticCodes).toContain('C9_TEMPORAL_UNAVAILABLE');
  });
});

describe('CW-01D A-T02 original active chain validation', () => {
  const asOf = '2020-06-01T00:00:00.000Z';
  type Report = NonNullable<Horoscope['dashaInterpretation']>;
  function reportFixture(): Report {
    const report = makeCanonicalActiveDashaHoroscope().dashaInterpretation!;
    return { ...report, current: { ...report.current!, at: asOf } };
  }
  function evaluate(report: Report) {
    return buildCareerDashaAnalysis({
      ...makeInput(),
      temporalSource: { kind: 'CANONICAL', state: { asOf, dashaInterpretation: report } }
    });
  }
  it('preserves actual identities and original interval strings on a valid canonical chain', () => {
    const report = reportFixture();
    const result = evaluate(report);
    for (const [period, node] of [
      [result.md, report.current!.mahadasha],
      [result.ad, report.current!.antardasha],
      [result.pd, report.current!.pratyantardasha]
    ] as const) {
      expect(period.planet).toBe(node.planet);
      expect(period.periodId).toBe(node.periodId);
      expect(period.start).toBe(node.start);
      expect(period.end).toBe(node.end);
    }
    expect(result.diagnosticCodes).not.toContain('C9_TEMPORAL_LEGACY_FALLBACK');
    expect(result.evidence.map(item => item.level)).toEqual(expect.arrayContaining(['MD', 'AD', 'PD']));
  });

  // Encode the wrong level using the same original planet and dates, and
  // reproduce that record in both active projection and producer timeline.
  it.each([
    ['MD', 'ANTARDASHA'], ['MD', 'PRATYANTARDASHA'],
    ['AD', 'MAHADASHA'], ['AD', 'PRATYANTARDASHA'],
    ['PD', 'MAHADASHA'], ['PD', 'ANTARDASHA']
  ] as const)('CW-01D review: rejects tree %s / encoded %s disagreement', (level, encoded) => {
    const report = reportFixture();
    const current = report.current!;
    const wrongId = (node: DashaPratyantardashaInterpretation) =>
      buildDashaPeriodId(encoded, node.planet, node.start, node.end);
    const pd = { ...current.pratyantardasha,
      ...(level === 'PD' ? { periodId: wrongId(current.pratyantardasha) } : {}) };
    const ad = { ...current.antardasha,
      ...(level === 'AD' ? { periodId: wrongId(current.antardasha) } : {}),
      pratyantardashas: [pd] };
    const md = { ...current.mahadasha,
      ...(level === 'MD' ? { periodId: wrongId(current.mahadasha) } : {}),
      antardashas: [ad] };
    const result = evaluate({ ...report, mahadashas: [md],
      current: { ...current, mahadasha: md, antardasha: ad, pratyantardasha: pd } });
    const period = result[level.toLowerCase() as 'md' | 'ad' | 'pd'];
    expect(period.assessment.diagnostics).toContain('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
    expect(period.assessment.completeness).toBe('UNAVAILABLE');
    expect(period.planet).toBeUndefined();
    expect(result.evidence.some(row => row.level === level)).toBe(false);
  });

  it('CW-01D review: accepts unambiguous tree positions without encoded IDs, never inventing IDs', () => {
    const report = makeLegacyDashaReport(reportFixture());
    const result = evaluate(report);
    for (const [period, node] of [[result.md, report.current!.mahadasha],
      [result.ad, report.current!.antardasha], [result.pd, report.current!.pratyantardasha]] as const) {
      expect(period.planet).toBe(node.planet);
      expect(period.start).toBe(node.start);
      expect(period.end).toBe(node.end);
      expect(period.periodId).toBeUndefined();
      expect(period.assessment.diagnostics).not.toContain('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
    }
  });

  it('CW-01D review: accepts correctly encoded active slots without a timeline only in compatibility mode', () => {
    const report = reportFixture();
    const current = report.current!;
    // The typed current slots remain; the producer tree and nested positions
    // are absent. Do not promote an unverified legacy report into canonical scope.
    const { mahadashas: _tree, ...withoutTree } = report;
    const { antardashas: _children, ...md } = current.mahadasha;
    const { pratyantardashas: _grandchildren, ...ad } = current.antardasha;
    const legacy = { ...withoutTree, current: { ...current, mahadasha: md, antardasha: ad } } as unknown as Report;
    const result = buildCareerDashaAnalysis({ ...makeInput(), dashaInterpretation: legacy });
    for (const [period, node] of [[result.md, md], [result.ad, ad], [result.pd, current.pratyantardasha]] as const) {
      expect(period.planet).toBe(node.planet);
      expect(period.start).toBe(node.start);
      expect(period.end).toBe(node.end);
      expect(period.assessment.diagnostics).not.toContain('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
      expect(period.periodId).toBeUndefined();
    }
    expect(evaluate(legacy).resolutionStatus).toBe('UNAVAILABLE');
  });

  it('CW-01D review: the legacy fallback diagnostic changes only diagnostic collections', () => {
    const report = reportFixture();
    const canonical = evaluate(report);
    const legacy = buildCareerDashaAnalysis({ ...makeInput(), dashaInterpretation: report });
    const warning = 'C9_TEMPORAL_LEGACY_FALLBACK';
    expect(legacy.diagnosticCodes).toContain(warning);
    expect(canonical.diagnosticCodes).not.toContain(warning);
    const stripDiagnostic = (period: typeof legacy.md) => {
      const { diagnostics: _diagnostics, assessment, ...fields } = period;
      const { diagnostics: _assessmentDiagnostics, ...assessmentFields } = assessment;
      return { ...fields, assessment: assessmentFields };
    };
    for (const key of ['md', 'ad', 'pd'] as const) {
      expect(legacy[key].diagnostics).toContain(warning);
      expect(legacy[key].assessment.diagnostics).toContain(warning);
      expect(legacy[key].assessment.diagnostics.filter(code => code !== warning)).toEqual(canonical[key].assessment.diagnostics);
      expect(stripDiagnostic(legacy[key])).toEqual(stripDiagnostic(canonical[key]));
    }
    const { diagnosticCodes: _legacyCodes, md: _lmd, ad: _lad, pd: _lpd, ...legacyResult } = legacy;
    const { diagnosticCodes: _canonicalCodes, md: _cmd, ad: _cad, pd: _cpd, ...canonicalResult } = canonical;
    expect(legacy.diagnosticCodes?.filter(code => code !== warning)).toEqual(canonical.diagnosticCodes ?? []);
    expect(legacyResult).toEqual(canonicalResult);
  });

  it('rejects a PD outside its parent interval while preserving MD and AD verbatim', () => {
    const report = reportFixture();
    const expected = evaluate(report);
    const current = report.current!;
    const end = '2023-01-01T00:00:00.000Z';
    const pd = { ...current.pratyantardasha, end,
      periodId: buildDashaPeriodId('PRATYANTARDASHA', current.pratyantardasha.planet, current.pratyantardasha.start, end) };
    const ad = { ...current.antardasha, pratyantardashas: [pd] };
    const md = { ...current.mahadasha, antardashas: [ad] };
    const actual = evaluate({ ...report, mahadashas: [md], current: { ...current, mahadasha: md, antardasha: ad, pratyantardasha: pd } });
    expect(actual.md).toEqual(expected.md);
    expect(actual.ad).toEqual(expected.ad);
    expect(actual.pd.planet).toBeUndefined();
    expect(actual.pd.assessment.completeness).toBe('UNAVAILABLE');
    expect(actual.pd.assessment.diagnostics).toContain('C9_TEMPORAL_PERIOD_CONTAINMENT_INVALID');
    expect(actual.evidence.some(item => item.level === 'PD')).toBe(false);
  });

  it('isolates AD containment failure without discarding separately valid MD/PD', () => {
    const report = reportFixture();
    const current = report.current!;
    const end = '2026-01-01T00:00:00.000Z';
    const adId = buildDashaPeriodId('ANTARDASHA', current.antardasha.planet, current.antardasha.start, end);
    const pd = { ...current.pratyantardasha, parentPeriodId: adId };
    const ad = { ...current.antardasha, end, periodId: adId, pratyantardashas: [pd] };
    const md = { ...current.mahadasha, antardashas: [ad] };
    const actual = evaluate({ ...report, mahadashas: [md], current: { ...current, mahadasha: md, antardasha: ad, pratyantardasha: pd } });
    expect(actual.md).toEqual(evaluate(report).md);
    expect(actual.ad.assessment.completeness).toBe('UNAVAILABLE');
    expect(actual.ad.assessment.diagnostics).toContain('C9_TEMPORAL_PERIOD_CONTAINMENT_INVALID');
    expect(actual.pd.planet).toBe(pd.planet);
    expect(actual.pd.periodId).toBe(pd.periodId);
    expect(actual.pd.assessment.diagnostics).not.toContain('C9_TEMPORAL_PERIOD_CONTAINMENT_INVALID');
  });

  it('accepts the activePeriods alias when current is absent, without substituting embedded timing', () => {
    const report = reportFixture();
    expect(evaluate({ ...report, current: undefined, activePeriods: report.current })).toEqual(evaluate(report));
  });

  it('keeps producer-declared optional PD absent without a fabricated evidence row', () => {
    const expected = evaluate(reportFixture());
    const partial = makeActiveDashaHoroscopeWithoutPd(true).dashaInterpretation!;
    const actual = evaluate({ ...partial, current: { ...partial.current!, at: asOf } });
    expect(actual.md).toEqual(expected.md);
    expect(actual.ad).toEqual(expected.ad);
    expect(actual.pd.planet).toBeUndefined();
    expect(actual.pd.periodId).toBeUndefined();
    expect(actual.pd.start).toBeUndefined();
    expect(actual.pd.assessment.completeness).toBe('UNAVAILABLE');
    expect(actual.evidence.some(item => item.level === 'PD')).toBe(false);
  });

  it('rejects contradictory current and activePeriods even if both have valid-looking nodes', () => {
    const report = reportFixture();
    const conflicting = { ...report.current!, pratyantardasha: { ...report.current!.pratyantardasha, planet: Planet.RAHU } };
    const result = evaluate({ ...report, activePeriods: conflicting });
    expect(result.resolutionStatus).toBe('UNAVAILABLE');
    expect(result.overallEffect).toBeNull();
    expect(result.diagnosticCodes).toContain('C9_TEMPORAL_CHAIN_CONFLICT');
    expect(result.evidence).toEqual([]);
  });

  it('rejects stale canonical asOf even when embedded report is present', () => {
    const report = reportFixture();
    const result = evaluate({ ...report, current: { ...report.current!, at: '2020-06-02T00:00:00.000Z' } });
    expect(result.resolutionStatus).toBe('UNAVAILABLE');
    expect(result.diagnosticCodes).toContain('C9_TEMPORAL_AS_OF_MISMATCH');
  });

  it.each([
    ['wrong level', { level: 'ANTARDASHA' }, 'C9_TEMPORAL_PERIOD_LEVEL_INVALID'],
    ['wrong parent', { parentPeriodId: 'invalid' }, 'C9_TEMPORAL_PERIOD_PARENT_INVALID'],
    ['blank planet', { planet: '' }, 'C9_TEMPORAL_PERIOD_PLANET_INVALID'],
    ['wrong lord', { lord: Planet.RAHU }, 'C9_TEMPORAL_PERIOD_PLANET_INVALID'],
    ['wrong natal planet', { natal: { planet: Planet.RAHU } }, 'C9_TEMPORAL_PERIOD_PLANET_INVALID'],
    ['malformed interval', { start: 'not-a-date' }, 'C9_TEMPORAL_PERIOD_INTERVAL_INVALID'],
    ['wrong identity', { periodId: 'not-a-period-id' }, 'C9_TEMPORAL_PERIOD_IDENTITY_INVALID']
  ])('isolates malformed PD: %s', (_name, patch, diagnostic) => {
    const report = reportFixture();
    const expected = evaluate(report);
    const result = evaluate({ ...report, current: {
      ...report.current!, pratyantardasha: { ...report.current!.pratyantardasha, ...patch }
    } } as Report);
    expect(result.md).toEqual(expected.md);
    expect(result.ad).toEqual(expected.ad);
    expect(result.pd.assessment.completeness).toBe('UNAVAILABLE');
    expect(result.pd.assessment.diagnostics).toContain(diagnostic);
    expect(result.evidence.some(item => item.level === 'PD')).toBe(false);
  });

  it('quarantines duplicate source PD identities, including repeated object references', () => {
    const report = reportFixture();
    const current = report.current!;
    const pd = current.pratyantardasha;
    const ad = { ...current.antardasha, pratyantardashas: [pd, pd] };
    const md = { ...current.mahadasha, antardashas: [ad] };
    const result = evaluate({ ...report, mahadashas: [md], current: { ...current, mahadasha: md, antardasha: ad } });
    expect(result.md.planet).toBe(current.mahadasha.planet);
    expect(result.ad.planet).toBe(current.antardasha.planet);
    expect(result.pd.planet).toBeUndefined();
    expect(result.pd.assessment.diagnostics).toContain('C9_TEMPORAL_PERIOD_DUPLICATE');
  });

  it('validates a missing required MD before dereference', () => {
    const report = reportFixture();
    const result = evaluate({ ...report, current: { ...report.current!, mahadasha: undefined } } as unknown as Report);
    expect(result.md.assessment.completeness).toBe('UNAVAILABLE');
    expect(result.md.assessment.diagnostics).toContain('C9_TEMPORAL_PERIOD_MISSING');
    expect(result.md.planet).toBeUndefined();
  });

  it('accepts emitted intervals clipped inside their canonical period identities', () => {
    const report = reportFixture();
    const current = report.current!;
    // periodId embeds canonical (unclipped) boundaries; emitted start/end may
    // be clipped to the timeline horizon. Clipping must not invalidate the
    // chain as long as the emitted interval stays inside the canonical one.
    const clippedStart = asOf;
    const pd = { ...current.pratyantardasha, start: clippedStart };
    const ad = { ...current.antardasha, start: clippedStart, pratyantardashas: [pd] };
    const md = { ...current.mahadasha, start: clippedStart, antardashas: [ad] };
    const clippedReport: Report = {
      ...report,
      mahadashas: [md],
      current: { ...current, mahadasha: md, antardasha: ad, pratyantardasha: pd }
    };

    const baseline = evaluate(report);
    const result = evaluate(clippedReport);

    expect(result.md.planet).toBe(baseline.md.planet);
    expect(result.ad.planet).toBe(baseline.ad.planet);
    expect(result.pd.planet).toBe(baseline.pd.planet);
    expect(result.md.periodId).toBe(current.mahadasha.periodId);
    expect(result.ad.periodId).toBe(current.antardasha.periodId);
    expect(result.pd.periodId).toBe(current.pratyantardasha.periodId);
    expect(result.md.start).toBe(clippedStart);
    expect(result.diagnosticCodes ?? []).not.toContain('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
    expect(result.md.assessment.diagnostics).not.toContain('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
    expect(result.ad.assessment.diagnostics).not.toContain('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
    expect(result.pd.assessment.diagnostics).not.toContain('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
  });

  it('rejects an emitted interval that escapes its canonical period identity', () => {
    const report = reportFixture();
    const current = report.current!;
    // Emitted start precedes the canonical boundary embedded in periodId.
    const escapedStart = '2019-01-01T00:00:00.000Z';
    const pd = { ...current.pratyantardasha, start: escapedStart };
    const ad = { ...current.antardasha, start: escapedStart, pratyantardashas: [pd] };
    const md = { ...current.mahadasha, start: escapedStart, antardashas: [ad] };
    const escapedReport: Report = {
      ...report,
      mahadashas: [md],
      current: { ...current, mahadasha: md, antardasha: ad, pratyantardasha: pd }
    };

    const result = evaluate(escapedReport);

    expect(result.md.planet).toBeUndefined();
    expect(result.md.assessment.diagnostics).toContain('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
  });
});
