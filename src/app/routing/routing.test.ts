import { describe, expect, it } from 'vitest';
import {
  concretePath,
  getRouteForPage,
  matchRoute,
  pathForPage,
  ROUTES
} from './routes';
import { resolveLocationHash } from './useAppRouter';
import { evaluateRouteGuard } from './routeGuards';
import { buildBreadcrumbTrail } from './Breadcrumbs';

describe('route table', () => {
  it('maps every canonical path to a unique page', () => {
    const pages = ROUTES.filter((r) => !r.redirectTo).map((r) => r.page);
    expect(new Set(pages).size).toBe(pages.length);
  });

  it('matches static routes', () => {
    expect(matchRoute('/')?.route.page).toBe('home');
    expect(matchRoute('/analysis')?.route.page).toBe('overview');
    expect(matchRoute('/charts/kundli')?.route.page).toBe('horoscope');
    expect(matchRoute('/insights/career')?.route.page).toBe('career');
    expect(matchRoute('/research/lab')?.route.page).toBe('validator');
    expect(matchRoute('/reports/natal')?.route.page).toBe('detailed');
  });

  it('matches aliases to the canonical route', () => {
    expect(matchRoute('/overview')?.route.path).toBe('/analysis');
    expect(matchRoute('/home')?.route.path).toBe('/');
  });

  it('matches the optional divisional varga parameter', () => {
    expect(matchRoute('/charts/divisional')?.route.page).toBe('divisional');
    const withVarga = matchRoute('/charts/divisional/D9');
    expect(withVarga?.route.page).toBe('divisional');
    expect(withVarga?.params.varga).toBe('D9');
  });

  it('returns undefined for unknown paths', () => {
    expect(matchRoute('/nope')).toBeUndefined();
    expect(matchRoute('/charts/unknown')).toBeUndefined();
  });

  it('resolves page to canonical path', () => {
    expect(pathForPage('overview')).toBe('/analysis');
    expect(pathForPage('horoscope')).toBe('/charts/kundli');
    expect(pathForPage('detailed')).toBe('/reports/natal');
    expect(pathForPage('divisional')).toBe('/charts/divisional');
    expect(concretePath('/charts/divisional/:varga?')).toBe('/charts/divisional');
  });
});

describe('resolveLocationHash', () => {
  it('resolves route hashes', () => {
    expect(resolveLocationHash('#/analysis').page).toBe('overview');
    expect(resolveLocationHash('#/charts/kundli').page).toBe('horoscope');
  });

  it('redirects legacy AI routes to analysis', () => {
    const ai = resolveLocationHash('#/ai');
    expect(ai.page).toBe('overview');
    expect(ai.path).toBe('/analysis');
    expect(ai.redirected).toBe(true);
    expect(resolveLocationHash('#/ai-explanation').page).toBe('overview');
  });

  it('falls back to home for empty and non-route hashes; unknown routes render Not Found', () => {
    expect(resolveLocationHash('').page).toBe('home');
    // Unknown route paths resolve to an explicit Not Found page (PR #97).
    const bogus = resolveLocationHash('#/bogus');
    expect(bogus.page).toBe('notfound');
    expect(bogus.redirected).toBe(false);
    // Chart share fragments must not be treated as routes.
    const share = resolveLocationHash('#chart=abc123');
    expect(share.page).toBe('home');
    expect(share.redirected).toBe(false);
  });
});

describe('evaluateRouteGuard', () => {
  it('blocks chart-dependent routes without birth details', () => {
    const route = getRouteForPage('overview');
    expect(evaluateRouteGuard(route, { hasBirthDetails: false }).blockedBy).toBe('NO_CHART');
    expect(evaluateRouteGuard(route, { hasBirthDetails: true }).allowed).toBe(true);
  });

  it('blocks devOnly routes outside development', () => {
    const route = getRouteForPage('validator');
    expect(route?.devOnly).toBe(true);
    expect(evaluateRouteGuard(route, { hasBirthDetails: true, isDev: false }).blockedBy).toBe('DEV_ONLY');
    expect(evaluateRouteGuard(route, { hasBirthDetails: true, isDev: true }).allowed).toBe(true);
  });
});

describe('buildBreadcrumbTrail', () => {
  it('builds Home > group > page for grouped routes', () => {
    const trail = buildBreadcrumbTrail('horoscope');
    expect(trail.map((i) => i.label)).toEqual(['home', 'groups.charts', 'horoscope']);
    expect(trail[2].isCurrent).toBe(true);
  });

  it('builds a flat trail for main-group routes', () => {
    const trail = buildBreadcrumbTrail('home');
    expect(trail).toHaveLength(2);
    expect(trail[1].isCurrent).toBe(true);
  });
});
