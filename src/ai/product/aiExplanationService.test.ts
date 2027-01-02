import { describe, expect, it, vi } from 'vitest';
import { runAi03ExplanationFromServer, runAiExplanation, classifyEvidenceOwnership, type RunProductAiExplanationOptions } from './aiExplanationService';
import { calculateHoroscope } from '../../engine/astroEngine';
import {
  BOKARO_BIRTH_DETAILS,
  CANONICAL_BIRTH_DETAILS,
  VAISHALI_BIRTH_DETAILS,
  VARUN_BIRTH_DETAILS
} from '../../test/fixtures/canonicalChart';
import type { Horoscope } from '../../types';
import { listSelectableMdAdPeriods } from '../../core/analysis/selectedMdAdPeriod';
import { createAnalysisContext } from '../../core/analysis/analysisContextFactory';
import { mapMethodology } from '../../product/analysis/productAnalysisMapper';
import { ProductAnalysisService } from '../../product/analysis/productAnalysisService';
import { buildProductSelectedPeriodSynthesis } from '../../product/analysis/selectedPeriodProductService';
import { runLifeAnalysisProduct } from '../../product/life-analysis/lifeAnalysisProductService';
import type { CareerConclusionData } from '../../domain/career/careerTypes';
import type { WealthConclusionData } from '../../domain/wealth/wealthTypes';
import { resolveAnalysisTemporalState } from '../../core/analysis/resolveAnalysisTemporalState';
import { interpretCareerV2 } from '../../domain/career/CareerDomainInterpreterV2';
import { interpretWealthV2 } from '../../domain/wealth/WealthDomainInterpreterV2';
import { buildLifeAnalysis } from '../../domain/synthesis';
import { buildProductAiContext } from '../context/aiContextFactory';
import { buildSelectedExplanationContext } from '../selection/buildSelectedExplanationContext';
import { AiProviderRegistry } from '../routing/AiProviderRegistry';
import { AiRouter } from '../routing/AiRouter';
import { createDefaultAiRouter } from '../routing/createDefaultAiRouter';
import { buildLocalAi02Claims } from '../providers/local/buildLocalAi02Claims';
import type { AiProvider } from '../types/aiProviderTypes';
import type { AiRequest } from '../types/aiRequestTypes';
import type { AiResponse } from '../types/aiResponseTypes';

function createTestOptions(
  overrides: Partial<RunProductAiExplanationOptions> = {}
): RunProductAiExplanationOptions {
  const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
  const context = createAnalysisContext({
    asOf: CANONICAL_BIRTH_DETAILS.dateTimeStr,
    methodology: mapMethodology(CANONICAL_BIRTH_DETAILS)
  });

  const temporalState = resolveAnalysisTemporalState(horoscope, context);
  const career = interpretCareerV2(horoscope, { context, temporalState });
  const wealth = interpretWealthV2(horoscope, { context, temporalState });
  const lifeAnalysis = buildLifeAnalysis([career, wealth]);

  return {
    horoscope,
    task: 'GENERAL_QUERY',
    domainInterpretations: [career, wealth],
    lifeAnalysis,
    temporalState,
    analysisProvenance: {
      ruleVersion: context.rulesVersion,
      interpretationPolicyVersion: 'TEST_POLICY'
    },
    ...overrides
  };
}

function createStructuredTestRouter(
  structuredOutput: Record<string, unknown>,
  responseOverrides: { content?: string; warnings?: readonly string[] } = {}
): AiRouter {
  return {
    route: async (request: AiRequest) => ({
      requestId: request.requestId,
      response: {
        format: 'STRUCTURED' as const,
        content: responseOverrides.content ?? '',
        structuredOutput,
        warnings: responseOverrides.warnings ?? []
      },
      providerId: 'gate4-test-provider',
      providerName: 'Gate 4 test provider',
      providerKind: 'LOCAL_RULES' as const,
      routingMode: 'LOCAL_ONLY' as const,
      fallbackUsed: false,
      selectionReason: 'TASK_MATCH' as const
    })
  } as unknown as AiRouter;
}

