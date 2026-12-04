import React from 'react';
import { useTranslation } from 'react-i18next';

export const AppFooter: React.FC = () => {
  const { t } = useTranslation('common');
  return (
    <footer className="bg-ca-bg/80 dark:bg-ca-bg/80 light:bg-ca-surface-raised/90 border-t border-ca-border/80 dark:border-ca-border/80 light:border-ca-border/90 py-5 mt-auto transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-ca-text-muted dark:text-ca-text-muted light:text-ca-text-muted font-mono-code flex flex-col sm:flex-row items-center justify-between gap-2.5">
        <span>{t('engineFooter')}</span>
        <span>{t('engineDescription')}</span>
      </div>
    </footer>
  );
};
