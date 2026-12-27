import { describe, it, expect, vi } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { parseServerConfig } from '../src/config/serverConfig';
import { trackIngressWork } from '../src/security/ingressLimiter';
import type { FastifyRequest } from 'fastify';

const config = parseServerConfig({ DATABASE_URL: 'postgresql://localhost/coreastro', ALLOWED_ORIGINS: 'http://localhost', GLOBAL_INGRESS_LIMIT: '1' });

const listen = async (app: ReturnType<typeof createApp>) => {
  await app.listen({ host: '127.0.0.1', port: 0 });
  return (app.server.address() as AddressInfo).port;
};
const get = (port: number, path: string) =>
  new Promise<{ status: number }>((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port, path, agent: false }, res => {
      res.resume();
      res.on('end', () => resolve({ status: res.statusCode ?? 0 }));
    });
    req.on('error', reject);
  });

describe('ingress limiter socket lifecycle', () => {
  it('rejects trackIngressWork without an ingress slot', async () => {
    await expect(trackIngressWork({} as FastifyRequest, async () => 1)).rejects.toThrow('Ingress slot unavailable');
  });

  it('holds the ingress slot through client disconnect until work settles', async () => {
    let finish!: (value: boolean) => void;
    let entered!: () => void;
    const started = new Promise<void>(r => { entered = r; });
    const ready = vi.fn(() => new Promise<boolean>(resolve => { finish = resolve; entered(); }));
    const app = createApp(config, { ready });
    const port = await listen(app);
    try {
      // Client request whose socket is destroyed while readiness work is pending.
      const req = http.get({ host: '127.0.0.1', port, path: '/health/ready', agent: false }, () => {});
      req.on('error', () => {});
      await started;
      req.destroy();
      // Give the server a moment to observe the socket close.
      await vi.waitFor(async () => {
        const res = await get(port, '/health/live');
        expect(res.status).toBe(503);
      });
      finish(false);
      await vi.waitFor(async () => {
        const res = await get(port, '/health/live');
        expect(res.status).toBe(200);
      });
    } finally { finish?.(false); await app.close(); }
  }, 30000);

  it('keeps app.close pending until tracked work settles, then shuts down cleanly', async () => {
    let finish!: (value: boolean) => void;
    let entered!: () => void;
    const started = new Promise<void>(r => { entered = r; });
    const close = vi.fn(async () => {});
    const ready = vi.fn(() => new Promise<boolean>(resolve => { finish = resolve; entered(); }));
    const app = createApp(config, { ready, close });
    const port = await listen(app);
    const pending = get(port, '/health/ready').catch(() => ({ status: 0 }));
    await started;
    let closed = false;
    const closing = app.close().then(() => { closed = true; });
    await new Promise(r => setTimeout(r, 100));
    expect(closed).toBe(false);
    finish(true);
    await pending;
    await closing;
    expect(closed).toBe(true);
    expect(close).toHaveBeenCalledOnce();
    await expect(get(port, '/health/live')).rejects.toThrow();
  }, 30000);
});
