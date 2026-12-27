import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import type { Pool } from 'pg';
import { createApp } from '../src/app';
import { parseServerConfig } from '../src/config/serverConfig';
import { migrate, migrationsReady, readMigrations } from '../src/database/migrate';

const url = process.env.COREASTRO_TEST_DATABASE_URL;
const run = url ? describe : describe.skip;
if (!url && process.env.CI) {
  it('requires COREASTRO_TEST_DATABASE_URL in CI', () => {
    throw new Error('COREASTRO_TEST_DATABASE_URL must be set when CI is enabled');
  });
}
const config = parseServerConfig({ DATABASE_URL: url ?? 'postgresql://localhost/unused', ALLOWED_ORIGINS: 'http://localhost' });

const DISPOSABLE_DATABASE_NAME = /^coreastro_(?:test|migration_test)(?:_[a-z0-9]+)?$/;
const assertDisposableDatabaseName = (name: string) => {
  if (name.length > 63 || !DISPOSABLE_DATABASE_NAME.test(name)) {
    throw new Error(`Refusing to run destructive test operations against non-disposable database: ${name}`);
  }
};

const ledgerCount = async (pool: Pool) =>
  (await pool.query<{ c: number }>("SELECT count(*)::int AS c FROM schema_migrations")).rows[0].c;

