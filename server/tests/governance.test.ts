import {describe,it,expect,vi} from 'vitest';
import {randomUUID} from 'node:crypto';
import { DEFAULT_GOVERNANCE_POLICY, validateGovernancePolicy, utcQuotaWindow } from '../src/governance/governancePolicy';
import { createGovernedAnalysisService } from '../src/governance/governedAnalysisService';
import type { Pool } from 'pg';
import { createGovernanceService, type GovernanceService, type GovernanceOperation } from '../src/governance/governanceService';
import type { createTrustedAnalysisService } from '../src/analysis/trustedAnalysisService';

describe('AI-05E policy and governed admission',()=>{
  it('validates and freezes a stable policy fingerprint',()=>{
    const result=validateGovernancePolicy(DEFAULT_GOVERNANCE_POLICY);
    expect(result.fingerprint).toMatch(/^[0-9a-f]{64}$/);
    expect(Object.isFrozen(result.policy.principal)).toBe(true);
    expect(validateGovernancePolicy({...DEFAULT_GOVERNANCE_POLICY}).fingerprint).toBe(result.fingerprint);
    for (const override of [{leaseMs:0},{explanationCostMicrousd:0},{explanationCostMicrousd:900_000},
      {principal:{...DEFAULT_GOVERNANCE_POLICY.principal,concurrent:100}}, {unknown:true}]) {
      expect(()=>validateGovernancePolicy({...DEFAULT_GOVERNANCE_POLICY,...override})).toThrow();
    }
  });
  it('uses UTC windows across local offsets and midnight',()=>{
    const w=utcQuotaWindow(new Date('2026-12-27T02:00:00+05:30'));
    expect(w.start.toISOString()).toBe('2026-12-26T00:00:00.000Z');
    expect(w.end.toISOString()).toBe('2026-12-27T00:00:00.000Z');
    expect(utcQuotaWindow(w.end).start.toISOString()).toBe(w.end.toISOString());
  });
  const p={tenantId:'tenant',subject:'user',expiresAtMs:Date.now()+60_000};
  const requestId=randomUUID();
  const lease={leaseId:randomUUID(),requestId,expiresAtMs:Date.now()+60_000,reservedCostMicrousd:0};
  const receipt={analysisId:randomUUID(),revisionId:randomUUID(),snapshotHash:'a'.repeat(64),asOf:'asOf',expiresAt:'expiry'};
  function fixture(){
    const reserve=vi.fn(async()=>({ok:true,lease} as const));
    const isActive=vi.fn(async()=>true);
    const finish=vi.fn(async()=>({outcome:'SUCCEEDED',newlySettled:true} as const));
    const create=vi.fn(async()=>receipt);
    const recheckAuthorization=vi.fn(async()=>true);
    return {reserve,isActive,finish,create,recheckAuthorization,
      service:createGovernedAnalysisService({reserve,isActive,finish} as unknown as GovernanceService,
        {create,recheckAuthorization} as unknown as ReturnType<typeof createTrustedAnalysisService>)};
  }
  it('does not calculate without an active paid admission',async()=>{
    const f=fixture(); f.isActive.mockResolvedValue(false);
    await expect(f.service.create(p,{},requestId)).rejects.toThrow('unavailable');
    expect(f.create).not.toHaveBeenCalled();
    expect(f.finish).toHaveBeenCalledWith(lease,'FAILED');
  });
  it('settles success and rechecks the exact created snapshot',async()=>{
    const f=fixture();
    expect(await f.service.create(p,{},requestId)).toEqual(receipt);
    expect(f.finish).toHaveBeenCalledExactlyOnceWith(lease,'SUCCEEDED');
    expect(f.recheckAuthorization).toHaveBeenCalledWith(p,receipt.analysisId,receipt.revisionId,receipt.snapshotHash,expect.any(AbortSignal));
    f.recheckAuthorization.mockResolvedValue(false);
    await expect(f.service.create(p,{},requestId)).rejects.toThrow('unavailable');
  });
  it('settles failures without returning data or refunding',async()=>{
    const f=fixture(); f.create.mockRejectedValue(new Error('calculation failed'));
    await expect(f.service.create(p,{},requestId)).rejects.toThrow('calculation failed');
    expect(f.finish).toHaveBeenCalledExactlyOnceWith(lease,'FAILED');
  });
  it('preserves the original calculation error and existing cause when settlement fails',async()=>{
    const f=fixture();
    const original=new Error('calculation failed',{cause:new Error('engine cause')});
    f.create.mockRejectedValue(original);
    f.finish.mockRejectedValue(new Error('sensitive settlement detail'));
    const log=vi.spyOn(process.stderr,'write').mockImplementation(()=>true);
    try {
      await expect(f.service.create(p,{},requestId)).rejects.toBe(original);
      expect(original.cause).toEqual(new Error('engine cause'));
      expect(log).toHaveBeenCalledExactlyOnceWith('GOVERNANCE_SETTLEMENT_FAILED_AFTER_ANALYSIS_ERROR\n');
      expect(f.finish).toHaveBeenCalledExactlyOnceWith(lease,'FAILED');
    } finally {log.mockRestore();}
  });
  it('attaches a settlement failure as cause when the original Error has no cause',async()=>{
    const f=fixture();
    const original=new Error('calculation failed'), secondary=new Error('settlement failed');
    f.create.mockRejectedValue(original);
    f.finish.mockRejectedValue(secondary);
    const log=vi.spyOn(process.stderr,'write').mockImplementation(()=>true);
    try {
      await expect(f.service.create(p,{},requestId)).rejects.toBe(original);
      expect(original.cause).toBe(secondary);
      expect(Object.keys(original)).not.toContain('cause');
    } finally {log.mockRestore();}
  });
  it('preserves a non-Error caller abort reason if cancellation settlement fails',async()=>{
    const f=fixture(), controller=new AbortController();
    const reason=Object.freeze({code:'CALLER_CANCELLED'});
    f.create.mockImplementation(async()=>{controller.abort(reason);throw reason;});
    f.finish.mockRejectedValue(new Error('database unavailable'));
    const log=vi.spyOn(process.stderr,'write').mockImplementation(()=>true);
    try {
      await expect(f.service.create(p,{},requestId,controller.signal)).rejects.toBe(reason);
      expect(f.finish).toHaveBeenCalledExactlyOnceWith(lease,'CANCELLED');
      expect(log).toHaveBeenCalledTimes(1);
    } finally {log.mockRestore();}
  });

  function dbFixture(options:{expire?:boolean;rollbackFails?:boolean;queryFails?:boolean}={}) {
    const instant=new Date();
    const principal={tenantId:'tenant',subject:'user',expiresAtMs:instant.getTime()+60_000};
    let timeReads=0;
    const query=vi.fn(async(sql:string)=>{
      if(sql==='ROLLBACK' && options.rollbackFails) throw new Error('rollback transport failed');
      if(sql.includes('date_trunc')) {
        return {rows:[{now:++timeReads===2 && options.expire?new Date(principal.expiresAtMs):instant}],rowCount:1};
      }
      if(sql.startsWith('SELECT fingerprint')) return {rows:[{fingerprint:validateGovernancePolicy(DEFAULT_GOVERNANCE_POLICY).fingerprint,halted_at:null}],rowCount:1};
      if(sql.includes('SELECT 1 FROM ai_governance_operations WHERE request_id')) return {rows:[],rowCount:0};
      if(sql.includes('AS global_count')) return {rows:[{global_count:'0',tenant_count:'0',principal_count:'0'}],rowCount:1};
      if(sql.startsWith('SELECT charged_count')) return {rows:[],rowCount:0};
      if(sql.includes('INSERT INTO ai_governance_operations') && options.queryFails) throw new Error('insert transport failed');
      return {rows:[],rowCount:1};
    });
    const release=vi.fn();
    const connect=vi.fn(async()=>({query,release}));
    const service=createGovernanceService({connect} as unknown as Pool,DEFAULT_GOVERNANCE_POLICY);
    return {service,principal,query,release,connect};
  }
  it('rolls back post-insert token expiry and returns a typed unavailable denial',async()=>{
    const f=dbFixture({expire:true});
    expect(await f.service.reserve(f.principal,{kind:'ANALYSIS_CREATE'},randomUUID())).toEqual({ok:false,reason:'UNAVAILABLE'});
    const statements=f.query.mock.calls.map(([s])=>s);
    expect(statements.filter(s=>s.includes('INSERT INTO quota_buckets'))).toHaveLength(3);
    expect(statements.some(s=>s.includes('INSERT INTO ai_governance_operations'))).toBe(true);
    expect(statements.some(s=>s.includes('INSERT INTO ai_governance_audit'))).toBe(true);
    expect(statements.at(-1)).toBe('ROLLBACK');
    expect(statements).not.toContain('COMMIT');
    expect(f.release).toHaveBeenCalledWith(false);
  });
  it('does not turn rollback or unrelated database failure into a typed denial',async()=>{
    const uncertain=dbFixture({expire:true,rollbackFails:true});
    await expect(uncertain.service.reserve(uncertain.principal,{kind:'ANALYSIS_CREATE'},randomUUID())).rejects.toThrow('Governance rollback failed');
    expect(uncertain.release).toHaveBeenCalledWith(true);
    const failure=dbFixture({queryFails:true});
    await expect(failure.service.reserve(failure.principal,{kind:'ANALYSIS_CREATE'},randomUUID())).rejects.toThrow('insert transport failed');
    expect(failure.query.mock.calls.at(-1)?.[0]).toBe('ROLLBACK');
  });
  it('accepts both consent versions, rejects unknown before DB access, and persists consent with provider target',async()=>{
    const f=dbFixture();
    const explain={kind:'EXPLANATION',analysisId:randomUUID(),revisionId:randomUUID(),snapshotHash:'a'.repeat(64),task:'CAREER_ANALYSIS'} as const;
    for(const bad of [{...explain,consentVersion:'AI-05G-unknown'},{kind:'ANALYSIS_CREATE',consentVersion:'AI-05G-unknown'}]){
      expect(await f.service.reserve(f.principal,bad as GovernanceOperation,randomUUID())).toEqual({ok:false,reason:'UNAVAILABLE'});
    }
    expect(f.connect).not.toHaveBeenCalled();
    expect((await f.service.reserve(f.principal,{...explain,consentVersion:'AI-05G-v1',providerTarget:'openai'},randomUUID())).ok).toBe(true);
    expect((await f.service.reserve(f.principal,{...explain,consentVersion:'AI-05G-OLLAMA-v1',providerTarget:'ollama-dev'},randomUUID())).ok).toBe(true);
    expect((await f.service.reserve(f.principal,{kind:'ANALYSIS_CREATE',consentVersion:'AI-05G-OLLAMA-v1'},randomUUID())).ok).toBe(true);
    const inserts=f.query.mock.calls.filter(c=>c[0].includes('INSERT INTO ai_governance_operations'))
      .map(c=>(c as unknown as [string,unknown[]])[1]);
    expect(inserts).toHaveLength(3);
    expect(inserts[0]?.[15]).toBe('AI-05G-v1');
    expect(inserts[0]?.[16]).toBe('openai');
    expect(inserts[1]?.[15]).toBe('AI-05G-OLLAMA-v1');
    expect(inserts[1]?.[16]).toBe('ollama-dev');
    expect(inserts[2]?.[15]).toBe('AI-05G-OLLAMA-v1');
    expect(inserts[2]?.[16]).toBeNull();
  });
  it('validates the operation schema before touching a database connection',async()=>{
    const f=dbFixture();
    const valid={kind:'EXPLANATION',analysisId:randomUUID(),revisionId:randomUUID(),snapshotHash:'a'.repeat(64),task:'CAREER_ANALYSIS'} as const;
    for(const bad of [{...valid,task:'ARBITRARY'}, {...valid,snapshotHash:'bad'}, {...valid,analysisId:undefined},
      {...valid,extra:true},{kind:'ANALYSIS_CREATE',analysisId:randomUUID()},null]) {
      expect(await f.service.reserve(f.principal,bad as GovernanceOperation,randomUUID())).toEqual({ok:false,reason:'UNAVAILABLE'});
    }
    expect(f.connect).not.toHaveBeenCalled();
    expect((await f.service.reserve(f.principal,valid,randomUUID())).ok).toBe(true);
    expect(f.query.mock.calls.at(-1)?.[0]).toBe('COMMIT');
  });

});
