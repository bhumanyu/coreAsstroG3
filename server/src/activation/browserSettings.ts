import type {AuthConfig} from '../auth/authConfig';
import {parseRemoteConfig} from '../../../src/ai/application/remoteConfig';
import {exactOrigin} from './probe';

// Construct only public Vite fields. Never serialize the operator environment.
export function browserSettings(auth:AuthConfig,p:{authorization_endpoint:string;token_endpoint:string},env:NodeJS.ProcessEnv){
  const web=exactOrigin(env.COREASTRO_PROBE_WEB_ORIGIN);
  const mode=env.COREASTRO_OAUTH_TARGET_PARAMETER;
  if(!['resource','audience','none'].includes(mode??''))throw new Error('Invalid target mode');
  const fields={
    VITE_COREASTRO_APPLICATION_AI_ENABLED:'true',
    VITE_COREASTRO_API_ORIGIN:exactOrigin(env.COREASTRO_PROBE_API_ORIGIN),
    VITE_COREASTRO_AUTH_ISSUER:auth.issuer,
    VITE_COREASTRO_AUTH_AUTHORIZE_URL:p.authorization_endpoint,
    VITE_COREASTRO_AUTH_TOKEN_URL:p.token_endpoint,
    VITE_COREASTRO_AUTH_CLIENT_ID:auth.clientId,
    VITE_COREASTRO_AUTH_REDIRECT_URI:web+'/',
    ...(mode==='audience'?{VITE_COREASTRO_AUTH_AUDIENCE:auth.audience}:{}),
    ...(mode==='resource'?{VITE_COREASTRO_AUTH_RESOURCE:auth.audience}:{})
  };
  if(!parseRemoteConfig(fields,web)||Object.values(fields).some(v=>/[\s#"'$\x00-\x1f]/.test(v)))
    throw new Error('Invalid browser settings');
  return Object.entries(fields).map(([key,value])=>key+'='+value).join('\n');
}
