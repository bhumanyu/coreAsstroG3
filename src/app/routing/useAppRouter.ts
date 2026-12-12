import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppPage } from '../navigation/navigationTypes';
import {
  matchRoute,
  pathForPage,
  type RouteMatch,
  type RouteMetadata,
  type RouteParams
} from './routes';

export interface ResolvedRoute {
  readonly route?: RouteMetadata;
  readonly page: AppPage;
  readonly params: Readonly<Record<string, string>>;
  /** Canonical concrete path (redirects already applied). */
  readonly path: string;
  /** True when the raw location had to be rewritten (redirect or fallback). */
  readonly redirected: boolean;
}

const FALLBACK_PAGE: AppPage = 'home';

/** UX-15: last visited canonical path, persisted across sessions. */
export const LAST_VISITED_PATH_KEY = 'coreastro.lastVisitedPath';

export function getLastVisitedPath(): string | undefined {
  try {
    return window.localStorage.getItem(LAST_VISITED_PATH_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

function persistLastVisitedPath(path: string): void {
  try {
    window.localStorage.setItem(LAST_VISITED_PATH_KEY, path);
  } catch {
    // Storage may be unavailable (private mode); session continuity is best-effort.
  }
}

function resolveMatch(match: RouteMatch | undefined, redirected: boolean): ResolvedRoute {
  if (!match) {
    return { page: FALLBACK_PAGE, params: {}, path: '/', redirected: true };
  }
  if (match.route.redirectTo) {
    const target = matchRoute(match.route.redirectTo);
    if (target) {
      return {
        route: target.route,
        page: target.route.page,
        params: target.params,
        path: target.path,
        redirected: true
      };
    }
  }
  return {
    route: match.route,
    page: match.route.page,
    params: match.params,
    path: match.path,
    redirected
  };
}

/**
 * Reads the current hash route. Only hashes of the form `#/...` are treated as
 * routes; other fragments (e.g. `#chart=...` share links) resolve to home and
 * are left untouched.
 */
export function resolveLocationHash(hash: string): ResolvedRoute {
  if (!hash.startsWith('#/')) {
    return { page: FALLBACK_PAGE, params: {}, path: '/', redirected: false };
  }
  const pathname = hash.slice(1); // keep leading '/'
  const match = matchRoute(pathname);
  if (!match) {
    // Unknown route paths render an explicit Not Found state instead of
    // silently falling back to home.
    return { page: 'notfound', params: {}, path: pathname, redirected: false };
  }
  return resolveMatch(match, false);
}

function readCurrentRoute(): ResolvedRoute {
  if (typeof window === 'undefined' || !window.location) {
    return { page: FALLBACK_PAGE, params: {}, path: '/', redirected: false };
  }
  return resolveLocationHash(window.location.hash);
}

function applyRedirect(resolved: ResolvedRoute): void {
  if (!resolved.redirected || typeof window === 'undefined' || !window.location) return;
  const target = `#${resolved.path === '/' ? '/' : resolved.path}`;
  if (window.location.hash === target) return;
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${target}`);
}

export interface AppRouter {
  readonly page: AppPage;
  readonly params: Readonly<Record<string, string>>;
  readonly path: string;
  readonly route?: RouteMetadata;
  /** Navigate to the canonical route for an AppPage (pushes history). */
  readonly navigatePage: (page: AppPage, params?: RouteParams) => void;
  /** Navigate to a concrete path such as `/charts/divisional/D9` (pushes history). */
  readonly navigatePath: (path: string) => void;
}

export function useAppRouter(): AppRouter {
  const [resolved, setResolved] = useState<ResolvedRoute>(readCurrentRoute);

  const syncFromLocation = useCallback(() => {
    const next = readCurrentRoute();
    applyRedirect(next);
    setResolved((prev) =>
      prev.page === next.page && prev.path === next.path
        ? prev
        : next
    );
  }, []);

  useEffect(() => {
    applyRedirect(resolved);
    persistLastVisitedPath(resolved.path);
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, [resolved, syncFromLocation]);

  const navigatePath = useCallback((path: string) => {
    if (typeof window === 'undefined' || !window.location) return;
    const resolvedNext = resolveMatch(matchRoute(path), false);
    const canonical = resolvedNext.path === '/' ? '/' : resolvedNext.path;
    const hash = `#${canonical}`;
    if (window.location.hash === hash) {
      setResolved(resolvedNext);
      return;
    }
    window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${hash}`);
    setResolved(resolvedNext);
  }, []);

  const navigatePage = useCallback((page: AppPage, params?: RouteParams) => {
    navigatePath(pathForPage(page, params));
  }, [navigatePath]);

  // Session restoration: when the app is relaunched without a route hash,
  // restore the last visited workspace route (share fragments and explicit
  // routes are never overridden).
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current || typeof window === 'undefined' || !window.location) return;
    restoredRef.current = true;
    const hash = window.location.hash;
    if (hash !== '' && hash !== '#') return;
    const last = getLastVisitedPath();
    if (!last || last === '/') return;
    const match = matchRoute(last);
    if (!match || match.route.page === 'home' || match.route.page === 'validator' || match.route.devOnly) return;
    navigatePath(last);
  }, [navigatePath]);

  return useMemo(
    () => ({
      page: resolved.page,
      params: resolved.params,
      path: resolved.path,
      route: resolved.route,
      navigatePage,
      navigatePath
    }),
    [resolved, navigatePage, navigatePath]
  );
}