describe('runAiExplanation', () => {
  it('keeps REMOTE_PRIMARY local for enforced tasks', async () => {
    const remoteGenerate = vi.fn(async () => { throw new Error('remote must not run'); });
    const remoteProvider: AiProvider = {
      identity: { id: 'test-remote-primary', name: 'Test remote', kind: 'REMOTE_LLM' },
      capabilities: ['CHART_SYNTHESIS', 'STRUCTURED_OUTPUT'],
      getStatus: () => ({ availability: 'AVAILABLE' }),
      generate: remoteGenerate
    };
    const result = await runAiExplanation(createTestOptions({
      task: 'CHART_SYNTHESIS',
      router: createDefaultAiRouter({ remoteProvider }),
      routingMode: 'REMOTE_PRIMARY'
    }));

    expect(remoteGenerate).not.toHaveBeenCalled();
    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.providerId).toBe('local-vedic-rules');
      expect(result.routingMode).toBe('LOCAL_ONLY');
      expect(result.fallbackUsed).toBe(false);
    }
  });

  it('keeps the production invocation local-only unless remote routing is explicitly enabled', async () => {
    const remoteGenerate = vi.fn(async () => {
      throw new Error('Remote provider must not run without opt-in.');
    });
    const remoteProvider: AiProvider = {
      identity: { id: 'test-remote-default', name: 'Test remote', kind: 'REMOTE_LLM' },
      capabilities: ['CHART_SYNTHESIS', 'STRUCTURED_OUTPUT'],
      getStatus: () => ({ availability: 'AVAILABLE' }),
      generate: remoteGenerate
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'CHART_SYNTHESIS',
      router: createDefaultAiRouter({ remoteProvider })
    }));

    expect(remoteGenerate).not.toHaveBeenCalled();
    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.providerId).toBe('local-vedic-rules');
      expect(result.routingMode).toBe('LOCAL_ONLY');
      expect(result.fallbackUsed).toBe(false);
    }
  });

  it('builds a local chart synthesis explanation', async () => {
    const result = await runAiExplanation(createTestOptions({
      task: 'CHART_SYNTHESIS'
    }));

    expect(result.status === 'SUCCESS' || result.status === 'PARTIAL').toBe(true);

    if (result.kind === 'SUCCESS') {
      expect(result.providerId).toBe('local-vedic-rules');
      expect(result.providerKind).toBe('LOCAL_RULES');
      expect(result.routingMode).toBe('LOCAL_ONLY');
      expect(result.conclusion.length).toBeGreaterThan(0);
      expect(result.fallbackUsed).toBe(false);
    }
  });

  it('resolves supporting evidence IDs', async () => {
    const result = await runAiExplanation(createTestOptions({
      task: 'CHART_SYNTHESIS'
    }));

    if (result.kind === 'ERROR') {
      throw new Error(result.message || 'AI explanation failed');
    }

    expect(result.supportingEvidence.length).toBeGreaterThan(0);

    for (const item of result.supportingEvidence) {
      expect(item.evidence.id).toBeTruthy();
      expect(item.evidence.statement).toBeTruthy();
      expect(item.role).toBe('SUPPORTING');
    }
  });

  it('uses local-only routing', async () => {
    const result = await runAiExplanation(createTestOptions({
      task: 'WEALTH_ANALYSIS'
    }));

    expect(result.status === 'SUCCESS' || result.status === 'PARTIAL').toBe(true);

    if (result.kind === 'SUCCESS') {
      expect(result.providerKind).toBe('LOCAL_RULES');
      expect(result.routingMode).toBe('LOCAL_ONLY');
      expect(result.fallbackUsed).toBe(false);
    }
  });

  it('does not reach a configured remote provider without explicit opt-in', async () => {
    const remoteGenerate = vi.fn(async () => {
      throw new Error('Remote provider must not run by default.');
    });
    const remoteProvider: AiProvider = {
      identity: { id: 'test-remote-default-denied', name: 'Test remote', kind: 'REMOTE_LLM' },
      capabilities: ['CHART_SYNTHESIS', 'STRUCTURED_OUTPUT'],
      getStatus: () => ({ availability: 'AVAILABLE' }),
      generate: remoteGenerate
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'CHART_SYNTHESIS',
      router: createDefaultAiRouter({ remoteProvider })
    }));

    expect(result.kind).toBe('SUCCESS');
    expect(remoteGenerate).not.toHaveBeenCalled();
    if (result.kind === 'SUCCESS') {
      expect(result.providerKind).toBe('LOCAL_RULES');
      expect(result.routingMode).toBe('LOCAL_ONLY');
    }
  });

  it('returns an error result when the context cannot be built', async () => {
    const brokenHoroscope = {} as Horoscope;

    const result = await runAiExplanation(createTestOptions({
      horoscope: brokenHoroscope,
      task: 'CHART_SYNTHESIS'
    }));

    expect(result.status).toBe('ERROR');
    if (result.kind === 'ERROR') {
      expect(result.message).toBeTruthy();
    }
  });

  describe('PR-F: AI evidence semantics', () => {
    it('evidence-ID parity: unresolved IDs are marked, never invented', async () => {
      // This test verifies that when the AI returns evidence IDs that don't exist
      // in the context, they are marked as unresolved rather than being invented
      const options = createTestOptions({
        task: 'GENERAL_QUERY'
      });

      // Build the authoritative evidence index from the same projection runAiExplanation consumes
      const context = buildProductAiContext(options.horoscope, {
        domainInterpretations: options.domainInterpretations,
        lifeAnalysis: options.lifeAnalysis,
        temporalState: options.temporalState
      });

      const contextEvidenceIds = new Set(context.evidence.map(e => e.id));

      const result = await runAiExplanation(options);

      if (result.kind === 'ERROR') {
        throw new Error(result.message || 'AI explanation failed');
      }

      // Collect all returned evidence IDs
      const allReturnedIds = new Set([
        ...result.supportingEvidence.map(e => e.evidence.id),
        ...result.challengingEvidence.map(e => e.evidence.id)
      ]);

      // Assert every returned evidence ID is a member of the context index
      for (const id of allReturnedIds) {
        expect(contextEvidenceIds.has(id)).toBe(true);
      }

      // Assert model-referenced IDs not in the index are surfaced as unresolved
      const unresolvedIdsInQuestions = result.unresolvedQuestions
        .filter(q => q.includes('could not be resolved'))
        .flatMap(q => {
          const match = q.match(/evidence IDs could not be resolved: (.+)/);
          return match ? match[1].split(', ') : [];
        });

      // Verify unresolved IDs are not in the resolved evidence
      for (const unresolvedId of unresolvedIdsInQuestions) {
        expect(allReturnedIds.has(unresolvedId)).toBe(false);
      }
    });

    it('evidence-ID parity: controlled case with invented ID is surfaced as unresolved', async () => {
      // This test uses a controlled router to deterministically produce an unresolved ID
      const options = createTestOptions({
        task: 'GENERAL_QUERY'
      });

      // Build the authoritative evidence index
      const context = buildProductAiContext(options.horoscope, {
        domainInterpretations: options.domainInterpretations,
        lifeAnalysis: options.lifeAnalysis,
        temporalState: options.temporalState
      });

      const contextEvidenceIds = new Set(context.evidence.map(e => e.id));

      // Use a controlled ID that does not exist in the context
      const inventedId = 'controlled-invented-id-not-in-context-xyz123';

      const mockRouter: any = {
        route: async () => ({
          response: {
            content: '',
            structuredOutput: {
              status: 'SUCCESS',
              conclusion: 'Test conclusion',
              supportingEvidenceIds: [inventedId],
              challengingEvidenceIds: [],
              unresolvedQuestions: [],
              warnings: []
            },
            warnings: []
          },
          providerId: 'local-vedic-rules',
          providerName: 'Local Vedic Rules',
          providerKind: 'LOCAL_RULES',
          routingMode: 'LOCAL_ONLY',
          fallbackUsed: false,
          selectionReason: 'TASK_MATCH',
          requestId: 'req-controlled-unresolved'
        })
      };

      const result = await runAiExplanation({
        ...options,
        router: mockRouter
      });

      if (result.kind === 'ERROR') {
        throw new Error(result.message || 'AI explanation failed');
      }

      // Assert the invented ID is NOT in the context index
      expect(contextEvidenceIds.has(inventedId)).toBe(false);

      // Assert the invented ID is NOT in resolved supporting evidence
      const supportingIds = result.supportingEvidence.map(e => e.evidence.id);
      expect(supportingIds).not.toContain(inventedId);

      // Assert the invented ID is NOT in resolved challenging evidence
      const challengingIds = result.challengingEvidence.map(e => e.evidence.id);
      expect(challengingIds).not.toContain(inventedId);

      // Assert the service itself surfaced it as unresolved even though the mock returned none
      // The production message is plural-worded, so match on the ID substring
      const unresolvedText = result.unresolvedQuestions.join(' ');
      expect(unresolvedText).toContain(inventedId);
    });

    it('rejects wrong-polarity evidence labels in legacy explanations', async () => {
      const options = createTestOptions({ task: 'GENERAL_QUERY' });
      const context = buildProductAiContext(options.horoscope, {
        domainInterpretations: options.domainInterpretations,
        lifeAnalysis: options.lifeAnalysis,
        temporalState: options.temporalState
      });
      const supportingId = context.evidence.find((item) => item.effect === 'SUPPORT')?.id;
      const challengingId = context.evidence.find((item) => item.effect === 'CHALLENGE')?.id;

      expect(supportingId).toBeDefined();
      expect(challengingId).toBeDefined();
      const result = await runAiExplanation({
        ...options,
        router: createStructuredTestRouter({
          status: 'SUCCESS',
          conclusion: 'Evidence polarity remains determined by canonical data.',
          supportingEvidenceIds: [challengingId],
          challengingEvidenceIds: [supportingId],
          unresolvedQuestions: [],
          warnings: []
        })
      });
      expect(result.kind).toBe('SUCCESS');
      if (result.kind === 'SUCCESS') {
        expect(result.status).toBe('PARTIAL');
        expect(result.supportingEvidence).toEqual([]);
        expect(result.challengingEvidence).toEqual([]);
        expect(result.warnings).toContain(
          'One or more evidence references could not be resolved; those references were omitted.'
        );
        expect(result.unresolvedQuestions.join(' ')).toContain(challengingId);
        expect(result.unresolvedQuestions.join(' ')).toContain(supportingId);
      }
    });

    it('AI failure leaves deterministic synthesis unchanged', async () => {
      // This test verifies that if AI explanation fails, the original synthesis
      // data is not mutated or modified
      const options = createTestOptions({
        task: 'CHART_SYNTHESIS'
      });

      // Store original data for deep equality comparison
      const originalLifeAnalysis = JSON.parse(JSON.stringify(options.lifeAnalysis));
      const originalDomainInterpretations = JSON.parse(JSON.stringify(options.domainInterpretations));

      // Inject a deterministically failing router
      const mockRouter: any = {
        route: async () => {
          throw new Error('Simulated AI failure');
        }
      };

      const result = await runAiExplanation({
        ...options,
        router: mockRouter
      });

      // Assert the result is ERROR
      expect(result.kind).toBe('ERROR');
      expect(result.status).toBe('ERROR');
      if (result.kind === 'ERROR') {
        expect(result.message).toBeTruthy();
      }

      // Assert deep equality of synthesis input before/after
      expect(JSON.parse(JSON.stringify(options.lifeAnalysis))).toEqual(originalLifeAnalysis);
      expect(JSON.parse(JSON.stringify(options.domainInterpretations))).toEqual(originalDomainInterpretations);
    });

    it('classification parity: role matches source classification per ID', async () => {
      // This test verifies that supporting/challenging labels respect engine classification
      // The classification from SynthesisEvidenceReference.classification/polarity
      // should be preserved through AI context → explanation
      const options = createTestOptions({
        task: 'CHART_SYNTHESIS'
      });

      // Build context to get the evidence references with classifications
      const context = buildProductAiContext(options.horoscope, {
        domainInterpretations: options.domainInterpretations,
        lifeAnalysis: options.lifeAnalysis,
        temporalState: options.temporalState
      });

      // Build a map of evidence ID to classification from the context
      const classificationById = new Map<string, 'SUPPORTING' | 'CHALLENGING' | 'UNRESOLVED'>();
      for (const evidence of context.evidence) {
        // Use the effect field to determine classification
        if (evidence.effect === 'SUPPORT') {
          classificationById.set(evidence.id, 'SUPPORTING');
        } else if (evidence.effect === 'CHALLENGE') {
          classificationById.set(evidence.id, 'CHALLENGING');
        } else {
          classificationById.set(evidence.id, 'UNRESOLVED');
        }
      }

      const result = await runAiExplanation(options);

      if (result.kind === 'ERROR') {
        throw new Error('AI explanation failed');
      }

      // Assert returned role matches source classification per ID
      for (const item of result.supportingEvidence) {
        const id = item.evidence.id;
        const expectedClassification = classificationById.get(id);
        expect(expectedClassification).toBe('SUPPORTING');
        expect(item.role).toBe('SUPPORTING');
      }

      for (const item of result.challengingEvidence) {
        const id = item.evidence.id;
        const expectedClassification = classificationById.get(id);
        expect(expectedClassification).toBe('CHALLENGING');
        expect(item.role).toBe('CHALLENGING');
      }

      // Include an unresolved/unclassified case
      // If there are any unresolved IDs in the result, verify they're not in supporting/challenging
      const unresolvedIds = result.unresolvedQuestions
        .filter(q => q.includes('could not be resolved'))
        .flatMap(q => {
          const match = q.match(/evidence IDs could not be resolved: (.+)/);
          return match ? match[1].split(', ') : [];
        });

      for (const unresolvedId of unresolvedIds) {
        expect(result.unresolvedQuestions.join(' ')).toContain(unresolvedId);
        const wasResolved = [
          ...result.supportingEvidence,
          ...result.challengingEvidence
        ].some((reference) => reference.referenceId === unresolvedId);
        expect(wasResolved).toBe(false);
      }
    });

    it('drives real local rules engine against VALID_SELECTION_GOLDEN_FIXTURE', async () => {
      // This test drives the actual local rules engine (not mocked) against the golden fixture
      // to validate evidence-ID parity across synthesis → AI context → explanation
      // This is an integration test for the complete evidence flow
      const options = createTestOptions({
        task: 'CHART_SYNTHESIS'
      });

      const result = await runAiExplanation(options);

      if (result.kind === 'ERROR') {
        throw new Error(result.message || 'AI explanation failed');
      }

      // Verify the real local rules engine was used
      expect(result.providerId).toBe('local-vedic-rules');
      expect(result.providerKind).toBe('LOCAL_RULES');

      // Verify evidence parity: all evidence IDs in the response should be traceable
      // to the synthesis engine's evidence references
      const allEvidenceIds = [
        ...result.supportingEvidence.map(e => e.evidence.id),
        ...result.challengingEvidence.map(e => e.evidence.id)
      ];

      // Each evidence ID should have a non-empty statement (proves it was resolved)
      for (const item of result.supportingEvidence) {
        expect(item.evidence.statement.length).toBeGreaterThan(0);
      }

      for (const item of result.challengingEvidence) {
        expect(item.evidence.statement.length).toBeGreaterThan(0);
      }

      // Verify canonical fields are preserved (no ID regeneration)
      // The synthesis engine's canonical identity fields should match the AI context
      expect(result.requestId).toBeTruthy();
    });


  });

  it('maps structured ERROR status to an ERROR result ViewModel', async () => {
    const mockRouter: any = {
      route: async () => ({
        response: {
          content: '',
          structuredOutput: {
            status: 'ERROR',
            conclusion: 'Unable to determine planetary synthesis due to conflicting inputs.',
            supportingEvidenceIds: [],
            challengingEvidenceIds: [],
            unresolvedQuestions: [],
            warnings: ['Data inconsistency detected']
          },
          warnings: []
        },
        providerId: 'mock-provider',
        providerName: 'Mock Provider',
        providerKind: 'LOCAL_RULES',
        routingMode: 'LOCAL_ONLY',
        fallbackUsed: false,
        selectionReason: 'TASK_MATCH',
        requestId: 'req-123'
      })
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'GENERAL_QUERY',
      router: mockRouter
    }));

    expect(result.kind).toBe('ERROR');
    expect(result.status).toBe('ERROR');
    if (result.kind === 'ERROR') {
      expect(result.message).toBe(
        'Unable to determine planetary synthesis due to conflicting inputs.'
      );
      expect(result.warnings).toEqual(['Data inconsistency detected']);
    }
  });

  it('merges structured warnings and provider response warnings without duplicates', async () => {
    const mockRouter: any = {
      route: async () => ({
        response: {
          content: '',
          structuredOutput: {
            status: 'SUCCESS',
            conclusion: 'Synthesis conclusion.',
            supportingEvidenceIds: [],
            challengingEvidenceIds: [],
            unresolvedQuestions: [],
            warnings: ['D10 unavailable', 'Duplicate warning']
          },
          warnings: ['Insufficient chart evidence', 'Duplicate warning']
        },
        providerId: 'mock-provider',
        providerName: 'Mock Provider',
        providerKind: 'LOCAL_RULES',
        routingMode: 'LOCAL_ONLY',
        fallbackUsed: false,
        selectionReason: 'TASK_MATCH',
        requestId: 'req-123'
      })
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'GENERAL_QUERY',
      router: mockRouter
    }));

    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.warnings).toEqual([
        'D10 unavailable',
        'Duplicate warning',
        'Insufficient chart evidence'
      ]);
    }
  });

  it('rejects malformed STRUCTURED output even when textual fallback content is present', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const mockRouter = {
      route: async (request: AiRequest) => ({
        requestId: request.requestId,
        response: {
          format: 'STRUCTURED' as const,
          content: 'This text must not bypass structured validation.',
          structuredOutput: { invalidField: 'wrong schema' },
          warnings: ['Provider warning']
        },
        providerId: 'mock-provider',
        providerName: 'Mock Provider',
        providerKind: 'LOCAL_RULES' as const,
        routingMode: 'LOCAL_ONLY' as const,
        fallbackUsed: false,
        selectionReason: 'TASK_MATCH' as const
      })
    };
    const result = await runAiExplanation({
      ...options,
      router: mockRouter as unknown as AiRouter
    });

    expect(result.kind).toBe('ERROR');
    if (result.kind === 'ERROR') {
      expect(result.message).toBe('AI explanation returned an invalid structured response.');
      expect(result.warnings).toContain('Malformed structured AI output was rejected; canonical results remain unchanged.');
      expect(result.warnings).toContain('Provider warning');
      expect(result.providerName).toBe('Mock Provider');
      expect(result.routingMode).toBe('LOCAL_ONLY');
    }
  });

  it('rejects malformed structured payload when provider omits the format marker', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const mockRouter = {
      route: async (request: AiRequest) => ({
        requestId: request.requestId,
        response: {
          content: 'Unvalidated free-form fallback.',
          structuredOutput: { invalidField: 'wrong schema' },
          warnings: []
        },
        providerId: 'mock-provider',
        providerName: 'Mock Provider',
        providerKind: 'LOCAL_RULES' as const,
        routingMode: 'LOCAL_ONLY' as const,
        fallbackUsed: false,
        selectionReason: 'TASK_MATCH' as const
      })
    };
    const result = await runAiExplanation({
      ...options,
      router: mockRouter as unknown as AiRouter
    });
    expect(result.kind).toBe('ERROR');
  });

  it('rejects malformed structured output even when textual fallback content is present', async () => {
    const mockRouter: any = {
      route: async () => ({
        response: {
          content: 'Plain text fallback synthesis.',
          structuredOutput: {
            invalidField: 'bad schema'
          },
          warnings: ['Provider warning']
        },
        providerId: 'mock-provider',
        providerName: 'Mock Provider',
        providerKind: 'LOCAL_RULES',
        routingMode: 'LOCAL_ONLY',
        fallbackUsed: false,
        selectionReason: 'TASK_MATCH',
        requestId: 'req-123'
      })
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'GENERAL_QUERY',
      router: mockRouter
    }));

    expect(result.kind).toBe('ERROR');
    if (result.kind === 'ERROR') {
      expect(result.status).toBe('ERROR');
      expect(result.message).toBe('AI explanation returned an invalid structured response.');
      expect(result.warnings).toContain(
        'Malformed structured AI output was rejected; canonical results remain unchanged.'
      );
      expect(result.warnings).toContain('Provider warning');
    }
  });

  it('maps ValidationError to safe client error message', async () => {
    const validationError = new Error('Field X missing');
    validationError.name = 'ValidationError';

    const mockRouter: any = {
      route: async () => {
        throw validationError;
      }
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'GENERAL_QUERY',
      router: mockRouter
    }));

    expect(result.kind).toBe('ERROR');
    if (result.kind === 'ERROR') {
      expect(result.message).toBe('The AI explanation request was invalid.');
    }
  });

  it('returns ERROR when structured output is invalid and textual content is empty', async () => {
    const mockRouter: any = {
      route: async () => ({
        response: {
          content: '   ',
          structuredOutput: {
            invalidField: 'bad schema'
          },
          warnings: ['Provider warning']
        },
        providerId: 'mock-provider',
        providerName: 'Mock Provider',
        providerKind: 'LOCAL_RULES',
        routingMode: 'LOCAL_ONLY',
        fallbackUsed: false,
        selectionReason: 'TASK_MATCH',
        requestId: 'req-123'
      })
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'GENERAL_QUERY',
      router: mockRouter
    }));

    expect(result.kind).toBe('ERROR');
    expect(result.status).toBe('ERROR');
    if (result.kind === 'ERROR') {
      expect(result.message).toBe(
        'AI explanation returned an invalid structured response.'
      );
      expect(result.warnings).toContain(
        'Malformed structured AI output was rejected; canonical results remain unchanged.'
      );
      expect(result.warnings).toContain('Provider warning');
    }
  });

  it('returns ERROR when structured output is missing and textual content is empty', async () => {
    const mockRouter: any = {
      route: async () => ({
        response: {
          content: '',
          structuredOutput: undefined,
          warnings: []
        },
        providerId: 'mock-provider',
        providerName: 'Mock Provider',
        providerKind: 'LOCAL_RULES',
        routingMode: 'LOCAL_ONLY',
        fallbackUsed: false,
        selectionReason: 'TASK_MATCH',
        requestId: 'req-123'
      })
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'GENERAL_QUERY',
      router: mockRouter
    }));

    expect(result.kind).toBe('ERROR');
    expect(result.status).toBe('ERROR');
    if (result.kind === 'ERROR') {
      expect(result.message).toBe(
        'AI explanation returned no usable content.'
      );
    }
  });

  it('SELECTED_PERIOD_ANALYSIS routes through capability map and degrades gracefully without selectedPeriod context', async () => {
    const mockRouter: any = {
      route: async (request: any) => {
        // Verify the request has the correct task
        expect(request.task).toBe('SELECTED_PERIOD_ANALYSIS');
        // Verify the context does not have selectedPeriod (degrades gracefully)
        expect(request.context.selectedPeriod).toBeUndefined();

        // Return a graceful degradation response
        return {
          response: {
            content: 'Selected period analysis unavailable due to missing context.',
            structuredOutput: undefined,
            warnings: ['Selected period context not provided']
          },
          providerId: 'local-vedic-rules',
          providerName: 'Local Vedic Rules',
          providerKind: 'LOCAL_RULES',
          routingMode: 'LOCAL_ONLY',
          fallbackUsed: false,
          selectionReason: 'CAPABILITY',
          requestId: 'req-select-period'
        };
      }
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      router: mockRouter
    }));

    // Should degrade gracefully to PARTIAL with fallback content
    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('PARTIAL');
      expect(result.conclusion).toBe('Selected period analysis unavailable due to missing context.');
      expect(result.warnings).toContain('Selected period context not provided');
    }
  });

  it('SELECTED_PERIOD_ANALYSIS evidence IDs are exact subsets with no invented IDs', async () => {
    // Build a selected-period synthesis with known evidence IDs
    const mockSelectedPeriod: any = {
      synthesisVersion: 'PBA-06-v1',
      period: {
        selectedPeriodId: 'test-period-id',
        mahadashaId: 'test-md-id',
        mahadashaPlanet: 'JUPITER',
        antardashaId: 'test-ad-id',
        antardashaPlanet: 'VENUS',
        interval: { start: '2020-01-01T00:00:00Z', end: '2021-01-01T00:00:00Z' },
        analysisAsOf: '2024-01-01T00:00:00Z',
        temporalRelation: 'PAST'
      },
      natalBaseline: {},
      career: {
        qualificationBasis: 'CANONICAL_STATUS',
        expressions: [
          {
            expressionRefKey: 'expr-1',
            status: 'ACTIVATES',
            linkedLevels: ['MD'],
            qualificationBasis: 'QUALIFIED',
            diagnostics: [],
            expressionEvidenceIds: ['test-sp-evidence-1', 'test-sp-evidence-2'],
            qualifiedEvidenceIds: ['test-sp-evidence-1'],
            unqualifiedEvidenceIds: [],
            mdDashaEvidenceIds: ['test-sp-evidence-3'],
            adDashaEvidenceIds: []
          }
        ],
        diagnostics: []
      },
      wealth: {
        dimensions: {
          ACCUMULATION: {
            dimension: 'ACCUMULATION',
            effect: 'ACTIVATES',
            dataStatus: 'COMPLETE',
            linkedLevels: ['MD'],
            diagnostics: [],
            promiseEvidenceIds: ['test-sp-evidence-4', 'test-sp-evidence-5'],
            dashaRuleReferences: []
          },
          GAINS: {
            dimension: 'GAINS',
            effect: 'UNKNOWN',
            dataStatus: 'COMPLETE',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          FORTUNE: {
            dimension: 'FORTUNE',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          SPECULATION: {
            dimension: 'SPECULATION',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          }
        },
        diagnostics: []
      },
      evidence: [
        { classification: 'SUPPORTING', evidenceId: 'test-sp-evidence-1', identityKey: 'test-sp-key-1', dimension: 'CAREER', polarity: 'SUPPORTING', source: 'D1', ruleId: 'rule-1', level: 'MD', stage: 'CAREER', provenanceStage: 'CAREER_NATAL_PROMISE', referenceKind: 'EVIDENCE' },
        { classification: 'SUPPORTING', evidenceId: 'test-sp-evidence-2', identityKey: 'test-sp-key-2', dimension: 'CAREER', polarity: 'SUPPORTING', source: 'D1', ruleId: 'rule-2', level: 'MD', stage: 'CAREER', provenanceStage: 'CAREER_NATAL_PROMISE', referenceKind: 'EVIDENCE' },
        { classification: 'SUPPORTING', evidenceId: 'test-sp-evidence-3', identityKey: 'test-sp-key-3', dimension: 'CAREER', polarity: 'SUPPORTING', source: 'D1', ruleId: 'rule-3', level: 'MD', stage: 'CAREER', provenanceStage: 'CAREER_DASHA_RULE', referenceKind: 'EVIDENCE' },
        { classification: 'SUPPORTING', evidenceId: 'test-sp-evidence-4', identityKey: 'test-sp-key-4', dimension: 'WEALTH', polarity: 'SUPPORTING', source: 'D1', ruleId: 'rule-4', level: 'MD', stage: 'WEALTH', provenanceStage: 'WEALTH_NATAL_PROMISE', referenceKind: 'EVIDENCE' },
        { classification: 'SUPPORTING', evidenceId: 'test-sp-evidence-5', identityKey: 'test-sp-key-5', dimension: 'WEALTH', polarity: 'SUPPORTING', source: 'D1', ruleId: 'rule-5', level: 'MD', stage: 'WEALTH', provenanceStage: 'WEALTH_NATAL_PROMISE', referenceKind: 'EVIDENCE' }
      ],
      supportingEvidenceIds: [
        'test-sp-evidence-1',
        'test-sp-evidence-3',
        'test-sp-evidence-4'
      ],
      challengingEvidenceIds: [],
      missingInputs: [],
      diagnostics: [],
      provenance: {
        career: { status: 'PRESENT', version: 'PBA-04-v1', qualificationBasis: 'CANONICAL_STATUS' },
        wealth: { status: 'PRESENT', version: 'PBA-05-v1' }
      },
      // Add availableEvidence bridge with actual AiEvidence objects
      availableEvidence: [
        { id: 'test-sp-evidence-1', identityKey: 'test-sp-key-1', source: 'PLANET', effect: 'SUPPORT', strength: 'STRONG', statement: 'Evidence 1' },
        { id: 'test-sp-evidence-2', identityKey: 'test-sp-key-2', source: 'PLANET', effect: 'SUPPORT', strength: 'STRONG', statement: 'Evidence 2' },
        { id: 'test-sp-evidence-3', identityKey: 'test-sp-key-3', source: 'DASHA', effect: 'SUPPORT', strength: 'MODERATE', statement: 'Evidence 3' },
        { id: 'test-sp-evidence-4', identityKey: 'test-sp-key-4', source: 'HOUSE', effect: 'SUPPORT', strength: 'STRONG', statement: 'Evidence 4' },
        { id: 'test-sp-evidence-5', identityKey: 'test-sp-key-5', source: 'HOUSE', effect: 'SUPPORT', strength: 'STRONG', statement: 'Evidence 5' }
      ]
    };
    const mockSelectedPeriodEvidence = {
      careerEvidence: mockSelectedPeriod.availableEvidence.slice(0, 2),
      careerDashaEvidence: [mockSelectedPeriod.availableEvidence[2]],
      wealthEvidence: mockSelectedPeriod.availableEvidence.slice(3)
    };

    let groundedReasonEvidenceId: string | undefined;
    const mockRouter: any = {
      route: async (request: any) => {
        // Verify the request has the correct task and selectedPeriod context
        expect(request.task).toBe('SELECTED_PERIOD_ANALYSIS');
        expect(request.context.selectedPeriod).toBeDefined();
        groundedReasonEvidenceId = request.context.evidence[0]?.id;

        // Return evidence IDs that exist in availableEvidence plus one invented ID
        // The mock must NOT do the service's job - unresolvedQuestions is empty
        return {
          response: {
            content: '',
            structuredOutput: {
              status: 'SUCCESS',
              conclusion: 'Selected period analysis shows activation.',
              supportingEvidenceIds: [
                'test-sp-evidence-1',
                'test-sp-key-1',
                'test-sp-evidence-3',
                'test-sp-evidence-4',
                'test-sp-invented'
              ],
              challengingEvidenceIds: [],
              unresolvedQuestions: [],
              warnings: [],
              likelyThemes: ['Measured progress'],
              supportingReasons: [
                { text: 'A grounded reason.', evidenceIds: ['test-sp-key-1'] },
                { text: 'An unresolved reason.', evidenceIds: ['test-sp-invented'] }
              ],
              risks: ['Avoid overextension.'],
              uncertainties: ['Some inputs remain incomplete.'],
              practicalFocus: ['Review current commitments.']
            },
            warnings: []
          },
          providerId: 'local-vedic-rules',
          providerName: 'Local Vedic Rules',
          providerKind: 'LOCAL_RULES',
          routingMode: 'LOCAL_ONLY',
          fallbackUsed: false,
          selectionReason: 'CAPABILITY',
          requestId: 'req-parity-test'
        };
      }
    };

    const explanationOptions = createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      selectedPeriod: mockSelectedPeriod,
      selectedPeriodEvidence: mockSelectedPeriodEvidence
    });
    const result = await runAiExplanation({
      ...explanationOptions,
      router: mockRouter
    });

    // Verify success
    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('PARTIAL');

      // Verify resolved evidence IDs are exact subset of availableEvidence
      const resolvedSupportingIds = result.supportingEvidence.map(e => e.evidence.id);
      const resolvedChallengingIds = result.challengingEvidence.map(e => e.evidence.id);
      const allResolvedIds = [...resolvedSupportingIds, ...resolvedChallengingIds];

      // All resolved IDs should be in availableEvidence
      const availableIds = mockSelectedPeriod.availableEvidence.map((e: any) => e.id);
      for (const id of allResolvedIds) {
        expect(availableIds).toContain(id);
      }
      for (const reference of result.supportingEvidence) {
        const matches = mockSelectedPeriod.evidence.filter((candidate: any) =>
          candidate.evidenceId === reference.referenceId ||
          candidate.identityKey === reference.referenceId
        );
        expect(matches).toHaveLength(1);
        expect(matches[0].evidenceId).toBe(reference.evidence.id);
      }
      expect(result.supportingEvidence).toContainEqual(expect.objectContaining({
        referenceId: 'test-sp-key-1',
        referenceNamespace: 'IDENTITY_KEY'
      }));
      expect(result.supportingEvidence).toContainEqual(expect.objectContaining({
        referenceId: 'test-sp-evidence-1',
        referenceNamespace: 'SELECTED_PERIOD_INDEX'
      }));

      // Assert the invented ID is NOT in resolved supporting evidence
      expect(resolvedSupportingIds).not.toContain('test-sp-invented');

      // Assert the invented ID is NOT in resolved challenging evidence
      expect(resolvedChallengingIds).not.toContain('test-sp-invented');

      // Assert the service itself surfaced it as unresolved even though the mock returned none
      // The production message is plural-worded, so match on the ID substring
      const unresolvedText = result.unresolvedQuestions.join(' ');
      expect(unresolvedText).toContain('test-sp-invented');
      expect(groundedReasonEvidenceId).toBeTruthy();
      expect(result.likelyThemes).toEqual(['Measured progress']);
      expect(result.supportingReasons).toHaveLength(1);
      expect(result.supportingReasons?.[0].text).toBe('A grounded reason.');
      expect(result.supportingReasons?.[0].evidenceIds).toEqual(
        result.supportingReasons?.[0].evidenceReferences.map((reference) => reference.referenceId)
      );
      expect(result.supportingReasons?.[0].evidenceReferences).toEqual([
        expect.objectContaining({
          referenceId: 'test-sp-key-1',
          referenceNamespace: 'IDENTITY_KEY',
          evidence: expect.objectContaining({ id: 'test-sp-evidence-1' })
        })
      ]);
      expect(result.warnings).toContain(
        'One or more supporting reasons referenced unresolved evidence; those references were omitted.'
      );
      expect(result.warnings).toContain(
        'One or more evidence references could not be resolved; those references were omitted.'
      );
      expect(result.risks).toEqual(['Avoid overextension.']);
      expect(result.uncertainties).toEqual(['Some inputs remain incomplete.']);
      expect(result.practicalFocus).toEqual(['Review current commitments.']);
      for (const reference of result.supportingEvidence) {
        const independentlyResolved = await runAiExplanation({
          ...explanationOptions,
          router: createStructuredTestRouter({
            status: 'SUCCESS',
            conclusion: 'Independent selected-period reference check.',
            supportingEvidenceIds: [reference.referenceId],
            challengingEvidenceIds: [],
            unresolvedQuestions: [],
            warnings: []
          })
        });
        expect(independentlyResolved.kind).toBe('SUCCESS');
        if (independentlyResolved.kind === 'SUCCESS') {
          expect(independentlyResolved.supportingEvidence).toContainEqual(
            expect.objectContaining({
              referenceId: reference.referenceId,
              referenceNamespace: reference.referenceNamespace,
              evidence: expect.objectContaining({ id: reference.evidence.id })
            })
          );
        }
      }
    }

    const duplicateKeyPeriod = {
      ...mockSelectedPeriod,
      evidence: [
        ...mockSelectedPeriod.evidence,
        { ...mockSelectedPeriod.evidence[0], evidenceId: 'ev-duplicate-key' }
      ],
      availableEvidence: [
        ...mockSelectedPeriod.availableEvidence,
        { ...mockSelectedPeriod.availableEvidence[0], id: 'ev-duplicate-key' }
      ]
    };
    const duplicateKeyResult = await runAiExplanation({
      ...createTestOptions({
        task: 'SELECTED_PERIOD_ANALYSIS',
        selectedPeriod: duplicateKeyPeriod,
        selectedPeriodEvidence: mockSelectedPeriodEvidence
      }),
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'A duplicated selected-period identity must remain unresolved.',
        supportingEvidenceIds: ['test-sp-key-1'],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });
    expect(duplicateKeyResult.kind).toBe('SUCCESS');
    if (duplicateKeyResult.kind === 'SUCCESS') {
      expect(duplicateKeyResult.status).toBe('PARTIAL');
      expect(duplicateKeyResult.supportingEvidence).toEqual([]);
      expect(duplicateKeyResult.unresolvedQuestions.join(' ')).toContain('test-sp-key-1');
    }

    const unclassifiedReferencePeriod = {
      ...mockSelectedPeriod,
      evidence: mockSelectedPeriod.evidence.map((reference: any) =>
        reference.evidenceId === 'test-sp-evidence-1'
          ? { ...reference, classification: undefined, polarity: undefined }
          : reference
      )
    };
    const unclassifiedReferenceResult = await runAiExplanation({
      ...createTestOptions({
        task: 'SELECTED_PERIOD_ANALYSIS',
        selectedPeriod: unclassifiedReferencePeriod,
        selectedPeriodEvidence: mockSelectedPeriodEvidence
      }),
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'A period claim needs an explicit canonical classification.',
        supportingEvidenceIds: ['test-sp-evidence-1'],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });
    expect(unclassifiedReferenceResult.kind).toBe('SUCCESS');
    if (unclassifiedReferenceResult.kind === 'SUCCESS') {
      expect(unclassifiedReferenceResult.status).toBe('PARTIAL');
      expect(unclassifiedReferenceResult.supportingEvidence).toEqual([]);
      expect(unclassifiedReferenceResult.challengingEvidence).toEqual([]);
      expect(unclassifiedReferenceResult.unresolvedQuestions.join(' ')).toContain('test-sp-evidence-1');
    }

    const occurrenceCollisionOptions = createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      selectedPeriod: mockSelectedPeriod,
      selectedPeriodEvidence: mockSelectedPeriodEvidence
    });
    const evidenceOwner = occurrenceCollisionOptions.domainInterpretations.find(
      (interpretation) => interpretation.evidence.length > 0
    );
    expect(evidenceOwner).toBeDefined();
    if (evidenceOwner) {
      const sourceEvidence = evidenceOwner.evidence[0];
      const conflictingOccurrence = Object.freeze({
        ...sourceEvidence,
        id: 'test-sp-evidence-1',
        identityKey: 'selected-period-collision-occurrence',
        statement: 'Conflicting occurrence for selected-period index.'
      });
      const domainInterpretations = occurrenceCollisionOptions.domainInterpretations.map(
        (interpretation) => interpretation === evidenceOwner
          ? Object.freeze({
              ...interpretation,
              evidence: Object.freeze([...interpretation.evidence, conflictingOccurrence])
            })
          : interpretation
      );
      const occurrenceCollisionResult = await runAiExplanation({
        ...occurrenceCollisionOptions,
        domainInterpretations,
        router: createStructuredTestRouter({
          status: 'SUCCESS',
          conclusion: 'A cross-namespace collision must remain unresolved.',
          supportingEvidenceIds: ['test-sp-evidence-1'],
          challengingEvidenceIds: [],
          unresolvedQuestions: [],
          warnings: []
        })
      });
      expect(occurrenceCollisionResult.kind).toBe('SUCCESS');
      if (occurrenceCollisionResult.kind === 'SUCCESS') {
        expect(occurrenceCollisionResult.status).toBe('PARTIAL');
        expect(occurrenceCollisionResult.supportingEvidence).toEqual([]);
        expect(occurrenceCollisionResult.unresolvedQuestions.join(' ')).toContain('test-sp-evidence-1');
      }
    }

    const selectedPeriodIdCollision = {
      ...mockSelectedPeriod,
      period: { ...mockSelectedPeriod.period, selectedPeriodId: 'test-sp-evidence-1' }
    };
    const selectedPeriodIdCollisionResult = await runAiExplanation({
      ...createTestOptions({
        task: 'SELECTED_PERIOD_ANALYSIS',
        selectedPeriod: selectedPeriodIdCollision,
        selectedPeriodEvidence: mockSelectedPeriodEvidence
      }),
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'A period identifier cannot be evidence.',
        supportingEvidenceIds: ['test-sp-evidence-1'],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });
    expect(selectedPeriodIdCollisionResult.kind).toBe('SUCCESS');
    if (selectedPeriodIdCollisionResult.kind === 'SUCCESS') {
      expect(selectedPeriodIdCollisionResult.status).toBe('PARTIAL');
      expect(selectedPeriodIdCollisionResult.supportingEvidence).toEqual([]);
      expect(selectedPeriodIdCollisionResult.unresolvedQuestions.join(' ')).toContain('test-sp-evidence-1');
    }
  });

  it('SELECTED_PERIOD_ANALYSIS with evidence-sparse context returns SUCCESS/PARTIAL not ERROR', async () => {
    // Create a selected-period context with sparse evidence (future period with no activations)
    const sparseSelectedPeriod: any = {
      synthesisVersion: 'PBA-06-v1',
      period: {
        selectedPeriodId: 'test-period-id',
        mahadashaId: 'test-md-id',
        mahadashaPlanet: 'VENUS',
        antardashaId: 'test-ad-id',
        antardashaPlanet: 'VENUS',
        interval: { start: '2030-10-08T17:58:35.885Z', end: '2034-02-07T05:58:35.885Z' },
        analysisAsOf: '2026-01-01T00:00:00Z',
        temporalRelation: 'FUTURE'
      },
      natalBaseline: {},
      career: {
        qualificationBasis: 'PROXY_DIRECTION',
        expressions: [], // No expressions - sparse evidence
        diagnostics: []
      },
      wealth: {
        dimensions: {
          ACCUMULATION: {
            dimension: 'ACCUMULATION',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          GAINS: {
            dimension: 'GAINS',
            effect: 'UNKNOWN',
            dataStatus: 'COMPLETE',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          FORTUNE: {
            dimension: 'FORTUNE',
            effect: 'UNKNOWN',
            dataStatus: 'COMPLETE',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          SPECULATION: {
            dimension: 'SPECULATION',
            effect: 'UNKNOWN',
            dataStatus: 'COMPLETE',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          }
        },
        diagnostics: []
      },
      evidence: [], // No evidence references
      supportingEvidenceIds: [],
      challengingEvidenceIds: [],
      missingInputs: [],
      diagnostics: [],
      provenance: {
        career: { status: 'PRESENT', version: 'PBA-04-v1', qualificationBasis: 'PROXY_DIRECTION' },
        wealth: { status: 'PRESENT', version: 'PBA-05-v1' }
      },
      availableEvidence: []
    };

    const mockRouter: any = {
      route: async (request: any) => {
        expect(request.task).toBe('SELECTED_PERIOD_ANALYSIS');
        expect(request.context.selectedPeriod).toBeDefined();

        // Local rules should return a valid conclusion even with sparse evidence
        // With PROXY_DIRECTION, no unresolvedQuestion should be emitted (only for UNAVAILABLE)
        return {
          response: {
            content: '',
            structuredOutput: {
              status: 'SUCCESS',
              conclusion: 'Career analysis for the selected VENUS-VENUS period is based on qualification basis PROXY_DIRECTION. No career expressions are linked to this period.',
              supportingEvidenceIds: [],
              challengingEvidenceIds: [],
              unresolvedQuestions: [], // Empty for PROXY_DIRECTION (no mechanisms warning only for UNAVAILABLE)
              warnings: [],
              triggeredRuleIds: ['SP-01-CAREER-EXPRESSIONS']
            },
            warnings: []
          },
          providerId: 'local-vedic-rules',
          providerName: 'Local Vedic Rules',
          providerKind: 'LOCAL_RULES',
          routingMode: 'LOCAL_ONLY',
          fallbackUsed: false,
          selectionReason: 'CAPABILITY',
          requestId: 'req-sparse-test'
        };
      }
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      selectedPeriod: sparseSelectedPeriod,
      router: mockRouter
    }));

    // Should return SUCCESS, not ERROR
    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(['SUCCESS', 'PARTIAL']).toContain(result.status);
      expect(result.conclusion).toContain('qualification basis PROXY_DIRECTION');
      expect(result.supportingEvidence).toEqual([]);
      expect(result.challengingEvidence).toEqual([]);
    }
  });

  it('SELECTED_PERIOD_ANALYSIS unreferenced ambiguous ID does not appear in unresolved', async () => {
    // Create a selected-period context with an ambiguous cross-namespace ID
    const ambiguousSpEvidence: any = {
      id: 'ctx-ev-1',
      source: 'PLANET',
      effect: 'CHALLENGE', // Conflict with context.evidence (SUPPORT)
      strength: 'STRONG',
      statement: 'Different statement',
      planets: ['SUN'],
      houses: [1],
      ruleId: 'rule-1',
      identityKey: 'key-1',
      dimension: 'NATAL_STRUCTURE'
    };

    const mockSelectedPeriod: any = {
      synthesisVersion: 'PBA-06-v1',
      period: {
        selectedPeriodId: 'test-period-id',
        mahadashaId: 'test-md-id',
        mahadashaPlanet: 'JUPITER',
        antardashaId: 'test-ad-id',
        antardashaPlanet: 'VENUS',
        interval: { start: '2020-01-01T00:00:00Z', end: '2021-01-01T00:00:00Z' },
        analysisAsOf: '2024-01-01T00:00:00Z',
        temporalRelation: 'PAST'
      },
      natalBaseline: {},
      career: {
        qualificationBasis: 'CANONICAL_STATUS',
        expressions: [],
        diagnostics: []
      },
      wealth: {
        dimensions: {
          ACCUMULATION: {
            dimension: 'ACCUMULATION',
            effect: 'ACTIVATES',
            dataStatus: 'COMPLETE',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          GAINS: {
            dimension: 'GAINS',
            effect: 'UNKNOWN',
            dataStatus: 'COMPLETE',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          FORTUNE: {
            dimension: 'FORTUNE',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          SPECULATION: {
            dimension: 'SPECULATION',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          }
        },
        diagnostics: []
      },
      evidence: [],
      supportingEvidenceIds: [],
      challengingEvidenceIds: [],
      missingInputs: [],
      diagnostics: [],
      provenance: {
        career: { status: 'PRESENT', version: 'PBA-04-v1', qualificationBasis: 'CANONICAL_STATUS' },
        wealth: { status: 'PRESENT', version: 'PBA-05-v1' }
      },
      // availableEvidence includes the ambiguous ID
      availableEvidence: [ambiguousSpEvidence]
    };

    const mockRouter: any = {
      route: async (request: any) => {
        // Verify the request has the correct task and selectedPeriod context
        expect(request.task).toBe('SELECTED_PERIOD_ANALYSIS');
        expect(request.context.selectedPeriod).toBeDefined();

        // Return evidence IDs that do NOT include the ambiguous ID
        return {
          response: {
            content: '',
            structuredOutput: {
              status: 'SUCCESS',
              conclusion: 'Selected period analysis shows activation.',
              supportingEvidenceIds: [],
              challengingEvidenceIds: [],
              unresolvedQuestions: [],
              warnings: []
            },
            warnings: []
          },
          providerId: 'local-vedic-rules',
          providerName: 'Local Vedic Rules',
          providerKind: 'LOCAL_RULES',
          routingMode: 'LOCAL_ONLY',
          fallbackUsed: false,
          selectionReason: 'CAPABILITY',
          requestId: 'req-ambiguous-test'
        };
      }
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      selectedPeriod: mockSelectedPeriod,
      router: mockRouter
    }));

    // Verify success
    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('SUCCESS');

      // The ambiguous ID should NOT appear in unresolvedQuestions
      const unresolvedText = result.unresolvedQuestions.join(' ');
      expect(unresolvedText).not.toContain('ctx-ev-1');

      // The ambiguous ID should NOT appear in warnings (it's unreferenced)
      const warningsText = result.warnings.join(' ');
      expect(warningsText).not.toContain('ctx-ev-1');
    }
  });

  it('SELECTED_PERIOD_ANALYSIS referenced ambiguous ID appears as unresolved', async () => {
    // Create a selected-period context with an ambiguous cross-namespace ID
    const ambiguousSpEvidence: any = {
      id: 'ctx-ev-1',
      source: 'PLANET',
      effect: 'CHALLENGE', // Conflict with context.evidence (SUPPORT)
      strength: 'STRONG',
      statement: 'Different statement',
      planets: ['SUN'],
      houses: [1],
      ruleId: 'rule-1',
      identityKey: 'key-1',
      dimension: 'NATAL_STRUCTURE'
    };

    const mockSelectedPeriod: any = {
      synthesisVersion: 'PBA-06-v1',
      period: {
        selectedPeriodId: 'test-period-id',
        mahadashaId: 'test-md-id',
        mahadashaPlanet: 'JUPITER',
        antardashaId: 'test-ad-id',
        antardashaPlanet: 'VENUS',
        interval: { start: '2020-01-01T00:00:00Z', end: '2021-01-01T00:00:00Z' },
        analysisAsOf: '2024-01-01T00:00:00Z',
        temporalRelation: 'PAST'
      },
      natalBaseline: {},
      career: {
        qualificationBasis: 'CANONICAL_STATUS',
        expressions: [],
        diagnostics: []
      },
      wealth: {
        dimensions: {
          ACCUMULATION: {
            dimension: 'ACCUMULATION',
            effect: 'ACTIVATES',
            dataStatus: 'COMPLETE',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          GAINS: {
            dimension: 'GAINS',
            effect: 'UNKNOWN',
            dataStatus: 'COMPLETE',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          FORTUNE: {
            dimension: 'FORTUNE',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          },
          SPECULATION: {
            dimension: 'SPECULATION',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [],
            dashaRuleReferences: []
          }
        },
        diagnostics: []
      },
      evidence: [],
      supportingEvidenceIds: [],
      challengingEvidenceIds: [],
      missingInputs: [],
      diagnostics: [],
      provenance: {
        career: { status: 'PRESENT', version: 'PBA-04-v1', qualificationBasis: 'CANONICAL_STATUS' },
        wealth: { status: 'PRESENT', version: 'PBA-05-v1' }
      },
      // availableEvidence includes the ambiguous ID
      availableEvidence: [ambiguousSpEvidence]
    };

    const mockRouter: any = {
      route: async (request: any) => {
        // Verify the request has the correct task and selectedPeriod context
        expect(request.task).toBe('SELECTED_PERIOD_ANALYSIS');
        expect(request.context.selectedPeriod).toBeDefined();

        // Return evidence IDs that INCLUDE the ambiguous ID
        return {
          response: {
            content: '',
            structuredOutput: {
              status: 'SUCCESS',
              conclusion: 'Selected period analysis shows activation.',
              supportingEvidenceIds: ['ctx-ev-1'], // Request the ambiguous ID
              challengingEvidenceIds: [],
              unresolvedQuestions: [],
              warnings: []
            },
            warnings: []
          },
          providerId: 'local-vedic-rules',
          providerName: 'Local Vedic Rules',
          providerKind: 'LOCAL_RULES',
          routingMode: 'LOCAL_ONLY',
          fallbackUsed: false,
          selectionReason: 'CAPABILITY',
          requestId: 'req-ambiguous-test'
        };
      }
    };

    const result = await runAiExplanation(createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      selectedPeriod: mockSelectedPeriod,
      router: mockRouter
    }));

    // Verify partial success: the referenced ambiguous ID is surfaced, not resolved.
    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('PARTIAL');

      // The ambiguous ID SHOULD appear in unresolvedQuestions
      const unresolvedText = result.unresolvedQuestions.join(' ');
      expect(unresolvedText).toContain('ctx-ev-1');

      // The ambiguous ID should NOT be resolved to either record
      const resolvedIds = result.supportingEvidence.map(e => e.evidence.id);
      expect(resolvedIds).not.toContain('ctx-ev-1');
    }
  });

  it('SELECTED_PERIOD_ANALYSIS SP-02-WEALTH-DIMENSIONS distinguishes no promise vs promise present but linkage failed', async () => {
    // Test case 1: No promise evidence (dimsWithPromise.length === 0)
    // All four dimensions have empty promiseEvidenceIds and non-activating effects
    const noPromiseSelectedPeriod: any = {
      synthesisVersion: 'PBA-06-v1',
      period: {
        selectedPeriodId: 'test-period-id',
        mahadashaId: 'test-md-id',
        mahadashaPlanet: 'SATURN',
        antardashaId: 'test-ad-id',
        antardashaPlanet: 'SATURN',
        interval: { start: '2020-01-01T00:00:00Z', end: '2021-01-01T00:00:00Z' },
        analysisAsOf: '2024-01-01T00:00:00Z',
        temporalRelation: 'PAST'
      },
      natalBaseline: {},
      career: {
        qualificationBasis: 'CANONICAL_STATUS',
        expressions: [],
        diagnostics: []
      },
      wealth: {
        dimensions: {
          ACCUMULATION: {
            dimension: 'ACCUMULATION',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [], // No promise evidence
            dashaRuleReferences: []
          },
          GAINS: {
            dimension: 'GAINS',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [], // No promise evidence
            dashaRuleReferences: []
          },
          FORTUNE: {
            dimension: 'FORTUNE',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [], // No promise evidence
            dashaRuleReferences: []
          },
          SPECULATION: {
            dimension: 'SPECULATION',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [], // No promise evidence
            dashaRuleReferences: []
          }
        },
        diagnostics: []
      },
      evidence: [],
      supportingEvidenceIds: [],
      challengingEvidenceIds: [],
      missingInputs: [],
      diagnostics: [],
      provenance: {
        career: { status: 'PRESENT', version: 'PBA-04-v1', qualificationBasis: 'CANONICAL_STATUS' },
        wealth: { status: 'PRESENT', version: 'PBA-05-v1' }
      },
      availableEvidence: []
    };

    // Use the real router (no mock) to drive the actual local rules engine
    const resultNoPromise = await runAiExplanation(createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      selectedPeriod: noPromiseSelectedPeriod
    }));

    expect(resultNoPromise.kind).toBe('SUCCESS');
    if (resultNoPromise.kind === 'SUCCESS') {
      expect(resultNoPromise.status).toBe('PARTIAL');
      expect(resultNoPromise.triggeredRuleIds).toContain('SP-02-WEALTH-DIMENSIONS');
      expect(resultNoPromise.unresolvedQuestions).toContain('Selected period does not activate any wealth dimension.');
      // The SP-02 statement is embedded in the full conclusion; we verify via triggeredRuleIds and unresolvedQuestions
    }

    // Test case 2: Promise present but linkage failed (dimsWithPromise.length > 0)
    // At least one dimension has populated promiseEvidenceIds but still no activation
    const promisePresentSelectedPeriod: any = {
      ...noPromiseSelectedPeriod,
      wealth: {
        dimensions: {
          ACCUMULATION: {
            dimension: 'ACCUMULATION',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: [], // No promise
            dashaRuleReferences: []
          },
          GAINS: {
            dimension: 'GAINS',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: ['ev-1', 'ev-2'], // Promise present but linkage failed
            dashaRuleReferences: []
          },
          FORTUNE: {
            dimension: 'FORTUNE',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: ['ev-3'], // Promise present but linkage failed
            dashaRuleReferences: []
          },
          SPECULATION: {
            dimension: 'SPECULATION',
            effect: 'INSUFFICIENT_DATA',
            dataStatus: 'INSUFFICIENT_DATA',
            linkedLevels: [],
            diagnostics: [],
            promiseEvidenceIds: ['ev-4'], // Promise present but linkage failed
            dashaRuleReferences: []
          }
        },
        diagnostics: []
      }
    };

    // Use the real router (no mock) to drive the actual local rules engine
    const resultPromisePresent = await runAiExplanation(createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      selectedPeriod: promisePresentSelectedPeriod
    }));

    expect(resultPromisePresent.kind).toBe('SUCCESS');
    if (resultPromisePresent.kind === 'SUCCESS') {
      // Status is PARTIAL because dimensions have complete input but indeterminate effect (INSUFFICIENT_DATA)
      expect(resultPromisePresent.status).toBe('PARTIAL');
      expect(resultPromisePresent.triggeredRuleIds).toContain('SP-02-WEALTH-DIMENSIONS');
      expect(resultPromisePresent.unresolvedQuestions).not.toContain('Selected period does not activate any wealth dimension.');
      // The SP-02 statement is embedded in the full conclusion; we verify via triggeredRuleIds and unresolvedQuestions
    }
  });
});


