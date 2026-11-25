import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Calendar, CheckCircle2, ChevronRight, Clock, X } from 'lucide-react';
import type {
  DashaTimelinePeriodProduct,
  DashaTimelineProduct,
  DashaTimelineSubPeriodProduct
} from '../../product/dasha-timing/dashaTimingTypes';
import { formatPlanetName } from '../fullNatalReport/reportUtils';
import { EmptyState } from '../fullNatalReport/EmptyState';

export interface DashaTimelineProps {
  readonly timeline: DashaTimelineProduct;
  readonly activeMahadashaStart?: string;
  readonly activeMahadashaEnd?: string;
  readonly activeAt?: string;
}

type DrillLevel = 'MD' | 'AD' | 'PD' | 'Sookshma';
type DrillPeriod = DashaTimelinePeriodProduct | DashaTimelineSubPeriodProduct;

interface DrillPathEntry {
  readonly level: DrillLevel;
  readonly period: DrillPeriod;
}

const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  day: '2-digit',
  month: 'short',
  year: 'numeric'
});
const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : DATE_FORMATTER.format(date);
}

function formatDuration(start: string, end: string, t: (key: string, options?: { count: number }) => string): string {
  const durationMs = Date.parse(end) - Date.parse(start);
  if (!Number.isFinite(durationMs) || durationMs <= 0) return '';
  const value = durationMs >= YEAR_MS
    ? durationMs / YEAR_MS
    : durationMs >= DAY_MS
      ? durationMs / DAY_MS
      : durationMs >= HOUR_MS
        ? durationMs / HOUR_MS
        : durationMs >= MINUTE_MS
          ? durationMs / MINUTE_MS
          : Math.max(1, Math.round(durationMs / 1000));
  const unit = durationMs >= YEAR_MS
    ? 'years'
    : durationMs >= DAY_MS
      ? 'days'
      : durationMs >= HOUR_MS
        ? 'hours'
        : durationMs >= MINUTE_MS
          ? 'minutes'
          : 'seconds';
  return t(`timing.${unit}`, {
    count: unit === 'seconds' ? value : Number(value.toFixed(1))
  });
}

function periodIsActive(period: DrillPeriod, activeAt: number): boolean {
  const start = Date.parse(period.start);
  const end = Date.parse(period.end);
  return Number.isFinite(activeAt) && activeAt >= start && activeAt < end;
}

