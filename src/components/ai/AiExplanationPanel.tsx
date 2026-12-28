import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ChevronRight,
  Loader2,
  ShieldCheck,
  Sparkles,
  TriangleAlert
} from 'lucide-react';
import type { Horoscope } from '../../types';
import type { AiTask } from '../../ai/types/aiRequestTypes';
import type { AiAssistantAnalysisProvenance } from '../../ai/policy/aiAssistantTaskPolicy';
import {
  AI_EXPLANATION_TASKS,
  runAiExplanation
} from '../../ai/browser';
import type {
  AiExplanationResult,
  AiExplanationViewModel
} from '../../ai/browser';
import {
  AI_MALFORMED_STRUCTURED_OUTPUT_WARNING,
  AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX,
  AI_UNGROUNDED_TEXT_WARNING,
  AI_UNRESOLVED_EVIDENCE_WARNING,
  AI_UNRESOLVED_REASON_EVIDENCE_WARNING
} from '../../ai/product/aiExplanationTypes';
import { Ai04ExplanationExperience } from './Ai04ExplanationExperience';
import { AiExplanationStatusAxes } from './AiExplanationStatusAxes';
import { AiExplanationSupportingReasons } from './AiExplanationSupportingReasons';
import type { DomainInterpretation } from '../../domain/interpretation';
import type { LifeAnalysis } from '../../domain/synthesis';
import type { AnalysisTemporalState } from '../../core/analysis/AnalysisTemporalState';
import { useTranslation } from 'react-i18next';
import { useRemoteAssistant } from '../../ai/application/RemoteAssistantContext';
import { APPLICATION_CONSENT_VERSION,APPLICATION_TASKS,type AnalysisReceipt,type ExplanationProvenance,type ApplicationUsage } from '../../ai/application/applicationContract';
import { RemoteApiError } from '../../ai/application/remoteClient';
import { isAi03Task } from '../../ai/types/ai03Task';
import { RemoteExecutionControls } from './RemoteExecutionControls';
import { enumLabel } from '../../i18n/enumLabels';

export interface AiExplanationPanelProps {
  readonly analysisProvenance?: AiAssistantAnalysisProvenance;
  readonly analysisId?: string;
  readonly horoscope: Horoscope;
  readonly career: DomainInterpretation;
  readonly wealth: DomainInterpretation;
  readonly lifeAnalysis: LifeAnalysis;
  readonly temporalState: AnalysisTemporalState;
}

