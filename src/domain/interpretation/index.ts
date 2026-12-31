export {
  createDomainInterpretation
} from './DomainInterpretation';

export type {
  DomainInterpretation
} from './DomainInterpretation';

export {
  buildDomainInterpretation,
  validateDomainInterpretationParts
} from './DomainInterpretationBuilder';

export type {
  DomainInterpretationParts
} from './DomainInterpretationBuilder';

export {
  createDomainEvidence,
  assertUniqueDomainEvidenceOccurrenceIds,
  validateDomainEvidenceRootLinks,
  resolveSemanticIdentity,
  tryResolveSemanticIdentity,
  UNRESOLVED_IDENTITY_SENTINEL
} from './DomainEvidence';

export type {
  DomainEvidence,
  DomainEvidenceRootLinkDiagnostic,
  DomainEvidenceRootLinkValidation
} from './DomainEvidence';

export type {
  EvidenceSourceType
} from '../evidence';

export {
  isEvidenceSourceType
} from '../evidence';

export {
  createNatalPromise
} from './NatalPromise';

export type {
  NatalPromise
} from './NatalPromise';

export {
  createDashaActivation
} from './DashaActivation';

export type {
  DashaActivation
} from './DashaActivation';

export {
  createTransitTrigger
} from './TransitTrigger';

export type {
  TransitTrigger
} from './TransitTrigger';

export {
  createVargaConfirmation
} from './VargaConfirmation';

export type {
  VargaConfirmation
} from './VargaConfirmation';

export {
  createDomainConflict
} from './DomainConflict';

export type {
  DomainConflict
} from './DomainConflict';

export {
  createDomainManifestation,
  resolveManifestationStatus,
  getEvidenceIndependenceKey,
  groupEvidenceByIndependence
} from './ManifestationMode';

export type {
  DomainManifestation,
  ManifestationStatus
} from './ManifestationMode';

export {
  createDomainConclusion
} from './DomainConclusion';

export type {
  DomainConclusion
} from './DomainConclusion';

export {
  sortDomainEvidence,
  detectDomainConflicts,
  compareEvidence,
  strengthRank
} from './DomainEvidenceRole';

export {
  calculateEvidenceConfidence
} from './EvidenceConfidence';

export type {
  ConfidenceEvaluationOptions
} from './EvidenceConfidence';

export type {
  DomainId,
  DomainStrength,
  EvidenceStrength,
  EvidencePolarity,
  EvidenceRole,
  EvidencePhase,
  VargaRelationship,
  TimingActivationEffect,
  TransitTriggerEffect,
  ConflictTier,
  EvidenceSource,
  ManifestationMode,
  ConfidenceLevel
} from './DomainInterpretationTypes';

export type {
  DomainInterpreter
} from './DomainInterpreter';

export {
  DomainInterpreterRegistry
} from './DomainInterpreterRegistry';

export {
  createDefaultDomainInterpreterRegistry
} from './createDefaultDomainInterpreterRegistry';

export {
  interpretDomain
} from './DomainInterpretationService';

export type {
  InterpretDomainOptions
} from './DomainInterpretationService';

export {
  projectDomainInterpretationForAi
} from './DomainInterpretationAiProjection';

export type {
  DomainInterpretationAiProjection,
  DomainEvidenceAiProjection
} from './DomainInterpretationAiProjection';

export {
  getCareerConclusionData,
  getWealthConclusionData,
  getCareerTimingActivations,
  getWealthPeriodTimingActivations,
  buildNormalizedCareerTiming,
  projectCareerDashaProduct,
  buildNormalizedWealthTiming,
  deriveCareerTimingEffect,
  deriveWealthDimensionTiming,
  deriveWealthTimingEffect,
  mapPeriodToCanonicalEvidenceIds
} from './domainTimingAdapter';

export type {
  PeriodCanonicalEvidenceResult,
  ProjectCareerDashaProductInput
} from './domainTimingAdapter';

export type {
  DomainTimingActivation,
  DomainConclusionData,
  DomainDataCompleteness
} from './DomainInterpretation';
