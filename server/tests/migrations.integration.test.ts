import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createTrustedAnalysisService } from '../src/analysis/trustedAnalysisService';
import { CANONICAL_BIRTH_DETAILS } from '../../src/test/fixtures/canonicalChart';
import pg from 'pg';
import type { Pool } from 'pg';
import { createApp } from '../src/app';
import { createIdentityRepository } from '../src/auth/identityRepository';
import { createAuthService } from '../src/auth/authService';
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
  it('enforces issuer identity, tenant membership, ownership and revocation in PostgreSQL', async () => {
    const p = pool();
    await migrate(p, await readMigrations(new URL('../migrations/', import.meta.url)));
    await p.query("INSERT INTO tenants(id) VALUES ('auth_tenant_a'),('auth_tenant_b')");
    await p.query(`INSERT INTO users(id,issuer,subject) VALUES
      ('auth_user_a','https://issuer.example.invalid/','subject-a'),
      ('auth_user_b','https://issuer.example.invalid/','subject-b'),
      ('auth_user_other','https://other.example.invalid/','subject-a')`);
    await p.query(`INSERT INTO tenant_memberships(tenant_id,user_id) VALUES
      ('auth_tenant_a','auth_user_a'),('auth_tenant_a','auth_user_b'),
      ('auth_tenant_b','auth_user_a'),('auth_tenant_b','auth_user_other')`);
    await p.query(`INSERT INTO analyses
      (id,tenant_id,owner_user_id,snapshot,snapshot_hash,rule_version,
       interpretation_policy_version,engine_version,schema_version,expires_at)
      VALUES
      ('auth_chart_a','auth_tenant_a','auth_user_a','{}',repeat('a',64),'r','p','e','s',now()+interval '1 hour'),
      ('auth_chart_b','auth_tenant_a','auth_user_b','{}',repeat('b',64),'r','p','e','s',now()+interval '1 hour'),
      ('auth_chart_c','auth_tenant_b','auth_user_a','{}',repeat('c',64),'r','p','e','s',now()+interval '1 hour'),
      ('auth_chart_expired','auth_tenant_a','auth_user_a','{}',repeat('d',64),'r','p','e','s',now()-interval '1 hour'),
      ('auth_chart_null','auth_tenant_a','auth_user_a','{}',repeat('e',64),'r','p','e','s',NULL)`);
    const repo = createIdentityRepository(p);
    const identity = { issuer: 'https://issuer.example.invalid/', externalSubject: 'subject-a', expiresAtMs: Date.now()+60000 };
    const principal = await repo.resolve(identity, 'auth_tenant_a');
    expect(principal?.subject).toBe('auth_user_a');
    expect(await repo.resolve({...identity, issuer:'https://other.example.invalid/'}, 'auth_tenant_a')).toBeNull();
    expect(await repo.resolve({...identity, issuer:'https://other.example.invalid/'}, 'auth_tenant_b')).toMatchObject({ subject:'auth_user_other' });
    expect(await repo.resolve(identity,'missing')).toBeNull();
    expect(await repo.canAccessAnalysis(principal!, 'auth_chart_a')).toBe(true);
    for (const id of ['auth_chart_b','auth_chart_c','auth_chart_expired','auth_chart_null','missing']) {
      expect(await repo.canAccessAnalysis(principal!, id)).toBe(false);
    }
    const auth = createAuthService(async () => ({ ok:true, identity }), repo);
    const app = createApp(config, { ready: async () => true, auth });
    const headers = { authorization:'Bearer a.b.c', 'x-coreastro-tenant':'auth_tenant_a' };
    try {
      expect((await app.inject({url:'/v1/analyses/auth_chart_a/access',headers})).statusCode).toBe(200);
      expect((await app.inject({url:'/v1/analyses/auth_chart_b/access',headers})).statusCode).toBe(404);
      await p.query("UPDATE analyses SET revoked_at=now() WHERE id='auth_chart_a'");
      expect(await repo.canAccessAnalysis(principal!, 'auth_chart_a')).toBe(false);
      await p.query("UPDATE analyses SET revoked_at=NULL, deleted_at=now() WHERE id='auth_chart_a'");
      expect(await repo.canAccessAnalysis(principal!, 'auth_chart_a')).toBe(false);
      await p.query("UPDATE analyses SET deleted_at=NULL WHERE id='auth_chart_a'");
      await p.query("UPDATE users SET disabled_at=now() WHERE id='auth_user_a'");
      expect(await repo.resolve(identity,'auth_tenant_a')).toBeNull();
      expect(await repo.canAccessAnalysis(principal!, 'auth_chart_a')).toBe(false);
      await p.query("UPDATE users SET disabled_at=NULL WHERE id='auth_user_a'");
      await p.query("UPDATE tenants SET disabled_at=now() WHERE id='auth_tenant_a'");
      expect(await repo.resolve(identity,'auth_tenant_a')).toBeNull();
      expect(await repo.canAccessAnalysis(principal!, 'auth_chart_a')).toBe(false);
      await p.query("UPDATE tenants SET disabled_at=NULL WHERE id='auth_tenant_a'");
      await p.query("UPDATE tenant_memberships SET revoked_at=now() WHERE tenant_id='auth_tenant_a' AND user_id='auth_user_a'");
      expect(await repo.canAccessAnalysis(principal!, 'auth_chart_a')).toBe(false);
      expect((await app.inject({url:'/v1/auth/me',headers})).statusCode).toBe(403);
      expect(await repo.resolve(identity,'auth_tenant_b')).not.toBeNull();
    } finally { await app.close(); }
  }, 30000);
  it('creates and loads an immutable trusted revision under active owner authorization', async () => {
    const p = pool();
    await migrate(p, await readMigrations(new URL('../migrations/', import.meta.url)));
    await p.query("INSERT INTO tenants(id) VALUES ('d_tenant_a'),('d_tenant_b')");
    await p.query("INSERT INTO users(id,issuer,subject) VALUES ('d_owner','test','d-owner'),('d_other','test','d-other')");
    await p.query("INSERT INTO tenant_memberships(tenant_id,user_id) VALUES ('d_tenant_a','d_owner'),('d_tenant_a','d_other'),('d_tenant_b','d_owner')");
    const owner = { subject: 'd_owner', tenantId: 'd_tenant_a', expiresAtMs: Date.now() + 120000 };
    const service = createTrustedAnalysisService(p, 'a'.repeat(40));
    await expect(service.create({ ...owner, subject: 'missing' }, CANONICAL_BIRTH_DETAILS)).rejects.toThrow('Analysis unavailable');
    await expect(service.create({ ...owner, expiresAtMs: 0 }, CANONICAL_BIRTH_DETAILS)).rejects.toThrow('Analysis unavailable');
    await expect(service.create(owner, { ...CANONICAL_BIRTH_DETAILS, snapshot: {} })).rejects.toThrow('Invalid trusted birth input');
    const receipt = await service.create(owner, CANONICAL_BIRTH_DETAILS);
    const { analysisId, revisionId, snapshotHash } = receipt;
    expect(receipt).not.toHaveProperty('snapshot');
    const loaded = await service.loadAuthorized(owner, analysisId, revisionId);
    expect(loaded?.hash).toBe(snapshotHash);
    expect(loaded?.snapshot.metadata.asOf).toBe(receipt.asOf);
    expect(loaded?.snapshot.data.domainInterpretations.length).toBeGreaterThanOrEqual(2);
    expect(await service.recheckAuthorization(owner, analysisId, revisionId, snapshotHash)).toBe(true);
    expect(await service.recheckAuthorization(owner, analysisId, revisionId, '0'.repeat(64))).toBe(false);
    for (const unauthorized of [{ ...owner, subject: 'd_other' }, { ...owner, tenantId: 'd_tenant_b' },
      { ...owner, expiresAtMs: 0 }]) {
      expect(await service.loadAuthorized(unauthorized, analysisId, revisionId)).toBeNull();
      expect(await service.recheckAuthorization(unauthorized, analysisId, revisionId, snapshotHash)).toBe(false);
    }
    expect(await service.loadAuthorized(owner, analysisId, randomUUID())).toBeNull();
    for (const assignment of ["snapshot = '{}'::jsonb", "snapshot_hash = repeat('0',64)",
      "revision_id = NULL", "expires_at = now()", "owner_user_id = 'd_other'", "rule_version = 'fake'"]) {
      await expect(p.query('UPDATE analyses SET ' + assignment + ' WHERE id=$1', [analysisId])).rejects.toThrow('immutable');
    }
    await p.query("UPDATE tenant_memberships SET revoked_at=now() WHERE tenant_id='d_tenant_a' AND user_id='d_owner'");
    expect(await service.loadAuthorized(owner, analysisId, revisionId)).toBeNull();
    expect(await service.recheckAuthorization(owner, analysisId, revisionId, snapshotHash)).toBe(false);
    await p.query("UPDATE tenant_memberships SET revoked_at=NULL WHERE tenant_id='d_tenant_a' AND user_id='d_owner'");
    await p.query('UPDATE analyses SET revoked_at=now() WHERE id=$1', [analysisId]);
    expect(await service.loadAuthorized(owner, analysisId, revisionId)).toBeNull();
    await expect(p.query('UPDATE analyses SET revoked_at=NULL WHERE id=$1', [analysisId])).rejects.toThrow('immutable');
    // Legacy snapshots remain untrusted even if owned and unexpired.
    const legacyId = randomUUID();
    await p.query(`INSERT INTO analyses (id,tenant_id,owner_user_id,snapshot,snapshot_hash,rule_version,
      interpretation_policy_version,engine_version,schema_version,expires_at)
      VALUES ($1,'d_tenant_a','d_owner','{}',repeat('a',64),'legacy','legacy','legacy','legacy',now()+interval '1 day')`, [legacyId]);
    expect(await service.loadAuthorized(owner, legacyId, revisionId)).toBeNull();
    await expect(p.query('UPDATE analyses SET revision_id=$2 WHERE id=$1', [legacyId,randomUUID()])).rejects.toThrow('legacy');
  }, 120000);

});