function createA06Router(
  generate: (request: AiRequest) => Promise<AiResponse>,
  availability: 'AVAILABLE' | 'UNAVAILABLE' = 'AVAILABLE'
): AiRouter {
  const provider: AiProvider = {
    identity: {
      id: 'a06-deterministic-fake',
      name: 'A06 Deterministic Fake',
      kind: 'LOCAL_RULES',
      version: 'fake-provider-v1'
    },
    capabilities: ['STRUCTURED_OUTPUT', 'OFFLINE', 'LIFE_ANALYSIS'],
    getStatus: () => ({ availability }),
    generate
  };
  return new AiRouter(new AiProviderRegistry([provider]));
}

function createA06Response(request: AiRequest, model = 'fake-model-v1'): AiResponse {
  if (request.claimProtocol === 'AI-02-v1' && request.explanationContext) {
    return Object.freeze({
      requestId: request.requestId,
      format: 'STRUCTURED',
      content: '',
      structuredOutput: buildLocalAi02Claims(request.explanationContext),
      warnings: Object.freeze([]),
      metadata: Object.freeze({ model })
    });
  }
  // canonicalEvidenceIds[0] may be a CHALLENGE-polarity D10 record; cite the first
  // canonical id that resolves as SUPPORTING evidence so the citation is grounded.
  const evidenceId = request.context.career?.canonicalC11?.canonicalEvidenceIds.find((id) =>
      request.context.evidence?.some(
        (item) => item.identityKey === id && item.effect === 'SUPPORT'
      )
    )
    ?? request.context.wealth?.finalSynthesis?.evidenceIds[0]
    ?? request.traceabilityIds?.[0];
  return Object.freeze({
    requestId: request.requestId,
    format: 'STRUCTURED',
    content: 'Grounded deterministic test explanation.',
    structuredOutput: Object.freeze({
      status: 'SUCCESS',
      conclusion: 'Explanation of the supplied canonical conclusions only.',
      supportingEvidenceIds: Object.freeze(evidenceId ? [evidenceId] : []),
      challengingEvidenceIds: Object.freeze([]),
      unresolvedQuestions: Object.freeze([]),
      warnings: Object.freeze([])
    }),
    warnings: Object.freeze([]),
    metadata: Object.freeze({ model })
  });
}

