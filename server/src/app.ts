import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import type { ServerConfig } from './config/serverConfig';
import { installOriginPolicy } from './security/originPolicy';
import { installRequestDeadline } from './security/requestDeadline';
import { installIngressLimiter, trackIngressWork } from './security/ingressLimiter';
import { registerAuthRoutes } from './auth/authRoutes';
import type { AuthService } from './auth/authService';
import { registerApplicationRoutes,type ApplicationServices } from './application/applicationRoutes';
import { installApplicationCors } from './security/applicationCors';
import { logEvent } from './observability/logger';
export function createApp(config: ServerConfig, dependencies: {ready: (signal: AbortSignal) => Promise<boolean>; close?: () => Promise<void>; auth?: AuthService; application?:ApplicationServices}) {
  const app = Fastify({logger:false,disableRequestLogging:true,genReqId:()=>randomUUID(),requestIdHeader:false,bodyLimit:4096,requestTimeout:30000,connectionTimeout:30000,trustProxy:false,exposeHeadRoutes:false});
  installIngressLimiter(app,config.GLOBAL_INGRESS_LIMIT);
  installRequestDeadline(app,config.REQUEST_DEADLINE_MS);
  installOriginPolicy(app,config.ALLOWED_ORIGINS);
  app.addHook('onRequest',async(request,reply)=>{reply.header('x-request-id',request.id).header('cache-control','no-store');});
  if (dependencies.application) {
    if (!dependencies.auth || !config.COREASTRO_APPLICATION_AI_ENABLED) throw new Error('Application requires enabled authentication');
    installApplicationCors(app,config.ALLOWED_ORIGINS);
  }
  app.addHook('onResponse',async(request,reply)=>logEvent({requestId:request.id,event:'request_complete',statusCode:reply.statusCode,durationMs:reply.elapsedTime}));
  app.setErrorHandler((error,request,reply)=>{
    const status = (error as {statusCode?: unknown}).statusCode;
    const allowed = typeof status === 'number' && Number.isInteger(status) && ((status >= 400 && status < 500) || status === 503);
    const statusCode = allowed ? status : 500;
    const codes: Record<number,string> = {400:'BAD_REQUEST',401:'UNAUTHENTICATED',403:'FORBIDDEN',404:'NOT_FOUND',405:'METHOD_NOT_ALLOWED',408:'REQUEST_TIMEOUT',409:'CONFLICT',413:'BODY_TOO_LARGE',415:'UNSUPPORTED_MEDIA_TYPE',429:'TOO_MANY_REQUESTS',503:'SERVICE_UNAVAILABLE'};
    logEvent({requestId:request.id,event:'request_error',statusCode});
    if (!reply.sent) void reply.code(statusCode).send({error:codes[statusCode] ?? (statusCode === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR')});
  });
  app.setNotFoundHandler((_request,reply)=>reply.code(404).send({error:'NOT_FOUND'}));
  app.get('/health/live',async()=>({status:'live'}));
  app.get('/health/ready',async(request,reply)=>{
    let ready=false;
    try { ready=await trackIngressWork(request, async()=>{
      request.deadlineSignal.throwIfAborted();
      const value=await dependencies.ready(request.deadlineSignal);
      request.deadlineSignal.throwIfAborted();
      return value;
    }); } catch {/* no database details */}
    if (reply.sent || reply.raw.destroyed || request.deadlineSignal.aborted) return;
    return reply.code(ready?200:503).send({status:ready?'ready':'not_ready'});
  });
  if (dependencies.auth) registerAuthRoutes(app, dependencies.auth);
  if (dependencies.application && dependencies.auth) registerApplicationRoutes(app,dependencies.auth,dependencies.application,dependencies.ready);
  app.addHook('onClose',async()=>{await dependencies.close?.();});
  return app;
}
