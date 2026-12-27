import { parseServerConfig } from './config/serverConfig';
import { createDatabasePool } from './database/pool';
import { readMigrations, migrationsReady } from './database/migrate';
import { createApp } from './app';
import { parseAuthConfig } from './auth/authConfig';
import { createTokenVerifier } from './auth/tokenVerifier';
import { createIdentityRepository } from './auth/identityRepository';
import { createAuthService } from './auth/authService';
async function main() {
  const config=parseServerConfig(process.env);
  const authConfig=parseAuthConfig(process.env);
  const migrations=await readMigrations(new URL('../migrations/',import.meta.url));
  const pool=createDatabasePool(config);
  const auth=authConfig ? createAuthService(createTokenVerifier(authConfig),createIdentityRepository(pool)) : undefined;
  const app=createApp(config,{ready:signal=>migrationsReady(pool,migrations,signal),close:()=>pool.end(),auth});
  try { await app.listen({host:config.HOST,port:config.PORT}); } catch(error) { await app.close();throw error; }
  const stop=()=>{void app.close().catch(()=>{process.exitCode=1;});};
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
main().catch(()=>{process.stderr.write('Server startup failed\n');process.exitCode=1;});
