import { createServerAiComposition, type ServerAiEnvironment } from './serverAiComposition';
import { Ai03BoundedTransport, AI03_ENDPOINT, AI03_MAX_TIMEOUT_MS } from './Ai03BoundedTransport';
import type { AiRouter } from '../routing/AiRouter';

// Explicit server allowlist, not an arbitrary environment-provided model name.
export const AI03_ALLOWED_MODELS = Object.freeze(['gpt-5.6', 'gpt-5-mini', 'gpt-4.1-mini']);
export interface Ai03ServerComposition {
  readonly aiRouter: AiRouter;
  readonly preferredProviderId: 'openai';
  readonly timeoutMs: number;
}
export function createAi03ServerComposition(env: ServerAiEnvironment, fetcher?: typeof fetch): Ai03ServerComposition {
  if (typeof window !== 'undefined' || typeof document !== 'undefined') throw new Error('AI-03 is server-only.');
  if (env.COREASTRO_REMOTE_AI_ENABLED !== 'true') throw new Error('AI-03 disabled.');
  const apiKey = env.OPENAI_API_KEY?.trim();
  const model = env.OPENAI_MODEL;
  const timeoutMs = Number(env.OPENAI_TIMEOUT_MS);
  if (!apiKey || !model || !AI03_ALLOWED_MODELS.includes(model) || !Number.isSafeInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > AI03_MAX_TIMEOUT_MS || (env.OPENAI_ENDPOINT !== undefined && env.OPENAI_ENDPOINT !== AI03_ENDPOINT)) throw new Error('Invalid AI-03 server configuration.');
  const composition = createServerAiComposition({ remoteAiEnabled: true, openAiApiKey: apiKey, openAiModel: model, openAiEndpoint: AI03_ENDPOINT, openAiTimeoutMs: timeoutMs }, new Ai03BoundedTransport(fetcher));
  if (composition.remoteStatus !== 'CONFIGURED') throw new Error('AI-03 unavailable.');
  return Object.freeze({ aiRouter: composition.aiRouter, preferredProviderId: 'openai', timeoutMs });
}
