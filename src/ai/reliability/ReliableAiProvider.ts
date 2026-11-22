import type {
  AiCapability,
  AiProvider,
  AiProviderIdentity,
  AiProviderStatus
} from '../types/aiProviderTypes';
import type { AiRequest } from '../types/aiRequestTypes';
import type { AiResponse } from '../types/aiResponseTypes';
import { classifyRemoteRetry } from './RemoteRetryClassifier';
import { calculateRetryDelayMs } from './retryDelay';
import {
  DEFAULT_REMOTE_RETRY_POLICY,
  validateRemoteRetryPolicy,
  type RemoteRetryPolicy
} from './RemoteRetryPolicy';

function sleep(delayMs: number, signal?: AbortSignal): Promise<void> {
  if (delayMs <= 0) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new Error('AI request was cancelled.'));
      return;
    }
    const timeout = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, delayMs);
    const abort = () => {
      clearTimeout(timeout);
      reject(signal?.reason ?? new Error('AI request was cancelled.'));
    };
    signal?.addEventListener('abort', abort, { once: true });
  });
}

export class ReliableAiProvider implements AiProvider {
  readonly identity: AiProviderIdentity;
  readonly capabilities: readonly AiCapability[];
  private readonly provider: AiProvider;
  private readonly policy: RemoteRetryPolicy;

  constructor(
    provider: AiProvider,
    policy: RemoteRetryPolicy = DEFAULT_REMOTE_RETRY_POLICY
  ) {
    validateRemoteRetryPolicy(policy);

    this.provider = provider;
    this.policy = Object.freeze({
      ...policy,
      retryableStatusCodes: Object.freeze([...policy.retryableStatusCodes]),
      retryableErrorCodes: Object.freeze([...policy.retryableErrorCodes])
    });

    this.identity = Object.freeze({
      ...provider.identity
    });

    this.capabilities = Object.freeze([
      ...provider.capabilities
    ]);
  }

  getStatus(): AiProviderStatus {
    return this.provider.getStatus();
  }

  async generate(request: AiRequest, signal?: AbortSignal): Promise<AiResponse> {
    let attempt = 1;

    while (true) {
      try {
        if (signal?.aborted) {
          throw signal.reason ?? new Error('AI request was cancelled.');
        }
        return await this.provider.generate(request, signal);
      } catch (error) {
        if (signal?.aborted) throw signal.reason ?? error;
        const decision = classifyRemoteRetry(
          error,
          attempt,
          this.policy
        );

        if (!decision.retryable) {
          throw error;
        }

        const delayMs = calculateRetryDelayMs(attempt, this.policy);
        await sleep(delayMs, signal);

        attempt += 1;
      }
    }
  }
}
