import { parseServerConfig } from '../config/serverConfig';
import { createDatabasePool } from '../database/pool';
import { assertRuntimeRole } from './runtimeRole';
async function main(){
  const pool=createDatabasePool(parseServerConfig(process.env));
  try{await assertRuntimeRole(pool);console.log('Runtime role privilege check passed');}
  finally{await pool.end();}
}
main().catch(()=>{process.stderr.write('Runtime role privilege check failed\n');process.exitCode=1;});
