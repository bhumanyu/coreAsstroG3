import type { FastifyInstance, FastifyRequest } from 'fastify';
export function installIngressLimiter(app: FastifyInstance, limit: number): void {
  let active = 0;
  const held = new WeakSet<FastifyRequest>();
  const release = (request: FastifyRequest) => { if (held.delete(request)) active--; };
  app.addHook('onRequest', async (request, reply) => {
    if (active >= limit) return reply.code(503).send({error:'INGRESS_LIMIT'});
    active++; held.add(request);
    reply.raw.once('close', () => release(request));
  });
  app.addHook('onResponse', async request => release(request));
  app.addHook('onRequestAbort', async request => release(request));
}
