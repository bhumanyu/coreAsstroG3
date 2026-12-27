import { parseServerConfig } from './config/serverConfig';
import { createDatabasePool } from './database/pool';
import { readMigrations, migrationsReady } from './database/migrate';
import { createApp } from './app';
async function main() {
  const config=parseServerConfig(process.env);
  const migrations=await readMigrations(new URL('../migrations/',import.meta.url));
  const pool=createDatabasePool(config);
  const app=createApp(config,{ready:signal=>migrationsReady(pool,migrations,signal),close:()=>pool.end()});
  try { await app.listen({host:config.HOST,port:config.PORT}); } catch(error) { await app.close();throw error; }
  const stop=()=>{void app.close().catch(()=>{process.exitCode=1;});};
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
main().catch(()=>{process.stderr.write('Server startup failed\n');process.exitCode=1;});