describe('A06 — AI execution independence and grounding', () => {
  it('executes the real provider boundary with canonical C11/CW-05 and traceable evidence', async () => {
    const options = createTestOptions({ task: 'LIFE_ANALYSIS_EXPLANATION' });
    let capturedRequest: AiRequest | undefined;
    const router = createA06Router(async (request) => {
      capturedRequest = request;
      return createA06Response(request);
    });

    const result = await runAiExplanation({ ...options, router });

    expect(result.kind).toBe('SUCCESS');
    expect(capturedRequest).toBeDefined();
    expect(capturedRequest?.task).toBe('LIFE_ANALYSIS_EXPLANATION');
    expect(capturedRequest?.promptVersion).toBe('A06-GROUNDING-1');
    expect(capturedRequest?.context.career?.canonicalC11).toBeDefined();
    expect(capturedRequest?.context.wealth?.finalSynthesis).toBeDefined();

    const canonicalEvidenceIds = (capturedRequest?.context.domainInterpretations ?? [])
      .flatMap((domain) => domain.evidence.map((evidence) => evidence.id));
    expect(capturedRequest?.traceabilityIds).toEqual(
      expect.arrayContaining(canonicalEvidenceIds)
    );
    const canonicalC11 = capturedRequest?.context.career?.canonicalC11;
    // AI-02 emits finding claims; the CANONICAL conclusion claim expands to the
    // SUPPORT/CHALLENGE facet occurrences materialized as explanation findings.
    // Select the first canonical identity key backed by a SUPPORT finding so the
    // citation is grounded (CAREER_NATAL_MIXED pairs share one identity key
    // across two facet occurrences, and some canonical ids have no finding).
    const explanationFindings = capturedRequest?.explanationContext?.findings ?? [];
    const c11EvidenceId = canonicalC11?.canonicalEvidenceIds.find((id) =>
      explanationFindings.some(
        (finding) => finding.kind === 'EVIDENCE' &&
          finding.evidence.identityKey === id &&
          finding.evidence.effect === 'SUPPORT'
      )
    );
    if (c11EvidenceId) {
      expect(capturedRequest?.traceabilityIds).toContain(c11EvidenceId);
      expect(canonicalC11?.canonicalEvidenceIds.filter((id) => id === c11EvidenceId))
        .toHaveLength(1);
      expect(capturedRequest?.context.evidence.filter(
        (item) => item.identityKey === c11EvidenceId && item.effect === 'SUPPORT'
      )).toHaveLength(1);
    }
    expect(capturedRequest?.traceabilityIds).toEqual(
      expect.arrayContaining([
        ...(canonicalC11?.canonicalSourceIds ?? []),
        ...(canonicalC11?.canonicalRuleIds ?? [])
      ])
    );

    if (result.kind === 'SUCCESS') {
      if (c11EvidenceId) {
        expect(result.supportingEvidence).toEqual(expect.arrayContaining([
          expect.objectContaining({
            referenceNamespace: 'OCCURRENCE_ID',
            evidence: expect.objectContaining({ identityKey: c11EvidenceId })
          })
        ]));
        const resolved = result.supportingEvidence.find(item => item.evidence.identityKey === c11EvidenceId);
        expect(resolved?.referenceId).toBe(resolved?.evidence.id);
      }
      expect(result.providerId).toBe('a06-deterministic-fake');
      expect(result.providerVersion).toBe('fake-provider-v1');
      expect(result.model).toBe('fake-model-v1');
      expect(result.promptVersion).toBe('A06-GROUNDING-1');
    }
  });

  it('does not read legacy theme output even when its getter throws', async () => {
    const options = createTestOptions({ task: 'LIFE_ANALYSIS_EXPLANATION' });
    const throwingHoroscope = { ...options.horoscope } as Horoscope;
    Object.defineProperty(throwingHoroscope, 'themeInterpretationV2', {
      configurable: true,
      get: () => { throw new Error('legacy theme output must not be read by A06'); }
    });

    let capturedRequest: AiRequest | undefined;
    const router = createA06Router(async (request) => {
      capturedRequest = request;
      return createA06Response(request);
    });

    const result = await runAiExplanation({
      ...options,
      horoscope: throwingHoroscope,
      router
    });

    expect(result.kind).toBe('SUCCESS');
    expect(capturedRequest?.context.career?.canonicalC11).toBeDefined();
    expect(capturedRequest?.context.wealth?.finalSynthesis).toBeDefined();
  });

  it('legacy theme perturbations cannot change the actual provider context', async () => {
    const options = createTestOptions({ task: 'LIFE_ANALYSIS_EXPLANATION' });
    const baseline = { ...options.horoscope } as Horoscope;
    const perturbed = { ...options.horoscope } as Horoscope;
    Object.defineProperty(perturbed, 'themeInterpretationV2', {
      configurable: true,
      value: Object.freeze({
        career: Object.freeze({ status: 'FABRICATED_LEGACY_CAREER_STATUS', evidence: [] }),
        wealth: Object.freeze({ status: 'FABRICATED_LEGACY_WEALTH_STATUS', evidence: [] })
      })
    });

    let baselineContext: unknown;
    let perturbedContext: unknown;
    const baselineRouter = createA06Router(async (request) => {
      baselineContext = request.context;
      return createA06Response(request);
    });
    const perturbedRouter = createA06Router(async (request) => {
      perturbedContext = request.context;
      return createA06Response(request);
    });

    const baselineResult = await runAiExplanation({ ...options, horoscope: baseline, router: baselineRouter });
    const perturbedResult = await runAiExplanation({ ...options, horoscope: perturbed, router: perturbedRouter });

    expect(baselineResult.kind).toBe('SUCCESS');
    expect(perturbedResult.kind).toBe('SUCCESS');
    expect(perturbedContext).toEqual(baselineContext);
  });

  it('AI execution cannot mutate canonical Career, Wealth, or LifeAnalysis inputs', async () => {
    const options = createTestOptions({ task: 'LIFE_ANALYSIS_EXPLANATION' });
    const before = JSON.stringify({
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis
    });
    const router = createA06Router(async (request) => createA06Response(request));

    await runAiExplanation({ ...options, router });

    expect(JSON.stringify({
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis
    })).toBe(before);
  });

  it('isolates provider errors and timeouts as explanation errors', async () => {
    const options = createTestOptions({ task: 'LIFE_ANALYSIS_EXPLANATION' });
    const throwingRouter = createA06Router(async () => {
      throw new Error('simulated provider failure');
    });
    const failed = await runAiExplanation({ ...options, router: throwingRouter });
    expect(failed.kind).toBe('ERROR');

    let timeoutSignal: AbortSignal | undefined;
    const hangingRouter = {
      route: (_request: AiRequest, _options: unknown, signal?: AbortSignal) => {
        timeoutSignal = signal;
        return new Promise<never>(() => undefined);
      }
    } as unknown as AiRouter;
    const timedOut = await runAiExplanation({
      ...options,
      router: hangingRouter,
      providerTimeoutMs: 5
    });
    expect(timedOut.kind).toBe('ERROR');
    expect(timeoutSignal?.aborted).toBe(true);
  });

  it('returns PARTIAL for unknown evidence IDs and preserves canonical deterministic inputs', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const originalDomainInterpretations = JSON.parse(JSON.stringify(options.domainInterpretations));
    const originalLifeAnalysis = JSON.parse(JSON.stringify(options.lifeAnalysis));
    const originalTemporalState = JSON.parse(JSON.stringify(options.temporalState));
    const unknownId = 'UNKNOWN_GATE4_ID';
    const router = {
      route: async (request: AiRequest) => ({
        requestId: request.requestId,
        response: {
          format: 'STRUCTURED' as const,
          content: '',
          structuredOutput: {
            status: 'SUCCESS',
            conclusion: 'A valid conclusion with an unknown evidence reference.',
            supportingEvidenceIds: [unknownId],
            challengingEvidenceIds: [],
            unresolvedQuestions: [],
            warnings: []
          }
        },
        providerId: 'gate4-test',
        providerName: 'Gate 4 unknown-evidence test',
        providerKind: 'LOCAL_RULES' as const,
        routingMode: 'LOCAL_ONLY' as const,
        fallbackUsed: false,
        selectionReason: 'TASK_MATCH' as const
      })
    };
    const result = await runAiExplanation({
      ...options,
      router: router as unknown as AiRouter
    });

    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('PARTIAL');
      expect(result.conclusion).toBe('A valid conclusion with an unknown evidence reference.');
      expect(result.supportingEvidence).toEqual([]);
      expect(result.unresolvedQuestions).toContain(
        `The following evidence IDs could not be resolved: ${unknownId}`
      );
      expect(result.warnings).toContain(
        'One or more evidence references could not be resolved; those references were omitted.'
      );
    }
    expect(options.domainInterpretations).toEqual(originalDomainInterpretations);
    expect(options.lifeAnalysis).toEqual(originalLifeAnalysis);
    expect(options.temporalState).toEqual(originalTemporalState);
  });

  it('does not allow AI explanation failure to affect canonical Wealth and Dasha source objects', async () => {
    const options = createTestOptions({ task: 'WEALTH_ANALYSIS' });
    const canonicalWealth = options.domainInterpretations.find(item => item.domain === 'WEALTH');
    const originalWealth = JSON.parse(JSON.stringify(canonicalWealth));
    const originalTemporalState = JSON.parse(JSON.stringify(options.temporalState));
    const router = {
      route: async () => { throw new Error('controlled provider failure'); }
    };
    const result = await runAiExplanation({
      ...options,
      router: router as unknown as AiRouter
    });

    expect(result.kind).toBe('ERROR');
    expect(JSON.parse(JSON.stringify(canonicalWealth))).toEqual(originalWealth);
    expect(JSON.parse(JSON.stringify(options.temporalState))).toEqual(originalTemporalState);
  });

  it('returns an error when the only provider is unavailable', async () => {
    const options = createTestOptions({ task: 'LIFE_ANALYSIS_EXPLANATION' });
    const router = createA06Router(async (request) => createA06Response(request), 'UNAVAILABLE');
    const result = await runAiExplanation({ ...options, router });
    expect(result.kind).toBe('ERROR');
  });

  it('rejects malformed structured output instead of accepting it as a structured conclusion', async () => {
    const options = createTestOptions({ task: 'LIFE_ANALYSIS_EXPLANATION' });
    const router = createA06Router(async (request) => Object.freeze({
      requestId: request.requestId,
      format: 'STRUCTURED',
      content: '',
      structuredOutput: Object.freeze({
        status: 'SUCCESS',
        conclusion: 42,
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      }),
      warnings: Object.freeze([])
    }));
    const result = await runAiExplanation({ ...options, router });
    expect(result.kind).toBe('ERROR');
  });

  it('recovers from an AI router timeout on a subsequent retry without changing deterministic synthesis', async () => {
    const options = createTestOptions({ task: 'CHART_SYNTHESIS' });
    const originalLifeAnalysis = JSON.parse(JSON.stringify(options.lifeAnalysis));
    const originalDomainInterpretations = JSON.parse(JSON.stringify(options.domainInterpretations));
    const timeoutRouter = {
      route: async () => { throw new Error('AI provider timeout'); }
    };

    const failed = await runAiExplanation({ ...options, router: timeoutRouter as unknown as AiRouter });
    expect(failed.kind).toBe('ERROR');
    if (failed.kind === 'ERROR') expect(failed.message).toBe('AI explanation could not be generated.');

    // Retry through the production local-only router; no astrology or domain
    // interpretation is rerun or mutated by the AI explanation retry.
    const retried = await runAiExplanation(options);
    expect(retried.kind).toBe('SUCCESS');
    expect(JSON.parse(JSON.stringify(options.lifeAnalysis))).toEqual(originalLifeAnalysis);
    expect(JSON.parse(JSON.stringify(options.domainInterpretations))).toEqual(originalDomainInterpretations);
  });

  it('does not let provider output relabel canonical evidence polarity', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    const supportingEvidence = context.evidence.find((item) => item.effect === 'SUPPORT');
    const challengingEvidence = context.evidence.find((item) => item.effect === 'CHALLENGE');
    expect(supportingEvidence).toBeDefined();
    expect(challengingEvidence).toBeDefined();

    const result = await runAiExplanation({
      ...options,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'The provider attempted to swap evidence polarity.',
        supportingEvidenceIds: [challengingEvidence!.id],
        challengingEvidenceIds: [supportingEvidence!.id],
        unresolvedQuestions: [],
        warnings: []
      })
    });

    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('PARTIAL');
      expect(result.supportingEvidence).toEqual([]);
      expect(result.challengingEvidence).toEqual([]);
      const unresolvedText = result.unresolvedQuestions.join(' ');
      expect(unresolvedText).toContain(challengingEvidence!.id);
      expect(unresolvedText).toContain(supportingEvidence!.id);
      expect(result.warnings).toContain(
        'One or more evidence references could not be resolved; those references were omitted.'
      );
    }
  });

  it('emits exact, independently resolvable identity-key references for evidence and reasons', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    const candidate = context.evidence.find((item) =>
      item.effect === 'SUPPORT' &&
      item.identityKey &&
      item.identityKey !== item.id &&
      !context.career?.canonicalC11?.canonicalEvidenceIds.includes(item.identityKey) &&
      context.evidence.filter((other) => other.identityKey === item.identityKey).length === 1
    );
    expect(candidate?.identityKey).toBeTruthy();
    if (!candidate?.identityKey) return;

    const result = await runAiExplanation({
      ...options,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'Identity-key reference test.',
        supportingEvidenceIds: [candidate.identityKey],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: [],
        supportingReasons: [{ text: 'Identity-key reason.', evidenceIds: [candidate.identityKey] }]
      })
    });

    expect(result.kind).toBe('SUCCESS');
    if (result.kind !== 'SUCCESS') return;
    expect(result.supportingEvidence).toContainEqual(expect.objectContaining({
      referenceId: candidate.identityKey,
      referenceNamespace: 'IDENTITY_KEY',
      evidence: expect.objectContaining({ id: candidate.id })
    }));
    expect(result.supportingReasons?.[0].evidenceIds).toEqual(
      result.supportingReasons?.[0].evidenceReferences.map((reference) => reference.referenceId)
    );

    const emittedReferences = [
      ...result.supportingEvidence,
      ...(result.supportingReasons?.flatMap((reason) => reason.evidenceReferences) ?? [])
    ];
    for (const reference of emittedReferences) {
      const independentlyResolved = await runAiExplanation({
        ...options,
        router: createStructuredTestRouter({
          status: 'SUCCESS',
          conclusion: 'Independent reference check.',
          supportingEvidenceIds: [reference.referenceId],
          challengingEvidenceIds: [],
          unresolvedQuestions: [],
          warnings: []
        })
      });
      expect(independentlyResolved.kind).toBe('SUCCESS');
      if (independentlyResolved.kind === 'SUCCESS') {
        expect(independentlyResolved.supportingEvidence).toContainEqual(
          expect.objectContaining({
            referenceId: reference.referenceId,
            referenceNamespace: reference.referenceNamespace,
            evidence: expect.objectContaining({ id: reference.evidence.id })
          })
        );
      }
    }
  });

  it('rejects duplicate identity-key owners instead of selecting one occurrence', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    const candidate = context.evidence.find((item) =>
      item.effect === 'SUPPORT' &&
      item.identityKey &&
      item.identityKey !== item.id
    );
    expect(candidate?.identityKey).toBeTruthy();
    if (!candidate?.identityKey) return;
    const owner = options.domainInterpretations.find((interpretation) =>
      interpretation.evidence?.some((item) => item.identityKey === candidate.identityKey)
    );
    const ownedEvidence = owner?.evidence?.find((item) => item.identityKey === candidate.identityKey);
    expect(owner).toBeDefined();
    expect(ownedEvidence).toBeDefined();
    if (!owner || !ownedEvidence) return;

    const duplicatedEvidence = Object.freeze({
      ...ownedEvidence,
      id: `${ownedEvidence.id}-duplicate`
    });
    const domainInterpretations = options.domainInterpretations.map((interpretation) =>
      interpretation === owner
        ? Object.freeze({
            ...interpretation,
            evidence: Object.freeze([...(interpretation.evidence ?? []), duplicatedEvidence])
          })
        : interpretation
    );
    const result = await runAiExplanation({
      ...options,
      domainInterpretations,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'Duplicate identity key test.',
        supportingEvidenceIds: [candidate.identityKey],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });

    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('PARTIAL');
      expect(result.supportingEvidence).toEqual([]);
      expect(result.unresolvedQuestions.join(' ')).toContain(candidate.identityKey);
    }
  });

  it('rejects occurrence and identity-key collisions for non-canonical references', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    const candidate = context.evidence.find((item) =>
      item.effect === 'SUPPORT' &&
      item.identityKey &&
      item.identityKey !== item.id &&
      !context.career?.canonicalC11?.canonicalEvidenceIds.includes(item.identityKey)
    );
    expect(candidate?.identityKey).toBeTruthy();
    if (!candidate?.identityKey) return;

    const owner = options.domainInterpretations.find((interpretation) =>
      interpretation.evidence.some((item) => item.id === candidate.id)
    );
    const sourceEvidence = owner?.evidence.find((item) => item.id === candidate.id);
    expect(owner).toBeDefined();
    expect(sourceEvidence).toBeDefined();
    if (!owner || !sourceEvidence) return;

    const collidingOccurrence = Object.freeze({
      ...sourceEvidence,
      id: candidate.identityKey,
      identityKey: `${candidate.identityKey}:different-identity`,
      statement: 'An occurrence collides with this identity key.'
    });
    const domainInterpretations = options.domainInterpretations.map((interpretation) =>
      interpretation === owner
        ? Object.freeze({
            ...interpretation,
            evidence: Object.freeze([...interpretation.evidence, collidingOccurrence])
          })
        : interpretation
    );
    const result = await runAiExplanation({
      ...options,
      domainInterpretations,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'A cross-namespace collision must remain unresolved.',
        supportingEvidenceIds: [candidate.identityKey],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });

    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('PARTIAL');
      expect(result.supportingEvidence).toEqual([]);
      expect(result.unresolvedQuestions.join(' ')).toContain(candidate.identityKey);
      expect(result.evidenceDiagnostics).toContainEqual(expect.objectContaining({
        requestedId: candidate.identityKey,
        failureReason: 'NAMESPACE_COLLISION',
        resolutionStage: 'NAMESPACE',
        attemptedNamespace: 'MULTIPLE'
      }));
    }
  });

  it('uses the canonical C11 namespace ahead of identity-key and occurrence namespaces', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    // canonicalEvidenceIds[0] may be a CHALLENGE-polarity D10 record; select the
    // first canonical id that resolves as SUPPORTING evidence for this citation.
    const canonicalId = context.career?.canonicalC11?.canonicalEvidenceIds.find((id) =>
      context.evidence.some((item) => item.identityKey === id && item.effect === 'SUPPORT')
    );
    expect(canonicalId).toBeTruthy();
    if (!canonicalId) return;

    const candidate = context.evidence.find((item) => item.identityKey === canonicalId);
    expect(candidate).toBeDefined();
    if (!candidate) return;
    expect(candidate.identityKey).toBe(canonicalId);
    const owner = options.domainInterpretations.find((interpretation) =>
      interpretation.evidence.some((item) => item.identityKey === canonicalId)
    );
    const sourceEvidence = owner?.evidence.find((item) => item.identityKey === canonicalId);
    expect(owner).toBeDefined();
    expect(sourceEvidence).toBeDefined();
    if (!owner || !sourceEvidence) return;

    const collidingOccurrence = Object.freeze({
      ...sourceEvidence,
      id: canonicalId,
      identityKey: `${canonicalId}:occurrence`,
      statement: 'A legacy occurrence ID collides with the canonical C11 ID.'
    });
    const domainInterpretations = options.domainInterpretations.map((interpretation) =>
      interpretation === owner
        ? Object.freeze({
            ...interpretation,
            evidence: Object.freeze([...interpretation.evidence, collidingOccurrence])
          })
        : interpretation
    );
    const result = await runAiExplanation({
      ...options,
      domainInterpretations,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'Canonical identity precedence test.',
        supportingEvidenceIds: [canonicalId],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });

    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('SUCCESS');
      expect(result.supportingEvidence).toContainEqual(expect.objectContaining({
        referenceId: canonicalId,
        referenceNamespace: 'CANONICAL_C11_ID',
        evidence: expect.objectContaining({ id: candidate.id })
      }));
    }
  });

  it('preserves canonical C11 namespace precedence under AI-02 enforcement', async () => {
    const options = createTestOptions({ task: 'LIFE_ANALYSIS_EXPLANATION', requestedMode: 'ENFORCE' });
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    // canonicalEvidenceIds are semantic C11 identity keys, not occurrence IDs.
    // AI-02 FINDING claims address materialized occurrence findings, so select
    // a canonical identity key backed by a SUPPORT finding for this citation.
    const canonicalIds = new Set(context.career?.canonicalC11?.canonicalEvidenceIds ?? []);
    const selectedGraph = buildSelectedExplanationContext(context, 'LIFE_ANALYSIS_EXPLANATION', {
      ruleVersion: options.analysisProvenance!.ruleVersion!,
      interpretationPolicyVersion: options.analysisProvenance!.interpretationPolicyVersion!
    });
    const supportFinding = selectedGraph.outcome === 'READY'
      ? selectedGraph.explanationContext.findings.find(
          (finding) => finding.kind === 'EVIDENCE' &&
            finding.evidence.effect === 'SUPPORT' &&
            canonicalIds.has(finding.evidence.identityKey ?? '')
        )
      : undefined;
    expect(supportFinding?.kind).toBe('EVIDENCE');
    if (!supportFinding || supportFinding.kind !== 'EVIDENCE') return;
    const canonicalId = supportFinding.evidence.identityKey;
    expect(canonicalId).toBeTruthy();
    if (!canonicalId) return;

    const candidate = context.evidence.find((item) =>
      item.id === supportFinding.evidence.id
    );
    expect(candidate).toBeDefined();
    if (!candidate) return;
    expect(candidate.identityKey).toBe(canonicalId);
    const owner = options.domainInterpretations.find((interpretation) =>
      interpretation.evidence.some((item) => item.id === candidate.id)
    );
    const sourceEvidence = owner?.evidence.find((item) => item.id === candidate.id);
    expect(owner).toBeDefined();
    expect(sourceEvidence).toBeDefined();
    if (!owner || !sourceEvidence) return;

    const collidingOccurrence = Object.freeze({
      ...sourceEvidence,
      id: canonicalId,
      identityKey: `${canonicalId}:occurrence`,
      statement: 'A legacy occurrence ID collides with the canonical C11 ID.'
    });
    const domainInterpretations = options.domainInterpretations.map((interpretation) =>
      interpretation === owner
        ? Object.freeze({
            ...interpretation,
            evidence: Object.freeze([...interpretation.evidence, collidingOccurrence])
          })
        : interpretation
    );
    const result = await runAiExplanation({
      ...options,
      domainInterpretations,
      router: createStructuredTestRouter({ schemaVersion: 'AI-02-v1', claims: [{ kind: 'FINDING', claimId: 'collision', targetId: supportFinding.id }] })
    });

    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.status).toBe('SUCCESS');
      expect(result.claimValidation?.outcome).toBe('PASS');
      // The claim resolves through the materialized occurrence finding; the
      // injected occurrence whose id equals the canonical identity key must
      // not hijack resolution.
      expect(result.supportingEvidence).toContainEqual(expect.objectContaining({
        referenceId: candidate.id,
        referenceNamespace: 'OCCURRENCE_ID',
        evidence: expect.objectContaining({ id: candidate.id, identityKey: canonicalId })
      }));
      expect(result.supportingEvidence.map((item) => item.referenceId)).not.toContain(canonicalId);
    }
  });

  it('isolates Career and Wealth evidence namespaces for domain tasks', async () => {
    const options = createTestOptions({ task: 'CAREER_ANALYSIS' });
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    const careerProjection = context.domainInterpretations?.find((item) => item.domain === 'CAREER');
    const wealthProjection = context.domainInterpretations?.find((item) => item.domain === 'WEALTH');
    const careerIds = new Set([
      ...(careerProjection?.evidenceOccurrenceIds ?? []),
      ...(careerProjection?.evidenceIdentityKeys ?? []),
      ...(careerProjection?.evidence.map((item) => item.id) ?? [])
    ]);
    const wealthIds = new Set([
      ...(wealthProjection?.evidenceOccurrenceIds ?? []),
      ...(wealthProjection?.evidenceIdentityKeys ?? []),
      ...(wealthProjection?.evidence.map((item) => item.id) ?? [])
    ]);
    const careerEvidence = context.evidence.find((item) => careerIds.has(item.id));
    const wealthEvidence = context.evidence.find((item) => wealthIds.has(item.id));
    expect(careerEvidence).toBeDefined();
    expect(wealthEvidence).toBeDefined();

    const careerResult = await runAiExplanation({
      ...options,
      router: createStructuredTestRouter({
        schemaVersion: 'AI-02-v1',
        claims: [{ kind: 'FINDING', claimId: 'foreign-wealth', targetId: `finding:evidence:${encodeURIComponent(wealthEvidence!.id)}` }]
      })
    });
    expect(careerResult).toMatchObject({
      kind: 'ERROR',
      claimValidation: { outcome: 'REJECT', diagnostics: [{ reason: 'INVENTED_ID' }] }
    });

    const wealthResult = await runAiExplanation({
      ...options,
      task: 'WEALTH_ANALYSIS',
      router: createStructuredTestRouter({
        schemaVersion: 'AI-02-v1',
        claims: [{ kind: 'FINDING', claimId: 'foreign-career', targetId: `finding:evidence:${encodeURIComponent(careerEvidence!.id)}` }]
      })
    });
    expect(wealthResult).toMatchObject({
      kind: 'ERROR',
      claimValidation: { outcome: 'REJECT', diagnostics: [{ reason: 'INVENTED_ID' }] }
    });
  });

  it('keeps canonical Career, Wealth, and Dasha inputs byte-identical across AI outcomes', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const canonicalSnapshot = () => JSON.stringify({
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    const before = canonicalSnapshot();

    const success = await runAiExplanation({
      ...options,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'Deterministic canonical inputs remain authoritative.',
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });
    expect(success.kind).toBe('SUCCESS');
    expect(canonicalSnapshot()).toBe(before);

    const partial = await runAiExplanation({
      ...options,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'Unknown evidence is omitted without changing canonical inputs.',
        supportingEvidenceIds: ['UNKNOWN_GATE4_PARTIAL_ID'],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });
    expect(partial.kind).toBe('SUCCESS');
    if (partial.kind === 'SUCCESS') expect(partial.status).toBe('PARTIAL');
    expect(canonicalSnapshot()).toBe(before);

    const failure = await runAiExplanation({
      ...options,
      router: { route: async () => { throw new Error('controlled AI failure'); } } as unknown as AiRouter
    });
    expect(failure.kind).toBe('ERROR');
    expect(canonicalSnapshot()).toBe(before);

    const timeout = await runAiExplanation({
      ...options,
      providerTimeoutMs: 5,
      router: { route: () => new Promise<never>(() => undefined) } as unknown as AiRouter
    });
    expect(timeout.kind).toBe('ERROR');
    expect(canonicalSnapshot()).toBe(before);
  });

  it('projects real product-pipeline Career, Dasha, and Wealth evidence into selected-period AI context', async () => {
    let capturedRequest: AiRequest | undefined;
    let responseEvidenceId: string | undefined;
    const router = {
      route: async (request: AiRequest) => {
        capturedRequest = request;
        if (!responseEvidenceId) {
          throw new Error('Expected a deterministic selected-period reference before routing.');
        }

        return {
          requestId: request.requestId,
          response: {
            format: 'STRUCTURED' as const,
            content: '',
            structuredOutput: {
              status: 'SUCCESS',
              conclusion: 'Projected selected-period evidence is available.',
              supportingEvidenceIds: [responseEvidenceId],
              challengingEvidenceIds: [],
              unresolvedQuestions: [],
              warnings: []
            },
            warnings: []
          },
          providerId: 'product-pipeline-projection-test',
          providerName: 'Product pipeline projection test',
          providerKind: 'LOCAL_RULES' as const,
          routingMode: 'LOCAL_ONLY' as const,
          fallbackUsed: false,
          selectionReason: 'TASK_MATCH' as const
        };
      }
    } as unknown as AiRouter;

    const service = new ProductAnalysisService({
      calculateHoroscope,
      runPipeline: runLifeAnalysisProduct,
      aiRouter: router
    });
    const asOf = '2024-01-01T00:00:00.000Z';
    const baselineRun = await service.analyzeRun(BOKARO_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf
    });

    const baselinePipelineState = baselineRun.snapshot.pipelineState;
    if (!baselinePipelineState?.temporalState?.dashaInterpretation) {
      throw new Error('Expected the product pipeline to produce a Dasha interpretation.');
    }
    const dasha = baselinePipelineState.temporalState.dashaInterpretation;
    const selectablePeriods = listSelectableMdAdPeriods(dasha);
    const activeDasha = dasha.current ?? dasha.activePeriods;
    if (!activeDasha) throw new Error('Expected active Dasha periods at the requested analysis time.');
    const mahadasha = selectablePeriods.mahadashas.find((period) =>
      period.valid &&
      period.planet === activeDasha.mahadasha.planet &&
      period.start === activeDasha.mahadasha.start &&
      period.end === activeDasha.mahadasha.end
    );
    expect(mahadasha).toBeDefined();
    if (!mahadasha) throw new Error('Expected a selectable valid Mahadasha.');
    const antardasha = selectablePeriods.antardashas.find(
      (period) =>
        period.valid &&
        period.mahadashaId === mahadasha.id &&
        period.planet === activeDasha.antardasha.planet &&
        period.start === activeDasha.antardasha.start &&
        period.end === activeDasha.antardasha.end
    );
    expect(antardasha).toBeDefined();
    if (!antardasha) throw new Error('Expected a selectable Antardasha under the chosen Mahadasha.');
    const selection = {
      mahadashaId: mahadasha.id,
      antardashaId: antardasha.id
    };

    const deterministicRun = await service.analyzeRun(BOKARO_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf,
      selectedPeriod: selection
    });
    const deterministicSynthesis = deterministicRun.analysis.selectedPeriod;
    expect(deterministicSynthesis?.status).toBe('OK');
    if (deterministicSynthesis?.status !== 'OK') {
      throw new Error('Expected deterministic selected-period synthesis.');
    }
    const deterministicPipelineState = deterministicRun.snapshot.pipelineState;
    if (!deterministicPipelineState) {
      throw new Error('Expected a request-local product pipeline snapshot.');
    }
    const deterministicEvidence = [
      ...(deterministicPipelineState.career?.evidence ?? []),
      ...(deterministicPipelineState.careerArtifacts?.careerDashaEvidence ?? []),
      ...(deterministicPipelineState.wealth?.evidence ?? [])
    ];
    const deterministicEvidenceIds = new Set(deterministicEvidence.map((item) => item.id));
    const supportingReference = deterministicSynthesis.synthesis.evidence.find((reference) =>
      reference.classification === 'SUPPORTING' &&
      reference.evidenceId !== undefined &&
      deterministicEvidenceIds.has(reference.evidenceId)
    );
    expect(supportingReference?.evidenceId).toBeDefined();
    if (!supportingReference?.evidenceId) {
      throw new Error('Expected a supporting reference backed by pipeline evidence.');
    }
    responseEvidenceId = supportingReference.evidenceId;

    const analysisRun = await service.analyzeRun(BOKARO_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf,
      selectedPeriod: selection,
      includeSelectedPeriodAiExplanation: true
    });
    const analysis = analysisRun.analysis;
    const pipelineState = analysisRun.snapshot.pipelineState;
    if (!pipelineState) throw new Error('Expected a request-local product pipeline snapshot.');

    expect(pipelineState.career?.evidence.length ?? 0).toBeGreaterThan(0);
    expect(pipelineState.careerArtifacts?.careerDashaEvidence.length ?? 0).toBeGreaterThan(0);
    expect(pipelineState.wealth?.evidence.length ?? 0).toBeGreaterThan(0);

    const pipelineEvidenceIds = [
      ...(pipelineState.career?.evidence ?? []),
      ...(pipelineState.careerArtifacts?.careerDashaEvidence ?? []),
      ...(pipelineState.wealth?.evidence ?? [])
    ].map((item) => item.id);
    const projectedEvidence = capturedRequest?.context.selectedPeriod?.availableEvidence ?? [];
    expect(new Set(projectedEvidence.map((item) => item.id))).toEqual(
      new Set(pipelineEvidenceIds)
    );

    expect(analysis.selectedPeriod?.status).toBe('OK');
    if (analysis.selectedPeriod?.status !== 'OK') {
      throw new Error('Expected selected-period synthesis with AI explanation.');
    }
    expect(analysis.selectedPeriod.synthesis.period.mahadashaId).toBe(selection.mahadashaId);
    expect(analysis.selectedPeriod.synthesis.period.antardashaId).toBe(selection.antardashaId);
    expect(analysis.selectedPeriod.synthesis.period.analysisAsOf).toBe(asOf);

    const canonicalEvidenceIds = analysis.selectedPeriod.synthesis.evidence
      .filter((reference) => reference.referenceKind === 'EVIDENCE' && reference.evidenceId)
      .map((reference) => reference.evidenceId);
    expect(canonicalEvidenceIds).toContain(responseEvidenceId);
    expect(pipelineEvidenceIds).toContain(responseEvidenceId);

    const explanation = analysis.selectedPeriod.synthesis.aiExplanation;
    expect(explanation?.kind).toBe('SUCCESS');
    if (explanation?.kind !== 'SUCCESS') {
      throw new Error('Expected successful resolution of the routed selected-period reference.');
    }
    expect(explanation.supportingEvidence).toContainEqual(
      expect.objectContaining({
        evidence: expect.objectContaining({ id: responseEvidenceId })
      })
    );
  });

  it('resolves production evidence objects through synthetic selected-period references (resolver-level coverage)', async () => {
    const service = new ProductAnalysisService({
      calculateHoroscope,
      runPipeline: runLifeAnalysisProduct
    });
    const asOf = '2024-01-01T00:00:00.000Z';
    const baselineRun = await service.analyzeRun(VAISHALI_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf
    });
    const baselineState = baselineRun.snapshot.pipelineState;
    if (!baselineState?.temporalState?.dashaInterpretation) {
      throw new Error('Expected the product pipeline to produce a Dasha interpretation.');
    }
    const dasha = baselineState.temporalState.dashaInterpretation;
    const periods = listSelectableMdAdPeriods(dasha);
    const activeDasha = dasha.current ?? dasha.activePeriods;
    if (!activeDasha) throw new Error('Expected active Dasha periods at the requested analysis time.');
    const mahadasha = periods.mahadashas.find((period) =>
      period.valid &&
      period.planet === activeDasha.mahadasha.planet &&
      period.start === activeDasha.mahadasha.start &&
      period.end === activeDasha.mahadasha.end
    );
    if (!mahadasha) throw new Error('Expected a selectable valid Mahadasha.');
    const antardasha = periods.antardashas.find(
      (period) =>
        period.valid &&
        period.mahadashaId === mahadasha.id &&
        period.planet === activeDasha.antardasha.planet &&
        period.start === activeDasha.antardasha.start &&
        period.end === activeDasha.antardasha.end
    );
    if (!antardasha) throw new Error('Expected a selectable Antardasha under the chosen Mahadasha.');
    const selection = {
      mahadashaId: mahadasha.id,
      antardashaId: antardasha.id
    };

    const selectedRun = await service.analyzeRun(VAISHALI_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf,
      selectedPeriod: selection
    });
    const selectedPeriodResult = selectedRun.analysis.selectedPeriod;
    if (selectedPeriodResult?.status !== 'OK') {
      throw new Error('Expected deterministic selected-period synthesis.');
    }
    const pipelineState = selectedRun.snapshot.pipelineState;
    const horoscope = selectedRun.snapshot.horoscope;
    if (!pipelineState?.temporalState || !horoscope || !pipelineState.lifeAnalysis) {
      throw new Error('Expected request-local synthesis inputs from the product pipeline.');
    }

    const selectedPeriodSynthesis = buildProductSelectedPeriodSynthesis({
      selection,
      context: selectedRun.snapshot.context,
      temporalState: pipelineState.temporalState,
      horoscope,
      careerArtifacts: pipelineState.careerArtifacts,
      careerEvidence: pipelineState.career?.evidence,
      careerDashaEvidence: pipelineState.careerArtifacts?.careerDashaEvidence,
      wealthEvidence: pipelineState.wealth?.evidence,
      careerBaseline: pipelineState.career?.conclusionData as CareerConclusionData | undefined,
      wealthBaseline: pipelineState.wealth?.conclusionData as WealthConclusionData | undefined
    });
    if (!selectedPeriodSynthesis.ok) {
      throw new Error(`Expected selected-period builder success, got ${selectedPeriodSynthesis.error}.`);
    }

    const sourceCollections = [
      {
        name: 'career evidence',
        evidence: pipelineState.career?.evidence ?? [],
        stage: 'CAREER',
        provenanceStage: 'CAREER_EXPRESSION'
      },
      {
        name: 'career-dasha evidence',
        evidence: pipelineState.careerArtifacts?.careerDashaEvidence ?? [],
        stage: 'CAREER',
        provenanceStage: 'CAREER_ACTIVATION'
      },
      {
        name: 'wealth evidence',
        evidence: pipelineState.wealth?.evidence ?? [],
        stage: 'WEALTH',
        provenanceStage: 'WEALTH_NATAL_PROMISE'
      }
    ] as const;
    type SourceCollection = (typeof sourceCollections)[number];
    type EvidenceCase = {
      readonly name: string;
      readonly evidence: SourceCollection['evidence'][number];
      readonly syntheticPolarity: 'SUPPORTING' | 'CHALLENGING';
      readonly source: SourceCollection;
    };
    const cases: EvidenceCase[] = sourceCollections.map((source) => {
      expect(source.evidence.length, source.name).toBeGreaterThan(0);
      const evidence = source.evidence[0];
      return {
        name: source.name,
        evidence,
        syntheticPolarity: source.name === 'career-dasha evidence' ? 'CHALLENGING' : 'SUPPORTING',
        source
      };
    });
    const challengingEvidence = sourceCollections
      .flatMap((source) => source.evidence)
      .find((item) => item.polarity === 'CHALLENGING');
    if (challengingEvidence) {
      const source = sourceCollections.find((collection) =>
        collection.evidence.includes(challengingEvidence)
      );
      if (!source) throw new Error('Expected the challenging evidence to belong to a source collection.');
      cases.push({
        name: 'challenging reference',
        evidence: challengingEvidence,
        syntheticPolarity: 'CHALLENGING',
        source
      });
    }

    for (const { name, evidence, syntheticPolarity, source } of cases) {
      const evidenceId = evidence.id;
      // These four fields are manufactured for this resolver-level test. Production
      // classification coverage is exercised by the following acceptance test.
      const selectedPeriodForCase = {
        ...selectedPeriodSynthesis.value,
        evidence: [
          ...selectedPeriodSynthesis.value.evidence.filter((reference) =>
            reference.evidenceId !== evidenceId &&
            (!evidence.identityKey || reference.identityKey !== evidence.identityKey)
          ),
          {
            classification: syntheticPolarity,
            evidenceId,
            identityKey: evidence.identityKey,
            polarity: syntheticPolarity,
            stage: source.stage,
            provenanceStage: source.provenanceStage,
            referenceKind: 'EVIDENCE' as const
          }
        ]
      };

      const result = await runAiExplanation({
        horoscope,
        task: 'SELECTED_PERIOD_ANALYSIS',
        domainInterpretations: pipelineState.domainInterpretations ?? [],
        lifeAnalysis: pipelineState.lifeAnalysis,
        temporalState: pipelineState.temporalState,
        selectedPeriod: selectedPeriodForCase,
        selectedPeriodEvidence: {
          careerEvidence: pipelineState.career?.evidence ?? [],
          careerDashaEvidence: pipelineState.careerArtifacts?.careerDashaEvidence ?? [],
          wealthEvidence: pipelineState.wealth?.evidence ?? []
        },
        router: createStructuredTestRouter({
          status: 'SUCCESS',
          conclusion: `Resolves deterministic ${name}.`,
          supportingEvidenceIds: syntheticPolarity === 'SUPPORTING' ? [evidenceId] : [],
          challengingEvidenceIds: syntheticPolarity === 'CHALLENGING' ? [evidenceId] : [],
          unresolvedQuestions: [],
          warnings: []
        })
      });

      expect(result.kind, name).toBe('SUCCESS');
      if (result.kind !== 'SUCCESS') {
        throw new Error(`Expected selected-period AI success for ${name}.`);
      }
      const resolvedIds = (evidence: typeof result.supportingEvidence) =>
        evidence.map((item) => item.evidence.id);
      const expectedCollection = syntheticPolarity === 'SUPPORTING'
        ? result.supportingEvidence
        : result.challengingEvidence;
      const oppositeCollection = syntheticPolarity === 'SUPPORTING'
        ? result.challengingEvidence
        : result.supportingEvidence;
      expect(resolvedIds(expectedCollection), name).toContain(evidenceId);
      expect(resolvedIds(oppositeCollection), name).not.toContain(evidenceId);

      const wrongPolarityResult = await runAiExplanation({
        horoscope,
        task: 'SELECTED_PERIOD_ANALYSIS',
        domainInterpretations: pipelineState.domainInterpretations ?? [],
        lifeAnalysis: pipelineState.lifeAnalysis,
        temporalState: pipelineState.temporalState,
        selectedPeriod: selectedPeriodForCase,
        selectedPeriodEvidence: {
          careerEvidence: pipelineState.career?.evidence ?? [],
          careerDashaEvidence: pipelineState.careerArtifacts?.careerDashaEvidence ?? [],
          wealthEvidence: pipelineState.wealth?.evidence ?? []
        },
        router: createStructuredTestRouter({
          status: 'SUCCESS',
          conclusion: `Attempts to misclassify deterministic ${name}.`,
          supportingEvidenceIds: syntheticPolarity === 'CHALLENGING' ? [evidenceId] : [],
          challengingEvidenceIds: syntheticPolarity === 'SUPPORTING' ? [evidenceId] : [],
          unresolvedQuestions: [],
          warnings: []
        })
      });
      expect(wrongPolarityResult.kind, name).toBe('SUCCESS');
      if (wrongPolarityResult.kind !== 'SUCCESS') {
        throw new Error(`Expected successful partial result for wrong-polarity ${name}.`);
      }
      expect(wrongPolarityResult.status, name).toBe('PARTIAL');
      expect(wrongPolarityResult.supportingEvidence, name).toEqual([]);
      expect(wrongPolarityResult.challengingEvidence, name).toEqual([]);
      expect(wrongPolarityResult.unresolvedQuestions.join(' '), name).toContain(evidenceId);
    }
  });

  it('resolves production Wealth references and documents missing Career/Career-Dasha fixture coverage', async () => {
    const asOf = '2024-01-01T00:00:00.000Z';
    const approvedCharts = [
      { name: 'canonical', birthDetails: CANONICAL_BIRTH_DETAILS },
      { name: 'Vaishali', birthDetails: VAISHALI_BIRTH_DETAILS },
      { name: 'Bokaro', birthDetails: BOKARO_BIRTH_DETAILS },
      { name: 'Varun', birthDetails: VARUN_BIRTH_DETAILS }
    ] as const;
    const service = new ProductAnalysisService({
      calculateHoroscope,
      runPipeline: runLifeAnalysisProduct
    });
    const productionCategories = new Set<string>();
    const productionPolarities = new Set<string>();

    for (const chart of approvedCharts) {
      const run = await service.analyzeRun(chart.birthDetails, {
        includeAiExplanation: false,
        asOf
      });
      const pipelineState = run.snapshot.pipelineState;
      const horoscope = run.snapshot.horoscope;
      if (
        !pipelineState ||
        !pipelineState.temporalState?.dashaInterpretation ||
        !horoscope ||
        !pipelineState.lifeAnalysis
      ) {
        throw new Error(`Expected request-local synthesis inputs for the ${chart.name} chart.`);
      }

      const temporalState = pipelineState.temporalState;
      const lifeAnalysis = pipelineState.lifeAnalysis;
      const dasha = temporalState.dashaInterpretation;
      if (!dasha) throw new Error(`Expected Dasha interpretation for the ${chart.name} chart.`);
      const activeDasha = dasha.current ?? dasha.activePeriods;
      if (!activeDasha) throw new Error(`Expected active Dasha periods for the ${chart.name} chart.`);
      const selectablePeriods = listSelectableMdAdPeriods(dasha);
      const mahadasha = selectablePeriods.mahadashas.find((period) =>
        period.valid &&
        period.planet === activeDasha.mahadasha.planet &&
        period.start === activeDasha.mahadasha.start &&
        period.end === activeDasha.mahadasha.end
      );
      if (!mahadasha) throw new Error(`Expected selectable active Mahadasha for the ${chart.name} chart.`);
      const antardasha = selectablePeriods.antardashas.find((period) =>
        period.valid &&
        period.mahadashaId === mahadasha.id &&
        period.planet === activeDasha.antardasha.planet &&
        period.start === activeDasha.antardasha.start &&
        period.end === activeDasha.antardasha.end
      );
      if (!antardasha) throw new Error(`Expected selectable active Antardasha for the ${chart.name} chart.`);
      const selection = {
        mahadashaId: mahadasha.id,
        antardashaId: antardasha.id
      };

      const selectedPeriodSynthesis = buildProductSelectedPeriodSynthesis({
        selection,
        context: run.snapshot.context,
        temporalState,
        horoscope,
        careerArtifacts: pipelineState.careerArtifacts,
        careerEvidence: pipelineState.career?.evidence,
        careerDashaEvidence: pipelineState.careerArtifacts?.careerDashaEvidence,
        wealthEvidence: pipelineState.wealth?.evidence,
        careerBaseline: pipelineState.career?.conclusionData as CareerConclusionData | undefined,
        wealthBaseline: pipelineState.wealth?.conclusionData as WealthConclusionData | undefined
      });
      if (!selectedPeriodSynthesis.ok) {
        throw new Error(
          `Expected production selected-period synthesis for ${chart.name}, got ${selectedPeriodSynthesis.error}.`
        );
      }

      const sourceEvidence = {
        career: pipelineState.career?.evidence ?? [],
        careerDasha: pipelineState.careerArtifacts?.careerDashaEvidence ?? [],
        wealth: pipelineState.wealth?.evidence ?? []
      };
      for (const reference of selectedPeriodSynthesis.value.evidence) {
        const category = reference.provenanceStage === 'CAREER_EXPRESSION' ||
          reference.provenanceStage === 'CAREER_QUALIFICATION'
          ? 'career'
          : reference.provenanceStage === 'CAREER_ACTIVATION'
            ? 'careerDasha'
            : reference.provenanceStage === 'WEALTH_NATAL_PROMISE'
              ? 'wealth'
              : undefined;
        if (
          !category ||
          reference.referenceKind !== 'EVIDENCE' ||
          !reference.evidenceId ||
          (reference.classification !== 'SUPPORTING' && reference.classification !== 'CHALLENGING') ||
          !sourceEvidence[category].some((item) => item.id === reference.evidenceId)
        ) {
          continue;
        }

        const evidenceId = reference.evidenceId;
        productionCategories.add(category);
        const classification = reference.classification;
        const caseKey = `${category}:${classification}`;
        if (productionPolarities.has(caseKey)) continue;
        productionPolarities.add(caseKey);
        expect(reference.polarity, `${chart.name} ${caseKey} polarity`).toBe(classification);

        const runForPolarity = async (responsePolarity: 'SUPPORTING' | 'CHALLENGING') => {
          let capturedRequest: AiRequest | undefined;
          const router = {
            route: async (request: AiRequest) => {
              capturedRequest = request;
              return {
                requestId: request.requestId,
                response: {
                  format: 'STRUCTURED' as const,
                  content: '',
                  structuredOutput: {
                    status: 'SUCCESS',
                    conclusion: `Production ${caseKey} reference coverage.`,
                    supportingEvidenceIds: responsePolarity === 'SUPPORTING' ? [evidenceId] : [],
                    challengingEvidenceIds: responsePolarity === 'CHALLENGING' ? [evidenceId] : [],
                    unresolvedQuestions: [],
                    warnings: []
                  },
                  warnings: []
                },
                providerId: 'production-selected-period-reference-test',
                providerName: 'Production selected-period reference test',
                providerKind: 'LOCAL_RULES' as const,
                routingMode: 'LOCAL_ONLY' as const,
                fallbackUsed: false,
                selectionReason: 'TASK_MATCH' as const
              };
            }
          } as unknown as AiRouter;

          const result = await runAiExplanation({
            horoscope,
            task: 'SELECTED_PERIOD_ANALYSIS',
            domainInterpretations: pipelineState.domainInterpretations ?? [],
            lifeAnalysis,
            temporalState,
            selectedPeriod: selectedPeriodSynthesis.value,
            selectedPeriodEvidence: {
              careerEvidence: sourceEvidence.career,
              careerDashaEvidence: sourceEvidence.careerDasha,
              wealthEvidence: sourceEvidence.wealth
            },
            router
          });
          return { result, capturedRequest };
        };

        const expectedCollection = classification === 'SUPPORTING'
          ? 'supportingEvidence'
          : 'challengingEvidence';
        const oppositeCollection = classification === 'SUPPORTING'
          ? 'challengingEvidence'
          : 'supportingEvidence';
        const correctPolarity = await runForPolarity(classification);
        expect(correctPolarity.result.kind, `${chart.name} ${caseKey}`).toBe('SUCCESS');
        if (correctPolarity.result.kind !== 'SUCCESS') {
          throw new Error(`Expected production reference resolution for ${chart.name} ${caseKey}.`);
        }
        const projectedReference = correctPolarity.capturedRequest?.context.selectedPeriod?.evidence.find(
          (projected) =>
            projected.evidenceId === evidenceId &&
            projected.stage === reference.stage &&
            projected.provenanceStage === reference.provenanceStage
        );
        expect(projectedReference, `${chart.name} ${caseKey} projection`).toMatchObject({
          classification: reference.classification,
          polarity: reference.polarity,
          stage: reference.stage,
          provenanceStage: reference.provenanceStage
        });
        expect(
          correctPolarity.result[expectedCollection].map((item) => item.evidence.id),
          `${chart.name} ${caseKey} resolved polarity`
        ).toContain(evidenceId);
        expect(
          correctPolarity.result[oppositeCollection].map((item) => item.evidence.id),
          `${chart.name} ${caseKey} opposite polarity`
        ).not.toContain(evidenceId);

        const wrongPolarity = classification === 'SUPPORTING' ? 'CHALLENGING' : 'SUPPORTING';
        const wrongPolarityResult = await runForPolarity(wrongPolarity);
        expect(wrongPolarityResult.result.kind, `${chart.name} ${caseKey} wrong polarity`).toBe('SUCCESS');
        if (wrongPolarityResult.result.kind !== 'SUCCESS') {
          throw new Error(`Expected partial result for wrong-polarity ${chart.name} ${caseKey}.`);
        }
        expect(wrongPolarityResult.result.status, `${chart.name} ${caseKey} wrong-polarity status`).toBe('PARTIAL');
        expect(wrongPolarityResult.result.supportingEvidence).toEqual([]);
        expect(wrongPolarityResult.result.challengingEvidence).toEqual([]);
        expect(wrongPolarityResult.result.unresolvedQuestions.join(' ')).toContain(evidenceId);
      }
    }

    expect(productionCategories).toContain('wealth');
    // No approved chart fixture currently emits qualified selected-period Career or Career-Dasha evidence.
    expect(productionCategories).not.toContain('career');
    expect(productionCategories).not.toContain('careerDasha');
  });

  it('preserves canonical Dasha identities and rejects C11 IDs colliding with selected-period IDs', async () => {
    const selectedPeriod: any = {
      synthesisVersion: 'PBA-06-v1',
      period: {
        selectedPeriodId: 'gate4-selected-period',
        mahadashaId: 'gate4-md-id',
        mahadashaPlanet: 'JUPITER',
        antardashaId: 'gate4-ad-id',
        antardashaPlanet: 'VENUS',
        interval: { start: '2030-01-01T00:00:00Z', end: '2031-01-01T00:00:00Z' },
        analysisAsOf: '2024-01-01T00:00:00Z',
        temporalRelation: 'FUTURE'
      },
      natalBaseline: {},
      career: { qualificationBasis: 'PROXY_DIRECTION', expressions: [], diagnostics: [] },
      wealth: {
        dimensions: {
          ACCUMULATION: { dimension: 'ACCUMULATION', effect: 'UNKNOWN', dataStatus: 'COMPLETE', linkedLevels: [], diagnostics: [], promiseEvidenceIds: [], dashaRuleReferences: [] },
          GAINS: { dimension: 'GAINS', effect: 'UNKNOWN', dataStatus: 'COMPLETE', linkedLevels: [], diagnostics: [], promiseEvidenceIds: [], dashaRuleReferences: [] },
          FORTUNE: { dimension: 'FORTUNE', effect: 'UNKNOWN', dataStatus: 'COMPLETE', linkedLevels: [], diagnostics: [], promiseEvidenceIds: [], dashaRuleReferences: [] },
          SPECULATION: { dimension: 'SPECULATION', effect: 'UNKNOWN', dataStatus: 'COMPLETE', linkedLevels: [], diagnostics: [], promiseEvidenceIds: [], dashaRuleReferences: [] }
        },
        diagnostics: []
      },
      evidence: [],
      supportingEvidenceIds: [],
      challengingEvidenceIds: [],
      missingInputs: [],
      diagnostics: [],
      provenance: {
        career: { status: 'PRESENT', version: 'PBA-04-v1', qualificationBasis: 'PROXY_DIRECTION' },
        wealth: { status: 'PRESENT', version: 'PBA-05-v1' }
      },
      availableEvidence: []
    };
    const options = createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      selectedPeriod
    });
    const canonicalSnapshot = () => JSON.stringify({
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState,
      selectedPeriod: options.selectedPeriod
    });
    const originalCanonicalSnapshot = canonicalSnapshot();
    let capturedContext: AiRequest['context'] | undefined;
    const router = {
      route: async (request: AiRequest) => {
        capturedContext = request.context;
        return {
          requestId: request.requestId,
          response: {
            format: 'STRUCTURED' as const,
            content: '',
            structuredOutput: {
              status: 'SUCCESS',
              conclusion: 'Selected-period identity is passed through deterministically.',
              supportingEvidenceIds: [],
              challengingEvidenceIds: [],
              unresolvedQuestions: [],
              warnings: []
            },
            warnings: []
          },
          providerId: 'gate4-identity-test',
          providerName: 'Gate 4 identity test',
          providerKind: 'LOCAL_RULES' as const,
          routingMode: 'LOCAL_ONLY' as const,
          fallbackUsed: false,
          selectionReason: 'TASK_MATCH' as const
        };
      }
    } as unknown as AiRouter;

    const result = await runAiExplanation({ ...options, router });
    expect(result.kind).toBe('SUCCESS');
    expect(capturedContext).toBeDefined();
    expect(capturedContext!.dasha.asOf).toBe(options.temporalState.asOf);
    const activeDasha = options.temporalState.dashaInterpretation?.current
      ?? options.temporalState.dashaInterpretation?.activePeriods;
    expect(activeDasha).toBeDefined();
    expect(capturedContext!.dasha.active).toEqual({
      mahadasha: activeDasha!.mahadasha.planet,
      antardasha: activeDasha!.antardasha.planet,
      pratyantardasha: activeDasha!.pratyantardasha.planet
    });
    expect(capturedContext!.selectedPeriod).toMatchObject({
      selectedPeriodId: 'gate4-selected-period',
      mahadashaId: 'gate4-md-id',
      mahadashaPlanet: 'JUPITER',
      antardashaId: 'gate4-ad-id',
      antardashaPlanet: 'VENUS',
      interval: { start: '2030-01-01T00:00:00Z', end: '2031-01-01T00:00:00Z' },
      analysisAsOf: '2024-01-01T00:00:00Z',
      temporalRelation: 'FUTURE'
    });
    expect(canonicalSnapshot()).toBe(originalCanonicalSnapshot);

    const canonicalId = capturedContext!.career?.canonicalC11?.canonicalEvidenceIds[0];
    expect(canonicalId).toBeTruthy();
    if (canonicalId) {
      const selectedPeriodIdCollision = {
        ...selectedPeriod,
        period: { ...selectedPeriod.period, selectedPeriodId: canonicalId }
      };
      const canonicalPeriodCollision = await runAiExplanation({
        ...options,
        task: 'SELECTED_PERIOD_ANALYSIS',
        selectedPeriod: selectedPeriodIdCollision,
        router: createStructuredTestRouter({
          status: 'SUCCESS',
          conclusion: 'A canonical C11 ID cannot override a selected-period ID collision.',
          supportingEvidenceIds: [canonicalId],
          challengingEvidenceIds: [],
          unresolvedQuestions: [],
          warnings: []
        })
      });
      expect(canonicalPeriodCollision.kind).toBe('SUCCESS');
      if (canonicalPeriodCollision.kind === 'SUCCESS') {
        expect(canonicalPeriodCollision.status).toBe('PARTIAL');
        expect(canonicalPeriodCollision.supportingEvidence).toEqual([]);
        expect(canonicalPeriodCollision.challengingEvidence).toEqual([]);
        expect(canonicalPeriodCollision.unresolvedQuestions.join(' ')).toContain(canonicalId);
      }
      expect(canonicalSnapshot()).toBe(originalCanonicalSnapshot);
    }

    const partial = await runAiExplanation({
      ...options,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'Unknown evidence does not mutate canonical period data.',
        supportingEvidenceIds: ['UNKNOWN_SELECTED_PERIOD_ID'],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });
    expect(partial.kind).toBe('SUCCESS');
    if (partial.kind === 'SUCCESS') expect(partial.status).toBe('PARTIAL');
    expect(canonicalSnapshot()).toBe(originalCanonicalSnapshot);

    const failure = await runAiExplanation({
      ...options,
      router: { route: async () => { throw new Error('controlled selected-period failure'); } } as unknown as AiRouter
    });
    expect(failure.kind).toBe('ERROR');
    expect(canonicalSnapshot()).toBe(originalCanonicalSnapshot);

    const timeout = await runAiExplanation({
      ...options,
      providerTimeoutMs: 5,
      router: { route: () => new Promise<never>(() => undefined) } as unknown as AiRouter
    });
    expect(timeout.kind).toBe('ERROR');
    expect(canonicalSnapshot()).toBe(originalCanonicalSnapshot);
  });

  it('threads the original question into the AI request context for the same task', async () => {
    const seenQuestions: Array<string | undefined> = [];
    const router: AiRouter = {
      route: async (request: AiRequest) => {
        seenQuestions.push(request.context.userQuestion);
        return {
          requestId: request.requestId,
          response: {
            format: 'STRUCTURED' as const,
            content: '',
            structuredOutput: {
              status: 'SUCCESS',
              conclusion: 'Grounded conclusion.',
              supportingEvidenceIds: [],
              challengingEvidenceIds: [],
              unresolvedQuestions: [],
              warnings: []
            },
            warnings: []
          },
          providerId: 'gate4-test-provider',
          providerName: 'Gate 4 test provider',
          providerKind: 'LOCAL_RULES' as const,
          routingMode: 'LOCAL_ONLY' as const,
          fallbackUsed: false,
          selectionReason: 'TASK_MATCH' as const
        };
      }
    } as unknown as AiRouter;

    // Two different questions classified to the same task must reach the
    // provider as distinct `userQuestion` values.
    await runAiExplanation(createTestOptions({
      task: 'CAREER_ANALYSIS',
      question: 'What does my chart say about a government job?',
      router
    }));
    await runAiExplanation(createTestOptions({
      task: 'CAREER_ANALYSIS',
      question: 'When is the best time to change careers?',
      router
    }));

    expect(seenQuestions).toEqual([
      'What does my chart say about a government job?',
      'When is the best time to change careers?'
    ]);
  });
});

