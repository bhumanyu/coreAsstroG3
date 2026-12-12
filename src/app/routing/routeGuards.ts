import type { RouteMetadata } from './routes';

export type RouteGuardBlock = 'NO_CHART' | 'DEV_ONLY';

export interface RouteGuardContext {
  readonly hasBirthDetails: boolean;
  /** Defaults to `import.meta.env.DEV` when not provided. */
  readonly isDev?: boolean;
}

export interface RouteGuardResult {
  readonly allowed: boolean;
  readonly blockedBy?: RouteGuardBlock;
}

export function isDevBuild(): boolean {
  return import.meta.env?.DEV !== false;
}

/**
 * Evaluates the declarative guards carried by route metadata.
 * `devOnly` routes are blocked outside development builds; `requiresChart`
 * routes are blocked until birth details exist.
 */
export function evaluateRouteGuard(
  route: RouteMetadata | undefined,
  context: RouteGuardContext
): RouteGuardResult {
  if (!route) return { allowed: true };
  const isDev = context.isDev ?? isDevBuild();
  if (route.devOnly && !isDev) return { allowed: false, blockedBy: 'DEV_ONLY' };
  if (route.requiresChart && !context.hasBirthDetails) {
    return { allowed: false, blockedBy: 'NO_CHART' };
  }
  return { allowed: true };
}
