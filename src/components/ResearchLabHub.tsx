import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  FlaskConical,
  GitCompareArrows,
  Moon,
  Orbit,
  Sparkles
} from 'lucide-react';
import type { AppPage } from '../app/navigation/navigationTypes';

export interface ResearchLabHubProps {
  readonly onNavigate: (page: AppPage) => void;
  readonly children?: React.ReactNode;
}

const LAB_TOOLS: readonly { page: AppPage; icon: React.ComponentType<{ className?: string }> }[] = [
  { page: 'relationships', icon: GitCompareArrows },
  { page: 'nakshatras', icon: Moon },
  { page: 'transit', icon: Orbit },
  { page: 'divisional', icon: Sparkles }
];

/**
 * UX-17: Research Lab hub — quick access to the research surfaces plus the
 * embedded golden-vector validator suite.
 */
export const ResearchLabHub: React.FC<ResearchLabHubProps> = ({ onNavigate, children }) => {
  const { t } = useTranslation('navigation');
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-ca-primary/20 bg-ca-primary/10">
            <FlaskConical className="h-5 w-5 text-ca-primary" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-serif-astro text-lg font-semibold text-ca-text">{t('researchLab.title')}</h2>
            <p className="text-xs text-ca-text-muted">{t('researchLab.description')}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {LAB_TOOLS.map(({ page, icon: Icon }) => (
            <button
              key={page}
              type="button"
              onClick={() => onNavigate(page)}
              className="group flex items-center justify-between gap-2 rounded-xl border border-ca-border bg-ca-bg/50 px-3 py-2.5 text-left text-xs font-medium text-ca-text transition-colors hover:border-ca-primary/40 hover:text-ca-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0 text-ca-primary" aria-hidden="true" />
                {t(page)}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
      {children}
    </div>
  );
};