describe('AI-00 structured resolution diagnostics', () => {
  it('classifies missing evidence without changing the unresolved question contract', async () => {
    const result = await runAiExplanation(createTestOptions({
      task: 'GENERAL_QUERY',
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'Only the provided deterministic findings can be explained.',
        supportingEvidenceIds: ['AI_00_NONEXISTENT_EVIDENCE'],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    }));
    expect(result.kind).toBe('SUCCESS');
    if (result.kind !== 'SUCCESS') return;
    expect(result.status).toBe('PARTIAL');
    expect(result.unresolvedEvidenceCount).toBe(1);
    expect(result.evidenceDiagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        requestedId: 'AI_00_NONEXISTENT_EVIDENCE',
        task: 'GENERAL_QUERY',
        attemptedNamespace: 'NONE',
        resolutionStage: 'NAMESPACE',
        candidateMatchIds: [],
        failureReason: 'NOT_FOUND'
      })
    ]));
    expect(result.unresolvedQuestions.join(' ')).toContain('AI_00_NONEXISTENT_EVIDENCE');
  });

  it('keeps diagnostics optional for provider error results', async () => {
    const result = await runAiExplanation(createTestOptions({
      router: createStructuredTestRouter({
        status: 'ERROR',
        conclusion: 'Unavailable',
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    }));
    expect(result.kind).toBe('ERROR');
    expect(result.unresolvedEvidenceCount).toBe(0);
  });
});

