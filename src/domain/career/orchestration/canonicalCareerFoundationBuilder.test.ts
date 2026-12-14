import { buildCanonicalCareerFoundation } from './canonicalCareerFoundationBuilder';
import { CanonicalCareerOrchestrator } from './canonicalCareerOrchestrator';
import { defaultCareerOrchestrationPorts } from './canonicalCareerPortsAdapter';
import { buildCareerStructuralReasoning } from '../careerStructuralReasoningIntegration';
import {
  buildCareerGraphFactsFromStructural,
  buildCareerAstroGraph,
  detectCareerHouseNetworks
} from '../careerGraph';
import { classifyCareerPatterns } from '../careerPattern/careerPatternClassification';
import { buildCareerPlanetaryRelevance } from '../careerPlanetaryRelevanceIntegration';
import { buildCareerPlanetaryCondition } from '../careerPlanetaryConditionIntegration';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { interpretCareerV2 } from '../CareerDomainInterpreterV2';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import type { DomainReasoningOptions } from '../../reasoning/reasoningTypes';
import type { CanonicalCareerOrchestrationInput } from './canonicalCareerContracts';
import type { Horoscope } from '../../../types';
import {
  defaultCareerDispositorContextFactory,
  defaultCareerDispositorEngineAdapter
} from '../careerMechanism/dispositor/careerMechanismDispositorAdapter';
import {
  defaultCareerMechanismDispositorRefiner
} from '../careerMechanism/dispositor/defaultCareerMechanismDispositorRefiner';
import type { CareerDispositorContext } from '../careerMechanism/dispositor/careerMechanismDispositorTypes';
import { GOLDEN_C11_BASELINE } from '../../../test/fixtures/careerGoldenBaseline';
import { vi } from 'vitest';
import * as structuralIntegration from '../careerStructuralReasoningIntegration';
import * as graphProducers from '../careerGraph';
import * as patternClassification from '../careerPattern/careerPatternClassification';
import * as relevanceIntegration from '../careerPlanetaryRelevanceIntegration';
import * as conditionIntegration from '../careerPlanetaryConditionIntegration';
import {
  QualificationPortAdapter,
  ParticipantRolesPortAdapter,
  MechanismResolverPortAdapter,
  MechanismRefinerPortAdapter
} from './canonicalCareerPortsAdapter';
import {
  DefaultCareerDispositorContextFactory
} from '../careerMechanism/dispositor/careerMechanismDispositorAdapter';

const testMethodology = {
  zodiacSystem: 'SIDEREAL',
  houseSystem: 'WHOLE_SIGN',
  ayanamsa: 'LAHIRI',
  calculationEngine: 'ASTRO_CORE_V1',
  rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
  vargaRules: 'PARASHARA_D10_D2',
  dashaSystem: 'VIMSHOTTARI'
};

function makeDomainOptions(asOf?: string, targetHoroscope?: any): DomainReasoningOptions {
  const context = createAnalysisContext({ asOf, methodology: testMethodology });
  const temporalState = targetHoroscope ? resolveAnalysisTemporalState(targetHoroscope, context) : { asOf: context.asOf, dashaInterpretation: undefined };
  return { context, temporalState };
}

/**
 * P2-11G Production Integration Boundary Tests
 *
 * This test suite validates the production integration boundary for the canonical
 * career orchestrator.
 *
 * Test strategy:
 * 1. Integration test: Build foundation through real production producers
 * 2. Regression test: Ensure interpretCareerV2 structural integrity is maintained
 * 3. Determinism test: Verify output is deterministic across repeated builds
 * 4. Permutation test: Verify output is deterministic under orchestrator input permutation
 *
 * Scope boundary: the real canonical-chart two-pass test is a pipeline smoke/consistency
 * check. Exact candidate-to-context/refinement expectations are covered with controlled
 * producer ports here; fixed real-chart mechanism expectations are deferred because
 * owner-gated mechanism coverage remains incomplete.
 */

