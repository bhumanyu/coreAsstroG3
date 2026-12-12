import type { AppPage } from '../navigation/navigationTypes';

/** Concrete parameter values for parameterized routes (e.g. `{ varga: 'D10' }`). */
export type RouteParams = Readonly<Record<string, string>>;

export type NavigationGroup = 'main' | 'charts' | 'insights' | 'research' | 'reports' | 'settings';

export interface RouteMetadata {
  /** Canonical path pattern. Supports a single optional trailing `:param?` segment. */
  readonly path: string;
  /** Canonical AppPage rendered for this route. */
  readonly page: AppPage;
  /** i18n key under the `navigation` namespace used for the page title. */
  readonly title: string;
  /** i18n key under the `navigation` namespace used for breadcrumb labels. */
  readonly breadcrumbLabel: string;
  readonly navigationGroup: NavigationGroup;
  /** When true, the route renders NoChartEmptyState until birth details exist. */
  readonly requiresChart: boolean;
  /** When true, the route is only reachable in development builds. */
  readonly devOnly: boolean;
  /** Additional accepted paths that resolve to this route. */
  readonly aliases?: readonly string[];
  /** When set, the router replaces the location with this canonical path. */
  readonly redirectTo?: string;
}

export const ROUTES: readonly RouteMetadata[] = [
  {
    path: '/',
    page: 'home',
    title: 'home',
    breadcrumbLabel: 'home',
    navigationGroup: 'main',
    requiresChart: false,
    devOnly: false,
    aliases: ['/home']
  },
  {
    path: '/analysis',
    page: 'overview',
    title: 'overview',
    breadcrumbLabel: 'overview',
    navigationGroup: 'main',
    requiresChart: true,
    devOnly: false,
    aliases: ['/overview', '/insights']
  },
  {
    path: '/charts/kundli',
    page: 'horoscope',
    title: 'horoscope',
    breadcrumbLabel: 'horoscope',
    navigationGroup: 'charts',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/charts/planets',
    page: 'planets',
    title: 'planets',
    breadcrumbLabel: 'planets',
    navigationGroup: 'charts',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/charts/divisional/:varga?',
    page: 'divisional',
    title: 'divisional',
    breadcrumbLabel: 'divisional',
    navigationGroup: 'charts',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/charts/nakshatras',
    page: 'nakshatras',
    title: 'nakshatras',
    breadcrumbLabel: 'nakshatras',
    navigationGroup: 'charts',
    requiresChart: false,
    devOnly: false
  },
  {
    path: '/charts/dasha',
    page: 'dasha',
    title: 'dasha',
    breadcrumbLabel: 'dasha',
    navigationGroup: 'charts',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/charts/transits',
    page: 'transit',
    title: 'transit',
    breadcrumbLabel: 'transit',
    navigationGroup: 'charts',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/insights/career',
    page: 'career',
    title: 'career',
    breadcrumbLabel: 'career',
    navigationGroup: 'insights',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/insights/wealth',
    page: 'wealth',
    title: 'wealth',
    breadcrumbLabel: 'wealth',
    navigationGroup: 'insights',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/insights/reasoning',
    page: 'reasoning',
    title: 'reasoning',
    breadcrumbLabel: 'reasoning',
    navigationGroup: 'insights',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/research/relationships',
    page: 'relationships',
    title: 'relationships',
    breadcrumbLabel: 'relationships',
    navigationGroup: 'research',
    requiresChart: false,
    devOnly: false
  },
  {
    path: '/research/lab',
    page: 'validator',
    title: 'validator',
    breadcrumbLabel: 'validator',
    navigationGroup: 'research',
    requiresChart: false,
    devOnly: true
  },
  {
    path: '/reports/natal',
    page: 'detailed',
    title: 'detailed',
    breadcrumbLabel: 'detailed',
    navigationGroup: 'reports',
    requiresChart: true,
    devOnly: false
  },
  {
    path: '/workspace',
    page: 'workspace',
    title: 'workspace',
    breadcrumbLabel: 'workspace',
    navigationGroup: 'settings',
    requiresChart: false,
    devOnly: false
  },
  {
    path: '/ai',
    page: 'ai',
    title: 'ai',
    breadcrumbLabel: 'ai',
    navigationGroup: 'main',
    requiresChart: true,
    devOnly: false,
    redirectTo: '/analysis'
  },
  {
    path: '/ai-explanation',
    page: 'ai-explanation',
    title: 'ai-explanation',
    breadcrumbLabel: 'ai-explanation',
    navigationGroup: 'main',
    requiresChart: true,
    devOnly: false,
    redirectTo: '/analysis'
  }
];

