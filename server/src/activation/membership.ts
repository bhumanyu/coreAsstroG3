import { z } from 'zod';
import type { Pool } from 'pg';
import { isOpaqueId } from '../auth/identityRepository';
import { parseAuthConfig } from '../auth/authConfig';

const id=z.string().refine(isOpaqueId);
const identity=z.object({
  issuer:z.string().url().refine(v=>new URL(v).protocol==='https:'),
  subject:z.string().min(1).max(255).refine(v=>v.trim()===v&&!/[\x00-\x1f\x7f]/.test(v)),
  userId:id,tenantId:id
}).strict();
export function target(env:NodeJS.ProcessEnv){
  const auth=parseAuthConfig(env);
  if(!auth||new URL(auth.issuer).hostname.endsWith('.invalid')||env.COREASTRO_OPERATOR_SUBJECT?.startsWith('REPLACE_WITH_'))throw new Error('Authentication configuration required');
  return identity.parse({issuer:auth.issuer,subject:env.COREASTRO_OPERATOR_SUBJECT,
    userId:env.COREASTRO_OPERATOR_USER_ID,tenantId:env.COREASTRO_OPERATOR_TENANT_ID});
}
export type MembershipTarget=z.infer<typeof identity>;
export type Action='inspect'|'grant'|'revoke';
export async function manageMembership(pool:Pool,input:MembershipTarget,action:Action,apply:boolean,createTenant=false){
  const t=identity.parse(input);
  if(!['inspect','grant','revoke'].includes(action)||typeof apply!=='boolean'||typeof createTenant!=='boolean'||
    (action==='inspect'&&apply)||(createTenant&&action!=='grant'))throw new Error('Invalid action');
  const c=await pool.connect();
  let destroy=false;
  try{
    await c.query('BEGIN');
    // Serializes operator requests, including first-time inserts with no row to lock.
    await c.query('SELECT pg_advisory_xact_lock(50306)');
    const tenant=(await c.query('SELECT disabled_at FROM tenants WHERE id=$1 FOR UPDATE',[t.tenantId])).rows[0];
    const users=(await c.query('SELECT id,issuer,subject,disabled_at FROM users WHERE id=$1 OR (issuer=$2 AND subject=$3) ORDER BY id FOR UPDATE',
      [t.userId,t.issuer,t.subject])).rows;
    const user=users[0];
    if(users.length>1||(user&&(user.id!==t.userId||user.issuer!==t.issuer||user.subject!==t.subject)))
      throw new Error('Identity conflict');
    const member=(await c.query('SELECT revoked_at FROM tenant_memberships WHERE tenant_id=$1 AND user_id=$2 FOR UPDATE',
      [t.tenantId,t.userId])).rows[0];
    const before={tenant:!tenant?'absent':tenant.disabled_at?'disabled':'active',
      user:!user?'absent':user.disabled_at?'disabled':'active',membership:!member?'absent':member.revoked_at?'revoked':'active'};
    if(action==='grant'){
      if(tenant?.disabled_at||user?.disabled_at||member?.revoked_at)throw new Error('Disabled or revoked');
      if(!tenant&&!createTenant)throw new Error('Tenant absent');
      if(!tenant)await c.query('INSERT INTO tenants(id) VALUES ($1)',[t.tenantId]);
      if(!user)await c.query('INSERT INTO users(id,issuer,subject) VALUES($1,$2,$3)',[t.userId,t.issuer,t.subject]);
      if(!member)await c.query('INSERT INTO tenant_memberships(tenant_id,user_id) VALUES($1,$2)',[t.tenantId,t.userId]);
    }
    if(action==='revoke'){
      if(!member)throw new Error('Membership absent');
      if(!member.revoked_at)await c.query('UPDATE tenant_memberships SET revoked_at=clock_timestamp() WHERE tenant_id=$1 AND user_id=$2 AND revoked_at IS NULL',[t.tenantId,t.userId]);
    }
    await c.query(apply?'COMMIT':'ROLLBACK');
    return {action,applied:apply,before,changes:{createTenant:action==='grant'&&!tenant,
      createUser:action==='grant'&&!user,grant:action==='grant'&&!member,revoke:action==='revoke'&&!member.revoked_at}};
  }catch(error){try{await c.query('ROLLBACK');}catch{destroy=true;}throw error;}
  finally{c.release(destroy);}
}
