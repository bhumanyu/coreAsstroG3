import React from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Clock } from 'lucide-react';

export const DashaLoadingState: React.FC = () => {
  const { t } = useTranslation('dasha');
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className="bg-ca-surface/80 border border-ca-primary/20 rounded-2xl p-10 text-center flex flex-col items-center justify-center gap-4 my-6"
    >
      <span className="sr-only">{t('status.loadingScreenReader')}</span>

      <div className="relative">
        <div className="w-14 h-14 rounded-2xl bg-ca-primary/10 border border-ca-primary/30 flex items-center justify-center text-ca-primary">
          <Loader2 className="w-7 h-7 animate-spin text-ca-primary" aria-hidden="true" />
        </div>
        <Clock className="w-4 h-4 text-purple-400 absolute -top-1 -right-1 animate-pulse" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <h3 className="text-base font-semibold text-ca-text">
          {t('status.loadingTitle')}
        </h3>
        <p className="text-xs text-ca-text-muted max-w-md">
          {t('status.loadingDescription')}
        </p>
      </div>

      {/* Skeleton Preview Grid */}
      <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-ca-border/60 opacity-60">
        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-4 space-y-2 animate-pulse">
          <div className="h-4 bg-ca-surface-raised rounded w-1/3" />
          <div className="h-3 bg-ca-surface-raised/60 rounded w-full" />
          <div className="h-3 bg-ca-surface-raised/60 rounded w-2/3" />
        </div>
        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-4 space-y-2 animate-pulse">
          <div className="h-4 bg-ca-surface-raised rounded w-1/3" />
          <div className="h-3 bg-ca-surface-raised/60 rounded w-full" />
          <div className="h-3 bg-ca-surface-raised/60 rounded w-2/3" />
        </div>
        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-4 space-y-2 animate-pulse">
          <div className="h-4 bg-ca-surface-raised rounded w-1/3" />
          <div className="h-3 bg-ca-surface-raised/60 rounded w-full" />
          <div className="h-3 bg-ca-surface-raised/60 rounded w-2/3" />
        </div>
      </div>
    </div>
  );
};