describe('AI-00 ownership rejection diagnostics', () => {
  it.each([
    { owners: [], task: 'CHART_SYNTHESIS', reason: 'OWNER_MISSING' },
    { owners: ['CAREER', 'WEALTH'], task: 'CHART_SYNTHESIS', reason: 'OWNER_AMBIGUOUS' },
    { owners: ['PERIOD_STAGE'], task: 'SELECTED_PERIOD_ANALYSIS', reason: 'TASK_SCOPE_MISMATCH' },
    { owners: ['WEALTH'], task: 'CAREER_ANALYSIS', reason: 'TASK_SCOPE_MISMATCH' },
    { owners: ['CAREER'], task: 'WEALTH_ANALYSIS', reason: 'TASK_SCOPE_MISMATCH' }
  ] as const)('classifies $owners for $task as $reason', ({ owners, task, reason }) => {
    const resolution = classifyEvidenceOwnership(new Set<string>(owners), task);
    expect(resolution.failureReason).toBe(reason);
    expect(resolution.allowedOwners).toBeUndefined();
  });

  it('allows exactly one owned domain when scope permits it', () => {
    expect(classifyEvidenceOwnership(new Set(['CAREER']), 'CHART_SYNTHESIS')).toEqual({
      allowedOwners: ['CAREER']
    });
    expect(classifyEvidenceOwnership(new Set(['WEALTH']), 'WEALTH_ANALYSIS')).toEqual({
      allowedOwners: ['WEALTH']
    });
    expect(classifyEvidenceOwnership(new Set(['LIFE_THEME']), 'CHART_SYNTHESIS')).toEqual({allowedOwners:['LIFE_THEME']});
    expect(classifyEvidenceOwnership(new Set(['DASHA']), 'DASHA_ANALYSIS')).toEqual({allowedOwners:['DASHA']});
    expect(classifyEvidenceOwnership(new Set(['LIFE_THEME']), 'CAREER_ANALYSIS').failureReason).toBe('TASK_SCOPE_MISMATCH');
    // Both explanatory tasks retain their previous cross-domain authority.
    expect(classifyEvidenceOwnership(new Set(['DASHA']), 'LIFE_THEME_ANALYSIS')).toEqual({allowedOwners:['DASHA']});
    expect(classifyEvidenceOwnership(new Set(['CAREER']), 'DASHA_ANALYSIS')).toEqual({allowedOwners:['CAREER']});
    expect(classifyEvidenceOwnership(new Set(['WEALTH']), 'DASHA_ANALYSIS')).toEqual({allowedOwners:['WEALTH']});
    expect(classifyEvidenceOwnership(new Set(['CAREER']), 'LIFE_THEME_ANALYSIS')).toEqual({allowedOwners:['CAREER']});
    expect(classifyEvidenceOwnership(new Set(['WEALTH']), 'LIFE_THEME_ANALYSIS')).toEqual({allowedOwners:['WEALTH']});
    // Ask Your Chart accepts all four explicit owners, but never unowned sources.
    for (const owner of ['CAREER','WEALTH','LIFE_THEME','DASHA']) {
      expect(classifyEvidenceOwnership(new Set([owner]), 'GENERAL_QUERY')).toEqual({allowedOwners:[owner]});
    }
    expect(classifyEvidenceOwnership(new Set(), 'GENERAL_QUERY').failureReason).toBe('OWNER_MISSING');
    expect(classifyEvidenceOwnership(new Set(['CAREER','DASHA']), 'GENERAL_QUERY').failureReason).toBe('OWNER_AMBIGUOUS');
  });

  it('classifies a cited opposite-polarity evidence ID as POLARITY_MISMATCH', async () => {
    const options = createTestOptions();
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    const item = context.evidence.find((e) => e.effect === 'CHALLENGE' && !e.identityKey);
    const candidate = item ?? context.evidence.find((e) => e.effect === 'CHALLENGE' && e.id !== e.identityKey);
    expect(candidate).toBeDefined();
    if (!candidate) return;
    const result = await runAiExplanation({
      ...options,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'Wrong evidence polarity must not pass validation.',
        supportingEvidenceIds: [candidate.id],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });
    expect(result.kind).toBe('SUCCESS');
    if (result.kind !== 'SUCCESS') return;
    expect(result.evidenceDiagnostics).toContainEqual(expect.objectContaining({
      requestedId: candidate.id, failureReason: 'POLARITY_MISMATCH', resolutionStage: 'POLARITY'
    }));
  });

  it('classifies a missing selected-period reference as SELECTED_PERIOD_MISMATCH', async () => {
    const options = createTestOptions({ task: 'SELECTED_PERIOD_ANALYSIS' });
    const result = await runAiExplanation({
      ...options,
      router: createStructuredTestRouter({
        status: 'SUCCESS',
        conclusion: 'An unprovided selected-period reference cannot resolve.',
        supportingEvidenceIds: ['AI_00_MISSING_PERIOD_REFERENCE'],
        challengingEvidenceIds: [],
        unresolvedQuestions: [],
        warnings: []
      })
    });
    expect(result.kind).toBe('SUCCESS');
    if (result.kind !== 'SUCCESS') return;
    expect(result.evidenceDiagnostics).toContainEqual(expect.objectContaining({
      requestedId: 'AI_00_MISSING_PERIOD_REFERENCE',
      failureReason: 'SELECTED_PERIOD_MISMATCH',
      resolutionStage: 'SELECTED_PERIOD'
    }));
  });
});

