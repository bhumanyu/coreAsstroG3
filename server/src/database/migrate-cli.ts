import { parseServerConfig } from '../config/serverConfig';
import { createDatabasePool } from './pool';
import { migrate, readMigrations, migrationsReady } from './migrate';
async function main() {
  const pool = createDatabasePool(parseServerConfig(process.env));
  try {
    const migrations = await readMigrations(new URL('../migrations/',import.meta.url));
    await migrate(pool,migrations);
    if (!await migrationsReady(pool,migrations)) throw new Error('Migration verification failed');
  } finally { await pool.end(); }
}
main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Migration failed: ${message}\n`);
  process.exitCode = 1;
});
