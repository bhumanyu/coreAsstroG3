import pg from 'pg';
import type { ServerConfig } from '../config/serverConfig';
export function createDatabasePool(config: ServerConfig): pg.Pool {
  const pool = new pg.Pool({connectionString:config.DATABASE_URL,...(config.DB_TLS_REQUIRED?{ssl:{rejectUnauthorized:true}}:{}),options:'-c search_path=public',max:config.DB_POOL_MAX,connectionTimeoutMillis:config.DB_CONNECT_TIMEOUT_MS,statement_timeout:config.DB_STATEMENT_TIMEOUT_MS,lock_timeout:config.DB_LOCK_TIMEOUT_MS,query_timeout:config.DB_STATEMENT_TIMEOUT_MS+1000, idleTimeoutMillis:10000});
  pool.on('error', () => { process.stderr.write('Database idle connection failed\n'); });
  return pool;
}
