import { parseServerConfig } from '../config/serverConfig';
import { createDatabasePool } from '../database/pool';
import { readMigrations,migrationsReady } from '../database/migrate';
import { runRetention } from './retention';

async function main(){
  const args=process.argv.slice(2);
  if(args.length!==1||!['--dry-run','--apply'].includes(args[0]))throw new Error('Specify --dry-run or --apply');
  const apply=args[0]==='--apply';
  if(process.env.COREASTRO_RETENTION_OFFLINE_ACK!=='all-workers-stopped' ||
    (apply&&process.env.COREASTRO_RETENTION_APPLY_ACK!=='approved-retention-and-backup'))
    throw new Error('Explicit offline and apply approval required');
  const raw=process.env.COREASTRO_RETENTION_CUTOFF??'';
  if(!/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/.test(raw))throw new Error('Specify UTC cutoff');
  const cutoff=new Date(raw);
  if(!Number.isFinite(cutoff.getTime())||cutoff.toISOString()!==raw)throw new Error('Invalid cutoff');
  const batch=Number(process.env.COREASTRO_RETENTION_BATCH??'100');
  const pool=createDatabasePool(parseServerConfig(process.env));
  try{
    if(!await migrationsReady(pool,await readMigrations(new URL('../migrations/',import.meta.url))))throw new Error('Migration mismatch');
    console.log(JSON.stringify({event:'retention_result',...await runRetention(pool,cutoff,batch,apply)}));
  }finally{await pool.end();}
}
main().catch(()=>{process.stderr.write('Retention failed; inspect offline prerequisites and transaction outcome\n');process.exitCode=1;});
