import { certifyStaging,parseStagingConfig,StagingCertificationFailure } from './stagingCertification';
async function main(){
  if(process.argv.length!==3)throw new Error('Specify one mode');
  const config=parseStagingConfig(process.env,process.argv[2]);
  console.log(JSON.stringify({event:'staging_certification',...await certifyStaging(config)}));
}
// Never print exceptions containing HTTP responses or credentials. On failure
// do not retry a potentially charged request; inspect audit and billing first.
main().catch(e=>{console.error(JSON.stringify({event:'staging_certification_failed',stage:e instanceof StagingCertificationFailure?e.stage:'configuration'}));process.exitCode=1;});
