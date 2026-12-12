import React, { useCallback, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppPage } from '../navigation/navigationTypes';
import { visibleSidebarGroups } from './navConfig';
import { PAGE_ICONS, SidebarNav } from './SidebarNav';

export const SIDEBAR_COLLAPSED_KEY = 'coreastro.sidebar.collapsed';
export const SIDEBAR_GROUPS_KEY = 'coreastro.sidebar.groups';

function readPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw === null || raw === undefined ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function writePersisted(key: string, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Persistence is best-effort; navigation must keep working without it.
  }
}

export interface AppSidebarProps {
  readonly activePage: AppPage;
  readonly onNavigate: (page: AppPage) => void;
  readonly hasBirthDetails: boolean;
  readonly onOpenBirthForm?: () => void;
  readonly className?: string;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  activePage,
  onNavigate,
  hasBirthDetails,
  onOpenBirthForm,
  className
}) => {
  const { t } = useTranslation('navigation');
  const [collapsed, setCollapsed] = useState<boolean>(() =>
    readPersisted(SIDEBAR_COLLAPSED_KEY, false)
  );
  const [collapsedGroups, setCollapsedGroups] = useState<ReadonlySet<string>>(() => {
    const stored = readPersisted<string[]>(SIDEBAR_GROUPS_KEY, []);
    return new Set(stored);
  });
  const [query, setQuery] = useState('');

  const groups = useMemo(() => visibleSidebarGroups(), []);

  // UX-16: global page search across every visible navigation destination.
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return undefined;
    return groups
      .flatMap((group) => group.items)
      .filter((entry) => {
        const label = t(entry.labelKey).toLowerCase();
        return label.includes(q) || entry.labelKey.toLowerCase().includes(q) || entry.page.includes(q);
      });
  }, [groups, query, t]);

  const toggleSidebar = useCallback(() => {
    setCollapsed((prev) => {
      writePersisted(SIDEBAR_COLLAPSED_KEY, !prev);
      return !prev;
    });
  }, []);

  const toggleGroup = useCallback((groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId); else next.add(groupId);
      writePersisted(SIDEBAR_GROUPS_KEY, [...next]);
      return next;
    });
  }, []);

  return (
    <aside
      className={`hidden shrink-0 flex-col border-r border-ca-border/70 bg-ca-surface/60 backdrop-blur lg:flex ${collapsed ? 'w-16' : 'w-60'} transition-[width] duration-200 ${className ?? ''}`}
      aria-label={t('productViews')}
    >
      <div className="flex items-center justify-between px-3 py-3">
        {!collapsed && (
          <span className="px-2 text-[11px] font-bold uppercase tracking-wider text-ca-text-muted">
            {t('productViews')}
          </span>
        )}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={collapsed ? t('expandSidebar') : t('collapseSidebar')}
          className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg text-ca-text-muted transition-colors hover:bg-ca-surface-raised hover:text-ca-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
      {!collapsed && (
        <div className="px-3 pb-2">
          <label className="relative block">
            <span className="sr-only">{t('searchPlaceholder')}</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ca-text-muted" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full rounded-lg border border-ca-border bg-ca-bg/60 py-1.5 pl-8 pr-2 text-xs text-ca-text placeholder:text-ca-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
            />
          </label>
        </div>
      )}
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {!collapsed && searchResults ? (
          <ul className="space-y-1" role="listbox" aria-label={t('searchPlaceholder')}>
            {searchResults.length === 0 && (
              <li className="px-3 py-2 text-xs text-ca-text-muted">{t('searchPlaceholder')}</li>
            )}
            {searchResults.map((entry) => {
              const Icon = PAGE_ICONS[entry.page];
              const isActive = activePage === entry.page;
              return (
                <li key={entry.page}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      setQuery('');
                      onNavigate(entry.page);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary ${isActive
                      ? 'bg-ca-primary/15 text-ca-primary'
                      : 'text-ca-text-muted hover:bg-ca-surface-raised hover:text-ca-text'
                      }`}
                  >
                    {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                    <span>{t(entry.labelKey)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : collapsed ? (
          <ul className="space-y-1">
            {groups.flatMap((group) => group.items).map((entry) => {
              const Icon = PAGE_ICONS[entry.page];
              const isActive = activePage === entry.page;
              return (
                <li key={entry.page}>
                  <button
                    type="button"
                    onClick={() => onNavigate(entry.page)}
                    aria-current={isActive ? 'page' : undefined}
                    title={t(entry.labelKey)}
                    className={`flex h-9 w-full items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary ${isActive
                      ? 'bg-ca-primary/15 text-ca-primary'
                      : 'text-ca-text-muted hover:bg-ca-surface-raised hover:text-ca-text'
                      }`}
                  >
                    {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : (
                      <span className="text-xs font-semibold">{t(entry.labelKey).charAt(0)}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <SidebarNav
            groups={groups}
            activePage={activePage}
            onNavigate={onNavigate}
            hasBirthDetails={hasBirthDetails}
            collapsedGroups={collapsedGroups}
            onToggleGroup={toggleGroup}
            footer={onOpenBirthForm ? (
              <div className="px-1 pt-2">
                <button
                  type="button"
                  onClick={onOpenBirthForm}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ca-text-muted transition-colors hover:bg-ca-surface-raised hover:text-ca-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
                >
                  <Settings2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('birthDetails')}</span>
                </button>
              </div>
            ) : undefined}
          />
        )}
      </div>
    </aside>
  );
};
