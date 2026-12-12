import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { FESTIVALS_BY_YEAR, getUpcomingFestivals, type FestivalEntry, type FestivalEntryType } from '../../data/festivals';

type FestivalTab = FestivalEntryType;

export const FestivalsCard: React.FC = () => {
  const { t, i18n } = useTranslation('home');
  const [activeTab, setActiveTab] = useState<FestivalTab>('festival');
  const [collapsed, setCollapsed] = useState(true);
  const entries = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return getUpcomingFestivals(FESTIVALS_BY_YEAR[currentYear] ?? [], new Date());
  }, []);
  const visibleEntries = entries.filter((entry) => entry.type === activeTab);
  const locale = i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-IN';

  const formatDate = (date: string) => new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(`${date}T00:00:00`));

  return (
    <section className="rounded-2xl border border-ca-border bg-ca-surface/70 p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ca-gold">{t('festivals.eyebrow')}</p>
          <h2 className="mt-1 font-serif-astro text-lg font-semibold text-ca-text">{t('festivals.title')}</h2>
        </div>
        <div className="flex items-center gap-2">
          {!collapsed && (
            <div role="tablist" aria-label={t('festivals.title')} className="flex rounded-lg border border-ca-border p-0.5">
              {(['festival', 'holiday'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-md px-2.5 py-1.5 text-xs transition-colors ${activeTab === tab ? 'bg-ca-primary/20 text-ca-primary' : 'text-ca-text-muted hover:text-ca-text'}`}
                >
                  {t(`festivals.tabs.${tab}`)}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? t('festivals.expand') : t('festivals.collapse')}
            className="rounded-lg border border-ca-border p-1.5 text-ca-text-muted transition-colors hover:border-ca-primary/50 hover:text-ca-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary"
          >
            {collapsed ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronUp className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
      {!collapsed && (visibleEntries.length > 0 ? (
        <ul className="space-y-2">
          {visibleEntries.map((entry: FestivalEntry) => (
            <li key={`${entry.date}-${entry.name}`} className="flex items-center justify-between gap-3 rounded-lg border border-ca-border/80 bg-ca-bg/60 px-3 py-2">
              <span className="text-sm text-ca-text">{t(`festivals.names.${entry.name}`, { defaultValue: entry.name })}</span>
              <time dateTime={entry.date} className="shrink-0 text-xs text-ca-text-muted">{formatDate(entry.date)}</time>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-ca-border/80 bg-ca-bg/60 px-3 py-4 text-center text-xs text-ca-text-muted">
          {t('festivals.empty')}
        </p>
      ))}
    </section>
  );
};
