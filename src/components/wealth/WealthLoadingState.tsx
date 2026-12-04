import React from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Coins } from 'lucide-react';

export const WealthLoadingState: React.FC = () => {
  const { t } = useTranslation('wealth');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="space-y-6 py-4 animate-fade-in"
    >
      <div className="bg-ca-surface/60 border border-ca-border rounded-2xl p-6 text-center space-y-4 light:bg-ca-surface/80 light:border-ca-border">
        <div className="inline-flex p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
          <Coins className="w-8 h-8 animate-pulse" aria-hidden="true" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h2 className="text-base font-semibold text-ca-text light:text-ca-text flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-amber-400" aria-hidden="true" />
            {t('status.loadingTitle')}
          </h2>
          <p className="text-xs text-ca-text-muted light:text-ca-text-muted">
            {t('status.loadingDescription')}
          </p>
        </div>
      </div>

      {/* Skeleton cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl bg-ca-surface/40 border border-ca-border/60 animate-pulse p-4 space-y-3 light:bg-ca-surface light:border-ca-border"
          >
            <div className="h-4 bg-ca-surface-raised/80 rounded w-1/2 light:bg-ca-surface-raised" />
            <div className="h-3 bg-ca-surface-raised/60 rounded w-3/4 light:bg-ca-surface-raised" />
            <div className="h-3 bg-ca-surface-raised/40 rounded w-full light:bg-ca-surface-raised" />
          </div>
        ))}
      </div>

      <div className="h-48 rounded-2xl bg-ca-surface/40 border border-ca-border/60 animate-pulse p-6 space-y-4 light:bg-ca-surface/80 light:border-ca-border">
        <div className="h-5 bg-ca-surface-raised/80 rounded w-1/3 light:bg-ca-surface-raised" />
        <div className="h-4 bg-ca-surface-raised/60 rounded w-2/3 light:bg-ca-surface-raised" />
        <div className="h-4 bg-ca-surface-raised/40 rounded w-1/2 light:bg-ca-surface-raised" />
      </div>
    </div>
  );
};
