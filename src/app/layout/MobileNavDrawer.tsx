import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Settings2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppPage } from '../navigation/navigationTypes';
import { visibleSidebarGroups } from './navConfig';
import { SidebarNav } from './SidebarNav';

export interface MobileNavDrawerProps {
  readonly activePage: AppPage;
  readonly onNavigate: (page: AppPage) => void;
  readonly hasBirthDetails: boolean;
  readonly onOpenBirthForm?: () => void;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  activePage,
  onNavigate,
  hasBirthDetails,
  onOpenBirthForm
}) => {
  const { t } = useTranslation('navigation');
  const [open, setOpen] = useState(false);
  const groups = useMemo(() => visibleSidebarGroups(), []);
  const noCollapsedGroups = useMemo(() => new Set<string>(), []);

  const close = useCallback(() => setOpen(false), []);

  const handleNavigate = useCallback((page: AppPage) => {
    onNavigate(page);
    setOpen(false);
  }, [onNavigate]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('openMenu')}
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-ca-border/80 bg-ca-surface-raised/80 text-ca-text-muted transition-colors hover:bg-ca-surface-raised hover:text-ca-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary lg:hidden"
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('productViews')}>
          <button
            type="button"
            aria-label={t('closeMenu')}
            onClick={close}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-ca-border bg-ca-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-ca-border/70 px-4 py-3">
              <span className="text-sm font-semibold text-ca-text">{t('productViews')}</span>
              <button
                type="button"
                onClick={close}
                aria-label={t('closeMenu')}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ca-text-muted transition-colors hover:bg-ca-surface-raised hover:text-ca-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-3">
              <SidebarNav
                groups={groups}
                activePage={activePage}
                onNavigate={handleNavigate}
                hasBirthDetails={hasBirthDetails}
                collapsedGroups={noCollapsedGroups}
                onToggleGroup={() => undefined}
                footer={onOpenBirthForm ? (
                  <div className="px-1 pt-2">
                    <button
                      type="button"
                      onClick={() => { onOpenBirthForm(); setOpen(false); }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ca-text-muted transition-colors hover:bg-ca-surface-raised hover:text-ca-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
                    >
                      <Settings2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t('birthDetails')}</span>
                    </button>
                  </div>
                ) : undefined}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
