import type { AiRequest } from '../types/aiRequestTypes';
import type {
  AiProviderSelectionReason,
  AiRoutingMode,
  AiRoutingOptions,
  AiRoutingResult
} from './aiRoutingTypes';
import type { AiProviderRegistry } from './AiProviderRegistry';
import { AiProviderSelector } from './AiProviderSelector';
import { AiRoutingError } from './AiRoutingError';
import { decorateAiResponse } from './decorateAiResponse';
import { requiredCapabilitiesForRequest } from './providerCapabilityMap';

export class AiRouter {
  constructor(
    private readonly registry: AiProviderRegistry,
    private readonly selector: AiProviderSelector = new AiProviderSelector()
  ) {}

  getEligibleRemoteProviderIds(request: AiRequest): readonly string[] {
    const requiredCapabilities = requiredCapabilitiesForRequest(request);
    return this.registry.list()
      .filter((provider) =>
        provider.identity.kind === 'REMOTE_LLM' &&
        provider.getStatus().availability !== 'UNAVAILABLE' &&
        requiredCapabilities.every((capability) => provider.capabilities.includes(capability))
      )
      .map((provider) => provider.identity.id)
      .sort((left, right) => left.localeCompare(right));
  }

  getConfiguredRemoteProviderId(request: AiRequest): string | undefined {
    return this.getEligibleRemoteProviderIds(request)[0];
  }

  /**
   * Routes an AI request to the highest-ranking eligible provider,
   * handling transparent deterministic fallback if configured.
   */
  async route(
    request: AiRequest,
    options: AiRoutingOptions = {},
    signal?: AbortSignal
  ): Promise<AiRoutingResult> {
    if (signal?.aborted) {
      throw signal.reason ?? new Error('AI request was cancelled.');
    }

    const allProviders = this.registry.list();
    if (allProviders.length === 0) {
      throw new AiRoutingError(
        'NO_PROVIDERS_REGISTERED',
        'No AI providers are registered in the registry',
        request.requestId
      );
    }

    // Explicit AI-03 requests must never substitute another provider, even if
    // eligibility changes after service preflight. Legacy selection is unchanged.
    const pinned = request.claimProtocol === 'AI-02-v1' && options.mode === 'REMOTE_ONLY' && options.fallbackPolicy === 'NO_FALLBACK';
    const candidates = pinned ? allProviders.filter(provider => provider.identity.id === options.preferredProviderId) : allProviders;
    if (pinned && !candidates.length) throw new AiRoutingError('NO_ELIGIBLE_PROVIDER', 'AI-03 provider unavailable', request.requestId);
    const selection = this.selector.select(candidates, request, options);
    const mode: AiRoutingMode = options.mode ?? 'AUTO';
    const allowFallback = options.fallbackPolicy !== 'NO_FALLBACK';

    const executionErrors: { providerId: string; error: unknown }[] = [];

    for (let index = 0; index < selection.orderedCandidates.length; index++) {
      const candidate = selection.orderedCandidates[index];
      const provider = this.registry.get(candidate.providerId);

      if (!provider) {
        executionErrors.push({
          providerId: candidate.providerId,
          error: new Error(
            `Provider "${candidate.providerId}" is no longer registered`
          )
        });

        if (!allowFallback) {
          throw executionErrors[executionErrors.length - 1].error;
        }

        continue;
      }

      const fallbackUsed = index > 0;
      const selectionReason: AiProviderSelectionReason = selection.reason;

      try {
        const rawResponse = await provider.generate(request, signal);

        const decoratedResponse = decorateAiResponse(rawResponse, {
          providerId: provider.identity.id,
          mode,
          fallbackUsed,
          selectionReason,
          candidateCount: selection.candidates.length,
          eligibleCandidateCount: selection.orderedCandidates.length
        });

        return Object.freeze({
          requestId: request.requestId,
          providerId: provider.identity.id,
          providerName: provider.identity.name,
          providerKind: provider.identity.kind,
          ...(provider.identity.version ? { providerVersion: provider.identity.version } : {}),
          routingMode: mode,
          fallbackUsed,
          selectionReason,
          candidates: selection.candidates,
          response: decoratedResponse
        });
      } catch (error) {
        if (signal?.aborted) {
          throw signal.reason ?? error;
        }
        executionErrors.push({ providerId: candidate.providerId, error });

        if (!allowFallback) {
          throw error;
        }
      }
    }

    throw new AiRoutingError(
      'ALL_PROVIDERS_FAILED',
      `All eligible AI providers failed to generate a response: ${executionErrors
        .map(
          (e) =>
            `${e.providerId} (${
              e.error instanceof Error ? e.error.message : String(e.error)
            })`
        )
        .join('; ')}`,
      request.requestId
    );
  }
}
