import type { APPLICATION_CONSENT_VERSION } from '../../../src/ai/application/applicationContract';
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
    async create(principal: Principal, birthInput: unknown, requestId: string, signal?: AbortSignal, consentVersion?:typeof APPLICATION_CONSENT_VERSION): Promise<TrustedAnalysisReceipt> {
      const p={...principal};
      const reservation=await governance.reserve(p,{kind:'ANALYSIS_CREATE',...(consentVersion?{consentVersion}:{})},requestId,signal);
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
        try {
          await governance.finish(lease,effectiveSignal.aborted?'CANCELLED':'FAILED');
        } catch (settlementError) {
          // Attach the secondary failure when possible without replacing an
          // existing cause or mutating frozen/non-Error abort reasons. Errors
          // are internal only; do not serialize their causes to clients.
          try {
            if (error instanceof Error && !('cause' in error)) {
              Object.defineProperty(error,'cause',{value:settlementError,configurable:true,writable:true});
            }
          } catch { /* preserve primary failure */ }
          // Log only a stable operational code, never raw errors or birth/
          // snapshot details. An unreturned lease expires naturally.
          try { process.stderr.write('GOVERNANCE_SETTLEMENT_FAILED_AFTER_ANALYSIS_ERROR\n'); } catch { /* preserve primary failure */ }
        }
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
