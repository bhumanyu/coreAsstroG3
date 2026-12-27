import { executeAi03Explanation, type Ai03Auth, type Ai03ExecutionDependencies, type Ai03ExecutionFailure } from './ai03Execution';
import { readAi03BoundedBody } from './Ai03BoundedTransport';
import { isAi03Task } from '../types/ai03Task';

export interface Ai03HttpDependencies extends Ai03ExecutionDependencies {
  readonly auth: Ai03Auth;
  /** Exact origin allowlist from trusted host configuration. */
  readonly allowedOrigins: readonly string[];
}
const MAX_BODY = 4096;
export const AI03_INBOUND_BODY_TIMEOUT_MS = 10_000;
const statusByReason: Record<Ai03ExecutionFailure, number> = {
  UNAUTHENTICATED: 401, IDENTITY_UNAVAILABLE: 503, INVALID_REQUEST: 400, NOT_FOUND: 404,
  QUOTA_EXCEEDED: 429, VERSION_PROVENANCE_REQUIRED: 409, EXECUTION_FAILED: 503
};
const json = (status: number, value: unknown, headers: Record<string,string> = {}) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
export async function handleAi03Http(request: Request, deps: Ai03HttpDependencies): Promise<Response> {
  if (new URL(request.url).pathname !== '/v1/ai/explanations') return json(404, { error: 'NOT_FOUND' });
  if (request.method !== 'POST') return json(405, { error: 'METHOD_NOT_ALLOWED' }, { allow: 'POST' });
  const origin = request.headers.get('origin');
  if (!origin || !deps.allowedOrigins.includes(origin)) return json(403, { error: 'ORIGIN_DENIED' });
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) return json(415, { error: 'UNSUPPORTED_MEDIA_TYPE' });
  if (Number(request.headers.get('content-length')) > MAX_BODY) return json(413, { error: 'BODY_TOO_LARGE' });
  try {
    const auth = await deps.auth.authenticate(request);
    if (!auth.ok) return json(statusByReason[auth.reason], { error: auth.reason });
    const principal = auth.principal;
    let raw: string;
    const bodyController = new AbortController();
    const cancel = () => bodyController.abort();
    request.signal.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, AI03_INBOUND_BODY_TIMEOUT_MS);
    try {
      if (request.signal.aborted) cancel();
      raw = await readAi03BoundedBody(request.body, MAX_BODY, bodyController.signal);
    } catch {
      return bodyController.signal.aborted
        ? json(408, { error: 'BODY_READ_TIMEOUT_OR_CANCELLED' })
        : json(413, { error: 'BODY_INVALID_OR_TOO_LARGE' });
    } finally {
      clearTimeout(timer);
      request.signal.removeEventListener('abort', cancel);
    }
    let value: unknown;
    try { value = JSON.parse(raw); } catch { return json(400, { error: 'INVALID_REQUEST' }); }
    if (!value || typeof value !== 'object' || Array.isArray(value)) return json(400, { error: 'INVALID_REQUEST' });
    const body = value as Record<string,unknown>;
    if (Object.keys(body).length !== 2 || typeof body.analysisId !== 'string' || !isAi03Task(body.task)) return json(400, { error: 'INVALID_REQUEST' });
    const outcome = await executeAi03Explanation(principal, body.analysisId, body.task, deps, request.signal);
    if (!outcome.ok) return json(statusByReason[outcome.reason], { error: outcome.reason });
    if (outcome.result.kind === 'ERROR') return json(502, { error: 'EXPLANATION_FAILED', claimValidation: outcome.result.claimValidation });
    return json(200, outcome.result);
  } catch { return json(503, { error: 'EXECUTION_FAILED' }); }
}
