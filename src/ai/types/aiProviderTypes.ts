import type { AiRequest } from './aiRequestTypes';
import type { AiResponse } from './aiResponseTypes';

export type AiCapability =
  | 'STRUCTURED_OUTPUT'
  | 'STREAMING'
  | 'LOCAL_FALLBACK'
  | 'OFFLINE'
  | 'CAREER'
  | 'WEALTH'
  | 'DASHA'
  | 'LIFE_THEMES'
  | 'CHART_SYNTHESIS'
  | 'LIFE_ANALYSIS';

export type AiProviderAvailability = 'AVAILABLE' | 'DEGRADED' | 'UNAVAILABLE';

export interface AiProviderStatus {
  readonly availability: AiProviderAvailability;
  readonly message?: string;
}

export type AiProviderKind = 'LOCAL_RULES' | 'REMOTE_LLM' | 'CUSTOM';

export interface AiProviderIdentity {
  readonly id: string;
  readonly name: string;
  readonly kind: AiProviderKind;
  readonly version?: string;
}

export interface AiProvider {
  readonly identity: AiProviderIdentity;
  readonly capabilities: readonly AiCapability[];
  getStatus(): AiProviderStatus;
  /**
   * Providers with cancellable work should honor the signal. Providers whose
   * work cannot be interrupted may ignore it; the router still stops waiting
   * and will not route to a fallback after cancellation.
   */
  generate(request: AiRequest, signal?: AbortSignal): Promise<AiResponse>;
}
