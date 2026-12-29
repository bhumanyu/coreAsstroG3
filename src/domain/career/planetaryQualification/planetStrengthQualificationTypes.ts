import type { CombustionAssessment, DignityAnalysis, Horoscope, Planet, PlanetaryStrength, Sign, PlanetStateCondition } from '../../../types';
import type { PlanetaryInfluenceTrace } from '../../../engine/planetaryInfluence/planetaryInfluenceTrace';
import type { CareerPlanetaryRelevance } from '../careerPlanetaryRelevance';

export interface PlanetStrengthQualificationInput {
  readonly planet: Planet;
  readonly horoscope: Horoscope;
  readonly careerRelevance?: CareerPlanetaryRelevance;
}

export type FactorStatus = 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' | 'INVALID_SOURCE' | 'NOT_ASSESSED';
export type Factor<T> = Readonly<{ status: FactorStatus; value?: Readonly<T> }>;
export type PlanetFactorKind = 'DIGNITY' | 'COMBUSTION' | 'SHADBALA' | 'PLACEMENT' | 'LORDSHIP' | 'CAREER_RELEVANCE' | 'DISPOSITOR' | 'ASPECTS' | 'CONJUNCTIONS';
export interface PlanetStrengthFactor {
  readonly kind: PlanetFactorKind;
  readonly status: FactorStatus;
  readonly sourceIds: readonly string[];
  readonly careerEffect: 'NOT_ASSESSED';
}
export interface PlanetStrengthProvenance {
  readonly sourceId: string;
  readonly planet: Planet;
  readonly chart: 'D1';
  readonly path: string;
  readonly ruleId: string;
  /** Source reference, not a canonical evidence occurrence. */
  readonly c11Eligible: false;
  readonly convention?: Readonly<{ ruleId: string; source: string; exaltationSign: string; debilitationSign: string; otherwise: string }>;
}
export interface PlanetStrengthDiagnostic {
  readonly kind: PlanetFactorKind;
  readonly code: 'SOURCE_MISSING' | 'SOURCE_IDENTITY_MISMATCH' | 'SOURCE_INVALID';
}
export type PlanetStrengthCoverageState = 'FULL' | 'PARTIAL' | 'UNAVAILABLE' | 'INVALID_SOURCE';
export interface PlanetStrengthCoverage {
  readonly core: PlanetStrengthCoverageState;
  readonly contextual: PlanetStrengthCoverageState;
  readonly provenance: PlanetStrengthCoverageState;
}
export interface PlanetStrengthQualificationResult {
  readonly planet: Planet;
  readonly dignity: Factor<DignityAnalysis>;
  readonly combustion: Factor<CombustionAssessment>;
  readonly combustionDetected: 'DETECTED' | 'NOT_DETECTED' | 'NOT_APPLICABLE' | 'NOT_ASSESSED';
  readonly combustionCareerEffect: 'NOT_ASSESSED';
  readonly shadbala: Factor<PlanetaryStrength>;
  readonly placement: Factor<{ sign: Sign; house: number; signLord?: Planet }>;
  readonly careerRelevance: Factor<CareerPlanetaryRelevance>;
  readonly dispositor: Factor<{ planet: Planet; dignity?: DignityAnalysis; condition?: PlanetStateCondition; combustion?: CombustionAssessment }>;
  readonly aspects: Factor<readonly PlanetaryInfluenceTrace['environmentalInfluence']['beneficAspectSources'][number][]>;
  readonly conjunctions: Factor<{
    coLocatedPlanets: PlanetaryInfluenceTrace['environmentalInfluence']['coLocatedPlanets'];
    relationships: PlanetaryInfluenceTrace['structuralRelationships']['relationshipEvidence'];
  }>;
  readonly lordship: Factor<{ houses: readonly number[] }>;
  readonly factors: readonly PlanetStrengthFactor[];
  readonly qualification: 'NOT_ASSESSED';
  readonly coverage: PlanetStrengthCoverage;
  readonly provenance: readonly PlanetStrengthProvenance[];
  readonly diagnostics: readonly PlanetStrengthDiagnostic[];
}
