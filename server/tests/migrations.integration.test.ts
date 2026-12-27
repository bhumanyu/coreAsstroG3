import { describe, it, expect, afterAll } from 'vitest';
import pg from 'pg';
import type { Pool } from 'pg';
import { createApp } from '../src/app';
import { parseServerConfig } from '../src/config/serverConfig';
import { migrate, migrationsReady, readMigrations } from '../src/database/migrate';

const url = process.env.COREASTRO_TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
const config = parseServerConfig({ DATABASE_URL: url ?? 'postgresql://localhost/unused', ALLOWED_ORIGINS: 'http://localhost' });

const ledgerCount = async (pool: Pool) =>
  (await pool.query<{ c: number }>("SELECT count(*)::int AS c FROM schema_migrations")).rows[0].c;

run('postgres migration integration', () => {
  const pools: Pool[] = [];
  const pool = () => {
    const p = new pg.Pool({ connectionString: url, max: 4 });
    pools.push(p);
    return p;
  };
  afterAll(async () => { await Promise.all(pools.map(p => p.end().catch(() => {}))); });

  it('applies a fresh database under the advisory lock, concurrently', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const p = pool();
    await Promise.all([migrate(p, migrations), migrate(p, migrations)]);
    expect(await ledgerCount(p)).toBe(migrations.length);
    expect(await migrationsReady(p, migrations)).toBe(true);
  }, 30000);

  it('re-migrates idempotently', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const p = pool();
    await migrate(p, migrations);
    await migrate(p, migrations);
    expect(await ledgerCount(p)).toBe(migrations.length);
    expect(await migrationsReady(p, migrations)).toBe(true);
  }, 30000);

  it('rejects checksum drift and restores after repair', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const p = pool();
    const original = (await p.query<{ checksum: string }>("SELECT checksum FROM schema_migrations WHERE name='001_identity.sql'")).rows[0].checksum;
    await p.query("UPDATE schema_migrations SET checksum='tampered' WHERE name='001_identity.sql'");
    expect(await migrationsReady(p, migrations)).toBe(false);
    await expect(migrate(p, migrations)).rejects.toThrow('Migration history mismatch');
    await p.query('UPDATE schema_migrations SET checksum=$1 WHERE name=$2', [original, '001_identity.sql']);
    expect(await migrationsReady(p, migrations)).toBe(true);
  }, 30000);

  it('rolls back a failed migration without touching the ledger or schema', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const p = pool();
    await p.query("DELETE FROM schema_migrations WHERE name='004_ai_audit.sql'");
    // ai_audit still exists, so replaying 004 fails inside the transaction.
    await expect(migrate(p, migrations)).rejects.toThrow();
    expect(await ledgerCount(p)).toBe(migrations.length - 1);
    expect((await p.query<{ t: string | null }>("SELECT to_regclass('ai_audit') AS t")).rows[0].t).toBe('ai_audit');
    await p.query('DROP TABLE ai_audit');
    await migrate(p, migrations);
    expect(await ledgerCount(p)).toBe(migrations.length);
    expect(await migrationsReady(p, migrations)).toBe(true);
  }, 30000);

  it('fails readiness when the migration ledger is missing', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const p = new pg.Pool({ connectionString: url, max: 1, options: '-c search_path=pg_catalog' });
    pools.push(p);
    expect(await migrationsReady(p, migrations)).toBe(false);
    const app = createApp(config, { ready: signal => migrationsReady(p, migrations, signal), close: () => p.end() });
    try {
      expect((await app.inject('/health/ready')).statusCode).toBe(503);
      expect((await app.inject('/health/live')).statusCode).toBe(200);
    } finally { await app.close(); }
  }, 30000);

  it('returns 503 while the database rejects connections and recovers when restored', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const dbName = new URL(url!).pathname.slice(1);
    const u = new URL(url!);
    const admin = new pg.Pool({ connectionString: `${u.protocol}//${u.username}:${u.password}@${u.host}/postgres`, max: 1 });
    pools.push(admin);
    const probe = async () => {
      const p = new pg.Pool({ connectionString: url, max: 1, connectionTimeoutMillis: 3000 });
      pools.push(p);
      const app = createApp(config, { ready: signal => migrationsReady(p, migrations, signal), close: () => p.end() });
      try { return (await app.inject('/health/ready')).statusCode; } finally { await app.close(); }
    };
    await admin.query(`ALTER DATABASE ${dbName} WITH ALLOW_CONNECTIONS false`);
    try {
      expect(await probe()).toBe(503);
    } finally {
      await admin.query(`ALTER DATABASE ${dbName} WITH ALLOW_CONNECTIONS true`);
    }
    expect(await probe()).toBe(200);
  }, 60000);

  it('closes pool connections on shutdown', async () => {
    const p = pool();
    const app = createApp(config, { ready: async () => true, close: () => p.end() });
    await app.close();
    expect(p.ended).toBe(true);
    await expect(p.query('SELECT 1')).rejects.toThrow();
  }, 30000);
});
