import type { FastifyInstance } from 'fastify';
export const isAllowedOrigin = (origin: unknown, allowed: readonly string[]): boolean => typeof origin === 'string' && allowed.includes(origin);
export function installOriginPolicy(app: FastifyInstance, allowed: readonly string[]): void {
  app.addHook('onRequest', async (request, reply) => {
    // Origin-less health probes are allowed. Future state-changing routes must require Origin.
    const origin = request.headers.origin;
    if ((origin !== undefined || !['GET','HEAD'].includes(request.method)) && !isAllowedOrigin(origin, allowed)) return reply.code(403).send({error:'ORIGIN_DENIED'});
  });
}
