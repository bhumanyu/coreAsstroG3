import type { FastifyInstance } from 'fastify';
import { isAllowedOrigin } from './originPolicy';
const methods:Readonly<Record<string,readonly string[]>>={
  '/v1/auth/me':['GET'],'/v1/ai/capabilities':['GET'],'/v1/ai/usage':['GET'],
  '/v1/analyses':['POST'],'/v1/ai/explanations':['POST']
};
// The access probe is registered by auth/authRoutes.ts, not applicationRoutes.ts.
const methodFor=(path:string):readonly string[]|undefined=>methods[path]??
  (/^\/v1\/analyses\/[a-zA-Z0-9_-]+\/(?:access|revisions\/[a-zA-Z0-9_-]+)$/.test(path)?['GET']:undefined);
const headers=new Set(['authorization','x-coreastro-tenant','content-type']);
export function installApplicationCors(app:FastifyInstance,origins:readonly string[]) {
  app.addHook('onRequest',async(r,reply)=>{
    const origin=r.headers.origin;
    if(typeof origin!=='string'||!isAllowedOrigin(origin,origins))return;
    const supported=methodFor(r.url.split('?')[0]);
    if(!supported)return;
    reply.header('access-control-allow-origin',origin).header('vary','Origin, Access-Control-Request-Method, Access-Control-Request-Headers')
      .header('access-control-expose-headers','x-request-id');
    if(r.method!=='OPTIONS')return;
    const method=r.headers['access-control-request-method'];
    const requested=r.headers['access-control-request-headers'];
    if(typeof method!=='string'||!supported.includes(method)||
      (requested!==undefined&&(typeof requested!=='string'||requested.split(',').some(h=>!headers.has(h.trim().toLowerCase())))))
      return reply.code(403).send({error:'CORS_DENIED'});
    return reply.header('access-control-allow-methods',supported.join(', ')).header('access-control-allow-headers',[...headers].join(', '))
      .header('access-control-max-age','300').code(204).send();
  });
  // Explicit preflight routes; the hook refuses unrecognized methods/headers.
  for(const path of [...Object.keys(methods),'/v1/analyses/:analysisId/access','/v1/analyses/:analysisId/revisions/:revisionId'])
    app.options(path,async(_r,reply)=>reply.code(403).send({error:'CORS_DENIED'}));
}