export const AiExplanationPanel: React.FC<AiExplanationPanelProps> = ({
  analysisProvenance,
  analysisId,
  horoscope,
  career,
  wealth,
  lifeAnalysis,
  temporalState
}) => {
  const [selectedTask, setSelectedTask] = useState<AiTask>('CHART_SYNTHESIS');
  const [result, setResult] = useState<AiExplanationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const { t: tReports } = useTranslation('reports');

  const requestIdRef = useRef(0);
  const remote=useRemoteAssistant();
  const session=remote.session;
  const [mode,setMode]=useState<'LOCAL'|'REMOTE'>('LOCAL');
  const ollamaDevelopment=mode==='REMOTE'&&session?.capabilities.terms?.pricingVersion==='OLLAMA-local-development-no-api-charge-v1';
  const [consent,setConsent]=useState(false);
  const [remoteError,setRemoteError]=useState<string|null>(null);
  const [remoteFailureId,setRemoteFailureId]=useState<string|null>(null);
  const [usage,setUsage]=useState<ApplicationUsage|null>(null);
  const [provenance,setProvenance]=useState<ExplanationProvenance|null>(null);
  const receipt=useRef<{key:string;session:typeof session;value:AnalysisReceipt}|null>(null);
  const controller=useRef<AbortController|null>(null);
  const usageController=useRef<AbortController|null>(null);
  const chartKey = useMemo(
    () => [
      analysisId ?? '',
      temporalState.asOf,
      horoscope.birthDetails?.dateTimeStr ?? '',
      horoscope.birthDetails?.latitude ?? '',
      horoscope.birthDetails?.longitude ?? '',
      horoscope.birthDetails?.ayanamsa ?? '',
      horoscope.birthDetails?.timeZone ?? '',
      horoscope.ascendant?.longitude ?? ''
    ].join('|'),
    [analysisId, temporalState.asOf, horoscope]
  );
  const binding=useRef({chartKey,session});
  binding.current={chartKey,session};
  const resultBinding=useRef<{chartKey:string;session:typeof session}|null>(null);
  const visibleResult=resultBinding.current?.chartKey===chartKey&&resultBinding.current.session===session?result:null;
  useEffect(() => {
    requestIdRef.current += 1;
    controller.current?.abort();usageController.current?.abort();receipt.current=null;
    setResult(null);setProvenance(null);setRemoteError(null);setRemoteFailureId(null);setConsent(false);
    setHasGenerated(false);setIsLoading(false);setUsage(null);
    return ()=>{requestIdRef.current++;controller.current?.abort();usageController.current?.abort();};
  }, [chartKey,session]);
  const refreshUsage=async()=>{
    if(!session)return;
    usageController.current?.abort();
    const c=new AbortController();usageController.current=c;
    try {
      const next=await session.client.usage(c.signal);
      if(!c.signal.aborted&&binding.current.session===session)setUsage(next);
    }catch(e){
      if(!c.signal.aborted&&binding.current.session===session){
        setUsage(null);
        if(e instanceof RemoteApiError&&(e.status===401||e.status===403)){remote.signOut();return;}
        setRemoteError(e instanceof RemoteApiError?e.code:'FAILED');setRemoteFailureId(null);
      }
    }
  };
  useEffect(()=>{if(session&&mode==='REMOTE')void refreshUsage();return()=>usageController.current?.abort();},[session,mode,chartKey]);

  const changeMode=(next:'LOCAL'|'REMOTE')=>{
    if(next===mode||isLoading)return;
    requestIdRef.current++;setMode(next);if((next==='LOCAL'&&selectedTask==='LIFE_ANALYSIS_EXPLANATION')||(next==='REMOTE'&&!isAi03Task(selectedTask)))setSelectedTask('CHART_SYNTHESIS');setConsent(false);setResult(null);setProvenance(null);setRemoteError(null);setRemoteFailureId(null);setHasGenerated(false);
  };
  const cancel=()=>{
    requestIdRef.current++;controller.current?.abort();setIsLoading(false);setResult(null);setProvenance(null);setRemoteError('CANCELLED');setRemoteFailureId(null);
  };
  const taskOptions=mode==='REMOTE'?[...AI_EXPLANATION_TASKS.filter(option=>isAi03Task(option.task)),
    {task:'LIFE_ANALYSIS_EXPLANATION' as const,label:tReports('ai04.tasks.lifeAnalysis'),description:tReports('ai05g.lifeDescription')}]:AI_EXPLANATION_TASKS;
  const remoteSupported=isAi03Task(selectedTask)&&APPLICATION_TASKS.includes(selectedTask);
  const remoteReady=!!session?.capabilities.terms&&session.capabilities.remoteEnabled&&session.capabilities.canCreate&&session.capabilities.canExplain&&
    consent&&remoteSupported&&session.expiresAtMs>Date.now()&&!usage?.halted;
  const handleGenerate = async () => {
    if(isLoading||controller.current&&!controller.current.signal.aborted)return;
    if(mode==='REMOTE'&&(!remoteReady||!session||!isAi03Task(selectedTask)))return;
    const currentRequestId = ++requestIdRef.current, requestChartKey=chartKey;
    const c=new AbortController();controller.current=c;
    const current=()=>requestIdRef.current===currentRequestId&&!c.signal.aborted&&binding.current.chartKey===requestChartKey&&binding.current.session===session;
    setIsLoading(true);setResult(null);setProvenance(null);setRemoteError(null);setRemoteFailureId(null);
    try {
      let nextResult:AiExplanationResult;
      if(mode==='REMOTE'&&session&&isAi03Task(selectedTask)){
        let value=receipt.current?.key===chartKey&&receipt.current.session===session?receipt.current.value:null;
        const terms=session.capabilities.terms;
        const needsChart=!value||Date.parse(value.expiresAt)<=Date.now();
        // Reconfirm displayed terms before committing a new request. The server
        // owns atomic admission and may still deny a concurrent reservation.
        if(!terms)throw new RemoteApiError('TERMS_CHANGED');
        {
          const [caps,currentUsage]=await Promise.all([session.client.capabilities(c.signal),session.client.usage(c.signal)]);
          if(!current())return;
          setUsage(currentUsage);
          if(!caps.remoteEnabled||!caps.canCreate||!caps.canExplain||!caps.terms||
             caps.terms.model!==terms.model||caps.terms.buildRevision!==terms.buildRevision||
             caps.terms.pricingVersion!==terms.pricingVersion||caps.terms.reservationMicrousd!==terms.reservationMicrousd){
            setConsent(false);throw new RemoteApiError('TERMS_CHANGED');
          }
          if(currentUsage.halted)throw new RemoteApiError('HALTED');
          if(currentUsage.activeLeases>=currentUsage.limits.concurrent||
            currentUsage.chargedRequests+(needsChart?2:1)>currentUsage.limits.dailyRequests||
            BigInt(currentUsage.chargedCostMicrousd)+BigInt(terms.reservationMicrousd)>BigInt(currentUsage.limits.dailyCostMicrousd))
            throw new RemoteApiError('LIMIT');
          setConsent(false);
        }
        if(!value||needsChart){
          value=await session.client.create(horoscope.birthDetails,APPLICATION_CONSENT_VERSION,c.signal);
          if(!current())return;
          receipt.current={key:chartKey,session,value};
        }else{
          const existing=await session.client.get(value.analysisId,value.revisionId,c.signal);
          if(!current())return;
          if(existing.snapshotHash!==value.snapshotHash||existing.asOf!==value.asOf||existing.expiresAt!==value.expiresAt)throw new RemoteApiError('UNAVAILABLE');
          value=existing;
        }
        const answer=await session.client.explain(value,selectedTask,APPLICATION_CONSENT_VERSION,c.signal);
        if(!current())return;
        const expectedProvider=terms.pricingVersion==='OLLAMA-local-development-no-api-charge-v1'?'ollama-dev':'openai';
        if(answer.result.providerId!==expectedProvider||answer.result.model!==terms.model||answer.provenance.buildRevision!==terms.buildRevision)
          throw new RemoteApiError('TERMS_CHANGED');
        nextResult=answer.result;setProvenance(answer.provenance);
      }else{
        nextResult=await runAiExplanation({
          analysisProvenance,horoscope,task:selectedTask,requestedMode:'AUTO',
          domainInterpretations:[career,wealth],lifeAnalysis,temporalState
        });
      }
      if(!current())return;
      resultBinding.current={chartKey,session};setResult(nextResult);setHasGenerated(true);
    } catch(e) {
      if(!current())return;
      if(mode==='REMOTE'){
        const code=e instanceof RemoteApiError?e.code:'FAILED';
        setRemoteError(code);
        setRemoteFailureId(e instanceof RemoteApiError?e.requestId??null:null);
        if(e instanceof RemoteApiError&&(e.status===401||e.status===403)){remote.signOut();return;}
        if(code==='UNAVAILABLE'||code==='NOT_FOUND')receipt.current=null;
      }else{
        resultBinding.current={chartKey,session};
        setResult({kind:'ERROR',requestId:String(currentRequestId),task:selectedTask,status:'ERROR',message:tReports('ai.unavailable'),
          providerExecutionOutcome:'ERROR',evidenceResolutionOutcome:'NOT_AVAILABLE',unresolvedEvidenceCount:0,warnings:[]});
      }
    } finally {
      if(controller.current===c)controller.current=null;
      if(current()){setIsLoading(false);if(mode==='REMOTE')void refreshUsage();}
    }
  };

  return (
    <section className="space-y-5">
      <div className="bg-ca-surface/90 border border-ca-primary/20 rounded-2xl p-5 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-ca-primary/10 border border-ca-primary/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-ca-primary" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-ca-text">
                  {tReports('reasoning.aiTitle')}
                </h2>

                <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wide font-mono-code bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  {ollamaDevelopment ? 'Ollama · local dev' :
                    tReports(visibleResult?.providerKind === 'REMOTE_LLM' ? 'ai04.remoteProvider' : mode==='REMOTE'?'ai05g.remote':'ai04.localDefault')}
                </span>
              </div>

              <p className="text-sm text-ca-text-muted mt-1">
                {tReports('reasoning.aiDescription')}
              </p>
            </div>
          </div>

          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {taskOptions.map((option) => {
            const active = selectedTask === option.task;

            return (
              <button
                key={option.task}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  if (option.task === selectedTask) return;
                  requestIdRef.current += 1;
                  setSelectedTask(option.task);
                  setResult(null);
                  setHasGenerated(false);
                  setProvenance(null);setRemoteError(null);setRemoteFailureId(null);
                }}
                className={[
                  'text-left rounded-xl border p-3 transition-all',
                  isLoading
                    ? 'opacity-60 cursor-not-allowed'
                    : 'cursor-pointer',
                  active
                    ? 'border-ca-primary/60 bg-ca-primary/10 text-ca-primary'
                    : 'border-ca-border bg-ca-bg/50 text-ca-text-muted hover:border-ca-border-hover hover:text-ca-text'
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    {option.label}
                  </span>

                  {active && (
                    <CheckCircle2 className="w-4 h-4 text-ca-primary" />
                  )}
                </div>

                <p className="text-[11px] leading-relaxed mt-1 text-ca-text-muted">
                  {option.description}
                </p>
              </button>
            );
          })}
        </div>

        <RemoteExecutionControls mode={mode} setMode={changeMode} consent={consent} setConsent={setConsent}
          loading={isLoading} usage={usage} onRefresh={()=>void refreshUsage()} provenance={visibleResult?provenance:null}
          requestId={visibleResult&&provenance?visibleResult.requestId:remoteFailureId} error={remoteError} cancel={cancel} taskSupported={remoteSupported} />
        <button
          type="button"
          onClick={handleGenerate}
          disabled={isLoading || (mode==='REMOTE'&&!remoteReady)}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-medium text-white transition-all cursor-pointer shadow-md shadow-indigo-600/20"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{tReports('ai.generating')}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>
                {hasGenerated
                  ? tReports('ai.regenerate')
                  : tReports('ai.generate')}
              </span>
            </>
          )}
        </button>
      </div>

      {visibleResult && <AiExplanationResultView result={visibleResult} />}
    </section>
  );
};

