import {parseServerConfig} from '../config/serverConfig';
import {createDatabasePool} from '../database/pool';
import {readMigrations,migrationsReady} from '../database/migrate';
import {manageMembership,target} from './membership';

let stage='arguments';
async function main(){
  const [action,mode,option,...extra]=process.argv.slice(2);
  if((action!=='inspect'&&action!=='grant'&&action!=='revoke')||extra.length||
    (action==='inspect'?mode!==undefined:!['--dry-run','--apply'].includes(mode))||
    (option!==undefined&&(action!=='grant'||option!=='--create-tenant')))throw new Error();
  stage='operator_configuration';
  const env=process.env,t=target(env);
  // Require a separate URL. Never silently use the ordinary API role.
  const config=parseServerConfig({NODE_ENV:env.NODE_ENV,DATABASE_URL:env.COREASTRO_OPERATOR_DATABASE_URL,
    DB_TLS_REQUIRED:env.DB_TLS_REQUIRED,ALLOWED_ORIGINS:'https://unused.invalid'});
  const url=new URL(config.DATABASE_URL);
  if((config.NODE_ENV==='production'||!['localhost','127.0.0.1','[::1]'].includes(url.hostname))&&
    (!config.DB_TLS_REQUIRED||env.NODE_TLS_REJECT_UNAUTHORIZED==='0'))throw new Error();
  const pool=createDatabasePool(config);
  try{
    stage='database_target';
    const db=await pool.query('SELECT current_database() AS name');
    if(db.rows[0]?.name!==env.COREASTRO_OPERATOR_DATABASE_NAME)throw new Error();
    stage='migration_ledger';
    if(!await migrationsReady(pool,await readMigrations(new URL('../migrations/',import.meta.url))))throw new Error();
    stage='membership';
    console.log(JSON.stringify(await manageMembership(pool,t,action,mode==='--apply',option==='--create-tenant')));
  }finally{await pool.end();}
}
main().catch((e:unknown)=>{
  const reasons=['Identity conflict','Disabled or revoked','Tenant absent','Membership absent'];
  const reason=e instanceof Error&&reasons.includes(e.message)?e.message:'Check configuration, permissions and database state';
  console.error(JSON.stringify({event:'membership_failed',stage,reason}));process.exitCode=1;
});
