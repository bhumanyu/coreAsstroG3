import { runAi03ExplanationFromServer, type RunProductAiExplanationOptions } from '../product/aiExplanationService';
import type { AiExplanationResult } from '../product/aiExplanationTypes';
import { isAi03Task, type Ai03Task } from '../types/ai03Task';
import type { Ai03ServerComposition } from './createAi03ServerComposition';

export interface Ai03Principal { readonly subject: string; readonly tenantId: string }
export type Ai03AuthResult = { readonly ok: true; readonly principal: Ai03Principal } | { readonly ok: false; readonly reason: 'UNAUTHENTICATED' | 'IDENTITY_UNAVAILABLE' };
export interface Ai03Auth { authenticate(request: Request): Promise<Ai03AuthResult> }
export interface Ai03StoredAnalysis {
  readonly horoscope: RunProductAiExplanationOptions['horoscope'];
  readonly domainInterpretations: RunProductAiExplanationOptions['domainInterpretations'];
  readonly lifeAnalysis: RunProductAiExplanationOptions['lifeAnalysis'];
  readonly temporalState: RunProductAiExplanationOptions['temporalState'];
  readonly ruleVersion: string;
  readonly interpretationPolicyVersion: string;
}
export interface Ai03AnalysisLoader {
  /** Must atomically authorize access for this principal and load immutable stored analysis. */
  loadAuthorized(principal: Ai03Principal, analysisId: string, signal?: AbortSignal): Promise<Ai03StoredAnalysis | null>;
  recheckAuthorization?(principal: Ai03Principal, analysisId: string): Promise<boolean>;
}
export interface Ai03Quota {
  /** Atomically charge a quota unit and reserve concurrency; null denotes exhaustion. */
  reserve(principal: Ai03Principal, analysisId: string, signal?: AbortSignal): Promise<string | null>;
  /** Release concurrency only. Never refund the charged unit, including REJECT. */
  release(reservationId: string): Promise<void>;
}
export interface Ai03ExecutionDependencies {
  readonly analysisLoader: Ai03AnalysisLoader;
  readonly quota: Ai03Quota;
  readonly composition: Ai03ServerComposition;
}
export type Ai03ExecutionFailure = 'UNAUTHENTICATED' | 'IDENTITY_UNAVAILABLE' | 'INVALID_REQUEST' | 'NOT_FOUND' | 'QUOTA_EXCEEDED' | 'VERSION_PROVENANCE_REQUIRED' | 'EXECUTION_FAILED';
export type Ai03ExecutionResult = { readonly ok: true; readonly result: AiExplanationResult } | { readonly ok: false; readonly reason: Ai03ExecutionFailure };
export async function executeAi03Explanation(principal: Ai03Principal | null, analysisId: string, task: Ai03Task, deps: Ai03ExecutionDependencies, signal?: AbortSignal): Promise<Ai03ExecutionResult> {
  if (!principal || typeof principal.subject !== 'string' || !principal.subject.trim() || typeof principal.tenantId !== 'string' || !principal.tenantId.trim()) return { ok: false, reason: 'UNAUTHENTICATED' };
  if (typeof analysisId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(analysisId) || !isAi03Task(task)) return { ok: false, reason: 'INVALID_REQUEST' };
  try {
    signal?.throwIfAborted();
    const analysis = await deps.analysisLoader.loadAuthorized(principal, analysisId, signal);
    signal?.throwIfAborted();
    if (!analysis) return { ok: false, reason: 'NOT_FOUND' };
    if (typeof analysis.ruleVersion !== 'string' || !analysis.ruleVersion.trim() || typeof analysis.interpretationPolicyVersion !== 'string' || !analysis.interpretationPolicyVersion.trim()) return { ok: false, reason: 'VERSION_PROVENANCE_REQUIRED' };
    const reservation = await deps.quota.reserve(principal, analysisId, signal);
    if (!reservation) return { ok: false, reason: 'QUOTA_EXCEEDED' };
    try {
      signal?.throwIfAborted();
      const result = await runAi03ExplanationFromServer({
        horoscope: analysis.horoscope, domainInterpretations: analysis.domainInterpretations,
        lifeAnalysis: analysis.lifeAnalysis, temporalState: analysis.temporalState,
        task, requestedMode: 'ENFORCE', router: deps.composition.aiRouter, routingMode: 'REMOTE_ONLY',
        preferredProviderId: deps.composition.preferredProviderId,
        providerTimeoutMs: deps.composition.timeoutMs, signal,
        analysisProvenance: {
          ruleVersion: analysis.ruleVersion,
          interpretationPolicyVersion: analysis.interpretationPolicyVersion
        }
      });
      signal?.throwIfAborted();
      if (deps.analysisLoader.recheckAuthorization && !await deps.analysisLoader.recheckAuthorization(principal, analysisId)) return { ok: false, reason: 'NOT_FOUND' };
      signal?.throwIfAborted();
      return { ok: true, result };
    } finally { await deps.quota.release(reservation); }
  } catch { return { ok: false, reason: 'EXECUTION_FAILED' }; }
}