interface AiExplanationResultViewProps {
  readonly result: AiExplanationResult;
}

const AiExplanationResultView: React.FC<AiExplanationResultViewProps> = ({
  result
}) => {
  const { t: tReports } = useTranslation('reports');
  const localizeWarning = (warning: string): string => {
    const localizedWarnings: Record<string, string> = {
      [AI_UNRESOLVED_EVIDENCE_WARNING]: tReports('ai.unresolvedEvidenceWarning'),
      [AI_UNRESOLVED_REASON_EVIDENCE_WARNING]: tReports('ai.unresolvedReasonEvidenceWarning'),
      [AI_MALFORMED_STRUCTURED_OUTPUT_WARNING]: tReports('ai.malformedStructuredOutputWarning'),
      [AI_UNGROUNDED_TEXT_WARNING]: tReports('ai.ungroundedTextWarning')
    };
    return localizedWarnings[warning] ?? warning;
  };
  if (result.kind === 'ERROR') {
    return (
      <div className="bg-ca-surface/90 border border-rose-500/20 rounded-2xl p-5">
        <AiExplanationStatusAxes
          explanation={result}
          deterministicAnalysisAvailable
        />
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 mt-0.5" />

          <div>
            <h3 className="font-semibold text-ca-text">
              {tReports('ai.unavailable')}
            </h3>

            <p className="text-sm text-ca-text-muted mt-1">
              {result.message}
            </p>
            <p className="mt-1 text-xs text-ca-text-muted">
              {tReports('selectedPeriodReport.aiTask')}: {result.task}
            </p>
            {(result.providerName || result.routingMode) && (
              <p className="mt-1 text-xs text-ca-text-muted">
                {result.providerName && tReports('lifeAnalysis.aiProvider', {
                  provider: result.providerKind
                    ? `${result.providerName} (${result.providerKind})`
                    : result.providerName
                })}
                {result.providerName && result.routingMode ? ' · ' : ''}
                {result.routingMode && tReports('lifeAnalysis.aiMode', { mode: result.routingMode })}
              </p>
            )}
            {result.warnings.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-300">
                {result.warnings.map((warning) => (
                  <li key={warning}>
                    {localizeWarning(warning)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <AiExplanationSuccessView result={result} />;
};

interface AiExplanationSuccessViewProps {
  readonly result: AiExplanationViewModel;
}

const AiExplanationSuccessView: React.FC<AiExplanationSuccessViewProps> = ({
  result
}) => {
  const { t: tEnum } = useTranslation('enums');
  const { t: tReports } = useTranslation('reports');
  const isPartial = result.status === 'PARTIAL';
  const localizeWarning = (warning: string): string => {
    const localizedWarnings: Record<string, string> = {
      [AI_UNRESOLVED_EVIDENCE_WARNING]: tReports('ai.unresolvedEvidenceWarning'),
      [AI_UNRESOLVED_REASON_EVIDENCE_WARNING]: tReports('ai.unresolvedReasonEvidenceWarning'),
      [AI_MALFORMED_STRUCTURED_OUTPUT_WARNING]: tReports('ai.malformedStructuredOutputWarning'),
      [AI_UNGROUNDED_TEXT_WARNING]: tReports('ai.ungroundedTextWarning')
    };
    return localizedWarnings[warning] ?? warning;
  };
  const localizeQuestion = (question: string): string => {
    const prefix = `${AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX} `;
    return question.startsWith(prefix)
      ? `${tReports('ai.unresolvedEvidenceDetails')}: ${question.slice(prefix.length)}`
      : question;
  };
  return (
    <div className="space-y-4">
      <div className="bg-ca-surface/90 border border-ca-border rounded-2xl p-5">
        <AiExplanationStatusAxes
          explanation={result}
          deterministicAnalysisAvailable
        />
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isPartial
              ? <TriangleAlert className="w-5 h-5 text-amber-400" />
              : <CheckCircle2 className="w-5 h-5 text-emerald-400" />}

            <h3 className="font-semibold text-ca-text">
              {tReports('reasoning.aiTitle')}
            </h3>
          </div>

          <span className={`text-[10px] uppercase tracking-wide font-mono-code ${isPartial ? 'text-amber-300' : 'text-emerald-300'}`}>
            {enumLabel(tEnum, 'selectedPeriodAiStatus', result.status)}
          </span>
        </div>

        <Ai04ExplanationExperience key={result.requestId} result={result} />

        <div
          data-testid="ai-explanation-provider-metadata"
          data-provider-id={result.providerId}
          data-provider-kind={result.providerKind}
          data-routing-mode={result.routingMode}
          className="mt-4 flex flex-wrap gap-2 text-[10px] font-mono-code"
        >
          <span className="px-2 py-1 rounded-md bg-ca-surface-raised text-ca-text-muted">
            {tReports('selectedPeriodReport.aiTask')}: {result.task}
          </span>
          <span className="px-2 py-1 rounded-md bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            {tReports('lifeAnalysis.aiProvider', { provider: `${result.providerName} (${result.providerKind})` })}
          </span>

          <span className="px-2 py-1 rounded-md bg-ca-surface-raised text-ca-text-muted">
            {tReports('lifeAnalysis.aiMode', { mode: result.routingMode })}
          </span>

          {result.fallbackUsed && (
            <span className="px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300">
              {tReports('ai.fallbackUsed')}
            </span>
          )}
          {result.model && (
            <span className="px-2 py-1 rounded-md bg-ca-surface-raised text-ca-text-muted">
              {tReports('lifeAnalysis.aiModel', { model: result.model })}
            </span>
          )}
          {result.promptVersion && (
            <span className="px-2 py-1 rounded-md bg-ca-surface-raised text-ca-text-muted">
              {tReports('lifeAnalysis.aiPromptVersion', { version: result.promptVersion })}
            </span>
          )}
        </div>
      </div>

      {result.supportingReasons && (
        <AiExplanationSupportingReasons reasons={result.supportingReasons} />
      )}

      {result.unresolvedQuestions.length > 0 && (
        <div className="bg-ca-surface/90 border border-amber-500/20 rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <TriangleAlert className="w-4 h-4 text-amber-400" />

            <h3 className="font-semibold text-ca-text">
              {tReports('lifeAnalysis.aiUnresolvedReferences')}
            </h3>
          </div>

          <ul className="mt-3 space-y-2">
            {result.unresolvedQuestions.map((question) => (
              <li
                key={question}
                className="flex items-start gap-2 text-sm text-ca-text-muted"
              >
                <ChevronRight className="w-4 h-4 mt-0.5 text-amber-400 shrink-0" />
                  <span>{localizeQuestion(question)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.warnings.length > 0 && (
        <div className="bg-ca-surface/90 border border-amber-500/20 rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <TriangleAlert className="w-4 h-4 text-amber-400" />

            <h3 className="font-semibold text-ca-text">
              {tReports('ai.warnings')}
            </h3>
          </div>

          <ul className="mt-3 space-y-2">
            {result.warnings.map((warning) => (
              <li
                key={warning}
                className="text-sm text-ca-text-muted"
              >
                {localizeWarning(warning)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
