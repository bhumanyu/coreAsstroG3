import { wealthNarrativeText, wealthNarrativeFallback } from './wealthFormat';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { WealthLifecycleViewModel } from '../../product/analysis/wealthViewModel';
import { Clock3, AlertCircle, Lock } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthLifecycleSectionProps { readonly lifecycle: WealthLifecycleViewModel; }

export const WealthLifecycleSection: React.FC<WealthLifecycleSectionProps> = ({ lifecycle }) => {
  const { t, i18n } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const blocked = lifecycle.status === 'BLOCKED';
  const candidates = blocked ? [] : lifecycle.candidates;
  return (
    <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-6 space-y-4 light:bg-ca-surface/80 " aria-labelledby="wealth-lifecycle-title">
      <div className="flex items-start gap-3 border-b border-ca-border/80 pb-3 light:border-ca-border">
        <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-2 text-sky-300"><Clock3 className="h-5 w-5" aria-hidden="true" /></div>
        <div className="min-w-0 flex-1">
          <h2 id="wealth-lifecycle-title" className="text-base font-semibold text-ca-text ">{t('lifecycle.title')}</h2>
          <p className="mt-1 text-xs text-ca-text-muted ">{t('disclaimers.lifecycle')}</p>
        </div>
        <span className="rounded-lg border border-ca-border bg-ca-surface-raised/60 px-2.5 py-1 text-xs text-ca-text-muted light:bg-ca-surface-raised ">
          {enumLabel(tEnum, 'wealthLifecycleAvailability', lifecycle.status)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface "><div className="text-[11px] text-ca-text-muted ">{t('lifecycle.candidates')}</div><div className="mt-1 text-xl font-semibold text-ca-text ">{blocked ? 0 : lifecycle.candidateCount}</div></div>
        <div className="rounded-xl border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface "><div className="text-[11px] text-ca-text-muted ">{t('lifecycle.observedFacts')}</div><div className="mt-1 text-xl font-semibold text-ca-text ">{lifecycle.observedFactCount}</div></div>
        <div className="rounded-xl border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface "><div className="text-[11px] text-ca-text-muted ">{t('lifecycle.guarantee')}</div><div className="mt-1 text-sm font-semibold text-ca-text ">{t('lifecycle.none')}</div></div>
      </div>

      {candidates.length > 0 ? (
        <div className="space-y-3">
          {candidates.map(candidate => (
            <article key={candidate.id} className="rounded-xl border border-ca-border bg-ca-bg/40 p-4 space-y-2 light:bg-ca-surface ">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold text-ca-text ">{enumLabel(tEnum, 'wealthLifecycleEventType', candidate.type)}</h3><span className="text-xs text-ca-text-muted ">{enumLabel(tEnum, 'wealthLifecycleEventStatus', candidate.status)}</span></div>
              <p className="text-xs text-ca-text-muted ">{wealthNarrativeText(candidate.timingLabel, i18n.language) ?? t(wealthNarrativeFallback(candidate.timingLabel))}</p>
              {candidate.limitations.map((item, index) => <p key={index} className="text-xs text-ca-text-muted ">{wealthNarrativeText(item, i18n.language) ?? t(wealthNarrativeFallback(item))}</p>)}
            </article>
          ))}
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-xl border border-ca-border bg-ca-bg/40 p-4 light:bg-ca-surface ">
          {lifecycle.status === 'BLOCKED' ? <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />}
          <div><p className="text-sm font-medium text-ca-text ">{t('lifecycle.rulesNotApproved')}</p><p className="mt-1 text-xs text-ca-text-muted ">{t('lifecycle.rulesNotApprovedDescription')}</p></div>
        </div>
      )}

      <details className="space-y-2 rounded-xl border border-ca-border/80 bg-ca-bg/30 p-4 light:bg-ca-surface light:border-ca-border [overflow-wrap:anywhere]">
        <summary className="cursor-pointer text-xs font-semibold text-ca-text">{t('lifecycle.diagnostics')}</summary>
        {lifecycle.diagnostics.length > 0 ? lifecycle.diagnostics.slice(0, 12).map((item, index) => (
          <div key={item.code + '-' + (item.eventType ?? 'all') + '-' + index} className="text-xs text-ca-text-muted "><span className="font-mono text-ca-text-muted ">{item.code}</span>{item.eventType ? ' · ' + item.eventType.replaceAll('_', ' ') : ''}: {item.message}</div>
        )) : <p className="text-xs text-ca-text-muted ">{t('lifecycle.noDiagnostics')}</p>}
      </details>

      <p className="text-xs leading-relaxed text-ca-text-muted ">{wealthNarrativeText(lifecycle.statement, i18n.language) ?? t(wealthNarrativeFallback(lifecycle.statement))}</p>
      <p className="text-[11px] text-ca-text-muted ">{t('disclaimers.lifecycleFacts')}</p>
      <p className="text-xs text-ca-text-muted">{t('noEventsInferred')}</p>
    </section>
  );
};