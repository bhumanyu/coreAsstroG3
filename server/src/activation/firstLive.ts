import type {ApplicationClient} from '../../../src/ai/application/remoteClient';
import {APPLICATION_CONSENT_VERSION, type ApplicationUsage} from '../../../src/ai/application/applicationContract';
import {AyanamsaType} from '../../../src/types';
import {AI05F_MODEL} from '../ai/providerContract';

export type LiveApproval={revision:string;reservation:number};
export function liveApproval(env:NodeJS.ProcessEnv,flags:string[]):LiveApproval{
  const revision=env.COREASTRO_PROBE_BUILD_REVISION;
  const reservation=Number(env.COREASTRO_PROBE_RESERVATION_MICROUSD);
  if(flags.length!==1||flags[0]!=='--approve-one-billable-explanation'||
    env.COREASTRO_REMOTE_AI_ENABLED!=='true'||env.COREASTRO_APPLICATION_AI_ENABLED!=='true'||
    !revision||!/^[0-9a-f]{40}$/.test(revision)||!Number.isSafeInteger(reservation)||reservation<=0||
    reservation>1_000_000_000)throw new Error('Live approval missing');
  return {revision,reservation};
}
export class LiveFailure extends Error{
  constructor(readonly stage:'quota'|'create'|'receipt'|'generate'|'provenance'|'settlement'){super('First live check failed');}
}
// Use an isolated test principal. Atomic budget enforcement remains on the server.
export async function firstLive(client:ApplicationClient,before:ApplicationUsage,approval:LiveApproval){
  let stage:LiveFailure['stage']='quota';
  try{
    // The +2 preflight assumes ANALYSIS_CREATE costs exactly one request under the quota policy.
    if(before.halted||before.activeLeases!==0||before.chargedRequests+2>before.limits.dailyRequests||
       BigInt(before.chargedCostMicrousd)+BigInt(approval.reservation)>BigInt(before.limits.dailyCostMicrousd)||
       Date.parse(before.windowEnd)<=Date.now()+90000)throw new Error();
    stage='create';
    const receipt=await client.create({latitude:0,longitude:0,timeZone:'Etc/UTC',dateTimeStr:'2000-01-01T12:00:00+00:00',
      ayanamsa:AyanamsaType.LAHIRI},APPLICATION_CONSENT_VERSION);
    stage='receipt';
    const loaded=await client.get(receipt.analysisId,receipt.revisionId);
    if(loaded.snapshotHash!==receipt.snapshotHash||loaded.asOf!==receipt.asOf||loaded.expiresAt!==receipt.expiresAt)throw new Error();
    stage='generate';
    const {result,provenance}=await client.explain(loaded,'CAREER_ANALYSIS',APPLICATION_CONSENT_VERSION);
    stage='provenance';
    if(provenance.buildRevision!==approval.revision||result.model!==AI05F_MODEL||result.providerId!=='openai'||
      result.claimValidation?.outcome!=='PASS'||result.claimValidation.acceptedCount<1||result.claimValidation.rejectedCount!==0)
      throw new Error();
    stage='settlement';
    const after=await client.usage();
    const delta=BigInt(after.chargedCostMicrousd)-BigInt(before.chargedCostMicrousd);
    if(before.windowStart!==after.windowStart||after.chargedRequests!==before.chargedRequests+2||
      after.activeLeases!==0||after.halted||delta!==BigInt(approval.reservation))throw new Error();
    return {liveExplanation:true,model:AI05F_MODEL,buildRevision:provenance.buildRevision,
      requestId:result.requestId,status:result.status,acceptedClaims:result.claimValidation.acceptedCount,
      catalogOmitted:provenance.catalogOmitted,chargedMicrousd:delta.toString()};
  }catch{throw new LiveFailure(stage);}
}
