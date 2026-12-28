import {parseServerConfig} from '../config/serverConfig';
import {createDatabasePool} from '../database/pool';
import {auditReport,parseAuditSelection} from './auditReport';
async function main(){
  const env=process.env,selection=parseAuditSelection(process.argv.slice(2));
  const config=parseServerConfig({NODE_ENV:env.NODE_ENV,DATABASE_URL:env.COREASTRO_AUDIT_DATABASE_URL,
    DB_TLS_REQUIRED:env.DB_TLS_REQUIRED,ALLOWED_ORIGINS:'https://unused.invalid'});
  const url=new URL(config.DATABASE_URL);
  if(env.NODE_TLS_REJECT_UNAUTHORIZED==='0'||((config.NODE_ENV==='production'||!['localhost','127.0.0.1','[::1]'].includes(url.hostname))&&!config.DB_TLS_REQUIRED))
    throw new Error('Verified database TLS required');
  const pool=createDatabasePool(config);
  try{
    const report=await auditReport(pool,{tenant:env.COREASTRO_AUDIT_TENANT_ID??'',user:env.COREASTRO_AUDIT_USER_ID??''},selection,env.COREASTRO_AUDIT_DATABASE_NAME??'',new URL('../migrations/',import.meta.url));
    console.log(JSON.stringify(report));
    if(!['VERIFIED','RECONCILED'].includes(report.status)||report.policyHalted!==false)process.exitCode=2;
  }finally{await pool.end();}
}
main().catch(()=>{console.error(JSON.stringify({event:'audit_failed',reason:'Check arguments, target database, migration ledger, TLS and read permissions'}));process.exitCode=1;});
