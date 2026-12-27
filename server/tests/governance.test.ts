import {describe,it,expect,vi} from 'vitest';
import {randomUUID} from 'node:crypto';
import { DEFAULT_GOVERNANCE_POLICY, validateGovernancePolicy, utcQuotaWindow } from '../src/governance/governancePolicy';
import { createGovernedAnalysisService } from '../src/governance/governedAnalysisService';
import type { GovernanceService } from '../src/governance/governanceService';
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
});
