import type { Pool } from 'pg';

export type RetentionResult={operations:number;audit:number;analyses:number;applied:boolean};

/** Operator-only, offline maintenance. Preserve current quota buckets, policy
 * latch, unresolved settlements, and all legacy references. Expiry is not
 * deletion. A dry-run executes the same SQL then verifies rollback. */
export async function runRetention(pool:Pool,cutoff:Date,batch:number,apply=false):Promise<RetentionResult>{
  if(!Number.isFinite(cutoff.getTime())||!Number.isInteger(batch)||batch<1||batch>1000)
    throw new Error('Invalid retention arguments');
  const c=await pool.connect();
  let destroy=false;
  try{
    await c.query('BEGIN');
    // Serialize with migration and block writes while selecting candidates.
    // Never run online; lock timeout is preferable to competing with admission.
    await c.query('SELECT pg_advisory_xact_lock(50305)');
    await c.query('LOCK TABLE analyses, ai_governance_operations, ai_governance_audit, quota_leases, ai_audit IN SHARE ROW EXCLUSIVE MODE');
    const state=await c.query<{safe:boolean}>(`SELECT $1::timestamptz <= clock_timestamp()-interval '30 days'
      AND NOT EXISTS (SELECT 1 FROM ai_governance_operations WHERE (finished_at IS NULL OR hold_until_expiry) AND expires_at>clock_timestamp())
      AND NOT EXISTS (SELECT 1 FROM quota_leases WHERE released_at IS NULL AND expires_at>clock_timestamp()) AS safe`,[cutoff]);
    if(state.rows[0]?.safe!==true)throw new Error('Retention cutoff too recent or active leases remain');
    const operations=await c.query<{lease_id:string}>(`SELECT lease_id FROM ai_governance_operations o
      WHERE finished_at<$1 AND expires_at<$1
      AND NOT EXISTS (SELECT 1 FROM ai_governance_audit a WHERE a.lease_id=o.lease_id AND a.created_at >= $1)
      ORDER BY finished_at,lease_id LIMIT $2`,[cutoff,batch]);
    const ids=operations.rows.map(r=>r.lease_id);
    const linked=await c.query('DELETE FROM ai_governance_audit WHERE lease_id=ANY($1::uuid[])',[ids]);
    const removed=await c.query('DELETE FROM ai_governance_operations WHERE lease_id=ANY($1::uuid[])',[ids]);
    const denied=await c.query(`DELETE FROM ai_governance_audit WHERE id IN (
      SELECT id FROM ai_governance_audit WHERE lease_id IS NULL AND created_at<$1 ORDER BY created_at,id LIMIT $2)`,[cutoff,batch]);
    const charts=await c.query(`DELETE FROM analyses WHERE id IN (
      SELECT a.id FROM analyses a WHERE a.expires_at<$1
        AND NOT EXISTS (SELECT 1 FROM ai_governance_operations o WHERE o.analysis_id=a.id)
        AND NOT EXISTS (SELECT 1 FROM quota_leases l WHERE l.analysis_id=a.id)
        AND NOT EXISTS (SELECT 1 FROM ai_audit x WHERE x.analysis_id=a.id)
      ORDER BY a.expires_at,a.id LIMIT $2)`,[cutoff,batch]);
    await c.query(apply?'COMMIT':'ROLLBACK');
    return {operations:removed.rowCount??0,audit:(linked.rowCount??0)+(denied.rowCount??0),analyses:charts.rowCount??0,applied:apply};
  }catch(error){try{await c.query('ROLLBACK');}catch{destroy=true;}throw error;}
  finally{c.release(destroy);}
}
