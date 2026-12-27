import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import type { ServerConfig } from './config/serverConfig';
import { installOriginPolicy } from './security/originPolicy';
import { installRequestDeadline } from './security/requestDeadline';
import { installIngressLimiter } from './security/ingressLimiter';
import { logEvent } from './observability/logger';
export function createApp(config: ServerConfig, dependencies: {ready: () => Promise<boolean>; close?: () => Promise<void>}) {
  const app = Fastify({logger:false,disableRequestLogging:true,genReqId:()=>randomUUID(),requestIdHeader:false,bodyLimit:4096,requestTimeout:30000,connectionTimeout:30000,trustProxy:false,exposeHeadRoutes:false});
  installIngressLimiter(app,config.GLOBAL_INGRESS_LIMIT);
  installRequestDeadline(app,config.REQUEST_DEADLINE_MS);
  installOriginPolicy(app,config.ALLOWED_ORIGINS);
  app.addHook('onRequest',async(request,reply)=>{reply.header('x-request-id',request.id).header('cache-control','no-store');});
  app.addHook('onResponse',async(request,reply)=>logEvent({requestId:request.id,event:'request_complete',statusCode:reply.statusCode,durationMs:reply.elapsedTime}));
  app.setErrorHandler((_error,request,reply)=>{logEvent({requestId:request.id,event:'request_error',statusCode:500});void reply.code(500).send({error:'INTERNAL_ERROR'});});
  app.setNotFoundHandler((_request,reply)=>reply.code(404).send({error:'NOT_FOUND'}));
  app.get('/health/live',async()=>({status:'live'}));
  app.get('/health/ready',async(_request,reply)=>{
    let ready=false;try{ready=await dependencies.ready();}catch{/* no database details */}
    if (reply.sent) return;
    return reply.code(ready?200:503).send({status:ready?'ready':'not_ready'});
  });
  app.addHook('onClose',async()=>{await dependencies.close?.();});
  return app;
}
