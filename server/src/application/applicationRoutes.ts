import type { FastifyInstance,FastifyRequest,FastifyReply } from 'fastify';
import { z } from 'zod';
import type { RemoteTerms } from '../../../src/ai/application/applicationContract';
import type { AuthService,AuthFailure } from '../auth/authService';
import { singleHeader } from '../auth/authRoutes';
import type { Principal } from '../auth/identityRepository';
import { trackIngressWork } from '../security/ingressLimiter';
import { parseTrustedBirth,isRevisionId } from '../analysis/trustedSnapshot';
import { AnalysisAccessDenied,type createTrustedAnalysisService } from '../analysis/trustedAnalysisService';
import { GovernanceDenied,type createGovernedAnalysisService } from '../governance/governedAnalysisService';
import type { GovernanceService } from '../governance/governanceService';
import type { createRealExplanationService } from '../ai/realExplanationService';
import { isAi03Task,type Ai03Task } from '../../../src/ai/types/ai03Task';
import { APPLICATION_CONSENT_VERSION,APPLICATION_SCOPES,OLLAMA_APPLICATION_CONSENT_VERSION,type ApplicationConsentVersion } from '../../../src/ai/application/applicationContract';

export type ApplicationServices = {
  analysis:Pick<ReturnType<typeof createGovernedAnalysisService>,'create'>;
  trusted:Pick<ReturnType<typeof createTrustedAnalysisService>,'readReceipt'|'recheckAuthorization'>;
  governance:Pick<GovernanceService,'readOwnUsage'>;
  consentVersion:ApplicationConsentVersion;
  terms?:RemoteTerms;
  explanation:Pick<ReturnType<typeof createRealExplanationService>,'execute'>|null;
};
const consent=z.enum([APPLICATION_CONSENT_VERSION,OLLAMA_APPLICATION_CONSENT_VERSION]);
const createSchema=z.object({birth:z.unknown(),consentVersion:consent}).strict();
const explainSchema=z.object({analysisId:z.string().refine(isRevisionId),revisionId:z.string().refine(isRevisionId),
  snapshotHash:z.string().regex(/^[a-f0-9]{64}$/),task:z.custom<Ai03Task>(isAi03Task),consentVersion:consent}).strict();
const receiptSchema=z.object({analysisId:z.string().refine(isRevisionId),revisionId:z.string().refine(isRevisionId)}).strict();
const authStatus:Record<AuthFailure,number>={UNAUTHENTICATED:401,FORBIDDEN:403,INVALID_TENANT:400,IDENTITY_UNAVAILABLE:503};
const errorStatus:Record<string,number>={INVALID_REQUEST:400,UNAVAILABLE:404,LIMIT:429,HALTED:503,DUPLICATE:409,
  REJECTED:422,FAILED:503,CANCELLED:408,LEASE_LOST:503,REMOTE_DISABLED:503};
type Response={status:number;body:unknown};
const error=(code:string,status=errorStatus[code]??503):Response=>({status,body:{error:code}});
const ok=(body:unknown,status=200):Response=>({status,body});
const allowed=(p:Principal,scope:string)=>p.scopes?.includes(scope)===true;

