import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AppPage } from '../navigation/navigationTypes';
import {
  GROUP_ROOT_PAGE,
  concretePath,
  getRouteForPage,
  pathForPage
} from './routes';

export interface BreadcrumbItem {
  readonly label: string;
  readonly page?: AppPage;
  readonly path?: string;
  readonly isCurrent: boolean;
}

export interface BreadcrumbsProps {
  readonly page: AppPage;
  readonly onNavigate?: (page: AppPage) => void;
  readonly className?: string;
}

/**
 * Builds the breadcrumb trail for a page from route metadata:
 * Home › <group> › <page>. The final item is the current page.
 */
export function buildBreadcrumbTrail(page: AppPage): BreadcrumbItem[] {
  const route = getRouteForPage(page);
  const items: BreadcrumbItem[] = [
    { label: 'home', page: 'home', path: '/', isCurrent: false }
  ];
  if (!route || route.navigationGroup === 'main') {
    items.push({
      label: route?.breadcrumbLabel ?? page,
      page,
      path: route ? concretePath(route.path) : undefined,
      isCurrent: true
    });
    return items;
  }
  const groupRoot = GROUP_ROOT_PAGE[route.navigationGroup];
  items.push({
    label: `groups.${route.navigationGroup}`,
    page: groupRoot,
    path: pathForPage(groupRoot),
    isCurrent: false
  });
  items.push({
    label: route.breadcrumbLabel,
    page,
    path: concretePath(route.path),
    isCurrent: true
  });
  return items;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ page, onNavigate, className }) => {
  const { t } = useTranslation('navigation');
  const trail = buildBreadcrumbTrail(page);
  return (
    <nav aria-label={t('breadcrumbs')} className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-xs">
        {trail.map((item, index) => {
          const label = t(item.label, { defaultValue: item.label });
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {index > 0 && <span className="text-slate-600" aria-hidden="true">/</span>}
              {item.isCurrent || !item.page ? (
                <span
                  aria-current={item.isCurrent ? 'page' : undefined}
                  className={item.isCurrent
                    ? 'font-medium text-slate-200'
                    : 'text-slate-500'}
                >
                  {label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => item.page && onNavigate?.(item.page)}
                  className="text-indigo-400 transition-colors hover:text-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                >
                  {label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
