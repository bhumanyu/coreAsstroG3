import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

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
  const drawerRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => setOpen(false), []);

  const handleNavigate = useCallback((page: AppPage) => {
    onNavigate(page);
    setOpen(false);
  }, [onNavigate]);

  // On open: lock background scroll, move focus into the drawer, and restore
  // focus to the trigger on close. While open, Tab/Shift+Tab are trapped
  // inside the drawer and Escape closes it.
  useEffect(() => {
    if (!open) return;
    restoreFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const drawer = drawerRef.current;
    const focusables = () =>
      drawer ? Array.from(drawer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];

    // Initial focus: first focusable element inside the drawer panel.
    const panel = drawer?.querySelector<HTMLElement>('.absolute.inset-y-0') ?? drawer;
    const initial = panel?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? panel;
    initial?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables().filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (active === first || !drawer?.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !drawer?.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreFocusRef.current?.focus();
      restoreFocusRef.current = null;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('openMenu')}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-ca-border/80 bg-ca-surface-raised/80 text-ca-text-muted transition-colors hover:bg-ca-surface-raised hover:text-ca-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary lg:hidden"
      >
        <Menu className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <div ref={drawerRef} className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('productViews')}>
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
