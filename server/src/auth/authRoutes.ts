import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { trackIngressWork } from '../security/ingressLimiter';
import type { AuthFailure, AuthService } from './authService';
import { isOpaqueId } from './identityRepository';

const failureStatus: Record<AuthFailure, number> = {
  UNAUTHENTICATED: 401, FORBIDDEN: 403, INVALID_TENANT: 400, IDENTITY_UNAVAILABLE: 503
};
type Response = { status: number; body: Record<string, unknown> };
const unavailable = (): Response => ({ status: 503, body: { error: 'IDENTITY_UNAVAILABLE' } });
const denied = (reason: AuthFailure): Response => ({ status: failureStatus[reason], body: { error: reason } });

export function singleHeader(request: FastifyRequest, name: string): string | undefined {
  const raw = request.raw.rawHeaders;
  let count = 0;
  for (let i = 0; i < raw.length; i += 2) if (raw[i].toLowerCase() === name) count++;
  const value = request.headers[name];
  return count <= 1 && typeof value === 'string' ? value : undefined;
}

export function registerAuthRoutes(app: FastifyInstance, auth: AuthService): void {
  async function handle(request: FastifyRequest, reply: FastifyReply, analysisId?: unknown) {
    let response: Response;
    try {
      response = await trackIngressWork(request, async () => {
        const signal = request.deadlineSignal;
        const result = await auth.authenticate(singleHeader(request, 'authorization'),
          singleHeader(request, 'x-coreastro-tenant'), signal);
        signal.throwIfAborted();
        if (!result.ok) return denied(result.reason);
        const principal = result.principal;
        if (analysisId !== undefined) {
          if (!isOpaqueId(analysisId)) return { status: 400, body: { error: 'INVALID_ANALYSIS_ID' } };
          const allowed = await auth.canAccessAnalysis(principal, analysisId, signal);
          signal.throwIfAborted();
          if (principal.expiresAtMs <= Date.now()) return denied('UNAUTHENTICATED');
          return allowed
            ? { status: 200, body: { authorized: true } }
            : { status: 404, body: { error: 'NOT_FOUND' } };
        }
        if (principal.expiresAtMs <= Date.now()) return denied('UNAUTHENTICATED');
        return { status: 200, body: { userId: principal.subject, tenantId: principal.tenantId } };
      });
    } catch { response = unavailable(); }
    if (reply.sent || reply.raw.destroyed || request.deadlineSignal.aborted) return;
    if (response.status === 401) reply.header('www-authenticate', 'Bearer');
    return reply.code(response.status).send(response.body);
  }

  app.get('/v1/auth/me', (request, reply) => handle(request, reply));
  app.get<{ Params: { analysisId: string } }>('/v1/analyses/:analysisId/access',
    (request, reply) => handle(request, reply, request.params.analysisId));
}