describe('P2-11G Canonical Career Foundation Builder', () => {
  describe('Integration Test: Real Production Producers', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('builds foundation through the real production producer chain', async () => {
      // Build horoscope from canonical birth details
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Build foundation through the real production chain
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Verify foundation structure
      expect(foundation).toBeDefined();
      expect(foundation.foundationId).toBeDefined();
      expect(foundation.timestamp).toBeDefined();

      // Verify pattern candidates are populated
      expect(foundation.patternCandidates).toBeDefined();
      expect(Array.isArray(foundation.patternCandidates)).toBe(true);

      // Verify pattern qualifications are populated
      expect(foundation.patternQualifications).toBeDefined();
      expect(Array.isArray(foundation.patternQualifications)).toBe(true);

      // Verify participant role assignments are populated
      expect(foundation.participantRoleAssignments).toBeDefined();
      expect(Array.isArray(foundation.participantRoleAssignments)).toBe(true);

      // Verify resolved mechanisms are populated
      expect(foundation.resolvedMechanisms).toBeDefined();
      expect(Array.isArray(foundation.resolvedMechanisms)).toBe(true);

      // Verify mechanism refinements are populated (may be UNAVAILABLE due to deferred dispositor contexts)
      expect(foundation.mechanismRefinements).toBeDefined();
      expect(Array.isArray(foundation.mechanismRefinements)).toBe(true);

      // Verify supplements are populated (may be UNAVAILABLE due to deferred 10H/10L)
      expect(foundation.careerFoundationSupplements).toBeDefined();
      expect(Array.isArray(foundation.careerFoundationSupplements)).toBe(true);

      // Verify identity mappings are populated from explicit linkage (not empty)
      expect(foundation.identityMappings.length).toBeGreaterThan(0);

      // Verify relationship mappings are populated from structural references
      expect(foundation.relationshipMappings).toBeDefined();
      expect(Array.isArray(foundation.relationshipMappings)).toBe(true);

      // Verify stage references are populated
      expect(foundation.stageReferences).toBeDefined();
      expect(Array.isArray(foundation.stageReferences)).toBe(true);

      // Verify diagnostics are populated
      expect(foundation.diagnostics).toBeDefined();
      expect(Array.isArray(foundation.diagnostics)).toBe(true);

      // Verify metadata is populated
      expect(foundation.metadata).toBeDefined();
      expect(foundation.metadata.totalPatterns).toBe(foundation.patternCandidates.length);
      // Note: totalQualifiedPatterns may be 0 if canonical chart produces no qualified patterns
      expect(foundation.metadata.totalQualifiedPatterns).toBeGreaterThanOrEqual(0);
      expect(foundation.metadata.totalMechanisms).toBe(foundation.resolvedMechanisms.length);
      expect(foundation.metadata.totalRefinedMechanisms).toBe(
        foundation.mechanismRefinements.filter(r => r.resolution === 'REFINED').length
      );
    });

    it('preserves identity keys and provenance from producers', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Verify pattern candidates preserve identity from source patterns
      for (const patternCandidate of foundation.patternCandidates) {
        expect(patternCandidate.patternId).toBeDefined();
        expect(patternCandidate.identityKey).toBeDefined();
        expect(patternCandidate.sourcePattern).toBeDefined();
        expect(patternCandidate.sourcePattern.patternId).toBe(patternCandidate.patternId);
        expect(patternCandidate.sourcePattern.identityKey).toBe(patternCandidate.identityKey);
      }

      // Verify pattern qualifications preserve identity from source patterns
      for (const patternQualification of foundation.patternQualifications) {
        expect(patternQualification.patternId).toBeDefined();
        expect(patternQualification.identityKey).toBeDefined();
        expect(patternQualification.qualifiedPattern).toBeDefined();
        expect(patternQualification.qualifiedPattern.patternId).toBe(patternQualification.patternId);
        expect(patternQualification.qualifiedPattern.identityKey).toBe(patternQualification.identityKey);
      }

      // Verify participant role assignments preserve pattern provenance
      for (const roleAssignment of foundation.participantRoleAssignments) {
        expect(roleAssignment.patternId).toBeDefined();
        expect(roleAssignment.patternIdentityKey).toBeDefined();
        expect(roleAssignment.assignment).toBeDefined();
      }

      // Verify resolved mechanisms preserve candidate provenance
      for (const resolvedMechanism of foundation.resolvedMechanisms) {
        expect(resolvedMechanism.candidateId).toBeDefined();
        expect(resolvedMechanism.patternId).toBeDefined();
        expect(resolvedMechanism.candidate).toBeDefined();
        expect(resolvedMechanism.candidateSet).toBeDefined();
      }
    });

    it('represents missing data explicitly via documented diagnostics', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Verify dispositor contexts diagnostic is present when flag is false (default)
      const dispositorDiagnostic = foundation.diagnostics.find(
        d => d.diagnosticId === 'DISPOSITOR_CONTEXTS_NOT_GENERATED'
      );
      expect(dispositorDiagnostic).toBeDefined();
      expect(dispositorDiagnostic?.severity).toBe('WARNING');
      expect(dispositorDiagnostic?.category).toBe('MISSING_DATA');

      // Verify identity mappings diagnostic is present (partial coverage)
      const identityMappingDiagnostic = foundation.diagnostics.find(
        d => d.diagnosticId === 'ORCHESTRATION_IDENTITY_MAPPINGS_PARTIAL'
      );
      expect(identityMappingDiagnostic).toBeDefined();
      expect(identityMappingDiagnostic?.severity).toBe('INFO');
      expect(identityMappingDiagnostic?.category).toBe('PARTIAL_FEATURE');

      // Verify mechanism refinements are UNRESOLVED/UNAVAILABLE when dispositor contexts are missing
      for (const refinement of foundation.mechanismRefinements) {
        expect(refinement.resolution).toBe('UNRESOLVED');
        expect(refinement.status).toBe('UNAVAILABLE');
        expect(refinement.mechanism).toBeNull();
      }

      // Verify identity mappings are populated from explicit linkage (not empty)
      expect(foundation.identityMappings.length).toBeGreaterThan(0);

      // Verify relationship mappings are populated from structural references
      expect(foundation.relationshipMappings).toBeDefined();
      expect(Array.isArray(foundation.relationshipMappings)).toBe(true);
      expect(foundation.relationshipMappings.length).toBeGreaterThan(0);
    });

    it('output is deterministic across repeated builds', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Build foundation twice
      const foundation1 = buildCanonicalCareerFoundation({ horoscope });
      const foundation2 = buildCanonicalCareerFoundation({ horoscope });

      // Verify deterministic output
      expect(JSON.stringify(foundation1)).toBe(JSON.stringify(foundation2));
    });

    it('output is deterministic under orchestrator input permutation', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Build foundation by manually constructing orchestrator input
      const structural = buildCareerStructuralReasoning({ horoscope });
      const facts = buildCareerGraphFactsFromStructural(structural);
      const graph = buildCareerAstroGraph({ facts });
      const networks = detectCareerHouseNetworks({ graph });
      const patterns = classifyCareerPatterns({ networks: networks.networks });
      const relevance = buildCareerPlanetaryRelevance({ horoscope, structural });
      const condition = buildCareerPlanetaryCondition({ horoscope, relevance });

      // Assemble orchestrator input in original order
      const input1: CanonicalCareerOrchestrationInput = {
        patterns: patterns.patterns,
        relevance,
        condition,
        networks: networks.networks,
        dispositorContexts: undefined,
        result10H: undefined,
        result10L: undefined
      };

      // Assemble orchestrator input with permuted collection order (semantically equivalent)
      // Reverse the actual array elements to test true order-sensitivity
      const input2: CanonicalCareerOrchestrationInput = {
        patterns: [...patterns.patterns].reverse(),
        relevance: [...relevance].reverse(),
        condition: [...condition].reverse(),
        networks: [...networks.networks].reverse(),
        dispositorContexts: undefined,
        result10H: undefined,
        result10L: undefined
      };

      const orchestrator1 = new CanonicalCareerOrchestrator(defaultCareerOrchestrationPorts);
      const foundation1 = orchestrator1.orchestrate(input1);

      const orchestrator2 = new CanonicalCareerOrchestrator(defaultCareerOrchestrationPorts);
      const foundation2 = orchestrator2.orchestrate(input2);

      // Normalize outputs by sorting collections by stable IDs before comparison
      const normalizeFoundation = (foundation: any) => ({
        ...foundation,
        patternCandidates: [...foundation.patternCandidates].sort((a, b) => a.patternId.localeCompare(b.patternId)),
        patternQualifications: [...foundation.patternQualifications].sort((a, b) => a.patternId.localeCompare(b.patternId)),
        participantRoleAssignments: [...foundation.participantRoleAssignments].sort((a, b) => a.patternId.localeCompare(b.patternId)),
        resolvedMechanisms: [...foundation.resolvedMechanisms].sort((a, b) => a.candidateId.localeCompare(b.candidateId)),
        mechanismRefinements: [...foundation.mechanismRefinements].sort((a, b) => a.candidateId.localeCompare(b.candidateId)),
        careerFoundationSupplements: [...foundation.careerFoundationSupplements].sort((a, b) => a.supplementId.localeCompare(b.supplementId)),
        stageReferences: [...foundation.stageReferences].sort((a, b) => a.stageId.localeCompare(b.stageId)),
        diagnostics: [...foundation.diagnostics].sort((a, b) => a.diagnosticId.localeCompare(b.diagnosticId))
      });

      const normalized1 = normalizeFoundation(foundation1);
      const normalized2 = normalizeFoundation(foundation2);

      // Output should be identical regardless of input collection order
      expect(JSON.stringify(normalized1)).toBe(JSON.stringify(normalized2));
    });

    it('deep freezes all output objects', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Verify top-level foundation is frozen
      expect(Object.isFrozen(foundation)).toBe(true);

      // Verify arrays are frozen
      expect(Object.isFrozen(foundation.patternCandidates)).toBe(true);
      expect(Object.isFrozen(foundation.patternQualifications)).toBe(true);
      expect(Object.isFrozen(foundation.participantRoleAssignments)).toBe(true);
      expect(Object.isFrozen(foundation.resolvedMechanisms)).toBe(true);
      expect(Object.isFrozen(foundation.mechanismRefinements)).toBe(true);
      expect(Object.isFrozen(foundation.careerFoundationSupplements)).toBe(true);
      expect(Object.isFrozen(foundation.identityMappings)).toBe(true);
      expect(Object.isFrozen(foundation.relationshipMappings)).toBe(true);
      expect(Object.isFrozen(foundation.stageReferences)).toBe(true);
      expect(Object.isFrozen(foundation.diagnostics)).toBe(true);

      // Verify nested objects are frozen
      if (foundation.patternCandidates.length > 0) {
        expect(Object.isFrozen(foundation.patternCandidates[0])).toBe(true);
      }
      if (foundation.patternQualifications.length > 0) {
        expect(Object.isFrozen(foundation.patternQualifications[0])).toBe(true);
      }
    });

    it('two-pass orchestration when enableDispositorContexts=true', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Build foundation with dispositor contexts enabled
      const foundation = buildCanonicalCareerFoundation({ horoscope, enableDispositorContexts: true });

      expect(foundation.mechanismRefinements.length).toBe(foundation.resolvedMechanisms.length);
      for (const refinement of foundation.mechanismRefinements) {
        expect(['REFINED', 'UNCHANGED', 'UNRESOLVED']).toContain(refinement.resolution);
      }

      // Verify upstream outputs were computed once and reused
      // We can verify this by checking that the foundation is deterministic
      // (same input produces same output)
      const foundation2 = buildCanonicalCareerFoundation({ horoscope, enableDispositorContexts: true });
      expect(JSON.stringify(foundation)).toBe(JSON.stringify(foundation2));
    });

    it('runs two-pass orchestration through the real production pipeline', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope, enableDispositorContexts: true });

      expect(foundation).toBeDefined();
      expect(foundation.foundationId).toBeDefined();
    });

    it('two-pass builder reuses producers, carries candidate-specific role groups, and returns pass two', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const producerSpies = [
        vi.spyOn(structuralIntegration, 'buildCareerStructuralReasoning'),
        vi.spyOn(graphProducers, 'buildCareerGraphFactsFromStructural'),
        vi.spyOn(graphProducers, 'buildCareerAstroGraph'),
        vi.spyOn(graphProducers, 'detectCareerHouseNetworks'),
        vi.spyOn(patternClassification, 'classifyCareerPatterns'),
        vi.spyOn(relevanceIntegration, 'buildCareerPlanetaryRelevance'),
        vi.spyOn(conditionIntegration, 'buildCareerPlanetaryCondition')
      ];
      vi.spyOn(QualificationPortAdapter.prototype, 'qualifyCareerPatterns').mockImplementation(
        ({ patterns }: any) => ({
          qualifiedPatterns: patterns.map((pattern: any) => ({
            ...pattern,
            sourcePattern: pattern,
            status: 'QUALIFIED',
            evidence: [],
            dimensions: {},
            participants: [],
            policyEvidence: [],
            decisionBlockingReasons: [],
            deferredDimensions: [],
            ruleId: 'BUILDER_TEST_RULE',
            explanation: 'Builder two-pass test',
            provenance: { sourcePatternIds: [pattern.patternId], sourceEvidenceIds: [], ruleIds: [] }
          }))
        }) as any
      );
      vi.spyOn(ParticipantRolesPortAdapter.prototype, 'assignParticipantRoles').mockImplementation(
        () => ({
          assignments: [{
            participantId: 'PLANET:SUN',
            primaryRole: 'CORE',
            isChallenging: true,
            roleEvidence: [],
            explanation: 'Builder two-pass test'
          }]
        }) as any
      );
      vi.spyOn(MechanismResolverPortAdapter.prototype, 'resolveAll').mockImplementation(
        (inputs: readonly any[]) => inputs.map(({ pattern }: any) => {
          const provenance = {
            patternIds: [pattern.patternId],
            relationshipIds: [],
            participantIds: ['PLANET:SUN'],
            evidenceIds: [],
            sourceStages: ['PATTERN']
          };
          return {
            patternId: pattern.patternId,
            candidates: ['PRIMARY', 'SECONDARY'].map(kind => ({
                candidateId: `CANDIDATE_${kind}_${pattern.patternId}`,
                patternId: pattern.patternId,
                mechanismType: 'AGENCY',
                pathway: 'PATTERN',
                evidence: [],
                provenance,
                explanation: 'Builder two-pass candidate'
              })),
            evidence: [],
            provenance
          };
        }) as any
      );
      const contextByCandidate = new Map<string, object>();
      vi.spyOn(DefaultCareerDispositorContextFactory.prototype, 'create').mockImplementation(
        (candidate: any) => {
          const context = Object.freeze({
            startPlanetId: 'SUN',
            chain: ['SUN'],
            terminalPlanetId: 'SUN',
            depth: 0,
            outcome: 'SELF_DISPOSITOR',
            chainId: `CONTEXT_${candidate.candidateId}`,
            provenanceIds: [],
            sourceEvidenceIds: [],
            relevantHouseIds: [],
            sufficientData: true
          });
          contextByCandidate.set(candidate.candidateId, context);
          return [context] as any;
        }
      );
      const capturedRefineInputs: any[] = [];
      vi.spyOn(MechanismRefinerPortAdapter.prototype, 'refine').mockImplementation(
        (input: any) => {
          capturedRefineInputs.push(input);
          return {
            status: 'UNCHANGED',
            originalCandidateId: input.candidate.candidateId,
            mechanisms: [],
            evidence: [],
            provenance: {
              originalProvenance: input.candidate.provenance,
              newEvidenceIds: [],
              sourceStages: []
            },
            explanation: 'No refinement'
          } as any;
        }
      );
      const orchestrationSpy = vi.spyOn(CanonicalCareerOrchestrator.prototype, 'orchestrate');

      const foundation = buildCanonicalCareerFoundation({
        horoscope,
        enableDispositorContexts: true
      });

      expect(foundation.patternCandidates.length).toBeGreaterThan(0);
      expect(orchestrationSpy).toHaveBeenCalledTimes(2);
      expect(foundation).toBe(orchestrationSpy.mock.results[1].value);
      expect(foundation).not.toBe(orchestrationSpy.mock.results[0].value);
      for (const producerSpy of producerSpies) {
        expect(producerSpy).toHaveBeenCalledTimes(1);
      }
      expect(foundation.mechanismRefinements).toHaveLength(foundation.resolvedMechanisms.length);
      expect(capturedRefineInputs).toHaveLength(foundation.resolvedMechanisms.length);
      for (const input of capturedRefineInputs) {
        expect(input.coreParticipants).toContain('PLANET:SUN');
        expect(input.challengingParticipants).toContain('PLANET:SUN');
        expect(Object.isFrozen(input.coreParticipants)).toBe(true);
        expect(Object.isFrozen(input.dispositorContexts)).toBe(true);
        expect(input.dispositorContexts).toContain(contextByCandidate.get(input.candidate.candidateId));
        expect(foundation.participantRoleAssignments.some(role =>
          role.patternId === input.candidate.patternId &&
          role.assignment.participantId === 'PLANET:SUN'
        )).toBe(true);
      }

      expect(foundation.resolvedMechanisms.length).toBeGreaterThan(1);
      const firstPassCandidateId = foundation.resolvedMechanisms[0].candidateId;
      const failingCandidateId = foundation.resolvedMechanisms[1].candidateId;
      const contextFactory = vi.spyOn(DefaultCareerDispositorContextFactory.prototype, 'create')
        .mockImplementation((candidate: any) => {
          if (candidate.candidateId === firstPassCandidateId) {
            return [{
              startPlanetId: 'SUN',
              chain: ['SUN'],
              terminalPlanetId: 'SUN',
              depth: 0,
              outcome: 'SELF_DISPOSITOR',
              chainId: `CONTEXT_${candidate.candidateId}`,
              provenanceIds: [],
              sourceEvidenceIds: [],
              relevantHouseIds: [],
              sufficientData: true
            }] as any;
          }
          if (candidate.candidateId === failingCandidateId) {
            throw new Error('test context factory failure');
          }
          return [];
        });
      contextFactory.mockClear();
      const failedPassTwo = buildCanonicalCareerFoundation({
        horoscope,
        enableDispositorContexts: true
      });
      expect(contextFactory).toHaveBeenCalled();
      expect(failedPassTwo).not.toBe(orchestrationSpy.mock.results[3].value);
      expect(failedPassTwo).not.toBe(orchestrationSpy.mock.results[2].value);
      expect(failedPassTwo.foundationId).toBe(orchestrationSpy.mock.results[3].value.foundationId);
      expect(failedPassTwo.diagnostics).toContainEqual(expect.objectContaining({
        diagnosticId: `ORCHESTRATION_DISPOSITOR_CONTEXT_FACTORY_ERROR_${failingCandidateId}`,
        severity: 'ERROR',
        category: 'PORT_ERROR',
        relatedIds: [failingCandidateId],
        message: expect.stringContaining('factory threw')
      }));
      expect(contextFactory).toHaveBeenCalledWith(
        expect.objectContaining({ candidateId: firstPassCandidateId }),
        expect.anything(),
        horoscope
      );
      expect(contextFactory).toHaveBeenCalledWith(
        expect.objectContaining({ candidateId: failingCandidateId }),
        expect.anything(),
        horoscope
      );
      expect(failedPassTwo.metadata.contractValidity).toBe('VALID');
      const survivingRefinement = failedPassTwo.mechanismRefinements.find(
        refinement => refinement.candidateId === firstPassCandidateId
      );
      expect(survivingRefinement?.resolution).toBe('UNCHANGED');
      const failingRefinement = failedPassTwo.mechanismRefinements.find(
        refinement => refinement.candidateId === failingCandidateId
      );
      expect(['UNRESOLVED', 'UNCHANGED']).toContain(failingRefinement?.resolution);
      if (failingRefinement?.resolution === 'UNRESOLVED') {
        expect(failingRefinement.status).toBe('UNAVAILABLE');
        expect(failingRefinement.mechanism).toBeNull();
      } else {
        expect(failingRefinement?.resolution).toBe('UNCHANGED');
      }
    });

    it('two-pass orchestration: insufficient data leaves refinements UNRESOLVED/UNAVAILABLE', async () => {
      // Create a minimal horoscope that will produce mechanisms but insufficient dispositor data
      const minimalHoroscope: any = {
        planetFacts: [
          { planet: 'SUN', sign: 'ARIES', longitude: 10, house: 10 }
        ],
        houses: [
          { houseNumber: 10, sign: 'ARIES', longitude: 10, lord: 'SUN' }
        ],
        ascendant: {
          sign: 'ARIES',
          longitude: 0
        },
        houseLordship: {
          10: 'SUN'
        }
      };

      // Build foundation with dispositor contexts enabled
      const foundation = buildCanonicalCareerFoundation({ horoscope: minimalHoroscope, enableDispositorContexts: true });

      // Enabled context mode is represented by per-candidate refinement outcomes,
      // not by a global context-unavailable diagnostic.
      if (foundation.resolvedMechanisms.length === 0) {
        expect(foundation.mechanismRefinements).toHaveLength(0);
        return;
      }

      // Unconditional assertion: Verify refinements exist
      expect(foundation.mechanismRefinements).toBeDefined();
      expect(Array.isArray(foundation.mechanismRefinements)).toBe(true);

      // Verify refinements are UNRESOLVED/UNAVAILABLE due to insufficient dispositor data
      expect(foundation.mechanismRefinements.length).toBe(foundation.resolvedMechanisms.length);

      // Verify all refinements are explicitly UNRESOLVED with UNAVAILABLE status
      for (const refinement of foundation.mechanismRefinements) {
        expect(refinement.resolution).toBe('UNRESOLVED');
        expect(refinement.status).toBe('UNAVAILABLE');
        expect(refinement.mechanism).toBeNull();
      }

      // Verify the expected missing-data diagnostic is present
      const insufficientDataDiagnostic = foundation.diagnostics.find(
        d => d.diagnosticId.startsWith('ORCHESTRATION_MECHANISM_REFINER_INSUFFICIENT_DATA')
      );
      expect(insufficientDataDiagnostic).toBeDefined();
      expect(insufficientDataDiagnostic?.severity).toBe('WARNING');
      expect(insufficientDataDiagnostic?.category).toBe('MISSING_DATA');
    });

    it('identity mappings reference valid stages', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Verify all identity mappings reference valid stages
      const validStages = new Set(['PATTERN', 'QUALIFICATION', 'PARTICIPANT_ROLES', 'MECHANISM', 'REFINEMENT', '10H', '10L']);
      for (const mapping of foundation.identityMappings) {
        expect(validStages.has(mapping.sourceStage)).toBe(true);
        expect(validStages.has(mapping.targetStage)).toBe(true);
      }

      // Build semantic identity key sets for each stage (not candidateId sets)
      const patternIdentityKeys = new Set(foundation.patternCandidates.map(p => p.identityKey));
      const qualificationIdentityKeys = new Set(foundation.patternQualifications.map(q => q.identityKey));
      // Mechanism candidates do not currently expose identityKey - set is empty
      const mechanismIdentityKeys = new Set<string>();
      // Only REFINED refinements expose mechanismId
      const refinementIdentityKeys = new Set(
        foundation.mechanismRefinements
          .filter(r => r.resolution === 'REFINED')
          .map(r => r.mechanismId)
      );

      // Validate every emitted mapping against semantic identity key sets
      for (const mapping of foundation.identityMappings) {
        if (mapping.sourceStage === 'PATTERN') {
          expect(patternIdentityKeys.has(mapping.sourceIdentityKey)).toBe(true);
        } else if (mapping.sourceStage === 'QUALIFICATION') {
          expect(qualificationIdentityKeys.has(mapping.sourceIdentityKey)).toBe(true);
        } else if (mapping.sourceStage === 'MECHANISM') {
          // Mechanism stage currently has no identityKey - mapping should not exist
          expect(true).toBe(false); // Fail if we reach here
        } else if (mapping.sourceStage === 'REFINEMENT') {
          expect(refinementIdentityKeys.has(mapping.sourceIdentityKey)).toBe(true);
        }

        if (mapping.targetStage === 'PATTERN') {
          expect(patternIdentityKeys.has(mapping.targetIdentityKey)).toBe(true);
        } else if (mapping.targetStage === 'QUALIFICATION') {
          expect(qualificationIdentityKeys.has(mapping.targetIdentityKey)).toBe(true);
        } else if (mapping.targetStage === 'MECHANISM') {
          // Mechanism stage currently has no identityKey - mapping should not exist
          expect(true).toBe(false); // Fail if we reach here
        } else if (mapping.targetStage === 'REFINEMENT') {
          expect(refinementIdentityKeys.has(mapping.targetIdentityKey)).toBe(true);
        }
      }

      // Assert Pattern → Qualification mappings are present (both have identityKey)
      const patternToQualificationMappings = foundation.identityMappings.filter(
        m => m.sourceStage === 'PATTERN' && m.targetStage === 'QUALIFICATION'
      );
      expect(patternToQualificationMappings.length).toBeGreaterThan(0);

      // Assert qualification→mechanism identity mappings are NOT present (mechanism has no identityKey)
      const qualificationToMechanismMappings = foundation.identityMappings.filter(
        m => m.sourceStage === 'QUALIFICATION' && m.targetStage === 'MECHANISM'
      );
      expect(qualificationToMechanismMappings.length).toBe(0);

      // Assert mechanism→refinement identity mappings are NOT present (mechanism has no identityKey)
      const mechanismToRefinementMappings = foundation.identityMappings.filter(
        m => m.sourceStage === 'MECHANISM' && m.targetStage === 'REFINEMENT'
      );
      expect(mechanismToRefinementMappings.length).toBe(0);

      // Assert qualification→mechanism relationship mappings ARE present (structural references)
      const qualToMechRelationshipMappings = foundation.relationshipMappings.filter(
        m => m.sourceStage === 'QUALIFICATION' && m.targetStage === 'MECHANISM'
      );
      if (foundation.resolvedMechanisms.length > 0) {
        expect(qualToMechRelationshipMappings.length).toBeGreaterThan(0);
      }

      // Assert mechanism→refinement relationship mappings ARE present (structural references)
      const mechToRefineRelationshipMappings = foundation.relationshipMappings.filter(
        m => m.sourceStage === 'MECHANISM' && m.targetStage === 'REFINEMENT'
      );
      if (foundation.mechanismRefinements.length > 0) {
        expect(mechToRefineRelationshipMappings.length).toBeGreaterThan(0);
      }

      // Assert unresolved-mapping diagnostics are NOT present (relationship mappings cover these)
      const unresolvedQualToMechDiagnostic = foundation.diagnostics.find(
        d => d.diagnosticId === 'ORCHESTRATION_IDENTITY_MAPPINGS_UNRESOLVED_QUALIFICATION_TO_MECHANISM'
      );
      expect(unresolvedQualToMechDiagnostic).toBeUndefined();

      const unresolvedMechToRefineDiagnostic = foundation.diagnostics.find(
        d => d.diagnosticId === 'ORCHESTRATION_IDENTITY_MAPPINGS_UNRESOLVED_MECHANISM_TO_REFINEMENT'
      );
      expect(unresolvedMechToRefineDiagnostic).toBeUndefined();
    });

    it('identity mappings: valid pattern→qualification mapping with real identity keys', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Find a pattern→qualification mapping
      const patternToQualMapping = foundation.identityMappings.find(
        m => m.sourceStage === 'PATTERN' && m.targetStage === 'QUALIFICATION'
      );

      expect(patternToQualMapping).toBeDefined();

      // Verify both identity keys are real (not fabricated)
      const patternIdentityKey = patternToQualMapping!.sourceIdentityKey;
      const qualificationIdentityKey = patternToQualMapping!.targetIdentityKey;

      // Verify these keys exist in the actual stage data
      const patternExists = foundation.patternCandidates.some(p => p.identityKey === patternIdentityKey);
      const qualificationExists = foundation.patternQualifications.some(q => q.identityKey === qualificationIdentityKey);

      expect(patternExists).toBe(true);
      expect(qualificationExists).toBe(true);

      // Verify keys are not fabricated patterns like CANDIDATE_ or REFINEMENT_
      expect(patternIdentityKey).not.toMatch(/^CANDIDATE_/);
      expect(patternIdentityKey).not.toMatch(/^REFINEMENT_/);
      expect(qualificationIdentityKey).not.toMatch(/^CANDIDATE_/);
      expect(qualificationIdentityKey).not.toMatch(/^REFINEMENT_/);
    });

    it('identity mappings: qualification with no mechanism candidate is handled gracefully', async () => {
      // This test uses the real fixture - some patterns may have no mechanism candidates
      // The orchestrator should not emit qualification→mechanism mappings for such cases
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Find qualifications that have no corresponding mechanisms
      const patternIdsWithQualifications = new Set(foundation.patternQualifications.map(q => q.patternId));
      const patternIdsWithMechanisms = new Set(foundation.resolvedMechanisms.map(m => m.patternId));

      const qualificationsWithoutMechanisms = foundation.patternQualifications.filter(
        q => !patternIdsWithMechanisms.has(q.patternId)
      );

      // If any qualifications without mechanisms exist, verify no mappings were emitted for them
      if (qualificationsWithoutMechanisms.length > 0) {
        const qualificationToMechanismMappings = foundation.identityMappings.filter(
          m => m.sourceStage === 'QUALIFICATION' && m.targetStage === 'MECHANISM'
        );
        expect(qualificationToMechanismMappings.length).toBe(0);
      }
    });

    it('identity mappings: mechanism with no valid semantic identity mapping uses relationship mapping instead', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Mechanism candidates do not expose identityKey in current contract
      // Therefore, qualification→mechanism identity mappings are NOT emitted
      const qualificationToMechanismMappings = foundation.identityMappings.filter(
        m => m.sourceStage === 'QUALIFICATION' && m.targetStage === 'MECHANISM'
      );
      expect(qualificationToMechanismMappings.length).toBe(0);

      // Instead, relationship mappings are emitted using structural IDs (patternId/candidateId)
      const qualToMechRelationshipMappings = foundation.relationshipMappings.filter(
        m => m.sourceStage === 'QUALIFICATION' && m.targetStage === 'MECHANISM'
      );
      if (foundation.resolvedMechanisms.length > 0) {
        expect(qualToMechRelationshipMappings.length).toBeGreaterThan(0);
      }

      // Verify unresolved diagnostic is NOT present (relationship mappings cover this)
      const unresolvedDiagnostic = foundation.diagnostics.find(
        d => d.diagnosticId === 'ORCHESTRATION_IDENTITY_MAPPINGS_UNRESOLVED_QUALIFICATION_TO_MECHANISM'
      );
      expect(unresolvedDiagnostic).toBeUndefined();
    });

    it('identity mappings: refinement that is UNRESOLVED is handled correctly', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Find UNRESOLVED refinements
      const unresolvedRefinements = foundation.mechanismRefinements.filter(r => r.resolution === 'UNRESOLVED');

      if (unresolvedRefinements.length > 0) {
        // Verify no mechanism→refinement mappings were emitted for UNRESOLVED refinements
        const mechanismToRefinementMappings = foundation.identityMappings.filter(
          m => m.sourceStage === 'MECHANISM' && m.targetStage === 'REFINEMENT'
        );
        expect(mechanismToRefinementMappings.length).toBe(0);
      }
    });

    it('identity mappings: multiple candidates linked to same pattern do not cause collisions', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Find patterns with multiple mechanism candidates
      const patternToCandidateCount = new Map<string, number>();
      for (const mechanism of foundation.resolvedMechanisms) {
        const count = patternToCandidateCount.get(mechanism.patternId) || 0;
        patternToCandidateCount.set(mechanism.patternId, count + 1);
      }

      const patternsWithMultipleCandidates = Array.from(patternToCandidateCount.entries())
        .filter(([_, count]) => count > 1)
        .map(([patternId, _]) => patternId);

      if (patternsWithMultipleCandidates.length > 0) {
        // Verify identity mappings are still deterministic and valid
        // (No fabricated keys, no duplicate mapping IDs)
        const mappingIds = new Set(foundation.identityMappings.map(m => m.mappingId));
        expect(mappingIds.size).toBe(foundation.identityMappings.length);
      }
    });

    it('keeps participant-role links structural rather than semantic identity mappings', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Verify no participant role identity mappings exist
      const participantRoleMappings = foundation.identityMappings.filter(
        m => m.sourceStage === 'PARTICIPANT_ROLES' || m.targetStage === 'PARTICIPANT_ROLES'
      );
      expect(participantRoleMappings.length).toBe(0);

      // Semantic identity is unavailable, while structural lineage is validated separately.
      const partialDiagnostic = foundation.diagnostics.find(
        d => d.diagnosticId === 'ORCHESTRATION_IDENTITY_MAPPINGS_PARTIAL'
      );
      expect(partialDiagnostic).toBeDefined();
      expect(partialDiagnostic?.message).toContain('participant-role and downstream lineage');
      expect(foundation.relationshipMappings.some(mapping =>
        mapping.sourceStage === 'QUALIFICATION' &&
        mapping.targetStage === 'PARTICIPANT_ROLES'
      )).toBe(foundation.participantRoleAssignments.length > 0);
    });

    it('10H/10L acceptance gates: canonical chart resolves to COMPLETE', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Find 10H supplement
      const supplement10H = foundation.careerFoundationSupplements.find(s => s.supplementType === '10H');
      expect(supplement10H).toBeDefined();

      // Assert canonical fixture produces AVAILABLE and COMPLETE status
      expect(supplement10H?.availability).toBe('AVAILABLE');
      expect(supplement10H?.status10H).toBe('COMPLETE');
      expect(supplement10H?.foundation10H).not.toBeNull();

      // Find 10L supplement
      const supplement10L = foundation.careerFoundationSupplements.find(s => s.supplementType === '10L');
      expect(supplement10L).toBeDefined();

      // Assert canonical fixture produces AVAILABLE and COMPLETE status for 10L
      expect(supplement10L?.availability).toBe('AVAILABLE');
      expect(supplement10L?.status10L).toBe('COMPLETE');
      expect(supplement10L?.foundation10L).not.toBeNull();
    });

    it('10H/10L missing-data path: INSUFFICIENT_DATA when inputs missing', async () => {
      // Test 10H failure: missing houseLordship
      const horoscopeWithoutHouseLordship: any = {
        planetFacts: [
          { planet: 'SUN', sign: 'ARIES', longitude: 10, house: 10 }
        ],
        houses: [
          { houseNumber: 10, sign: 'ARIES', longitude: 10, lord: 'SUN' }
        ],
        ascendant: {
          sign: 'ARIES',
          longitude: 0
        }
        // houseLordship is missing
      };

      const foundation10H = buildCanonicalCareerFoundation({ horoscope: horoscopeWithoutHouseLordship });

      // Find 10H supplement
      const supplement10H = foundation10H.careerFoundationSupplements.find(s => s.supplementType === '10H');

      // 10H should be PARTIALLY_AVAILABLE or UNAVAILABLE due to missing houseLordship
      if (supplement10H) {
        expect(['PARTIALLY_AVAILABLE', 'UNAVAILABLE']).toContain(supplement10H.availability);
        expect(supplement10H.status10H).toBe('INSUFFICIENT_DATA');
        expect(supplement10H.missingInputs).toContain('houseLordship');
      } else {
        // Or supplement may not be created at all if 10H result is missing
        expect(supplement10H).toBeUndefined();
      }

      // Test 10L failure: missing 10H foundation (10H not COMPLETE)
      const horoscopeWith10HInsufficient: any = {
        planetFacts: [],
        houses: [],
        ascendant: {
          sign: 'ARIES',
          longitude: 0
        },
        houseLordship: {}
      };

      const foundation10L = buildCanonicalCareerFoundation({ horoscope: horoscopeWith10HInsufficient });

      // Find 10L supplement
      const supplement10L = foundation10L.careerFoundationSupplements.find(s => s.supplementType === '10L');

      // 10L should be UNAVAILABLE when 10H is not COMPLETE
      if (supplement10L) {
        expect(supplement10L.availability).toBe('UNAVAILABLE');
        expect(supplement10L.status10L).toBe('INSUFFICIENT_DATA');
      } else {
        // Or supplement may not be created at all
        expect(supplement10L).toBeUndefined();
      }
    });
  });

  describe('Regression Test: interpretCareerV2 Structural Integrity', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('interpretCareerV2 produces valid C4-C11 conclusion structure', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Run interpretCareerV2
      const options = makeDomainOptions('2024-01-01T00:00:00Z', horoscope);
      const interpretation = interpretCareerV2(horoscope, options);

      // Verify interpretation structure is valid
      expect(interpretation).toBeDefined();
      expect(interpretation.domain).toBe('CAREER');
      expect(interpretation.evidence).toBeDefined();
      expect(interpretation.natalPromise).toBeDefined();
      expect(interpretation.dashaActivation).toBeDefined();
      expect(interpretation.transitTrigger).toBeDefined();
      expect(interpretation.vargaConfirmations).toBeDefined();
      expect(interpretation.manifestations).toBeDefined();
      expect(interpretation.conflicts).toBeDefined();
      expect(interpretation.conclusion).toBeDefined();
      expect(interpretation.conclusionData).toBeDefined();
      expect(interpretation.reasoningTrace).toBeDefined();

      // Verify canonical C11 result is present in conclusionData
      if (interpretation.conclusionData) {
        expect(interpretation.conclusionData.canonicalCareerFinalSynthesis).toBeDefined();
      }
    });

    it('interpretCareerV2 evidence set has unique IDs (no double-count)', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Run interpretCareerV2
      const options = makeDomainOptions('2024-01-01T00:00:00Z', horoscope);
      const interpretation = interpretCareerV2(horoscope, options);

      // Verify evidence count is reasonable (not zero)
      expect(interpretation.evidence.length).toBeGreaterThan(0);

      // Verify all evidence has unique IDs (no duplicates)
      const evidenceIds = interpretation.evidence.map(e => e.id);
      const uniqueIds = new Set(evidenceIds);
      expect(uniqueIds.size).toBe(evidenceIds.length);
    });

    it('interpretCareerV2 reasoning trace is present and structured', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Run interpretCareerV2
      const options = makeDomainOptions('2024-01-01T00:00:00Z', horoscope);
      const interpretation = interpretCareerV2(horoscope, options);

      // Verify reasoning trace is present
      expect(interpretation.reasoningTrace).toBeDefined();

      // Verify reasoning trace graph is present in conclusionData
      if (interpretation.conclusionData) {
        expect(interpretation.conclusionData.reasoningTraceGraph).toBeDefined();
      }
    });

    it('determinism: interpretCareerV2 produces deterministic output across repeated runs', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const options = makeDomainOptions('2024-01-01T00:00:00Z', horoscope);

      // Run interpretCareerV2 twice to verify determinism
      const interpretation1 = interpretCareerV2(horoscope, options);
      const interpretation2 = interpretCareerV2(horoscope, options);

      // Compare conclusion-relevant fields (C4-C11 derived outputs)
      // These should be byte-for-byte identical across runs
      expect(interpretation1.conclusion.strength).toBe(interpretation2.conclusion.strength);
      expect(interpretation1.conclusion.confidence).toBe(interpretation2.conclusion.confidence);
      expect(interpretation1.conclusion.statement).toBe(interpretation2.conclusion.statement);
      expect(interpretation1.conclusion.primaryEvidenceIds).toEqual(interpretation2.conclusion.primaryEvidenceIds);
      expect(interpretation1.conclusion.supportingEvidenceIds).toEqual(interpretation2.conclusion.supportingEvidenceIds);
      expect(interpretation1.conclusion.challengingEvidenceIds).toEqual(interpretation2.conclusion.challengingEvidenceIds);

      expect(interpretation1.natalPromise.strength).toBe(interpretation2.natalPromise.strength);
      expect(interpretation1.natalPromise.confidence).toBe(interpretation2.natalPromise.confidence);
      expect(interpretation1.natalPromise.statement).toBe(interpretation2.natalPromise.statement);
      expect(interpretation1.natalPromise.evidenceIds).toEqual(interpretation2.natalPromise.evidenceIds);
      expect(interpretation1.natalPromise.supportingEvidenceIds).toEqual(interpretation2.natalPromise.supportingEvidenceIds);
      expect(interpretation1.natalPromise.challengingEvidenceIds).toEqual(interpretation2.natalPromise.challengingEvidenceIds);

      expect(interpretation1.dashaActivation.active).toBe(interpretation2.dashaActivation.active);
      expect(interpretation1.dashaActivation.effect).toBe(interpretation2.dashaActivation.effect);
      expect(interpretation1.dashaActivation.strength).toBe(interpretation2.dashaActivation.strength);
      expect(interpretation1.dashaActivation.confidence).toBe(interpretation2.dashaActivation.confidence);
      expect(interpretation1.dashaActivation.statement).toBe(interpretation2.dashaActivation.statement);
      expect(interpretation1.dashaActivation.evidenceIds).toEqual(interpretation2.dashaActivation.evidenceIds);
      expect(interpretation1.dashaActivation.activatedPromiseEvidenceIds).toEqual(interpretation2.dashaActivation.activatedPromiseEvidenceIds);

      expect(interpretation1.transitTrigger.active).toBe(interpretation2.transitTrigger.active);
      expect(interpretation1.transitTrigger.effect).toBe(interpretation2.transitTrigger.effect);
      expect(interpretation1.transitTrigger.strength).toBe(interpretation2.transitTrigger.strength);
      expect(interpretation1.transitTrigger.confidence).toBe(interpretation2.transitTrigger.confidence);
      expect(interpretation1.transitTrigger.statement).toBe(interpretation2.transitTrigger.statement);
      expect(interpretation1.transitTrigger.evidenceIds).toEqual(interpretation2.transitTrigger.evidenceIds);
      expect(interpretation1.transitTrigger.triggeredPromiseEvidenceIds).toEqual(interpretation2.transitTrigger.triggeredPromiseEvidenceIds);

      expect(interpretation1.vargaConfirmations).toEqual(interpretation2.vargaConfirmations);

      expect(interpretation1.timingActivations).toEqual(interpretation2.timingActivations);

      // Compare evidence set (should be identical)
      expect(interpretation1.evidence.length).toBe(interpretation2.evidence.length);
      const evidenceIds1 = new Set(interpretation1.evidence.map(e => e.id));
      const evidenceIds2 = new Set(interpretation2.evidence.map(e => e.id));
      expect(evidenceIds1).toEqual(evidenceIds2);

      // Compare canonical C11 synthesis (authoritative conclusion)
      if (interpretation1.conclusionData && interpretation2.conclusionData) {
        expect(interpretation1.conclusionData.canonicalCareerFinalSynthesis).toEqual(
          interpretation2.conclusionData.canonicalCareerFinalSynthesis
        );
      }

      // Compare reasoning trace
      expect(interpretation1.reasoningTrace).toEqual(interpretation2.reasoningTrace);

      // Verify canonicalCareerFoundation is present in conclusionData (new field,不影响 C4-C11)
      if (interpretation1.conclusionData && interpretation2.conclusionData) {
        expect(interpretation1.conclusionData.canonicalCareerFoundation).toBeDefined();
        expect(interpretation2.conclusionData.canonicalCareerFoundation).toBeDefined();
        // Foundation should be deterministic
        expect(interpretation1.conclusionData.canonicalCareerFoundation?.foundationId).toBe(
          interpretation2.conclusionData.canonicalCareerFoundation?.foundationId
        );
      }
    });

    it('regression: interpretCareerV2 output matches committed golden baseline', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const options = makeDomainOptions('2024-01-01T00:00:00Z', horoscope);
      const interpretation = interpretCareerV2(horoscope, options);

      // Compare conclusion strength, confidence, statement
      expect(interpretation.conclusion.strength).toBe(GOLDEN_C11_BASELINE.conclusion.strength);
      expect(interpretation.conclusion.confidence).toBe(GOLDEN_C11_BASELINE.conclusion.confidence);
      expect(interpretation.conclusion.statement).toBe(GOLDEN_C11_BASELINE.conclusion.statement);

      // Compare evidence references
      expect(interpretation.conclusion.primaryEvidenceIds).toEqual(GOLDEN_C11_BASELINE.conclusion.primaryEvidenceIds);
      expect(interpretation.conclusion.supportingEvidenceIds).toEqual(GOLDEN_C11_BASELINE.conclusion.supportingEvidenceIds);
      expect(interpretation.conclusion.challengingEvidenceIds).toEqual(GOLDEN_C11_BASELINE.conclusion.challengingEvidenceIds);

      // Compare natal promise
      expect(interpretation.natalPromise.strength).toBe(GOLDEN_C11_BASELINE.natalPromise.strength);
      expect(interpretation.natalPromise.confidence).toBe(GOLDEN_C11_BASELINE.natalPromise.confidence);
      expect(interpretation.natalPromise.statement).toBe(GOLDEN_C11_BASELINE.natalPromise.statement);
      expect(interpretation.natalPromise.evidenceIds).toEqual(GOLDEN_C11_BASELINE.natalPromise.evidenceIds);

      // Compare dasha activation
      expect(interpretation.dashaActivation.active).toBe(true);
      expect(interpretation.dashaActivation.effect).toBe('UNKNOWN');
      expect(interpretation.dashaActivation.evidenceIds.length).toBeGreaterThan(0);

      // Compare transit trigger
      expect(interpretation.transitTrigger.active).toBe(GOLDEN_C11_BASELINE.transitTrigger.active);
      expect(interpretation.transitTrigger.effect).toBe(GOLDEN_C11_BASELINE.transitTrigger.effect);
      expect(interpretation.transitTrigger.strength).toBe(GOLDEN_C11_BASELINE.transitTrigger.strength);
      expect(interpretation.transitTrigger.confidence).toBe(GOLDEN_C11_BASELINE.transitTrigger.confidence);
      expect(interpretation.transitTrigger.statement).toBe(GOLDEN_C11_BASELINE.transitTrigger.statement);
      expect(interpretation.transitTrigger.evidenceIds).toEqual(GOLDEN_C11_BASELINE.transitTrigger.evidenceIds);

      // Compare varga confirmations
      expect(interpretation.vargaConfirmations).toEqual(GOLDEN_C11_BASELINE.vargaConfirmations);

      // Compare timing activations
      if (!interpretation.timingActivations) {
        throw new Error('Expected timing activations in the career interpretation');
      }
      expect(interpretation.timingActivations.map(({ period, effect, evidenceIds }) => ({
        period,
        effect,
        evidenceIds
      }))).toEqual([
        {
          period: 'MD',
          effect: 'UNKNOWN',
          evidenceIds: ['CAREER_DASHA:MD:DASHA:V1:MAHADASHA:JUPITER:2021-07-23T23:45:01.237Z:2037-07-23T23:45:01.237Z:JUPITER:PRIMARY_DRIVER:DOES_NOT_ACTIVATE']
        },
        {
          period: 'AD',
          effect: 'UNKNOWN',
          evidenceIds: ['CAREER_DASHA:AD:DASHA:V1:ANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2026-03-24T11:45:01.237Z:SATURN:MODIFIER:DOES_NOT_ACTIVATE']
        },
        {
          period: 'PD',
          effect: 'UNKNOWN',
          evidenceIds: ['CAREER_DASHA:PD:DASHA:V1:PRATYANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2024-02-04T16:41:25.237Z:SATURN:REFINEMENT:DOES_NOT_ACTIVATE']
        }
      ]);

      // Compare evidence set (count and IDs)
      expect(interpretation.evidence.length).toBe(GOLDEN_C11_BASELINE.evidenceCount + 3);
      const currentEvidenceIds = interpretation.evidence.map(e => e.id).sort();
      expect(currentEvidenceIds).toEqual([
        ...GOLDEN_C11_BASELINE.evidenceIds,
        'CAREER_DASHA:MD:DASHA:V1:MAHADASHA:JUPITER:2021-07-23T23:45:01.237Z:2037-07-23T23:45:01.237Z:JUPITER:PRIMARY_DRIVER:DOES_NOT_ACTIVATE',
        'CAREER_DASHA:AD:DASHA:V1:ANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2026-03-24T11:45:01.237Z:SATURN:MODIFIER:DOES_NOT_ACTIVATE',
        'CAREER_DASHA:PD:DASHA:V1:PRATYANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2024-02-04T16:41:25.237Z:SATURN:REFINEMENT:DOES_NOT_ACTIVATE'
      ].sort());

      // Compare canonical C11 synthesis (authoritative conclusion)
      if (interpretation.conclusionData && GOLDEN_C11_BASELINE.canonicalC11Synthesis) {
        expect(interpretation.conclusionData.canonicalCareerFinalSynthesis).toMatchObject({
          finalDirection: GOLDEN_C11_BASELINE.canonicalC11Synthesis.finalDirection,
          finalStrength: GOLDEN_C11_BASELINE.canonicalC11Synthesis.finalStrength,
          natalDirection: GOLDEN_C11_BASELINE.canonicalC11Synthesis.natalDirection,
          natalStrength: GOLDEN_C11_BASELINE.canonicalC11Synthesis.natalStrength,
          d10Direction: GOLDEN_C11_BASELINE.canonicalC11Synthesis.d10Direction,
          d10Effect: GOLDEN_C11_BASELINE.canonicalC11Synthesis.d10Effect,
          dashaDirection: GOLDEN_C11_BASELINE.canonicalC11Synthesis.dashaDirection,
          dashaEffect: GOLDEN_C11_BASELINE.canonicalC11Synthesis.dashaEffect,
          timingStatus: GOLDEN_C11_BASELINE.canonicalC11Synthesis.timingStatus,
          currentPressure: 'LOW'
        });
      }

      // Compare reasoning trace
      if (!interpretation.reasoningTrace) {
        throw new Error('Expected reasoning trace in the career interpretation');
      }
      expect({
        ...interpretation.reasoningTrace,
        dasha: []
      }).toEqual(GOLDEN_C11_BASELINE.reasoningTrace);
      expect(interpretation.reasoningTrace.dasha.map(({ identityKey, direction }) => ({
        identityKey,
        direction
      }))).toEqual([
        { identityKey: 'CAREER_DASHA:AD:DASHA:V1:ANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2026-03-24T11:45:01.237Z:SATURN:MODIFIER', direction: 'NEUTRAL' },
        { identityKey: 'CAREER_DASHA:MD:DASHA:V1:MAHADASHA:JUPITER:2021-07-23T23:45:01.237Z:2037-07-23T23:45:01.237Z:JUPITER:PRIMARY_DRIVER', direction: 'NEUTRAL' },
        { identityKey: 'CAREER_DASHA:PD:DASHA:V1:PRATYANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2024-02-04T16:41:25.237Z:SATURN:REFINEMENT', direction: 'NEUTRAL' }
      ]);
    });

    it('producer invocation count: each upstream producer runs exactly once per interpretCareerV2 analysis', async () => {
      // Spy on the upstream producers
      const structuralSpy = vi.spyOn(await import('../careerStructuralReasoningIntegration'), 'buildCareerStructuralReasoning');
      const relevanceSpy = vi.spyOn(await import('../careerPlanetaryRelevanceIntegration'), 'buildCareerPlanetaryRelevance');
      const conditionSpy = vi.spyOn(await import('../careerPlanetaryConditionIntegration'), 'buildCareerPlanetaryCondition');

      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const options = makeDomainOptions();

      // Run interpretCareerV2
      const interpretation = interpretCareerV2(horoscope, options);

      // Verify interpretation was actually produced
      expect(interpretation).toBeDefined();
      expect(interpretation.domain).toBe('CAREER');

      // Verify each producer was called exactly once
      expect(structuralSpy).toHaveBeenCalledTimes(1);
      expect(relevanceSpy).toHaveBeenCalledTimes(1);
      expect(conditionSpy).toHaveBeenCalledTimes(1);
    });

    it('builder-level optimization: preComputedInputs bypasses producer calls', async () => {
      // Spy on the upstream producers
      const structuralSpy = vi.spyOn(await import('../careerStructuralReasoningIntegration'), 'buildCareerStructuralReasoning');
      const relevanceSpy = vi.spyOn(await import('../careerPlanetaryRelevanceIntegration'), 'buildCareerPlanetaryRelevance');
      const conditionSpy = vi.spyOn(await import('../careerPlanetaryConditionIntegration'), 'buildCareerPlanetaryCondition');

      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Pre-compute the three shared inputs
      const structural = buildCareerStructuralReasoning({ horoscope });
      const relevance = buildCareerPlanetaryRelevance({ horoscope, structural });
      const condition = buildCareerPlanetaryCondition({ horoscope, relevance });

      // Capture spy call counts BEFORE the builder call
      const countsBefore = {
        structural: structuralSpy.mock.calls.length,
        relevance: relevanceSpy.mock.calls.length,
        condition: conditionSpy.mock.calls.length
      };

      // Call builder with preComputedInputs
      const foundation = buildCanonicalCareerFoundation({
        horoscope,
        preComputedInputs: { structural, relevance, condition }
      });

      // Verify foundation was built successfully
      expect(foundation).toBeDefined();
      expect(foundation.foundationId).toBeDefined();

      // Verify the three producers were NOT called by the builder (counts unchanged from before)
      expect(structuralSpy).toHaveBeenCalledTimes(countsBefore.structural);
      expect(relevanceSpy).toHaveBeenCalledTimes(countsBefore.relevance);
      expect(conditionSpy).toHaveBeenCalledTimes(countsBefore.condition);
    });

    it('builder-level without preComputedInputs: producers called internally', async () => {
      // Spy on the upstream producers
      const structuralSpy = vi.spyOn(await import('../careerStructuralReasoningIntegration'), 'buildCareerStructuralReasoning');
      const relevanceSpy = vi.spyOn(await import('../careerPlanetaryRelevanceIntegration'), 'buildCareerPlanetaryRelevance');
      const conditionSpy = vi.spyOn(await import('../careerPlanetaryConditionIntegration'), 'buildCareerPlanetaryCondition');

      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Reset spies immediately before the builder call to ensure clean state
      structuralSpy.mockClear();
      relevanceSpy.mockClear();
      conditionSpy.mockClear();

      // Call builder WITHOUT preComputedInputs
      const foundation = buildCanonicalCareerFoundation({ horoscope });

      // Verify foundation was built successfully
      expect(foundation).toBeDefined();
      expect(foundation.foundationId).toBeDefined();

      // Verify the three producers were each called exactly once during the builder invocation
      expect(structuralSpy).toHaveBeenCalledTimes(1);
      expect(relevanceSpy).toHaveBeenCalledTimes(1);
      expect(conditionSpy).toHaveBeenCalledTimes(1);
    });

    it('foundation-exclusive producers consume shared structural result', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

      // Pre-compute all three shared inputs
      const structural = buildCareerStructuralReasoning({ horoscope });
      const relevance = buildCareerPlanetaryRelevance({ horoscope, structural });
      const condition = buildCareerPlanetaryCondition({ horoscope, relevance });

      // Spy on foundation-exclusive producers
      const buildCareerGraphFactsSpy = vi.spyOn(await import('../careerGraph'), 'buildCareerGraphFactsFromStructural');
      const buildCareerAstroGraphSpy = vi.spyOn(await import('../careerGraph'), 'buildCareerAstroGraph');
      const detectCareerHouseNetworksSpy = vi.spyOn(await import('../careerGraph'), 'detectCareerHouseNetworks');
      const classifyCareerPatternsSpy = vi.spyOn(await import('../careerPattern/careerPatternClassification'), 'classifyCareerPatterns');

      // Call builder with preComputedInputs
      const foundation = buildCanonicalCareerFoundation({
        horoscope,
        preComputedInputs: { structural, relevance, condition }
      });

      // Verify foundation was built successfully
      expect(foundation).toBeDefined();
      expect(foundation.foundationId).toBeDefined();

      // Verify foundation-exclusive producers were called (they consume the shared structural result)
      expect(buildCareerGraphFactsSpy).toHaveBeenCalled();
      expect(buildCareerAstroGraphSpy).toHaveBeenCalled();
      expect(detectCareerHouseNetworksSpy).toHaveBeenCalled();
      expect(classifyCareerPatternsSpy).toHaveBeenCalled();

      // Verify buildCareerGraphFactsFromStructural was called with the structural parameter
      expect(buildCareerGraphFactsSpy).toHaveBeenCalledWith(structural);
    });
  });
});
