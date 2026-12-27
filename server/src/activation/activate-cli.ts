import {LiveFailure,liveApproval} from './firstLive';
import {browserSettings} from './browserSettings';
import {parseAuthConfig} from '../auth/authConfig';
import {discover,login,callback} from './provider';
import {target} from './membership';
import {checkApi,exactOrigin} from './probe';
import {APPLICATION_SCOPES} from '../../../src/ai/application/applicationContract';
let stage='configuration';
async function main(){
  const env=process.env,auth=parseAuthConfig(env);
  const [mode,...rest]=process.argv.slice(2);
  if(!auth||(mode!=='first-live'&&rest.length)||!['discover','browser-env','login','probe','probe-chart','first-live'].includes(mode))throw new Error();
  const approval=mode==='first-live'?liveApproval(env,rest):undefined;
  stage='discovery';
  const provider=await discover(auth);
  if(mode==='discover'){
    console.log(JSON.stringify({issuer:auth.issuer,authorize:provider.authorization_endpoint,token:provider.token_endpoint,
      jwks:provider.jwks_uri,callback,s256Advertised:!!provider.code_challenge_methods_supported?.includes('S256')}));
    return;
  }
  if(mode==='browser-env'){console.log(browserSettings(auth,provider,env));return;}
  stage='identity_configuration';
  const t=target(env),parameter=env.COREASTRO_OAUTH_TARGET_PARAMETER;
  if(parameter!=='audience'&&parameter!=='resource'&&parameter!=='none')throw new Error();
  stage='pkce_and_signed_identity';
  const session=await login(auth,provider,parameter,t.subject);
  const scopes=Object.values(APPLICATION_SCOPES).every(scope=>session.scopes.includes(scope));
  if(!scopes){stage='missing_scopes';throw new Error();}
  if(mode==='login'){console.log(JSON.stringify({verified:true,subjectMatches:true,requiredScopes:true}));return;}
  stage='api_configuration';
  const api=exactOrigin(env.COREASTRO_PROBE_API_ORIGIN),web=exactOrigin(env.COREASTRO_PROBE_WEB_ORIGIN);
  const other=env.COREASTRO_PROBE_NONMEMBER_TENANT;
  if(!other||(!approval&&env.COREASTRO_REMOTE_AI_ENABLED!=='false')||env.COREASTRO_APPLICATION_AI_ENABLED!=='true')throw new Error();
  stage='authenticated_api';
  const result=await checkApi(api,web,session.token,t,other,mode==='probe-chart',fetch,approval);
  console.log(JSON.stringify({event:'activation_passed',...result}));
}
main().catch((e:unknown)=>{
  const safe=['Preflight','Anonymous access','CORS or caching','Account mismatch','Tenant isolation',
    'Flags, scopes or halt','Remote activation mismatch','Receipt or accounting mismatch','Login timed out','Signed identity mismatch'];
  console.error(JSON.stringify({event:'activation_failed',stage:e instanceof LiveFailure?e.stage:stage,...(e instanceof Error&&safe.includes(e.message)?{reason:e.message}:{})}));
  process.exitCode=1;
});
