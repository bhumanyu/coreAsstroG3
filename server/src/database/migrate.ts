import { access, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import type { Pool } from 'pg';
export const MIGRATION_NAMES = ['001_identity.sql','002_analyses.sql','003_ai_quota.sql','004_ai_audit.sql','005_trusted_analysis.sql','006_ai_governance.sql','007_governance_halt_outcome.sql','008_provider_settlement.sql','009_application_consent.sql','010_production_controls.sql','011_activation_audit.sql','012_provider_aware_consent.sql'] as const;
export type Migration = { name: string; sql: string; checksum: string };
/** Both source-loaded tests (src/database/) and bundled CLIs (dist/) read
 * the same immutable server/migrations directory. Explicit callers retain
 * their selected path and receive ordinary read errors if it is wrong. */
export async function readMigrations(directory?: URL) {
  let selected = directory;
  if (!selected) {
    const candidates = [
      new URL('../../migrations/', import.meta.url), // server/src/database -> server/migrations
      new URL('../migrations/', import.meta.url),    // server/dist -> server/migrations
    ];
    for (const candidate of candidates) {
      try {
        await access(new URL('001_identity.sql',candidate));
        selected = candidate;
        break;
      } catch { /* Test only the documented layouts, never an arbitrary cwd. */ }
    }
    if (!selected) throw new Error('Migration directory not found; tried: ' +
      candidates.map(candidate => new URL('001_identity.sql',candidate).href).join(', '));
  }
  return Promise.all(MIGRATION_NAMES.map(async name => {
    const sql = await readFile(new URL(name,selected),'utf8');
    return {name,sql,checksum:createHash('sha256').update(sql).digest('hex')};
  }));
}
export async function migrate(pool: Pool, migrations: Migration[], expectedNames: readonly string[] = MIGRATION_NAMES): Promise<void> {
  if (migrations.map(m=>m.name).join(',') !== expectedNames.join(',')) throw new Error('Unexpected migration set');
  const client = await pool.connect();
  let destroy = false;
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(50305)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
    const {rows} = await client.query<{name:string;checksum:string}>('SELECT name, checksum FROM schema_migrations');
    const applied = new Map(rows.map(r=>[r.name,r.checksum]));
    if (rows.some(r=>!migrations.some(m=>m.name===r.name && m.checksum===r.checksum))) throw new Error('Migration history mismatch');
    for (const m of migrations) {
      if (applied.has(m.name)) continue;
      await client.query(m.sql);
      await client.query('INSERT INTO schema_migrations(name,checksum) VALUES ($1,$2)',[m.name,m.checksum]);
    }
    await client.query('COMMIT');
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { destroy = true; }
    throw error;
  } finally { client.release(destroy); }
}
export async function migrationsReady(pool: Pool, migrations: Migration[], signal?: AbortSignal): Promise<boolean> {
  try {
    signal?.throwIfAborted();
    // Do not race the query against cancellation: await its actual settlement.
    // Pool connection/query/statement timeouts bound this single operation.
    const {rows}=await pool.query<{name:string;checksum:string}>('SELECT name,checksum FROM schema_migrations');
    signal?.throwIfAborted();
    return rows.length===migrations.length && migrations.length===MIGRATION_NAMES.length && migrations.every(m=>rows.some(r=>r.name===m.name && r.checksum===m.checksum));
  } catch { return false; }
}
