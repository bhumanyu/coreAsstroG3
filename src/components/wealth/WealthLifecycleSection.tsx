import React from 'react';
import { useTranslation } from 'react-i18next';
import type { WealthLifecycleViewModel } from '../../product/analysis/wealthViewModel';
import { Clock3, AlertCircle, ShieldCheck, Lock } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthLifecycleSectionProps { readonly lifecycle: WealthLifecycleViewModel; }

export const WealthLifecycleSection: React.FC<WealthLifecycleSectionProps> = ({ lifecycle }) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  return (
    <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-6 space-y-4 light:bg-ca-surface/80 light:border-ca-border" aria-labelledby="wealth-lifecycle-title">
      <div className="flex items-start gap-3 border-b border-ca-border/80 pb-3 light:border-ca-border">
        <div className="rounded-xl border border-sky-500/20 bg-sky-500/10 p-2 text-sky-300"><Clock3 className="h-5 w-5" aria-hidden="true" /></div>
        <div className="min-w-0 flex-1">
          <h2 id="wealth-lifecycle-title" className="text-base font-semibold text-ca-text light:text-ca-text">{t('lifecycle.title')}</h2>
          <p className="mt-1 text-xs text-ca-text-muted light:text-ca-text-muted">{t('disclaimers.lifecycle')}</p>
        </div>
        <span className="rounded-lg border border-ca-border bg-ca-surface-raised/60 px-2.5 py-1 text-xs text-ca-text-muted light:bg-ca-surface-raised light:border-ca-border light:text-ca-text-muted">
          {enumLabel(tEnum, 'wealthLifecycleAvailability', lifecycle.status)}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface light:border-ca-border"><div className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('lifecycle.candidates')}</div><div className="mt-1 text-xl font-semibold text-ca-text light:text-ca-text">{lifecycle.candidateCount}</div></div>
        <div className="rounded-xl border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface light:border-ca-border"><div className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('lifecycle.observedFacts')}</div><div className="mt-1 text-xl font-semibold text-ca-text light:text-ca-text">{lifecycle.observedFactCount}</div></div>
        <div className="rounded-xl border border-ca-border bg-ca-bg/40 p-3 light:bg-ca-surface light:border-ca-border"><div className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('lifecycle.guarantee')}</div><div className="mt-1 text-sm font-semibold text-ca-text light:text-ca-text">{t('lifecycle.none')}</div></div>
      </div>

      {lifecycle.candidates.length > 0 ? (
        <div className="space-y-3">
          {lifecycle.candidates.map(candidate => (
            <article key={candidate.id} className="rounded-xl border border-ca-border bg-ca-bg/40 p-4 space-y-2 light:bg-ca-surface light:border-ca-border">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold text-ca-text light:text-ca-text">{enumLabel(tEnum, 'wealthLifecycleEventType', candidate.type)}</h3><span className="text-xs text-ca-text-muted light:text-ca-text-muted">{enumLabel(tEnum, 'wealthLifecycleEventStatus', candidate.status)}</span></div>
              <p className="text-xs text-ca-text-muted light:text-ca-text-muted">{candidate.timingLabel}</p>
              {candidate.limitations.map((item, index) => <p key={index} className="text-xs text-ca-text-muted light:text-ca-text-muted">{item}</p>)}
            </article>
          ))}
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-xl border border-ca-border bg-ca-bg/40 p-4 light:bg-ca-surface light:border-ca-border">
          {lifecycle.status === 'BLOCKED' ? <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />}
          <div><p className="text-sm font-medium text-ca-text light:text-ca-text">{t('lifecycle.rulesNotApproved')}</p><p className="mt-1 text-xs text-ca-text-muted light:text-ca-text-muted">{t('lifecycle.rulesNotApprovedDescription')}</p></div>
        </div>
      )}

      <div className="space-y-2 rounded-xl border border-ca-border/80 bg-ca-bg/30 p-4 light:bg-ca-surface light:border-ca-border">
        <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-ca-text-muted" aria-hidden="true" /><h3 className="text-xs font-semibold text-ca-text light:text-ca-text">{t('lifecycle.diagnostics')}</h3></div>
        {lifecycle.diagnostics.length > 0 ? lifecycle.diagnostics.slice(0, 12).map((item, index) => (
          <div key={item.code + '-' + (item.eventType ?? 'all') + '-' + index} className="text-xs text-ca-text-muted light:text-ca-text-muted"><span className="font-mono text-ca-text-muted light:text-ca-text-muted">{item.code}</span>{item.eventType ? ' · ' + item.eventType.replaceAll('_', ' ') : ''}: {item.message}</div>
        )) : <p className="text-xs text-ca-text-muted light:text-ca-text-muted">{t('lifecycle.noDiagnostics')}</p>}
      </div>

      <p className="text-xs leading-relaxed text-ca-text-muted light:text-ca-text-muted">{lifecycle.statement}</p>
      <p className="text-[11px] text-ca-text-muted light:text-ca-text-muted">{t('disclaimers.lifecycleFacts')}</p>
    </section>
  );
};