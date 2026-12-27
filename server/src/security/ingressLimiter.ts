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

export function installIngressLimiter(app: FastifyInstance, limit: number) {
  let active = 0, peak = 0, draining = false;
  const waiters = new Set<()=>void>();
  const responseDone = (request: FastifyRequest) => {
    const slot = slots.get(request);
    if (slot) { slot.responseDone = true; settle.get(request)?.(); }
  };
  app.addHook('onRequest', async (request, reply) => {
    if (draining) return reply.code(503).send({error:'DRAINING'});
    if (active >= limit) return reply.code(503).send({error:'INGRESS_LIMIT'});
    active++; peak=Math.max(peak,active);
    const slot: Slot = { responseDone: false, pending: 0 };
    slots.set(request, slot);
    settle.set(request, () => {
      if (slot.responseDone && slot.pending === 0 && slots.delete(request)) {
        active--; settle.delete(request);
        if(active===0){for(const resolve of waiters)resolve();waiters.clear();}
      }
    });
    reply.raw.once('close', () => responseDone(request));
  });
  app.addHook('onResponse', async request => responseDone(request));
  app.addHook('onRequestAbort', async request => responseDone(request));
  return {
    beginDrain(){draining=true;},
    snapshot:()=>({active,peak,draining}),
    waitForIdle:()=>active===0?Promise.resolve():new Promise<void>(resolve=>{waiters.add(resolve);})
  };
}
