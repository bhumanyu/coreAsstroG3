import {providerCheck,CheckFailure} from './providerCheck';
async function main(){
  if(process.argv.length!==3)throw new Error();
  const result=await providerCheck(process.env,process.argv[2]);
  console.log(JSON.stringify({event:'provider_check_passed',...result}));
}
main().catch((e:unknown)=>{
  console.error(JSON.stringify({event:'provider_check_failed',stage:e instanceof CheckFailure?e.stage:'configuration',
    status:e instanceof CheckFailure?e.status:undefined}));
  process.exitCode=1;
});
