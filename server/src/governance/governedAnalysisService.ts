import type { Principal } from '../auth/identityRepository';
import type { createTrustedAnalysisService, TrustedAnalysisReceipt } from '../analysis/trustedAnalysisService';
import type { GovernanceService, ReservationResult } from './governanceService';

export class GovernanceDenied extends Error {
  constructor(readonly reason: Exclude<ReservationResult,{ok:true}>['reason'] | 'LEASE_LOST') {
    super('Governed analysis unavailable');
    this.name='GovernanceDenied';
  }
}

/** Future HTTP composition must use this wrapper, not the raw AI-05D creator. */
export function createGovernedAnalysisService(governance: GovernanceService,
  trusted: ReturnType<typeof createTrustedAnalysisService>) {
  return {
    async create(principal: Principal, birthInput: unknown, requestId: string, signal?: AbortSignal): Promise<TrustedAnalysisReceipt> {
      const p={...principal};
      const reservation=await governance.reserve(p,{kind:'ANALYSIS_CREATE'},requestId,signal);
      if (!reservation.ok) throw new GovernanceDenied(reservation.reason);
      const lease=reservation.lease;
      const deadline=AbortSignal.timeout(Math.max(0,lease.expiresAtMs-Date.now()));
      const effectiveSignal=signal ? AbortSignal.any([signal,deadline]) : deadline;
      let receipt:TrustedAnalysisReceipt;
      try {
        effectiveSignal.throwIfAborted();
        if (!await governance.isActive(lease,effectiveSignal)) throw new GovernanceDenied('LEASE_LOST');
        receipt=await trusted.create(p,birthInput,effectiveSignal);
        effectiveSignal.throwIfAborted();
      } catch (error) {
        await governance.finish(lease,effectiveSignal.aborted?'CANCELLED':'FAILED');
        throw error;
      }
      const settled=await governance.finish(lease,'SUCCEEDED');
      effectiveSignal.throwIfAborted();
      if (settled.outcome!=='SUCCEEDED' || !settled.newlySettled ||
          !await trusted.recheckAuthorization(p,receipt.analysisId,receipt.revisionId,receipt.snapshotHash,effectiveSignal)) {
        throw new GovernanceDenied('LEASE_LOST');
      }
      return receipt;
    },
  };
}
