import {describe,it,expect,vi} from 'vitest';
import {createApp} from '../src/app';
import {parseServerConfig} from '../src/config/serverConfig';
import {isAllowedOrigin} from '../src/security/originPolicy';
import {redactLogFields} from '../src/observability/logger';
const config=parseServerConfig({DATABASE_URL:'postgresql://localhost/coreastro',ALLOWED_ORIGINS:'https://app.example.invalid'});
describe('health-only host',()=>{
 it('uses exact origin matching',()=>{
  expect(isAllowedOrigin('https://app.example.invalid',config.ALLOWED_ORIGINS)).toBe(true);
  for(const v of [undefined,'null','https://app.example.invalid.evil.test','https://app.example.invalid/','http://app.example.invalid']) expect(isAllowedOrigin(v,config.ALLOWED_ORIGINS)).toBe(false);
 });
 it('exposes only health routes and maps readiness failures',async()=>{
  const ready=vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  const app=createApp(config,{ready});
  try {
   expect((await app.inject('/health/live')).json()).toEqual({status:'live'});
   expect((await app.inject('/health/ready')).statusCode).toBe(503);
   expect((await app.inject('/health/ready')).statusCode).toBe(200);
   expect((await app.inject({url:'/health/live',headers:{origin:'https://evil.test'}})).statusCode).toBe(403);
   expect((await app.inject({method:'POST',url:'/v1/ai/explanations',headers:{origin:config.ALLOWED_ORIGINS[0]}})).statusCode).toBe(404);
  } finally {await app.close();}
 });
 it('responds at the request deadline',async()=>{
  let finish!: (value:boolean)=>void;
  const app=createApp({...config,REQUEST_DEADLINE_MS:20},{ready:()=>new Promise(resolve=>{finish=resolve;})});
  try {const response=await app.inject('/health/ready');expect(response.statusCode).toBe(408);expect(response.json()).toEqual({error:'REQUEST_DEADLINE'});}
  finally {finish?.(false);await app.close();}
 });
 it('holds the ingress slot after deadline until underlying readiness settles and propagates abort',async()=>{
  let finish!: (value:boolean)=>void;
  let signal!:AbortSignal;
  const ready=vi.fn((s:AbortSignal)=>{signal=s;return new Promise<boolean>(resolve=>{finish=resolve;});});
  const app=createApp({...config,REQUEST_DEADLINE_MS:30,GLOBAL_INGRESS_LIMIT:1},{ready});
  try {
   const response=await app.inject('/health/ready');
   expect(response.statusCode).toBe(408);expect(signal.aborted).toBe(true);
   expect((await app.inject('/health/live')).statusCode).toBe(503);
   finish(false);
   await vi.waitFor(async()=>expect((await app.inject('/health/live')).statusCode).toBe(200));
  } finally {finish?.(false);await app.close();}
 });
 it('preserves body limit errors and sanitizes unknown failures',async()=>{
  const app=createApp(config,{ready:async()=>true});
  // Test-only routes exercise the host error boundary; production exposes health only.
  app.post('/test-body',async()=>({ok:true}));
  app.get('/test-error',async()=>{throw new Error('PRIVATE_SECRET');});
  try {
   const tooLarge=await app.inject({method:'POST',url:'/test-body',headers:{origin:config.ALLOWED_ORIGINS[0],'content-type':'application/json'},payload:JSON.stringify({value:'x'.repeat(5000)})});
   expect(tooLarge.statusCode).toBe(413);expect(tooLarge.json()).toEqual({error:'BODY_TOO_LARGE'});
   const unknown=await app.inject('/test-error');expect(unknown.statusCode).toBe(500);expect(unknown.json()).toEqual({error:'INTERNAL_ERROR'});
  } finally {await app.close();}
 });
 it('limits concurrent ingress',async()=>{
  let finish!: (value:boolean)=>void;let entered!:()=>void;
  const started=new Promise<void>(r=>{entered=r;});
  const app=createApp({...config,GLOBAL_INGRESS_LIMIT:1},{ready:()=>new Promise(resolve=>{finish=resolve;entered();})});
  try {const pending=app.inject('/health/ready').then(x=>x);await started;expect((await app.inject('/health/live')).statusCode).toBe(503);finish(true);await pending;expect((await app.inject('/health/live')).statusCode).toBe(200);}
  finally {finish?.(false);await app.close();}
 });
 it('logs only allowlisted fields',()=>{
  const fields={requestId:'private-token',event:'request_complete' as const,statusCode:200,token:'secret',birthDetails:'secret',prompt:'secret'};
  expect(redactLogFields(fields)).toEqual({requestId:'unknown',event:'request_complete',statusCode:200});
 });
});
