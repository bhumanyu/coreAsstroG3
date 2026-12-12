import type { AppPage } from '../navigation/navigationTypes';
import type { NavigationGroup } from '../routing/routes';
import { getRouteForPage } from '../routing/routes';
import { isDevBuild } from '../routing/routeGuards';

export interface SidebarNavItem {
  readonly page: AppPage;
  /** i18n key under the `navigation` namespace. */
  readonly labelKey: string;
  readonly requiresChart: boolean;
  readonly devOnly: boolean;
}

export interface SidebarNavGroup {
  readonly id: NavigationGroup;
  /** i18n key under the `navigation` namespace (`groups.<id>`). */
  readonly labelKey: string;
  readonly items: readonly SidebarNavItem[];
}

const item = (page: AppPage): SidebarNavItem => {
  const route = getRouteForPage(page);
  return {
    page,
    labelKey: route?.title ?? page,
    requiresChart: route?.requiresChart ?? false,
    devOnly: route?.devOnly ?? false
  };
};

/**
 * Canonical sidebar information architecture. Page order follows the route
 * table; groups mirror RouteMetadata.navigationGroup.
 */
export const SIDEBAR_NAV_GROUPS: readonly SidebarNavGroup[] = [
  {
    id: 'main',
    labelKey: 'groups.main',
    items: [item('home'), item('overview')]
  },
  {
    id: 'charts',
    labelKey: 'groups.charts',
    items: [
      item('horoscope'),
      item('planets'),
      item('divisional'),
      item('nakshatras'),
      item('dasha'),
      item('transit')
    ]
  },
  {
    id: 'insights',
    labelKey: 'groups.insights',
    items: [item('career'), item('wealth'), item('reasoning')]
  },
  {
    id: 'research',
    labelKey: 'groups.research',
    items: [item('relationships'), item('validator')]
  },
  {
    id: 'reports',
    labelKey: 'groups.reports',
    items: [item('detailed')]
  },
  {
    id: 'settings',
    labelKey: 'groups.settings',
    items: [item('workspace')]
  }
];

/** Filters out devOnly items when not running a development build. */
export function visibleSidebarGroups(): readonly SidebarNavGroup[] {
  const dev = isDevBuild();
  return SIDEBAR_NAV_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((entry) => dev || !entry.devOnly)
    }))
    .filter((group) => group.items.length > 0 || group.id === 'settings');
}
