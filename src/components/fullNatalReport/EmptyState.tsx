import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';

interface EmptyStateProps {
  readonly title?: string;
  readonly message?: string;
  readonly icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  message,
  icon
}) => {
  const { t } = useTranslation('reports');
  const resolvedTitle = title ?? t('fullNatal.emptyTitle');
  const resolvedMessage = message ?? t('fullNatal.emptyMessage');
  return (
    <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-5 text-center flex flex-col items-center justify-center gap-2 text-ca-text-muted my-2">
      <div className="w-9 h-9 rounded-full bg-ca-surface border border-ca-border flex items-center justify-center text-ca-text-muted">
        {icon || <AlertCircle className="w-5 h-5" />}
      </div>
      <h4 className="text-xs font-semibold uppercase font-mono-code tracking-wider text-ca-text-muted">
        {resolvedTitle}
      </h4>
      <p className="text-xs text-ca-text-muted max-w-md leading-relaxed">
        {resolvedMessage}
      </p>
    </div>
  );
};