export const DashaTimeline: React.FC<DashaTimelineProps> = ({
  timeline,
  activeMahadashaStart,
  activeMahadashaEnd,
  activeAt
}) => {
  const { t } = useTranslation('dasha');
  const [drillPath, setDrillPath] = useState<readonly DrillPathEntry[] | null>(null);
  const activeTimestamp = activeAt === undefined ? Date.now() : Date.parse(activeAt);

  useEffect(() => {
    if (!drillPath) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrillPath(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drillPath]);

  if (timeline.availability === 'UNAVAILABLE' || timeline.periods.length === 0) {
    return (
      <EmptyState
        title={t('timing.timelineUnavailableTitle')}
        message={t('timing.timelineUnavailableMessage')}
        icon={<Clock className="w-5 h-5 text-indigo-400" aria-hidden="true" />}
      />
    );
  }

  const openMahadasha = (period: DashaTimelinePeriodProduct) => {
    setDrillPath([{ level: 'MD', period }]);
  };

  const closeDrillDown = () => setDrillPath(null);

  const getCurrentPeriods = (): readonly DashaTimelineSubPeriodProduct[] => {
    if (!drillPath) return [];
    const current = drillPath[drillPath.length - 1];
    if (current.level === 'MD' && 'antardashas' in current.period) {
      return current.period.antardashas ?? [];
    }
    if (current.level === 'AD' && 'pratyantardashas' in current.period) {
      return current.period.pratyantardashas ?? [];
    }
    if (current.level === 'PD' && 'sookshmadashas' in current.period) {
      return current.period.sookshmadashas ?? [];
    }
    if (current.level === 'Sookshma' && 'pranadashas' in current.period) {
      return current.period.pranadashas ?? [];
    }
    return [];
  };

  const selectPeriod = (period: DashaTimelineSubPeriodProduct) => {
    if (!drillPath) return;
    const currentLevel = drillPath[drillPath.length - 1].level;
    if (currentLevel === 'Sookshma') return;

    let nextPeriod = period;
    let nextLevel: DrillLevel;
    if (currentLevel === 'MD') {
      nextLevel = 'AD';
    } else if (currentLevel === 'AD') {
      const sookshmadashas = period.sookshmadashas
        ?? timeline.subPeriodComputer?.computeSookshmas(period.planet, period.start, period.end);
      if (!sookshmadashas) return;
      nextLevel = 'PD';
      nextPeriod = {
        ...period,
        sookshmadashas
      };
    } else if (currentLevel === 'PD') {
      const pranadashas = period.pranadashas
        ?? timeline.subPeriodComputer?.computePranas(period.planet, period.start, period.end);
      if (!pranadashas) return;
      nextLevel = 'Sookshma';
      nextPeriod = {
        ...period,
        pranadashas
      };
    } else {
      return;
    }
    setDrillPath([...drillPath, { level: nextLevel, period: nextPeriod }]);
  };

  return (
    <section aria-labelledby="timeline-heading" className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Calendar className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 id="timeline-heading" className="text-base sm:text-lg font-semibold text-slate-100">
              {t('timing.timelineTitle')}
            </h2>
            <p className="text-xs text-slate-400">
              {t('timing.timelineDescription')}
            </p>
          </div>
        </div>
        <span className="text-xs font-mono-code text-slate-400 bg-slate-900 px-2.5 py-1 rounded-full border border-slate-800">
          {t('timing.mahadashaCount', { count: timeline.periods.length })}
        </span>
      </div>

      {/* Grid of Mahadashas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {timeline.periods.map((period: DashaTimelinePeriodProduct, idx: number) => {
          const isActive = activeMahadashaStart && activeMahadashaEnd
            ? period.start === activeMahadashaStart && period.end === activeMahadashaEnd
            : periodIsActive(period, activeTimestamp);
          const hasSubPeriods = Boolean(period.antardashas?.length);

          return (
            <div
              key={`${period.planet}-${period.start}-${idx}`}
              data-testid={isActive ? 'active-mahadasha-card' : undefined}
              className={`rounded-2xl border transition-all ${isActive
                ? 'bg-gradient-to-b from-indigo-950/40 via-slate-900 to-slate-950 border-indigo-500/50 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500/30'
                : 'bg-slate-900/90 border-slate-800/80 hover:border-slate-700'
                }`}
            >
              <div className="p-4 space-y-3">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base font-serif-astro text-slate-100">
                      {formatPlanetName(period.planet)}
                    </span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono-code font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        <CheckCircle2 className="w-3 h-3 text-indigo-400" aria-hidden="true" />
                        {t('timing.active')}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono-code text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {t('timing.cycle', { count: period.index ?? idx + 1 })}
                  </span>
                </div>

                {/* Dates & Duration */}
                <div className="space-y-1 text-xs font-mono-code">
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">{t('timing.start')}:</span>
                    <span>{formatDate(period.start)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span className="text-slate-500">{t('timing.end')}:</span>
                    <span>{formatDate(period.end)}</span>
                  </div>
                  {period.durationYears !== undefined && (
                    <div className="flex justify-between text-slate-400 text-[11px] pt-1 border-t border-slate-800/40">
                      <span>{t('timing.duration')}:</span>
                      <span className="text-indigo-300 font-semibold">{t('timing.years', { count: period.durationYears })}</span>
                    </div>
                  )}
                </div>

                {/* Open the hierarchical period list */}
                {hasSubPeriods && (
                  <button
                    type="button"
                    onClick={() => openMahadasha(period)}
                    className="w-full min-h-11 mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-xs font-mono-code text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer"
                  >
                    <span>{t('timing.viewAntardashas', { count: period.antardashas?.length ?? 0 })}</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {drillPath && (
        <>
          <button
            type="button"
            aria-label={t('timing.close')}
            onClick={closeDrillDown}
            className="fixed inset-0 z-30 bg-slate-950/70 md:hidden"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label={t('timing.drillDownTitle')}
            data-testid="dasha-drill-down"
            className="fixed inset-x-0 bottom-0 z-40 max-h-[85dvh] rounded-t-2xl border border-slate-700 bg-slate-950 shadow-2xl flex flex-col md:static md:z-auto md:mt-4 md:max-h-[32rem] md:rounded-2xl md:border-slate-800"
          >
            <header className="p-4 border-b border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">{t('timing.drillDownTitle')}</h3>
                  <p className="text-xs text-slate-400">{t('timing.drillDownDescription')}</p>
                </div>
                <div className="flex items-center gap-2">
                  {drillPath.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setDrillPath(drillPath.slice(0, -1))}
                      className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                      aria-label={t('timing.back')}
                    >
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                      <span className="hidden sm:inline">{t('timing.back')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={closeDrillDown}
                    className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
                    aria-label={t('timing.close')}
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <nav aria-label={t('timing.breadcrumb')} className="flex flex-wrap items-center gap-1 text-xs">
                {drillPath.map((entry, index) => (
                  <React.Fragment key={`${entry.level}-${entry.period.start}`}>
                    {index > 0 && <span className="text-slate-600" aria-hidden="true">›</span>}
                    <button
                      type="button"
                      onClick={() => setDrillPath(drillPath.slice(0, index + 1))}
                      className="min-h-11 px-1 text-indigo-300 hover:text-indigo-100"
                    >
                      {t(`timing.${entry.level.toLowerCase()}`)} {formatPlanetName(entry.period.planet)}
                    </button>
                  </React.Fragment>
                ))}
              </nav>
            </header>

            <div className="overflow-y-auto p-3 space-y-2">
              <p className="px-1 text-[10px] font-mono-code uppercase tracking-wide text-slate-500">
                {t(`timing.${drillPath[drillPath.length - 1].level === 'MD'
                  ? 'antardasha'
                  : drillPath[drillPath.length - 1].level === 'AD'
                    ? 'pratyantardasha'
                    : drillPath[drillPath.length - 1].level === 'PD'
                      ? 'sookshma'
                      : 'prana'}`)}
              </p>
              {getCurrentPeriods().map((period, index) => {
                const active = periodIsActive(period, activeTimestamp);
                const currentLevel = drillPath[drillPath.length - 1].level;
                const canDrill = currentLevel === 'MD'
                  || (currentLevel === 'AD'
                    && Boolean(period.sookshmadashas || timeline.subPeriodComputer))
                  || (currentLevel === 'PD'
                    && Boolean(period.pranadashas || timeline.subPeriodComputer));
                const rowClassName = `w-full min-h-11 flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-indigo-500/50 bg-indigo-500/10 ring-1 ring-indigo-500/20'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                }`;
                const rowContent = (
                  <>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-100">
                        {formatPlanetName(period.planet)}
                        {active && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono-code font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            <CheckCircle2 className="w-3 h-3 text-indigo-400" aria-hidden="true" />
                            {t('timing.active')}
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-xs text-slate-400">
                        {formatDate(period.start)} — {formatDate(period.end)}
                      </span>
                    </span>
                    <span className="shrink-0 flex items-center gap-2 text-right">
                      <span className="text-[11px] text-indigo-300">
                        {formatDuration(period.start, period.end, t)}
                      </span>
                      {canDrill && <ChevronRight className="w-4 h-4 text-slate-500" aria-hidden="true" />}
                    </span>
                  </>
                );

                return canDrill ? (
                  <button
                    key={`${period.planet}-${period.start}-${index}`}
                    type="button"
                    data-testid="dasha-subperiod-row"
                    onClick={() => selectPeriod(period)}
                    className={rowClassName}
                    aria-current={active ? 'date' : undefined}
                  >
                    {rowContent}
                  </button>
                ) : (
                  currentLevel === 'Sookshma'
                    ? (
                      <div
                        key={`${period.planet}-${period.start}-${index}`}
                        data-testid="dasha-subperiod-row"
                        className={rowClassName}
                        aria-current={active ? 'date' : undefined}
                      >
                        {rowContent}
                      </div>
                    )
                    : (
                      <button
                        key={`${period.planet}-${period.start}-${index}`}
                        type="button"
                        disabled
                        data-testid="dasha-subperiod-row"
                        className={`${rowClassName} cursor-default disabled:opacity-70`}
                        aria-current={active ? 'date' : undefined}
                      >
                        {rowContent}
                      </button>
                    )
                );
              })}
            </div>
          </section>
        </>
      )}
    </section>
  );
};
