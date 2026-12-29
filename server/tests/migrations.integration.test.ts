import {auditReport} from '../src/activation/auditReport';
import {manageMembership} from '../src/activation/membership';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { randomUUID } from 'node:crypto';
import { AI05F_MODEL, AI05F_PRICING_VERSION } from '../src/ai/openAiResponses';
import { createGovernanceService, type ReservationResult } from '../src/governance/governanceService';
import { createTrustedAnalysisService } from '../src/analysis/trustedAnalysisService';
import { CANONICAL_BIRTH_DETAILS } from '../../src/test/fixtures/canonicalChart';
import pg from 'pg';
import type { Pool } from 'pg';
import { createApp } from '../src/app';
import { createIdentityRepository } from '../src/auth/identityRepository';
import { createAuthService } from '../src/auth/authService';
import { parseServerConfig } from '../src/config/serverConfig';
import { runRetention } from '../src/production/retention';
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

  it('serializes distributed governance admission, charges budgets, expires leases and audits settlement', async () => {
    const p=pool(), p2=pool();
    await migrate(p,await readMigrations(new URL('../migrations/',import.meta.url)));
    await p.query("INSERT INTO tenants(id) VALUES ('e_a'),('e_b'),('e_c')");
    await p.query("INSERT INTO users(id,issuer,subject) VALUES ('e_u','test','e-u'),('e_v','test','e-v'),('e_w','test','e-w')");
    await p.query("INSERT INTO tenant_memberships(tenant_id,user_id) VALUES ('e_a','e_u'),('e_a','e_v'),('e_a','e_w'),('e_b','e_u'),('e_c','e_u')");
    const policy={
      global:{dailyRequests:30,dailyCostMicrousd:1000,concurrent:3},
      tenant:{dailyRequests:15,dailyCostMicrousd:500,concurrent:2},
      principal:{dailyRequests:5,dailyCostMicrousd:200,concurrent:1},
      leaseMs:3000,explanationCostMicrousd:100,
    };
    const g=createGovernanceService(p,policy), other=createGovernanceService(p2,policy);
    const pa={tenantId:'e_a',subject:'e_u',expiresAtMs:Date.now()+120_000};
    const pv={...pa,subject:'e_v'}, pw={...pa,subject:'e_w'}, pb={...pa,tenantId:'e_b'}, pc={...pa,tenantId:'e_c'};
    const create={kind:'ANALYSIS_CREATE'} as const;
    const get=(r:ReservationResult)=>{if(!r.ok)throw new Error('Expected admission: '+r.reason);return r.lease;};
    const req=()=>randomUUID();
    const pair=await Promise.all([g.reserve(pa,create,req()),other.reserve(pa,create,req())]);
    expect(pair.filter(r=>r.ok)).toHaveLength(1);
    expect(pair.filter(r=>!r.ok)).toEqual([{ok:false,reason:'LIMIT'}]);
    const first=get(pair.find(r=>r.ok)!);
    expect(await other.reserve(pa,create,first.requestId)).toEqual({ok:false,reason:'DUPLICATE'});
    expect(await other.isActive(first)).toBe(true);
    const second=get(await other.reserve(pv,create,req()));
    expect(await g.reserve(pw,create,req())).toEqual({ok:false,reason:'LIMIT'}); // tenant cap
    const third=get(await g.reserve(pb,create,req()));
    expect(await other.reserve(pc,create,req())).toEqual({ok:false,reason:'LIMIT'}); // global cap
    expect(await g.finish(first,'REJECTED')).toEqual({outcome:'REJECTED',newlySettled:true});
    expect(await other.finish(first,'SUCCEEDED')).toEqual({outcome:'REJECTED',newlySettled:false});
    expect(await g.isActive(first)).toBe(false);
    await g.finish(second,'FAILED');
    await other.finish(third,'CANCELLED');
    const global=async()=> (await p.query<{charged_count:string;charged_cost_microusd:string}>(
      "SELECT charged_count,charged_cost_microusd FROM quota_buckets WHERE scope='GLOBAL' AND scope_key='AI-05E-v1:global' ORDER BY window_start DESC LIMIT 1")).rows[0];
    expect(await global()).toEqual({charged_count:'3',charged_cost_microusd:'0'});
    await expect(createGovernanceService(p2,{...policy,leaseMs:4000}).reserve(pa,create,req())).rejects.toThrow('policy mismatch');
    const expired=get(await g.reserve(pc,create,req()));
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,expired.expiresAtMs-Date.now()+80)));
    expect(await other.isActive(expired)).toBe(false);
    expect(await g.recordExpired()).toBe(1);
    expect(await other.recordExpired()).toBe(0);
    const replacement=get(await other.reserve(pc,create,req()));
    expect(await g.finish(expired,'SUCCEEDED')).toEqual({outcome:'EXPIRED',newlySettled:true});
    await other.finish(replacement,'SUCCEEDED');
    // Exact revision authorization is metadata-only at admission. The AI-05D
    // integrity loader is still mandatory before any provider call.
    const analysisId=randomUUID(), revisionId=randomUUID(), snapshotHash='a'.repeat(64);
    await p.query(`INSERT INTO analyses(id,tenant_id,owner_user_id,snapshot,snapshot_hash,rule_version,
      interpretation_policy_version,engine_version,schema_version,expires_at,revision_id,analysis_as_of,input_fingerprint,configuration_fingerprint)
      VALUES($1,'e_a','e_u','{}',$2,'rules','policy','engine','AI-05D-v1',now()+interval '1 day',$3,now(),$2,$2)`,
      [analysisId,snapshotHash,revisionId]);
    const explain={kind:'EXPLANATION',analysisId,revisionId,snapshotHash,task:'CAREER_ANALYSIS'} as const;
    expect(await g.reserve(pv,explain,req())).toEqual({ok:false,reason:'UNAVAILABLE'});
    expect(await g.reserve(pb,explain,req())).toEqual({ok:false,reason:'UNAVAILABLE'});
    expect(await g.reserve({...pa,expiresAtMs:0},explain,req())).toEqual({ok:false,reason:'UNAVAILABLE'});
    expect(await g.reserve(pa,{...explain,revisionId:randomUUID()},req())).toEqual({ok:false,reason:'UNAVAILABLE'});
    expect(await g.reserve(pa,{...explain,snapshotHash:'b'.repeat(64)},req())).toEqual({ok:false,reason:'UNAVAILABLE'});
    const e1=get(await g.reserve(pa,{...explain,consentVersion:'AI-05G-v1',providerTarget:'openai'},req()));
    expect((await p.query('SELECT provider_target FROM ai_governance_operations WHERE lease_id=$1',[e1.leaseId])).rows[0]).toEqual({provider_target:'openai'});
    await expect(p.query("UPDATE ai_governance_operations SET provider_target='ollama-dev' WHERE lease_id=$1",[e1.leaseId])).rejects.toThrow('immutable');
    expect((await p.query('SELECT consent_version FROM ai_governance_operations WHERE lease_id=$1',[e1.leaseId])).rows[0]).toEqual({consent_version:'AI-05G-v1'});
    expect(e1.reservedCostMicrousd).toBe(100);
    await p.query("UPDATE tenant_memberships SET revoked_at=now() WHERE tenant_id='e_a' AND user_id='e_u'");
    expect(await other.isActive(e1)).toBe(false);
    expect(await g.finish(e1,'SUCCEEDED',20)).toEqual({outcome:'ACCESS_REVOKED',newlySettled:true});
    await expect(p.query('UPDATE ai_governance_operations SET consent_version=NULL WHERE lease_id=$1',[e1.leaseId])).rejects.toThrow('immutable');
    await p.query("UPDATE tenant_memberships SET revoked_at=NULL WHERE tenant_id='e_a' AND user_id='e_u'");
    const e2=get(await other.reserve(pa,{...explain,providerTarget:'ollama-dev'},req()));
    await expect(g.finish(e2,'FAILED',20)).rejects.toThrow('Ollama cannot report OpenAI cost or usage');
    expect(await g.finish(e2,'FAILED',0,{holdUntilExpiry:true})).toEqual({outcome:'FAILED',newlySettled:true});
    expect(await g.readOwnUsage(pa)).toMatchObject({activeLeases:1});
    expect(await other.isActive(e2)).toBe(false);
    expect(await auditReport(p,{tenant:'e_a',user:'e_u'},{kind:'request',id:e2.requestId},databaseName)).toMatchObject({selectedProvider:'ollama-dev',costEvidence:'LOCAL_ZERO_EXTERNAL_COST',chargedMicrousd:'100',reportedCostMicrousd:'0',status:'REVIEW'});
    expect(await other.reserve(pa,create,req())).toEqual({ok:false,reason:'LIMIT'});
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,e2.expiresAtMs-Date.now()+80)));
    expect(await g.reserve(pa,explain,req())).toEqual({ok:false,reason:'LIMIT'}); // 200 budget, no refund
    expect(await global()).toEqual({charged_count:'7',charged_cost_microusd:'200'});
    expect(await g.readOwnUsage(pa)).toMatchObject({chargedRequests:3,chargedCostMicrousd:'200',activeLeases:0});
    expect(await g.readOwnUsage(pb)).toMatchObject({chargedRequests:1,chargedCostMicrousd:'0'});
    expect(await g.readOwnUsage({...pa,expiresAtMs:0})).toBeNull();
    for (let i=0;i<3;i++) {
      const counted=get(await g.reserve(pc,create,req()));
      await other.finish(counted,'FAILED');
    }
    expect(await g.reserve(pc,create,req())).toEqual({ok:false,reason:'LIMIT'}); // count cap, zero cost
    expect(await g.readOwnUsage(pc)).toMatchObject({chargedRequests:5,chargedCostMicrousd:'0'});
    // An overrun is accounted against the original bucket and latches future admission.
    const analysisB=randomUUID(), revisionB=randomUUID();
    await p.query(`INSERT INTO analyses(id,tenant_id,owner_user_id,snapshot,snapshot_hash,rule_version,
      interpretation_policy_version,engine_version,schema_version,expires_at,revision_id,analysis_as_of,input_fingerprint,configuration_fingerprint)
      VALUES($1,'e_a','e_v','{}',$2,'rules','policy','engine','AI-05D-v1',now()+interval '1 day',$3,now(),$2,$2)`,
      [analysisB,snapshotHash,revisionB]);
    const unaffected=get(await other.reserve(pb,create,req()));
    const e3=get(await g.reserve(pv,{...explain,analysisId:analysisB,revisionId:revisionB},req()));
    expect(await other.finish(e3,'FAILED',150,{usage:{model:AI05F_MODEL,pricingVersion:AI05F_PRICING_VERSION,countTokens:250,inputTokens:250,outputTokens:0},contractViolation:false})).toEqual({outcome:'COST_OVERRUN',newlySettled:true});
    expect((await p.query('SELECT provider_model,provider_count_tokens,provider_input_tokens,provider_output_tokens,actual_cost_microusd FROM ai_governance_operations WHERE lease_id=$1',[e3.leaseId])).rows[0]).toEqual({
      provider_model:AI05F_MODEL,provider_count_tokens:250,provider_input_tokens:250,provider_output_tokens:0,actual_cost_microusd:'150'});
    await expect(p.query('UPDATE ai_governance_operations SET provider_input_tokens=1 WHERE lease_id=$1',[e3.leaseId])).rejects.toThrow('immutable');
    expect(await g.finish(e3,'SUCCEEDED',150)).toEqual({outcome:'COST_OVERRUN',newlySettled:false});
    expect(await global()).toEqual({charged_count:'12',charged_cost_microusd:'350'});
    expect(await other.finish(unaffected,'SUCCEEDED')).toEqual({outcome:'HALTED',newlySettled:true});
    expect(await g.finish(unaffected,'SUCCEEDED')).toEqual({outcome:'HALTED',newlySettled:false});
    expect((await p.query("SELECT event FROM ai_governance_audit WHERE lease_id=$1 ORDER BY id",[unaffected.leaseId])).rows).toEqual([{event:'RESERVED'},{event:'HALTED'}]);
    expect(await g.reserve(pb,create,req())).toEqual({ok:false,reason:'HALTED'});
    expect((await p.query("SELECT 1 FROM ai_governance_audit WHERE event='COST_OVERRUN'")).rowCount).toBe(1);
    expect((await p.query("SELECT 1 FROM ai_governance_audit WHERE event='EXPIRED' AND lease_id=$1",[expired.leaseId])).rowCount).toBe(1);
    const report=await auditReport(p,{tenant:'e_a',user:'e_v'},{kind:'request',id:e3.requestId},databaseName);
    expect(report).toMatchObject({status:'REVIEW',costEvidence:'OPENAI_TELEMETRY',chargedMicrousd:'150',auditConsistent:true,outcome:'COST_OVERRUN',policyHalted:true});
    const day=new Date().toISOString().slice(0,10);
    expect(await auditReport(p,{tenant:'e_a',user:'e_v'},{kind:'day',day},databaseName)).toMatchObject({
      quotaMatches:true,expectedRequests:'2',chargedMicrousd:'150',openAiEstimatedMicrousd:'150',auditAnomalies:'0'});
    expect(await auditReport(p,{tenant:'e_a',user:'e_u'},{kind:'request',id:e3.requestId},databaseName)).toMatchObject({status:'NOT_FOUND'});
    await expect(auditReport(p,{tenant:'e_a',user:'e_u'},{kind:'day',day},'wrong_database')).rejects.toThrow('Unexpected database');
    await expect(p.query('UPDATE ai_governance_operations SET expires_at=now() WHERE lease_id=$1',[first.leaseId])).rejects.toThrow('immutable');
    await expect(p.query("UPDATE ai_governance_audit SET event='FAILED' WHERE lease_id=$1",[first.leaseId])).rejects.toThrow('append-only');
  },60000);

  it('applies 009-011 then 012 in order, preserving historical consent rows and immutability',async()=>{
    const migrations=await readMigrations(new URL('../migrations/',import.meta.url));
    const names=migrations.map(m=>m.name);
    expect(names.indexOf('009_application_consent.sql')).toBeLessThan(names.indexOf('011_activation_audit.sql'));
    expect(names.indexOf('011_activation_audit.sql')).toBeLessThan(names.indexOf('012_provider_aware_consent.sql'));
    const consentDb=`coreastro_migration_test_${randomUUID().replaceAll('-','').slice(0,12)}`;
    assertDisposableDatabaseName(consentDb);
    await adminPool!.query(`CREATE DATABASE ${pg.escapeIdentifier(consentDb)}`);
    const consentUrl=new URL(databaseUrl);
    consentUrl.pathname='/'+consentDb;
    consentUrl.hash='';
    const p=new pg.Pool({connectionString:consentUrl.toString(),max:2,
      connectionTimeoutMillis:config.DB_CONNECT_TIMEOUT_MS,
      statement_timeout:config.DB_STATEMENT_TIMEOUT_MS,
      lock_timeout:config.DB_LOCK_TIMEOUT_MS,
      query_timeout:config.DB_STATEMENT_TIMEOUT_MS+1000,
      idleTimeoutMillis:10000});
    p.on('error',()=>{});
    try {
      // Historical state: everything through 011, before the provider-aware constraint.
      const through011=migrations.filter(m=>m.name<='011_activation_audit.sql');
      await migrate(p,through011,through011.map(m=>m.name));
      await p.query("INSERT INTO tenants(id) VALUES ('m_tenant')");
      await p.query("INSERT INTO users(id,issuer,subject) VALUES ('m_user','test','m-user')");
      await p.query("INSERT INTO tenant_memberships(tenant_id,user_id) VALUES ('m_tenant','m_user')");
      const insertCreate=async(consent:string|null)=>{
        const leaseId=randomUUID();
        await p.query(`INSERT INTO ai_governance_operations
          (lease_id,request_id,tenant_id,user_id,kind,policy_fingerprint,window_start,created_at,expires_at,token_expires_at,reserved_cost_microusd,consent_version)
          VALUES ($1,$2,'m_tenant','m_user','ANALYSIS_CREATE',$3,now(),now(),now()+interval '1 hour',now()+interval '1 hour',0,$4)`,
          [leaseId,randomUUID(),'a'.repeat(64),consent]);
        return leaseId;
      };
      const historicalOpenAi=await insertCreate('AI-05G-v1');
      const historicalNull=await insertCreate(null);
      // 012 applies on top without rewriting or invalidating historical rows.
      await migrate(p,migrations);
      expect(await ledgerCount(p)).toBe(migrations.length);
      const persisted=async(leaseId:string)=>(await p.query<{consent_version:string|null}>(
        'SELECT consent_version FROM ai_governance_operations WHERE lease_id=$1',[leaseId])).rows[0]?.consent_version;
      expect(await persisted(historicalOpenAi)).toBe('AI-05G-v1');
      expect(await persisted(historicalNull)).toBeNull();
      const ollama=await insertCreate('AI-05G-OLLAMA-v1');
      expect(await persisted(ollama)).toBe('AI-05G-OLLAMA-v1');
      await expect(insertCreate('AI-05G-unknown')).rejects.toThrow();
      // Immutability still blocks consent_version and provider_target changes.
      await expect(p.query("UPDATE ai_governance_operations SET consent_version='AI-05G-v1' WHERE lease_id=$1",[ollama]))
        .rejects.toThrow('immutable');
      await expect(p.query("UPDATE ai_governance_operations SET provider_target='openai' WHERE lease_id=$1",[ollama]))
        .rejects.toThrow('immutable');
      // An EXPLANATION reservation can carry the Ollama consent and provider target.
      const analysisId=randomUUID(),revisionId=randomUUID(),snapshotHash='b'.repeat(64);
      await p.query(`INSERT INTO analyses(id,tenant_id,owner_user_id,snapshot,snapshot_hash,rule_version,
        interpretation_policy_version,engine_version,schema_version,expires_at,revision_id,analysis_as_of,input_fingerprint,configuration_fingerprint)
        VALUES($1,'m_tenant','m_user','{}',$2,'rules','policy','engine','AI-05D-v1',now()+interval '1 day',$3,now(),$2,$2)`,
        [analysisId,snapshotHash,revisionId]);
      const explainLease=randomUUID();
      await p.query(`INSERT INTO ai_governance_operations
        (lease_id,request_id,tenant_id,user_id,kind,analysis_id,revision_id,snapshot_hash,task,policy_fingerprint,
         window_start,created_at,expires_at,token_expires_at,reserved_cost_microusd,consent_version,provider_target)
        VALUES($1,$2,'m_tenant','m_user','EXPLANATION',$3,$4,$5,'CAREER_ANALYSIS',$6,now(),now(),now()+interval '1 hour',now()+interval '1 hour',50000,'AI-05G-OLLAMA-v1','ollama-dev')`,
        [explainLease,randomUUID(),analysisId,revisionId,snapshotHash,'a'.repeat(64)]);
      expect((await p.query<{consent_version:string;provider_target:string}>(
        'SELECT consent_version,provider_target FROM ai_governance_operations WHERE lease_id=$1',[explainLease])).rows[0])
        .toEqual({consent_version:'AI-05G-OLLAMA-v1',provider_target:'ollama-dev'});
      await expect(p.query("UPDATE ai_governance_operations SET consent_version='AI-05G-v1' WHERE lease_id=$1",[explainLease]))
        .rejects.toThrow('immutable');
      await expect(p.query("UPDATE ai_governance_operations SET provider_target='openai' WHERE lease_id=$1",[explainLease]))
        .rejects.toThrow('immutable');
    } finally {
      await p.end();
      await adminPool!.query(`DROP DATABASE IF EXISTS ${pg.escapeIdentifier(consentDb)} WITH (FORCE)`);
    }
  },30000);

  it('retains unresolved leases, quota counters and referenced charts; dry-run rolls back',async()=>{
    // Retention has a deliberately global safety gate. Other tests in this
    // file create temporary held/active leases; share no database with them.
    const retentionDatabase=`coreastro_migration_test_${randomUUID().replaceAll('-', '').slice(0,12)}`;
    assertDisposableDatabaseName(retentionDatabase);
    await adminPool!.query(`CREATE DATABASE ${pg.escapeIdentifier(retentionDatabase)}`);
    const retentionUrl=new URL(databaseUrl);
    retentionUrl.pathname='/'+retentionDatabase;
    retentionUrl.hash='';
    const p=new pg.Pool({
      connectionString:retentionUrl.toString(),max:2,
      connectionTimeoutMillis:config.DB_CONNECT_TIMEOUT_MS,
      statement_timeout:config.DB_STATEMENT_TIMEOUT_MS,
      lock_timeout:config.DB_LOCK_TIMEOUT_MS,
      query_timeout:config.DB_STATEMENT_TIMEOUT_MS+1000,
      idleTimeoutMillis:10000,
    });
    p.on('error',()=>{});
    try {
    await migrate(p,await readMigrations(new URL('../migrations/',import.meta.url)));
    await p.query("INSERT INTO tenants(id) VALUES ('h_tenant')");
    await p.query("INSERT INTO users(id,issuer,subject) VALUES ('h_user','test','h-user')");
    await p.query("INSERT INTO tenant_memberships(tenant_id,user_id) VALUES ('h_tenant','h_user')");
    // Seed old fixture rows directly; immutable trusted rows cannot be aged by UPDATE.
    const old=randomUUID(),retained=randomUUID(),rev1=randomUUID(),rev2=randomUUID(),hash='a'.repeat(64);
    for(const [id,rev] of [[old,rev1],[retained,rev2]]){
      await p.query(`INSERT INTO analyses(id,tenant_id,owner_user_id,snapshot,snapshot_hash,rule_version,
        interpretation_policy_version,engine_version,schema_version,created_at,expires_at,revision_id,analysis_as_of,input_fingerprint,configuration_fingerprint)
        VALUES($1,'h_tenant','h_user','{}',$2,'rules','policy','engine','AI-05D-v1',
          now()-interval '90 days',now()-interval '89 days',$3,now()-interval '91 days',$2,$2)`,[id,hash,rev]);
    }
    const settled=randomUUID(),unresolved=randomUUID(),settledRequest=randomUUID(),unresolvedRequest=randomUUID();
    for(const [lease,request,analysis,revision,finished] of [[settled,settledRequest,old,rev1,true],[unresolved,unresolvedRequest,retained,rev2,false]]){
      await p.query(`INSERT INTO ai_governance_operations(lease_id,request_id,tenant_id,user_id,kind,analysis_id,revision_id,snapshot_hash,task,
        policy_fingerprint,window_start,created_at,expires_at,token_expires_at,reserved_cost_microusd,finished_at,outcome)
        VALUES($1,$2,'h_tenant','h_user','EXPLANATION',$3,$4,$5,'CAREER_ANALYSIS',$5,
          now()-interval '90 days',now()-interval '90 days',now()-interval '90 days'+interval '1 minute',
          now()-interval '90 days'+interval '15 minutes',50000,
          CASE WHEN $6 THEN now()-interval '90 days'+interval '1 second' ELSE NULL END,
          CASE WHEN $6 THEN 'SUCCEEDED' ELSE NULL END)`,[lease,request,analysis,revision,hash,finished]);
      await p.query(`INSERT INTO ai_governance_audit(request_id,lease_id,tenant_id,user_id,kind,event,policy_fingerprint,created_at)
         VALUES($1,$2,'h_tenant','h_user','EXPLANATION','RESERVED',$3,now()-interval '90 days')`,[request,lease,hash]);
    }
    const cut=new Date(Date.now()-40*86400000);
    const counts=async()=>({
      charts:(await p.query("SELECT count(*)::int AS n FROM analyses WHERE tenant_id='h_tenant'")).rows[0].n,
      ops:(await p.query("SELECT count(*)::int AS n FROM ai_governance_operations WHERE tenant_id='h_tenant'")).rows[0].n,
      buckets:(await p.query('SELECT count(*)::int AS n FROM quota_buckets')).rows[0].n
    });
    const before=await counts();
    await expect(runRetention(p,new Date(),100,true)).rejects.toThrow('cutoff');
    expect(await counts()).toEqual(before);
    expect(await runRetention(p,cut,100,false)).toEqual({operations:1,audit:1,analyses:1,applied:false});
    expect(await counts()).toEqual(before);
    expect(await runRetention(p,cut,100,true)).toEqual({operations:1,audit:1,analyses:1,applied:true});
    expect(await counts()).toEqual({...before,charts:1,ops:1});
    expect((await p.query('SELECT id FROM analyses WHERE tenant_id=$1',['h_tenant'])).rows).toEqual([{id:retained}]);
    expect((await p.query('SELECT lease_id FROM ai_governance_operations WHERE tenant_id=$1',['h_tenant'])).rows).toEqual([{lease_id:unresolved}]);
    expect(await runRetention(p,cut,100,true)).toEqual({operations:0,audit:0,analyses:0,applied:true});
    } finally {
      await p.end();
      // No shared test database is touched, even when an assertion fails.
      await adminPool!.query(`DROP DATABASE IF EXISTS ${pg.escapeIdentifier(retentionDatabase)} WITH (FORCE)`);
    }
  },30000);

  it('provisions exact issuer identities atomically, isolates tenants and never silently restores access',async()=>{
    const p=pool(),p2=pool();
    await migrate(p,await readMigrations(new URL('../migrations/',import.meta.url)));
    const t={issuer:'https://id.example.invalid/',subject:'auth0|la-user',userId:'la_user',tenantId:'la_tenant'};
    const repo=createIdentityRepository(p);
    const principal={issuer:t.issuer,externalSubject:t.subject,expiresAtMs:Date.now()+60000};
    await expect(manageMembership(p,t,'grant',true)).rejects.toThrow('Tenant absent');
    expect((await manageMembership(p,t,'grant',false,true)).changes).toEqual({createUser:true,createTenant:true,grant:true,revoke:false});
    expect((await manageMembership(p,t,'inspect',false)).before).toEqual({user:'absent',tenant:'absent',membership:'absent'});
    const grants=await Promise.all([p,p2].map(db=>manageMembership(db,t,'grant',true,true)));
    expect(grants.filter(r=>r.changes.grant)).toHaveLength(1);
    expect(await repo.resolve(principal,t.tenantId)).toMatchObject({subject:t.userId,tenantId:t.tenantId});
    expect(await repo.resolve(principal,'la_other')).toBeNull();
    for(const change of [{userId:'la_other'},{issuer:'https://other.invalid/'},{subject:'other'}])
      await expect(manageMembership(p,{...t,...change},'grant',true)).rejects.toThrow('Identity conflict');
    await manageMembership(p,t,'revoke',false);
    expect(await repo.resolve(principal,t.tenantId)).not.toBeNull();
    await manageMembership(p,t,'revoke',true);
    expect(await repo.resolve(principal,t.tenantId)).toBeNull();
    expect((await manageMembership(p,t,'revoke',true)).changes.revoke).toBe(false);
    await expect(manageMembership(p,t,'grant',true)).rejects.toThrow('Disabled or revoked');
    await p.query("UPDATE tenants SET disabled_at=now() WHERE id='la_tenant'");
    await expect(manageMembership(p,{...t,userId:'la_other',subject:'new'},'grant',true)).rejects.toThrow('Disabled or revoked');
  },30000);
});