export interface RouteMatch {
  readonly route: RouteMetadata;
  readonly params: Readonly<Record<string, string>>;
  /** The concrete path that was matched (no pattern segments). */
  readonly path: string;
}

function normalizePathname(pathname: string): string {
  if (!pathname.startsWith('/')) return `/${pathname}`;
  if (pathname.length > 1 && pathname.endsWith('/')) return pathname.slice(0, -1);
  return pathname;
}

function matchPattern(pattern: string, pathname: string): Record<string, string> | null {
  const patternSegments = pattern.split('/').filter(Boolean);
  const pathSegments = pathname.split('/').filter(Boolean);

  let patternIndex = 0;
  let pathIndex = 0;
  const params: Record<string, string> = {};

  while (patternIndex < patternSegments.length) {
    const segment = patternSegments[patternIndex];
    const isOptionalParam = segment.startsWith(':') && segment.endsWith('?');
    const isParam = segment.startsWith(':');

    if (isOptionalParam) {
      // Optional params are only supported as the final pattern segment.
      const name = segment.slice(1, -1);
      if (pathIndex < pathSegments.length) {
        params[name] = pathSegments[pathIndex];
        pathIndex += 1;
      }
      patternIndex += 1;
      continue;
    }

    if (pathIndex >= pathSegments.length) return null;

    if (isParam) {
      params[segment.slice(1)] = pathSegments[pathIndex];
    } else if (segment !== pathSegments[pathIndex]) {
      return null;
    }
    patternIndex += 1;
    pathIndex += 1;
  }

  return pathIndex === pathSegments.length ? params : null;
}

/**
 * Resolves a URL pathname (e.g. `/charts/divisional/D9`) to a route.
 * Returns `undefined` for unknown paths.
 */
export function matchRoute(pathname: string): RouteMatch | undefined {
  const normalized = normalizePathname(pathname.split(/[?#]/)[0] || '/');
  for (const route of ROUTES) {
    const candidates = [route.path, ...(route.aliases ?? [])];
    for (const candidate of candidates) {
      const isExact = !candidate.includes(':');
      const params = isExact
        ? (normalizePathname(candidate) === normalized ? {} : null)
        : matchPattern(candidate, normalized);
      if (params) {
        return { route, params, path: normalized };
      }
    }
  }
  return undefined;
}

/** Returns the canonical route metadata for an AppPage, if one exists. */
export function getRouteForPage(page: AppPage): RouteMetadata | undefined {
  return ROUTES.find((route) => route.page === page && !route.redirectTo)
    ?? ROUTES.find((route) => route.page === page);
}

/** Strips `:param` / `:param?` segments so a pattern becomes a concrete path. */
export function concretePath(pattern: string): string {
  const segments = pattern.split('/').filter((segment) => segment.length > 0 && !segment.startsWith(':'));
  const joined = `/${segments.join('/')}`;
  return joined === '/' ? '/' : joined;
}

/** Returns the canonical hash path (without `#`) for an AppPage. */
export function pathForPage(page: AppPage, params?: RouteParams): string {
  const route = getRouteForPage(page);
  if (!route) return '/';
  if (!route.path.includes(':')) return concretePath(route.path);
  const segments = route.path
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      if (!segment.startsWith(':')) return segment;
      const name = segment.slice(1).replace(/\?$/, '');
      const value = params?.[name];
      return value === undefined || value === '' ? '' : encodeURIComponent(value);
    })
    .filter((segment) => segment.length > 0);
  return `/${segments.join('/')}`;
}

/**
 * Representative page used when linking to a navigation group
 * (e.g. the Charts group root resolves to the Kundli chart).
 */
export const GROUP_ROOT_PAGE: Readonly<Record<NavigationGroup, AppPage>> = {
  main: 'home',
  charts: 'horoscope',
  insights: 'career',
  research: 'relationships',
  reports: 'detailed',
  settings: 'home'
};
