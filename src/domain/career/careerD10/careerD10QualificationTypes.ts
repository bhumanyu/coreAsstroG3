import type {
  CareerStructuralDirection,
  CareerStructuralStrength
} from '../careerStructuralReasoning';

import type {
  CareerDashaActivationEffect,
  CareerDashaActivationDirection,
  CareerDashaActivationStrength
} from '../careerDasha';

import type {
  CareerPlanetaryCondition
} from '../careerPlanetaryCondition';

import type { Planet } from '../../../types';

import type {
  CareerExpression
} from '../careerExpression';

export const D10_EFFECTS = Object.freeze([
  'QUALIFIES', 'WEAKENS', 'REINFORCES', 'CONFLICTS', 'INSUFFICIENT_DATA', 'UNAVAILABLE'
] as const);
export type CareerD10QualificationEffect = typeof D10_EFFECTS[number];

export const D10_DIRECTIONS = Object.freeze([
  'SUPPORT', 'CHALLENGE', 'MIXED', 'NEUTRAL', 'UNDETERMINED', 'UNAVAILABLE'
] as const);
export type CareerD10QualificationDirection = typeof D10_DIRECTIONS[number];

export const D10_STRENGTHS = Object.freeze([
  'VERY_STRONG', 'STRONG', 'MODERATE', 'WEAK', 'VERY_WEAK', 'UNDETERMINED'
] as const);
export type CareerD10QualificationStrength = typeof D10_STRENGTHS[number];

export type CareerD10QualificationRole =
  | 'PRIMARY_DRIVER'
  | 'MODIFIER'
  | 'REFINEMENT'
  | 'TRIGGER';

export type CareerD10EvidenceRole =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING'
  | 'MODIFIER';

export type CareerD10HouseRole =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING'
  | 'NEUTRAL';

export interface CareerD10HouseContext {
  readonly house: number;
  readonly role: CareerD10HouseRole;
  readonly occupied: boolean;
  readonly lord: Planet;
  readonly lordCondition: CareerPlanetaryCondition;
  readonly tenants: readonly Planet[];
  readonly tenantConditions: readonly CareerPlanetaryCondition[];
}

export interface CareerD10PlanetContext {
  readonly planet: Planet;
  readonly condition: CareerPlanetaryCondition;
  readonly d10House: number;
  readonly natalHouse: number;
  readonly relatedHouses: readonly number[];
}

export interface CareerD10Context {
  readonly natalDirection: CareerStructuralDirection;
  readonly natalStrength: CareerStructuralStrength;
  readonly natalPrimarySupport: number;
  readonly natalPrimaryChallenge: number;
  readonly dashaEffect?: CareerDashaActivationEffect;
  readonly dashaDirection?: CareerDashaActivationDirection;
  readonly dashaStrength?: CareerDashaActivationStrength;
  readonly d10Available: boolean;
  readonly d10Houses: readonly CareerD10HouseContext[];
  readonly d10Planets: readonly CareerD10PlanetContext[];
  readonly expressions: readonly CareerExpression[];
}

export interface CareerD10Evidence {
  readonly id: string;
  readonly role: CareerD10EvidenceRole;
  readonly direction: CareerD10QualificationDirection;
  readonly weight: number;
  readonly statement: string;
  readonly source?: string;
}

export interface CareerD10Qualification {
  readonly effect: CareerD10QualificationEffect;
  readonly direction: CareerD10QualificationDirection;
  readonly strength: CareerD10QualificationStrength;
  readonly evidence: readonly CareerD10Evidence[];
  readonly statement: string;
}

export interface CareerD10ExpressionQualification {
  readonly expressionId: string;
  readonly expression: CareerExpression; // Direct reference to the original expression
  readonly qualified: boolean;
  readonly effect: CareerD10QualificationEffect;
  readonly direction: CareerD10QualificationDirection;
  readonly strength: CareerD10QualificationStrength;
  readonly dimensionCoverage: CareerD10DimensionCoverage;
  readonly evidence: readonly CareerD10Evidence[];
  readonly statement: string;
}

export interface CareerD10DimensionCoverage {
  readonly resolvedIndicatorCount: number;
  readonly configuredIndicatorCount: number;
}

export interface CareerD10FactDiagnostic {
  readonly code: 'D10_FACT_CONDITION_CONFLICT';
  readonly planet: Planet;
  readonly house: number;
  readonly canonicalSource: 'lord' | 'tenant' | 'planet';
  readonly canonicalCondition: CareerPlanetaryCondition;
  readonly conflictingSource: 'lord' | 'tenant' | 'planet';
  readonly conflictingCondition: CareerPlanetaryCondition;
  readonly conflictingConditions?: readonly CareerPlanetaryCondition[];
}

export interface CareerD10QualificationResult {
  readonly natalDirection: CareerStructuralDirection;
  readonly natalStrength: CareerStructuralStrength;
  readonly dashaEffect: CareerDashaActivationEffect | 'UNAVAILABLE';
  readonly dashaDirection: CareerDashaActivationDirection | 'UNAVAILABLE';
  readonly d10Effect: CareerD10QualificationEffect;
  readonly d10Direction: CareerD10QualificationDirection;
  readonly d10Strength: CareerD10QualificationStrength;
  readonly qualifiedDirection: CareerD10QualificationDirection;
  readonly qualifiedStrength: CareerD10QualificationStrength;
  readonly natalPromisePreserved: boolean;
  readonly dashaPreserved: boolean;
  readonly evidence: readonly CareerD10Evidence[];
  readonly expressionQualifications: readonly CareerD10ExpressionQualification[];
  readonly diagnostics?: readonly CareerD10FactDiagnostic[];
  readonly statement: string;
}