export function registerApplicationRoutes(app:FastifyInstance,auth:AuthService,services:ApplicationServices,ready:(signal:AbortSignal)=>Promise<boolean>) {
  type Work=(p:Principal,request:FastifyRequest)=>Promise<Response>;
  const wrap=(scope:string,work:Work)=>(request:FastifyRequest,reply:FastifyReply)=>handle(scope,work,request,reply);
  async function handle(scope:string,work:Work,request:FastifyRequest,reply:FastifyReply) {
    let response:Response;
    try {
      response=await trackIngressWork(request,async()=>{
        const signal=request.deadlineSignal;
        const authenticate=auth.createRequestAuthenticator?.()??auth.authenticate.bind(auth);
        const identity=await authenticate(singleHeader(request,'authorization'),singleHeader(request,'x-coreastro-tenant'),signal);
        signal.throwIfAborted();
        if (!identity.ok) return error(identity.reason,authStatus[identity.reason]);
        const p=identity.principal;
        if(p.expiresAtMs<=Date.now()) return error('UNAUTHENTICATED',401);
        if(!allowed(p,scope)) return error('FORBIDDEN',403);
        if(request.method==='POST'&&!/^application\/json(?:\s*;[^\r\n]*)?$/i.test(singleHeader(request,'content-type')??'')) return error('UNSUPPORTED_MEDIA_TYPE',415);
        if(!await ready(signal))return error('FAILED');
        signal.throwIfAborted();
        const next=await work(p,request);
        signal.throwIfAborted();
        // Reuse only verified claims within this request. Re-resolve active membership
        // and expiry before success; exact revision authorization remains fresh.
        if(next.status<300) {
          const final=await authenticate(singleHeader(request,'authorization'),singleHeader(request,'x-coreastro-tenant'),signal);
          signal.throwIfAborted();
          if(!final.ok) return error(final.reason,authStatus[final.reason]);
          if(final.principal.expiresAtMs<=Date.now())return error('UNAUTHENTICATED',401);
          if(final.principal.subject!==p.subject||final.principal.tenantId!==p.tenantId||!allowed(final.principal,scope))
            return error('FORBIDDEN',403);
          const body=next.body as {analysisId?:unknown;revisionId?:unknown;snapshotHash?:unknown;provenance?:{analysisId?:unknown;revisionId?:unknown;snapshotHash?:unknown}};
          const revision=body.provenance??body;
          if(isRevisionId(revision.analysisId)&&isRevisionId(revision.revisionId)&&typeof revision.snapshotHash==='string'&&
            !await services.trusted.recheckAuthorization(final.principal,revision.analysisId,revision.revisionId,revision.snapshotHash,signal))
            return error('UNAVAILABLE');
          signal.throwIfAborted();
          if(final.principal.expiresAtMs<=Date.now())return error('UNAUTHENTICATED',401);
        }
        return next;
      });
    } catch(e) {
      response=e instanceof GovernanceDenied?error(e.reason):e instanceof AnalysisAccessDenied?error('UNAVAILABLE'):error('FAILED');
    }
    if(reply.sent||reply.raw.destroyed||request.deadlineSignal.aborted)return;
    if(response.status===401)reply.header('www-authenticate','Bearer');
    return reply.code(response.status).send(response.body);
  }
  app.get('/v1/ai/capabilities',wrap(APPLICATION_SCOPES.read,async p=>ok({
    ...(services.explanation&&services.terms?{terms:services.terms}:{}),
    remoteEnabled:!!services.explanation,canCreate:allowed(p,APPLICATION_SCOPES.create),
    canExplain:allowed(p,APPLICATION_SCOPES.explain),consentVersion:services.consentVersion
  })));
  app.get('/v1/ai/usage',wrap(APPLICATION_SCOPES.read,async(p,r)=>{
    const usage=await services.governance.readOwnUsage(p,r.deadlineSignal);
    return usage?ok(usage):error('UNAVAILABLE');
  }));
  app.post('/v1/analyses',wrap(APPLICATION_SCOPES.create,async(p,r)=>{
    const parsed=createSchema.safeParse(r.body);
    if(!parsed.success)return error('INVALID_REQUEST');
    if(parsed.data.consentVersion!==services.consentVersion)return error('INVALID_REQUEST');
    let birth;
    try {birth=parseTrustedBirth(parsed.data.birth,new Date());}catch{return error('INVALID_REQUEST');}
    const receipt=await services.analysis.create(p,birth,r.id,r.deadlineSignal,parsed.data.consentVersion);
    return ok(receipt,201);
  }));
  app.get('/v1/analyses/:analysisId/revisions/:revisionId',wrap(APPLICATION_SCOPES.read,async(p,r)=>{
    const parsed=receiptSchema.safeParse(r.params);
    if(!parsed.success)return error('INVALID_REQUEST');
    const receipt=await services.trusted.readReceipt(p,parsed.data.analysisId,parsed.data.revisionId,r.deadlineSignal);
    return receipt?ok(receipt):error('UNAVAILABLE');
  }));
  app.post('/v1/ai/explanations',wrap(APPLICATION_SCOPES.explain,async(p,r)=>{
    if(!services.explanation)return error('REMOTE_DISABLED');
    const parsed=explainSchema.safeParse(r.body);
    if(!parsed.success)return error('INVALID_REQUEST');
    if(parsed.data.consentVersion!==services.consentVersion)return error('INVALID_REQUEST');
    const result=await services.explanation.execute(p,{...parsed.data,requestId:r.id},r.deadlineSignal);
    return result.ok?ok(result):error(result.reason);
  }));
}