run('postgres migration integration', () => {
  let adminPool: Pool | undefined;
  let databaseName = '';
  let databaseUrl = '';
  const pools: Pool[] = [];

  const pool = () => {
    const p = new pg.Pool({
      connectionString: databaseUrl,
      max: 4,
      connectionTimeoutMillis: config.DB_CONNECT_TIMEOUT_MS,
      statement_timeout: config.DB_STATEMENT_TIMEOUT_MS,
      lock_timeout: config.DB_LOCK_TIMEOUT_MS,
      query_timeout: config.DB_STATEMENT_TIMEOUT_MS + 1000,
      idleTimeoutMillis: 10000,
    });
    p.on('error', () => {});
    pools.push(p);
    return p;
  };

  const alterDatabaseConnections = async (allow: boolean) => {
    if (!adminPool) throw new Error('Admin pool is unavailable');
    assertDisposableDatabaseName(databaseName);
    await adminPool.query(`ALTER DATABASE ${pg.escapeIdentifier(databaseName)} WITH ALLOW_CONNECTIONS ${allow ? 'true' : 'false'}`);
  };

  beforeAll(async () => {
    const sourceUrl = new URL(url!);
    const adminUrl = new URL(sourceUrl.toString());
    adminUrl.pathname = '/postgres';
    adminUrl.hash = '';
    adminPool = new pg.Pool({ connectionString: adminUrl.toString(), max: 1, connectionTimeoutMillis: config.DB_CONNECT_TIMEOUT_MS });

    databaseName = `coreastro_migration_test_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
    assertDisposableDatabaseName(databaseName);
    await adminPool.query(`CREATE DATABASE ${pg.escapeIdentifier(databaseName)}`);

    const targetUrl = new URL(sourceUrl.toString());
    targetUrl.pathname = `/${databaseName}`;
    targetUrl.hash = '';
    databaseUrl = targetUrl.toString();
  }, 30000);

  afterAll(async () => {
    try {
      await Promise.all(pools.map(p => p.end().catch(() => {})));
    } finally {
      if (adminPool) {
        try {
          if (databaseName) {
            assertDisposableDatabaseName(databaseName);
            await adminPool.query(`DROP DATABASE IF EXISTS ${pg.escapeIdentifier(databaseName)} WITH (FORCE)`);
          }
        } finally {
          await adminPool.end().catch(() => {});
        }
      }
    }
  });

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
    await migrate(p, migrations);
    const original = (await p.query<{ checksum: string }>("SELECT checksum FROM schema_migrations WHERE name='001_identity.sql'")).rows[0].checksum;
    assertDisposableDatabaseName(databaseName);
    await p.query("UPDATE schema_migrations SET checksum='tampered' WHERE name='001_identity.sql'");
    expect(await migrationsReady(p, migrations)).toBe(false);
    await expect(migrate(p, migrations)).rejects.toThrow('Migration history mismatch');
    await p.query('UPDATE schema_migrations SET checksum=$1 WHERE name=$2', [original, '001_identity.sql']);
    expect(await migrationsReady(p, migrations)).toBe(true);
  }, 30000);

  it('rolls back a failed synthetic migration without touching prior migrations', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const p = pool();
    await migrate(p, migrations);
    const failingMigration = {
      name: '999_rollback_probe.sql',
      sql: [
        'CREATE TABLE rollback_probe (id integer PRIMARY KEY);',
        'INSERT INTO rollback_probe (id) VALUES (1);',
        'SELECT 1/0;',
      ].join('\n'),
      checksum: 'test-only-rollback-fixture',
    };
    const migrationSet = [...migrations, failingMigration];
    const expectedNames = [...migrations.map(m => m.name), failingMigration.name];

    await expect(migrate(p, migrationSet, expectedNames)).rejects.toThrow(/division by zero/i);
    expect((await p.query<{ t: string | null }>("SELECT to_regclass('rollback_probe') AS t")).rows[0].t).toBeNull();

    const ledger = await p.query<{ name: string }>('SELECT name FROM schema_migrations');
    expect(ledger.rows.map(r => r.name).sort()).toEqual(migrations.map(m => m.name).sort());
    expect(await migrationsReady(p, migrations)).toBe(true);
    expect((await p.query<{ t: string | null }>("SELECT to_regclass('ai_audit') AS t")).rows[0].t).toBe('ai_audit');
  }, 30000);

  it('fails readiness when the migration ledger is missing', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const p = new pg.Pool({ connectionString: databaseUrl, max: 1, options: '-c search_path=pg_catalog', connectionTimeoutMillis: config.DB_CONNECT_TIMEOUT_MS });
    p.on('error', () => {});
    pools.push(p);
    expect(await migrationsReady(p, migrations)).toBe(false);
    const app = createApp(config, { ready: signal => migrationsReady(p, migrations, signal), close: () => p.end() });
    try {
      expect((await app.inject('/health/ready')).statusCode).toBe(503);
      expect((await app.inject('/health/live')).statusCode).toBe(200);
    } finally { await app.close(); }
  }, 30000);

  it('returns 503 during a database outage and recovers on the same app instance', async () => {
    const migrations = await readMigrations(new URL('../migrations/', import.meta.url));
    const p = pool();
    await migrate(p, migrations);
    const app = createApp(config, { ready: signal => migrationsReady(p, migrations, signal), close: () => p.end() });
    const admin = adminPool!;

    try {
      expect((await app.inject('/health/ready')).statusCode).toBe(200);

      await alterDatabaseConnections(false);
      await admin.query(
        'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()',
        [databaseName],
      );
      for (let attempt = 0; attempt < 100; attempt += 1) {
        const { rows } = await admin.query<{ c: number }>('SELECT count(*)::int AS c FROM pg_stat_activity WHERE datname = $1', [databaseName]);
        if (rows[0].c === 0) break;
        if (attempt === 99) throw new Error('Timed out waiting for test database backends to terminate');
        await new Promise(resolve => setTimeout(resolve, 25));
      }

      try {
        expect((await app.inject('/health/ready')).statusCode).toBe(503);
      } finally {
        await alterDatabaseConnections(true);
      }

      expect((await app.inject('/health/ready')).statusCode).toBe(200);
      expect(p.ended).toBe(false);
    } finally {
      await app.close();
    }
  }, 60000);

  it('closes pool connections on shutdown', async () => {
    const p = pool();
    const app = createApp(config, { ready: async () => true, close: () => p.end() });
    await app.close();
    expect(p.ended).toBe(true);
    await expect(p.query('SELECT 1')).rejects.toThrow();
  }, 30000);
});
