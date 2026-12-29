// Browser-safe wire contract. Never import server modules here.
import type { Ai03Task } from '../types/ai03Task';
import type { AiExplanationViewModel } from '../product/aiExplanationTypes';
export const APPLICATION_CONSENT_VERSION = 'AI-05G-v1' as const;
export const OLLAMA_APPLICATION_CONSENT_VERSION = 'AI-05G-OLLAMA-v1' as const;
export type ApplicationConsentVersion = typeof APPLICATION_CONSENT_VERSION | typeof OLLAMA_APPLICATION_CONSENT_VERSION;
export const APPLICATION_SCOPES = {
  read:'coreastro:read', create:'coreastro:analysis:create', explain:'coreastro:explanation:generate'
} as const;
export const APPLICATION_TASKS: readonly Ai03Task[] = ['CHART_SYNTHESIS','CAREER_ANALYSIS','WEALTH_ANALYSIS','LIFE_ANALYSIS_EXPLANATION'];
export type AnalysisReceipt = Readonly<{analysisId:string;revisionId:string;snapshotHash:string;asOf:string;expiresAt:string}>;
export type ExplanationProvenance = Readonly<{analysisId:string;revisionId:string;snapshotHash:string;asOf:string;buildRevision:string;catalogOmitted:number}>;
export type ApplicationExplanation = {ok:true;result:AiExplanationViewModel;provenance:ExplanationProvenance};
export type ApplicationUsage = Readonly<{windowStart:string;windowEnd:string;chargedRequests:number;chargedCostMicrousd:string;activeLeases:number;
  limits:{dailyRequests:number;dailyCostMicrousd:number;concurrent:number};halted:boolean}>;
export type RemoteTerms=Readonly<{model:string;buildRevision:string;reservationMicrousd:number;pricingVersion:string}>;
export type ApplicationCapabilities = {terms?:RemoteTerms;remoteEnabled:boolean;canCreate:boolean;canExplain:boolean;consentVersion:ApplicationConsentVersion};
