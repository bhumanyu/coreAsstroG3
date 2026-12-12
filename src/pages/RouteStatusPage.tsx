import React from 'react';
import { useTranslation } from 'react-i18next';
import { Compass, Home } from 'lucide-react';
import type { AppPage } from '../app/navigation/navigationTypes';

export type RouteStatusKind = 'not-found' | 'dev-only';

export interface RouteStatusPageProps {
  readonly kind: RouteStatusKind;
  readonly onNavigate: (page: AppPage) => void;
}

/**
 * Explicit terminal state for unroutable or build-gated destinations,
 * replacing the previous silent home fallback / blank render.
 */
export const RouteStatusPage: React.FC<RouteStatusPageProps> = ({ kind, onNavigate }) => {
  const { t } = useTranslation('navigation');
  const prefix = kind === 'not-found' ? 'notFound' : 'devOnly';
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-ca-border bg-ca-surface/70 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-ca-primary/20 bg-ca-primary/10">
        <Compass className="h-6 w-6 text-ca-primary" aria-hidden="true" />
      </div>
      <div>
        <h1 className="font-serif-astro text-xl font-semibold text-ca-text">{t(`${prefix}.title`)}</h1>
        <p className="mt-2 text-sm text-ca-text-muted">{t(`${prefix}.message`)}</p>
      </div>
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex items-center gap-2 rounded-xl bg-ca-primary px-4 py-2.5 text-sm font-medium text-ca-bg transition-colors hover:bg-ca-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        {t(`${prefix}.home`)}
      </button>
    </div>
  );
};
