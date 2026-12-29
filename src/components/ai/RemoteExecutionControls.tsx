import React,{useState} from 'react';
import { useTranslation } from 'react-i18next';
import { useRemoteAssistant } from '../../ai/application/RemoteAssistantContext';
import type { ApplicationUsage,ExplanationProvenance } from '../../ai/application/applicationContract';
import { OLLAMA_APPLICATION_CONSENT_VERSION } from '../../ai/application/applicationContract';
import { isTenant } from '../../ai/application/remoteClient';

export function RemoteExecutionControls({mode,setMode,consent,setConsent,loading,usage,onRefresh,provenance,error,cancel,taskSupported,requestId}:{
  mode:'LOCAL'|'REMOTE';setMode:(mode:'LOCAL'|'REMOTE')=>void;consent:boolean;setConsent:(v:boolean)=>void;loading:boolean;
  usage:ApplicationUsage|null;onRefresh:()=>void;provenance:ExplanationProvenance|null;error:string|null;cancel:()=>void;taskSupported:boolean;requestId?:string|null;
}){
  const {t}=useTranslation('reports');
  const remote=useRemoteAssistant();
  const [tenant,setTenant]=useState('');
  if(!remote.configured)return null;
  const session=remote.session;
  const available=!!session?.capabilities.terms&&session.capabilities.remoteEnabled&&session.capabilities.canCreate&&session.capabilities.canExplain;
  return <section className="mt-5 rounded-xl border border-ca-border p-3 space-y-3" aria-label={t('ai05g.mode')}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div role="group" aria-label={t('ai05g.mode')} className="flex flex-wrap gap-2">
        {(['LOCAL','REMOTE'] as const).map(value=><button key={value} type="button" disabled={loading}
          aria-pressed={mode===value} onClick={()=>setMode(value)} className="rounded-lg border border-ca-border px-3 py-2 text-sm text-ca-text aria-pressed:border-ca-primary">
          {t(value==='LOCAL'?'ai05g.local':'ai05g.remote')}
        </button>)}
      </div>
      {session&&<button type="button" onClick={remote.signOut} className="text-sm text-ca-primary">{t('ai05g.signOut')}</button>}
    </div>
    {mode==='REMOTE'&&<>
      {!session?<div className="space-y-2">
        <label className="block text-xs text-ca-text-muted" htmlFor="remote-tenant">{t('ai05g.tenant')}</label>
        <div className="flex flex-wrap gap-2">
          <input id="remote-tenant" value={tenant} onChange={e=>setTenant(e.target.value)} maxLength={128} autoComplete="off"
            className="min-w-0 flex-1 rounded-lg border border-ca-border bg-ca-bg px-3 py-2 text-sm text-ca-text" />
          <button type="button" disabled={!isTenant(tenant)||remote.busy} onClick={()=>void remote.signIn(tenant)} className="rounded-lg bg-ca-primary px-3 py-2 text-sm text-white disabled:opacity-50">
            {t(remote.busy?'ai05g.signingIn':'ai05g.signIn')}</button>
        </div>
        {remote.error&&<p role="alert" className="text-xs text-rose-400">{t(remote.error==='FORBIDDEN'?'ai05g.accessDenied':remote.error==='EXPIRED'?'ai05g.sessionExpired':remote.error==='IDENTITY_UNAVAILABLE'?'ai05g.serviceUnavailable':'ai05g.signInError')}</p>}
      </div>:<>
        <p className="text-xs text-ca-text-muted">{t('ai05g.signedIn',{tenant:session.tenantId})}</p>
        <p className="text-xs text-ca-text-muted">{t('ai05g.sessionUntil',{time:new Date(session.expiresAtMs).toLocaleTimeString()})}</p>
        {!available&&<p role="status" className="text-xs text-amber-300">{t(!session.capabilities.remoteEnabled?'ai05g.disabled':!session.capabilities.terms?'ai05g.serviceUnavailable':'ai05g.scopeMissing')}</p>}
        {!taskSupported&&<p role="status" className="text-xs text-amber-300">{t('ai05g.unsupported')}</p>}
        {available&&session.capabilities.terms?.pricingVersion==='OLLAMA-local-development-no-api-charge-v1'&&
          <p role="status" className="text-xs text-amber-300">
            Local Ollama development provider. No OpenAI API calls or external token fees.
            The displayed cost reservation is a conservative internal CoreAstro quota, not a provider charge.
            Use synthetic test charts only.
          </p>}
        {available&&session.capabilities.terms&&<p className="text-xs text-ca-text-muted">
          {t('ai05g.reservation',{model:session.capabilities.terms.model,amount:(session.capabilities.terms.reservationMicrousd/1e6).toFixed(6)})}
        </p>}
        {available&&<label className="flex gap-2 items-start text-xs leading-relaxed text-ca-text-muted">
          <input type="checkbox" checked={consent} disabled={loading} onChange={e=>setConsent(e.target.checked)} className="mt-0.5 accent-indigo-500"/>
          <span>{t(session.capabilities.consentVersion===OLLAMA_APPLICATION_CONSENT_VERSION?'ai05g.consentOllama':'ai05g.consent')}</span>
        </label>}
        {usage&&<div className="rounded-lg bg-ca-bg p-2 text-xs text-ca-text-muted space-y-1" aria-live="polite">
          <p>{t('ai05g.usage',{used:usage.chargedRequests,limit:usage.limits.dailyRequests})}</p>
          <p>{t('ai05g.budget',{used:(Number(usage.chargedCostMicrousd)/1e6).toFixed(6),limit:(usage.limits.dailyCostMicrousd/1e6).toFixed(6)})}</p>
          <p>{t('ai05g.active',{count:usage.activeLeases,limit:usage.limits.concurrent})}</p>
          <p>{t('ai05g.reset',{time:usage.windowEnd})}</p>
          {usage.halted&&<p className="text-amber-300">{t('ai05g.halted')}</p>}
        </div>}
        <button type="button" disabled={loading} onClick={onRefresh} className="text-xs text-ca-primary">{t('ai05g.refresh')}</button>
      </>}
      {loading&&<button type="button" onClick={cancel} className="rounded-lg border border-ca-border px-3 py-2 text-sm text-ca-text">{t('ai05g.cancel')}</button>}
      {error&&<p role="alert" className="text-xs text-rose-400">{t(error==='TERMS_CHANGED'?'ai05g.termsChanged':'ai05g.errors.'+error,{defaultValue:t('ai05g.errors.FAILED')})}</p>}
      {session&&requestId&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId)&&
        <p className="text-xs text-ca-text-muted break-all">{t('ai05g.requestId')}: <code>{requestId}</code></p>}
      {provenance&&<details className="text-xs text-ca-text-muted break-all">
        <summary>{t('ai05g.provenance')}</summary>
        <dl className="mt-2 space-y-1">
          <div><dt>{t('ai05g.analysis')}</dt><dd>{provenance.analysisId}</dd></div>
          <div><dt>{t('ai05g.revision')}</dt><dd>{provenance.revisionId}</dd></div>
          <div><dt>{t('ai05g.asOf')}</dt><dd>{provenance.asOf}</dd></div>
          <div><dt>{t('ai05g.hash')}</dt><dd>{provenance.snapshotHash}</dd></div>
          <div><dt>{t('ai05g.build')}</dt><dd>{provenance.buildRevision}</dd></div>
          <div><dt>{t('ai05g.omitted')}</dt><dd>{provenance.catalogOmitted}</dd></div>
        </dl>
      </details>}
    </>}
  </section>;
}
