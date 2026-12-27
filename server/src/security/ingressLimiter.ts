import type { FastifyInstance, FastifyRequest } from 'fastify';
interface Slot { responseDone: boolean; pending: number }
const slots = new WeakMap<FastifyRequest, Slot>();
const settle = new WeakMap<FastifyRequest, () => void>();

/** Register underlying work synchronously before the first await. A timeout
 * response is not proof that work has stopped. Every future long-running
 * handler must use this wrapper (including work that ignores cancellation).
 */
export async function trackIngressWork<T>(request: FastifyRequest, operation: () => Promise<T>): Promise<T> {
  const slot = slots.get(request);
  if (!slot || slot.responseDone) throw new Error('Ingress slot unavailable');
  slot.pending++;
  try { return await operation(); }
  finally { slot.pending--; settle.get(request)?.(); }
}

export function installIngressLimiter(app: FastifyInstance, limit: number): void {
  let active = 0;
  const responseDone = (request: FastifyRequest) => {
    const slot = slots.get(request);
    if (slot) { slot.responseDone = true; settle.get(request)?.(); }
  };
  app.addHook('onRequest', async (request, reply) => {
    if (active >= limit) return reply.code(503).send({error:'INGRESS_LIMIT'});
    active++;
    const slot: Slot = { responseDone: false, pending: 0 };
    slots.set(request, slot);
    settle.set(request, () => {
      if (slot.responseDone && slot.pending === 0 && slots.delete(request)) {
        active--; settle.delete(request);
      }
    });
    reply.raw.once('close', () => responseDone(request));
  });
  app.addHook('onResponse', async request => responseDone(request));
  app.addHook('onRequestAbort', async request => responseDone(request));
}
