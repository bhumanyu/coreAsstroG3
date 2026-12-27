import type { AiRequest } from '../../types/aiRequestTypes';
import type { AiResponse } from '../../types/aiResponseTypes';
import type { RemoteAiHttpResponse } from '../remote/remoteAiTypes';
import { deepFreeze } from '../../context/deepFreeze';
import { AI02_MAX_CLAIMS, type Ai02Claim, type Ai02ClaimSubmission } from '../../validation/ai02ClaimTypes';
const MAX_BYTES = 256 * 1024;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, expected: string[]) => Object.keys(v).length === expected.length && expected.every(k => Object.prototype.hasOwnProperty.call(v,k));
const invalid = (): never => { throw new Error('Invalid AI-03 response'); };
export function mapAi03ClaimResponse(request: AiRequest, response: RemoteAiHttpResponse, configuredModel?: string): AiResponse {
  if (request.claimProtocol !== 'AI-02-v1' || request.responseFormat !== 'STRUCTURED' || response.status < 200 || response.status >= 300) return invalid();
  const body = response.body;
  if (!record(body) || new TextEncoder().encode(JSON.stringify(body)).length > MAX_BYTES || body.status !== 'completed' || body.error != null || body.incomplete_details != null || !Array.isArray(body.output)) return invalid();
  const messages = body.output.filter(item => record(item) && item.type === 'message');
  if (messages.length !== 1 || body.output.some(item => !record(item) || (item.type !== 'message' && item.type !== 'reasoning'))) return invalid();
  const message = messages[0];
  if (!record(message) || message.role !== 'assistant' || message.status !== 'completed' || !Array.isArray(message.content) || message.content.length !== 1) return invalid();
  const part = message.content[0];
  if (!record(part) || part.type !== 'output_text' || typeof part.text !== 'string' || new TextEncoder().encode(part.text).length > MAX_BYTES) return invalid();
  let parsed: unknown;
  try { parsed = JSON.parse(part.text); } catch { return invalid(); }
  if (!record(parsed) || !keys(parsed,['schemaVersion','claims']) || parsed.schemaVersion !== 'AI-02-v1' || !Array.isArray(parsed.claims) || parsed.claims.length > AI02_MAX_CLAIMS) return invalid();
  const seen = new Set<string>();
  const claims: Ai02Claim[] = [];
  for (const claim of parsed.claims) {
    if (!record(claim) || !keys(claim,['kind','claimId','targetId']) || typeof claim.claimId !== 'string' || !claim.claimId.trim() || seen.has(claim.claimId) || typeof claim.targetId !== 'string' || !claim.targetId.trim() || !['CANONICAL','FINDING','RELATIONSHIP','RULE'].includes(String(claim.kind))) return invalid();
    seen.add(claim.claimId);
    claims.push({ kind: claim.kind, claimId: claim.claimId, targetId: claim.targetId } as Ai02Claim);
  }
  const structuredOutput: Ai02ClaimSubmission = { schemaVersion: 'AI-02-v1', claims };
  const usage = record(body.usage) ? body.usage : {};
  const count = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : undefined;
  return deepFreeze({ requestId: request.requestId, content: '', format: 'STRUCTURED', structuredOutput, warnings: [], metadata: { provider: 'openai', model: typeof body.model === 'string' ? body.model : configuredModel, responseId: typeof body.id === 'string' ? body.id : undefined, tokensUsed: { prompt: count(usage.input_tokens), completion: count(usage.output_tokens), total: count(usage.total_tokens) } } });
}
