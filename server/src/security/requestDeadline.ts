import type { FastifyInstance, FastifyRequest } from 'fastify';
declare module 'fastify' { interface FastifyRequest { deadlineSignal: AbortSignal } }
export function installRequestDeadline(app: FastifyInstance, ms = 30000): void {
  const cleanup = new WeakMap<FastifyRequest, () => void>();
  const controllers = new WeakMap<FastifyRequest, AbortController>();
  app.decorateRequest('deadlineSignal');
  app.addHook('onRequest', async (request, reply) => {
    const controller = new AbortController();
    request.deadlineSignal = controller.signal;
    controllers.set(request, controller);
    const disconnect = () => controller.abort();
    const timer = setTimeout(() => {
      controller.abort();
      if (!reply.sent && !reply.raw.destroyed) void reply.code(408).send({error:'REQUEST_DEADLINE'});
    }, ms);
    reply.raw.once('close', disconnect);
    cleanup.set(request, () => { clearTimeout(timer); reply.raw.removeListener('close', disconnect); cleanup.delete(request); controllers.delete(request); });
  });
  app.addHook('onResponse', async request => { cleanup.get(request)?.(); });
  app.addHook('onRequestAbort', async request => { controllers.get(request)?.abort(); cleanup.get(request)?.(); });
}
