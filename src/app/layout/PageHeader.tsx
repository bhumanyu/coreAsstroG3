import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AppPage } from '../navigation/navigationTypes';
import { Breadcrumbs } from '../routing/Breadcrumbs';
import { getRouteForPage } from '../routing/routes';

export interface PageHeaderProps {
  readonly page: AppPage;
  readonly onNavigate: (page: AppPage) => void;
  /** Optional action controls rendered on the right (Explain/Export/Share/More). */
  readonly actions?: React.ReactNode;
}

/**
 * UX-10: unified page header — route breadcrumb, canonical page title,
 * and a consistent actions slot applied to every routed page.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({ page, onNavigate, actions }) => {
  const { t } = useTranslation('navigation');
  const route = getRouteForPage(page);
  if (!route) return null;

  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <Breadcrumbs page={page} onNavigate={onNavigate} className="mb-1.5" />
        <h1 className="font-serif-astro text-xl font-semibold text-ca-text sm:text-2xl">
          {t(route.title)}
        </h1>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
};
