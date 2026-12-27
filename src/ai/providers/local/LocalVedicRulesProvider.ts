import { buildLocalAi02Claims } from './buildLocalAi02Claims';
import type {
  AiProvider,
  AiProviderIdentity,
  AiProviderStatus,
  AiCapability
} from '../../types/aiProviderTypes';
import type { AiRequest } from '../../types/aiRequestTypes';
import type { AiResponse } from '../../types/aiResponseTypes';
import type { AiReasoningResult } from '../../types/aiReasoningResult';
import { reasonWithLocalRules } from './localVedicRulesEngine';

export class LocalVedicRulesProvider implements AiProvider {
  readonly identity: AiProviderIdentity = Object.freeze({
    id: 'local-vedic-rules',
    name: 'Local Vedic Rules Provider',
    kind: 'LOCAL_RULES',
    version: '1.0.0'
  });

  readonly capabilities: readonly AiCapability[] = Object.freeze([
    'OFFLINE',
    'LOCAL_FALLBACK',
    'CAREER',
    'WEALTH',
    'DASHA',
    'LIFE_THEMES',
    'CHART_SYNTHESIS',
    'LIFE_ANALYSIS',
    'STRUCTURED_OUTPUT'
  ]);

  getStatus(): AiProviderStatus {
    return Object.freeze({
      availability: 'AVAILABLE',
      message: 'Local Vedic rules engine ready for offline evaluation'
    });
  }

  /**
   * Synchronously performs local deterministic Vedic rule reasoning.
   */
  reason(request: AiRequest): AiReasoningResult {
    return reasonWithLocalRules(request.task, request.context);
  }

  /**
   * Synchronous rule evaluation cannot be interrupted mid-call; the router
   * still stops waiting for this provider after its request timeout.
   */
  async generate(request: AiRequest): Promise<AiResponse> {
    if (request.claimProtocol === 'AI-02-v1') {
      if (!request.explanationContext || request.explanationContext.task !== request.task) throw new Error('AI-02 explanation context required');
      return Object.freeze({ requestId: request.requestId, structuredOutput: buildLocalAi02Claims(request.explanationContext), format: 'STRUCTURED' as const, warnings: Object.freeze([]), metadata: Object.freeze({ provider: this.identity.id, model: 'LOCAL_RULES', ruleEngineVersion: this.identity.version }) });
    }
    const reasoning = this.reason(request);

    return Object.freeze({
      requestId: request.requestId,
      content: reasoning.conclusion,
      structuredOutput: reasoning,
      format: request.responseFormat,
      warnings: reasoning.warnings,
      metadata: Object.freeze({
        provider: this.identity.id,
        model: 'LOCAL_RULES',
        ruleEngineVersion: this.identity.version
      })
    });
  }
}
