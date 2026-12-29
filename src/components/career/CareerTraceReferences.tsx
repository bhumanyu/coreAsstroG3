import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

export function CareerCopyReferenceButton({ id }: { id: string }) {
  const { t } = useTranslation('career');
  const [feedback, setFeedback] = useState<'COPIED' | 'FAILED'>();
  return <span className="inline-flex flex-wrap gap-1 print-hidden">
    <button type="button" className="shrink-0 rounded border border-ca-border px-2 py-1 focus-visible:outline focus-visible:outline-2"
      aria-label={t('presentation.copy') + ': ' + id}
      onClick={async () => {
        try { await navigator.clipboard.writeText(id); setFeedback('COPIED'); }
        catch { setFeedback('FAILED'); }
      }}>{t('presentation.copy')}</button>
    {feedback && <span role="status">{t(feedback === 'COPIED' ? 'presentation.copied' : 'presentation.copyFailed')}</span>}
  </span>;
}
export function CareerTraceReferences({ label, ids }: { label: string; ids: readonly string[] }) {
  return <div className="min-w-0 space-y-1">
    <p className="font-medium">{label}: {!ids.length && '—'}</p>
    {ids.length > 0 && <ul className="space-y-1">
      {ids.map((id, index) => <li key={JSON.stringify([id,index])} className="flex min-w-0 flex-wrap items-start gap-2">
        <code className="min-w-0 flex-1 break-all select-text">{id}</code>
        <CareerCopyReferenceButton id={id} />
      </li>)}
    </ul>}
  </div>;
}