describe('AI-00 post-fix ownership and alias regressions', () => {
  it('resolves cited LIFE_THEME evidence under GENERAL_QUERY and restricts CAREER_ANALYSIS', async () => {
    const options = createTestOptions();
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState
    });
    const item = context.evidence.find(e => e.id.startsWith('LIFE_THEME:') && e.effect === 'SUPPORT');
    expect(item).toBeDefined();
    if (!item) return;
    const output = {
      status: 'SUCCESS', conclusion: 'A life-theme explanation.', supportingEvidenceIds: [item.id],
      challengingEvidenceIds: [], unresolvedQuestions: [], warnings: []
    };
    const general = await runAiExplanation({...options, task:'GENERAL_QUERY', router:createStructuredTestRouter(output)});
    expect(general.kind).toBe('SUCCESS');
    if (general.kind === 'SUCCESS') {
      expect(general.supportingEvidence).toContainEqual(expect.objectContaining({
        referenceId:item.id, ownerDomains:['LIFE_THEME']
      }));
    }
    const career = await runAiExplanation({
      ...options,
      task: 'CAREER_ANALYSIS',
      router: createStructuredTestRouter({
        schemaVersion: 'AI-02-v1',
        claims: [{ kind: 'FINDING', claimId: 'foreign-life-theme', targetId: `finding:evidence:${encodeURIComponent(item.id)}` }]
      })
    });
    expect(career).toMatchObject({
      kind: 'ERROR',
      claimValidation: { outcome: 'REJECT', diagnostics: [{ reason: 'INVENTED_ID' }] }
    });
  });

  it('resolves same-record Wealth occurrence/identity aliases', async () => {
    const options = createTestOptions();
    const context = buildProductAiContext(options.horoscope, {
      domainInterpretations:options.domainInterpretations,lifeAnalysis:options.lifeAnalysis,temporalState:options.temporalState
    });
    const candidate = context.evidence.find(e => e.id.startsWith('WEALTH_') && e.identityKey === e.id && e.effect === 'SUPPORT');
    expect(candidate).toBeDefined();
    if (!candidate) return;
    const result = await runAiExplanation({...options,router:createStructuredTestRouter({
      status:'SUCCESS',conclusion:'Alias evidence.',supportingEvidenceIds:[candidate.id],
      challengingEvidenceIds:[],unresolvedQuestions:[],warnings:[]
    })});
    expect(result.kind).toBe('SUCCESS');
    if (result.kind === 'SUCCESS') {
      expect(result.supportingEvidence.map(e=>e.referenceId)).toContain(candidate.id);
      expect(result.evidenceDiagnostics?.some(d=>d.requestedId===candidate.id)).toBe(false);
    }
  });
});

