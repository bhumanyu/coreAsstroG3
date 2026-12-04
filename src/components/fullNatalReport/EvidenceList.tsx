import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, FileText } from 'lucide-react';

interface EvidenceListProps {
  readonly evidence?: readonly unknown[];
  readonly title?: string;
  readonly className?: string;
}

export const EvidenceList: React.FC<EvidenceListProps> = ({
  evidence,
  title,
  className = ''
}) => {
  const { t } = useTranslation('reports');
  if (!evidence || evidence.length === 0) {
    return null;
  }

  const renderEvidenceItem = (item: unknown, index: number) => {
    if (item === null || item === undefined) {
      return null;
    }

    if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') {
      return (
        <li key={index} className="text-xs text-ca-text-muted font-mono-code leading-relaxed">
          {String(item)}
        </li>
      );
    }

    if (typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      
      // Known rule structure handling
      const ruleId = typeof obj.ruleId === 'string' ? obj.ruleId : undefined;
      const type = typeof obj.type === 'string' ? obj.type : undefined;
      const reason = typeof obj.reason === 'string' ? obj.reason : undefined;
      const description = typeof obj.description === 'string' ? obj.description : undefined;

      if (ruleId || reason || description || type) {
        return (
          <li key={index} className="bg-ca-bg/60 rounded-lg p-2.5 border border-ca-border/80 text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              {ruleId && (
                <span className="font-mono-code font-bold text-ca-primary bg-ca-primary/10 px-1.5 py-0.5 rounded border border-ca-primary/20 text-[10px]">
                  {ruleId}
                </span>
              )}
              {type && (
                <span className="font-mono-code text-[10px] text-ca-text-muted uppercase tracking-wider">
                  {type}
                </span>
              )}
            </div>
            {(reason || description) && (
              <p className="text-ca-text-muted font-sans leading-relaxed">
                {reason || description}
              </p>
            )}
            {/* Render any additional fields cleanly */}
            <div className="text-[11px] font-mono-code text-ca-text-muted space-y-0.5 pt-1">
              {Object.entries(obj).map(([k, v]) => {
                if (['ruleId', 'type', 'reason', 'description'].includes(k) || v === undefined) {
                  return null;
                }
                let displayVal = String(v);
                if (typeof v === 'object') {
                  try {
                    displayVal = JSON.stringify(v);
                  } catch {
                    displayVal = '[Object]';
                  }
                }
                return (
                  <div key={k} className="flex items-start gap-1">
                    <span className="text-ca-text-muted">{k}:</span>
                    <span className="text-ca-text-muted break-all">{displayVal}</span>
                  </div>
                );
              })}
            </div>
          </li>
        );
      }

      // Fallback object rendering
      return (
        <li key={index} className="bg-ca-bg/60 rounded-lg p-2 border border-ca-border text-xs text-ca-text-muted font-mono-code space-y-1">
          {Object.entries(obj).map(([k, v]) => (
            <div key={k} className="flex items-start gap-1">
              <span className="text-ca-primary font-semibold">{k}:</span>
              <span className="text-ca-text-muted break-all">
                {typeof v === 'object' ? JSON.stringify(v) : String(v)}
              </span>
            </div>
          ))}
        </li>
      );
    }

    return null;
  };

  return (
    <details className={`group bg-ca-bg/40 rounded-xl border border-ca-border/80 overflow-hidden ${className}`}>
      <summary className="px-3 py-2 flex items-center justify-between text-xs font-mono-code font-medium text-ca-text-muted hover:text-ca-primary cursor-pointer select-none bg-ca-surface/50 hover:bg-ca-surface/80 transition-colors">
        <span className="flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-ca-primary" />
          {title ?? t('fullNatal.components.evidenceDefaultTitle')} ({evidence.length})
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-ca-text-muted group-open:rotate-180 transition-transform" />
      </summary>
      <div className="p-3 bg-ca-bg/80 border-t border-ca-border/60">
        <ul className="space-y-2">
          {evidence.map((item, idx) => renderEvidenceItem(item, idx))}
        </ul>
      </div>
    </details>
  );
};
