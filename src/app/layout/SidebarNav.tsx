import React from 'react';
import {
  BriefcaseBusiness,
  ChevronDown,
  FileText,
  FlaskConical,
  Gem,
  Globe,
  Home,
  Layers,
  LayoutDashboard,
  Lock,
  MoonStar,
  Orbit,
  Scale,
  Sparkles,
  Star,
  Timer,
  type LucideIcon
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppPage } from '../navigation/navigationTypes';
import type { SidebarNavGroup } from './navConfig';

export const PAGE_ICONS: Readonly<Partial<Record<AppPage, LucideIcon>>> = {
  home: Home,
  overview: LayoutDashboard,
  horoscope: Orbit,
  planets: Sparkles,
  divisional: Layers,
  nakshatras: Star,
  dasha: Timer,
  transit: Globe,
  career: BriefcaseBusiness,
  wealth: Gem,
  reasoning: Scale,
  relationships: MoonStar,
  validator: FlaskConical,
  detailed: FileText
};

export interface SidebarNavProps {
  readonly groups: readonly SidebarNavGroup[];
  readonly activePage: AppPage;
  readonly onNavigate: (page: AppPage) => void;
  readonly hasBirthDetails: boolean;
  readonly collapsedGroups: ReadonlySet<string>;
  readonly onToggleGroup: (groupId: string) => void;
  /** Optional content rendered after the groups (e.g. settings actions). */
  readonly footer?: React.ReactNode;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  groups,
  activePage,
  onNavigate,
  hasBirthDetails,
  collapsedGroups,
  onToggleGroup,
  footer
}) => {
  const { t } = useTranslation('navigation');
  return (
    <nav aria-label={t('productViews')} className="flex flex-col gap-1">
      {groups.map((group) => {
        if (group.items.length === 0) return null;
        const collapsed = collapsedGroups.has(group.id);
        const groupActive = group.items.some((entry) => entry.page === activePage);
        return (
          <div key={group.id} className="px-1">
            <button
              type="button"
              onClick={() => onToggleGroup(group.id)}
              aria-expanded={!collapsed}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary ${groupActive ? 'text-ca-primary' : 'text-ca-text-muted hover:text-ca-text'}`}
            >
              <span>{t(group.labelKey)}</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${collapsed ? '-rotate-90' : ''}`} aria-hidden="true" />
            </button>
            {!collapsed && (
              <ul className="mt-0.5 space-y-0.5">
                {group.items.map((entry) => {
                  const Icon = PAGE_ICONS[entry.page];
                  const isActive = activePage === entry.page;
                  const needsChart = entry.requiresChart && !hasBirthDetails;
                  return (
                    <li key={entry.page}>
                      <button
                        type="button"
                        onClick={() => onNavigate(entry.page)}
                        aria-current={isActive ? 'page' : undefined}
                        title={needsChart ? t('requiresChartHint') : undefined}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary ${isActive
                          ? 'bg-ca-primary/15 font-semibold text-ca-primary'
                          : 'text-ca-text-muted hover:bg-ca-surface-raised hover:text-ca-text'
                          }`}
                      >
                        {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
                        <span className="min-w-0 flex-1 truncate">{t(entry.labelKey)}</span>
                        {needsChart && (
                          <Lock className="h-3 w-3 shrink-0 text-ca-text-muted" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
      {footer}
    </nav>
  );
};