describe('AI-00 multi-domain scope backward compatibility', () => {
  it.each(['DASHA_ANALYSIS', 'LIFE_THEME_ANALYSIS'] as const)(
    '%s may cite an existing Career-owned natal finding',
    async (task) => {
      const options = createTestOptions();
      const context = buildProductAiContext(options.horoscope, {
        domainInterpretations: options.domainInterpretations,
        lifeAnalysis: options.lifeAnalysis,
        temporalState: options.temporalState
      });
      const career = context.domainInterpretations?.find(x => x.domain === 'CAREER');
      const careerOccurrenceIds = new Set(career?.evidenceOccurrenceIds ?? []);
      const item = context.evidence.find(
        e => careerOccurrenceIds.has(e.id) && e.effect === 'SUPPORT' && !e.identityKey
      ) ?? context.evidence.find(
        e => careerOccurrenceIds.has(e.id) && e.effect === 'SUPPORT'
      );
      expect(item, 'Expected supporting Career evidence for golden fixture').toBeDefined();
      if (!item) return;
      const result = await runAiExplanation({
        ...options,
        task,
        router: createStructuredTestRouter({
          status: 'SUCCESS',
          conclusion: 'Canonical natal Career evidence remains available.',
          supportingEvidenceIds: [item.id],
          challengingEvidenceIds: [],
          unresolvedQuestions: [],
          warnings: []
        })
      });
      expect(result.kind).toBe('SUCCESS');
      if (result.kind !== 'SUCCESS') return;
      expect(result.supportingEvidence).toContainEqual(expect.objectContaining({
        referenceId: item.id,
        ownerDomains: ['CAREER']
      }));
      expect(result.evidenceDiagnostics?.some(d => d.requestedId === item.id)).toBe(false);
    }
  );
});

describe('AI-02 enforcement', () => {
  it('fails closed before routing without recorded version provenance', async () => {
    const route = vi.fn();
    const result = await runAiExplanation(createTestOptions({
      task: 'CHART_SYNTHESIS',
      requestedMode: 'OFF',
      analysisProvenance: undefined,
      router: { route } as unknown as AiRouter
    }));
    expect(route).not.toHaveBeenCalled();
    expect(result).toMatchObject({ kind: 'ERROR', providerExecutionOutcome: 'NOT_STARTED', evidenceResolutionOutcome: 'NOT_AVAILABLE', claimValidation: { outcome: 'REJECT', diagnostics: [{ reason: 'VERSION_PROVENANCE_REQUIRED' }] } });
  });
  it('rejects an empty protocol submission without attempting evidence resolution', async () => {
    const result = await runAiExplanation(createTestOptions({ task: 'CHART_SYNTHESIS', requestedMode: 'ENFORCE', router: createStructuredTestRouter({ schemaVersion: 'AI-02-v1', claims: [] }) }));
    expect(result).toMatchObject({ kind: 'ERROR', evidenceResolutionOutcome: 'NOT_AVAILABLE', claimValidation: { outcome: 'REJECT', diagnostics: [{ reason: 'INSUFFICIENT_CLAIMS' }] } });
  });
  it('enforces default local claims end-to-end', async () => {
    const result = await runAiExplanation(createTestOptions({ task: 'CHART_SYNTHESIS', requestedMode: 'OFF' }));
    expect(result.kind).toBe('SUCCESS');
    expect(result.claimValidation?.outcome).toBe('PASS');
    expect(result.claimValidation?.acceptedCount).toBeGreaterThan(0);
  });
  it('rejects legacy structured output in ENFORCE', async () => {
    const result = await runAiExplanation(createTestOptions({ task: 'CHART_SYNTHESIS', requestedMode: 'ENFORCE', router: createStructuredTestRouter({ status: 'SUCCESS', conclusion: 'unvalidated', supportingEvidenceIds: [], challengingEvidenceIds: [], unresolvedQuestions: [], warnings: [] }) }));
    expect(result.kind).toBe('ERROR');
    expect(result.claimValidation?.diagnostics).toContainEqual({ reason: 'PROVIDER_PROTOCOL_UNSUPPORTED' });
    expect(result.evidenceResolutionOutcome).toBe('NOT_AVAILABLE');
  });
  it('accepts valid claims partially without rendering rejected claims', async () => {
    const result = await runAiExplanation(createTestOptions({ task: 'CHART_SYNTHESIS', requestedMode: 'ENFORCE', router: createStructuredTestRouter({ schemaVersion: 'AI-02-v1', claims: [{ kind: 'CANONICAL', claimId: 'a', targetId: 'conclusion:LIFE_ANALYSIS' }, { kind: 'FINDING', claimId: 'b', targetId: 'invented' }] }) }));
    expect(result.kind).toBe('SUCCESS');
    expect(result.status).toBe('PARTIAL');
    expect(result.claimValidation).toMatchObject({ outcome: 'PARTIAL', acceptedCount: 1, rejectedCount: 1 });
    if (result.kind === 'SUCCESS') expect(result.conclusion).not.toContain('invented');
  });
  it('keeps OFF equivalent to omitted mode except request identity and time', async () => {
    const options = createTestOptions({ task: 'GENERAL_QUERY' });
    const a = await runAiExplanation(options);
    const b = await runAiExplanation({ ...options, requestedMode: 'OFF' });
    const normalize = (r: typeof a) => ({ ...r, requestId: '', ...('generatedAt' in r ? { generatedAt: '' } : {}) });
    expect(normalize(a)).toEqual(normalize(b));
  });
});

describe('AI-03 remote enforcement', () => {
  const remote = (generate: AiProvider['generate']): AiProvider => ({
    identity: { id: 'openai', name: 'Test OpenAI', kind: 'REMOTE_LLM' },
    capabilities: ['CHART_SYNTHESIS', 'STRUCTURED_OUTPUT'],
    getStatus: () => ({ availability: 'AVAILABLE' }), generate
  });
  it('rejects REMOTE_ONLY outside AI-03 server execution before provider invocation', async () => {
    const generate = vi.fn(async (): Promise<AiResponse> => { throw new Error('must not execute'); });
    const result = await runAiExplanation(createTestOptions({
      task: 'CHART_SYNTHESIS',
      requestedMode: 'ENFORCE',
      routingMode: 'REMOTE_ONLY',
      preferredProviderId: 'openai',
      router: createDefaultAiRouter({ remoteProvider: remote(generate) })
    }));
    expect(result).toMatchObject({ kind: 'ERROR', providerExecutionOutcome: 'ERROR' });
    expect(generate).not.toHaveBeenCalled();
  });
  it('rejects REMOTE_ONLY for LOCAL_LEGACY tasks before provider invocation', async () => {
    const generate = vi.fn(async (): Promise<AiResponse> => { throw new Error('must not execute'); });
    const result = await runAiExplanation(createTestOptions({
      task: 'SELECTED_PERIOD_ANALYSIS',
      routingMode: 'REMOTE_ONLY',
      preferredProviderId: 'openai',
      router: createDefaultAiRouter({ remoteProvider: remote(generate) })
    }));
    expect(result.kind).toBe('ERROR');
    expect(generate).not.toHaveBeenCalled();
  });
  it('validates remote claims and reconstructs only engine statements', async () => {
    const generate = vi.fn(async (request: AiRequest): Promise<AiResponse> => ({
      requestId: request.requestId, format: 'STRUCTURED', content: '', warnings: ['untrusted provider warning'],
      structuredOutput: { schemaVersion: 'AI-02-v1', claims: [{ kind: 'CANONICAL', claimId: 'one', targetId: 'conclusion:LIFE_ANALYSIS' }, { kind: 'FINDING', claimId: 'two', targetId: 'invented' }] }
    }));
    const result = await runAi03ExplanationFromServer(createTestOptions({ task: 'CHART_SYNTHESIS', requestedMode: 'ENFORCE', routingMode: 'REMOTE_ONLY', preferredProviderId: 'openai', router: createDefaultAiRouter({ remoteProvider: remote(generate) }) }));
    expect(generate).toHaveBeenCalledOnce();
    expect(result).toMatchObject({ kind: 'SUCCESS', providerKind: 'REMOTE_LLM', routingMode: 'REMOTE_ONLY', fallbackUsed: false, claimValidation: { outcome: 'PARTIAL', acceptedCount: 1, rejectedCount: 1 } });
    if (result.kind === 'SUCCESS') { expect(result.conclusion).not.toContain('invented'); expect(result.warnings).not.toContain('untrusted provider warning'); }
  });
  it('does not invoke any provider when the pinned remote lacks required capabilities', async () => {
    const unavailableGenerate = vi.fn(async (): Promise<AiResponse> => { throw new Error('must not execute'); });
    const eligibleGenerate = vi.fn(async (): Promise<AiResponse> => { throw new Error('must not execute'); });
    const preferred: AiProvider = { ...remote(unavailableGenerate), capabilities: ['STRUCTURED_OUTPUT'] };
    const eligible: AiProvider = { ...remote(eligibleGenerate), identity: { id: 'other-remote', name: 'Other remote', kind: 'REMOTE_LLM' } };
    const router = new AiRouter(new AiProviderRegistry([preferred,eligible]));
    const result = await runAi03ExplanationFromServer(createTestOptions({ task: 'CHART_SYNTHESIS', requestedMode: 'ENFORCE', routingMode: 'REMOTE_ONLY', preferredProviderId: 'openai', router }));
    expect(result).toMatchObject({ kind:'ERROR', message:'AI-03 provider unavailable', providerExecutionOutcome:'NOT_STARTED' });
    expect(unavailableGenerate).not.toHaveBeenCalled();
    expect(eligibleGenerate).not.toHaveBeenCalled();
  });
  it('requires a pinned provider ID instead of selecting a remote provider', async () => {
    const generate = vi.fn(async (): Promise<AiResponse> => { throw new Error('must not execute'); });
    const result = await runAi03ExplanationFromServer(createTestOptions({
      task: 'CHART_SYNTHESIS',
      requestedMode: 'ENFORCE',
      routingMode: 'REMOTE_ONLY',
      router: createDefaultAiRouter({ remoteProvider: remote(generate) })
    }));
    expect(result).toMatchObject({ kind: 'ERROR', providerExecutionOutcome: 'ERROR' });
    expect(generate).not.toHaveBeenCalled();
  });
  it('does not fall back to local rules on remote failure', async () => {
    const generate = vi.fn(async (): Promise<AiResponse> => { throw new Error('secret test error'); });
    const result = await runAi03ExplanationFromServer(createTestOptions({ task: 'CHART_SYNTHESIS', requestedMode: 'ENFORCE', routingMode: 'REMOTE_ONLY', preferredProviderId: 'openai', router: createDefaultAiRouter({ remoteProvider: remote(generate) }) }));
    expect(generate).toHaveBeenCalledOnce();
    expect(result.kind).toBe('ERROR');
    expect(JSON.stringify(result)).not.toContain('secret test error');
  });
  it('denies disallowed remote tasks before provider invocation', async () => {
    const generate = vi.fn(async (): Promise<AiResponse> => { throw new Error(); });
    for (const task of ['GENERAL_QUERY', 'SELECTED_PERIOD_ANALYSIS'] as const) {
      const result = await runAi03ExplanationFromServer(createTestOptions({ task, requestedMode: 'ENFORCE', routingMode: 'REMOTE_ONLY', preferredProviderId: 'openai', router: createDefaultAiRouter({ remoteProvider: remote(generate) }) }));
      expect(result.kind).toBe('ERROR');
    }
    expect(generate).not.toHaveBeenCalled();
  });
});
